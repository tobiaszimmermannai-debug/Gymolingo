import { router } from 'expo-router';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Row } from '@/ui/Screen';
import { spacing } from '@/ui/theme';
import { setPrefs, useDB } from '@/data/store';
import { canInstall } from '@/lib/pwa';

/** Home, only in a phone browser: how to get the icon. Waits until an open invite is settled (account first). */
export function InstallCard() {
  const hidden = useDB((s) => !!s.prefs.installHidden || !!s.prefs.inviteJoined || (!!s.prefs.pendingInvite && !s.accountUserId));
  if (hidden || !canInstall()) return null;
  return (
    <Card testID="install-card">
      <Text variant="bodyMedium">Gymbuddy als App aufs Handy</Text>
      <Text variant="small" tone="secondary" style={{ marginTop: 4 }}>
        Mit eigenem Icon und im Vollbild, ohne Adressleiste.
      </Text>
      <Row style={{ marginTop: spacing.md }}>
        <Button title="So geht's" size="sm" onPress={() => router.push('/install')} testID="install-open" />
        <Button title="Ausblenden" size="sm" variant="ghost" onPress={() => setPrefs({ installHidden: true })} testID="install-hide" />
      </Row>
    </Card>
  );
}
