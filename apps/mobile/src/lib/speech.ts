/** Speech to text. Native builds use the microphone key of the keyboard, the browser version lives in speech.web.ts. */
export type SpeechError = 'blocked' | 'nothing' | 'unavailable';

export interface SpeechHandlers {
  /** text so far; final = the speaker has finished */
  onText: (text: string, final: boolean) => void;
  onError: (e: SpeechError) => void;
  onEnd: () => void;
}

export const speechSupported = (): boolean => false;

/** starts listening, returns a function that stops it */
export function listen(h: SpeechHandlers): () => void {
  h.onError('unavailable');
  return () => undefined;
}
