import { Image, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { List, ListRow } from '@/ui/List';
import { Button, IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { ToggleRow } from '@/ui/Toggle';
import { colors, radius, spacing } from '@/ui/theme';
import { MAX_RECORDINGS_LIMIT, saveFormSettings, useFormSettings, VIEW_LABEL } from '@/features/formcheck/settings';
import { ExercisePicker } from '@/features/formcheck/ExercisePicker';
import { choiceName } from '@/features/formcheck/choices';
import { recordingsSupported, trimRecordings, useRecordings } from '@/features/formcheck/recordings';

const open = (id: string) => {
  saveFormSettings({ exercise: id });
  router.push(`/camera/live?item=${encodeURIComponent(id)}`);
};

/** Camera tab: start the form check, pick an exercise, local recordings and settings. */
export default function CameraTab() {
  const s = useFormSettings();
  const { items } = useRecordings();
  const setMax = (n: number) => {
    const v = Math.max(1, Math.min(MAX_RECORDINGS_LIMIT, n));
    saveFormSettings({ maxRecordings: v });
    void trimRecordings(v);
  };

  const ex = FORM_EXERCISE_MAP[s.exercise];
  const how = s.exercise === 'free' ? 'Handy hinstellen, im Bild auf Stange oder Hantel tippen.' : `Handy hinstellen, ${VIEW_LABEL[ex.recommended].toLowerCase()} filmen.`;

  return (
    <Screen title="Kamera" tabBarPadding testID="camera-screen">
      <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
        <View style={{ gap: 2 }}>
          <Text variant="h2" testID="camera-current" numberOfLines={2}>
            {choiceName(s.item)}
          </Text>
          <Text tone="secondary">{how}</Text>
        </View>
        <Button title="Kamera starten" icon="videocam" size="lg" onPress={() => open(s.item)} testID="camera-start" />
      </View>

      <Section title="Übung">
        <ExercisePicker selected={s.item} onPick={open} testPrefix="camera-ex-" collapseAll />
      </Section>

      {recordingsSupported && (
        <Section
          title="Aufnahmen"
          action={
            <Text variant="small" tone="secondary" testID="camera-recordings-count">
              {items.length}/{s.maxRecordings}
            </Text>
          }
        >
          {items.length === 0 ? (
            <Text tone="secondary">Noch keine. Im Kamerabild auf den roten Knopf tippen.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {items.map((r) => (
                <Pressable key={r.id} onPress={() => router.push(`/camera/recording/${r.id}`)} testID="camera-recording" accessibilityLabel={`Aufnahme ${r.label ?? FORM_EXERCISE_MAP[r.exercise]?.label ?? ''}`} style={({ pressed }) => ({ width: 132, gap: 6, opacity: pressed ? 0.8 : 1 })}>
                  <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
                    <Image source={{ uri: r.thumb }} style={{ width: 132, height: 176, backgroundColor: colors.surface }} resizeMode="cover" />
                    <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: 'rgba(14,15,17,0.75)' }}>
                      <Ionicons name="play" size={11} color={colors.text} />
                      <Text variant="caption">{Math.round(r.durationMs / 1000)} s</Text>
                    </View>
                  </View>
                  <View>
                    <Text variant="smallMedium" numberOfLines={1}>
                      {r.label ?? FORM_EXERCISE_MAP[r.exercise]?.label ?? 'Aufnahme'}
                    </Text>
                    <Text variant="caption" tone="secondary">
                      {new Date(r.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, {r.reps} Wdh., {r.good} sauber
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Section>
      )}

      <Section title="Einstellungen">
        <List>
          {recordingsSupported && (
            <ListRow
              title="Aufnahmen behalten"
              subtitle="Ältere werden gelöscht"
              right={
                <Row gap={spacing.sm}>
                  <IconButton icon="remove" size={34} accessibilityLabel="Weniger" testID="camera-max-minus" onPress={() => setMax(s.maxRecordings - 1)} />
                  <Text variant="number" style={{ minWidth: 22, textAlign: 'center' }} testID="camera-max-value">
                    {s.maxRecordings}
                  </Text>
                  <IconButton icon="add" size={34} accessibilityLabel="Mehr" testID="camera-max-plus" onPress={() => setMax(s.maxRecordings + 1)} />
                </Row>
              }
            />
          )}
          <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
            <ToggleRow label="Wiederholungen ansagen" description="Zahlen und Korrekturen per Sprache" value={s.voice} onChange={(v) => saveFormSettings({ voice: v })} testID="camera-voice" />
          </View>
          <View style={{ gap: spacing.sm, padding: spacing.lg }}>
            <Text variant="bodyMedium">Erkennung</Text>
            <Segmented
              options={[
                { value: 'full', label: 'Genau' },
                { value: 'lite', label: 'Schnell' },
              ]}
              value={s.accuracy}
              onChange={(v) => saveFormSettings({ accuracy: v })}
              testIDPrefix="camera-accuracy"
            />
            <Text variant="small" tone="secondary">
              Schnell ist für ältere Handys. Die Auswertung läuft nur auf deinem Gerät.
            </Text>
          </View>
        </List>
      </Section>
    </Screen>
  );
}
