import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { List, ListRow } from '@/ui/List';
import { Button, IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { ToggleRow } from '@/ui/Toggle';
import { spacing } from '@/ui/theme';
import { MAX_RECORDINGS_LIMIT, saveFormSettings, START_DELAYS, useFormSettings, VIEW_LABEL } from '@/features/formcheck/settings';
import { ExercisePicker } from '@/features/formcheck/ExercisePicker';
import { choiceName } from '@/features/formcheck/choices';
import { TechniqueRow } from '@/features/formcheck/TechniqueRow';
import { useTechniqueOverview } from '@/features/formcheck/technique';
import { recordingsSupported, trimRecordings, useRecordings } from '@/features/formcheck/recordings';
import { RecordingTile } from '@/features/formcheck/RecordingTile';

const open = (id: string) => {
  saveFormSettings({ exercise: id });
  router.push(`/camera/live?item=${encodeURIComponent(id)}`);
};

/** Camera tab: start the form check, pick an exercise, local recordings and settings. */
export default function CameraTab() {
  const s = useFormSettings();
  const { items } = useRecordings();
  const technique = useTechniqueOverview();
  const setMax = (n: number) => {
    const v = Math.max(1, Math.min(MAX_RECORDINGS_LIMIT, n));
    saveFormSettings({ maxRecordings: v });
    void trimRecordings(v);
  };

  const ex = FORM_EXERCISE_MAP[s.exercise];
  const how = s.exercise === 'free' ? 'Handy hinstellen, im Bild auf Stange oder Hantel tippen.' : `Handy hinstellen, ${VIEW_LABEL[ex.recommended].toLowerCase()} filmen.`;

  return (
    <Screen
      title="Kamera"
      tabBarPadding
      right={items.length > 0 ? <IconButton icon="images-outline" accessibilityLabel="Alle Aufnahmen ansehen" testID="camera-gallery-top" onPress={() => router.push('/camera/gallery')} /> : undefined}
      testID="camera-screen"
    >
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

      {technique.length > 0 && (
        <Section
          title="Technik"
          action={
            technique.length > 3 ? (
              <Pressable onPress={() => router.push('/camera/technique')} hitSlop={10} accessibilityRole="button" testID="technique-all">
                <Text variant="smallMedium" tone="accent">
                  Alle {technique.length}
                </Text>
              </Pressable>
            ) : (
              <Text variant="small" tone="secondary">
                saubere Wdh.
              </Text>
            )
          }
        >
          <List testID="technique-list">
            {technique.slice(0, 3).map((t) => (
              <TechniqueRow key={t.item} t={t} />
            ))}
          </List>
        </Section>
      )}

      {recordingsSupported && (
        <Section
          title="Aufnahmen"
          action={
            items.length > 0 ? (
              <Pressable onPress={() => router.push('/camera/gallery')} hitSlop={10} accessibilityRole="button" testID="camera-gallery">
                <Text variant="smallMedium" tone="accent">
                  Alle ansehen ({items.length})
                </Text>
              </Pressable>
            ) : undefined
          }
        >
          {items.length === 0 ? (
            <Text tone="secondary">Noch keine. Im Kamerabild auf den roten Knopf tippen.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
              {items.slice(0, 6).map((r) => (
                <RecordingTile key={r.id} r={r} width={132} caption={`${new Date(r.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, ${r.reps} Wdh.`} onPress={() => router.push(`/camera/recording/${r.id}`)} testID="camera-recording" />
              ))}
            </ScrollView>
          )}
        </Section>
      )}

      <Section title="Einstellungen">
        <List>
          {recordingsSupported && (
            <ListRow
              title="Aufnahmen pro Übung"
              subtitle="Die älteste wird ersetzt"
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
            <ToggleRow label="Sprachcoach" description="Zählt laut, gibt Tipps zur Technik. Am besten mit Kopfhörern." value={s.voice} onChange={(v) => saveFormSettings({ voice: v })} testID="camera-voice" />
            <ToggleRow label="Ermüdung ansagen" description="Werden die Wiederholungen langsamer, schätzt der Coach, wie viele noch drin sind." value={s.fatigue} onChange={(v) => saveFormSettings({ fatigue: v })} testID="camera-fatigue" />
          </View>
          {recordingsSupported && (
            <View style={{ gap: spacing.sm, padding: spacing.lg }}>
              <Text variant="bodyMedium">Countdown vor der Aufnahme</Text>
              <Segmented
                options={START_DELAYS.map((d) => ({ value: String(d), label: d ? `${d} s` : 'Aus' }))}
                value={String(s.startDelay)}
                onChange={(v) => saveFormSettings({ startDelay: Number(v) })}
                testIDPrefix="camera-delay"
              />
              <Text variant="small" tone="secondary">
                Zeit, um dich hinzustellen. Gezählt wird erst ab dem Start der Aufnahme.
              </Text>
            </View>
          )}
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
              Genau prüft laufend mit einem zweiten Modell, ob wirklich dein Körper verfolgt wird und nicht Rack oder Stange. Beim ersten Mal lädt es etwa 40 MB. Schnell ist für ältere Handys, ohne diese Prüfung.
            </Text>
          </View>
        </List>
      </Section>
    </Screen>
  );
}
