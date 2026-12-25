export interface RecordedRequest {
  url: string;
  headers: Record<string, string>;
  fields: Record<string, string>;
  files: Record<string, string>;
  body?: Blob;
}

/** A fetch that answers with queued JSON responses and records each request. */
export function fakeFetch(responses: { status?: number; json: unknown }[]) {
  const requests: RecordedRequest[] = [];
  const queue = [...responses];

  const fetchFn: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : input.toString();
    requests.push(await record(url, init));
    const next = queue.shift();
    if (!next) throw new Error(`Unexpected request to ${url}`);
    return new Response(JSON.stringify(next.json), { status: next.status ?? 200 });
  };

  return { fetch: fetchFn, requests };
}

async function record(url: string, init: RequestInit = {}): Promise<RecordedRequest> {
  const request: RecordedRequest = { url, headers: { ...(init.headers as Record<string, string>) }, fields: {}, files: {} };
  if (init.body instanceof FormData) {
    for (const [key, value] of init.body.entries()) {
      if (typeof value === 'string') request.fields[key] = value;
      else request.files[key] = `${value.name}:${await value.text()}`;
    }
  } else if (init.body instanceof Blob) {
    request.body = init.body;
  }
  return request;
}
