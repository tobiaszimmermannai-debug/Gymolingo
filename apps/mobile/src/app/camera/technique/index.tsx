import { router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { List } from '@/ui/List';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { TechniqueRow } from '@/features/formcheck/TechniqueRow';
import { useTechniqueOverview } from '@/features/formcheck/technique';

/** All exercises with camera-graded sets. */
export default function TechniqueOverview() {
  const list = useTechniqueOverview();
  return (
    <Screen title="Technik" subtitle="Anteil sauberer Wiederholungen" back testID="technique-screen">
      {list.length ? (
        <List>
          {list.map((t) => (
            <TechniqueRow key={t.item} t={t} />
          ))}
        </List>
      ) : (
        <>
          <Text tone="secondary">Noch keine Sätze. Mach einen Satz vor der Kamera und tippe auf „Satz beenden“.</Text>
          <Button title="Zur Kamera" onPress={() => router.replace('/camera')} />
        </>
      )}
    </Screen>
  );
}
