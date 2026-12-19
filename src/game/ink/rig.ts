// Squelette du combattant : bras en cinématique directe, jambes en cinématique inverse.
// Repère local : origine au sol sous le combattant, +x vers l'adversaire, y vers le bas.
// Angles « vers l'avant positifs » : 0 = pendant vers le bas, 90 = vers l'avant, 180 = vers le haut.
import { add, clamp, dirv, E, Ease, lerp, rad, rotv, V2 } from './core';

export const LEN = { thigh: 44, shin: 44, ankle: 12, upper: 38, fore: 33 };

export type Face = 'calm' | 'fierce' | 'shout' | 'hurt' | 'dodge' | 'victory' | 'ko';

export interface RigPose {
  rx: number;
  ry: number;
  sx: number;
  sy: number;
  bx: number;
  by: number;
  pel: number;
  tor: number;
  head: number;
  shN: number;
  elN: number;
  /** angle de l'arme tenue en main proche, en degrés depuis la verticale (0 = pointe en haut, 90 = devant) */
  aim: number;
  shF: number;
  elF: number;
  /** inclinaison du bouclier ou de l'arc dans la main éloignée */
  sF: number;
  /** angle de la seconde arme (lames jumelles) */
  aimF: number;
  fNx: number;
  fNy: number;
  fNa: number;
  fFx: number;
  fFy: number;
  fFa: number;
  /** tour sur lui-même (tourbillon), en tours */
  spin: number;
  /** corde de l'arc tirée (0 à 1) */
  draw: number;
  face: Face;
  smear: number;
}

export const GUARD: RigPose = {
  rx: 0, ry: 0, sx: 1, sy: 1, bx: 2, by: 5, pel: 0, tor: 8, head: -4,
  shN: 15, elN: 95, aim: 30, shF: 5, elF: 95, sF: 4, aimF: 40,
  fNx: -34, fNy: 0, fNa: 0, fFx: 32, fFy: 0, fFa: 0, spin: 0, draw: 0,
  face: 'calm', smear: 0,
};
const STEP = new Set(['face', 'smear']);

export interface Rig {
  P: V2;
  pelR: number;
  T: V2;
  torR: number;
  neck: V2;
  headR: number;
  shN: V2;
  shF: V2;
  elbN: V2;
  wrN: V2;
  upN: number;
  foN: number;
  gripN: V2;
  swR: number;
  elbF: V2;
  wrF: V2;
  upF: number;
  foF: number;
  gripF: V2;
  shieldPos: V2;
  hipN: V2;
  hipF: V2;
  thN: number;
  knN: V2;
  snN: number;
  ankN: V2;
  thF: number;
  knF: V2;
  snF: number;
  ankF: V2;
}

function legIk(H: V2, A: V2, L1: number, L2: number) {
  let dx = A.x - H.x;
  let dy = A.y - H.y;
  let d = Math.hypot(dx, dy);
  const dmax = L1 + L2 - 0.6;
  if (d > dmax) {
    dx *= dmax / d;
    dy *= dmax / d;
    d = dmax;
  }
  d = Math.max(d, Math.abs(L1 - L2) + 1);
  const phi = Math.atan2(dx, dy);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const At = phi + a; // genou vers l'avant
  const K = add(H, dirv(At, L1));
  const Aa = add(H, { x: dx, y: dy });
  const As = Math.atan2(Aa.x - K.x, Aa.y - K.y);
  return { th: -At, K, sh: -As, A: Aa };
}
/** Bras éloigné qui vient saisir un point (arme à deux mains) : coude vers le bas. */
function armIk(S: V2, X: V2, L1: number, L2: number) {
  let dx = X.x - S.x;
  let dy = X.y - S.y;
  let d = Math.hypot(dx, dy);
  const dmax = L1 + L2 - 0.8;
  if (d > dmax) {
    dx *= dmax / d;
    dy *= dmax / d;
    d = dmax;
  }
  d = Math.max(d, Math.abs(L1 - L2) + 2);
  const phi = Math.atan2(dx, dy);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const Au = phi - a;
  const El = add(S, dirv(Au, L1));
  const W = add(S, { x: dx, y: dy });
  const Af = Math.atan2(W.x - El.x, W.y - El.y);
  return { Au, Af, El, W };
}

/**
 * Résout la pose. twoHand > 0 : la main éloignée vient tenir le manche de l'arme,
 * à `grip2` unités sous la main proche (le long du manche).
 */
export function solve(p: RigPose, twoHand = 0, grip2 = 18): Rig {
  const pel = rad(p.pel);
  const tor = rad(p.tor);
  const P = { x: p.bx, y: -96 + p.by };
  const T = add(P, rotv({ x: 0, y: -4 }, pel));
  const neck = add(T, rotv({ x: 8, y: -64 }, tor));
  const shN = add(T, rotv({ x: -12, y: -54 }, tor));
  const shF = add(T, rotv({ x: 24, y: -52 }, tor));
  const AuN = rad(p.shN) - tor;
  const AfN = AuN + rad(p.elN);
  const elbN = add(shN, dirv(AuN, LEN.upper));
  const wrN = add(elbN, dirv(AfN, LEN.fore));
  const gripN = add(wrN, rotv({ x: 0.5, y: 8 }, -AfN));
  const swR = rad(p.aim);
  let AuF = rad(p.shF) - tor;
  let AfF = AuF + rad(p.elF);
  let elbF = add(shF, dirv(AuF, LEN.upper));
  let wrF = add(elbF, dirv(AfF, LEN.fore));
  if (twoHand > 0.01) {
    const target = add(gripN, rotv({ x: 0, y: grip2 }, swR));
    // le poignet se place un peu avant la prise
    const tw = add(target, rotv({ x: 0, y: -8 }, AfF));
    const s = armIk(shF, tw, LEN.upper, LEN.fore);
    const k = clamp(twoHand, 0, 1);
    AuF = lerp(AuF, s.Au, k);
    AfF = lerp(AfF, s.Af, k);
    elbF = add(shF, dirv(AuF, LEN.upper));
    wrF = add(elbF, dirv(AfF, LEN.fore));
  }
  const gripF = add(wrF, rotv({ x: 0.5, y: 8 }, -AfF));
  const hipN = add(P, rotv({ x: -9, y: 6 }, pel));
  const hipF = add(P, rotv({ x: 11, y: 4 }, pel));
  const lN = legIk(hipN, { x: p.fNx, y: p.fNy - LEN.ankle }, LEN.thigh, LEN.shin);
  const lF = legIk(hipF, { x: p.fFx, y: p.fFy - LEN.ankle }, LEN.thigh, LEN.shin);
  return {
    P, pelR: pel, T, torR: tor, neck, headR: tor + rad(p.head), shN, shF,
    elbN, wrN, upN: -AuN, foN: -AfN, gripN, swR,
    elbF, wrF, upF: -AuF, foF: -AfF, gripF, shieldPos: add(gripF, { x: 6, y: 0 }),
    hipN, hipF, thN: lN.th, knN: lN.K, snN: lN.sh, ankN: lN.A, thF: lF.th, knF: lF.K, snF: lF.sh, ankF: lF.A,
  };
}

/* ---------- images clés ---------- */
type Key = Partial<RigPose> & { t: number; e?: Ease };
export interface Anim {
  keys: RigPose[];
  ts: number[];
  es: Ease[];
  /** instant de l'impact (ou du lâcher) dans l'animation */
  imp: number;
}
/** Animation sur la progression 0..1 d'un événement. Chaque clé reprend la précédente. */
export function anim(keys: Key[], imp = 0.425, from: RigPose = GUARD): Anim {
  let prev: RigPose = { ...from };
  const out: RigPose[] = [];
  const ts: number[] = [];
  const es: Ease[] = [];
  for (const k of keys) {
    const { t, e, ...rest } = k;
    const full = { ...prev, ...rest } as RigPose;
    out.push(full);
    ts.push(t);
    es.push(e ?? 'io');
    prev = full;
  }
  return { keys: out, ts, es, imp };
}
/** Recale la progression pour que l'impact de l'animation tombe à l'instant réel de l'impact. */
export function warp(p: number, from: number, to: number) {
  if (Math.abs(from - to) < 1e-3 || to <= 0 || to >= 1) return p;
  return p <= to ? (p / to) * from : from + ((p - to) / (1 - to)) * (1 - from);
}
export function sample(A: Anim, t: number): RigPose {
  const K = A.keys;
  if (t <= A.ts[0]) return { ...K[0] };
  for (let i = 1; i < K.length; i++) {
    if (t <= A.ts[i]) {
      const a = K[i - 1];
      const b = K[i];
      const u = E[A.es[i]](clamp((t - A.ts[i - 1]) / (A.ts[i] - A.ts[i - 1] || 1), 0, 1));
      return mixPose(a, b, u);
    }
  }
  return { ...K[K.length - 1] };
}
export function mixPose(a: RigPose, b: RigPose, u: number): RigPose {
  const o = {} as RigPose;
  for (const k in a) {
    const key = k as keyof RigPose;
    if (STEP.has(k)) (o as any)[key] = u < 1 ? a[key] : b[key];
    else (o as any)[key] = lerp(a[key] as number, b[key] as number, u);
  }
  return o;
}
/** Petit mouvement de respiration en garde. T en millisecondes. */
export function idleOverlay(p: RigPose, T: number, w: number) {
  if (w <= 0) return;
  const s = Math.sin((T * Math.PI * 2) / 1400);
  const c = Math.sin((T * Math.PI * 2) / 1400 + 1.1);
  p.by += s * 2.4 * w;
  p.tor += c * 1.3 * w;
  p.head -= s * 1.6 * w;
  p.shN += c * 2.6 * w;
  p.elN -= s * 3 * w;
  p.aim -= s * 2.2 * w;
  p.shF += c * 2 * w;
  p.sF += s * 1.4 * w;
}
/** Course : les jambes alternent, le buste se penche. phase en radians, w de 0 à 1, dir = 1 en avançant. */
export function runOverlay(p: RigPose, phase: number, w: number) {
  if (w <= 0.01) return;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  p.fNx = lerp(p.fNx, -4 + s * 30, w);
  p.fFx = lerp(p.fFx, 6 - s * 30, w);
  p.fNy += -Math.max(0, c) * 18 * w;
  p.fFy += -Math.max(0, -c) * 18 * w;
  p.fNa += Math.max(0, c) * 14 * w;
  p.fFa += Math.max(0, -c) * 14 * w;
  p.by += (1 - Math.abs(c)) * 5 * w - 2 * w;
  p.tor += 7 * w;
  p.shF += -s * 18 * w;
}

/* ---------- poses de référence ---------- */
const RAISED: Partial<RigPose> = { bx: -8, by: 11, tor: -15, head: -10, shN: 160, elN: 34, aim: -49, shF: 82, elF: 22, sF: -8 };
const STRIKE: Partial<RigPose> = { bx: 10, by: 4, tor: 22, head: 6, shN: 92, elN: 15, aim: 80, shF: 12, elF: 58, sF: 12, fFx: 64, fFy: 0, fFa: 0, fNx: -52, sx: 1.04, sy: 0.97 };

/* ---------- bibliothèque d'animations (progression de l'événement, 0..1) ---------- */
// Coup d'épée : l'arme monte pendant la course, s'abat à 0,425 (instant de l'impact), suit, revient.
const SLASH = anim([
  { t: 0 },
  { t: 0.14, tor: 14, bx: 6, shN: 60, elN: 70, aim: 10 },
  { t: 0.3, ...RAISED, tor: -12, head: -8, shN: 153, elN: 30, aim: -35, sx: 1.02, sy: 0.97 },
  { t: 0.37, e: 'out', tor: -15, head: -10, shN: 160, elN: 34, aim: -49 },
  { t: 0.4, e: 'in', bx: -3, by: 9, tor: -6, head: -6, shN: 143, elN: 29, aim: -17, shF: 64, elF: 31, sF: -3, fFx: 46, fFy: -14, fFa: 10, face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', ...STRIKE },
  { t: 0.5, e: 'out', tor: 26, head: 8, shN: 71, elN: 5, aim: 120, by: 11, sx: 1.05, sy: 0.94, smear: 0 },
  { t: 0.62, tor: 18, shN: 60, elN: 25, aim: 95, by: 7, sx: 1, sy: 1, face: 'fierce' },
  { t: 0.8, fFx: 46, fFy: -6, fFa: 4, fNx: -40, tor: 10, shN: 30, elN: 70, aim: 50 },
  { t: 1, ...GUARD },
]);
// Coup lourd à deux mains : grand armé au-dessus de la tête, frappe vers le sol.
const SMASH = anim([
  { t: 0 },
  { t: 0.14, tor: 12, bx: 4, shN: 70, elN: 60, aim: 0, shF: 60, elF: 60 },
  { t: 0.3, bx: -10, by: 12, tor: -18, head: -10, shN: 166, elN: 22, aim: -60, shF: 140, elF: 30, sx: 1.03, sy: 0.96 },
  { t: 0.37, e: 'out', tor: -21, shN: 172, aim: -72, by: 13 },
  { t: 0.4, e: 'in', tor: -4, shN: 140, elN: 22, aim: -10, face: 'shout', smear: 1, fFx: 48, fFy: -12, fFa: 8 },
  { t: 0.425, e: 'lin', bx: 14, by: 20, tor: 34, head: 12, shN: 72, elN: 8, aim: 112, shF: 60, elF: 20, fFx: 66, fFy: 0, fFa: 0, fNx: -56, sx: 1.1, sy: 0.9 },
  { t: 0.52, e: 'out', tor: 38, shN: 54, elN: 10, aim: 140, by: 22, smear: 0 },
  { t: 0.68, tor: 18, shN: 40, elN: 40, aim: 80, by: 10, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
]);
// Enchaînements : les coups suivants d'un combo varient le geste.
// Coup bas : il plonge sur ses appuis et fauche à hauteur des jambes.
const LOW_CUT = anim([
  { t: 0 },
  { t: 0.3, bx: -6, by: 14, tor: -2, head: -4, shN: 120, elN: 40, aim: -10, shF: 50, elF: 50, sx: 1.02, sy: 0.97 },
  { t: 0.4, e: 'in', face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', bx: 14, by: 26, tor: 38, head: 12, shN: 58, elN: 6, aim: 138, shF: 30, elF: 60, fFx: 70, fNx: -58, sx: 1.08, sy: 0.92 },
  { t: 0.52, e: 'out', tor: 40, shN: 50, aim: 162, by: 26, smear: 0 },
  { t: 0.7, tor: 16, by: 12, shN: 40, elN: 50, aim: 80, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
]);
// Coup de pied : buste en arrière, jambe avant détendue vers l'adversaire.
const KICK = anim([
  { t: 0 },
  { t: 0.3, bx: -8, by: 4, tor: -10, head: -4, shN: 20, elN: 100, aim: 20, shF: 50, elF: 70, fFx: 18, fFy: -62, fFa: 30, fNx: -26 },
  { t: 0.4, e: 'in', face: 'shout' },
  { t: 0.425, e: 'lin', bx: -12, by: 0, tor: -26, head: -6, shN: 10, elN: 110, aim: 10, shF: 70, elF: 30, fFx: 86, fFy: -72, fFa: -24, fNx: -22, sx: 1.03, sy: 0.98 },
  { t: 0.55, e: 'out', fFx: 74, fFy: -52, tor: -20 },
  { t: 0.72, fFx: 40, fFy: -4, fFa: 0, tor: 4, face: 'fierce' },
  { t: 1, ...GUARD },
]);
// Revers : l'arme part de la hanche opposée et remonte en diagonale.
const BACKHAND = anim([
  { t: 0 },
  { t: 0.3, bx: 4, by: 10, tor: 24, head: 4, shN: 30, elN: 125, aim: 168, shF: 40, elF: 60 },
  { t: 0.4, e: 'in', face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', bx: 10, by: 6, tor: -6, head: -8, shN: 135, elN: 10, aim: 32, shF: 20, elF: 70, fFx: 60, fNx: -50, sx: 1.03, sy: 0.97 },
  { t: 0.52, e: 'out', shN: 152, aim: 4, tor: -10, smear: 0 },
  { t: 0.7, tor: 6, shN: 60, elN: 60, aim: 40, face: 'fierce' },
  { t: 1, ...GUARD },
]);
const COMBO_VARIANTS = [LOW_CUT, KICK, BACKHAND];

// Estoc (lance, trident, hallebarde) : recul de l'arme puis poussée droite devant.
const THRUST = anim([
  { t: 0, tor: 10, shN: 30, elN: 60, aim: 80, shF: 40, elF: 40 },
  { t: 0.3, bx: -8, by: 9, tor: -6, head: -4, shN: 6, elN: 74, aim: 84, fFx: 40, sx: 1.02, sy: 0.97 },
  { t: 0.4, e: 'in', face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', bx: 14, by: 6, tor: 26, head: 8, shN: 82, elN: 4, aim: 92, fFx: 70, fNx: -56, sx: 1.06, sy: 0.95 },
  { t: 0.52, e: 'out', tor: 22, shN: 70, elN: 12, aim: 95, smear: 0 },
  { t: 0.66, tor: 14, shN: 40, elN: 50, aim: 84, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
]);
// Lames jumelles : deux entailles croisées, la main éloignée frappe juste après.
const TWIN = anim([
  { t: 0, aimF: 60 },
  { t: 0.28, bx: -4, by: 10, tor: -8, shN: 150, elN: 30, aim: -40, shF: 40, elF: 80, aimF: 100 },
  { t: 0.4, e: 'in', face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', ...STRIKE, shF: 150, elF: 30, aimF: -30 },
  { t: 0.47, e: 'out', shN: 80, aim: 110, shF: 100, elF: 10, aimF: 80, smear: 0 },
  { t: 0.62, tor: 16, shN: 50, elN: 40, aim: 70, shF: 40, elF: 60, aimF: 60, face: 'fierce' },
  { t: 1, ...GUARD, aimF: 40 },
]);
// Poings : direct du bras proche.
const PUNCH = anim([
  { t: 0, shF: 30, elF: 110 },
  { t: 0.3, bx: -6, by: 10, tor: -4, shN: 10, elN: 120, aim: 40, shF: 50, elF: 100 },
  { t: 0.4, e: 'in', face: 'shout' },
  { t: 0.425, e: 'lin', bx: 12, by: 5, tor: 26, head: 6, shN: 88, elN: 2, aim: 90, shF: 10, elF: 120, fFx: 62, fNx: -54, sx: 1.05, sy: 0.96 },
  { t: 0.52, e: 'out', tor: 24, shN: 84, elN: 6 },
  { t: 0.66, tor: 12, shN: 30, elN: 100, face: 'fierce' },
  { t: 1, ...GUARD },
]);
// Tir à l'arc : la main éloignée tend l'arc, la main proche tire la corde jusqu'à la joue, lâche à 0,36.
const BOW = anim([
  { t: 0, shF: 20, elF: 60, sF: 0, draw: 0 },
  { t: 0.12, tor: 2, shF: 86, elF: 4, sF: 0, shN: 70, elN: 40, aim: 90, draw: 0.2 },
  { t: 0.32, e: 'out', bx: -4, tor: -4, head: 2, shF: 88, elF: 2, shN: 84, elN: 150, aim: 90, draw: 1, face: 'fierce', fNx: -42, fFx: 38 },
  { t: 0.36, e: 'in', shN: 50, elN: 120, draw: 0, face: 'shout' },
  { t: 0.5, e: 'out', tor: 0, shN: 30, elN: 90 },
  { t: 0.7, shF: 60, elF: 30, face: 'fierce' },
  { t: 1, ...GUARD, shF: 20, elF: 60, sF: 0 },
], 0.36);
// Lancer : bras tiré en arrière, lancer à 0,36.
const THROW = anim([
  { t: 0 },
  { t: 0.28, e: 'out', bx: -10, by: 10, tor: -16, head: -6, shN: 140, elN: 70, aim: -60, shF: 80, elF: 20, fFx: 44, fFy: -8, fFa: 6 },
  { t: 0.36, e: 'in', bx: 10, by: 6, tor: 24, head: 6, shN: 96, elN: 4, aim: 90, shF: 10, elF: 50, fFx: 60, fFy: 0, fFa: 0, fNx: -50, face: 'shout', smear: 1 },
  { t: 0.46, e: 'out', tor: 26, shN: 70, elN: 6, aim: 120, smear: 0 },
  { t: 0.66, tor: 12, shN: 40, elN: 60, aim: 60, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.36);
// Sort lancé (boule de feu, orbe de givre) : l'arme monte, la boule naît à la pointe, l'arme pousse vers l'adversaire à 0,36.
const CAST = anim([
  { t: 0 },
  { t: 0.22, bx: -6, by: 9, tor: -10, head: -12, shN: 150, elN: 20, aim: -20, shF: 46, elF: 50, sF: -8, fNx: -38, fFx: 34, sx: 0.99, sy: 1.03 },
  { t: 0.32, e: 'lin', tor: -12, head: -14, shN: 154, elN: 22, aim: -28, by: 10, face: 'shout' },
  { t: 0.37, e: 'in', bx: 8, by: 6, tor: 16, head: 4, shN: 92, elN: 6, aim: 90, shF: -6, elF: 64, sF: 10, fFx: 50, fNx: -46, sx: 1.05, sy: 0.96 },
  { t: 0.55, e: 'out', tor: 18, shN: 86, elN: 10, aim: 96, by: 8, sx: 1, sy: 1 },
  { t: 0.7, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.37);
// Appel du ciel (foudre, pluie de lames, météore, givre) : l'arme pointée vers le ciel.
const SKY = anim([
  { t: 0 },
  { t: 0.2, bx: -4, by: 9, tor: -8, head: -16, shN: 176, elN: 4, aim: -4, shF: 34, elF: 62, sF: -8, fNx: -40, fFx: 36, sx: 0.98, sy: 1.04, face: 'shout' },
  { t: 0.34, e: 'lin', head: -18, shN: 178, by: 8 },
  { t: 0.4, e: 'out', by: 11, tor: 4, head: -4, shN: 166, elN: 10, aim: 10, sx: 1.03, sy: 0.96 },
  { t: 0.7, face: 'fierce', sx: 1, sy: 1 },
  { t: 1, ...GUARD },
], 0.36);
// Onde de givre : l'arme plantée vers le sol devant lui.
const GROUND_CAST = anim([
  { t: 0 },
  { t: 0.22, bx: -6, by: 9, tor: -10, head: -10, shN: 165, elN: 10, aim: -10, shF: 60, elF: 40 },
  { t: 0.34, e: 'in', bx: 10, by: 22, tor: 30, head: 10, shN: 80, elN: 10, aim: 150, shF: 30, elF: 40, fNx: -50, fFx: 56, face: 'shout', sx: 1.08, sy: 0.92 },
  { t: 0.6, e: 'out', by: 16, tor: 22, sx: 1, sy: 1 },
  { t: 0.8, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.34);
// Barrière, égide, garde : l'arme et le bouclier ramenés devant.
const WARD = anim([
  { t: 0 },
  { t: 0.25, bx: -4, by: 10, tor: -4, head: -6, shN: 60, elN: 70, aim: 0, shF: 70, elF: 20, sF: 20, fNx: -40, fFx: 40, sx: 1.02, sy: 0.97, face: 'shout' },
  { t: 0.55, e: 'lin', shF: 74, by: 9 },
  { t: 0.7, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.35);
// Séisme : saut, arme au-dessus de la tête, frappe du sol à 0,5.
const QUAKE = anim([
  { t: 0 },
  { t: 0.3, bx: -8, by: 2, tor: -18, head: -12, shN: 170, elN: 16, aim: -50, shF: 150, elF: 20, fNx: -18, fNy: -26, fFx: 22, fFy: -30, fNa: -10, fFa: 10, face: 'shout' },
  { t: 0.38, e: 'out', shN: 176, aim: -66 },
  { t: 0.5, e: 'in', bx: 12, by: 24, tor: 36, head: 14, shN: 66, elN: 6, aim: 140, shF: 60, elF: 20, fNx: -46, fNy: 0, fFx: 52, fFy: 0, fNa: 0, fFa: 0, sx: 1.12, sy: 0.88, smear: 1 },
  { t: 0.6, e: 'out', smear: 0, sx: 1, sy: 1 },
  { t: 0.8, by: 12, tor: 16, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.5);
// Charge au bouclier : épaule en avant, bouclier devant.
const CHARGE = anim([
  { t: 0 },
  { t: 0.12, tor: 24, bx: 8, by: 9, shF: 82, elF: 8, sF: 10, shN: 20, elN: 60, aim: 60, face: 'shout' },
  { t: 0.42, tor: 28, bx: 10 },
  { t: 0.46, e: 'out', tor: 34, bx: 14, shF: 92, elF: 0, sF: 16, sx: 1.08, sy: 0.93 },
  { t: 0.62, tor: 20, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.46);
// Tourbillon sanglant : bras tendus, il tourne sur lui-même pendant la fenêtre de frappe.
const WHIRL = anim([
  { t: 0 },
  { t: 0.3, tor: 10, shN: 120, elN: 10, aim: 30, shF: 110, elF: 10, face: 'shout' },
  { t: 0.36, shN: 92, elN: 4, aim: 92, shF: 90, elF: 4, spin: 0 },
  { t: 0.66, e: 'lin', spin: 3 },
  { t: 0.8, shN: 40, elN: 60, aim: 60, shF: 30, elF: 70, spin: 3, face: 'fierce' },
  { t: 1, ...GUARD, spin: 3 },
], 0.36);
// Cri de guerre : buste bombé, bras écartés, bouche ouverte.
const ROAR = anim([
  { t: 0 },
  { t: 0.3, bx: -6, by: 12, tor: -14, head: -16, shN: 60, elN: 30, aim: 40, shF: 70, elF: 30, sF: -20, fNx: -44, fFx: 40, sx: 1.06, sy: 0.95, face: 'shout' },
  { t: 0.75, e: 'lin', tor: -16, head: -18 },
  { t: 1, ...GUARD },
], 0.4);
// Potion : la main éloignée porte la fiole à la bouche.
const DRINK = anim([
  { t: 0 },
  { t: 0.3, tor: -6, head: -22, shF: 150, elF: 130, shN: 20, elN: 80, aim: 40, face: 'calm' },
  { t: 0.75, e: 'lin', head: -26 },
  { t: 1, ...GUARD },
], 0.5);
// Dégainer : la main passe derrière l'épaule, l'arme apparaît à 0,45.
const DRAW = anim([
  { t: 0 },
  { t: 0.4, tor: -6, shN: 175, elN: 120, aim: -150, face: 'fierce' },
  { t: 0.6, e: 'out', tor: 10, shN: 100, elN: 30, aim: 70 },
  { t: 1, ...GUARD },
], 0.45);
// Filet : lancer par-dessus l'épaule.
const NET = anim([
  { t: 0 },
  { t: 0.3, bx: -8, tor: -12, shF: 160, elF: 40, shN: 30, elN: 80, aim: 40 },
  { t: 0.5, e: 'in', bx: 8, tor: 20, shF: 80, elF: 0, face: 'shout' },
  { t: 0.7, tor: 10, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.5);
// Feinte : petit saut en arrière, garde haute.
const FEINT = anim([
  { t: 0 },
  { t: 0.3, tor: -10, head: -6, fNy: -18, fFy: -24, shN: 60, elN: 70, aim: 10, face: 'fierce' },
  { t: 0.7, tor: 6, fNy: 0, fFy: 0 },
  { t: 1, ...GUARD },
], 0.35);
// Relique : il court, se baisse à mi-chemin, la lève.
const PICKUP = anim([
  { t: 0 },
  { t: 0.4, by: 30, tor: 40, head: 20, shF: 70, elF: 10, face: 'fierce' },
  { t: 0.55, by: 26, tor: 30, shF: 160, elF: 10, face: 'victory' },
  { t: 0.75, by: 6, tor: -4, shF: 170, elF: 6 },
  { t: 1, ...GUARD },
], 0.48);
// Victoire : l'arme levée haut.
export const VICTORY: RigPose = { ...GUARD, bx: 0, by: 2, tor: -8, head: -12, shN: 170, elN: 8, aim: -6, shF: 120, elF: 40, sF: -10, face: 'victory' };
// À terre : membres relâchés.
export const KO: RigPose = { ...GUARD, by: 0, tor: -14, head: -28, shN: -30, elN: 20, aim: -100, shF: 130, elF: 30, sF: -40, fNx: -20, fFx: 46, fFy: -16, face: 'ko' };
// Réactions
const HIT = anim([
  { t: 0, bx: -6, by: 11, tor: -16, head: -16, shN: 0, elN: 82, aim: 0, shF: 40, elF: 30, sF: -12, face: 'hurt' },
  { t: 0.3, e: 'out', bx: -10, tor: -22, head: -20, shN: -25, elN: 70, aim: -10, by: 6 },
  { t: 0.6, bx: -4, tor: -4, head: -6, shN: 5, elN: 90, aim: 20, by: 10 },
  { t: 0.75, face: 'calm' },
  { t: 1, ...GUARD },
], 0);
const BLOCK = anim([
  { t: 0, bx: -4, by: 12, tor: -8, head: -8, shN: 70, elN: 60, aim: 6, shF: 76, elF: 14, sF: 22, face: 'fierce' },
  { t: 0.4, e: 'out', bx: -6, tor: -10 },
  { t: 1, ...GUARD },
], 0);
const DODGE = anim([
  { t: 0, bx: -8, by: 6, tor: -24, head: -14, shN: 40, elN: 90, aim: 0, shF: 60, elF: 60, fNx: -24, fNy: -26, fFx: 20, fFy: -34, face: 'dodge' },
  { t: 0.5, e: 'out', tor: -16 },
  { t: 1, ...GUARD },
], 0);
export const REACT = { hit: HIT, block: BLOCK, dodge: DODGE };
/** Durée des réactions (secondes). */
export const REACT_DUR = { hit: 0.5, block: 0.36, dodge: 0.5 };

export type GripFamily = 'blade' | 'heavy' | 'pole' | 'twin' | 'fist' | 'bow' | 'staff' | 'book' | 'throw' | 'whip' | 'gun' | 'shieldw';

/**
 * Animation d'un événement de combat selon la famille de l'arme et la classe,
 * avec l'instant réel de l'impact dans la chorégraphie du combat (progression 0..1).
 */
export function animFor(act: string, fam: GripFamily, classId?: string, variant = 0): { A: Anim; at: number } | null {
  const melee = (at: number) => {
    if (fam === 'pole') return { A: THRUST, at };
    if (fam === 'twin') return { A: TWIN, at };
    if (fam === 'fist') return { A: PUNCH, at };
    if (fam === 'heavy' || fam === 'staff') return { A: SMASH, at };
    return { A: SLASH, at };
  };
  switch (act) {
    case 'attack':
      // à partir du 2e coup d'un enchaînement : coup bas, coup de pied, revers, puis on recommence
      if (variant >= 2 && fam !== 'bow' && fam !== 'gun') return { A: COMBO_VARIANTS[(variant - 2) % 3], at: 0.425 };
      return melee(0.425);
    case 'furie':
      return melee(0.425);
    case 'heavy_attack':
    case 'execution':
      return fam === 'pole' || fam === 'twin' || fam === 'fist' ? melee(0.425) : { A: SMASH, at: 0.425 };
    case 'shadow_step':
      return melee(0.44);
    case 'arrow':
      return fam === 'bow' ? { A: BOW, at: 0.36 } : { A: THROW, at: 0.36 };
    case 'arrow_volley':
      return fam === 'bow' ? { A: BOW, at: 0.12 } : { A: THROW, at: 0.12 };
    case 'throw':
      return { A: THROW, at: 0.36 };
    case 'fireball':
      return { A: CAST, at: 0.36 };
    case 'lightning':
      return { A: SKY, at: 0.36 };
    case 'blade_rain':
      return { A: SKY, at: 0.24 };
    case 'arcane_meteor':
      return { A: SKY, at: 0.16 };
    case 'frost_nova':
      return { A: GROUND_CAST, at: 0.34 };
    case 'mana_barrier':
      return { A: WARD, at: 0.36 };
    case 'guard':
    case 'aegis':
      return { A: WARD, at: 0.35 };
    case 'quake':
      return { A: QUAKE, at: 0.5 };
    case 'shield_charge':
      return { A: CHARGE, at: 0.42 };
    case 'blood_whirl':
      return { A: WHIRL, at: 0.36 };
    case 'roar':
      return { A: ROAR, at: 0.4 };
    case 'potion':
      return { A: DRINK, at: 0.5 };
    case 'use_item':
      return { A: DRINK, at: 0.36 };
    case 'draw_weapon':
      return { A: DRAW, at: 0.45 };
    case 'net':
      return { A: NET, at: 0.5 };
    case 'feint':
      return { A: FEINT, at: 0.35 };
    case 'relic_pickup':
      return { A: PICKUP, at: 0.48 };
    case 'class_special':
      if (classId === 'arcaniste') return { A: SKY, at: 0.16 };
      if (classId === 'archer') return fam === 'bow' ? { A: BOW, at: 0.2 } : { A: THROW, at: 0.2 };
      if (classId === 'gladiateur') return { A: CHARGE, at: 0.38 };
      if (classId === 'berserker') return { A: QUAKE, at: 0.38 };
      return fam === 'twin' ? { A: TWIN, at: 0.38 } : { A: SLASH, at: 0.38 };
    default:
      return null;
  }
}
