export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  fields: Record<string, string>;
  files: Record<string, string>;
  json?: unknown;
  body?: Blob;
}

export interface FakeResponse {
  status?: number;
  json?: unknown;
  /** Raw body text, for JSON that JSON.stringify cannot produce. */
  raw?: string;
  headers?: Record<string, string>;
}

/** A fetch that answers with queued responses and records each request. */
export function fakeFetch(responses: FakeResponse[]) {
  const requests: RecordedRequest[] = [];
  const queue = [...responses];

  const fetchFn: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : input.toString();
    requests.push(await record(url, init));
    const next = queue.shift();
    if (!next) throw new Error(`Unexpected request to ${url}`);
    const body = next.raw ?? (next.json === undefined ? null : JSON.stringify(next.json));
    return new Response(body, { status: next.status ?? 200, headers: next.headers ?? {} });
  };

  return { fetch: fetchFn, requests };
}

async function record(url: string, init: RequestInit = {}): Promise<RecordedRequest> {
  const request: RecordedRequest = {
    url,
    method: init.method ?? 'GET',
    headers: { ...(init.headers as Record<string, string>) },
    fields: {},
    files: {},
  };
  if (init.body instanceof FormData) {
    for (const [key, value] of init.body.entries()) {
      if (typeof value === 'string') request.fields[key] = value;
      else request.files[key] = `${value.name}:${await value.text()}`;
    }
  } else if (init.body instanceof Blob) {
    request.body = init.body;
  } else if (typeof init.body === 'string') {
    request.json = JSON.parse(init.body);
  }
  return request;
}
