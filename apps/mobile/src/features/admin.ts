/**
 * User overview for the operator of the app. Who is an operator is decided by the
 * database alone (private.app_admins); the flag here only shows the menu entry.
 */
import { supabase } from '@/lib/supabase';
import { setPrefs, useDB } from '@/data/store';

export type AdminUser = {
  user_id: string;
  display_name: string;
  username: string | null;
  avatar_emoji: string;
  created_at: string;
  shares_online: boolean;
  last_seen_at: string | null;
  last_client: 'ios' | 'android' | 'desktop' | null;
  /** first opened from the home screen icon */
  app_since: string | null;
  /** days with at least one entry within the last 30 days */
  active_days: number;
};

export async function refreshAdmin() {
  const account = useDB.getState().accountUserId;
  if (!supabase || !account) return;
  const { data, error } = await supabase.rpc('is_app_admin');
  if (!error && useDB.getState().accountUserId === account && !!useDB.getState().prefs.isAdmin !== (data === true)) setPrefs({ isAdmin: data === true });
}

export async function loadUsers(): Promise<AdminUser[]> {
  if (!supabase) throw new Error('Diese Installation läuft ohne Server.');
  const { data, error } = await supabase.rpc('admin_users');
  if (error?.code === '42501') throw new Error('Diese Übersicht kann nur der Betreiber der App öffnen.');
  if (error?.code === 'PGRST202') throw new Error('Datenbank-Update nötig (Nutzer-Übersicht). Siehe Einrichtungs-Checkliste.');
  if (error) throw new Error('Die Nutzer konnten nicht geladen werden. Prüfe deine Internetverbindung.');
  return data as AdminUser[];
}

const DEVICE = { ios: 'iPhone', android: 'Android', desktop: 'Computer' } as const;

/** "App auf dem Handy" or only the browser; null while the device has not reported yet. */
export function clientLabel(u: AdminUser): string | null {
  const device = u.last_client ? DEVICE[u.last_client] : null;
  if (u.app_since) return device ? `App installiert (${device})` : 'App installiert';
  return device ? `Nur im Browser (${device})` : null;
}
