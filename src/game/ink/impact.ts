// Éclats de coups : entailles, chocs, percées, griffures, et l'« image d'impact » des coups décisifs.
// Formes franches : encre dessous, couleur de l'arme, éclat blanc au centre. Tout s'éteint en s'amincissant.
import { clamp, E, INK, lerp, TAU } from './core';

export type HitKind = 'cut' | 'cross' | 'crush' | 'pierce' | 'punch' | 'claw';

/** Suite pseudo-aléatoire : le même coup garde la même forme pendant toute sa durée. */
const suite = (seed: number) => {
  let a = (Math.abs(Math.floor(seed)) * 7919 + 104729) % 233280;
  return () => (a = (a * 9301 + 49297) % 233280) / 233280;
};
/** Amande très effilée, renflée avant le milieu. */
function lens(L: number, w: number): Path2D {
  const p = new Path2D();
  p.moveTo(-L, 0);
  p.quadraticCurveTo(-L * 0.12, -w, L, 0);
  p.quadraticCurveTo(-L * 0.12, w, -L, 0);
  p.closePath();
  return p;
}
function cut(ctx: CanvasRenderingContext2D, ang: number, len: number, w: number, color: string, p: number, delay = 0) {
  const u = clamp((p - delay) / (1 - delay), 0, 1);
  if (u <= 0 || u >= 1) return;
  const grow = lerp(0.5, 1.1, E.out(Math.min(1, u / 0.3)));
  const th = w * (u < 0.16 ? 0.45 + u * 3.4 : Math.pow(1 - (u - 0.16) / 0.84, 1.6));
  ctx.save();
  ctx.rotate(ang);
  ctx.translate(lerp(-0.14, 0.18, E.out(u)) * len, 0);
  ctx.lineJoin = 'round';
  const o = lens(len * grow, th);
  ctx.lineWidth = Math.max(1.2, 6 * Math.sqrt(th / w));
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = color;
  ctx.fill(o);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(lens(len * grow * 0.94, th * 0.55));
  ctx.restore();
}
/** Pointes rayonnantes, larges à la base, qui s'éloignent en s'effilant. */
function rays(ctx: CanvasRenderingContext2D, R: number, color: string, p: number, seed: number, n: number, a0 = 0, spread = TAU) {
  const r = suite(seed);
  const out = E.out(p);
  const left = Math.pow(1 - p, 1.25);
  const paths: [Path2D, boolean][] = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((i + 0.15 + r() * 0.7) / n) * spread;
    const from = R * (0.3 + 0.68 * out) * (0.88 + 0.24 * r());
    const l = R * (0.42 + 0.62 * r()) * left;
    const w = R * (0.055 + 0.05 * r()) * left;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const q = new Path2D();
    q.moveTo(c * from - s * w, s * from + c * w);
    q.lineTo(c * (from + l), s * (from + l));
    q.lineTo(c * from + s * w, s * from - c * w);
    q.lineTo(c * (from - w * 1.4), s * (from - w * 1.4));
    q.closePath();
    paths.push([q, i % 3 === 0]);
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, 5 * left);
  ctx.strokeStyle = INK;
  for (const [q] of paths) ctx.stroke(q);
  for (const [q, white] of paths) {
    ctx.fillStyle = white ? '#FFFFFF' : color;
    ctx.fill(q);
  }
}
/** Débris : petits morceaux anguleux qui giclent, tournent sur eux-mêmes et retombent. */
function chips(ctx: CanvasRenderingContext2D, R: number, color: string, p: number, seed: number, n: number) {
  const r = suite(seed + 53);
  const out = E.out(p);
  const left = 1 - p * p;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.8) / n) * TAU;
    const d = R * (0.3 + (0.5 + 0.55 * r()) * out);
    const s = R * (0.05 + 0.06 * r()) * left;
    const turn = r() * TAU + p * (r() - 0.5) * 11;
    const cx = Math.cos(a) * d;
    const cy = Math.sin(a) * d * 0.9 + R * 0.42 * p * p;
    const q = new Path2D();
    for (let k = 0; k < 4; k++) {
      const b = turn + (k + 0.35 * r()) * (TAU / 4);
      const l = s * (k % 2 ? 1.55 : 0.8);
      if (k) q.lineTo(cx + Math.cos(b) * l, cy + Math.sin(b) * l);
      else q.moveTo(cx + Math.cos(b) * l, cy + Math.sin(b) * l);
    }
    q.closePath();
    ctx.lineWidth = Math.max(1, 4 * left);
    ctx.stroke(q);
    ctx.fillStyle = i % 3 === 1 ? '#FFFFFF' : color;
    ctx.fill(q);
  }
}
/** Souffle d'un coup de poing : deux croissants effilés qui filent devant le poing. */
function gust(ctx: CanvasRenderingContext2D, R: number, color: string, p: number) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  for (let i = 0; i < 2; i++) {
    const u = clamp((p - i * 0.12) / (1 - i * 0.12), 0, 1);
    if (u <= 0 || u >= 1) continue;
    const left = Math.pow(1 - u, 1.25);
    const x = R * (0.3 + i * 0.3 + 0.55 * E.out(u));
    const h = R * (0.36 + 0.26 * E.out(u)) * (i ? 0.7 : 1);
    const w = R * 0.2 * left;
    const q = new Path2D();
    q.moveTo(x - h * 0.3, -h);
    q.quadraticCurveTo(x + h * 0.42 + w, 0, x - h * 0.3, h);
    q.quadraticCurveTo(x + h * 0.42 - w, 0, x - h * 0.3, -h);
    q.closePath();
    ctx.lineWidth = Math.max(1, 4.6 * left);
    ctx.stroke(q);
    ctx.fillStyle = i ? '#FFFFFF' : color;
    ctx.fill(q);
  }
}
/** Cœur du choc : étoile irrégulière blanche, vite éteinte. */
function core(ctx: CanvasRenderingContext2D, R: number, color: string, p: number, seed: number) {
  const u = p / 0.42;
  if (u >= 1) return;
  const r = suite(seed + 17);
  const k = u < 0.25 ? 0.6 + u * 1.9 : Math.pow(1 - (u - 0.25) / 0.75, 0.8) * 1.07;
  const star = (K: number) => {
    const g = suite(seed + 31);
    const q = new Path2D();
    const n = 9;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU + 0.2;
      const d = (i % 2 ? 0.42 : 0.8 + g() * 0.5) * K;
      if (i) q.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      else q.moveTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    q.closePath();
    return q;
  };
  void r;
  const o = star(R * 0.6 * k);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = color;
  ctx.fill(o);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(star(R * 0.42 * k));
}

/**
 * Éclat d'un coup qui porte. `ang` : direction du coup à l'écran (radians, 0 = vers la droite, positif vers le bas) ;
 * `size` : demi-longueur en unités du monde ; `p` : avancement de 0 à 1.
 */
export function drawHit(ctx: CanvasRenderingContext2D, kind: HitKind, x: number, y: number, ang: number, size: number, color: string, p: number, seed: number): void {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  switch (kind) {
    case 'cut':
      cut(ctx, ang, size, size * 0.17, color, p);
      ctx.save();
      ctx.rotate(ang + Math.PI / 2);
      rays(ctx, size * 0.5, color, Math.min(1, p * 1.15), seed, 5, -0.55, 1.1);
      ctx.restore();
      break;
    case 'cross': {
      cut(ctx, ang, size, size * 0.15, color, p);
      cut(ctx, -ang * 0.8 + (Math.cos(ang) < 0 ? Math.PI * 0.2 : 0), size * 0.92, size * 0.14, color, p, 0.2);
      break;
    }
    case 'claw':
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(Math.cos(ang + Math.PI / 2) * i * size * 0.27, Math.sin(ang + Math.PI / 2) * i * size * 0.27);
        cut(ctx, ang + i * 0.05, size * (i ? 0.72 : 0.9), size * 0.11, color, p, 0.08 * (i + 1));
        ctx.restore();
      }
      break;
    case 'pierce':
      ctx.rotate(ang);
      cut(ctx, 0, size * 1.05, size * 0.12, color, p);
      ctx.translate(size * 0.12, 0);
      rays(ctx, size * 0.62, color, p, seed, 5, -0.5, 1);
      // la gerbe : des aiguilles rejetées en arrière, de part et d'autre de la pointe
      rays(ctx, size * 0.46, color, p, seed + 3, 3, 1.7, 0.95);
      rays(ctx, size * 0.46, color, p, seed + 5, 3, -2.65, 0.95);
      break;
    case 'punch':
      ctx.rotate(ang);
      core(ctx, size * 0.8, color, p, seed);
      rays(ctx, size * 0.8, color, p, seed, 7, -1.15, 2.3);
      gust(ctx, size * 0.95, color, p);
      break;
    default:
      rays(ctx, size, color, p, seed, 11);
      chips(ctx, size, color, p, seed, 9);
      core(ctx, size, color, p, seed);
  }
  ctx.restore();
}

/**
 * Fond d'une image d'impact : aplat et traits de vitesse qui convergent vers le coup.
 * Les combattants y sont ensuite posés en silhouettes. Ne dure que quelques images.
 */
export function drawImpactField(ctx: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, bg: string, fg: string, accent: string, seed: number): void {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.06;
  const m = Math.min(W, H);
  const r = suite(seed);
  const wedge = (n: number, inner: number, span: number, wide: number) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.9) / n) * TAU;
      const w = wide * (0.3 + r());
      const from = m * (inner + span * r());
      ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
      ctx.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R);
      ctx.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R);
      ctx.closePath();
    }
    ctx.fill();
  };
  ctx.fillStyle = accent;
  wedge(13, 0.34, 0.2, 0.05);
  ctx.fillStyle = fg;
  wedge(58, 0.26, 0.4, 0.017);
}

/** Nombre de dégâts : chiffres massifs penchés, deux tons francs, l'intitulé en petit au-dessus. */
const LABEL_K = 0.42;
const TAG_K = 0.4;
/** Demi-largeur du bloc de dégâts (chiffre, intitulé, état), pour le garder entier dans le cadre. */
export function damageHalfWidth(ctx: CanvasRenderingContext2D, text: string, label: string | undefined, tag: string | undefined, px: number): number {
  const w = (t: string, s: number) => {
    ctx.font = `800 ${s}px "Bricolage Grotesque", sans-serif`;
    return ctx.measureText(t).width + s * 0.34;
  };
  return Math.max(w(text, px), label ? w(label, Math.max(11, px * LABEL_K)) : 0, tag ? w(tag, Math.max(11, px * TAG_K)) : 0) / 2 + px * 0.1;
}

export function drawDamage(
  ctx: CanvasRenderingContext2D,
  text: string,
  label: string | undefined,
  color: string,
  shade: string,
  px: number,
  tag?: string,
  tagColor = '#FFF8E8'
): void {
  ctx.save();
  ctx.transform(1, 0, -0.14, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const small = (t: string, s: number, y: number, fill: string) => {
    ctx.font = `800 ${s}px "Bricolage Grotesque", sans-serif`;
    ctx.lineWidth = s * 0.36;
    ctx.strokeStyle = INK;
    ctx.strokeText(t, 0, y);
    ctx.fillStyle = fill;
    ctx.fillText(t, 0, y);
  };
  if (tag) small(tag, Math.max(11, px * TAG_K), px * 0.74, tagColor);
  ctx.font = `800 ${px}px "Bricolage Grotesque", sans-serif`;
  ctx.lineWidth = px * 0.24;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = shade;
  ctx.fillText(text, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-px * 4, -px, px * 8, px * 1.04);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
  if (label) small(label, Math.max(11, px * LABEL_K), -px * 0.74, '#FFF8E8');
  ctx.restore();
}
