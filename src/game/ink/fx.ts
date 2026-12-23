// Effets de combat au style encré : formes cerclées d'encre, aplats, aucun dégradé ni halo.
// Mêmes signatures que les anciens effets, pour que le moteur de combat n'ait rien à changer.
import type { WeaponId } from '../types';
import { circ, clamp, css, E, hexRgb, INK, lerp, makeRng, Mat, mixRgb, P, shp, smoothThrough, starPath, TAU, V2, WHITE } from './core';
import type { DC, Look } from './dc';
import { flamePath } from './fighter';
import { grade, RAW, rawOf } from './palette';
import { modelOf } from './weapons';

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

/* ---------- coup d'essai (atelier, création du personnage) ---------- */
export function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  radius: number,
  progress: number,
  color: string,
  isCrit: boolean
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
  // croissant effilé : fin à l'arrière, épais vers la lame
  const start = -1.75 + progress * 1.15;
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
    // elle court ensuite au ras du sol, de part et d'autre du point de chute
    const far = 24 + 66 * E.out(clamp(after / 0.4, 0, 1));
    ctx.globalAlpha = clamp(1.25 - after * 1.6, 0, 1);
    if (ctx.globalAlpha > 0.02) {
      for (const d of [-1, 1]) {
        strokeBolt(ctx, jagged(targetX + d * 5, groundY - 2, targetX + d * far * 0.62, groundY + 12, 4, 4, rng), 0.36);
        strokeBolt(ctx, jagged(targetX + d * 6, groundY - 5, targetX + d * far, groundY + 1, 6, 6, rng), 0.5);
      }
    }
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
export function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1, tint = '#C83E25'): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  // Colored kinetic slipstream behind the arrow
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = tint;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(-84, 0);
  ctx.lineTo(-32, 0);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.78;
  for (const [yy, a, b] of [
    [-6, -72, -44],
    [5, -64, -40],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, yy);
    ctx.lineTo(b, yy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const o = { d: 0.8, rim: 0.5, lw: 1.6, wo: 0.6 };
  shp(ctx, ARROW_SHAFT, grade(RAW.wood), o);
  shp(ctx, ARROW_FLETCH, grade(rawOf(tint)), o);
  shp(ctx, ARROW_HEAD, grade(RAW.steel), o);
  ctx.restore();
}

/** Trait arcanique / projectile élémentaire (Vide, Poison, Sang, Solaire) cerclé d'encre. */
export function drawArcaneBolt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  color = '#A855F7',
  radius = 18
): void {
  const t = performance.now() / 1000;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  // Kinetic streaking tail
  const tail = new Path2D();
  tail.moveTo(radius * 0.9, 0);
  tail.quadraticCurveTo(-radius * 0.4, -radius * 0.68, -radius * 2.5, -radius * 0.14);
  tail.lineTo(-radius * 1.75, 0);
  tail.lineTo(-radius * 2.5, radius * 0.14);
  tail.quadraticCurveTo(-radius * 0.4, radius * 0.68, radius * 0.9, 0);
  tail.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke(tail);
  ctx.fillStyle = color;
  ctx.fill(tail);
  // Inner paper-bright lance core
  const core = new Path2D();
  core.moveTo(radius * 0.72, 0);
  core.lineTo(-radius * 0.2, -radius * 0.36);
  core.lineTo(-radius * 1.1, 0);
  core.lineTo(-radius * 0.2, radius * 0.36);
  core.closePath();
  ctx.fillStyle = PAPER;
  ctx.fill(core);
  // éclats semés derrière le trait
  for (let i = 0; i < 3; i++) {
    const u = (t * 2.8 + i / 3) % 1;
    ctx.save();
    ctx.translate(-radius * (0.9 + u * 2.2), (i - 1) * radius * (0.34 + 0.34 * u) + (i === 1 ? -radius * 0.5 * u : 0));
    const sh = fourPoint(7.6 * (1 - u * 0.8), 0.36);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke(sh);
    ctx.fillStyle = light(color, 0.45);
    ctx.fill(sh);
    ctx.restore();
  }
  ctx.restore();
}

/** Déflagration de canon à mitraille : nuage de fumée, flamme et plombs qui filent. */
export function drawCannonBlast(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = fadeOut(progress, 0.5);
  // Muzzle flame burst
  if (progress < 0.55) {
    const k = 1 - progress / 0.55;
    drawInkFlame(ctx, 14 * k + 6, 48 * k + 14, progress * 18, ['#F97316', '#FACC15', '#FFF8E8'], 2.6);
  }
  // Expanding gunsmoke puff
  ctx.save();
  ctx.translate(16 + progress * 24, -6 - progress * 12);
  drawInkPuff(ctx, 11 + progress * 14, '#78716C', '#D6D3D1', 2.2);
  ctx.restore();
  // 5 iron pellets streaking forward
  const angles = [-0.22, -0.1, 0, 0.11, 0.21];
  for (let i = 0; i < angles.length; i++) {
    const dist = 24 + progress * (260 + (i % 2) * 45);
    const px = Math.cos(angles[i]) * dist;
    const py = Math.sin(angles[i]) * dist;
    ctx.beginPath();
    ctx.moveTo(px - 18, py - angles[i] * 18);
    ctx.lineTo(px, py);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#FDE047';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, TAU);
    ctx.fillStyle = '#3F3F46';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

/** Éclat de givre : un cristal taillé lancé pointe en avant, qui sème des esquilles derrière lui. */
export function drawIceShard(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1, radius = 20): void {
  const t = performance.now() / 1000;
  const r = radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    const u = (t * 2.6 + i / 4) % 1;
    ctx.save();
    ctx.translate(-r * (1.1 + u * 2.1), (i % 2 ? 1 : -1) * r * (0.12 + 0.4 * u + i * 0.05));
    ctx.rotate(i + u * 2.4);
    const sh = fourPoint(r * 0.42 * (1 - u * 0.8), 0.42);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke(sh);
    ctx.fillStyle = i % 2 ? '#F4FCFF' : '#9BD6F0';
    ctx.fill(sh);
    ctx.restore();
  }
  const face = (pts: number[][], fill: string) => {
    const p = new Path2D();
    pts.forEach(([a, b], i) => (i ? p.lineTo(a * r, b * r) : p.moveTo(a * r, b * r)));
    p.closePath();
    ctx.fillStyle = fill;
    ctx.fill(p);
    return p;
  };
  const o = new Path2D();
  [[1.7, 0], [0.42, -0.6], [-1.15, -0.34], [-0.86, -0.02], [-1.35, 0.3], [0.34, 0.54]].forEach(([a, b], i) => (i ? o.lineTo(a * r, b * r) : o.moveTo(a * r, b * r)));
  o.closePath();
  ctx.lineWidth = 5.4;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = '#BFE8FA';
  ctx.fill(o);
  face([[1.7, 0], [0.42, -0.6], [-1.15, -0.34], [0.16, -0.12]], '#F4FCFF');
  face([[1.7, 0], [0.16, -0.12], [-0.1, 0.18], [-1.35, 0.3], [0.34, 0.54]], '#6FB2D6');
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
  // rang du fond, puis rang de devant
  { dx: -42, h: 60, w: 18, a: -0.24, y: -4 },
  { dx: 12, h: 100, w: 24, a: 0.05, y: -5 },
  { dx: 46, h: 58, w: 17, a: 0.3, y: -4 },
  { dx: -62, h: 30, w: 15, a: -0.55, y: 4 },
  { dx: -20, h: 80, w: 23, a: -0.13, y: 3 },
  { dx: 30, h: 48, w: 18, a: 0.2, y: 6 },
  { dx: 64, h: 26, w: 13, a: 0.6, y: 3 },
];
export function drawFrostSpikes(ctx: CanvasRenderingContext2D, centerX: number, groundY: number, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.globalAlpha = fadeOut(progress, 0.65);
  ctx.lineJoin = 'round';
  for (const sp of SPIKES) {
    // les cristaux percent du centre vers les bords
    const wait = (Math.abs(sp.dx) / 64) * 0.09;
    const h = sp.h * E.out(clamp((progress - wait) / 0.24, 0, 1));
    if (h < 2) continue;
    const w = sp.w;
    ctx.save();
    ctx.translate(centerX + sp.dx, groundY + sp.y);
    ctx.rotate(sp.a);
    const o = new Path2D();
    o.moveTo(-w * 0.5, 0);
    o.lineTo(-w * 0.44, -h * 0.6);
    o.lineTo(w * 0.04, -h);
    o.lineTo(w * 0.5, -h * 0.5);
    o.lineTo(w * 0.42, 1);
    o.lineTo(w * 0.02, 5);
    o.closePath();
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = INK;
    ctx.stroke(o);
    ctx.fillStyle = '#BFE8FA';
    ctx.fill(o);
    // la face à l'ombre, puis l'arête et un reflet
    const dim = new Path2D();
    dim.moveTo(w * 0.04, -h);
    dim.lineTo(w * 0.5, -h * 0.5);
    dim.lineTo(w * 0.42, 1);
    dim.lineTo(w * 0.02, 5);
    dim.lineTo(w * 0.1, -h * 0.44);
    dim.closePath();
    ctx.fillStyle = '#6FB2D6';
    ctx.fill(dim);
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, -h * 0.16);
    ctx.lineTo(-w * 0.24, -h * 0.58);
    ctx.lineTo(-w * 0.04, -h * 0.8);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#FFFFFF';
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
    // une plaque aux bords cassés, fendue de part en part
    const jit = jitFor(x, 11, 26);
    const plate = new Path2D();
    for (let i = 0; i < 13; i++) {
      const a = ((i + (jit[i] - 0.5) * 0.7) / 13) * TAU;
      const r = 62 * (i % 2 ? 0.7 + 0.12 * jit[i + 13] : 0.9 + 0.2 * jit[i + 13]);
      if (i) plate.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.25);
      else plate.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.25);
    }
    plate.closePath();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = 'rgba(42,24,16,.8)';
    ctx.stroke(plate);
    ctx.fillStyle = '#CDEBF8';
    ctx.fill(plate);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#6FB2D6';
    ctx.stroke(P('M-44 1 L-20 -3 L-2 2 L22 -2 L46 1 M-20 -3 L-26 -9 M-2 2 L6 9 M22 -2 L30 -8'));
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke(P('M-36 -5 L-26 -7 M-8 -9 L8 -9 M30 3 L40 2'));
  } else {
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke(CRACK);
  }
  ctx.restore();
}

/* ---------- lignes de vitesse (écran) ---------- */
export function drawSpeedLines(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number, alpha: number, color = '#FACC15'): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.52;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const outerR = Math.hypot(canvasW, canvasH) * 0.62;
  const innerR = Math.min(canvasW, canvasH) * 0.36;
  const count = 34;
  const rng = makeRng(7);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rng() * 0.08;
    const spread = 0.006 + rng() * 0.012;
    const rIn = innerR + rng() * 70;
    ctx.fillStyle = i % 3 === 0 ? color : INK;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- réticule de Marque du Chasseur (Rôdeur) ---------- */

/* ---------- orbe de vol de vie (vole de la cible vers l'attaquant) ---------- */
/** Goutte lancée (vol de vie) : une tête ronde et une queue effilée dans le sens du vol. */
export function drawDrop(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color = '#34D399', radius = 6): void {
  const r = radius;
  const p = new Path2D();
  p.moveTo(-r * 4.2, 0);
  p.quadraticCurveTo(-r * 1.4, -r * 0.35, -r * 0.35, -r * 0.92);
  p.arc(0, 0, r, -Math.PI * 0.62, Math.PI * 0.62);
  p.quadraticCurveTo(-r * 1.4, r * 0.35, -r * 4.2, 0);
  p.closePath();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke(p);
  ctx.fillStyle = color;
  ctx.fill(p);
  ctx.restore();
}

/* ---------- seconde phase des champions ---------- */
/** Brasier dressé derrière le champion : de hautes langues déchirées qui montent, vacillent et se détachent du sol. */
export function drawPhase2Burst(ctx: CanvasRenderingContext2D, x: number, groundY: number, color: string, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const ease = E.out(clamp(progress / 0.25, 0, 1));
  const fade = fadeOut(progress, 0.62);
  const jit = jitFor(Math.round(x / 40) * 40, 19, 24);
  const lift = E.in(clamp((progress - 0.5) / 0.5, 0, 1)) * 90;
  // Un feu : pied étroit, flancs renflés, cinq langues couchées par le vent, la plus haute au milieu.
  const tongues = (k: number, W: number, H: number) => {
    const n = 5;
    const q = new Path2D();
    q.moveTo(-W * 0.5, 8);
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const sway = Math.sin(progress * 17 + i * 1.7 + k) * W * 0.09;
      const tall = H * (1 - Math.abs(u) * 0.42) * (0.82 + 0.28 * jit[i + k]) * (1 + 0.06 * Math.sin(progress * 27 + i * 2.3 + k));
      const x0 = (((i - 0.5) / (n - 1)) * 2 - 1) * W * 0.8;
      const x1 = (((i + 0.5) / (n - 1)) * 2 - 1) * W * 0.8;
      const tx = u * W * 0.86 + (jit[i + 9 + k] - 0.5) * W * 0.26 + sway;
      const low = H * (0.3 + 0.16 * jit[(i + 5 + k) % 24]) * (1 - Math.abs(u) * 0.2);
      if (i) q.bezierCurveTo(x0 - W * 0.12, -tall * 0.62, tx + W * 0.13, -tall * 0.66, tx, -tall);
      else q.bezierCurveTo(-W * 1.5, -tall * 0.12, tx - W * 0.02, -tall * 0.6, tx, -tall);
      if (i < n - 1) q.bezierCurveTo(tx + W * 0.24, -tall * 0.74, x1 + W * 0.02, -low * 1.5, x1, -low);
      else q.bezierCurveTo(tx + W * 0.26, -tall * 0.72, W * 1.24, -H * 0.24, W * 0.5, 8);
    }
    q.quadraticCurveTo(0, 18, -W * 0.5, 8);
    q.closePath();
    return q;
  };
  drawGroundWave(ctx, x, groundY + 2, 30 + ease * 130 + progress * 40, color, fade);
  ctx.save();
  ctx.translate(x, groundY - lift);
  ctx.globalAlpha = fade;
  ctx.lineJoin = 'round';
  const o = tongues(0, 58 + ease * 22, 226 * ease);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = color;
  ctx.fill(o);
  ctx.fillStyle = light(color, 0.45);
  ctx.fill(tongues(4, 42 + ease * 16, 158 * ease));
  ctx.fillStyle = light(color, 0.82);
  ctx.fill(tongues(2, 26 + ease * 10, 92 * ease));
  ctx.restore();
}

/* ---------- énergie qui jaillit du sol ---------- */
/** Traits de pinceau qui montent derrière celui qui lance un sort, se soigne ou lève sa garde. Rien ne l'encercle. */
export function drawSurge(ctx: CanvasRenderingContext2D, x: number, groundY: number, color: string, progress: number, size = 1): void {
  if (progress <= 0 || progress >= 1) return;
  const jit = jitFor(Math.round(x / 40) * 40, size * 90 + 7, 24);
  const n = 11;
  const pale = light(color, 0.6);
  ctx.save();
  ctx.translate(x, groundY + 5);
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1;
    const wait = jit[(i + 5) % 24] * 0.2;
    const q = clamp((progress - wait) / (1 - wait), 0, 1);
    if (q <= 0) continue;
    const up = E.out(clamp(q / 0.42, 0, 1));
    const H = (50 + 78 * jit[i + 9] + 34 * (1 - Math.abs(u))) * size * up;
    // le trait décolle du sol en fin de course
    const foot = E.in(clamp((q - 0.3) / 0.7, 0, 1)) * (70 + 50 * jit[i + 3]) * size;
    const w = (3.8 + 4.2 * jit[i + 3]) * (1 - q * 0.6);
    const bx = u * 52 * size + (jit[i] - 0.5) * 9;
    const by = -foot + (1 - Math.abs(u)) * 5;
    const tx = bx + u * 10;
    const ty = by - H * (1 - clamp((q - 0.55) / 0.45, 0, 1) * 0.6);
    const blade = new Path2D();
    blade.moveTo(bx, by);
    blade.bezierCurveTo(bx - w, by - H * 0.22, bx - w * 0.7, by - H * 0.6, tx, ty);
    blade.bezierCurveTo(bx + w * 0.7, by - H * 0.6, bx + w, by - H * 0.22, bx, by);
    blade.closePath();
    ctx.globalAlpha = fadeOut(q, 0.72);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke(blade);
    ctx.fillStyle = i % 3 === 1 ? pale : color;
    ctx.fill(blade);
  }
  ctx.restore();
}

/** Onde de choc : des éclats de pinceau filent au ras du sol depuis le point d'impact. `k` : vie restante (1 à 0). */
export function drawGroundWave(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, k: number): void {
  if (k <= 0) return;
  const jit = jitFor(x, y, 34);
  const n = 15;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, k * 1.7);
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const a = ((i + (jit[i] - 0.5) * 0.7) / n) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const far = r * (0.86 + 0.34 * jit[i + 15]);
    const near = far * (0.62 + 0.2 * (1 - k));
    const w = (2.2 + 3.2 * jit[(i + 7) % 34]) * (0.35 + 0.65 * k);
    const dash = new Path2D();
    dash.moveTo(c * far, s * far * 0.2);
    dash.lineTo(c * near - s * w, s * near * 0.2 + c * w * 0.4);
    dash.lineTo(c * near * 0.93, s * near * 0.186);
    dash.lineTo(c * near + s * w, s * near * 0.2 - c * w * 0.4);
    dash.closePath();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke(dash);
    ctx.fillStyle = i % 4 === 0 ? PAPER : color;
    ctx.fill(dash);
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
  // Coups de lame en croissant, jamais d'anneau fermé autour du combattant.
  for (let i = 0; i < 2; i++) {
    const ry = -22 + i * 40;
    const rx = 66 - i * 6;
    const rot = progress * Math.PI * 7 + i * 2.6;
    const n = 14;
    const outer: V2[] = [];
    const inner: V2[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const a = rot + t * Math.PI * 0.72;
      const w = 12 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04));
      outer.push({ x: Math.cos(a) * rx, y: ry + Math.sin(a) * 17 });
      inner.push({ x: Math.cos(a) * (rx - w), y: ry + Math.sin(a) * (17 - w * 0.4) - w * 0.45 });
    }
    const p = new Path2D();
    smoothThrough(p, outer, true);
    smoothThrough(p, inner.reverse(), false);
    p.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke(p);
    ctx.fillStyle = i ? '#D23B2C' : PAPER;
    ctx.fill(p);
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
/** Bandeau des grands moments, posé au pied de la scène, sous les combattants. */
export function drawCutInBanner(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  title: string,
  subtitle: string,
  accentColor: string,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const easeIn = progress < 0.16 ? 1 - Math.pow(1 - progress / 0.16, 3) : 1;
  const easeOut = progress > 0.78 ? 1 - (progress - 0.78) / 0.22 : 1;
  const alpha = Math.max(0, Math.min(1, easeIn * easeOut));
  const slideX = (1 - easeIn) * -120 + (1 - easeOut) * 90;
  const h = 50;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 21px "Bricolage Grotesque", sans-serif';
  const wt = ctx.measureText(title).width;
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  const w = Math.max(320, wt + 96, ctx.measureText(subtitle.toUpperCase()).width + 96);
  // il tient dans la bande de sol sous les pieds, quelle que soit la taille de l'écran
  const k = Math.min(1.25, Math.max(0.56, (canvasH * 0.125) / h), (canvasW - 16) / w);
  ctx.globalAlpha = alpha;
  ctx.translate(canvasW * 0.5 + slideX, canvasH - (h * k) / 2 - 5);
  ctx.scale(k, k);
  const band = new Path2D();
  band.moveTo(-w * 0.5 + 14, -h * 0.5);
  band.lineTo(w * 0.5, -h * 0.5);
  band.lineTo(w * 0.5 - 14, h * 0.5);
  band.lineTo(-w * 0.5, h * 0.5);
  band.closePath();
  ctx.fillStyle = '#241812';
  ctx.fill(band);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke(band);
  const edge = new Path2D();
  edge.moveTo(-w * 0.5 + 14, -h * 0.5);
  edge.lineTo(-w * 0.5 + 30, -h * 0.5);
  edge.lineTo(-w * 0.5 + 16, h * 0.5);
  edge.lineTo(-w * 0.5, h * 0.5);
  edge.closePath();
  ctx.fillStyle = accentColor;
  ctx.fill(edge);
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 6, -12);
  ctx.font = '900 21px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = '#FFFBEB';
  ctx.fillText(title, 6, 8);
  ctx.restore();
}

/* ---------- arme qui vole (désarmement, lancer) ---------- */
const NEUTRAL: Look = (() => {
  const skin = rawOf('#E0A877');
  const hair = rawOf('#3B2416');
  return { skin, hair, shaved: hair, prim: rawOf('#9A2F24'), sec: rawOf('#2E4A6B'), eyeHex: '#1B120C', cle: 'fx', build: 'balanced' } as Look;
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
    look: NEUTRAL,
  };
  ctx.save();
  const k = 0.58 * scale;
  ctx.scale(k, k);
  ctx.rotate(Math.PI / 2);
  ctx.translate(0, -model.tip * 0.45);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  model.draw(dc, upgradeTier);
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
const CALLOUT_PX = 17;
/** Largeur de la bulle d'annonce. */
export function calloutWidth(ctx: CanvasRenderingContext2D, text: string): number {
  ctx.font = `800 ${CALLOUT_PX}px "Bricolage Grotesque", sans-serif`;
  return ctx.measureText(text).width + 26;
}
/** Bulle d'annonce : `tail` place la pointe (−1 à gauche, 0 au milieu, 1 à droite). */
export function drawCallout(ctx: CanvasRenderingContext2D, text: string, color: string, k: number, tail = 0) {
  const w = calloutWidth(ctx, text);
  const h = CALLOUT_PX + 14;
  const s = 0.7 + 0.3 * Math.min(1, k * 1.4);
  const tx = tail * (w / 2 - 17);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k * 3);
  // elle grandit depuis sa pointe
  ctx.translate(tx + tail * 12, 8);
  ctx.scale(s, s);
  ctx.translate(-tx - tail * 12, -8);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h, w, h, 7);
  ctx.moveTo(tx - 7, 0);
  ctx.lineTo(tx + tail * 12, tail ? 8 : 9);
  ctx.lineTo(tx + 7, 0);
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#FAF1E2';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // la base de la pointe ne garde pas le trait du cadre
  ctx.fillStyle = '#FAF1E2';
  ctx.fillRect(tx - 5.4, -2.4, 10.8, 3.4);
  // liseré de la couleur du coup sous le texte
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 + 9, -6, w - 18, 2.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(text, 0, -h / 2 - 1);
  ctx.restore();
}
