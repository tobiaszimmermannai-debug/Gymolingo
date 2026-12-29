/**
 * Hands recordings to the phone's share sheet (WhatsApp, Instagram, messages, save to
 * photos …). A web app cannot open one of these apps directly with a video attached.
 */
import { notify } from '@/lib/dialog';
import { getRecordingBlob, type RecordingMeta } from './recordings.web';

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed';

/** without codecs ("video/mp4;codecs=avc1"): some phones refuse such files */
function toFile(meta: RecordingMeta, blob: Blob): File {
  const type = (blob.type || meta.mimeType || 'video/mp4').split(';')[0]!;
  const name = (meta.label ?? meta.exercise)
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return new File([blob], `gymbuddy-${name || 'aufnahme'}-${meta.createdAt.slice(0, 10)}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type });
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareRecordings(list: RecordingMeta[], loaded?: Blob | null): Promise<ShareResult> {
  const files: File[] = [];
  for (const meta of list) {
    const blob = list.length === 1 && loaded ? loaded : await getRecordingBlob(meta.id).catch(() => null);
    if (blob) files.push(toFile(meta, blob));
  }
  if (!files.length) {
    notify('Teilen nicht möglich', 'Das Video wurde auf diesem Gerät nicht gefunden.');
    return 'failed';
  }
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files })) {
    try {
      // only the files: with extra text some apps vanish from the share sheet
      await navigator.share({ files });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      notify('Teilen nicht möglich', files.length > 1 ? 'Bitte versuch es mit weniger Videos.' : 'Bitte versuch es noch einmal.');
      return 'failed';
    }
  }
  files.forEach(download);
  notify(files.length > 1 ? 'Videos gespeichert' : 'Video gespeichert', 'Dieser Browser kann Videos nicht direkt teilen. Du findest sie in deinen Downloads und kannst sie von dort verschicken.');
  return 'saved';
}
