/** Plays a local form check recording; share/save and delete. */
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { FORM_EXERCISE_MAP } from '@gymolingo/core';
import { Screen, Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { colors, radius, spacing } from '@/ui/theme';
import { confirm } from '@/lib/dialog';
import { deleteRecording, getRecordingBlob, listRecordings, type RecordingMeta } from './recordings.web';
import { STATUS_COLORS } from './settings';

export function RecordingPlayer({ id }: { id: string }) {
  const [meta, setMeta] = useState<RecordingMeta | null | undefined>(undefined);
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);

  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    Promise.all([listRecordings(), getRecordingBlob(id)])
      .then(([all, b]) => {
        if (!alive) return;
        setMeta(all.find((r) => r.id === id) ?? null);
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
  const fileName = meta ? `gymolingo-${meta.exercise}-${meta.createdAt.slice(0, 10)}.${ext}` : 'aufnahme';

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
            <video src={url} controls playsInline style={{ width: '100%', maxHeight: '70vh', display: 'block', background: '#000' }} data-testid="recording-video" />
          </View>
          <Row gap={spacing.sm}>
            {[
              ['Wdh.', meta.reps, colors.text],
              ['Sauber', meta.good, STATUS_COLORS.good],
              ['Okay', meta.ok, STATUS_COLORS.ok],
              ['Korrigieren', meta.bad, STATUS_COLORS.bad],
            ].map(([label, value, c]) => (
              <Card key={label as string} padding={spacing.md} style={{ flex: 1 }}>
                <Text variant="number" color={c as string}>
                  {String(value)}
                </Text>
                <Text variant="small" tone="secondary" numberOfLines={1}>
                  {label as string}
                </Text>
              </Card>
            ))}
          </Row>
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
