/** Enter a set by voice: "80 Kilo, 8 Wiederholungen". Typing (or the keyboard's dictation key) works the same way. */
import { useEffect, useRef, useState } from 'react';
import { View, type TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatKg, parseSpokenSet } from '@gymolingo/core';
import { Sheet } from '@/ui/Sheet';
import { Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { colors, radius, spacing } from '@/ui/theme';
import { listen, speechSupported, type SpeechError } from '@/lib/speech';
import { haptic } from '@/lib/haptics';

const ERROR_TEXT: Record<SpeechError, string> = {
  blocked: 'Das Mikrofon ist gesperrt. Erlaube es in den Browser-Einstellungen oder tippe unten.',
  nothing: 'Nichts verstanden. Versuch es noch einmal oder tippe unten.',
  unavailable: 'Die Spracherkennung geht hier nicht. Tippe unten ins Feld und nutze das Mikrofon auf der Tastatur.',
};

export function VoiceSheet({ visible, onClose, exerciseName, setLabel, defaultWeight, onSave }: { visible: boolean; onClose: () => void; exerciseName: string; setLabel: string; defaultWeight: number; onSave: (v: { weight_kg: number; reps: number; rir: number | null }) => void }) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<SpeechError | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const input = useRef<TextInput>(null);

  const start = () => {
    stop.current?.();
    setText('');
    setError(null);
    setListening(true);
    stop.current = listen({
      onText: setText,
      onError: (e) => {
        setError(e);
        setListening(false);
      },
      onEnd: () => setListening(false),
    });
  };

  // the sheet is opened by a tap on the microphone: listen right away
  useEffect(() => {
    if (!visible) return;
    if (speechSupported()) start();
    else {
      setText('');
      setListening(false);
      setError('unavailable');
    }
    return () => {
      stop.current?.();
      stop.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const p = parseSpokenSet(text);
  const weight = p.weight_kg ?? defaultWeight;
  const reps = p.reps;
  const understood = p.weight_kg !== null || p.reps !== null;

  return (
    <Sheet visible={visible} onClose={onClose} title={exerciseName} subtitle={setLabel} testID="voice-sheet">
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, minHeight: 116, justifyContent: 'center', gap: 4 }}>
        {understood ? (
          <>
            <Text variant="display" testID="voice-result">
              {formatKg(weight)} × {reps ?? '?'}
            </Text>
            <Text variant="small" tone="secondary">
              {reps === null ? 'Wie viele Wiederholungen?' : p.rir !== null ? `RIR ${p.rir}` : p.weight_kg === null ? 'Gewicht übernommen' : `„${text}“`}
            </Text>
          </>
        ) : (
          <>
            <Row gap={spacing.sm}>
              {listening && <Ionicons name="mic" size={20} color={colors.accent} />}
              <Text variant="h3">{listening ? 'Ich höre zu' : error ? 'Tippen oder diktieren' : 'Bereit'}</Text>
            </Row>
            <Text variant="small" tone="secondary" testID="voice-hint">
              {error ? ERROR_TEXT[error] : text ? `„${text}“` : 'Sag zum Beispiel: 80 Kilo, 8 Wiederholungen, 2 im Tank.'}
            </Text>
          </>
        )}
      </View>
      <Input
        ref={input}
        testID="voice-text"
        value={text}
        onChangeText={(v) => {
          stop.current?.();
          setListening(false);
          setText(v);
        }}
        placeholder="80 Kilo 8 Wiederholungen"
        accessibilityLabel="Satz als Text"
      />
      <Row>
        {speechSupported() && <Button testID="voice-again" title={listening ? 'Hört zu' : 'Nochmal'} icon="mic-outline" variant="secondary" style={{ flex: 1 }} disabled={listening} onPress={start} />}
        <Button
          testID="voice-save"
          title="Satz abhaken"
          icon="checkmark"
          style={{ flex: 1.4 }}
          disabled={reps === null}
          onPress={() => {
            if (reps === null) return;
            haptic('success');
            onSave({ weight_kg: weight, reps, rir: p.rir });
            onClose();
          }}
        />
      </Row>
      {speechSupported() && (
        <Text variant="caption" tone="muted">
          Die Sprache wird vom Browser erkannt (bei Android über Google, beim iPhone über Apple).
        </Text>
      )}
    </Sheet>
  );
}
