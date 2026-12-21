import { Image, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FORM_EXERCISE_MAP, FORM_EXERCISES, type FormExerciseId } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button, IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { ToggleRow } from '@/ui/Toggle';
import { colors, radius, spacing } from '@/ui/theme';
import { FORM_ICONS, MAX_RECORDINGS_LIMIT, saveFormSettings, STATUS_COLORS, useFormSettings, VIEW_LABEL } from '@/features/formcheck/settings';
import { recordingsSupported, trimRecordings, useRecordings } from '@/features/formcheck/recordings';

const open = (id: FormExerciseId) => {
  saveFormSettings({ exercise: id });
  router.push(`/camera/live?exercise=${id}`);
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

  return (
    <Screen title="Form-Check" subtitle="Kamera zählt und bewertet deine Wiederholungen" tabBarPadding testID="camera-screen">
      <Card variant="elevated" padding={spacing.xl}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="scan" size={28} color={colors.accent} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="h2">{FORM_EXERCISE_MAP[s.exercise].label}</Text>
            <Text variant="small" tone="secondary">
              Handy aufstellen, {VIEW_LABEL[FORM_EXERCISE_MAP[s.exercise].recommended].toLowerCase()} filmen, loslegen.
            </Text>
          </View>
        </Row>
        <Row gap={spacing.sm} wrap style={{ marginTop: spacing.lg }}>
          {(['good', 'ok', 'bad'] as const).map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.surface2 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: STATUS_COLORS[k] }} />
              <Text variant="small">{k === 'good' ? 'Sauber' : k === 'ok' ? 'Okay' : 'Korrigieren'}</Text>
            </View>
          ))}
        </Row>
        <Button title="Kamera starten" icon="videocam" style={{ marginTop: spacing.lg }} onPress={() => open(s.exercise)} testID="camera-start" />
      </Card>

      <Section title="Übungen">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {FORM_EXERCISES.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => open(e.id)}
              testID={`camera-ex-${e.id}`}
              accessibilityRole="button"
              accessibilityLabel={e.label}
              style={({ pressed }) => ({ width: '48.5%', flexGrow: 1, padding: spacing.md, gap: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: e.id === s.exercise ? 'rgba(198,244,50,0.35)' : colors.border, opacity: pressed ? 0.8 : 1 })}
            >
              <Ionicons name={FORM_ICONS[e.id]} size={20} color={e.id === s.exercise ? colors.accent : colors.textSecondary} />
              <View>
                <Text variant="bodyMedium" numberOfLines={1}>
                  {e.label}
                </Text>
                <Text variant="small" tone="secondary">
                  {e.id === 'free' ? 'Nur zählen' : `${VIEW_LABEL[e.recommended]} filmen`}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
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
            <Card>
              <Text tone="secondary">Noch keine Aufnahmen. Tippe im Kamerabild auf den roten Knopf. Videos bleiben nur auf diesem Gerät.</Text>
            </Card>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {items.map((r) => (
                <Pressable key={r.id} onPress={() => router.push(`/camera/recording/${r.id}`)} testID="camera-recording" accessibilityLabel={`Aufnahme ${FORM_EXERCISE_MAP[r.exercise]?.label ?? ''}`} style={{ width: 150, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                  <View>
                    <Image source={{ uri: r.thumb }} style={{ width: 150, height: 200, backgroundColor: '#000' }} resizeMode="cover" />
                    <View style={{ position: 'absolute', right: 8, top: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(11,12,14,0.7)', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="play" size={14} color={colors.text} />
                    </View>
                  </View>
                  <View style={{ padding: spacing.sm, gap: 4 }}>
                    <Text variant="smallMedium" numberOfLines={1}>
                      {FORM_EXERCISE_MAP[r.exercise]?.label ?? 'Aufnahme'}
                    </Text>
                    <Row gap={4}>
                      <Text variant="small" tone="secondary">
                        {r.reps} Wdh.
                      </Text>
                      {(['good', 'ok', 'bad'] as const).map((k) =>
                        r[k] ? <View key={k} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: STATUS_COLORS[k] }} /> : null,
                      )}
                    </Row>
                    <Text variant="small" tone="muted">
                      {new Date(r.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Section>
      )}

      <Section title="Einstellungen">
        <Card>
          {recordingsSupported && (
            <Row style={{ paddingVertical: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium">Aufnahmen behalten</Text>
                <Text variant="small" tone="secondary">
                  Ältere werden automatisch gelöscht
                </Text>
              </View>
              <IconButton icon="remove" size={36} accessibilityLabel="Weniger" testID="camera-max-minus" onPress={() => setMax(s.maxRecordings - 1)} />
              <Text variant="number" style={{ minWidth: 28, textAlign: 'center' }} testID="camera-max-value">
                {s.maxRecordings}
              </Text>
              <IconButton icon="add" size={36} accessibilityLabel="Mehr" testID="camera-max-plus" onPress={() => setMax(s.maxRecordings + 1)} />
            </Row>
          )}
          <ToggleRow label="Wiederholungen ansagen" description="Zählt laut mit und sagt Korrekturen an" value={s.voice} onChange={(v) => saveFormSettings({ voice: v })} testID="camera-voice" />
          <View style={{ gap: 6, paddingTop: spacing.sm }}>
            <Text variant="bodyMedium">Genauigkeit</Text>
            <Segmented
              options={[
                { value: 'full', label: 'Präzise' },
                { value: 'lite', label: 'Schnell (ältere Handys)' },
              ]}
              value={s.accuracy}
              onChange={(v) => saveFormSettings({ accuracy: v })}
              testIDPrefix="camera-accuracy"
            />
          </View>
        </Card>
      </Section>

      <Text variant="small" tone="muted">
        Die Erkennung läuft komplett auf deinem Handy. Kein Video verlässt das Gerät. Die Stange und Kurzhanteln verfolgt die App über deine Hände.
      </Text>
    </Screen>
  );
}
