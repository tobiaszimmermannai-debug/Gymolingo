/** Speech to text with the recognition of the browser (Chrome: Google, Safari: Apple). */
import type { SpeechError, SpeechHandlers } from './speech';

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const ctor = (): (new () => Recognition) | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const speechSupported = (): boolean => !!ctor();

export function listen(h: SpeechHandlers): () => void {
  const C = ctor();
  if (!C) {
    h.onError('unavailable');
    return () => undefined;
  }
  const r = new C();
  let failed = false;
  let stopped = false;
  const fail = (e: SpeechError) => {
    if (failed || stopped) return;
    failed = true;
    h.onError(e);
  };
  r.lang = 'de-DE';
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    if (stopped) return;
    const parts = Array.from(e.results);
    h.onText(
      parts
        .map((x) => x[0]?.transcript ?? '')
        .join(' ')
        .trim(),
      parts.length > 0 && parts.every((x) => x.isFinal),
    );
  };
  r.onerror = (e) => fail(e.error === 'not-allowed' || e.error === 'audio-capture' ? 'blocked' : e.error === 'no-speech' || e.error === 'aborted' ? 'nothing' : 'unavailable');
  r.onend = () => {
    if (!stopped) h.onEnd();
  };
  try {
    r.start();
  } catch {
    fail('unavailable');
  }
  return () => {
    stopped = true;
    try {
      r.abort();
    } catch {
      /* already ended */
    }
  };
}
