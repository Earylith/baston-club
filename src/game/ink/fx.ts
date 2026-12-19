// Effets de combat au style encré : formes cerclées d'encre, aplats, aucun dégradé ni halo.
// Mêmes signatures que les anciens effets, pour que le moteur de combat n'ait rien à changer.
import type { WeaponId } from '../types';
import { circ, clamp, css, E, hexRgb, INK, lerp, makeRng, Mat, mixRgb, P, shp, smoothThrough, starPath, TAU, V2, WHITE } from './core';
import type { DC, Look } from './dc';
import { flamePath } from './fighter';
import { grade, RAW, rawOf } from './palette';
import { modelOf, weaponAccent } from './weapons';

export type SlashStyle = 'sweep' | 'overhead' | 'thrust' | 'x_cross';

const PAPER = '#FFF8E8';
const light = (hex: string, k = 0.55) => css(mixRgb(hexRgb(hex), WHITE, k));
const dark = (hex: string, k = 0.35) => css(mixRgb(hexRgb(hex), [42, 24, 16], k));
const jitFor = (x: number, y: number, n = 9) => {
  const r = makeRng((Math.abs(Math.round(x * 7.3 + y * 13.1)) % 100000) + 1);
  return Array.from({ length: n }, () => r());
};
const fadeOut = (p: number, from: number) => (p < from ? 1 : Math.max(0, 1 - (p - from) / (1 - from)));

/* ---------- flamme colorée ---------- */
export function drawInkFlame(ctx: CanvasRenderingContext2D, R: number, L: number, ph: number, cols: [string, string, string] = ['#FF6E2A', '#FFB53C', '#FFF4C8'], lw = 3) {
  const o = flamePath(R, L, ph);
  const m = flamePath(R * 0.64, L * 0.62, ph + 1.3);
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = cols[0];
  ctx.fill(o);
  ctx.save();
  ctx.translate(R * 0.22, 0);
  ctx.fillStyle = cols[1];
  ctx.fill(m);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(R * 0.3, 0, R * 0.4, 0, TAU);
  ctx.fillStyle = cols[2];
  ctx.fill();
}

/* ---------- coups d'arme ---------- */
export function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  radius: number,
  progress: number,
  color: string,
  isCrit: boolean,
  style: SlashStyle = 'sweep'
): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = progress < 0.55 ? 1 : 1 - E.in((progress - 0.55) / 0.45);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const accent = isCrit ? '#FF8A3D' : color;
  const lw = isCrit ? 4 : 3.2;
  if (style === 'thrust') {
    const len = radius * (1.25 + progress * 0.65);
    const h = (isCrit ? 15 : 10) * (1 - progress * 0.45);
    const p = new Path2D();
    p.moveTo(-radius * 0.3, 0);
    p.quadraticCurveTo(len * 0.3, -h, len, 0);
    p.quadraticCurveTo(len * 0.3, h, -radius * 0.3, 0);
    p.closePath();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.stroke(p);
    ctx.fillStyle = PAPER;
    ctx.fill(p);
    ctx.beginPath();
    ctx.moveTo(len * 0.05, -h * 0.32);
    ctx.quadraticCurveTo(len * 0.4, -h * 0.55, len * 0.92, -1);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    for (const [yy, a, b] of [
      [-h - 7, 0.15, 0.55],
      [h + 7, 0.28, 0.72],
    ]) {
      ctx.beginPath();
      ctx.moveTo(len * a, yy);
      ctx.lineTo(len * b, yy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (style === 'x_cross') {
    const reach = radius * (0.9 + progress * 0.35);
    const band = (ang: number, col: string) => {
      ctx.save();
      ctx.rotate(ang);
      const w = isCrit ? 10 : 7;
      const p = new Path2D();
      p.moveTo(-reach, 0);
      p.quadraticCurveTo(0, -w * 1.4, reach, 0);
      p.quadraticCurveTo(0, w * 0.3, -reach, 0);
      p.closePath();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke(p);
      ctx.fillStyle = PAPER;
      ctx.fill(p);
      ctx.beginPath();
      ctx.moveTo(-reach * 0.7, -w * 0.3);
      ctx.quadraticCurveTo(0, -w * 1.05, reach * 0.8, -1);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.restore();
    };
    band(-0.72, accent);
    band(0.72, isCrit ? '#FFD54A' : accent);
    ctx.restore();
    return;
  }
  // croissant effilé : fin à l'arrière, épais vers la lame
  const over = style === 'overhead';
  const start = over ? -2.35 + progress * 0.95 : -1.75 + progress * 1.15;
  const span = (isCrit ? 2.35 : 1.75) * (1 - progress * 0.18);
  const n = 24;
  const thick = isCrit ? 0.48 : 0.36;
  const outer: V2[] = [];
  const inner: V2[] = [];
  const edge: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = start + span * t;
    const w = thick * E.out(t);
    const c = Math.cos(a);
    const s = Math.sin(a);
    outer.push({ x: c * radius, y: s * radius });
    inner.push({ x: c * radius * (1 - w), y: s * radius * (1 - w) });
    edge.push({ x: c * radius * (1 - w * 0.24), y: s * radius * (1 - w * 0.24) });
  }
  const path = new Path2D();
  smoothThrough(path, outer, true);
  smoothThrough(path, inner.slice().reverse(), false);
  path.closePath();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke(path);
  ctx.fillStyle = PAPER;
  ctx.fill(path);
  const acc = new Path2D();
  smoothThrough(acc, edge.slice(Math.floor(n * 0.3)), true);
  ctx.lineWidth = isCrit ? 3.4 : 2.6;
  ctx.strokeStyle = accent;
  ctx.stroke(acc);
  ctx.restore();
}

/* ---------- éclair : nuage d'orage, puis la foudre ---------- */
const CLOUD = [
  [-70, 6, 22],
  [-40, -6, 31],
  [-4, -16, 37],
  [36, -9, 32],
  [68, 4, 24],
  [-90, 12, 13],
  [88, 12, 14],
];
const CLOUD_DELAY = [0.5, 0.25, 0, 0.35, 0.6, 0.8, 0.9];
function jagged(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, rng: () => number): V2[] {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const pts: V2[] = [{ x: x0, y: y0 }];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const o = (rng() - 0.5) * 2 * amp;
    pts.push({ x: x0 + dx * t + nx * o, y: y0 + dy * t + ny * o });
  }
  pts.push({ x: x1, y: y1 });
  return pts;
}
export function strokeBolt(ctx: CanvasRenderingContext2D, pts: V2[], k: number, cols: [string, string] = ['#6ADBF5', '#FFFFFF']) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  for (const [w, col] of [
    [8, INK],
    [5, cols[0]],
    [2.1, cols[1]],
  ] as [number, string][]) {
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.lineWidth = w * k;
    ctx.strokeStyle = col;
    ctx.stroke();
  }
}
function drawCloud(ctx: CanvasRenderingContext2D, grow: number) {
  const gs = CLOUD.map((_, i) => E.out(clamp(grow * 1.9 - CLOUD_DELAY[i] * 0.9, 0, 1)));
  const gb = E.out(clamp(grow * 1.4 - 0.2, 0, 1));
  const blob = (i: number, dx: number, dy: number, k: number) => {
    const [x, y, rr] = CLOUD[i];
    const r = rr * gs[i] * k;
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, r, 0, TAU);
  };
  const base = () => {
    ctx.beginPath();
    ctx.roundRect(-96 * gb, 0, 192 * gb, 24, 12 * gb);
  };
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  CLOUD.forEach((_, i) => {
    if (gs[i] > 0) {
      blob(i, 0, 0, 1);
      ctx.stroke();
    }
  });
  if (gb > 0.05) {
    base();
    ctx.stroke();
  }
  ctx.fillStyle = '#5C5F78';
  CLOUD.forEach((_, i) => {
    if (gs[i] > 0) {
      blob(i, 0, 0, 1);
      ctx.fill();
    }
  });
  if (gb > 0.05) {
    base();
    ctx.fill();
  }
  ctx.fillStyle = '#8B8EA8';
  CLOUD.forEach((_, i) => {
    if (gs[i] > 0) {
      blob(i, -0.16 / 0.66, -0.24 / 0.66, 0.66);
      ctx.fill();
    }
  });
}
/** strike : moment (0..1) où la foudre tombe ; avant, le nuage se forme au-dessus de la cible. */
export function drawLightningBolt(ctx: CanvasRenderingContext2D, targetX: number, groundY: number, progress: number, strike = 0): void {
  if (progress <= 0 || progress >= 1) return;
  const cy = groundY - 300;
  const after = strike >= 1 ? 0 : (progress - strike) / (1 - strike);
  ctx.save();
  // nuage
  ctx.save();
  ctx.translate(targetX, cy);
  ctx.scale(0.62, 0.62);
  ctx.globalAlpha = after > 0.6 ? Math.max(0, 1 - (after - 0.6) / 0.4) : 1;
  drawCloud(ctx, strike > 0 ? clamp(progress / strike, 0, 1) : clamp(progress / 0.12, 0, 1));
  ctx.restore();
  if (progress >= strike) {
    const rng = makeRng(Math.floor(after * 22) * 97 + Math.round(targetX));
    const a = after < 0.55 ? 1 : Math.max(0, 1 - (after - 0.55) / 0.3);
    if (a > 0) {
      ctx.globalAlpha = a;
      const pts = jagged(targetX - 6, cy + 10, targetX + 2, groundY - 8, 9, 13, rng);
      const m = pts[4];
      const br = jagged(m.x, m.y, m.x + (rng() < 0.5 ? -1 : 1) * (30 + rng() * 26), m.y + 40 + rng() * 22, 4, 7, rng);
      strokeBolt(ctx, br, 0.62);
      strokeBolt(ctx, pts, 1);
    }
    // anneau au sol
    const s = E.out(clamp(after / 0.7, 0, 1));
    ctx.globalAlpha = Math.max(0, 1 - after);
    ctx.beginPath();
    ctx.ellipse(targetX, groundY, 18 + 70 * s, 4 + 11 * s, 0, 0, TAU);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#7FE6FF';
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- projectiles ---------- */
export function drawFireball(ctx: CanvasRenderingContext2D, x: number, y: number, radius = 22, facing: 1 | -1 = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  drawInkFlame(ctx, radius * 0.68, radius * 2.3, performance.now() / 35, undefined, 2.8);
  ctx.restore();
}

const ARROW_SHAFT = P('M-34 -1.3 L12 -1.3 L12 1.3 L-34 1.3 Z');
const ARROW_HEAD = P('M10 -4.6 L23 0 L10 4.6 L12.5 0 Z');
const ARROW_FLETCH = P('M-35 -1 L-27 -1 L-22 -6.5 L-30 -6.5 Z M-35 1 L-27 1 L-22 6.5 L-30 6.5 Z');
export function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.75;
  for (const [yy, a, b] of [
    [-6, -70, -44],
    [5, -62, -40],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, yy);
    ctx.lineTo(b, yy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const o = { d: 0.8, rim: 0.5, lw: 1.6, wo: 0.6 };
  shp(ctx, ARROW_SHAFT, grade(RAW.wood), o);
  shp(ctx, ARROW_FLETCH, grade(rawOf('#C83E25')), o);
  shp(ctx, ARROW_HEAD, grade(RAW.steel), o);
  ctx.restore();
}

const FACETS = P('M-6 -14 L2 -4 L12 -8 M2 -4 L-2 8 M-12 2 L-2 8 L8 12');
export function drawFrostOrb(ctx: CanvasRenderingContext2D, x: number, y: number, radius = 20): void {
  const t = performance.now() / 1000;
  ctx.save();
  ctx.translate(x, y);
  // éclats qui tournent autour
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + (i * TAU) / 3;
    ctx.save();
    ctx.translate(Math.cos(a) * radius * 1.25, Math.sin(a) * radius * 0.55);
    ctx.rotate(a);
    shp(ctx, P('M0 -6 L3 0 L0 6 L-3 0 Z'), grade(RAW.ice), { d: 0.8, rim: 0, lw: 1.4, wo: 0 });
    ctx.restore();
  }
  const k = radius / 16;
  ctx.scale(k, k);
  ctx.rotate(t * 2);
  shp(ctx, circ(0, 0, 16), grade(RAW.ice), { d: 3, rim: 1.4, lw: 2.4 / k });
  ctx.lineWidth = 1.4 / k;
  ctx.strokeStyle = 'rgba(42,24,16,.45)';
  ctx.stroke(FACETS);
  ctx.restore();
}

const CHAKRAM = (() => {
  const p = new Path2D();
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const r = i % 2 ? 13 : 19;
    if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else p.moveTo(r, 0);
  }
  p.closePath();
  p.moveTo(7, 0);
  p.arc(0, 0, 7, 0, TAU, true);
  return p;
})();
export function drawChakram(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  shp(ctx, CHAKRAM, grade(RAW.gold), { d: 2, rim: 1, lw: 2.2, rule: 'evenodd' });
  ctx.restore();
}

const FALL_BLADE = P('M-4 -20 L4 -20 L4.5 16 L0 28 L-4.5 16 Z');
const FALL_GUARD = P('M-11 -23 L11 -23 L11 -19 L-11 -19 Z');
const FALL_GRIP = P('M-2.6 -36 L2.6 -36 L2.6 -23 L-2.6 -23 Z');
export function drawFallingBlade(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.7;
  for (const xx of [-7, 7]) {
    ctx.beginPath();
    ctx.moveTo(xx, -70);
    ctx.lineTo(xx, -44);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const o = { d: 1.5, rim: 0.8, lw: 2 };
  shp(ctx, FALL_GRIP, grade(RAW.darkLeather), o);
  shp(ctx, FALL_BLADE, grade(RAW.steel), o);
  shp(ctx, FALL_GUARD, grade(RAW.brass), o);
  ctx.restore();
}

/* ---------- givre au sol ---------- */
const SPIKES = [
  { dx: -54, h: 48, w: 14, a: -0.28 },
  { dx: -26, h: 74, w: 17, a: -0.12 },
  { dx: 0, h: 92, w: 20, a: 0 },
  { dx: 28, h: 70, w: 17, a: 0.14 },
  { dx: 54, h: 44, w: 14, a: 0.3 },
];
export function drawFrostSpikes(ctx: CanvasRenderingContext2D, centerX: number, groundY: number, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const rise = E.out(clamp(progress / 0.28, 0, 1));
  ctx.save();
  ctx.globalAlpha = fadeOut(progress, 0.65);
  const ice = grade(RAW.ice);
  for (const sp of SPIKES) {
    const h = sp.h * rise;
    if (h < 2) continue;
    ctx.save();
    ctx.translate(centerX + sp.dx, groundY + 4);
    ctx.rotate(sp.a);
    const p = new Path2D();
    p.moveTo(-sp.w / 2, 0);
    p.lineTo(-sp.w * 0.22, -h * 0.72);
    p.lineTo(0, -h);
    p.lineTo(sp.w * 0.3, -h * 0.66);
    p.lineTo(sp.w / 2, 0);
    p.closePath();
    shp(ctx, p, ice, { d: 2.4, rim: 1.2, lw: 2.2 });
    ctx.beginPath();
    ctx.moveTo(-sp.w * 0.05, -2);
    ctx.lineTo(0, -h * 0.92);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = 'rgba(42,24,16,.4)';
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- traces au sol ---------- */
const CRACK = P('M-46 2 L-18 -5 L0 1 L24 -6 L48 3 M-18 -5 L-28 9 M0 1 L10 10 M24 -6 L36 8 M-34 -1 L-40 -7');
export function drawGroundDecal(ctx: CanvasRenderingContext2D, x: number, groundY: number, kind: 'crack' | 'scorch' | 'frost', alpha: number, scale = 1): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, groundY + 2);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 'scorch') {
    ctx.save();
    ctx.scale(1, 0.27);
    const o = starPath(50, 40, 12, 0.2, jitFor(x, 3));
    ctx.fillStyle = 'rgba(42,24,16,.55)';
    ctx.fill(o);
    ctx.fillStyle = 'rgba(42,24,16,.45)';
    ctx.fill(starPath(30, 24, 9, 0.5, jitFor(x, 5)));
    ctx.restore();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(42,24,16,.7)';
    ctx.stroke(P('M-30 0 L-14 -2 L-4 2 M6 -1 L20 1 L32 -2'));
  } else if (kind === 'frost') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 13, 0, 0, TAU);
    ctx.fillStyle = 'rgba(214,240,252,.75)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.stroke(P('M-38 -3 L-24 -6 M-8 -8 L10 -8 M24 -5 L40 -2'));
  } else {
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke(CRACK);
  }
  ctx.restore();
}

/* ---------- lignes de vitesse (écran) ---------- */
export function drawSpeedLines(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number, alpha: number, color = '#FACC15'): void {
  void color;
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.5;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const outerR = Math.hypot(canvasW, canvasH) * 0.62;
  const innerR = Math.min(canvasW, canvasH) * 0.36;
  ctx.fillStyle = INK;
  const count = 34;
  const rng = makeRng(7);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rng() * 0.08;
    const spread = 0.006 + rng() * 0.012;
    const rIn = innerR + rng() * 70;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- cercle de runes au sol ---------- */
export function drawCastRune(ctx: CanvasRenderingContext2D, x: number, groundY: number, radius: number, color: string, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const grow = E.out(clamp(progress / 0.26, 0, 1));
  const R = radius * (0.5 + 0.5 * grow);
  ctx.save();
  ctx.translate(x, groundY + 1);
  ctx.globalAlpha = fadeOut(progress, 0.66);
  ctx.lineCap = 'round';
  const ring = (rx: number, w1: number, w2: number, col: string) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, rx * 0.18, 0, 0, TAU);
    ctx.lineWidth = w1;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = w2;
    ctx.strokeStyle = col;
    ctx.stroke();
  };
  ring(R, 5.4, 2.6, color);
  ring(R * 0.74, 3.6, 1.4, light(color));
  const rot = progress * 3.2;
  for (let i = 0; i < 12; i++) {
    const th = rot + (i / 12) * TAU;
    const c = Math.cos(th);
    const s = Math.sin(th);
    ctx.beginPath();
    ctx.moveTo(c * R * 0.78, s * R * 0.14);
    ctx.lineTo(c * R * 0.94, s * R * 0.17);
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- impacts ---------- */
export function drawImpactStarburst(ctx: CanvasRenderingContext2D, x: number, y: number, maxRadius: number, color: string, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const s = progress < 0.14 ? lerp(0.45, 1.1, E.out(progress / 0.14)) : lerp(1.1, 0.72, (progress - 0.14) / 0.86);
  const jit = jitFor(x, y);
  const R = maxRadius * 0.82 * s;
  const rot = (jit[0] - 0.5) * 0.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fadeOut(progress, 0.42);
  const o = starPath(R, R * 0.45, 11, rot, jit);
  const m = starPath(R * 0.58, R * 0.26, 11, rot + 0.15, jit);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = PAPER;
  ctx.fill(o);
  ctx.fillStyle = color;
  ctx.fill(m);
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.15, 0, TAU);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();
}
/** Explosion de feu (boule de feu, météore). */
export function drawInkBoom(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, progress: number, cols: [string, string, string] = ['#FF5E22', '#FFB23C', '#FFF2C0']) {
  if (progress <= 0 || progress >= 1) return;
  const s = progress < 0.2 ? lerp(0.35, 1.15, E.out(progress / 0.2)) : lerp(1.15, 0.85, (progress - 0.2) / 0.8);
  const jit = jitFor(x, y + 1);
  const R = size * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fadeOut(progress, 0.5);
  const o = starPath(R, R * 0.58, 9, jit[1], jit);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = cols[0];
  ctx.fill(o);
  ctx.fillStyle = cols[1];
  ctx.fill(starPath(R * 0.69, R * 0.39, 9, jit[1] + 0.2, jit));
  ctx.fillStyle = cols[2];
  ctx.fill(starPath(R * 0.39, R * 0.24, 7, jit[1] + 0.5, jit));
  ctx.restore();
}

const ROCK = P('M-14 -6 C-12 -14 -2 -17 6 -14 C14 -11 17 -3 14 5 C11 13 1 16 -7 13 C-15 10 -17 2 -14 -6 Z');
const ROCK_CRACKS = P('M-6 -8 L-1 -2 L6 -4 M-1 -2 L-3 6');
export function drawArcaneMeteor(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.save();
  ctx.translate(x, y);
  // traîne violette dans le sens de la chute (vers le bas, en avant)
  ctx.save();
  ctx.rotate(Math.atan2(110, 70));
  drawInkFlame(ctx, radius * 0.9, radius * 3.4, performance.now() / 40, ['#8E4FD8', '#C79BFF', '#F4E6FF'], 3);
  ctx.restore();
  const k = radius / 15;
  ctx.scale(k, k);
  shp(ctx, ROCK, grade(RAW.obsidian), { d: 3, rim: 1.2, lw: 2.6 / k });
  ctx.lineWidth = 1.4 / k;
  ctx.strokeStyle = '#C79BFF';
  ctx.stroke(ROCK_CRACKS);
  ctx.restore();
}

/* ---------- ondes et tourbillons ---------- */
function crescent(r: number, th: number, a0: number, a1: number) {
  const n = 18;
  const outer: V2[] = [];
  const inner: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = lerp(a0, a1, t);
    const w = th * Math.sin(t * Math.PI);
    outer.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    inner.push({ x: Math.cos(a) * (r - w), y: Math.sin(a) * (r - w) });
  }
  const p = new Path2D();
  smoothThrough(p, outer, true);
  smoothThrough(p, inner.reverse(), false);
  p.closePath();
  return p;
}
export function drawShieldWave(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = fadeOut(progress, 0.45);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const r = (26 + i * 16) + progress * (50 + i * 10);
    const half = 0.62 - i * 0.08;
    const p = crescent(r, 9 - i * 2, -half, half);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke(p);
    ctx.fillStyle = i === 0 ? '#FFD54A' : PAPER;
    ctx.fill(p);
  }
  ctx.restore();
}

export function drawBloodWhirlwind(ctx: CanvasRenderingContext2D, x: number, groundY: number, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.translate(x, groundY - 58);
  ctx.globalAlpha = progress < 0.12 ? progress / 0.12 : fadeOut(progress, 0.5);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ry = -34 + i * 30;
    const rx = 62 - Math.abs(i - 1) * 8;
    const rot = progress * Math.PI * 8 + i * 2.1;
    const n = 18;
    const outer: V2[] = [];
    const inner: V2[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const a = rot + t * Math.PI * 1.3;
      const w = 9 * E.out(t);
      outer.push({ x: Math.cos(a) * rx, y: ry + Math.sin(a) * 14 });
      inner.push({ x: Math.cos(a) * (rx - w), y: ry + Math.sin(a) * (14 - w * 0.35) - w * 0.4 });
    }
    const p = new Path2D();
    smoothThrough(p, outer, true);
    smoothThrough(p, inner.reverse(), false);
    p.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke(p);
    ctx.fillStyle = PAPER;
    ctx.fill(p);
    const acc = new Path2D();
    smoothThrough(acc, outer.slice(6), true);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#D23B2C';
    ctx.stroke(acc);
  }
  ctx.restore();
}

/* ---------- éclats ---------- */
function fourPoint(r: number, k = 0.18) {
  const p = new Path2D();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * k;
    if (i) p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else p.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  p.closePath();
  return p;
}
export function drawGlintStar(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const pulse = Math.sin(progress * Math.PI);
  const r = radius * (0.45 + pulse * 0.75);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(progress * 0.6);
  ctx.globalAlpha = Math.min(1, pulse * 1.4);
  const p = fourPoint(r);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke(p);
  ctx.fillStyle = PAPER;
  ctx.fill(p);
  ctx.fillStyle = color;
  ctx.fill(fourPoint(r * 0.45, 0.3));
  ctx.restore();
}

export function drawClashFlare(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, progress: number, isPerfect: boolean): void {
  if (progress <= 0 || progress >= 1) return;
  const jit = jitFor(x, y + 2);
  const size = isPerfect ? 40 : 28;
  const s = progress < 0.16 ? lerp(0.5, 1.1, E.out(progress / 0.16)) : lerp(1.1, 0.8, (progress - 0.16) / 0.84);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fadeOut(progress, 0.4);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // traits qui partent du choc
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + jit[i % jit.length] * 0.5;
    const r0 = size * (0.9 + progress * 0.6);
    const r1 = r0 + size * 0.45;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }
  const o = starPath(size * s, size * 0.42 * s, 8, jit[2], jit);
  ctx.lineWidth = 3.6;
  ctx.stroke(o);
  ctx.fillStyle = PAPER;
  ctx.fill(o);
  ctx.fillStyle = color;
  ctx.fill(starPath(size * 0.55 * s, size * 0.25 * s, 8, jit[2] + 0.2, jit));
  ctx.restore();
}

/* ---------- bandeau de technique (écran) ---------- */
export function drawCutInBanner(ctx: CanvasRenderingContext2D, canvasW: number, title: string, subtitle: string, accentColor: string, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const easeIn = progress < 0.16 ? 1 - Math.pow(1 - progress / 0.16, 3) : 1;
  const easeOut = progress > 0.78 ? 1 - (progress - 0.78) / 0.22 : 1;
  const alpha = Math.max(0, Math.min(1, easeIn * easeOut));
  const slideX = (1 - easeIn) * -120 + (1 - easeOut) * 90;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(canvasW * 0.5 + slideX, 114);
  ctx.rotate(-0.025);
  const w = Math.min(canvasW * 0.72, 520);
  const h = 50;
  const band = new Path2D();
  band.moveTo(-w * 0.5 + 14, -h * 0.5);
  band.lineTo(w * 0.5, -h * 0.5);
  band.lineTo(w * 0.5 - 14, h * 0.5);
  band.lineTo(-w * 0.5, h * 0.5);
  band.closePath();
  ctx.save();
  ctx.translate(5, 5);
  ctx.fillStyle = 'rgba(20,12,8,.8)';
  ctx.fill(band);
  ctx.restore();
  ctx.fillStyle = '#241812';
  ctx.fill(band);
  ctx.lineWidth = 3;
  ctx.strokeStyle = accentColor;
  ctx.stroke(band);
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5 + 14, -h * 0.5);
  ctx.lineTo(-w * 0.5 + 32, -h * 0.5);
  ctx.lineTo(-w * 0.5 + 18, h * 0.5);
  ctx.lineTo(-w * 0.5, h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(subtitle.toUpperCase(), 6, -12);
  ctx.font = '900 20px "Bricolage Grotesque", sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeText(title, 6, 8);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillText(title, 6, 8);
  ctx.restore();
}

/* ---------- aura de panoplie (cercle au sol) ---------- */
export function drawSetAura(ctx: CanvasRenderingContext2D, x: number, groundY: number, color: string, tier: number, time: number): void {
  if (tier < 4) return;
  const full = tier >= 6;
  ctx.save();
  ctx.translate(x, groundY + 1);
  ctx.globalAlpha = full ? 0.85 : 0.6;
  const R = full ? 48 : 40;
  const n = full ? 10 : 8;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a0 = time * (full ? 1.2 : 0.8) + (i / n) * TAU;
    const a1 = a0 + (TAU / n) * 0.55;
    ctx.beginPath();
    ctx.ellipse(0, 0, R, R * 0.2, 0, a0, a1);
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- arme qui vole (désarmement, lancer) ---------- */
const NEUTRAL: Look = (() => {
  const skin = rawOf('#E0A877');
  const hair = rawOf('#3B2416');
  return { skin, hair, shaved: hair, prim: rawOf('#9A2F24'), sec: rawOf('#2E4A6B'), eyeHex: '#1B120C', build: 'balanced' } as Look;
})();
/** L'arme pointe vers +x, centrée sur son milieu. Même signature que l'ancien dessin. */
export function drawWeapon(ctx: CanvasRenderingContext2D, weaponId: WeaponId, scale = 1, furieGlow = 0, upgradeTier = 0, venomCoated = false): void {
  void furieGlow;
  void venomCoated;
  const model = modelOf(weaponId);
  if (!model) return;
  const dc: DC = {
    ctx,
    m: (raw) => grade(raw, {}),
    mf: (raw) => grade(raw, { far: true }),
    t: performance.now() / 1000,
    face: 'calm',
    blink: false,
    crest: 0,
    flash: false,
    look: NEUTRAL,
  };
  ctx.save();
  const k = 0.58 * scale;
  ctx.scale(k, k);
  ctx.rotate(Math.PI / 2);
  ctx.translate(0, -model.tip * 0.45);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  model.draw(dc, weaponAccent(weaponId), upgradeTier);
  ctx.restore();
}

/* ---------- petits éléments pour le moteur de combat ---------- */
/** Trois boules cerclées d'encre (poussière, fumée). */
export function drawInkPuff(ctx: CanvasRenderingContext2D, r: number, lo: string, hi = light(lo, 0.35), lw = 2.4) {
  const blobs = [
    [-r * 0.78, 0, r * 0.8],
    [0, -r * 0.44, r],
    [r * 0.82, 0, r * 0.74],
  ];
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  for (const [x, y, rr] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = lo;
  for (const [x, y, rr] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = hi;
  for (const [x, y, rr] of blobs) {
    ctx.beginPath();
    ctx.arc(x - rr * 0.18, y - rr * 0.22, rr * 0.72, 0, TAU);
    ctx.fill();
  }
}
/** Étincelle en losange orientée dans le sens du mouvement. */
export function drawInkSpark(ctx: CanvasRenderingContext2D, len: number, w: number, fill: string) {
  const p = new Path2D();
  p.moveTo(len, 0);
  p.lineTo(0, w);
  p.lineTo(-len * 0.9, 0);
  p.lineTo(0, -w);
  p.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke(p);
  ctx.fillStyle = fill;
  ctx.fill(p);
}
/** Anneau au sol : encre + couleur. */
export function drawInkRing(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, w = 2.4) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.lineWidth = w + 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}
const GEM = P('M0 -18 L13 -4 L0 18 L-13 -4 Z');
const GEM_FACETS = P('M-13 -4 L13 -4 M0 -18 L-5 -4 L0 18 M0 -18 L5 -4 L0 18');
/** Relique de l'arène : gemme taillée. */
export function drawRelicGem(ctx: CanvasRenderingContext2D, color: string) {
  const mat: Mat = grade(rawOf(color));
  shp(ctx, GEM, mat, { d: 3, rim: 1.4, lw: 2.6 });
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = 'rgba(42,24,16,.45)';
  ctx.stroke(GEM_FACETS);
}
/** Texte de BD : contour d'encre épais, ombre portée de la couleur foncée. */
export function drawInkText(ctx: CanvasRenderingContext2D, text: string, color: string, px = 24) {
  ctx.font = `800 ${px}px "Bricolage Grotesque", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.3;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = dark(color, 0.45);
  ctx.fillText(text, 0, px * 0.09);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
}

/**
 * Bulle d'annonce au-dessus d'un combattant (nom du coup qui arrive) : cartouche papier,
 * trait d'encre, petite pointe vers le bas. `k` de 0 à 1 pour l'apparition (et la disparition).
 */
export function drawCallout(ctx: CanvasRenderingContext2D, text: string, color: string, k: number) {
  const px = 17;
  ctx.font = `800 ${px}px "Bricolage Grotesque", sans-serif`;
  const w = ctx.measureText(text).width + 26;
  const h = px + 14;
  const s = 0.7 + 0.3 * Math.min(1, k * 1.4);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k * 3);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h, w, h, 7);
  ctx.moveTo(-7, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(7, 0);
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#FAF1E2';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // liseré de la couleur du coup sous le texte
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 + 9, -6, w - 18, 2.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(text, 0, -h / 2 - 1);
  ctx.restore();
}
