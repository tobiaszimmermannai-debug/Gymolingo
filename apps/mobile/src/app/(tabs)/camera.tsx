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
import { MAX_RECORDINGS_LIMIT, saveFormSettings, START_DELAYS, useFormSettings, VIEW_LABEL } from '@/features/formcheck/settings';
import { ExercisePicker } from '@/features/formcheck/ExercisePicker';
import { choiceName } from '@/features/formcheck/choices';
import { TechniqueRow } from '@/features/formcheck/TechniqueRow';
import { useTechniqueOverview } from '@/features/formcheck/technique';
import { deleteRecording, recordingGroup, recordingsSupported, trimRecordings, useRecordings, type RecordingMeta } from '@/features/formcheck/recordings';
import { confirm } from '@/lib/dialog';

const recName = (r: RecordingMeta) => r.label ?? FORM_EXERCISE_MAP[r.exercise]?.label ?? 'Aufnahme';

async function removeRecording(r: RecordingMeta) {
  if (!(await confirm('Aufnahme löschen?', `${recName(r)} vom ${new Date(r.createdAt).toLocaleDateString('de-DE')} wird von diesem Gerät entfernt.`, 'Löschen', true))) return;
  await deleteRecording(r.id);
}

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

  // newest first, grouped by exercise (the limit applies per exercise)
  const groups: { key: string; name: string; list: RecordingMeta[] }[] = [];
  for (const r of items) {
    const key = recordingGroup(r);
    const g = groups.find((x) => x.key === key);
    if (g) g.list.push(r);
    else groups.push({ key, name: recName(r), list: [r] });
  }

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
            <Text variant="small" tone="secondary" testID="camera-recordings-count">
              max. {s.maxRecordings} pro Übung
            </Text>
          }
        >
          {items.length === 0 ? (
            <Text tone="secondary">Noch keine. Im Kamerabild auf den roten Knopf tippen.</Text>
          ) : (
            <View style={{ gap: spacing.lg }}>
              {groups.map((g) => (
                <View key={g.key} style={{ gap: spacing.sm }} testID="camera-group">
                  <Row gap={spacing.sm}>
                    <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                      {g.name}
                    </Text>
                    {g.list.length > 1 && (
                      <Pressable onPress={() => router.push(`/camera/compare?item=${encodeURIComponent(g.key)}`)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Aufnahmen ${g.name} vergleichen`} testID="camera-compare">
                        <Text variant="smallMedium" tone="accent">
                          Vergleichen
                        </Text>
                      </Pressable>
                    )}
                    <Text variant="small" tone={g.list.length >= s.maxRecordings ? 'default' : 'secondary'} testID="camera-group-count">
                      {g.list.length}/{s.maxRecordings}
                    </Text>
                  </Row>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                    {g.list.map((r) => (
                      <View key={r.id} style={{ width: 132, gap: 6 }}>
                        <Pressable onPress={() => router.push(`/camera/recording/${r.id}`)} testID="camera-recording" accessibilityLabel={`Aufnahme ${recName(r)} abspielen`} style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.8 : 1 })}>
                          <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
                            <Image source={{ uri: r.thumb }} style={{ width: 132, height: 176, backgroundColor: colors.surface }} resizeMode="cover" />
                            <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: 'rgba(14,15,17,0.75)' }}>
                              <Ionicons name="play" size={11} color={colors.text} />
                              <Text variant="caption">{Math.round(((r.trimEndMs ?? r.durationMs) - (r.trimStartMs ?? 0)) / 1000)} s</Text>
                            </View>
                          </View>
                          <Text variant="caption" tone="secondary">
                            {new Date(r.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, {r.reps} Wdh., {r.good} sauber
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => void removeRecording(r)} testID="camera-recording-delete" accessibilityRole="button" accessibilityLabel={`Aufnahme ${recName(r)} löschen`} hitSlop={6} style={({ pressed }) => ({ position: 'absolute', top: 6, right: 6, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(14,15,17,0.95)' : 'rgba(14,15,17,0.72)' })}>
                          <Ionicons name="trash-outline" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ))}
            </View>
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
              Schnell ist für ältere Handys. Die Auswertung läuft nur auf deinem Gerät.
            </Text>
          </View>
        </List>
      </Section>
    </Screen>
  );
}
