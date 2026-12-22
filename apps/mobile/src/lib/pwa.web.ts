import { useSyncExternalStore } from 'react';
import type { InstallTarget } from './pwa';

export type { InstallTarget, PhoneOS, SafariLayout } from './pwa';

/** Registers the offline service worker in production web builds (public/sw.js). */
export function registerServiceWorker() {
  if (__DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, ''); // e.g. "/Gymolingo" on GitHub Pages
  const register = () => navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => undefined);
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/** Phone and Safari generation. Safari freezes the iOS version in its user agent, "Version/26.1" stays correct. */
export function installTarget(): InstallTarget {
  const ua = navigator.userAgent;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!iPad && !/iPhone|iPod/.test(ua)) return { os: /Android/.test(ua) ? 'android' : 'other', safari: '27', inSafari: false };
  // in-app browsers have no "Version/", other browsers name themselves
  const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  const inSafari = version > 0 && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave|GSA\//.test(ua);
  return { os: 'ios', inSafari, safari: iPad ? 'old' : !version || version >= 27 ? '27' : version === 26 ? '26' : 'old' };
}

/** Opened from the home screen icon (not in a browser tab). */
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** On a phone, in the browser, not yet opened from the home screen icon. */
export const canInstall = () => !isInstalled() && installTarget().os !== 'other';

/** Chrome on Android offers a real install dialog; it hands the event out once, early after loading. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let pending: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const setPending = (e: InstallPromptEvent | null) => {
  pending = e;
  listeners.forEach((l) => l());
};
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    setPending(e as InstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => setPending(null));
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Opens the install dialog (resolves true when accepted); null when the browser offers none. */
export function useInstallPrompt(): (() => Promise<boolean>) | null {
  const event = useSyncExternalStore(subscribe, () => pending, () => null);
  if (!event) return null;
  return async () => {
    setPending(null); // usable only once
    await event.prompt();
    return (await event.userChoice).outcome === 'accepted';
  };
}
