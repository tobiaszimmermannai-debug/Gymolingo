/**
 * Form check recordings. Native builds have no recorder yet: the camera form
 * check runs in the web app (PWA), see recordings.web.ts.
 */
import { useEffect, useState } from 'react';
import type { FormExerciseId } from '@gymolingo/core';

export interface RecordingMeta {
  id: string;
  createdAt: string;
  exercise: FormExerciseId;
  /** exercise name shown in the list (older recordings: pattern label) */
  label?: string;
  reps: number;
  good: number;
  ok: number;
  bad: number;
  durationMs: number;
  mimeType: string;
  size: number;
  /** small JPEG data URL */
  thumb: string;
  /** picked exercise (catalog / own exercise / pattern id); the limit applies per exercise */
  item?: string;
  /** the part with the reps: playback starts/ends here (the file itself stays whole) */
  trimStartMs?: number;
  trimEndMs?: number;
  /** start of the first rep (videos are lined up here in the comparison) */
  repsStartMs?: number;
}

export { recordingGroup } from './recordingGroup';

export const recordingsSupported = false;

export async function listRecordings(): Promise<RecordingMeta[]> {
  return [];
}
export async function saveRecording(_meta: RecordingMeta, _blob: Blob, _max: number): Promise<void> {}
export async function getRecordingBlob(_id: string): Promise<Blob | null> {
  return null;
}
export async function deleteRecording(_id: string): Promise<void> {}
export async function trimRecordings(_max: number): Promise<void> {}
export async function countRecordings(_group: string): Promise<number> {
  return 0;
}

export function useRecordings(): { items: RecordingMeta[]; loading: boolean } {
  const [items] = useState<RecordingMeta[]>([]);
  useEffect(() => undefined, []);
  return { items, loading: false };
}
