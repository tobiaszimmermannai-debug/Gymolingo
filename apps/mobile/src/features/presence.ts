/**
 * "Zuletzt online": the app pings the server while it is open and loads when
 * friends/testers were last online (shown in the coach's daily briefing).
 */
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { installTarget, isInstalled } from '@/lib/pwa';
import { setPrefs, useDB } from '@/data/store';

let lastPing = 0;
let lastFetch = 0;
let reportedFor: string | null = null;

/** Marks the user as online (at most every 4 minutes). */
export async function touchLastSeen() {
  if (!supabase || !useDB.getState().accountUserId || Date.now() - lastPing < 4 * 60_000) return;
  lastPing = Date.now();
  const { error } = await supabase.rpc('touch_last_seen');
  if (error) lastPing = 0;
  else void reportClient();
}

/** Once per start and account: kind of device, and whether the app was opened from its icon. */
async function reportClient() {
  const account = useDB.getState().accountUserId;
  if (!supabase || !account || reportedFor === account) return;
  reportedFor = account;
  const { os } = installTarget();
  const client = Platform.OS === 'web' ? (os === 'other' ? 'desktop' : os) : Platform.OS;
  // fails quietly while the database update is missing
  await supabase.rpc('report_client', { p_client: client, p_installed: isInstalled() });
}

/** Refreshes friends' last-online times (at most once a minute unless forced). */
export async function refreshFriendsActivity(force = false) {
  if (!supabase || !useDB.getState().accountUserId || (!force && Date.now() - lastFetch < 60_000)) return;
  lastFetch = Date.now();
  const { data, error } = await supabase.rpc('friends_activity');
  if (error || !Array.isArray(data)) {
    lastFetch = 0;
    return;
  }
  setPrefs({ friendsActivity: { fetchedAt: new Date().toISOString(), rows: data } });
}
