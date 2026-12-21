import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

/** Native builds keep no recordings (see Player.web.tsx). */
export function RecordingPlayer(_props: { id: string }) {
  return (
    <Screen title="Aufnahme" back>
      <Text tone="secondary">Aufnahmen gibt es in der Web-App.</Text>
    </Screen>
  );
}
