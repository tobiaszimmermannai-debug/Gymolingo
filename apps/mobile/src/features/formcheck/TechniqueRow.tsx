import { router } from 'expo-router';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TechniqueSummary } from '@gymolingo/core';
import { ListRow } from '@/ui/List';
import { Text } from '@/ui/Text';
import { colors } from '@/ui/theme';

/** exercise, most common mistake, share of clean reps with the trend */
export function TechniqueRow({ t }: { t: TechniqueSummary }) {
  return (
    <ListRow
      testID={`technique-${t.item}`}
      title={t.label}
      subtitle={t.topCue ? t.topCue.cue : 'Keine Fehler in den letzten Sätzen'}
      onPress={() => router.push(`/camera/technique/${encodeURIComponent(t.item)}`)}
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {!!t.delta && <Ionicons name={t.delta > 0 ? 'arrow-up' : 'arrow-down'} size={14} color={t.delta > 0 ? colors.success : colors.warning} />}
          <Text variant="number">{t.lastPct} %</Text>
        </View>
      }
    />
  );
}
