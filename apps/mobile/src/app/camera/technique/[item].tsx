import { useMemo } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { cleanPct, formatDateDE, techniqueSummary, todayISO } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { List, ListRow } from '@/ui/List';
import { LineChart } from '@/ui/Charts';
import { colors, spacing } from '@/ui/theme';
import { choiceName } from '@/features/formcheck/choices';
import { recordingGroup, useRecordings } from '@/features/formcheck/recordings';
import { clearTechnique, useTechnique } from '@/features/formcheck/technique';
import { confirm } from '@/lib/dialog';

/** Technique of one exercise over time: share of clean reps, most common mistake, last sets. */
export default function TechniqueDetail() {
  const { item } = useLocalSearchParams<{ item: string }>();
  const entries = useTechnique();
  const { items: recordings } = useRecordings();
  const t = useMemo(() => techniqueSummary(entries, item), [entries, item]);
  const sets = useMemo(() => entries.filter((e) => e.item === item && cleanPct(e) !== null).reverse(), [entries, item]);
  const videos = recordings.filter((r) => recordingGroup(r) === item).length;
  const start = () => router.push(`/camera/live?item=${encodeURIComponent(item)}`);

  if (!t)
    return (
      <Screen title={choiceName(item)} back testID="technique-detail">
        <Text tone="secondary">Noch keine Sätze vor der Kamera.</Text>
        <Button title="Kamera starten" icon="videocam" onPress={start} />
      </Screen>
    );

  const lastDay = t.series[t.series.length - 1].x;
  const trend = t.delta === null ? null : t.delta === 0 ? 'Gleich wie davor' : `${Math.abs(t.delta)} Punkte ${t.delta > 0 ? 'besser' : 'schlechter'} als davor`;

  return (
    <Screen title={t.label} subtitle={`${t.sets} ${t.sets === 1 ? 'Satz' : 'Sätze'}, ${t.reps} Wiederholungen`} back testID="technique-detail">
      <Card>
        <Row style={{ alignItems: 'flex-end' }}>
          <Text variant="display" testID="technique-pct">
            {t.lastPct} %
          </Text>
          <View style={{ flex: 1, paddingBottom: 4 }}>
            <Text variant="bodyMedium">sauber {lastDay === todayISO() ? 'heute' : `am ${formatDateDE(lastDay)}`}</Text>
            {trend && (
              <Text variant="small" color={t.delta! > 0 ? colors.success : t.delta! < 0 ? colors.warning : colors.textSecondary}>
                {trend}
              </Text>
            )}
          </View>
        </Row>
        <View style={{ marginTop: spacing.lg }}>
          {t.series.length > 1 ? (
            <LineChart series={[{ label: 'Sauber', color: colors.accent, points: t.series }]} unit="%" decimals={0} yMin={0} height={170} testID="technique-chart" />
          ) : (
            <Text variant="small" tone="secondary">
              Ab dem zweiten Trainingstag siehst du hier den Verlauf.
            </Text>
          )}
        </View>
      </Card>

      <Section title="Darauf achten">
        <Card>
          {t.topCue ? (
            <>
              <Text variant="bodyMedium" testID="technique-cue">
                {t.topCue.cue}
              </Text>
              <Text variant="small" tone="secondary">
                Kam in den letzten Sätzen bei {t.topCue.share} % der Wiederholungen vor.
              </Text>
            </>
          ) : (
            <Text tone="secondary">In den letzten Sätzen war alles sauber.</Text>
          )}
        </Card>
      </Section>

      <Row>
        <Button title="Kamera starten" icon="videocam" style={{ flex: 1 }} onPress={start} />
        {videos > 1 && <Button title="Vergleichen" icon="copy-outline" variant="secondary" style={{ flex: 1 }} testID="technique-compare" onPress={() => router.push(`/camera/compare?item=${encodeURIComponent(item)}`)} />}
      </Row>

      <Section title="Letzte Sätze">
        <List>
          {sets.slice(0, 10).map((e) => (
            <ListRow
              key={e.id}
              title={`${e.good + e.ok + e.bad} Wiederholungen, ${e.good} sauber`}
              subtitle={`${new Date(e.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${e.lossPct && e.lossPct >= 20 ? `, am Ende ${e.lossPct} % langsamer` : ''}`}
              right={<Text variant="bodyMedium">{cleanPct(e)} %</Text>}
            />
          ))}
        </List>
      </Section>
      <Button
        title="Verlauf löschen"
        variant="ghost"
        onPress={async () => {
          if (!(await confirm('Verlauf löschen?', `Die Technikwerte für ${t.label} werden von diesem Gerät entfernt. Videos bleiben.`, 'Löschen', true))) return;
          clearTechnique(item);
          router.back();
        }}
      />
    </Screen>
  );
}
