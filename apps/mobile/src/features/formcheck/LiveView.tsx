import type { FormExerciseId } from '@gymolingo/core';
import { Screen } from '@/ui/Screen';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

/** Native builds: the camera form check runs in the web app (PWA) for now. */
export function LiveView(_props: { initialExercise: FormExerciseId; workout?: { sessionId: string; exerciseId: string } }) {
  return (
    <Screen title="Form-Check" back>
      <Card>
        <Text tone="secondary">Der Form-Check mit Kamera läuft in der Web-App. Öffne Gymolingo im Browser oder über das Symbol auf dem Home-Bildschirm.</Text>
      </Card>
    </Screen>
  );
}
