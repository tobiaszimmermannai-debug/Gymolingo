/** Native: nothing to register or to install, the app comes from the store. */
export type PhoneOS = 'ios' | 'android' | 'other';
/** Safari puts the share menu elsewhere in each generation; "old" = share icon in the toolbar (also iPad). */
export type SafariLayout = '27' | '26' | 'old';
export type InstallTarget = { os: PhoneOS; safari: SafariLayout; inSafari: boolean };

export function registerServiceWorker() {}
export const installTarget = (): InstallTarget => ({ os: 'other', safari: '27', inSafari: false });
export const canInstall = () => false;
export const isInstalled = () => true;
export const useInstallPrompt = (): (() => Promise<boolean>) | null => null;
