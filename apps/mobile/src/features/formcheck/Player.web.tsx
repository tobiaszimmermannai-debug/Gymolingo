/** Plays a local form check recording (by default only the part with the reps); share/save and delete. */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Screen, Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { colors, radius, spacing } from '@/ui/theme';
import { confirm } from '@/lib/dialog';
import { deleteRecording, getRecordingBlob, listRecordings, type RecordingMeta } from './recordings.web';
import { recordingGroup } from './recordingGroup';
import { STATUS_COLORS } from './settings';

export function RecordingPlayer({ id }: { id: string }) {
  const [meta, setMeta] = useState<RecordingMeta | null | undefined>(undefined);
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  /** other recordings of the same exercise to compare with */
  const [others, setOthers] = useState(0);
  const [part, setPart] = useState<'reps' | 'all'>('reps');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    Promise.all([listRecordings(), getRecordingBlob(id)])
      .then(([all, b]) => {
        if (!alive) return;
        const mine = all.find((r) => r.id === id) ?? null;
        setMeta(mine);
        setOthers(mine ? all.filter((r) => recordingGroup(r) === recordingGroup(mine)).length - 1 : 0);
        if (b) {
          objectUrl = URL.createObjectURL(b);
          setUrl(objectUrl);
          setBlob(b);
        }
      })
      .catch(() => alive && setMeta(null));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);

  const ext = meta?.mimeType.includes('mp4') ? 'mp4' : 'webm';
  const fileName = meta ? `gymbuddy-${meta.exercise}-${meta.createdAt.slice(0, 10)}.${ext}` : 'aufnahme';

  const trimmed = !!meta && (meta.trimStartMs !== undefined || meta.trimEndMs !== undefined);
  const onlyReps = trimmed && part === 'reps';
  const startS = (meta?.trimStartMs ?? 0) / 1000;
  const endS = meta?.trimEndMs !== undefined ? meta.trimEndMs / 1000 : null;

  // jump to the first rep and stop after the last one
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !url) return;
    const toStart = () => {
      if (onlyReps && (v.currentTime < startS - 0.2 || (endS !== null && v.currentTime >= endS))) v.currentTime = startS;
    };
    const onTime = () => {
      if (onlyReps && endS !== null && v.currentTime >= endS) {
        v.pause();
        v.currentTime = startS;
      }
    };
    if (v.readyState >= 1) toStart();
    v.addEventListener('loadedmetadata', toStart);
    v.addEventListener('play', toStart);
    v.addEventListener('timeupdate', onTime);
    return () => {
      v.removeEventListener('loadedmetadata', toStart);
      v.removeEventListener('play', toStart);
      v.removeEventListener('timeupdate', onTime);
    };
  }, [url, onlyReps, startS, endS]);

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: blob.type });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Form-Check' }).catch(() => undefined);
      return;
    }
    const a = document.createElement('a');
    a.href = url ?? '';
    a.download = fileName;
    a.click();
  };

  return (
    <Screen title={meta ? meta.label ?? FORM_EXERCISE_MAP[meta.exercise]?.label ?? 'Aufnahme' : 'Aufnahme'} subtitle={meta ? new Date(meta.createdAt).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : undefined} back testID="recording-screen">
      {meta === undefined ? (
        <ActivityIndicator color={colors.accent} />
      ) : !meta || !url ? (
        <Card>
          <Text tone="secondary">Diese Aufnahme gibt es nicht mehr.</Text>
        </Card>
      ) : (
        <>
          <View style={{ borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#000' }}>
            <video ref={videoRef} src={url} controls playsInline style={{ width: '100%', maxHeight: '70vh', display: 'block', background: '#000' }} data-testid="recording-video" />
          </View>
          {trimmed && (
            <Segmented
              options={[
                { value: 'reps', label: 'Nur die Übung' },
                { value: 'all', label: 'Ganzes Video' },
              ]}
              value={part}
              onChange={setPart}
              testIDPrefix="recording-part"
            />
          )}
          <Row gap={spacing.sm}>
            {[
              ['Wdh.', meta.reps, colors.text],
              ['Sauber', meta.good, STATUS_COLORS.good],
              ['Okay', meta.ok, STATUS_COLORS.ok],
              ['Korrigieren', meta.bad, STATUS_COLORS.bad],
            ].map(([label, value, c]) => (
              <Card key={label as string} padding={spacing.sm} style={{ flex: 1 }}>
                <Text variant="number" color={c as string}>
                  {String(value)}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {label as string}
                </Text>
              </Card>
            ))}
          </Row>
          {others > 0 && <Button title="Mit anderer Aufnahme vergleichen" icon="copy-outline" variant="secondary" onPress={() => router.push(`/camera/compare?item=${encodeURIComponent(recordingGroup(meta))}&id=${id}`)} testID="recording-compare" />}
          <Button title="Teilen oder speichern" icon="share-outline" onPress={share} testID="recording-share" />
          <Button
            title="Aufnahme löschen"
            icon="trash-outline"
            variant="ghost"
            testID="recording-delete"
            onPress={async () => {
              if (!(await confirm('Aufnahme löschen?', 'Sie wird von diesem Gerät entfernt.', 'Löschen', true))) return;
              await deleteRecording(id);
              router.back();
            }}
          />
          <Text variant="small" tone="muted">
            Gespeichert nur auf diesem Gerät, nie auf dem Server.
          </Text>
        </>
      )}
    </Screen>
  );
}
