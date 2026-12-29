import { Image, Pressable, View, type DimensionValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Text } from '@/ui/Text';
import { colors, radius, spacing } from '@/ui/theme';
import type { RecordingMeta } from './recordings';

export const recName = (r: RecordingMeta) => r.label ?? FORM_EXERCISE_MAP[r.exercise]?.label ?? 'Aufnahme';

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** One video as a preview picture; `selected` undefined: no selection going on. */
export function RecordingTile({ r, width, caption, selected, onPress, onLongPress, testID }: { r: RecordingMeta; width: DimensionValue; caption: string; selected?: boolean; onPress: () => void; onLongPress?: () => void; testID: string }) {
  const selecting = selected !== undefined;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      testID={testID}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={`${recName(r)}, ${caption}${selecting ? '' : ', abspielen'}`}
      style={({ pressed }) => ({ width, gap: 6, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface }}>
        <Image source={{ uri: r.thumb }} style={{ width: '100%', height: '100%', opacity: selecting && !selected ? 0.6 : 1 }} resizeMode="cover" />
        <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: 'rgba(14,15,17,0.75)' }}>
          <Ionicons name="play" size={11} color={colors.text} />
          <Text variant="caption">{clock((r.trimEndMs ?? r.durationMs) - (r.trimStartMs ?? 0))}</Text>
        </View>
        {selecting && (
          <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.text, backgroundColor: selected ? colors.accent : 'rgba(14,15,17,0.6)' }}>
            {selected && <Ionicons name="checkmark" size={15} color={colors.onAccent} />}
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: spacing.xs }}>
        <Text variant="smallMedium" numberOfLines={1}>
          {recName(r)}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {caption}
        </Text>
      </View>
    </Pressable>
  );
}
