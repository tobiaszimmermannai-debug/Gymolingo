import type { RecordingMeta } from './recordings';

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed';

/** Native builds keep no recordings (see shareRecording.web.ts). */
export async function shareRecordings(_list: RecordingMeta[], _loaded?: Blob | null): Promise<ShareResult> {
  return 'failed';
}
