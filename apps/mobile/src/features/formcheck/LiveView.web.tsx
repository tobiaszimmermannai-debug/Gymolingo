/**
 * Live camera form check (web/PWA): camera image with skeleton, traffic light
 * (green clean, yellow okay, red correct), coaching cue, rep counter at the
 * bottom with +/- correction (teaches the counter), voice coach for headphones,
 * start countdown and local recordings (limit per exercise).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  createFormAnalyzer,
  createObjectAnalyzer,
  createSkeletonView,
  estimateFatigue,
  fatigueCue,
  FORM_EXERCISE_MAP,
  formIdFor,
  ObjectTracker,
  STATUS_LABEL_DE,
  toGray,
  type FatigueEstimate,
  type FormAnalyzer,
  type FormExerciseId,
  type FormFeedback,
  type ObjectAnalyzer,
  type ObjectFeedback,
  type ObjectRep,
  type RepResult,
  type SetSummary,
  type SkeletonDrawing,
  type TrackResult,
} from '@gymolingo/core';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { colors, fonts, radius, spacing } from '@/ui/theme';
import { useDB, uuid } from '@/data/store';
import { addSet, toggleSetComplete, updateSet } from '@/data/actions';
import { createPoseDetector, type DetectedPose, type PoseDetector } from './detector.web';
import { drawHud, drawScene, viewFit, type Fit } from './draw.web';
import { countRecordings, saveRecording, recordingsSupported } from './recordings.web';
import { formIcon, saveFormSettings, STATUS_COLORS, useFormSettings } from './settings';
import { ExercisePicker } from './ExercisePicker';
import { choiceName } from './choices';
import { logTechnique } from './technique';

type CamState = 'starting' | 'ready' | 'denied' | 'unsupported' | 'error';
const MAX_RECORD_MS = 3 * 60 * 1000;
/** shorter recordings are accidental taps and are not saved */
const MIN_RECORD_MS = 2000;
/** taps on the record button closer than this are ignored */
const TAP_GUARD_MS = 1000;
/** kept around the reps when playing only the exercise */
const TRIM_PAD_MS = 1500;
/** width of the downscaled frames the object tracker works on */
const TRACK_W = 192;
/** a break this long between two reps starts a new set for the fatigue estimate */
const NEW_SET_GAP_MS = 20000;
const RIR_WORDS = ['keine mehr', 'noch etwa eine', 'noch etwa zwei', 'noch etwa drei'];

interface TrackedObject {
  tracker: ObjectTracker;
  analyzer: ObjectAnalyzer;
  /** free mode: reps come from the object instead of the body */
  counting: boolean;
  last: TrackResult | null;
  fb: ObjectFeedback | null;
}

const objRep = (r: ObjectRep): RepResult => ({ index: r.index, status: r.status, cue: r.cue, extreme: r.rom, outMs: r.durationMs / 2, backMs: r.durationMs / 2, t: r.t, speed: r.speed });

function objectSummary(a: ObjectAnalyzer): SetSummary {
  const s = a.summary();
  return { exercise: 'free', reps: s.reps, good: s.good, ok: s.ok, bad: s.bad, avgOutMs: null, avgBackMs: null, results: s.results.map(objRep), holdMs: 0 };
}

/** feedback shown while the reps come from the tracked object */
function objectFeedback(pose: FormFeedback | null, of: ObjectFeedback): FormFeedback {
  return { visible: true, view: pose?.view ?? null, status: of.status, cue: of.cue, reps: of.reps, phase: 'rest', ready: of.ready, metric: null, rep: null, lastRep: of.lastRep ? objRep(of.lastRep) : null, trails: [], holdMs: 0 };
}

const glass = { backgroundColor: 'rgba(11,12,14,0.62)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' } as object;

function pickMime(): string {
  const candidates = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return candidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) ?? '';
}

/** voice output (plays through headphones when connected); urgent drops what is still queued */
function speak(text: string, urgent = false) {
  try {
    if (!('speechSynthesis' in window)) return;
    if (urgent) window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    u.rate = 1.1;
    window.speechSynthesis.speak(u);
  } catch {
    /* no voice output on this device */
  }
}

let voiceUnlocked = false;
/** iPhone only plays speech after it was started once from a tap */
function unlockVoice() {
  if (voiceUnlocked) return;
  voiceUnlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis?.speak(u);
  } catch {
    /* ignore */
  }
}

const PRAISE = ['Sauber, weiter so', 'Stark, genau so', 'Gute Technik'];

function CircleButton({ icon, onPress, label, testID, active }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string; testID?: string; active?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }, glass, active ? { backgroundColor: colors.accentSoft } : null]}>
      <Ionicons name={icon} size={20} color={active ? colors.accent : colors.text} />
    </Pressable>
  );
}

function StepButton({ icon, onPress, label, testID }: { icon: 'add' | 'remove'; onPress: () => void; label: string; testID: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID} hitSlop={8} style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)' })}>
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

export function LiveView({ initialItem, workout }: { initialItem: string; workout?: { sessionId: string; exerciseId: string } }) {
  const settings = useFormSettings();
  const insets = useSafeAreaInsets();
  /** catalog / custom exercise id or pattern id; the analysis pattern follows from it */
  const [item, setItem] = useState(initialItem);
  const exerciseId: FormExerciseId = formIdFor(item);
  const label = choiceName(item);
  const [facing, setFacing] = useState<'user' | 'environment'>(settings.facing);
  const [cam, setCam] = useState<CamState>('starting');
  /** points found, but not confirmed as a body (rack, bar, bench) */
  const [unsure, setUnsure] = useState(false);
  const [model, setModel] = useState<'loading' | 'ready' | 'error'>('loading');
  const [fb, setFb] = useState<FormFeedback | null>(null);
  const [reps, setReps] = useState<RepResult[]>([]);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [sheet, setSheet] = useState<null | 'exercise' | 'summary' | 'replace'>(null);
  /** manual correction of the counter (+ missed rep, - false rep) */
  const [adj, setAdj] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [summary, setSummary] = useState<SetSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** guess of the reps left, from the speed of the lifting phase */
  const [fatigue, setFatigue] = useState<FatigueEstimate | null>(null);
  const [objUi, setObjUi] = useState<'off' | 'on' | 'lost'>('off');
  const ex = FORM_EXERCISE_MAP[exerciseId];
  const hold = ex.mode === 'hold';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const analyzerRef = useRef<FormAnalyzer>(createFormAnalyzer(exerciseId));
  const detectorRef = useRef<PoseDetector | null>(null);
  const skeletonRef = useRef<SkeletonDrawing | null>(null);
  const [skeletonView] = useState(createSkeletonView);
  const fbRef = useRef<FormFeedback | null>(null);
  const poseFbRef = useRef<FormFeedback | null>(null);
  const objRef = useRef<TrackedObject | null>(null);
  /** tap on the image (normalized video coordinates), handled in the next frame */
  const tapRef = useRef<{ x: number; y: number } | null>(null);
  const grayRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null>(null);
  const fitRef = useRef<Fit | null>(null);
  const labelRef = useRef(label);
  labelRef.current = label;
  const voiceRef = useRef(settings.voice);
  /** CSS px at the bottom covered by the controls */
  const reservedRef = useRef(0);
  const adjRef = useRef(0);
  adjRef.current = adj;
  const itemRef = useRef(item);
  itemRef.current = item;
  /** voice coach state */
  const coach = useRef({ lastCue: 0, lastVis: 0, hiddenSince: null as number | null, partialSaid: false, streak: 0 });
  /** fatigue of the current set: lifting speeds, lowest estimate announced so far */
  const effort = useRef({ speeds: [] as (number | null | undefined)[], said: 9, lastT: 0, est: null as FatigueEstimate | null });
  const fatigueOn = useRef(settings.fatigue);
  fatigueOn.current = settings.fatigue;
  /** reps of the current set that are already in the technique history */
  const logged = useRef(0);
  const [targetRir] = useState(() => {
    const t = useDB.getState().tables;
    const day = workout ? t.workout_sessions[workout.sessionId]?.plan_day_id : null;
    return (day ? Object.values(t.plan_exercises).find((p) => !p.deleted && p.plan_day_id === day && p.exercise_id === workout?.exerciseId)?.target_rir : null) ?? 2;
  });
  const lastTap = useRef(0);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const rec = useRef<{ recorder: MediaRecorder; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; chunks: Blob[]; start: number; end: number; t0: number; repsAtStart: number; adjAtStart: number; mime: string } | null>(null);
  voiceRef.current = settings.voice;
  const exerciseRef = useRef(exerciseId);
  exerciseRef.current = exerciseId;
  const holdRef = useRef(hold);
  holdRef.current = hold;
  const objUiRef = useRef(objUi);
  objUiRef.current = objUi;

  function clearEffort() {
    effort.current = { speeds: [], said: 9, lastT: 0, est: null };
    logged.current = 0;
    setFatigue(null);
  }

  // analyzer per exercise
  useEffect(() => {
    analyzerRef.current = createFormAnalyzer(formIdFor(item));
    const o = objRef.current;
    if (o) {
      o.analyzer = createObjectAnalyzer();
      o.counting = formIdFor(item) === 'free';
      o.fb = null;
    }
    fbRef.current = null;
    poseFbRef.current = null;
    setFb(null);
    setReps([]);
    setAdj(0);
    clearEffort();
    coach.current = { ...coach.current, partialSaid: false, streak: 0 };
  }, [item]);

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
    const c = coach.current;
    c.streak = r.status === 'good' ? c.streak + 1 : 0;
    // tiring: the lifting phase gets slower
    const e = effort.current;
    if (e.lastT && r.t - e.lastT > NEW_SET_GAP_MS) Object.assign(e, { speeds: [], said: 9 });
    e.lastT = r.t;
    e.speeds.push(r.speed);
    e.est = fatigueOn.current ? estimateFatigue(e.speeds) : null;
    setFatigue(e.est);
    const tired = fatigueCue(e.est, targetRir, e.said);
    if (tired) {
      e.said = e.est!.rir;
      if (tired.stop) setToast(tired.text);
    }
    if (!voiceRef.current) return;
    // the count first and right away, tips after it
    speak(String(Math.max(0, r.index + adjRef.current)), true);
    const now = Date.now();
    if (tired) {
      c.lastCue = now;
      setTimeout(() => speak(tired.text), 650);
    } else if (r.status !== 'good' && now - c.lastCue > 5000) {
      c.lastCue = now;
      setTimeout(() => speak(r.cue), 650);
    } else if (r.status === 'good' && c.streak > 0 && c.streak % 5 === 0 && now - c.lastCue > 5000) {
      c.lastCue = now;
      setTimeout(() => speak(PRAISE[(c.streak / 5 - 1) % PRAISE.length]), 650);
    }
  }, [targetRir]);

  /** coaching between reps: body out of the frame, partly hidden, red form during the rep */
  const coachFrame = (f: FormFeedback | null) => {
    if (!voiceRef.current || !f || objRef.current?.counting) return;
    const c = coach.current;
    const now = Date.now();
    if (!f.visible) {
      c.hiddenSince ??= now;
      if (now - c.hiddenSince > 3000 && now - c.lastVis > 15000 && (rec.current || f.ready)) {
        c.lastVis = now;
        speak(detectorRef.current?.unsure ? 'Ich erkenne deinen Körper nicht sicher. Stell das Handy etwas anders hin' : 'Ganzen Körper ins Bild bringen');
      }
      return;
    }
    c.hiddenSince = null;
    if (f.partial && !c.partialSaid) {
      c.partialSaid = true;
      speak('Teilweise verdeckt, ich zähle trotzdem weiter');
    }
    if (f.status === 'bad' && f.cue && f.phase !== 'rest' && now - c.lastCue > 6000) {
      c.lastCue = now;
      speak(f.cue);
    }
  };
  const coachRef = useRef(coachFrame);
  coachRef.current = coachFrame;

  // render + analysis loop
  useEffect(() => {
    let raf = 0;
    let lastDetect = 0;
    /** duration of the last pose detection (ms) */
    let detectMs = 0;
    let lastTrack = 0;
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
      let fresh = false;
      let counted = false;

      // object tracking (bar, dumbbell, plate) on a small grayscale copy of the frame
      if ((objRef.current || tapRef.current) && t - lastTrack >= 30) {
        lastTrack = t;
        const gw = TRACK_W;
        const gh = Math.round((TRACK_W * vh) / vw);
        let g = grayRef.current;
        if (!g || g.canvas.width !== gw || g.canvas.height !== gh) {
          const c = document.createElement('canvas');
          c.width = gw;
          c.height = gh;
          const cx = c.getContext('2d', { willReadFrequently: true });
          g = grayRef.current = cx ? { canvas: c, ctx: cx } : null;
        }
        if (g) {
          g.ctx.drawImage(video, 0, 0, gw, gh);
          const frame = toGray(g.ctx.getImageData(0, 0, gw, gh).data, gw, gh);
          const tap = tapRef.current;
          tapRef.current = null;
          if (tap) {
            const tracker = new ObjectTracker();
            if (tracker.start(frame, tap.x * gw, tap.y * gh)) {
              const prev = objRef.current;
              prev?.analyzer.resume();
              objRef.current = { tracker, analyzer: prev?.analyzer ?? createObjectAnalyzer(), counting: prev?.counting ?? exerciseRef.current === 'free', last: null, fb: prev?.fb ?? null };
              setObjUi('on');
              navigator.vibrate?.(15);
            } else setToast('Da ist nichts Klares zum Verfolgen. Tippe direkt auf Hantel oder Scheibe.');
          }
          const o = objRef.current;
          if (o) {
            const res = o.tracker.update(frame);
            o.last = res;
            const of = o.analyzer.update(t, res && !res.lost ? { x: res.x / gw, y: res.y / gh } : null, vw / vh);
            o.fb = of;
            const ui = res?.lost ? 'lost' : 'on';
            if (ui !== objUiRef.current) setObjUi(ui);
            if (o.counting && of.rep) {
              onRep(objRep(of.rep));
              counted = true;
            }
            fresh = true;
          }
        }
      }

      const detector = detectorRef.current;
      // slow models leave time for the camera image and the recording in between;
      // the object does the counting: it needs every frame, the skeleton is only drawn and gets a quarter of the time
      if (detector && t - lastDetect >= Math.max(30, detectMs * (objRef.current?.counting ? 4 : 1.4))) {
        lastDetect = t;
        let pose: DetectedPose | null = null;
        try {
          pose = detector.detect(video, t);
        } catch {
          pose = null;
        }
        detectMs = performance.now() - t;
        skeletonRef.current = pose ? skeletonView(pose.image, vw / vh) : null;
        const f = analyzerRef.current.update({ t, aspect: vw / vh, image: pose?.image ?? [], world: pose?.world ?? null });
        poseFbRef.current = f;
        if (f.rep && !objRef.current?.counting) {
          onRep(f.rep);
          counted = true;
        }
        fresh = true;
      }
      if (fresh) {
        const o = objRef.current;
        fbRef.current = o?.counting && o.fb ? objectFeedback(poseFbRef.current, o.fb) : poseFbRef.current;
        if (counted || t - lastUi > 80) {
          lastUi = t;
          setFb(fbRef.current);
          setUnsure(!!detectorRef.current?.unsure);
          coachRef.current(fbRef.current);
        }
      }

      const f = fbRef.current;
      const o = objRef.current;
      const trails = o ? (o.fb?.trail.length ? [o.fb.trail] : []) : (f?.trails ?? []);
      const marker = o?.last ? { x: o.last.x / TRACK_W, y: o.last.y / Math.round((TRACK_W * vh) / vw), r: (o.tracker.size / 2 + 4) / TRACK_W, lost: o.last.lost } : null;
      const mirror = facing === 'user';
      const ctx = canvas.getContext('2d');
      const areaH = Math.max(h * 0.5, h - reservedRef.current * dpr);
      const fit = viewFit(w, areaH, vw, vh);
      fitRef.current = fit;
      if (ctx) drawScene(ctx, video, fit, mirror, skeletonRef.current, f?.status ?? 'none', trails, dpr, marker);
      const r = rec.current;
      if (r) {
        drawScene(r.ctx, video, { dx: 0, dy: 0, dw: r.canvas.width, dh: r.canvas.height }, mirror, skeletonRef.current, f?.status ?? 'none', trails, r.canvas.width / 720, marker);
        drawHud(r.ctx, labelRef.current, holdRef.current ? Math.floor((f?.holdMs ?? 0) / 1000) : Math.max(0, (f?.reps ?? 0) + adjRef.current - r.repsAtStart - r.adjAtStart), f?.status ?? 'none', f?.cue ?? null);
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

  useEffect(
    () => () => {
      if (countdownTimer.current) clearInterval(countdownTimer.current);
      if (rec.current?.recorder.state === 'recording') rec.current.recorder.stop();
    },
    [],
  );

  /** counter back to zero for a new set (the learned sensitivity stays) */
  function resetCounter() {
    analyzerRef.current.reset();
    const o = objRef.current;
    if (o) {
      o.analyzer = createObjectAnalyzer();
      o.fb = null;
    }
    fbRef.current = null;
    poseFbRef.current = null;
    setFb(null);
    setReps([]);
    setAdj(0);
    adjRef.current = 0;
    clearEffort();
    coach.current = { ...coach.current, partialSaid: false, streak: 0, hiddenSince: null };
  }

  /** record button: tap guard, replace question when this exercise is full, countdown */
  async function onRecordPress() {
    const t = Date.now();
    if (t - lastTap.current < TAP_GUARD_MS) return;
    lastTap.current = t;
    unlockVoice();
    if (rec.current) return stopRecording();
    if (countdown !== null) return cancelCountdown();
    if (!recordingsSupported) return setToast('Aufnahme wird von diesem Browser nicht unterstützt.');
    const n = await countRecordings(itemRef.current).catch(() => 0);
    if (n >= settings.maxRecordings) return setSheet('replace');
    beginCountdown();
  }

  function beginCountdown() {
    const delay = settings.startDelay;
    if (!delay) return startSet();
    let left = delay;
    setCountdown(left);
    if (voiceRef.current) speak(`Aufnahme in ${left} Sekunden`, true);
    countdownTimer.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (countdownTimer.current) clearInterval(countdownTimer.current);
        countdownTimer.current = null;
        setCountdown(null);
        startSet();
        return;
      }
      setCountdown(left);
      navigator.vibrate?.(10);
      if (voiceRef.current && (left <= 3 || left === 5 || left === 10)) speak(String(left), true);
    }, 1000);
  }

  function cancelCountdown() {
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    countdownTimer.current = null;
    setCountdown(null);
  }

  /** the set starts with the recording: reps before it (walking to the bar) do not count */
  function startSet() {
    resetCounter();
    if (voiceRef.current) speak('Los', true);
    startRecording();
  }

  /** user correction: +1 missed rep, -1 counted wrongly; also teaches the analyzer */
  const adjust = (d: 1 | -1) => {
    if (d < 0 && counter <= 0) return;
    adjRef.current += d;
    setAdj(adjRef.current);
    if (!objRef.current?.counting) analyzerRef.current.learn(d);
    navigator.vibrate?.(12);
    setToast(d > 0 ? 'Plus eins. Ab jetzt zähle ich auch kleinere Bewegungen.' : 'Minus eins. Ab jetzt zähle ich etwas strenger.');
  };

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
    const state = { recorder, canvas, ctx, chunks, start: Date.now(), end: 0, t0: performance.now(), repsAtStart: fbRef.current?.reps ?? 0, adjAtStart: adjRef.current, mime };
    recorder.onstop = () => void finishRecording(state);
    rec.current = state;
    recorder.start(1000);
    setRecordingSince(Date.now());
  }

  function stopRecording() {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    r.end = Date.now();
    setRecordingSince(null);
    rememberTechnique();
    if (r.recorder.state !== 'inactive') r.recorder.stop();
  }

  /** reps of the current set: from the tracked object in free mode, otherwise from the body */
  const currentSummary = (): SetSummary => (objRef.current?.counting ? objectSummary(objRef.current.analyzer) : analyzerRef.current.summary());

  /** new reps of this set go into the technique history (once) */
  function rememberTechnique() {
    if (holdRef.current) return;
    const all = currentSummary().results;
    const saved = logTechnique({ item: itemRef.current, label: labelRef.current, exercise: exerciseRef.current, results: all.slice(logged.current), lossPct: effort.current.est?.lossPct ?? null });
    if (saved) logged.current = all.length;
  }

  async function finishRecording(r: NonNullable<typeof rec.current>) {
    const durationMs = (r.end || Date.now()) - r.start;
    if (durationMs < MIN_RECORD_MS) return setToast('Zu kurz, nicht gespeichert. Die alten Aufnahmen bleiben.');
    const all = currentSummary().results.slice(r.repsAtStart);
    // the part with the reps; before and after (walking to and from the bar) is skipped in playback
    const first = all[0];
    const last = all[all.length - 1];
    const repsStartMs = first ? Math.max(0, Math.round(first.t - first.outMs - first.backMs - r.t0)) : undefined;
    let trimStartMs = first ? Math.max(0, Math.round(first.t - first.outMs - first.backMs - r.t0 - TRIM_PAD_MS)) : undefined;
    let trimEndMs = last ? Math.min(durationMs, Math.round(last.t - r.t0 + TRIM_PAD_MS)) : undefined;
    if (trimStartMs !== undefined && trimStartMs < 1000) trimStartMs = undefined;
    if (trimEndMs !== undefined && durationMs - trimEndMs < 1000) trimEndMs = undefined;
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
          label: labelRef.current,
          item: itemRef.current,
          reps: Math.max(0, all.length + adjRef.current - r.adjAtStart),
          good: all.filter((x) => x.status === 'good').length,
          ok: all.filter((x) => x.status === 'ok').length,
          bad: all.filter((x) => x.status === 'bad').length,
          durationMs,
          trimStartMs,
          trimEndMs,
          repsStartMs,
          mimeType: blob.type,
          size: blob.size,
          thumb: thumb.toDataURL('image/jpeg', 0.7),
        },
        blob,
        settings.maxRecordings,
      );
      setToast(`Aufnahme gespeichert, nur auf diesem Gerät (max. ${settings.maxRecordings} pro Übung)`);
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
    cancelCountdown();
    if (rec.current) stopRecording();
    const s = currentSummary();
    rememberTechnique();
    const sum = hold ? s : { ...s, reps: Math.max(0, s.reps + adjRef.current) };
    setSummary(sum);
    setSheet('summary');
    if (voiceRef.current) speak(hold ? `${Math.floor(sum.holdMs / 1000)} Sekunden gehalten` : `${sum.reps} Wiederholungen, davon ${sum.good} sauber`, true);
  };

  const newSet = () => {
    resetCounter();
    setSheet(null);
  };

  const applyToWorkout = (count: number) => {
    if (!workout) return;
    const sets = Object.values(useDB.getState().tables.workout_sets)
      .filter((s) => !s.deleted && s.session_id === workout.sessionId && s.exercise_id === workout.exerciseId && !s.completed)
      .sort((a, b) => a.set_index - b.set_index);
    const target = sets[0] ?? addSet(workout.sessionId, workout.exerciseId);
    // estimated reps in reserve, unless a value was entered already
    const rir = effort.current.est && effort.current.est.rir < 4 && target.rir === null ? effort.current.est.rir : null;
    updateSet(target.id, { reps: count, ...(rir !== null ? { rir } : {}) });
    const fresh = useDB.getState().tables.workout_sets[target.id];
    if (fresh && !fresh.completed) toggleSetComplete(fresh);
    router.back();
  };

  const onImageTap = (e: { clientX: number; clientY: number }) => {
    const canvas = canvasRef.current;
    const fit = fitRef.current;
    if (!canvas || !fit || sheet) return;
    const rect = canvas.getBoundingClientRect();
    const k = canvas.width / (rect.width || 1);
    const px = (e.clientX - rect.left) * k;
    const py = (e.clientY - rect.top) * k;
    // the image is drawn mirrored for the front camera
    const nx = ((facing === 'user' ? canvas.width - px : px) - fit.dx) / fit.dw;
    const ny = (py - fit.dy) / fit.dh;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
    tapRef.current = { x: nx, y: ny };
  };

  const stopTracking = () => {
    objRef.current = null;
    tapRef.current = null;
    setObjUi('off');
    fbRef.current = poseFbRef.current;
    setFb(poseFbRef.current);
  };

  const status = fb?.status ?? 'none';
  const color = STATUS_COLORS[status];
  const ready = cam === 'ready' && (model === 'ready' || objUi !== 'off');
  const recSecs = recordingSince ? Math.max(0, Math.floor((now - recordingSince) / 1000)) : 0;
  const freeHint = cam === 'ready' && exerciseId === 'free' && objUi === 'off';
  const showSetup = ready && !freeHint && (!fb || !fb.visible || !fb.ready);
  const counter = hold ? Math.floor((fb?.holdMs ?? 0) / 1000) : Math.max(0, (fb?.reps ?? 0) + adj);

  return (
    <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }} testID="live-screen">
      <video ref={videoRef} playsInline muted autoPlay style={{ position: 'absolute', width: 2, height: 2, opacity: 0, pointerEvents: 'none' }} />
      <canvas ref={canvasRef} onClick={onImageTap} data-testid="live-canvas" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'crosshair' }} />
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transition: 'box-shadow 220ms ease', boxShadow: ready && fb?.visible ? `inset 0 0 0 3px ${color}` : 'none' }} />

      {/* top bar */}
      <View style={{ position: 'absolute', top: insets.top + spacing.sm, left: spacing.md, right: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <CircleButton icon="close" label="Schließen" testID="live-close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/camera'))} />
          <Pressable onPress={() => setSheet('exercise')} testID="live-exercise" accessibilityRole="button" accessibilityLabel={`Übung: ${label}`} style={[{ flex: 1, height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.md }, glass]}>
            <Ionicons name={formIcon(exerciseId)} size={16} color={colors.accent} />
            <Text variant="bodyMedium" numberOfLines={1} style={{ flexShrink: 1 }}>
              {label}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </Pressable>
          <CircleButton
            icon={settings.voice ? 'headset' : 'volume-mute'}
            active={settings.voice}
            label="Sprachcoach"
            testID="live-voice"
            onPress={() => {
              unlockVoice();
              saveFormSettings({ voice: !settings.voice });
            }}
          />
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

        {/* above the hints, so it does not move away under the finger when one appears */}
        {objUi !== 'off' && (
          <Pressable onPress={stopTracking} testID="live-object" accessibilityRole="button" accessibilityLabel="Objektverfolgung beenden" style={[{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 8, paddingVertical: 6, borderRadius: radius.pill }, glass]}>
            <Ionicons name={objUi === 'lost' ? 'help-circle-outline' : 'locate'} size={16} color={objUi === 'lost' ? colors.warning : colors.accent} />
            <Text variant="smallMedium" testID="live-object-state">
              {objUi === 'lost' ? 'Verloren, neu antippen' : 'Objekt wird verfolgt'}
            </Text>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
        {ready && fb && !(freeHint && !fb.visible) && (
          <View style={{ alignItems: 'flex-start', gap: 6 }}>
            <View testID="live-status" accessibilityLabel={`Status: ${STATUS_LABEL_DE[status]}`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill }, glass]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
              <Text variant="smallMedium" color={color}>
                {STATUS_LABEL_DE[status]}
              </Text>
            </View>
            {fb.cue && (
              <Text variant="h2" testID="live-cue" style={{ textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 12, maxWidth: 420 }}>
                {unsure && !fb.visible ? 'Körper nicht sicher erkannt' : fb.cue}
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

      {freeHint && !sheet && !toast && (
        <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 236, alignItems: 'center' }} pointerEvents="none">
          <View style={[{ borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', maxWidth: 420 }, glass]} testID="live-tap-hint">
            <Ionicons name="hand-left-outline" size={22} color={colors.accent} />
            <Text variant="small" style={{ flex: 1 }}>
              Tippe im Bild auf Stange, Hantel oder Scheibe. Die App verfolgt sie, zählt und bewertet jede Wiederholung.
            </Text>
          </View>
        </View>
      )}

      {showSetup && !sheet && !toast && (
        <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 236, alignItems: 'center' }} pointerEvents="none">
          <View style={[{ borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', maxWidth: 420 }, glass]} testID="live-setup">
            <Ionicons name="phone-portrait-outline" size={22} color={colors.accent} />
            <Text variant="small" style={{ flex: 1 }}>
              {ex.setup}
            </Text>
          </View>
        </View>
      )}

      {countdown !== null && (
        <Pressable onPress={cancelCountdown} accessibilityRole="button" accessibilityLabel="Countdown abbrechen" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: insets.bottom + 220, alignItems: 'center', justifyContent: 'center' }}>
          <View style={[{ width: 168, height: 168, borderRadius: 84, alignItems: 'center', justifyContent: 'center' }, glass]} testID="live-countdown">
            <Text style={{ fontFamily: fonts.heavy, fontSize: 96, lineHeight: 100, color: colors.text, fontVariant: ['tabular-nums'] }}>{countdown}</Text>
          </View>
          <Text variant="smallMedium" style={{ marginTop: spacing.md, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 10 }}>
            Aufnahme startet. Tippen zum Abbrechen.
          </Text>
        </Pressable>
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {!hold && <StepButton icon="remove" label="Eine Wiederholung abziehen" testID="live-minus" onPress={() => adjust(-1)} />}
            <View style={{ alignItems: 'center', minWidth: 76 }}>
              <Text testID="live-reps" style={{ fontFamily: fonts.heavy, fontSize: 76, lineHeight: 78, color: colors.text, fontVariant: ['tabular-nums'] }}>
                {counter}
              </Text>
              <Text variant="caption" tone="secondary">
                {hold ? 'Sekunden gehalten' : 'Wiederholungen'}
              </Text>
              {fatigue && fatigue.rir < 4 && (
                <Text variant="caption" tone="warning" testID="live-fatigue">
                  {RIR_WORDS[fatigue.rir]}
                </Text>
              )}
            </View>
            {!hold && <StepButton icon="add" label="Eine Wiederholung dazu" testID="live-plus" onPress={() => adjust(1)} />}
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Pressable
              onPress={() => void onRecordPress()}
              disabled={!ready}
              testID="live-record"
              accessibilityRole="button"
              accessibilityLabel={recordingSince ? 'Aufnahme stoppen' : countdown !== null ? 'Countdown abbrechen' : 'Aufnahme starten'}
              style={{ alignItems: 'center', gap: 4, opacity: ready ? 1 : 0.4 }}
            >
              <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: recordingSince ? 20 : 38, height: recordingSince ? 20 : 38, borderRadius: recordingSince ? 5 : 19, backgroundColor: colors.danger, opacity: countdown !== null ? 0.45 : 1 }} />
              </View>
              <Text variant="caption" tone={recordingSince ? 'danger' : 'secondary'} testID="live-record-time">
                {recordingSince ? `${Math.floor(recSecs / 60)}:${String(recSecs % 60).padStart(2, '0')}` : countdown !== null ? 'Abbrechen' : settings.startDelay ? `Aufnahme ${settings.startDelay} s` : 'Aufnahme'}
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
                <ScrollView keyboardShouldPersistTaps="handled">
                  <ExercisePicker
                    selected={item}
                    testPrefix="live-pick-"
                    onPick={(id) => {
                      setItem(id);
                      saveFormSettings({ exercise: id });
                      setSheet(null);
                    }}
                  />
                </ScrollView>
              </>
            ) : sheet === 'replace' ? (
              <View testID="replace-sheet" style={{ gap: spacing.md }}>
                <Text variant="h2">Älteste Aufnahme ersetzen?</Text>
                <Text tone="secondary">
                  Für {label} sind schon {settings.maxRecordings} Aufnahmen gespeichert. Die älteste wird erst gelöscht, wenn die neue fertig ist. Einzelne Videos löschst du im Kamera-Tab.
                </Text>
                <Button
                  title="Aufnehmen und ersetzen"
                  icon="videocam"
                  onPress={() => {
                    setSheet(null);
                    beginCountdown();
                  }}
                  testID="replace-confirm"
                />
                <Button title="Abbrechen" variant="ghost" onPress={() => setSheet(null)} testID="replace-cancel" />
              </View>
            ) : summary ? (
              <View testID="summary-sheet" style={{ gap: spacing.md }}>
                <Text variant="h2">{label}</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  {[
                    hold ? ['Sekunden', Math.floor(summary.holdMs / 1000), colors.text] : ['Wdh.', summary.reps, colors.text],
                    ['Sauber', summary.good, STATUS_COLORS.good],
                    ['Okay', summary.ok, STATUS_COLORS.ok],
                    ['Korrigieren', summary.bad, STATUS_COLORS.bad],
                  ].map(([label, value, c]) => (
                    <View key={label as string} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, gap: 2 }}>
                      <Text variant="number" color={c as string}>
                        {String(value)}
                      </Text>
                      <Text variant="caption" tone="secondary" numberOfLines={1}>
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
                {fatigue && fatigue.lossPct >= 10 && (
                  <Text variant="small" tone="secondary" testID="summary-fatigue">
                    Am Ende {fatigue.lossPct} % langsamer. {fatigue.rir < 4 ? `Geschätzt ${RIR_WORDS[fatigue.rir]} im Tank${workout ? ', wird als RIR eingetragen' : ''}.` : 'Da war noch einiges im Tank.'}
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
                {workout && hold && summary.holdMs >= 1000 && <Button title={`${Math.floor(summary.holdMs / 1000)} Sek. als Satz eintragen`} icon="add-circle-outline" onPress={() => applyToWorkout(Math.floor(summary.holdMs / 1000))} testID="summary-apply" />}
                {workout && !hold && summary.reps > 0 && <Button title={`${summary.reps} Wdh. als Satz eintragen`} icon="add-circle-outline" onPress={() => applyToWorkout(summary.reps)} testID="summary-apply" />}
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
