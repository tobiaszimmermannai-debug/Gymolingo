/**
 * Form check recordings in the browser's IndexedDB: videos stay on this device,
 * they are never synced or uploaded. Only the newest `max` recordings are kept.
 */
import { useEffect, useState } from 'react';
import type { RecordingMeta } from './recordings';

export type { RecordingMeta } from './recordings';

const DB_NAME = 'gymolingo-formcheck';
const META = 'meta';
const BLOBS = 'blobs';

export const recordingsSupported = typeof indexedDB !== 'undefined' && typeof MediaRecorder !== 'undefined';

let dbPromise: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(META, { keyPath: 'id' });
      req.result.createObjectStore(BLOBS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function run<T>(stores: string[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const tx = d.transaction(stores, mode);
        const req = fn(tx);
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export async function listRecordings(): Promise<RecordingMeta[]> {
  const all = (await run<RecordingMeta[]>([META], 'readonly', (tx) => tx.objectStore(META).getAll() as IDBRequest<RecordingMeta[]>)) ?? [];
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteRecording(id: string): Promise<void> {
  await run([META, BLOBS], 'readwrite', (tx) => {
    tx.objectStore(META).delete(id);
    tx.objectStore(BLOBS).delete(id);
  });
  changed();
}

/** keeps the newest `max` recordings */
export async function trimRecordings(max: number): Promise<void> {
  const all = await listRecordings();
  const old = all.slice(Math.max(0, max));
  if (!old.length) return;
  await run([META, BLOBS], 'readwrite', (tx) => {
    for (const r of old) {
      tx.objectStore(META).delete(r.id);
      tx.objectStore(BLOBS).delete(r.id);
    }
  });
  changed();
}

export async function saveRecording(meta: RecordingMeta, blob: Blob, max: number): Promise<void> {
  await run([META, BLOBS], 'readwrite', (tx) => {
    tx.objectStore(META).put(meta);
    tx.objectStore(BLOBS).put(blob, meta.id);
  });
  await trimRecordings(max);
  changed();
}

export async function getRecordingBlob(id: string): Promise<Blob | null> {
  return (await run<Blob>([BLOBS], 'readonly', (tx) => tx.objectStore(BLOBS).get(id) as IDBRequest<Blob>)) ?? null;
}

export function useRecordings(): { items: RecordingMeta[]; loading: boolean } {
  const [items, setItems] = useState<RecordingMeta[]>([]);
  const [loading, setLoading] = useState(recordingsSupported);
  useEffect(() => {
    if (!recordingsSupported) return;
    let alive = true;
    const load = () =>
      listRecordings()
        .then((r) => alive && setItems(r))
        .catch(() => alive && setItems([]))
        .finally(() => alive && setLoading(false));
    void load();
    listeners.add(load);
    return () => {
      alive = false;
      listeners.delete(load);
    };
  }, []);
  return { items, loading };
}
