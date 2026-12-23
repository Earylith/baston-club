// Squelette du combattant : bras en cinématique directe, jambes en cinématique inverse.
// Repère local : origine au sol sous le combattant, +x vers l'adversaire, y vers le bas.
// Angles « vers l'avant positifs » : 0 = pendant vers le bas, 90 = vers l'avant, 180 = vers le haut.
// Chaque classe a sa garde, chaque famille d'armes ses gestes ; les animations se raccordent toujours à la garde.
import type { BuildClassId } from '../types';
import { add, clamp, dirv, E, Ease, lerp, rad, rotv, V2 } from './core';
import type { HitKind } from './impact';

export const LEN = { thigh: 52, shin: 50, ankle: 12, upper: 40, fore: 35 };
/** Buste agrandi, tête ramenée à des proportions de combattant. */
export const TORSO_K = 1.1;
export const HEAD_K = 0.82;
/** Hauteur du bassin au repos. */
const HIP = 108;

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
  rx: 0, ry: 0, sx: 1, sy: 1, bx: 0, by: 8, pel: 0, tor: 6, head: -4,
  shN: 6, elN: 96, aim: 28, shF: 26, elF: 78, sF: 4, aimF: 40,
  fNx: -38, fNy: 0, fNa: 0, fFx: 36, fFy: 0, fFa: 0, spin: 0, draw: 0,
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
 * à `grip2` unités sous la main proche (le long du manche ; négatif : au-dessus, vers la pointe).
 */
export function solve(p: RigPose, twoHand = 0, grip2 = 18): Rig {
  const pel = rad(p.pel);
  const tor = rad(p.tor);
  const K = TORSO_K;
  const P = { x: p.bx, y: -HIP + p.by };
  const T = add(P, rotv({ x: 0, y: -4 }, pel));
  const neck = add(T, rotv({ x: 8 * K, y: -64 * K }, tor));
  const shN = add(T, rotv({ x: -12 * K, y: -54 * K }, tor));
  const shF = add(T, rotv({ x: 24 * K, y: -52 * K }, tor));
  const AuN = rad(p.shN) - tor;
  const AfN = AuN + rad(p.elN);
  const elbN = add(shN, dirv(AuN, LEN.upper));
  const wrN = add(elbN, dirv(AfN, LEN.fore));
  const gripN = add(wrN, rotv({ x: 0.5, y: 9 }, -AfN));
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
  const gripF = add(wrF, rotv({ x: 0.5, y: 9 }, -AfF));
  const hipN = add(P, rotv({ x: -10, y: 6 }, pel));
  const hipF = add(P, rotv({ x: 12, y: 4 }, pel));
  const lN = legIk(hipN, { x: p.fNx, y: p.fNy - LEN.ankle }, LEN.thigh, LEN.shin);
  const lF = legIk(hipF, { x: p.fFx, y: p.fFy - LEN.ankle }, LEN.thigh, LEN.shin);
  return {
    P, pelR: pel, T, torR: tor, neck, headR: tor + rad(p.head), shN, shF,
    elbN, wrN, upN: -AuN, foN: -AfN, gripN, swR,
    elbF, wrF, upF: -AuF, foF: -AfF, gripF, shieldPos: add(gripF, { x: 6, y: 0 }),
    hipN, hipF, thN: lN.th, knN: lN.K, snN: lN.sh, ankN: lN.A, thF: lF.th, knF: lF.K, snF: lF.sh, ankF: lF.A,
  };
}

/* ================= Gardes ================= */
export type GripFamily = 'blade' | 'heavy' | 'pole' | 'twin' | 'fist' | 'bow' | 'staff' | 'book' | 'throw' | 'whip' | 'gun' | 'shieldw';

/** Appuis et buste : la silhouette de chaque classe se reconnaît sans son équipement. */
const STANCE: Record<BuildClassId, Partial<RigPose>> = {
  // ancré, buste droit, prêt à parer
  gladiateur: { bx: 0, by: 9, tor: 7, head: -5, fNx: -42, fFx: 38 },
  // ramassé, tête rentrée dans les épaules, appuis très larges
  berserker: { bx: 5, by: 17, pel: 5, tor: 24, head: -20, fNx: -50, fFx: 44, fNa: -10, fNy: -4 },
  // droit et léger, de trois quarts, pieds rapprochés
  archer: { bx: -3, by: 4, tor: -4, head: 3, fNx: -30, fFx: 26 },
  // en lévitation, pieds pointés vers le sol
  arcaniste: { bx: 0, by: 1, tor: -5, head: 1, fNx: -17, fNy: -3, fNa: -34, fFx: 13, fFy: -13, fFa: -40 },
  // très bas, talon arrière levé, prêt à bondir
  assassin: { bx: 4, by: 26, pel: 6, tor: 30, head: -26, fNx: -58, fNy: -8, fNa: -20, fFx: 38 },
};
/** Position des bras selon l'arme. */
const ARMS: Record<GripFamily, Partial<RigPose>> = {
  blade: { shN: -10, elN: 104, aim: 22, shF: 30, elF: 82, sF: 2 },
  heavy: { shN: 26, elN: 84, aim: 34, shF: 40, elF: 60 },
  pole: { shN: -14, elN: 78, aim: 74, shF: 60, elF: 30 },
  twin: { shN: 2, elN: 92, aim: 52, shF: 48, elF: 56, aimF: 36 },
  fist: { shN: 24, elN: 122, aim: 40, shF: 52, elF: 92 },
  bow: { shN: 16, elN: 72, aim: 90, shF: 50, elF: 30, sF: 12 },
  staff: { shN: 34, elN: 74, aim: 7, shF: 48, elF: 72, sF: -4 },
  book: { shN: 40, elN: 66, aim: 14, shF: 54, elF: 60 },
  throw: { shN: 4, elN: 126, aim: -34, shF: 58, elF: 40 },
  whip: { shN: -6, elN: 78, aim: 58, shF: 46, elF: 66 },
  gun: { shN: 2, elN: 84, aim: 82, shF: 54, elF: 30 },
  shieldw: { shN: 40, elN: 62, aim: 40, shF: 36, elF: 80 },
};
/** Ce que la classe change à la tenue de son arme. */
const CLASS_ARMS: Partial<Record<BuildClassId, Partial<Record<GripFamily, Partial<RigPose>>>>> = {
  gladiateur: {
    // lance courte à une main, prête à piquer au-dessus du bouclier
    pole: { shN: 6, elN: 92, aim: 70 },
  },
  berserker: {
    // l'arme lourde posée sur l'épaule
    heavy: { shN: 42, elN: 116, aim: -58, shF: 46, elF: 80 },
    blade: { shN: -30, elN: 74, aim: 96, shF: 34, elF: 96 },
    fist: { shN: 6, elN: 106, shF: 40, elF: 84 },
  },
  assassin: {
    // lame proche tenue à l'envers, lame éloignée pointée vers la gorge
    twin: { shN: -34, elN: 88, aim: -142, shF: 78, elF: 34, aimF: 58 },
    blade: { shN: -30, elN: 96, aim: 104, shF: 70, elF: 44 },
    throw: { shN: -10, elN: 128, aim: -40, shF: 78, elF: 30 },
    fist: { shN: -8, elN: 118, shF: 70, elF: 66 },
  },
  arcaniste: {
    staff: { shN: 44, elN: 58, aim: 5, shF: 62, elF: 70, sF: -6 },
    blade: { shN: 10, elN: 84, aim: 12, shF: 60, elF: 74 },
  },
};
/** Bouclier en main : le bras éloigné le porte devant le corps. */
const WITH_SHIELD: Partial<RigPose> = { shF: 46, elF: 62, sF: 3 };

const GUARDS = new Map<string, RigPose>();
/** Garde d'une classe avec son arme. */
export function guardFor(classId: BuildClassId | undefined, fam: GripFamily, shield: boolean): RigPose {
  const key = `${classId ?? ''}|${fam}|${shield ? 1 : 0}`;
  let g = GUARDS.get(key);
  if (!g) {
    g = {
      ...GUARD,
      ...(classId ? STANCE[classId] : {}),
      ...ARMS[fam],
      ...(classId ? CLASS_ARMS[classId]?.[fam] ?? {} : {}),
      ...(shield ? WITH_SHIELD : {}),
    };
    if (shield && classId === 'assassin') g.shF = 66;
    if (shield && classId === 'berserker') g.shF = 58;
    GUARDS.set(key, g);
  }
  return g;
}

/* ================= Images clés ================= */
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
const BODY: (keyof RigPose)[] = ['bx', 'by', 'pel', 'tor', 'head', 'fNx', 'fNy', 'fNa', 'fFx', 'fFy', 'fFa'];
const LIMBS: (keyof RigPose)[] = ['shN', 'elN', 'aim', 'shF', 'elF', 'sF', 'aimF'];
/**
 * Animation raccordée à une garde : elle part de la garde de la classe et y revient,
 * et le corps garde un peu de l'allure de la classe pendant le geste.
 */
export function sampleFrom(A: Anim, t: number, guard: RigPose, keep = 0.35): RigPose {
  const p = sample(A, t);
  const a = clamp(t / 0.17, 0, 1);
  const b = clamp((t - 0.7) / 0.3, 0, 1);
  const edge = Math.max(1 - a * a * (3 - 2 * a), b * b * (3 - 2 * b));
  const wb = lerp(keep, 1, edge);
  for (const k of BODY) (p[k] as number) += ((guard[k] as number) - (GUARD[k] as number)) * wb;
  if (edge > 0) for (const k of LIMBS) (p[k] as number) += ((guard[k] as number) - (GUARD[k] as number)) * edge;
  return p;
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

/* ================= Vie au repos ================= */
/** Souffle et petits gestes propres à la classe. T en millisecondes. */
export function idleOverlay(p: RigPose, T: number, w: number, classId?: BuildClassId, fam: GripFamily = 'blade') {
  if (w <= 0) return;
  const per = classId === 'berserker' ? 1150 : classId === 'archer' ? 1700 : classId === 'arcaniste' ? 2600 : classId === 'assassin' ? 1250 : 1500;
  const s = Math.sin((T * Math.PI * 2) / per);
  const c = Math.sin((T * Math.PI * 2) / per + 1.1);
  const amp = classId === 'berserker' ? 1.7 : classId === 'archer' ? 0.8 : 1;
  p.by += s * 2.4 * amp * w;
  p.tor += c * 1.5 * amp * w;
  p.head -= s * 1.6 * amp * w;
  p.shN += c * 3 * amp * w;
  p.elN -= s * 3.4 * amp * w;
  p.aim -= s * 2.6 * w;
  p.shF += c * 2.4 * amp * w;
  p.sF += s * 1.6 * w;
  p.aimF += c * 4 * w;
  if (classId === 'assassin') {
    // il se balance d'un appui sur l'autre
    const b = Math.sin((T * Math.PI * 2) / 2300);
    p.bx += b * 5 * w;
    p.tor += b * 2.4 * w;
  }
  // de temps en temps, un geste : il fait jouer son arme
  const cyc = (T % 5200) / 5200;
  const g = cyc > 0.78 ? Math.sin(((cyc - 0.78) / 0.22) * Math.PI) : 0;
  if (g > 0.001) {
    const k = g * w;
    switch (classId) {
      case 'gladiateur':
        p.shN += 20 * k;
        p.aim -= 34 * k;
        p.sF -= 8 * k;
        p.tor -= 3 * k;
        break;
      case 'berserker':
        p.head -= 8 * k;
        p.tor -= 7 * k;
        p.shN += (fam === 'heavy' ? 8 : 22) * k;
        p.aim -= 10 * k;
        break;
      case 'archer':
        p.head += 5 * k;
        p.shN -= 16 * k;
        p.elN += 34 * k;
        break;
      case 'arcaniste':
        p.shF += 26 * k;
        p.elF -= 22 * k;
        p.aim -= 9 * k;
        p.head -= 5 * k;
        break;
      case 'assassin':
        p.aimF += 360 * E.io(clamp((cyc - 0.8) / 0.16, 0, 1)) * (w > 0.99 ? 1 : 0);
        p.shF += 8 * k;
        break;
      default:
        break;
    }
  }
}
/** Course : les jambes alternent, le buste se penche. phase en radians, w de 0 à 1. */
export function runOverlay(p: RigPose, phase: number, w: number, classId?: BuildClassId) {
  if (w <= 0.01) return;
  if (classId === 'arcaniste') {
    // il glisse au-dessus du sol, corps couché dans l'élan
    p.tor += 20 * w;
    p.head -= 14 * w;
    p.fNx = lerp(p.fNx, -40, w);
    p.fFx = lerp(p.fFx, -18, w);
    p.fNy -= 12 * w;
    p.fFy -= 10 * w;
    p.fNa = lerp(p.fNa, -58, w);
    p.fFa = lerp(p.fFa, -52, w);
    return;
  }
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  p.fNx = lerp(p.fNx, -6 + s * 44, w);
  p.fFx = lerp(p.fFx, 6 - s * 44, w);
  p.fNy += -Math.max(0, c) * 30 * w;
  p.fFy += -Math.max(0, -c) * 30 * w;
  p.fNa = lerp(p.fNa, s > 0 ? 16 : -34, w * 0.9);
  p.fFa = lerp(p.fFa, s > 0 ? -34 : 16, w * 0.9);
  p.by += ((1 - Math.abs(c)) * 7 - 3) * w;
  p.tor += (classId === 'assassin' ? 14 : 11) * w;
  p.head -= 8 * w;
  p.shF += -s * 20 * w;
}

/* ================= Coups ================= */
// Coup d'épée : l'arme monte pendant la course, s'abat à 0,425 (instant de l'impact), suit, revient.
const SLASH = anim([
  { t: 0 },
  { t: 0.09, by: 18, tor: 15, head: -9, shN: 34, elN: 92, aim: 8 },
  { t: 0.22, by: 10, tor: 16, head: -10, shN: 104, elN: 62, aim: -24 },
  { t: 0.33, bx: -12, by: 8, tor: -19, head: 13, shN: 170, elN: 42, aim: -80, shF: 78, elF: 20, sF: -6, fNx: -46, fFx: 36, fFy: -12, fFa: 16 },
  { t: 0.388, e: 'out', bx: -15, tor: -23, shN: 178, aim: -96, by: 6, sx: 0.98, sy: 1.03, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 16, by: 17, tor: 31, head: -15, shN: 92, elN: 6, aim: 100, shF: -14, elF: 56, sF: 14, fFx: 80, fFy: 0, fFa: 0, fNx: -62, fNy: -7, fNa: -18, sx: 1.07, sy: 0.95 },
  { t: 0.485, e: 'out', tor: 38, shN: 60, elN: 3, aim: 154, by: 21 },
  { t: 0.6, tor: 33, aim: 148, by: 19, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.78, bx: 4, by: 10, tor: 12, head: -7, shN: 24, elN: 78, aim: 58, shF: 20, elF: 74, sF: 6, fFx: 46, fFy: -6, fFa: 6, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Entaille montante : il plonge, la lame passe derrière lui puis remonte en balayant.
const RISING = anim([
  { t: 0 },
  { t: 0.1, by: 20, tor: 20, head: -12, shN: 4, elN: 60, aim: 110 },
  { t: 0.33, bx: -8, by: 26, tor: 27, head: -18, shN: -40, elN: 24, aim: 206, shF: 60, elF: 40, sF: 8, fNx: -52, fFx: 42 },
  { t: 0.388, e: 'out', shN: -50, aim: 218, by: 29, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 14, by: 3, tor: -7, head: 4, shN: 124, elN: 8, aim: 46, shF: 0, elF: 50, sF: 0, fFx: 70, fNx: -58, fNy: -9, fNa: -24, sx: 0.97, sy: 1.05 },
  { t: 0.485, e: 'out', shN: 162, elN: 16, aim: -16, tor: -17, head: 10, by: 0 },
  { t: 0.6, shN: 158, aim: -12, by: 3, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.78, bx: 2, by: 10, tor: 4, head: -3, shN: 56, elN: 74, aim: 16, shF: 24, elF: 76, sF: 4, fFx: 44, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Fente : tout le corps se jette derrière la pointe.
const LUNGE = anim([
  { t: 0 },
  { t: 0.1, by: 17, tor: 10, head: -6, shN: -12, elN: 112, aim: 80 },
  { t: 0.33, bx: -15, by: 16, tor: -8, head: 6, shN: -36, elN: 118, aim: 87, shF: 82, elF: 10, sF: -4, fNx: -46, fFx: 30 },
  { t: 0.388, e: 'out', bx: -20, shN: -44, sx: 0.96, sy: 1.02, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 28, by: 26, tor: 35, head: -22, shN: 121, elN: 2, aim: 92, shF: -44, elF: 26, sF: 20, fFx: 94, fNx: -66, fNy: -10, fNa: -26, sx: 1.1, sy: 0.93 },
  { t: 0.5, e: 'out', bx: 30, sx: 1.04, sy: 0.97 },
  { t: 0.62, bx: 22, shN: 108, elN: 12, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.8, bx: 4, by: 11, tor: 10, head: -6, shN: 14, elN: 92, aim: 66, shF: 20, elF: 78, sF: 4, fFx: 46, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Coup sauté : il décolle, se plie en arrière, retombe de tout son poids.
const LEAP = anim([
  { t: 0 },
  { t: 0.1, by: 30, tor: 24, head: -16, shN: 50, elN: 80, aim: 4 },
  { t: 0.21, e: 'out', ry: -46, by: 2, tor: -4, head: 2, shN: 150, elN: 40, aim: -46, fNx: -42, fNy: 6, fNa: -40, fFx: 24, fFy: -18 },
  { t: 0.33, e: 'out', ry: -86, by: 4, tor: -25, head: 15, shN: 184, elN: 46, aim: -108, shF: 96, elF: 24, sF: -10, fNx: -40, fNy: -30, fNa: -44, fFx: 26, fFy: -40, fFa: 8 },
  { t: 0.385, ry: -82, shN: 188, aim: -118, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', ry: 0, bx: 16, by: 34, tor: 42, head: -22, shN: 84, elN: 3, aim: 116, shF: -10, elF: 50, sF: 14, fFx: 82, fFy: 0, fFa: 0, fNx: -64, fNy: -8, fNa: -20, sx: 1.13, sy: 0.89 },
  { t: 0.5, e: 'out', tor: 45, aim: 150, by: 36 },
  { t: 0.63, by: 32, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.82, bx: 4, by: 13, tor: 14, head: -8, shN: 24, elN: 76, aim: 58, shF: 20, elF: 76, sF: 6, fFx: 46, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Volte : un tour complet, la lame à l'horizontale.
const TURN = anim([
  { t: 0 },
  { t: 0.12, by: 20, tor: 16, head: -10, shN: 40, elN: 60, aim: 60 },
  { t: 0.33, by: 16, bx: -4, tor: 6, head: -2, shN: 86, elN: 10, aim: 84, shF: 80, elF: 14, spin: 0, face: 'shout', smear: 1 },
  { t: 0.425, e: 'lin', spin: 1, bx: 12, by: 16, tor: 18, head: -10, shN: 98, elN: 4, aim: 96, fFx: 70, fNx: -56, fNy: -7, fNa: -18 },
  { t: 0.5, e: 'out', shN: 70, aim: 138, tor: 26, by: 20 },
  { t: 0.62, face: 'fierce', smear: 0 },
  { t: 0.8, by: 11, tor: 12, head: -7, shN: 22, elN: 78, aim: 56, shF: 24, elF: 78, fFx: 44, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD, spin: 1 },
]);

// Coup lourd à deux mains : grand armé au-dessus de la tête, frappe vers le sol.
const SMASH = anim([
  { t: 0 },
  { t: 0.1, by: 20, tor: 18, head: -10, shN: 52, elN: 92, aim: -44, shF: 60, elF: 60 },
  { t: 0.33, bx: -15, by: 5, tor: -25, head: 16, shN: 176, elN: 30, aim: -84, shF: 140, elF: 30, fNx: -48, fFx: 32, fFy: -20, fFa: 20 },
  { t: 0.388, e: 'out', bx: -18, tor: -29, aim: -100, shN: 183, by: 3, sx: 0.97, sy: 1.05, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 18, by: 30, tor: 42, head: -20, shN: 80, elN: 6, aim: 116, fFx: 84, fFy: 0, fFa: 0, fNx: -62, fNy: -8, fNa: -20, sx: 1.13, sy: 0.89 },
  { t: 0.5, e: 'out', tor: 46, shN: 62, aim: 140, by: 34 },
  { t: 0.64, tor: 43, aim: 137, by: 32, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.82, bx: 4, by: 14, tor: 16, head: -9, shN: 42, elN: 66, aim: 48, fFx: 48, fNx: -44, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Fauchage : l'arme lourde part d'en bas derrière lui et balaie jusqu'au ciel.
const HEAVE = anim([
  { t: 0 },
  { t: 0.1, by: 24, tor: 24, head: -14, shN: 20, elN: 50, aim: 120, shF: 40, elF: 40 },
  { t: 0.33, bx: -12, by: 32, tor: 36, head: -26, shN: -24, elN: 16, aim: 214, shF: -10, elF: 10, fNx: -56, fFx: 44 },
  { t: 0.388, e: 'out', bx: -16, shN: -32, aim: 226, by: 35, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 14, by: 4, tor: -4, head: 2, shN: 112, elN: 6, aim: 60, fFx: 74, fNx: -60, fNy: -9, fNa: -24, sx: 0.96, sy: 1.06 },
  { t: 0.5, e: 'out', shN: 168, elN: 10, aim: -30, tor: -22, head: 14, by: -2 },
  { t: 0.63, aim: -36, by: 2, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.82, bx: 2, by: 13, tor: 10, head: -6, shN: 70, elN: 70, aim: 10, fFx: 46, fNx: -44, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Coup de pied : buste en arrière, jambe avant détendue vers l'adversaire.
const KICK = anim([
  { t: 0 },
  { t: 0.12, by: 18, tor: 12, head: -6 },
  { t: 0.33, bx: -10, by: 5, tor: -14, head: 8, shN: 16, elN: 104, aim: 10, shF: 52, elF: 76, fFx: 22, fFy: -78, fFa: 30, fNx: -26 },
  { t: 0.388, e: 'out', bx: -13, fFx: 14, fFy: -84, face: 'shout' },
  { t: 0.425, e: 'in', bx: -14, by: 0, tor: -34, head: 20, shN: -14, elN: 96, aim: 4, shF: 70, elF: 60, fFx: 98, fFy: -92, fFa: 62, fNx: -22, fNy: -6, fNa: -16, sx: 1.05, sy: 0.98 },
  { t: 0.52, e: 'out', fFx: 94, fFy: -84, tor: -32 },
  { t: 0.7, fFx: 44, fFy: -10, fFa: 0, tor: 2, head: -2, fNx: -34, fNy: 0, fNa: 0, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
]);

// Estoc (lance, trident, hallebarde) : recul de l'arme puis poussée droite devant.
const THRUST = anim([
  { t: 0 },
  { t: 0.1, by: 16, tor: 6, head: -4, shN: -22, elN: 86, aim: 82, shF: 50, elF: 40 },
  { t: 0.33, bx: -17, by: 15, tor: -11, head: 8, shN: -50, elN: 92, aim: 88, fNx: -48, fFx: 34 },
  { t: 0.388, e: 'out', bx: -22, shN: -60, sx: 0.96, sy: 1.02, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 26, by: 20, tor: 31, head: -18, shN: 114, elN: 4, aim: 92, fFx: 90, fNx: -66, fNy: -9, fNa: -24, sx: 1.1, sy: 0.93 },
  { t: 0.5, e: 'out', bx: 28, sx: 1.04, sy: 0.97 },
  { t: 0.62, bx: 20, shN: 96, elN: 22, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.8, bx: 3, by: 11, tor: 10, head: -6, shN: -4, elN: 84, aim: 78, fFx: 46, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Lames jumelles : deux entailles croisées, la main éloignée frappe juste après.
const TWIN = anim([
  { t: 0 },
  { t: 0.12, by: 26, tor: 24, head: -18, shN: 60, elN: 70, aim: -40, shF: 40, elF: 70, aimF: 80 },
  { t: 0.33, bx: -8, by: 18, tor: -4, head: 2, shN: 158, elN: 42, aim: -84, shF: 20, elF: 96, aimF: 160, fNx: -48, fFx: 38, fFy: -8 },
  { t: 0.388, e: 'out', shN: 166, aim: -98, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 16, by: 20, tor: 32, head: -18, shN: 92, elN: 6, aim: 104, shF: 148, elF: 34, aimF: -58, fFx: 78, fFy: 0, fNx: -62, fNy: -8, fNa: -20, sx: 1.05, sy: 0.96 },
  { t: 0.475, e: 'in', shN: 46, elN: 10, aim: 168, shF: 92, elF: 6, aimF: 104, tor: 38, by: 24 },
  { t: 0.54, e: 'out', shF: 58, elF: 6, aimF: 160 },
  { t: 0.64, tor: 34, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.82, bx: 4, by: 16, tor: 18, head: -12, shN: 20, elN: 70, aim: 80, shF: 40, elF: 62, aimF: 56, fFx: 44, fNx: -44, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Ciseaux : les deux lames s'ouvrent puis se referment sur l'adversaire.
const SCISSOR = anim([
  { t: 0 },
  { t: 0.12, by: 26, tor: 26, head: -18, shN: 10, elN: 60, aim: 120, shF: 60, elF: 60, aimF: 20 },
  { t: 0.33, bx: -8, by: 24, tor: 16, head: -10, shN: -54, elN: 30, aim: 214, shF: 158, elF: 34, aimF: -78, fNx: -50, fFx: 40 },
  { t: 0.388, e: 'out', shN: -62, aim: 224, shF: 166, aimF: -90, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 18, by: 14, tor: 20, head: -12, shN: 104, elN: 6, aim: 52, shF: 84, elF: 8, aimF: 116, fFx: 80, fNx: -62, fNy: -9, fNa: -22, sx: 1.06, sy: 0.96 },
  { t: 0.5, e: 'out', shN: 146, aim: 0, shF: 50, aimF: 150, tor: 14 },
  { t: 0.63, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.82, bx: 4, by: 14, tor: 14, head: -9, shN: 40, elN: 76, aim: 30, shF: 40, elF: 62, aimF: 60, fFx: 44, fNx: -44, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Poings : direct du bras proche, épaule engagée.
const PUNCH = anim([
  { t: 0 },
  { t: 0.12, by: 18, tor: 14, head: -8, shN: 20, elN: 124, shF: 60, elF: 90 },
  { t: 0.33, bx: -12, by: 13, tor: -12, head: 8, shN: -48, elN: 132, aim: 60, shF: 74, elF: 62, fNx: -46, fFx: 34 },
  { t: 0.388, e: 'out', bx: -15, shN: -56, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', bx: 20, by: 15, tor: 34, head: -20, shN: 122, elN: 2, aim: 90, shF: 10, elF: 124, fFx: 78, fNx: -60, fNy: -9, fNa: -24, sx: 1.09, sy: 0.94 },
  { t: 0.5, e: 'out', tor: 37 },
  { t: 0.62, shN: 106, elN: 22, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.8, bx: 3, by: 10, tor: 12, head: -7, shN: 24, elN: 110, shF: 46, elF: 92, fFx: 44, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Uppercut : il plonge sous la garde et remonte du poing.
const UPPERCUT = anim([
  { t: 0 },
  { t: 0.12, by: 26, tor: 24, head: -14 },
  { t: 0.33, bx: 2, by: 38, tor: 34, head: -22, shN: -30, elN: 70, aim: 120, shF: 56, elF: 100, fNx: -50, fFx: 44 },
  { t: 0.388, e: 'out', by: 42, shN: -40, face: 'shout', smear: 1 },
  { t: 0.425, e: 'in', ry: -14, bx: 18, by: -2, tor: -10, head: 10, shN: 146, elN: 40, aim: 10, shF: 6, elF: 110, fFx: 52, fNx: -40, fNy: -8, fNa: -34, sx: 0.95, sy: 1.08 },
  { t: 0.5, e: 'out', ry: -22, shN: 168, elN: 30, tor: -16 },
  { t: 0.62, ry: 0, by: 8, sx: 1, sy: 1, face: 'fierce', smear: 0 },
  { t: 0.8, bx: 3, by: 10, tor: 8, head: -5, shN: 30, elN: 110, shF: 48, elF: 92, fFx: 42, fNx: -42, fNy: 0, fNa: 0 },
  { t: 1, ...GUARD },
]);
// Tir à l'arc : la main éloignée tend l'arc, la main proche tire la corde coude en arrière, lâche à 0,36.
const BOW = anim([
  { t: 0 },
  { t: 0.11, tor: 0, head: 0, shF: 86, elF: 6, sF: 0, shN: 78, elN: 20, aim: 90, draw: 0.1, fNx: -38, fFx: 32 },
  { t: 0.27, e: 'io', bx: -6, tor: -7, head: 6, shF: 90, elF: 2, shN: -88, elN: 166, draw: 1, face: 'fierce', fNx: -46, fFx: 38 },
  { t: 0.35, e: 'lin', bx: -8, tor: -9, head: 8, shN: -93, elN: 170 },
  { t: 0.372, e: 'in', shN: -108, elN: 96, draw: 0, bx: -3, tor: -3, sF: -8, face: 'shout' },
  { t: 0.5, e: 'out', shN: -84, elN: 60, tor: 0, sF: 10 },
  { t: 0.74, bx: 0, shF: 64, elF: 22, shN: -10, elN: 66, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.36);
// Arbalète, canon : il épaule, vise, et le recul le repousse à 0,36.
const SHOOT = anim([
  { t: 0 },
  { t: 0.1, by: 8, tor: 3, shN: 28, elN: 84, aim: 86, shF: 66, elF: 24 },
  { t: 0.24, e: 'io', bx: 2, by: 10, tor: 8, head: -6, shN: 56, elN: 56, aim: 90, shF: 86, elF: 8, fNx: -44, fFx: 42, face: 'fierce' },
  { t: 0.35, e: 'lin', bx: 4, tor: 9, head: -7 },
  { t: 0.376, e: 'in', bx: -14, by: 8, tor: -11, head: 7, shN: 68, elN: 80, aim: 64, sx: 0.98, sy: 1.02, face: 'shout' },
  { t: 0.5, e: 'out', bx: -9, tor: -3, head: 2, shN: 54, elN: 64, aim: 84, sx: 1, sy: 1 },
  { t: 0.74, bx: 0, by: 4, tor: 2, head: 0, shN: 20, elN: 80, aim: 84, shF: 60, elF: 26, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.36);
// Lancer : bras tiré en arrière, lancer à 0,36.
const THROW = anim([
  { t: 0 },
  { t: 0.1, by: 16, tor: 10, head: -6 },
  { t: 0.27, e: 'out', bx: -14, by: 12, tor: -24, head: 16, shN: 176, elN: 66, aim: -88, shF: 88, elF: 10, fFx: 46, fFy: -16, fFa: 14, fNx: -46 },
  { t: 0.315, bx: -17, tor: -27, face: 'shout', smear: 1 },
  { t: 0.36, e: 'in', bx: 16, by: 14, tor: 30, head: -14, shN: 116, elN: 4, aim: 90, shF: -20, elF: 50, fFx: 76, fFy: 0, fFa: 0, fNx: -58, fNy: -8, fNa: -22, sx: 1.05, sy: 0.96 },
  { t: 0.44, e: 'out', tor: 36, shN: 66, elN: 4, aim: 140, smear: 0 },
  { t: 0.6, sx: 1, sy: 1 },
  { t: 0.78, bx: 3, by: 10, tor: 12, head: -7, shN: 30, elN: 74, aim: 60, shF: 30, elF: 74, fFx: 44, fNx: -42, fNy: 0, fNa: 0, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.36);

/* ================= Sorts et techniques ================= */
// Sort lancé : l'arme monte, la boule naît à la pointe, l'arme pousse vers l'adversaire à 0,36.
const CAST = anim([
  { t: 0 },
  { t: 0.2, bx: -8, by: 6, tor: -14, head: 6, shN: 158, elN: 20, aim: -22, shF: 70, elF: 40, sF: -8, fNx: -36, fFx: 34, sx: 0.98, sy: 1.03 },
  { t: 0.315, e: 'lin', tor: -18, head: 9, shN: 166, elN: 24, aim: -34, by: 5, face: 'shout' },
  { t: 0.365, e: 'in', bx: 12, by: 12, tor: 24, head: -13, shN: 112, elN: 4, aim: 88, shF: -24, elF: 60, sF: 10, fFx: 58, fNx: -52, fNy: -7, fNa: -18, sx: 1.07, sy: 0.95 },
  { t: 0.54, e: 'out', tor: 26, shN: 106, elN: 8, aim: 92, by: 12, sx: 1, sy: 1 },
  { t: 0.74, bx: 3, by: 10, tor: 10, head: -6, shN: 50, elN: 60, aim: 40, shF: 30, elF: 76, fFx: 42, fNx: -40, fNy: 0, fNa: 0, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.365);
// Appel du ciel (foudre, pluie de lames, météore) : le corps se soulève, l'arme pointée vers le ciel, puis s'abat.
const SKY = anim([
  { t: 0 },
  { t: 0.08, by: 18, tor: 14, head: -8 },
  { t: 0.2, ry: -8, bx: -4, by: 2, tor: -14, head: 0, shN: 192, elN: 4, aim: -4, shF: 62, elF: 40, sF: -8, fNx: -32, fNy: -4, fNa: -26, fFx: 28, fFy: -8, fFa: -24, sx: 0.96, sy: 1.06, face: 'shout' },
  { t: 0.33, e: 'lin', ry: -12, shN: 194, tor: -16 },
  { t: 0.39, e: 'in', ry: 0, by: 18, tor: 18, head: -10, shN: 150, elN: 8, aim: 34, shF: 20, elF: 70, fNx: -44, fNy: 0, fNa: 0, fFx: 46, fFy: 0, fFa: 0, sx: 1.05, sy: 0.95 },
  { t: 0.58, e: 'out', sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.36);
// Onde de givre : l'arme plantée vers le sol devant lui.
const GROUND_CAST = anim([
  { t: 0 },
  { t: 0.22, ry: -10, bx: -8, by: 2, tor: -18, head: 8, shN: 178, elN: 10, aim: -12, shF: 80, elF: 30, fNa: -22, fFa: -22, fNy: -4, fFy: -6 },
  { t: 0.34, e: 'in', ry: 0, bx: 14, by: 32, tor: 40, head: -18, shN: 88, elN: 8, aim: 152, shF: 40, elF: 30, fNx: -54, fFx: 62, fNy: 0, fFy: 0, fNa: 0, fFa: 0, face: 'shout', sx: 1.1, sy: 0.9 },
  { t: 0.6, e: 'out', by: 28, tor: 36, sx: 1, sy: 1 },
  { t: 0.8, by: 14, tor: 14, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.34);
// Barrière, égide, garde : le corps se ramasse, l'arme et le bouclier ramenés devant.
const WARD = anim([
  { t: 0 },
  { t: 0.12, by: 4, tor: -8, shF: 100, elF: 20, sF: -10, shN: 40, elN: 80 },
  { t: 0.3, e: 'in', bx: -4, by: 22, tor: 16, head: -10, shN: 40, elN: 96, aim: -6, shF: 78, elF: 24, sF: 6, fNx: -52, fFx: 46, sx: 1.05, sy: 0.95, face: 'shout' },
  { t: 0.6, e: 'lin', by: 20, sx: 1, sy: 1 },
  { t: 0.75, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.35);
// Séisme : saut, arme au-dessus de la tête, frappe du sol à 0,5.
const QUAKE = anim([
  { t: 0 },
  { t: 0.12, by: 34, tor: 26, head: -16, shN: 60, elN: 70, aim: 0, shF: 60, elF: 60 },
  { t: 0.3, e: 'out', ry: -70, bx: -6, by: 2, tor: -22, head: 14, shN: 184, elN: 20, aim: -80, shF: 150, elF: 20, fNx: -34, fNy: -30, fNa: -40, fFx: 26, fFy: -44, fFa: 6, face: 'shout' },
  { t: 0.42, ry: -96, shN: 190, aim: -96, tor: -27, smear: 1 },
  { t: 0.5, e: 'in', ry: 0, bx: 14, by: 38, tor: 46, head: -24, shN: 76, elN: 6, aim: 134, shF: 60, elF: 20, fNx: -56, fNy: 0, fFx: 66, fFy: 0, fNa: 0, fFa: 0, sx: 1.16, sy: 0.85 },
  { t: 0.62, e: 'out', smear: 0, sx: 1, sy: 1, by: 34 },
  { t: 0.82, by: 14, tor: 18, head: -10, aim: 70, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.5);
// Charge au bouclier : épaule en avant, bouclier devant.
const CHARGE = anim([
  { t: 0 },
  { t: 0.12, tor: 32, head: -22, bx: 8, by: 20, shF: 96, elF: 8, sF: 6, shN: -30, elN: 60, aim: 70, face: 'shout' },
  { t: 0.42, tor: 37, bx: 12 },
  { t: 0.46, e: 'out', tor: 42, bx: 20, shF: 108, elF: 0, sF: 12, sx: 1.12, sy: 0.91 },
  { t: 0.62, tor: 26, sx: 1, sy: 1, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.46);
// Tourbillon sanglant : bras tendus, il tourne sur lui-même pendant la fenêtre de frappe.
const WHIRL = anim([
  { t: 0 },
  { t: 0.2, by: 28, tor: 18, head: -10, shN: 40, elN: 40, aim: 120, face: 'shout' },
  { t: 0.33, by: 20, tor: 10, head: -5, shN: 100, elN: 6, aim: 92, shF: 100, elF: 6, spin: 0, fNx: -46, fFx: 46, smear: 1 },
  { t: 0.68, e: 'lin', spin: 4 },
  { t: 0.76, e: 'out', by: 30, tor: 28, head: -16, shN: 60, elN: 20, aim: 130, spin: 4, smear: 0 },
  { t: 0.88, by: 14, tor: 14, face: 'fierce' },
  { t: 1, ...GUARD, spin: 4 },
], 0.36);
// Cri de guerre : il se ramasse, puis buste bombé, bras écartés, tête renversée.
const ROAR = anim([
  { t: 0 },
  { t: 0.18, by: 34, tor: 36, head: -10, shN: 30, elN: 100, shF: 40, elF: 100, aim: 60 },
  { t: 0.34, e: 'out', bx: -6, by: 14, tor: -22, head: -14, shN: -46, elN: 50, aim: 118, shF: 116, elF: 44, sF: -26, fNx: -54, fFx: 48, sx: 1.08, sy: 0.97, face: 'shout' },
  { t: 0.78, e: 'lin', tor: -25, head: -16, sx: 1.03, sy: 1 },
  { t: 1, ...GUARD },
], 0.4);
// Potion : la main éloignée porte la fiole à la bouche.
const DRINK = anim([
  { t: 0 },
  { t: 0.3, tor: -10, head: -20, by: 5, shF: 150, elF: 130, shN: 0, elN: 70, aim: 50, face: 'calm' },
  { t: 0.75, e: 'lin', head: -26, tor: -13 },
  { t: 1, ...GUARD },
], 0.5);
// Dégainer : la main passe derrière l'épaule, l'arme apparaît à 0,45.
const DRAW = anim([
  { t: 0 },
  { t: 0.4, by: 14, tor: -10, head: 8, shN: 178, elN: 120, aim: -150, face: 'fierce' },
  { t: 0.58, e: 'out', by: 16, tor: 18, head: -12, shN: 108, elN: 20, aim: 76 },
  { t: 1, ...GUARD },
], 0.45);
// Filet : lancer par-dessus l'épaule.
const NET = anim([
  { t: 0 },
  { t: 0.3, bx: -12, tor: -20, head: 14, shF: 170, elF: 50, shN: 10, elN: 80, aim: 40, fFx: 44, fFy: -10 },
  { t: 0.5, e: 'in', bx: 14, tor: 28, head: -14, shF: 96, elF: 0, fFx: 66, fFy: 0, face: 'shout' },
  { t: 0.7, tor: 14, face: 'fierce' },
  { t: 1, ...GUARD },
], 0.5);
// Feinte : petit saut en arrière, garde haute.
const FEINT = anim([
  { t: 0 },
  { t: 0.12, by: 22, tor: 16, head: -10 },
  { t: 0.3, e: 'out', ry: -20, tor: -12, head: 8, fNy: -14, fFy: -22, fNa: -24, shN: 50, elN: 84, aim: 4, face: 'fierce' },
  { t: 0.5, e: 'in', ry: 0, by: 20, tor: 12, head: -8, fNy: 0, fFy: 0, fNa: 0 },
  { t: 1, ...GUARD },
], 0.35);
// Relique : il court, se baisse à mi-chemin, la lève.
const PICKUP = anim([
  { t: 0 },
  { t: 0.4, by: 42, tor: 54, head: -20, shF: 70, elF: 10, face: 'fierce' },
  { t: 0.55, by: 34, tor: 40, shF: 150, elF: 10, face: 'victory' },
  { t: 0.75, by: 4, tor: -8, head: -6, shF: 184, elF: 6 },
  { t: 1, ...GUARD },
], 0.48);

/* ================= Victoire et chute ================= */
/** Poses de victoire : une par classe. T en millisecondes, elles vivent. */
export function victoryPose(classId: BuildClassId | undefined, fam: GripFamily, guard: RigPose, T: number): RigPose {
  const s = Math.sin(T / 210);
  const c = Math.sin(T / 420);
  const base: RigPose = { ...GUARD, face: 'victory' };
  switch (classId) {
    case 'berserker': {
      // il frappe sa poitrine, l'arme brandie de côté, et hurle
      const beat = Math.max(0, Math.sin(T / 130));
      return { ...base, by: 14, tor: -14 - c * 3, head: -14, shN: -58, elN: 30, aim: fam === 'heavy' ? 128 : 100, shF: 58, elF: 104 + beat * 26, fNx: -52, fFx: 48, face: 'shout' };
    }
    case 'archer':
      // l'arc haut, une main sur la hanche
      return { ...base, by: 3, tor: -7, head: -6, shN: -34, elN: 96, aim: 90, shF: 168 + s * 4, elF: 12, sF: -6 + s * 4, fNx: -30, fFx: 24 };
    case 'arcaniste':
      // il s'élève, bras ouverts
      return { ...base, ry: -16 - c * 5, by: 0, tor: -8, head: -8, shN: 207 + s * 3, elN: 6, aim: 8 + s * 3, shF: 128, elF: 20, sF: -16, fNx: -20, fNy: -2, fNa: -44, fFx: 10, fFy: -16, fFa: -50 };
    case 'assassin':
      // accroupi, il essuie sa lame, puis salue
      return { ...base, bx: 0, by: 40, tor: 18, head: -20, shN: 44, elN: 78, aim: 66, shF: 52, elF: 84, aimF: 20 + s * 10, fNx: -44, fNy: -12, fNa: -30, fFx: 40, face: 'fierce' };
    default:
      // l'arme et le bouclier levés vers la foule ; le bras passe derrière la tête, le visage reste visible
      return { ...base, bx: 0, by: 3 + c * 1.5, tor: -8, head: -9, shN: 206 + s * 6, elN: 5, aim: 6 + s * 5, shF: guard.shF > 40 ? 118 : 60, elF: 40, sF: -14, fNx: -40, fFx: 34 };
  }
}
// Chute : k de 0 (coup fatal) à 1 (au sol). Le corps plie, décolle, retombe sur le dos, rebondit.
const FALL = anim([
  { t: 0, bx: -8, by: 10, tor: -20, head: -22, shN: 20, elN: 40, aim: 20, shF: 96, elF: 30, sF: -20, face: 'ko' },
  { t: 0.22, e: 'out', bx: -14, by: 24, tor: -30, head: -30, shN: 96, elN: 30, shF: 130, elF: 30, fNx: -26, fFx: 26 },
  { t: 0.5, bx: -8, by: 12, tor: -26, head: -26, shN: 128, elN: 24, shF: 150, elF: 20, fNx: -14, fNy: -6, fFx: 32, fFy: -26, fNa: -10, fFa: 20 },
  { t: 0.78, e: 'in', bx: -4, by: 2, tor: -4, head: -18, shN: 150, elN: 16, shF: 116, elF: 18, fNx: 2, fNy: 0, fFx: 40, fFy: -22, fNa: 10, fFa: 26 },
  { t: 0.88, e: 'out', head: -4, tor: 6, shN: 128, elN: 40, shF: 88, elF: 40, fFy: -44, fFx: 46 },
  { t: 1, e: 'in', bx: -4, by: 2, tor: -6, head: -20, shN: 152, elN: 14, aim: 40, shF: 112, elF: 26, sF: -30, fNx: 0, fFx: 40, fFy: -30, fFa: 14, face: 'ko' },
], 0);
/** Angle du corps (radians) et pose pendant la chute. */
export function fallPose(k: number): { p: RigPose; ang: number; lift: number } {
  const u = clamp(k, 0, 1);
  const a = clamp((u - 0.16) / 0.62, 0, 1);
  let ang = a * a * (Math.PI / 2);
  let lift = Math.sin(a * Math.PI) * 26;
  if (u > 0.78) {
    // rebond
    const b = (u - 0.78) / 0.22;
    ang = Math.PI / 2 - Math.sin(b * Math.PI) * 0.12;
    lift = Math.sin(b * Math.PI) * 15;
  }
  return { p: sample(FALL, u), ang, lift };
}

/* ================= Réactions ================= */
const HIT = anim([
  { t: 0, bx: -10, by: 14, tor: -22, head: -16, shN: -20, elN: 70, aim: 0, shF: 50, elF: 40, sF: -14, fFx: 26, fFa: 12, fFy: -4, face: 'hurt' },
  { t: 0.24, e: 'out', bx: -18, tor: -31, head: -24, shN: -48, elN: 60, aim: -12, by: 12, fNx: -52, fFx: 18 },
  { t: 0.55, bx: -8, tor: 4, head: 6, shN: 0, elN: 88, aim: 20, by: 18, fFy: 0, fFa: 0 },
  { t: 0.75, face: 'calm' },
  { t: 1, ...GUARD },
], 0);
// Coup au ventre : il se plie en deux.
const HIT_LOW = anim([
  { t: 0, bx: -14, by: 16, tor: 26, head: 14, shN: 30, elN: 90, aim: 50, shF: 60, elF: 80, face: 'hurt' },
  { t: 0.26, e: 'out', bx: -22, by: 24, tor: 44, head: 20, shN: 44, elN: 80, fNx: -54, fFx: 24 },
  { t: 0.6, bx: -8, by: 16, tor: 18, head: -4, shN: 10, elN: 92 },
  { t: 0.78, face: 'fierce' },
  { t: 1, ...GUARD },
], 0);
// Coup violent : tête renversée, bras ballants, pied qui décolle.
const HIT_BIG = anim([
  { t: 0, bx: -14, by: 8, tor: -34, head: -30, shN: 70, elN: 20, aim: -30, shF: 116, elF: 20, sF: -30, fFx: 40, fFy: -26, fFa: 34, face: 'hurt' },
  { t: 0.3, e: 'out', bx: -26, by: 20, tor: -42, head: -34, shN: 96, aim: -60, fNx: -60, fFx: 36, fFy: -34 },
  { t: 0.55, bx: -14, by: 34, tor: 26, head: 10, shN: 20, elN: 60, aim: 60, shF: 50, elF: 60, sF: 0, fFx: 34, fFy: 0, fFa: 0, fNx: -52 },
  { t: 0.8, by: 22, tor: 18, head: -8, face: 'fierce' },
  { t: 1, ...GUARD },
], 0);
const BLOCK = anim([
  { t: 0, bx: -6, by: 20, tor: 14, head: -8, shN: 34, elN: 92, aim: -8, shF: 84, elF: 22, sF: 14, fNx: -52, fFx: 40, face: 'fierce' },
  { t: 0.35, e: 'out', bx: -14, tor: 4, by: 23, sF: 4 },
  { t: 1, ...GUARD },
], 0);
const DODGE = anim([
  { t: 0, bx: -14, by: 16, tor: -34, head: 16, shN: 20, elN: 90, aim: 0, shF: 60, elF: 60, fNx: -40, fNy: -20, fNa: -30, fFx: 14, fFy: -40, fFa: -10, face: 'dodge' },
  { t: 0.45, e: 'out', bx: -10, by: 30, tor: 20, head: -14, fNx: -54, fNy: 0, fNa: 0, fFx: 34, fFy: 0, fFa: 0 },
  { t: 1, ...GUARD },
], 0);
export const REACT = { hit: HIT, hit_low: HIT_LOW, hit_big: HIT_BIG, block: BLOCK, dodge: DODGE };
export type ReactId = keyof typeof REACT;
/** Durée des réactions (secondes). */
export const REACT_DUR: Record<ReactId, number> = { hit: 0.5, hit_low: 0.55, hit_big: 0.8, block: 0.4, dodge: 0.5 };

/* ================= Nature des coups ================= */
/** Éclat laissé par chaque geste : sa forme et sa direction (degrés, 0 = droit devant, positif vers le bas). */
const STRIKE = new Map<Anim, { kind: HitKind; ang: number }>([
  [SLASH, { kind: 'cut', ang: 58 }],
  [RISING, { kind: 'cut', ang: -52 }],
  [LUNGE, { kind: 'pierce', ang: 4 }],
  [LEAP, { kind: 'cut', ang: 74 }],
  [TURN, { kind: 'cut', ang: 6 }],
  [SMASH, { kind: 'crush', ang: 70 }],
  [HEAVE, { kind: 'crush', ang: -60 }],
  [KICK, { kind: 'punch', ang: -10 }],
  [THRUST, { kind: 'pierce', ang: 2 }],
  [TWIN, { kind: 'cross', ang: 52 }],
  [SCISSOR, { kind: 'cross', ang: -46 }],
  [PUNCH, { kind: 'punch', ang: 2 }],
  [UPPERCUT, { kind: 'punch', ang: -62 }],
]);
export function strikeOf(A: Anim): { kind: HitKind; ang: number } {
  return STRIKE.get(A) ?? { kind: 'cut', ang: 40 };
}

/* ================= Choix de l'animation ================= */
const MELEE: Record<GripFamily, Anim[]> = {
  blade: [SLASH, RISING, LUNGE],
  heavy: [SMASH, HEAVE],
  pole: [THRUST, SMASH, THRUST],
  twin: [TWIN, SCISSOR, TURN],
  fist: [PUNCH, UPPERCUT, KICK],
  bow: [KICK, SLASH],
  staff: [SMASH, HEAVE, THRUST],
  book: [SLASH, KICK],
  throw: [SLASH, KICK],
  whip: [SLASH, RISING],
  gun: [SMASH, KICK],
  shieldw: [PUNCH, UPPERCUT],
};
/** Rapières et stylets : la pointe d'abord, dans l'attaque comme dans l'enchaînement. */
const ESTOC: Anim[] = [LUNGE, LUNGE, RISING];
const ESTOC_COMBO: Anim[] = [LUNGE, TURN, LUNGE, KICK];
/** Suite d'un enchaînement : chaque coup prend un autre geste que le précédent. */
const COMBO: Record<GripFamily, Anim[]> = {
  blade: [RISING, KICK, TURN, LEAP],
  heavy: [HEAVE, KICK, SMASH],
  pole: [SMASH, KICK, THRUST],
  twin: [SCISSOR, TURN, LEAP],
  fist: [UPPERCUT, KICK, PUNCH],
  bow: [KICK, SLASH],
  staff: [HEAVE, KICK, SMASH],
  book: [KICK, SLASH],
  throw: [KICK, SLASH],
  whip: [RISING, KICK, TURN],
  gun: [KICK, SMASH],
  shieldw: [UPPERCUT, KICK, PUNCH],
};

/**
 * Animation d'un événement de combat selon la famille de l'arme et la classe,
 * avec l'instant réel de l'impact dans la chorégraphie du combat (progression 0..1).
 * `variant` : rang du coup dans l'enchaînement ; `seed` : varie le geste d'un tour à l'autre ; `big` : coup critique ;
 * `estoc` : l'arme pique (rapière, stylet).
 */
export function animFor(act: string, fam: GripFamily, classId?: string, variant = 0, seed = 0, big = false, estoc = false): { A: Anim; at: number } | null {
  const pick = (list: Anim[]) => list[Math.abs(Math.floor(seed)) % list.length];
  const melee = (at: number) => ({ A: pick(estoc ? ESTOC : MELEE[fam]), at });
  const leap = fam === 'pole' || fam === 'fist' || fam === 'bow' || fam === 'gun' ? null : LEAP;
  switch (act) {
    case 'attack':
      if (variant >= 2 && fam !== 'bow' && fam !== 'gun') {
        const c = estoc ? ESTOC_COMBO : COMBO[fam];
        return { A: c[(variant - 2) % c.length], at: 0.425 };
      }
      if (big && leap && seed % 2 === 0) return { A: leap, at: 0.425 };
      return melee(0.425);
    case 'furie':
      // la furie se jette de haut dès que l'arme le permet
      return leap && fam !== 'staff' ? { A: leap, at: 0.425 } : melee(0.425);
    case 'heavy_attack':
    case 'execution':
      if (leap) return { A: fam === 'heavy' || fam === 'staff' ? SMASH : leap, at: 0.425 };
      return melee(0.425);
    case 'shadow_step':
      return { A: fam === 'twin' ? SCISSOR : melee(0.44).A, at: 0.44 };
    case 'arrow':
      return { A: fam === 'bow' ? BOW : fam === 'gun' ? SHOOT : THROW, at: 0.36 };
    case 'arrow_volley':
      return { A: fam === 'bow' ? BOW : fam === 'gun' ? SHOOT : THROW, at: 0.12 };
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
      if (classId === 'archer') return { A: fam === 'bow' ? BOW : fam === 'gun' ? SHOOT : THROW, at: 0.2 };
      if (classId === 'gladiateur') return { A: CHARGE, at: 0.38 };
      if (classId === 'berserker') return { A: QUAKE, at: 0.38 };
      return fam === 'twin' ? { A: SCISSOR, at: 0.38 } : { A: LEAP, at: 0.38 };
    default:
      return null;
  }
}
