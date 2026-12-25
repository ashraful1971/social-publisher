import { basename, extname } from 'node:path';

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 5_000;
const PRIVACY_STATUSES = ['public', 'unlisted', 'private'] as const;

export interface VideoMetadata {
  snippet: { title: string; description: string; categoryId?: string };
  status: { privacyStatus: string; selfDeclaredMadeForKids: boolean };
}

/** Builds YouTube's video resource from the post text, the file name and the channel settings. */
export function buildVideoMetadata(
  text: string | undefined,
  videoPath: string,
  settings: Readonly<Record<string, string>> = {},
): VideoMetadata {
  const cleanText = replaceForbidden(text?.trim() ?? '');
  const firstLine = cleanText.split('\n')[0]?.trim() ?? '';
  const title = truncate(firstLine || basename(videoPath, extname(videoPath)), TITLE_MAX);
  const privacyStatus = settings.privacyStatus ?? 'public';
  if (!(PRIVACY_STATUSES as readonly string[]).includes(privacyStatus)) {
    throw new Error(`YouTube: privacyStatus must be one of ${PRIVACY_STATUSES.join(', ')}, not "${privacyStatus}".`);
  }
  return {
    snippet: {
      title,
      description: truncate(cleanText, DESCRIPTION_MAX),
      ...(settings.categoryId && { categoryId: settings.categoryId }),
    },
    status: { privacyStatus, selfDeclaredMadeForKids: settings.madeForKids === 'true' },
  };
}

/** YouTube rejects `<` and `>` in titles and descriptions. */
function replaceForbidden(text: string): string {
  return text.replaceAll('<', '‹').replaceAll('>', '›');
}

/** Cuts by characters (code points), never in the middle of one. */
function truncate(text: string, max: number): string {
  const characters = [...text];
  return characters.length <= max ? text : characters.slice(0, max).join('');
}
