import type { PollOptions } from '../shared/polling.js';
import { pollUntil } from '../shared/polling.js';
import type { LinkedInClient } from './linkedin-client.js';
import { LinkedInApiError } from './linkedin-client.js';

export type OpenFile = (path: string) => Promise<Blob>;

interface ImageUpload {
  value: { uploadUrl: string; image: string };
}
interface VideoUpload {
  value: {
    video: string;
    uploadToken?: string;
    uploadInstructions: { uploadUrl: string; firstByte: number; lastByte: number }[];
  };
}
interface VideoStatus {
  status?: string;
}

const HTTP_FORBIDDEN = 403;
/** The token may not read video status; the post is then created without waiting. */
const STATUS_UNREADABLE = 'UNREADABLE';

/** Uploads images and videos to LinkedIn and returns their URNs. */
export class LinkedInMediaUploader {
  constructor(
    private readonly client: LinkedInClient,
    private readonly owner: string,
    private readonly openFile: OpenFile,
    private readonly poll: PollOptions,
  ) {}

  async uploadImage(path: string): Promise<string> {
    const file = await this.openFile(path);
    const { data } = await this.client.post<ImageUpload>('images?action=initializeUpload', {
      initializeUploadRequest: { owner: this.owner },
    });
    await this.client.put(data.value.uploadUrl, file, { authorized: true });
    return data.value.image;
  }

  async uploadVideo(path: string): Promise<string> {
    const file = await this.openFile(path);
    const { data } = await this.client.post<VideoUpload>('videos?action=initializeUpload', {
      initializeUploadRequest: { owner: this.owner, fileSizeBytes: file.size, uploadCaptions: false, uploadThumbnail: false },
    });
    const { video, uploadToken = '', uploadInstructions } = data.value;

    const uploadedPartIds: string[] = [];
    for (const part of uploadInstructions) {
      const headers = await this.client.put(part.uploadUrl, file.slice(part.firstByte, part.lastByte + 1), {
        authorized: false,
      });
      uploadedPartIds.push(etagOf(headers, this.client));
    }

    await this.client.post('videos?action=finalizeUpload', {
      finalizeUploadRequest: { video, uploadToken, uploadedPartIds },
    });
    await this.waitUntilAvailable(video);
    return video;
  }

  private async waitUntilAvailable(video: string): Promise<void> {
    const available = await pollUntil(async () => {
      const status = await this.videoStatus(video);
      if (status === 'PROCESSING_FAILED') {
        throw this.client.error('video processing failed.');
      }
      return status === 'AVAILABLE' || status === STATUS_UNREADABLE;
    }, this.poll);
    if (!available) {
      throw this.client.error('video processing did not finish in time.');
    }
  }

  private async videoStatus(video: string): Promise<string | undefined> {
    try {
      const { data } = await this.client.get<VideoStatus>(`videos/${encodeURIComponent(video)}`);
      return data.status;
    } catch (error) {
      if (error instanceof LinkedInApiError && error.status === HTTP_FORBIDDEN) {
        return STATUS_UNREADABLE;
      }
      throw error;
    }
  }
}

function etagOf(headers: Headers, client: LinkedInClient): string {
  const etag = headers.get('etag');
  if (!etag) {
    throw client.error('video part upload returned no ETag.');
  }
  return etag.replace(/^"|"$/g, '');
}
