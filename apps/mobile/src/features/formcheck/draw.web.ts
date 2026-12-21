/** Canvas drawing for the live form check: camera image, skeleton, hand trails, recording overlay. */
import { SKELETON, STATUS_LABEL_DE, type FormStatus, type Landmark, type TrailPoint } from '@gymolingo/core';
import { STATUS_COLORS } from './settings';

export interface Fit {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/** "cover" fit of the video into the canvas */
export function coverFit(cw: number, ch: number, vw: number, vh: number): Fit {
  const s = Math.max(cw / vw, ch / vh);
  const dw = vw * s;
  const dh = vh * s;
  return { dx: (cw - dw) / 2, dy: (ch - dh) / 2, dw, dh };
}

/**
 * Shows the whole frame the pose model sees (nothing important cropped) inside the
 * free area above the controls; fills the screen when the shapes almost match.
 */
export function viewFit(cw: number, areaH: number, vw: number, vh: number): Fit & { contained: boolean } {
  const ratio = vw / vh / (cw / areaH);
  if (ratio > 0.88 && ratio < 1.14) return { ...coverFit(cw, areaH, vw, vh), contained: false };
  const s = Math.min(cw / vw, areaH / vh);
  const dw = vw * s;
  const dh = vh * s;
  return { dx: (cw - dw) / 2, dy: (areaH - dh) / 2, dw, dh, contained: true };
}

const ACCENT = '#C6F432';

export function drawScene(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  fit: Fit & { contained?: boolean },
  mirror: boolean,
  pose: Landmark[] | null,
  status: FormStatus | 'none',
  trails: TrailPoint[][],
  unit: number,
  /** tracked object (normalized centre, radius relative to the image width) */
  marker: { x: number; y: number; r: number; lost: boolean } | null = null,
) {
  const { width: cw, height: ch } = ctx.canvas;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cw, ch);
  if (mirror) {
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
  }
  if ('contained' in fit && fit.contained) {
    // soft, dark copy of the image behind the letterbox
    const bg = coverFit(cw, ch, video.videoWidth, video.videoHeight);
    ctx.filter = 'blur(28px) brightness(0.35)';
    ctx.drawImage(video, bg.dx, bg.dy, bg.dw, bg.dh);
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, cw, ch);
  }
  ctx.drawImage(video, fit.dx, fit.dy, fit.dw, fit.dh);
  const at = (p: { x: number; y: number }) => [fit.dx + p.x * fit.dw, fit.dy + p.y * fit.dh] as const;

  // hand / bar trails
  for (const trail of trails) {
    if (trail.length < 2) continue;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      ctx.strokeStyle = ACCENT;
      ctx.globalAlpha = 0.15 + 0.85 * (i / trail.length);
      ctx.lineWidth = 3 * unit;
      ctx.beginPath();
      ctx.moveTo(...at(trail[i - 1]));
      ctx.lineTo(...at(trail[i]));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const [x, y] = at(trail[trail.length - 1]);
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(x, y, 5 * unit, 0, Math.PI * 2);
    ctx.fill();
  }

  if (marker) {
    const [x, y] = at(marker);
    const r = Math.max(14 * unit, marker.r * fit.dw);
    ctx.lineWidth = 2.5 * unit;
    ctx.strokeStyle = marker.lost ? '#F5B83D' : ACCENT;
    ctx.setLineDash(marker.lost ? [6 * unit, 6 * unit] : []);
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = marker.lost ? 0 : 12 * unit;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    // corner ticks
    for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r + 3 * unit), y + Math.sin(a) * (r + 3 * unit));
      ctx.lineTo(x + Math.cos(a) * (r + 9 * unit), y + Math.sin(a) * (r + 9 * unit));
      ctx.stroke();
    }
  }

  if (pose) {
    const color = STATUS_COLORS[status];
    const ok = (i: number) => (pose[i]?.visibility ?? 1) >= 0.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5 * unit;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14 * unit;
    for (const [a, b] of SKELETON) {
      if (!ok(a) || !ok(b)) continue;
      ctx.beginPath();
      ctx.moveTo(...at(pose[a]));
      ctx.lineTo(...at(pose[b]));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (let i = 11; i <= 32; i++) {
      if (!ok(i) || (i >= 17 && i <= 22)) continue;
      const [x, y] = at(pose[i]);
      ctx.fillStyle = '#F4F5F7';
      ctx.beginPath();
      ctx.arc(x, y, 4.5 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * unit;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** text overlay burned into recordings (the live screen shows it as UI instead) */
export function drawHud(ctx: CanvasRenderingContext2D, label: string, reps: number, status: FormStatus | 'none', cue: string | null) {
  const { width: w } = ctx.canvas;
  const u = Math.max(1, w / 720);
  const color = STATUS_COLORS[status];
  ctx.save();
  ctx.fillStyle = 'rgba(11,12,14,0.72)';
  const boxW = 300 * u;
  const boxH = 118 * u;
  const x = 24 * u;
  const y = 24 * u;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, boxW, boxH, 22 * u);
  else ctx.rect(x, y, boxW, boxH);
  ctx.fill();
  ctx.fillStyle = '#A6ACB5';
  ctx.font = `600 ${18 * u}px Inter, system-ui, sans-serif`;
  ctx.fillText(label, x + 22 * u, y + 36 * u);
  ctx.fillStyle = '#F4F5F7';
  ctx.font = `800 ${52 * u}px Inter, system-ui, sans-serif`;
  ctx.fillText(String(reps), x + 22 * u, y + 94 * u);
  ctx.font = `600 ${18 * u}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 130 * u, y + 76 * u, 8 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F4F5F7';
  ctx.fillText(STATUS_LABEL_DE[status], x + 146 * u, y + 82 * u);
  if (cue) {
    ctx.font = `500 ${15 * u}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#A6ACB5';
    ctx.fillText(cue.length > 30 ? `${cue.slice(0, 29)}…` : cue, x + 130 * u, y + 104 * u);
  }
  ctx.restore();
}
