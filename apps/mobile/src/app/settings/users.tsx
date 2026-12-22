import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { formatLastSeen } from '@gymolingo/core';
import { Screen, Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { List } from '@/ui/List';
import { colors, spacing } from '@/ui/theme';
import { useDB } from '@/data/store';
import { clientLabel, loadUsers, type AdminUser } from '@/features/admin';

const DAY = 86_400_000;
const seenWithin = (u: AdminUser, ms: number) => !!u.last_seen_at && Date.now() - new Date(u.last_seen_at).getTime() < ms;

/** Operator only (enforced by the database): everyone with an account and how they use the app. */
export default function Users() {
  const me = useDB((s) => s.accountUserId);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await loadUsers());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen title="Nutzer" back testID="users-screen" refreshing={loading && !!users} onRefresh={load}>
      {!users && loading && <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} />}
      {error && (
        <Card>
          <Text tone="secondary" testID="users-error">
            {error}
          </Text>
          <Button title="Erneut versuchen" size="sm" variant="secondary" loading={loading} onPress={load} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
        </Card>
      )}
      {users && !error && (
        <>
          <Card>
            <Row style={{ alignItems: 'flex-start' }}>
              <Figure value={users.length} label={users.length === 1 ? 'Konto' : 'Konten'} testID="users-total" />
              <Figure value={users.filter((u) => seenWithin(u, 7 * DAY)).length} label="online in 7 Tagen" testID="users-week" />
              <Figure value={users.filter((u) => u.app_since).length} label="App installiert" testID="users-installed" />
            </Row>
          </Card>
          <List>
            {users.map((u) => (
              <UserRow key={u.user_id} u={u} me={u.user_id === me} />
            ))}
          </List>
          <Text variant="small" tone="muted">
            Hier steht nur, wer ein Konto hat. Ohne Konto bleiben alle Daten auf dem Gerät, deshalb tauchen diese Personen nicht auf. Gerät und Installation erscheinen, sobald jemand die App das nächste Mal öffnet.
          </Text>
        </>
      )}
    </Screen>
  );
}

function Figure({ value, label, testID }: { value: number; label: string; testID: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="number" testID={testID}>
        {value}
      </Text>
      <Text variant="small" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

function UserRow({ u, me }: { u: AdminUser; me: boolean }) {
  const client = clientLabel(u);
  return (
    <View testID="user-row" style={{ flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
      <Text style={{ fontSize: 22, lineHeight: 28 }}>{u.avatar_emoji}</Text>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Row gap={spacing.sm} style={{ justifyContent: 'space-between' }}>
          <Text variant="bodyMedium" numberOfLines={1} style={{ flexShrink: 1 }}>
            {u.display_name || u.username || 'Ohne Namen'}
            {me ? ' (du)' : ''}
          </Text>
          <Text variant="small" tone={seenWithin(u, 5 * 60_000) ? 'success' : 'secondary'}>
            {u.shares_online ? (u.last_seen_at ? formatLastSeen(u.last_seen_at) : 'noch nie online') : 'nicht geteilt'}
          </Text>
        </Row>
        <Text variant="small" tone="secondary">
          {u.active_days ? `An ${u.active_days} von 30 Tagen etwas eingetragen` : 'In 30 Tagen nichts eingetragen'}
        </Text>
        <Text variant="small" tone="muted">
          {client ? `${client}, seit ` : 'Seit '}
          {new Date(u.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
        </Text>
      </View>
    </View>
  );
}
