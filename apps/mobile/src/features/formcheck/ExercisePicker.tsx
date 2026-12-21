/** Exercise list for the form check: free mode, the user's own exercises and the searchable catalog. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Text } from '@/ui/Text';
import { Input } from '@/ui/Input';
import { colors, radius, spacing } from '@/ui/theme';
import { matches, useFormChoices, type FormChoice } from './choices';
import { formIcon, VIEW_LABEL } from './settings';

function subtitle(c: FormChoice) {
  if (c.formId === 'free') return c.id === 'free' ? 'Stange oder Hantel antippen und verfolgen' : 'Freier Modus mit Objektverfolgung';
  const f = FORM_EXERCISE_MAP[c.formId];
  return f.mode === 'hold' ? `Haltezeit · ${VIEW_LABEL[f.recommended]} filmen` : `${VIEW_LABEL[f.recommended]} filmen`;
}

function ChoiceRow({ c, active, onPress, testID }: { c: FormChoice; active: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={c.name}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: active ? colors.accentSoft : colors.surface,
        borderWidth: 1,
        borderColor: active ? 'rgba(198,244,50,0.35)' : colors.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={formIcon(c.formId)} size={20} color={active ? colors.accent : colors.textSecondary} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium" numberOfLines={1}>
          {c.name}
        </Text>
        <Text variant="small" tone="secondary" numberOfLines={1}>
          {subtitle(c)}
        </Text>
      </View>
      {active && <Ionicons name="checkmark" size={18} color={colors.accent} />}
    </Pressable>
  );
}

export function ExercisePicker({ selected, onPick, testPrefix, collapseAll = false }: { selected: string; onPick: (id: string) => void; testPrefix: string; collapseAll?: boolean }) {
  const { mine, all } = useFormChoices();
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState(!collapseAll);
  const searching = q.trim().length > 0;
  const hits = useMemo(() => all.filter((c) => matches(c, q)), [all, q]);
  const free: FormChoice = { id: 'free', name: FORM_EXERCISE_MAP.free.label, formId: 'free' };
  const row = (c: FormChoice, group = '') => <ChoiceRow key={group + c.id} c={c} active={c.id === selected} onPress={() => onPick(c.id)} testID={`${testPrefix}${group}${c.id}`} />;

  return (
    <View style={{ gap: spacing.sm }}>
      <Input value={q} onChangeText={setQ} placeholder="Übung suchen" accessibilityLabel="Übung suchen" testID={`${testPrefix}search`} autoCorrect={false} />
      {!searching && (
        <>
          {row(free)}
          {mine.length > 0 && (
            <Text variant="smallMedium" tone="secondary" style={{ marginTop: spacing.sm }}>
              Deine Übungen
            </Text>
          )}
          {mine.map((c) => row(c, 'mine-'))}
          <Text variant="smallMedium" tone="secondary" style={{ marginTop: spacing.sm }}>
            Alle Übungen
          </Text>
        </>
      )}
      {searching || expanded ? (
        hits.length ? (
          hits.map((c) => row(c))
        ) : (
          <Text tone="secondary" style={{ paddingVertical: spacing.md }}>
            Nichts gefunden. Im freien Modus klappt jede Übung.
          </Text>
        )
      ) : (
        <Pressable onPress={() => setExpanded(true)} testID={`${testPrefix}show-all`} accessibilityRole="button" style={{ padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
          <Text variant="bodyMedium" color={colors.accent}>
            Alle {all.length} Übungen zeigen
          </Text>
        </Pressable>
      )}
    </View>
  );
}
