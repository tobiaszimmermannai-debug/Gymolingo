import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { addDays, parseISODate, toISODate, todayISO } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { colors, spacing } from '@/ui/theme';
import { confirm } from '@/lib/dialog';
import { recName, RecordingTile } from '@/features/formcheck/RecordingTile';
import { deleteRecording, recordingGroup, useRecordings, type RecordingMeta } from '@/features/formcheck/recordings';
import { useFormSettings } from '@/features/formcheck/settings';
import { shareRecordings } from '@/features/formcheck/shareRecording';

const dayLabel = (day: string) => {
  const today = todayISO();
  if (day === today) return 'Heute';
  if (day === addDays(today, -1)) return 'Gestern';
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return parseISODate(day).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) });
};
const megabytes = (list: RecordingMeta[]) => Math.max(1, Math.round(list.reduce((n, r) => n + (r.size || 0), 0) / 1_000_000));

/** All recordings by day, filter by exercise, select several to share or delete. */
export default function Gallery() {
  const { items, loading } = useRecordings();
  const { maxRecordings } = useFormSettings();
  const [filter, setFilter] = useState<string | null>(null);
  /** null: not selecting */
  const [picked, setPicked] = useState<string[] | null>(null);

  const exercises = useMemo(() => {
    const m = new Map<string, { key: string; name: string; count: number }>();
    for (const r of items) {
      const key = recordingGroup(r);
      const g = m.get(key);
      if (g) g.count++;
      else m.set(key, { key, name: recName(r), count: 1 });
    }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  }, [items]);
  // the last video of the filtered exercise was deleted: show everything again
  const active = exercises.find((e) => e.key === filter) ?? null;
  const shown = active ? items.filter((r) => recordingGroup(r) === active.key) : items;

  const days: { day: string; list: RecordingMeta[] }[] = [];
  for (const r of shown) {
    const day = toISODate(new Date(r.createdAt));
    const last = days[days.length - 1];
    if (last?.day === day) last.list.push(r);
    else days.push({ day, list: [r] });
  }

  const chosen = picked ? shown.filter((r) => picked.includes(r.id)) : [];
  const toggle = (id: string) => setPicked((p) => (p?.includes(id) ? p.filter((x) => x !== id) : [...(p ?? []), id]));

  const remove = async () => {
    const n = chosen.length;
    if (!(await confirm(n === 1 ? 'Aufnahme löschen?' : `${n} Aufnahmen löschen?`, n === 1 ? 'Sie wird von diesem Gerät entfernt.' : 'Sie werden von diesem Gerät entfernt.', 'Löschen', true))) return;
    for (const r of chosen) await deleteRecording(r.id);
    setPicked(null);
  };

  return (
    <Screen
      title={picked ? `${chosen.length} ausgewählt` : 'Aufnahmen'}
      subtitle={items.length ? `${items.length} ${items.length === 1 ? 'Video' : 'Videos'}, ${megabytes(items)} MB auf diesem Gerät` : undefined}
      back
      right={items.length > 0 ? <Button title={picked ? 'Fertig' : 'Auswählen'} size="sm" variant="secondary" onPress={() => setPicked(picked ? null : [])} testID="gallery-select" /> : undefined}
      footer={
        picked ? (
          <Row gap={spacing.sm}>
            <Button title="Teilen" icon="share-outline" disabled={!chosen.length} style={{ flex: 1 }} onPress={() => void shareRecordings(chosen)} testID="gallery-share" />
            <Button title="Löschen" icon="trash-outline" variant="secondary" disabled={!chosen.length} style={{ flex: 1 }} onPress={() => void remove()} testID="gallery-delete" />
          </Row>
        ) : undefined
      }
      testID="gallery-screen"
    >
      {loading ? (
        <ActivityIndicator color={colors.accent} />
      ) : !items.length ? (
        <Card>
          <Text tone="secondary" testID="gallery-empty">
            Noch keine Aufnahmen. Starte die Kamera und tippe auf den roten Knopf.
          </Text>
        </Card>
      ) : (
        <>
          {exercises.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -spacing.lg }} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
              <Chip label={`Alle ${items.length}`} selected={!active} onPress={() => setFilter(null)} testID="gallery-filter-all" />
              {exercises.map((e) => (
                <Chip key={e.key} label={`${e.name} ${e.count}`} selected={active?.key === e.key} onPress={() => setFilter(e.key)} testID={`gallery-filter-${e.key}`} />
              ))}
            </ScrollView>
          )}
          {active && !picked && (
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="small" tone="secondary" style={{ flex: 1 }} testID="gallery-count">
                {active.count} von {maxRecordings} Plätzen belegt
              </Text>
              {active.count > 1 && <Button title="Vergleichen" icon="copy-outline" size="sm" variant="secondary" onPress={() => router.push(`/camera/compare?item=${encodeURIComponent(active.key)}`)} testID="gallery-compare" />}
            </Row>
          )}
          {days.map((d) => (
            <Section key={d.day} title={dayLabel(d.day)}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.lg }} testID="gallery-day">
                {d.list.map((r) => (
                  <RecordingTile
                    key={r.id}
                    r={r}
                    width="48.5%"
                    caption={`${new Date(r.createdAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr, ${r.reps} Wdh., ${r.good} sauber`}
                    selected={picked ? picked.includes(r.id) : undefined}
                    onPress={() => (picked ? toggle(r.id) : router.push(`/camera/recording/${r.id}`))}
                    onLongPress={() => !picked && setPicked([r.id])}
                    testID="gallery-recording"
                  />
                ))}
              </View>
            </Section>
          ))}
        </>
      )}
    </Screen>
  );
}
