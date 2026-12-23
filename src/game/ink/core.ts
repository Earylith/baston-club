// Style « BD encrée » : outils de base partagés par tous les dessins du jeu.
// Chaque forme = trait d'encre brun, deux tons (ombre propre + base) et un liseré de lumière,
// calculés d'après une lumière fixe venant d'en haut à droite de l'écran.

export const TAU = Math.PI * 2;
export const INK = '#2A1810';
export const INK_SOFT = 'rgba(42,24,16,.6)';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rad = (d: number) => (d * Math.PI) / 180;
export const E = {
  lin: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
};
export type Ease = keyof typeof E;
export interface V2 {
  x: number;
  y: number;
}
export const rotv = (v: V2, a: number): V2 => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
export const add = (a: V2, b: V2): V2 => ({ x: a.x + b.x, y: a.y + b.y });
// direction « vers l'avant positive », 0 = vers le bas
export const dirv = (a: number, l: number): V2 => ({ x: Math.sin(a) * l, y: Math.cos(a) * l });

export function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Les six nombres d'une transformation, lus une seule fois : bien plus rapide que de relire la matrice à chaque point. */
export type M6 = readonly [number, number, number, number, number, number];
export const m6 = (m: DOMMatrix): M6 => [m.a, m.b, m.c, m.d, m.e, m.f];
export const porte = (m: M6, x: number, y: number): V2 => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

/* ---------- couleurs ---------- */
export type RGB = [number, number, number];
export function hexRgb(h: string): RGB {
  if (!h) return [128, 128, 128];
  if (h[0] === '#') {
    if (h.length === 4) return [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16)) as RGB;
    return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const m = h.match(/(\d+(?:\.\d+)?)/g);
  return m ? ([+m[0], +m[1], +m[2]] as RGB) : [128, 128, 128];
}
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
export const WHITE: RGB = [255, 251, 242];

/** Matière prête à peindre : base, ombre, lumière (chaînes CSS). */
export interface Mat {
  b: string;
  s: string;
  l: string;
}
/** Matière brute : base, ombre, lumière. */
export type MatRaw = [RGB, RGB, RGB];

/** Fabrique une matière (base, ombre chaude et plus saturée, lumière douce) à partir d'une seule couleur. */
export function matFrom(hex: string, k = 1): MatRaw {
  const b = hexRgb(hex);
  const lum = (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11) / 255;
  const shadeTint: RGB = [70, 30, 50];
  const s = mixRgb([b[0] * 0.66, b[1] * 0.6, b[2] * 0.66], shadeTint, 0.12 * k);
  const l = mixRgb(b, [255, 247, 228], 0.42 + (1 - lum) * 0.12);
  return [b, s, l];
}
export function matHex(b: string, s: string, l: string): MatRaw {
  return [hexRgb(b), hexRgb(s), hexRgb(l)];
}

/* ---------- formes ---------- */
export const P = (d: string) => new Path2D(d);
export const ell = (cx: number, cy: number, rx: number, ry: number, ccw = false) => {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, 0, 0, TAU, ccw);
  return p;
};
export const circ = (cx: number, cy: number, r: number) => ell(cx, cy, r, r);

/* ---------- qualité (téléphones modestes : pas de liseré, pas d'épaississement) ---------- */
let QUALITY: 'high' | 'low' = 'high';
export function setInkQuality(q: 'high' | 'low') {
  QUALITY = q;
}
export function inkQuality() {
  return QUALITY;
}

/* ---------- rendu d'une forme ---------- */
const LIGHT = { x: 0.5, y: -0.866 };
function lightLocal(ctx: CanvasRenderingContext2D): V2 {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const x = (m.d * LIGHT.x - m.c * LIGHT.y) / det;
  const y = (-m.b * LIGHT.x + m.a * LIGHT.y) / det;
  const n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}
export interface ShpOpts {
  /** profondeur de l'ombre propre */
  d?: number;
  /** largeur du liseré de lumière */
  rim?: number;
  /** trait extérieur */
  lw?: number;
  /** épaississement du trait côté ombre */
  wo?: number;
  clip?: Path2D;
  extra?: (ctx: CanvasRenderingContext2D) => void;
  rule?: CanvasFillRule;
}
/**
 * Peint une forme : trait d'encre plus épais côté ombre, ombre propre décalée, base, liseré.
 * Le liseré est obtenu en peignant la lumière puis en recouvrant par l'ombre et la base
 * décalées à l'opposé de la lumière (pas de chemin créé à chaque image).
 */
export function shp(ctx: CanvasRenderingContext2D, path: Path2D, c: Mat, o: ShpOpts = {}) {
  const lowQ = QUALITY === 'low';
  const d = o.d ?? 5;
  const rim = lowQ ? 0 : o.rim ?? 0;
  const lw = o.lw ?? 2.4;
  const wo = lowQ ? 0 : o.wo ?? 1.4;
  const fr = o.rule || 'nonzero';
  const L = lightLocal(ctx);
  if (o.clip) {
    ctx.save();
    ctx.clip(o.clip);
  }
  ctx.fillStyle = INK;
  if (wo) {
    ctx.translate(-L.x * wo, -L.y * wo);
    ctx.fill(path, fr);
    ctx.translate(L.x * wo, L.y * wo);
  }
  if (lw) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 2;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }
  ctx.save();
  ctx.clip(path, fr);
  if (rim && c.l) {
    ctx.fillStyle = c.l;
    ctx.fill(path, fr);
    ctx.translate(-L.x * rim, -L.y * rim);
  }
  ctx.fillStyle = d ? c.s : c.b;
  ctx.fill(path, fr);
  if (d) {
    ctx.translate(L.x * d, L.y * d);
    ctx.fillStyle = c.b;
    ctx.fill(path, fr);
    ctx.translate(-L.x * d, -L.y * d);
  }
  if (o.extra) o.extra(ctx);
  ctx.restore();
  if (o.clip) ctx.restore();
}
export function ink(ctx: CanvasRenderingContext2D, path: Path2D, w = 1.5, col = INK) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
}
export function solid(ctx: CanvasRenderingContext2D, path: Path2D, col: string) {
  ctx.fillStyle = col;
  ctx.fill(path);
}

/* ---------- utilitaires de tracé ---------- */
export function starPath(R1: number, R2: number, n: number, rot: number, jit: number[]) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const r = (i % 2 ? R2 : R1) * (1 + ((jit[i % jit.length] ?? 0.5) - 0.5) * 0.3);
    const a = rot + (i * Math.PI) / n;
    if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  p.closePath();
  return p;
}
export function smoothThrough(path: Path2D, pts: V2[], first: boolean) {
  if (first) path.moveTo(pts[0].x, pts[0].y);
  else path.lineTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    path.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
  }
  const l = pts[pts.length - 1];
  path.lineTo(l.x, l.y);
}
export const bez = (a: number[], b: number[], c: number[], d: number[], t: number): V2 => {
  const u = 1 - t;
  return {
    x: u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    y: u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  };
};
/** Éclat de BD (étoile à quatre branches) pour les pièces légendaires. */
export function sparkleAt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  if (s <= 0.2) return;
  const p = new Path2D();
  p.moveTo(x, y - s);
  p.quadraticCurveTo(x, y, x + s * 0.75, y);
  p.quadraticCurveTo(x, y, x, y + s);
  p.quadraticCurveTo(x, y, x - s * 0.75, y);
  p.quadraticCurveTo(x, y, x, y - s);
  p.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke(p);
  ctx.fillStyle = '#FFFDF2';
  ctx.fill(p);
}
/** Taille de l'éclat à l'instant t (s) : bref, de temps en temps. */
export function sparkleSize(t: number, phase: number, size: number, fixed = false) {
  let u = (((t * 1000 + phase) % 2600) + 2600) % 2600 / 2600;
  if (fixed) u = 0.11;
  if (u > 0.22) return 0;
  return Math.sin((u / 0.22) * Math.PI) * size;
}
