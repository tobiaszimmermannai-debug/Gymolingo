import { Screen } from '@/ui/Screen';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

/** Native builds have no recordings yet (see recordings.ts). */
export function CompareView(_: { group: string; right?: string }) {
  return (
    <Screen title="Videos vergleichen" back>
      <Card>
        <Text tone="secondary">Aufnahmen und Vergleich gibt es in der Web-App.</Text>
      </Card>
    </Screen>
  );
}
