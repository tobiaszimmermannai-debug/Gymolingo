/** Exercise list for the form check: free mode, the user's own exercises and the searchable catalog. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Text } from '@/ui/Text';
import { Input } from '@/ui/Input';
import { List, ListRow } from '@/ui/List';
import { colors, radius, spacing } from '@/ui/theme';
import { matches, useFormChoices, type FormChoice } from './choices';
import { formIcon, VIEW_LABEL } from './settings';

function subtitle(c: FormChoice) {
  if (c.formId === 'free') return c.id === 'free' ? 'Stange oder Hantel antippen' : 'Im freien Modus';
  const f = FORM_EXERCISE_MAP[c.formId];
  return f.mode === 'hold' ? `Haltezeit, ${VIEW_LABEL[f.recommended].toLowerCase()} filmen` : `${VIEW_LABEL[f.recommended]} filmen`;
}

export function ExercisePicker({ selected, onPick, testPrefix, collapseAll = false }: { selected: string; onPick: (id: string) => void; testPrefix: string; collapseAll?: boolean }) {
  const { mine, all } = useFormChoices();
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState(!collapseAll);
  const searching = q.trim().length > 0;
  const hits = useMemo(() => all.filter((c) => matches(c, q)), [all, q]);
  const free: FormChoice = { id: 'free', name: FORM_EXERCISE_MAP.free.label, formId: 'free' };
  const row = (c: FormChoice, group = '') => (
    <ListRow key={group + c.id} title={c.name} subtitle={subtitle(c)} icon={formIcon(c.formId)} selected={c.id === selected} onPress={() => onPick(c.id)} testID={`${testPrefix}${group}${c.id}`} />
  );
  const label = (text: string) => (
    <Text variant="smallMedium" tone="secondary" style={{ marginTop: spacing.md, marginLeft: spacing.xs }}>
      {text}
    </Text>
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <Input value={q} onChangeText={setQ} placeholder="Übung suchen" accessibilityLabel="Übung suchen" testID={`${testPrefix}search`} autoCorrect={false} />
      {!searching && (
        <>
          <List>{row(free)}</List>
          {mine.length > 0 && label('Deine Übungen')}
          {mine.length > 0 && <List>{mine.map((c) => row(c, 'mine-'))}</List>}
          {label('Alle Übungen')}
        </>
      )}
      {searching || expanded ? (
        hits.length ? (
          <List>{hits.map((c) => row(c))}</List>
        ) : (
          <Text tone="secondary" style={{ paddingVertical: spacing.md }}>
            Nichts gefunden. Im freien Modus klappt jede Übung.
          </Text>
        )
      ) : (
        <Pressable onPress={() => setExpanded(true)} testID={`${testPrefix}show-all`} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: spacing.md, borderRadius: radius.xl, backgroundColor: pressed ? colors.surface2 : colors.surface, alignItems: 'center' })}>
          <Text variant="bodyMedium" color={colors.accent}>
            Alle {all.length} Übungen zeigen
          </Text>
        </Pressable>
      )}
    </View>
  );
}
