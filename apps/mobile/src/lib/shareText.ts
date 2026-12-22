import { Platform, Share } from 'react-native';

/** Opens the share sheet; browsers without one copy the text instead. */
export async function shareText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Platform.OS !== 'web') {
    await Share.share({ title, message: text });
    return 'shared';
  }
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch (e) {
    // closed by the user
    if ((e as Error).name === 'AbortError') return 'shared';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
