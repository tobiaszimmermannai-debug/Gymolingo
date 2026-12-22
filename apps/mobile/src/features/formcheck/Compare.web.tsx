/** Two recordings of the same exercise next to each other, started together at the first rep. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { cleanPct } from '@gymolingo/core';
import { Screen, Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button, IconButton } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { colors, radius, spacing } from '@/ui/theme';
import { getRecordingBlob, useRecordings, type RecordingMeta } from './recordings.web';
import { recordingGroup } from './recordingGroup';

/** shown before the first rep */
const LEAD_S = 1;
/** older recordings only know the trimmed start, which lies this far before the first rep */
const OLD_TRIM_PAD_MS = 1500;
const STEP_S = 0.2;

const startOf = (r: RecordingMeta) => Math.max(0, (r.repsStartMs ?? (r.trimStartMs !== undefined ? r.trimStartMs + OLD_TRIM_PAD_MS : 0)) / 1000 - LEAD_S);
const endOf = (r: RecordingMeta) => (r.trimEndMs ?? r.durationMs) / 1000;
const day = (r: RecordingMeta) => new Date(r.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const clock = (r: RecordingMeta) => new Date(r.createdAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

function useBlobUrl(id: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    setUrl(null);
    if (id)
      getRecordingBlob(id)
        .then((b) => {
          if (!alive || !b) return;
          made = URL.createObjectURL(b);
          setUrl(made);
        })
        .catch(() => undefined);
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id]);
  return url;
}

export function CompareView({ group, right }: { group: string; right?: string }) {
  const { items, loading } = useRecordings();
  // oldest first
  const list = useMemo(() => items.filter((r) => recordingGroup(r) === group).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [items, group]);
  const [pick, setPick] = useState<{ a?: string; b?: string }>({ b: right });
  const b = list.find((r) => r.id === pick.b) ?? list[list.length - 1];
  const a = list.find((r) => r.id === pick.a && r.id !== b?.id) ?? list.find((r) => r.id !== b?.id);
  const urlA = useBlobUrl(a?.id);
  const urlB = useBlobUrl(b?.id);
  const va = useRef<HTMLVideoElement | null>(null);
  const vb = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  /** width / height of the taller video, so landscape videos get no empty bars */
  const [ratio, setRatio] = useState<number | null>(null);

  const both = () =>
    [
      [va.current, a],
      [vb.current, b],
    ].filter((x): x is [HTMLVideoElement, RecordingMeta] => !!x[0] && !!x[1]);

  const seekAll = (offset: number) => {
    for (const [v, r] of both()) v.currentTime = Math.min(endOf(r), startOf(r) + Math.max(0, offset));
  };
  /** seconds since the common start (of the video that is further) */
  const offsetNow = () => Math.max(0, ...both().map(([v, r]) => v.currentTime - startOf(r)));

  const pause = () => {
    both().forEach(([v]) => v.pause());
    setPlaying(false);
  };
  const play = () => {
    // at the end: from the start again
    if (both().every(([v, r]) => v.currentTime >= endOf(r) - 0.15)) seekAll(0);
    else seekAll(offsetNow());
    for (const [v] of both()) {
      v.playbackRate = slow ? 0.5 : 1;
      void v.play().catch(() => undefined);
    }
    setPlaying(true);
  };

  // each video stops after its last rep, the other one keeps running
  const onTime = (v: HTMLVideoElement, r: RecordingMeta) => {
    if (v.currentTime >= endOf(r) && !v.paused) v.pause();
    if (both().every(([x]) => x.paused || x.ended)) setPlaying(false);
  };

  if (!a || !b)
    return (
      <Screen title="Videos vergleichen" back testID="compare-screen">
        {!loading && (
          <Card>
            <Text tone="secondary">Für den Vergleich brauchst du zwei Aufnahmen derselben Übung.</Text>
          </Card>
        )}
      </Screen>
    );

  const side = (r: RecordingMeta, url: string | null, ref: typeof va, id: 'a' | 'b') => (
    <View style={{ flex: 1, gap: spacing.sm }}>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000', aspectRatio: ratio ?? 9 / 16 }}>
        {url && (
          <video
            key={url}
            ref={ref}
            src={url}
            muted
            playsInline
            preload="auto"
            data-testid={`compare-video-${id}`}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              v.currentTime = startOf(r);
              if (v.videoWidth) setRatio((x) => Math.max(9 / 16, Math.min(x ?? Infinity, v.videoWidth / v.videoHeight)));
            }}
            onTimeUpdate={(e) => onTime(e.currentTarget, r)}
            onEnded={(e) => onTime(e.currentTarget, r)}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        )}
      </View>
      <View>
        <Text variant="bodyMedium" testID={`compare-date-${id}`}>
          {day(r)}, {clock(r)}
        </Text>
        <Text variant="small" tone="secondary">
          {r.reps} Wdh.{cleanPct(r) !== null ? `, ${cleanPct(r)} % sauber` : ''}
        </Text>
      </View>
    </View>
  );

  const chooser = (label: string, id: 'a' | 'b', current: RecordingMeta, other: RecordingMeta) => (
    <View style={{ gap: 6 }}>
      <Text variant="smallMedium" tone="secondary">
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {list
          .filter((r) => r.id !== other.id)
          .map((r) => (
            <Chip
              key={r.id}
              testID={`compare-pick-${id}`}
              label={`${day(r)}, ${clock(r)}`}
              selected={r.id === current.id}
              onPress={() => {
                pause();
                setRatio(null);
                setPick({ a: a.id, b: b.id, [id]: r.id });
              }}
            />
          ))}
      </ScrollView>
    </View>
  );

  return (
    <Screen title="Videos vergleichen" subtitle={b.label} back testID="compare-screen">
      <Row gap={spacing.sm} style={{ alignItems: 'flex-start' }}>
        {side(a, urlA, va, 'a')}
        {side(b, urlB, vb, 'b')}
      </Row>
      <Row gap={spacing.sm} style={{ justifyContent: 'center' }}>
        <IconButton icon="play-skip-back" size={44} accessibilityLabel="Von vorn" testID="compare-restart" onPress={() => seekAll(0)} />
        <IconButton
          icon="chevron-back"
          size={44}
          accessibilityLabel="Etwas zurück"
          onPress={() => {
            pause();
            seekAll(offsetNow() - STEP_S);
          }}
        />
        <Button title={playing ? 'Pause' : 'Abspielen'} icon={playing ? 'pause' : 'play'} onPress={playing ? pause : play} testID="compare-play" style={{ minWidth: 148 }} />
        <IconButton
          icon="chevron-forward"
          size={44}
          accessibilityLabel="Etwas vor"
          testID="compare-forward"
          onPress={() => {
            pause();
            seekAll(offsetNow() + STEP_S);
          }}
        />
        <Chip
          label="½×"
          selected={slow}
          testID="compare-slow"
          onPress={() => {
            setSlow(!slow);
            both().forEach(([v]) => (v.playbackRate = slow ? 1 : 0.5));
          }}
        />
      </Row>
      <Text variant="small" tone="secondary">
        Beide Videos starten gemeinsam mit der ersten Wiederholung. Mit den Pfeilen gehst du in kleinen Schritten zum tiefsten Punkt.
      </Text>
      {list.length > 2 && (
        <View style={{ gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg }}>
          {chooser('Links', 'a', a, b)}
          {chooser('Rechts', 'b', b, a)}
        </View>
      )}
    </Screen>
  );
}
