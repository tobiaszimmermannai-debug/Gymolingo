/**
 * Live camera form check (web/PWA): camera image with skeleton, traffic light
 * (green clean, yellow okay, red correct), coaching cue, rep counter at the
 * bottom, voice counting and local recordings.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createFormAnalyzer, FORM_EXERCISE_MAP, FORM_EXERCISES, STATUS_LABEL_DE, type FormAnalyzer, type FormExerciseId, type FormFeedback, type RepResult, type SetSummary } from '@gymolingo/core';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { colors, radius, spacing } from '@/ui/theme';
import { useDB, uuid } from '@/data/store';
import { addSet, toggleSetComplete, updateSet } from '@/data/actions';
import { createPoseDetector, type DetectedPose, type PoseDetector } from './detector.web';
import { drawHud, drawScene, viewFit } from './draw.web';
import { saveRecording, recordingsSupported } from './recordings.web';
import { FORM_ICONS, saveFormSettings, STATUS_COLORS, useFormSettings, VIEW_LABEL } from './settings';

type CamState = 'starting' | 'ready' | 'denied' | 'unsupported' | 'error';
const MAX_RECORD_MS = 3 * 60 * 1000;
const glass = { backgroundColor: 'rgba(11,12,14,0.62)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' } as object;

function pickMime(): string {
  const candidates = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return candidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) ?? '';
}

function speak(text: string) {
  try {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    u.rate = 1.15;
    window.speechSynthesis.speak(u);
  } catch {
    /* no voice output on this device */
  }
}

function CircleButton({ icon, onPress, label, testID, active }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string; testID?: string; active?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }, glass, active ? { backgroundColor: colors.accentSoft } : null]}>
      <Ionicons name={icon} size={20} color={active ? colors.accent : colors.text} />
    </Pressable>
  );
}

export function LiveView({ initialExercise, workout }: { initialExercise: FormExerciseId; workout?: { sessionId: string; exerciseId: string } }) {
  const settings = useFormSettings();
  const insets = useSafeAreaInsets();
  const [exerciseId, setExerciseId] = useState<FormExerciseId>(initialExercise);
  const [facing, setFacing] = useState<'user' | 'environment'>(settings.facing);
  const [cam, setCam] = useState<CamState>('starting');
  const [model, setModel] = useState<'loading' | 'ready' | 'error'>('loading');
  const [fb, setFb] = useState<FormFeedback | null>(null);
  const [reps, setReps] = useState<RepResult[]>([]);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [sheet, setSheet] = useState<null | 'exercise' | 'summary'>(null);
  const [summary, setSummary] = useState<SetSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const ex = FORM_EXERCISE_MAP[exerciseId];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const analyzerRef = useRef<FormAnalyzer>(createFormAnalyzer(initialExercise));
  const detectorRef = useRef<PoseDetector | null>(null);
  const poseRef = useRef<DetectedPose | null>(null);
  const fbRef = useRef<FormFeedback | null>(null);
  const voiceRef = useRef(settings.voice);
  /** CSS px at the bottom covered by the controls */
  const reservedRef = useRef(0);
  const lastCueSpoken = useRef(0);
  const rec = useRef<{ recorder: MediaRecorder; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; chunks: Blob[]; start: number; repsAtStart: number; mime: string } | null>(null);
  voiceRef.current = settings.voice;

  // analyzer per exercise
  useEffect(() => {
    analyzerRef.current = createFormAnalyzer(exerciseId);
    fbRef.current = null;
    setFb(null);
    setReps([]);
  }, [exerciseId]);

  // camera
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setCam('starting');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam('unsupported');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(async (s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const v = videoRef.current!;
        v.srcObject = s;
        await v.play().catch(() => undefined);
        setCam('ready');
      })
      .catch((e: Error) => !cancelled && setCam(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'denied' : 'error'));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  // pose model
  useEffect(() => {
    let alive = true;
    setModel('loading');
    createPoseDetector(settings.accuracy)
      .then((d) => {
        if (!alive) return d.close();
        detectorRef.current = d;
        setModel('ready');
      })
      .catch(() => alive && setModel('error'));
    return () => {
      alive = false;
      detectorRef.current?.close();
      detectorRef.current = null;
    };
  }, [settings.accuracy]);

  // keep the screen on
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } };
    nav.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, []);

  const onRep = useCallback((r: RepResult) => {
    setReps((list) => [...list, r]);
    navigator.vibrate?.(r.status === 'bad' ? [40, 60, 40] : 30);
    if (!voiceRef.current) return;
    speak(String(r.index));
    if (r.status === 'bad' && Date.now() - lastCueSpoken.current > 4000) {
      lastCueSpoken.current = Date.now();
      setTimeout(() => speak(r.cue), 600);
    }
  }, []);

  // render + analysis loop
  useEffect(() => {
    let raf = 0;
    let lastDetect = 0;
    let lastUi = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const t = performance.now();
      const detector = detectorRef.current;
      if (detector && t - lastDetect >= 30) {
        lastDetect = t;
        let pose: DetectedPose | null = null;
        try {
          pose = detector.detect(video, t);
        } catch {
          pose = null;
        }
        poseRef.current = pose;
        const f = analyzerRef.current.update({ t, aspect: vw / vh, image: pose?.image ?? [], world: pose?.world ?? null });
        fbRef.current = f;
        if (f.rep) onRep(f.rep);
        if (f.rep || t - lastUi > 80) {
          lastUi = t;
          setFb(f);
        }
      }
      const f = fbRef.current;
      const mirror = facing === 'user';
      const ctx = canvas.getContext('2d');
      const areaH = Math.max(h * 0.5, h - reservedRef.current * dpr);
      if (ctx) drawScene(ctx, video, viewFit(w, areaH, vw, vh), mirror, poseRef.current?.image ?? null, f?.status ?? 'none', f?.trails ?? [], dpr);
      const r = rec.current;
      if (r) {
        drawScene(r.ctx, video, { dx: 0, dy: 0, dw: r.canvas.width, dh: r.canvas.height }, mirror, poseRef.current?.image ?? null, f?.status ?? 'none', f?.trails ?? [], r.canvas.width / 720);
        drawHud(r.ctx, FORM_EXERCISE_MAP[analyzerRef.current.exercise.id].label, (f?.reps ?? 0) - r.repsAtStart, f?.status ?? 'none', f?.cue ?? null);
        if (Date.now() - r.start > MAX_RECORD_MS) stopRecording();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing, onRep]);

  // recording timer
  useEffect(() => {
    if (recordingSince === null) return;
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, [recordingSince]);

  useEffect(() => () => rec.current?.recorder.state === 'recording' ? rec.current.recorder.stop() : undefined, []);

  function startRecording() {
    const video = videoRef.current;
    if (!video?.videoWidth || !recordingsSupported) return setToast('Aufnahme wird von diesem Browser nicht unterstützt.');
    const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * k);
    canvas.height = Math.round(video.videoHeight * k);
    const ctx = canvas.getContext('2d');
    const capture = (canvas as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream }).captureStream;
    if (!ctx || !capture) return setToast('Aufnahme wird von diesem Browser nicht unterstützt.');
    const mime = pickMime();
    const recorder = new MediaRecorder(capture.call(canvas, 30), { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 3_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const state = { recorder, canvas, ctx, chunks, start: Date.now(), repsAtStart: fbRef.current?.reps ?? 0, mime };
    recorder.onstop = () => void finishRecording(state);
    rec.current = state;
    recorder.start(1000);
    setRecordingSince(Date.now());
  }

  function stopRecording() {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    setRecordingSince(null);
    if (r.recorder.state !== 'inactive') r.recorder.stop();
  }

  async function finishRecording(r: NonNullable<typeof rec.current>) {
    const all = analyzerRef.current.summary().results.slice(r.repsAtStart);
    const thumb = document.createElement('canvas');
    const tw = 240;
    thumb.width = tw;
    thumb.height = Math.round((tw * r.canvas.height) / r.canvas.width);
    thumb.getContext('2d')?.drawImage(r.canvas, 0, 0, thumb.width, thumb.height);
    const blob = new Blob(r.chunks, { type: r.mime || r.chunks[0]?.type || 'video/webm' });
    try {
      await saveRecording(
        {
          id: uuid(),
          createdAt: new Date().toISOString(),
          exercise: analyzerRef.current.exercise.id,
          reps: all.length,
          good: all.filter((x) => x.status === 'good').length,
          ok: all.filter((x) => x.status === 'ok').length,
          bad: all.filter((x) => x.status === 'bad').length,
          durationMs: Date.now() - r.start,
          mimeType: blob.type,
          size: blob.size,
          thumb: thumb.toDataURL('image/jpeg', 0.7),
        },
        blob,
        settings.maxRecordings,
      );
      setToast(`Aufnahme gespeichert (nur auf diesem Gerät, max. ${settings.maxRecordings})`);
    } catch {
      setToast('Aufnahme konnte nicht gespeichert werden (Speicher voll?).');
    }
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const finishSet = () => {
    if (rec.current) stopRecording();
    setSummary(analyzerRef.current.summary());
    setSheet('summary');
  };

  const newSet = () => {
    analyzerRef.current.reset();
    fbRef.current = null;
    setFb(null);
    setReps([]);
    setSheet(null);
  };

  const applyToWorkout = (count: number) => {
    if (!workout) return;
    const sets = Object.values(useDB.getState().tables.workout_sets)
      .filter((s) => !s.deleted && s.session_id === workout.sessionId && s.exercise_id === workout.exerciseId && !s.completed)
      .sort((a, b) => a.set_index - b.set_index);
    const target = sets[0] ?? addSet(workout.sessionId, workout.exerciseId);
    updateSet(target.id, { reps: count });
    const fresh = useDB.getState().tables.workout_sets[target.id];
    if (fresh && !fresh.completed) toggleSetComplete(fresh);
    router.back();
  };

  const status = fb?.status ?? 'none';
  const color = STATUS_COLORS[status];
  const ready = cam === 'ready' && model === 'ready';
  const recSecs = recordingSince ? Math.floor((now - recordingSince) / 1000) : 0;
  const showSetup = ready && (!fb || !fb.visible || !fb.ready);

  return (
    <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }} testID="live-screen">
      <video ref={videoRef} playsInline muted autoPlay style={{ position: 'absolute', width: 2, height: 2, opacity: 0, pointerEvents: 'none' }} />
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transition: 'box-shadow 220ms ease', boxShadow: ready && fb?.visible ? `inset 0 0 0 3px ${color}cc, inset 0 0 120px ${color}55` : 'none' }} />

      {/* top bar */}
      <View style={{ position: 'absolute', top: insets.top + spacing.sm, left: spacing.md, right: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <CircleButton icon="close" label="Schließen" testID="live-close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/camera'))} />
          <Pressable onPress={() => setSheet('exercise')} testID="live-exercise" accessibilityRole="button" accessibilityLabel={`Übung: ${ex.label}`} style={[{ flex: 1, height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.md }, glass]}>
            <Ionicons name={FORM_ICONS[exerciseId]} size={16} color={colors.accent} />
            <Text variant="bodyMedium" numberOfLines={1}>
              {ex.label}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </Pressable>
          <CircleButton icon={settings.voice ? 'volume-high' : 'volume-mute'} active={settings.voice} label="Sprachansage" testID="live-voice" onPress={() => saveFormSettings({ voice: !settings.voice })} />
          <CircleButton
            icon="camera-reverse"
            label="Kamera wechseln"
            testID="live-flip"
            onPress={() => {
              const next = facing === 'user' ? 'environment' : 'user';
              setFacing(next);
              saveFormSettings({ facing: next });
            }}
          />
        </View>

        {ready && fb && (
          <View style={{ alignItems: 'flex-start', gap: 6 }}>
            <View testID="live-status" accessibilityLabel={`Status: ${STATUS_LABEL_DE[status]}`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill }, glass]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
              <Text variant="smallMedium" color={color}>
                {STATUS_LABEL_DE[status]}
              </Text>
            </View>
            {fb.cue && (
              <Text variant="h2" testID="live-cue" style={{ textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 12, maxWidth: 420 }}>
                {fb.cue}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* loading / errors */}
      {(cam !== 'ready' || model !== 'ready') && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }} pointerEvents="box-none">
          <View style={[{ borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', gap: spacing.md, maxWidth: 360 }, glass]} testID="live-loading">
            {cam === 'denied' ? (
              <>
                <Ionicons name="videocam-off-outline" size={32} color={colors.warning} />
                <Text variant="h3" style={{ textAlign: 'center' }}>
                  Kamera nicht erlaubt
                </Text>
                <Text tone="secondary" style={{ textAlign: 'center' }}>
                  Erlaube den Kamera-Zugriff für diese Seite (iPhone: Einstellungen → Safari → Kamera) und öffne den Form-Check neu.
                </Text>
              </>
            ) : cam === 'unsupported' || cam === 'error' ? (
              <>
                <Ionicons name="alert-circle-outline" size={32} color={colors.warning} />
                <Text tone="secondary" style={{ textAlign: 'center' }}>
                  {cam === 'unsupported' ? 'Dieser Browser bietet keinen Kamerazugriff.' : 'Die Kamera konnte nicht gestartet werden.'}
                </Text>
              </>
            ) : model === 'error' ? (
              <>
                <Ionicons name="cloud-offline-outline" size={32} color={colors.warning} />
                <Text tone="secondary" style={{ textAlign: 'center' }}>
                  Die Bewegungserkennung konnte nicht geladen werden. Beim ersten Start braucht sie einmal Internet.
                </Text>
              </>
            ) : (
              <>
                <ActivityIndicator color={colors.accent} />
                <Text tone="secondary" style={{ textAlign: 'center' }} testID="live-model-state">
                  {cam === 'starting' ? 'Kamera startet' : 'Bewegungserkennung wird geladen'}
                </Text>
              </>
            )}
          </View>
        </View>
      )}

      {showSetup && !sheet && (
        <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 236, alignItems: 'center' }} pointerEvents="none">
          <View style={[{ borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', maxWidth: 420 }, glass]} testID="live-setup">
            <Ionicons name="phone-portrait-outline" size={22} color={colors.accent} />
            <Text variant="small" style={{ flex: 1 }}>
              {ex.setup}
            </Text>
          </View>
        </View>
      )}

      {toast && (
        <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 236, alignItems: 'center' }} pointerEvents="none">
          <View style={[{ borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }, glass]} testID="live-toast">
            <Text variant="smallMedium">{toast}</Text>
          </View>
        </View>
      )}

      {/* bottom panel: rep counter */}
      <View
        onLayout={(e) => (reservedRef.current = e.nativeEvent.layout.height + insets.bottom + spacing.md - 20)}
        style={[{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: insets.bottom + spacing.md, borderRadius: radius.xxl, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }, glass]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, minHeight: 10 }} testID="live-rep-dots">
          {reps.slice(-12).map((r) => (
            <View key={r.index} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STATUS_COLORS[r.status] }} accessibilityLabel={`Wiederholung ${r.index}: ${STATUS_LABEL_DE[r.status]}`} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <CircleButton icon="refresh" label="Zähler zurücksetzen" testID="live-reset" onPress={newSet} />
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text testID="live-reps" style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 64, lineHeight: 68, letterSpacing: -2, color: colors.text, fontVariant: ['tabular-nums'] }}>
              {fb?.reps ?? 0}
            </Text>
            <Text variant="caption" tone="secondary">
              Wiederholungen
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Pressable
              onPress={() => (recordingSince ? stopRecording() : startRecording())}
              disabled={!ready}
              testID="live-record"
              accessibilityRole="button"
              accessibilityLabel={recordingSince ? 'Aufnahme stoppen' : 'Aufnahme starten'}
              style={{ alignItems: 'center', gap: 4, opacity: ready ? 1 : 0.4 }}
            >
              <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: recordingSince ? 20 : 38, height: recordingSince ? 20 : 38, borderRadius: recordingSince ? 5 : 19, backgroundColor: colors.danger }} />
              </View>
              <Text variant="caption" tone={recordingSince ? 'danger' : 'secondary'} testID="live-record-time">
                {recordingSince ? `${Math.floor(recSecs / 60)}:${String(recSecs % 60).padStart(2, '0')}` : 'Aufnahme'}
              </Text>
            </Pressable>
          </View>
        </View>
        <Button title="Satz beenden" variant="secondary" size="sm" icon="checkmark" onPress={finishSet} testID="live-finish" />
      </View>

      {sheet && (
        <Pressable style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setSheet(null)} accessibilityLabel="Schließen">
          <Pressable onPress={() => undefined} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '80%', backgroundColor: colors.bgElevated, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg, borderWidth: 1, borderColor: colors.border }}>
            {sheet === 'exercise' ? (
              <>
                <Text variant="h2" style={{ marginBottom: spacing.md }}>
                  Übung wählen
                </Text>
                <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
                  {FORM_EXERCISES.map((e) => (
                    <Pressable
                      key={e.id}
                      testID={`live-pick-${e.id}`}
                      onPress={() => {
                        setExerciseId(e.id);
                        saveFormSettings({ exercise: e.id });
                        setSheet(null);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: e.id === exerciseId ? colors.accentSoft : colors.surface }}
                    >
                      <Ionicons name={FORM_ICONS[e.id]} size={20} color={e.id === exerciseId ? colors.accent : colors.textSecondary} />
                      <Text variant="bodyMedium" style={{ flex: 1 }}>
                        {e.label}
                      </Text>
                      <Text variant="small" tone="secondary">
                        {VIEW_LABEL[e.recommended]}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : summary ? (
              <View testID="summary-sheet" style={{ gap: spacing.md }}>
                <Text variant="h2">{ex.label}</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  {[
                    ['Wiederholungen', summary.reps, colors.text],
                    ['Sauber', summary.good, STATUS_COLORS.good],
                    ['Okay', summary.ok, STATUS_COLORS.ok],
                    ['Korrigieren', summary.bad, STATUS_COLORS.bad],
                  ].map(([label, value, c]) => (
                    <View key={label as string} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 2 }}>
                      <Text variant="number" color={c as string}>
                        {String(value)}
                      </Text>
                      <Text variant="small" tone="secondary" numberOfLines={1}>
                        {label as string}
                      </Text>
                    </View>
                  ))}
                </View>
                {summary.avgOutMs !== null && summary.avgBackMs !== null && (
                  <Text variant="small" tone="secondary">
                    Tempo Ø {(summary.avgOutMs / 1000).toFixed(1).replace('.', ',')} s {ex.direction === 'up' ? 'hoch' : 'runter'} · {(summary.avgBackMs / 1000).toFixed(1).replace('.', ',')} s {ex.direction === 'up' ? 'runter' : 'hoch'}
                  </Text>
                )}
                {summary.results.filter((r) => r.status !== 'good').length > 0 && (
                  <View style={{ gap: 4 }}>
                    {[...new Set(summary.results.filter((r) => r.status !== 'good').map((r) => r.cue))].slice(0, 3).map((cue) => (
                      <View key={cue} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                        <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
                        <Text variant="small">{cue}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {workout && summary.reps > 0 && <Button title={`${summary.reps} Wdh. als Satz eintragen`} icon="add-circle-outline" onPress={() => applyToWorkout(summary.reps)} testID="summary-apply" />}
                <Button title="Nächster Satz" icon="refresh" variant={workout ? 'secondary' : 'primary'} onPress={newSet} testID="summary-next" />
                <Button title="Fertig" variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/camera'))} testID="summary-done" />
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}
