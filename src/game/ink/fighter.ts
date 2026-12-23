// Le combattant au style encré : squelette, pose de l'action en cours, tenue, équipement, états.
import type { BruteAppearance, EquippedGear, GearId, WeaponId } from '../types';
import {
  ChainPt,
  ChainSpec,
  drawArm,
  drawClothCape,
  drawGreave,
  drawHips,
  drawLeg,
  drawNeckAndTraps,
  drawPteruges,
  drawRobeSkirt,
  drawShortFar,
  drawShorts,
  drawSleeve,
  footwearOf,
  makeChains,
  stepChains,
} from './anatomy';
import { drawnGear } from './gear';
import { dessineAmulette } from './tenues/amulettes';
import { cadreMainGauche, dessineMainGauche } from './tenues/boucliers';
import { cadreCasque } from './tenues/casques';
import { cadreEpaule, capeEpaule, dessineEpaule } from './tenues/epaules';
import { cadreMain, mainFigee, mainGant, manchetteGant } from './tenues/gants';
import { armureFigee, basProfil, busteArmure, cadreArmure, ceintureArmure, dosArmure, habitDe, mancheHaute } from './tenues/porte';
import { B, buildW, drawBareTorso, drawBelt, drawBracer, drawFist, drawOutfitTorso, drawScarf, hexOfRaw } from './body';
import { add, clamp, E, ink, INK, inkQuality, lerp, m6, Mat, MatRaw, mixRgb, P, porte, rotv, shp, TAU, V2 } from './core';
import { bloc } from './calque';
import type { DC, Look } from './dc';
import { type Cadre, coins, etendue, reunir } from './etendue';
import { drawFinished, isInkFlat } from './finish';
import type { HitKind } from './impact';
import { drawHead, tailsFor, TailSpec } from './head';
import { inkScene, matieres, RAW, rawOf, rawShade, toHex } from './palette';
import type { FighterPose, GearCraftVisuals } from './pose';
import {
  Anim,
  animFor,
  Face,
  fallPose,
  GripFamily,
  guardFor,
  HEAD_K,
  idleOverlay,
  mixPose,
  REACT,
  REACT_DUR,
  ReactId,
  RigPose,
  runOverlay,
  sampleFrom,
  solve,
  strikeOf,
  TORSO_K,
  victoryPose,
  warp,
} from './rig';
import { drawBow, drawFistWeapon, etendueArme, modelOf, weaponSparkle } from './weapons';

/** Facteur entre les unités du dessin et celles du monde du jeu (taille d'origine conservée). */
export const INK_K = 0.453;

/* ---------- état propre à chaque pose (physique légère, réactions, traînée) ---------- */
interface State {
  lastBreath: number;
  prevX: number;
  speed: number;
  phase: number;
  crest: number;
  crestV: number;
  prevHeadX: number | null;
  prevHeadV: number;
  tab: number;
  tabV: number;
  cape: number;
  capeV: number;
  tails: ChainPt[][] | null;
  tailKey: string;
  cloth: ChainPt[][] | null;
  tipWorld: V2 | null;
  headWorld: V2 | null;
  chestWorld: V2 | null;
  seed: number;
  /** dernière pose dessinée, et fondu en cours depuis la pose précédente */
  last: RigPose | null;
  mode: string;
  from: RigPose | null;
  fromT: number;
}
const STATES = new WeakMap<object, State>();
function stateOf(pose: FighterPose): State {
  let s = STATES.get(pose);
  if (!s) {
    s = {
      lastBreath: pose.breath,
      prevX: pose.x,
      speed: 0,
      phase: 0,
      crest: 0,
      crestV: 0,
      prevHeadX: null,
      prevHeadV: 0,
      tab: 0,
      tabV: 0,
      cape: 0,
      capeV: 0,
      tails: null,
      tailKey: '',
      cloth: null,
      tipWorld: null,
      headWorld: null,
      chestWorld: null,
      seed: Math.random() * 1000,
      last: null,
      mode: '',
      from: null,
      fromT: 0,
    };
    STATES.set(pose, s);
  }
  return s;
}
/** Pointe de l'arme (coordonnées du monde) au dernier dessin : point de départ des sorts. */
export function inkWeaponTip(pose: FighterPose): V2 | null {
  return STATES.get(pose)?.tipWorld ?? null;
}
export function inkHeadTop(pose: FighterPose): V2 | null {
  return STATES.get(pose)?.headWorld ?? null;
}
export function inkChest(pose: FighterPose): V2 | null {
  return STATES.get(pose)?.chestWorld ?? null;
}

/* ---------- apparence → matières ---------- */
const LOOKS = new WeakMap<object, { key: string; look: Look }>();
export function lookOf(a: BruteAppearance): Look {
  const key = `${a.skinColor}|${a.hairColor}|${a.primaryColor}|${a.secondaryColor}|${a.eyeColor}|${a.build}`;
  const hit = LOOKS.get(a);
  if (hit && hit.key === key) return hit.look;
  const skin = rawOf(a.skinColor);
  const hair = rawOf(a.hairColor);
  const look: Look = {
    skin,
    hair,
    shaved: rawOf(toHex(mixRgb(hair[0], skin[0], 0.45))),
    prim: rawOf(a.primaryColor),
    sec: rawOf(a.secondaryColor),
    eyeHex: a.eyeColor ?? '#1B120C',
    cle: key,
    build: a.build,
  };
  LOOKS.set(a, { key, look });
  return look;
}

const FACE_OF: Record<string, Face> = { idle: 'calm', fierce: 'fierce', hurt: 'hurt', dodge: 'dodge', victory: 'victory', ko: 'ko' };
const RAISED_FB: Partial<RigPose> = { bx: -8, by: 8, tor: -16, head: 8, shN: 166, elN: 36, aim: -60, shF: 74, elF: 24 };
const LOW_FB: Partial<RigPose> = { bx: 10, by: 14, tor: 26, head: -12, shN: 80, elN: 8, aim: 118, shF: 0, elF: 60 };
const GUARD_UP: Partial<RigPose> = { by: 20, tor: 14, head: -8, shF: 78, elF: 26, sF: 6 };

interface Posed {
  rp: RigPose;
  acting: boolean;
  /** animation en cours, pour recalculer la course de l'arme (traînée) */
  A: Anim | null;
  at: number;
  q: number;
  guard: RigPose;
  /** chute : angle du corps, hauteur, avancement */
  ang: number;
  lift: number;
  ko: number;
  react: ReactId | null;
}
const reactOf = (pose: FighterPose): ReactId | null => {
  if (!pose.react || pose.reactAt === undefined) return null;
  if (pose.react !== 'hit') return pose.react;
  if ((pose.reactK ?? 0.4) > 0.72) return 'hit_big';
  return (pose.reactSeed ?? 0) % 3 === 1 ? 'hit_low' : 'hit';
};
/** Pose du squelette à partir de la pose du jeu. */
function rigPoseFor(pose: FighterPose, st: State, fam: GripFamily, hasShield: boolean, estoc: boolean): Posed {
  const T = (pose.breath / 3.8) * 1000;
  const guard = guardFor(pose.classId, fam, hasShield);
  const out: Posed = { rp: { ...guard }, acting: false, A: null, at: 0, q: 0, guard, ang: 0, lift: 0, ko: 0, react: null };
  if (pose.koAngle !== 0) {
    const k = clamp(pose.koAngle / (Math.PI / 2), 0, 1);
    const f = fallPose(k);
    out.ko = k;
    out.rp = mixPose(guard, f.p, clamp(k / 0.1, 0, 1));
    out.rp.face = 'ko';
    out.ang = f.ang;
    out.lift = f.lift;
    return out;
  }
  const A = pose.act ? animFor(pose.act, fam, pose.classId, pose.actVar, pose.actSeed ?? 0, pose.actBig, estoc) : null;
  let rp: RigPose;
  if (A && pose.actP !== undefined && pose.actP < 1) {
    out.acting = true;
    out.A = A.A;
    out.at = A.at;
    out.q = warp(pose.actP, A.A.imp, A.at);
    rp = sampleFrom(A.A, out.q, guard);
    const w = 1 - Math.min(1, out.q / 0.12, (1 - out.q) / 0.16);
    idleOverlay(rp, T, clamp(w, 0, 1), pose.classId, fam);
  } else if (pose.expression === 'victory') {
    rp = victoryPose(pose.classId, fam, guard, T + st.seed);
  } else {
    // pose libre (écrans hors combat, retour au repos) : on suit armSwing et bodyLean
    const a = pose.armSwing;
    const base: RigPose = { ...guard };
    if (pose.guardActive) {
      Object.assign(base, hasShield ? GUARD_UP : { by: guard.by + 8, tor: guard.tor + 5 });
    }
    rp = base;
    if (a < -0.4) rp = mixPose(base, { ...base, ...RAISED_FB }, clamp((-0.4 - a) / 2.1, 0, 1));
    else if (a > -0.3) rp = mixPose(base, { ...base, ...LOW_FB }, clamp((a + 0.3) / 1.3, 0, 1));
    const lean = clamp(pose.bodyLean, -0.6, 0.6);
    rp.tor += lean * 40;
    rp.bx += lean * 10;
    idleOverlay(rp, T, 1, pose.classId, fam);
  }
  // réaction au coup reçu
  const rid = reactOf(pose);
  if (rid && pose.reactAt !== undefined) {
    const e = (pose.breath - pose.reactAt) / 3.8;
    const dur = REACT_DUR[rid];
    if (e >= 0 && e < dur) {
      const u = e / dur;
      rp = mixPose(rp, sampleFrom(REACT[rid], u, guard, 0.6), 1 - E.in(u));
      out.react = rid;
    }
  }
  // en l'air : les jambes se replient
  if (pose.y > 6) {
    const k = clamp((pose.y - 6) / 50, 0, 1);
    rp.fNx = lerp(rp.fNx, -34, k);
    rp.fNy -= 20 * k;
    rp.fNa = lerp(rp.fNa, -40, k);
    rp.fFx = lerp(rp.fFx, 26, k);
    rp.fFy -= 34 * k;
    rp.fFa = lerp(rp.fFa, -8, k);
    rp.tor += 6 * k;
    rp.shF += 30 * k;
  }
  // course : d'après la vitesse réelle du personnage
  if (st.speed > 30) {
    // au moment du coup, les appuis sont ceux du geste : la course s'efface juste avant et reprend au retour
    const gate = !out.A ? 1 : out.q < out.A.imp ? clamp((out.A.imp - out.q) / 0.08, 0, 1) : clamp((out.q - 0.66) / 0.08, 0, 1) * 0.5;
    if (gate > 0) runOverlay(rp, st.phase, clamp((st.speed - 30) / 420, 0, 1) * (out.acting ? 0.85 : 1) * gate, pose.classId);
  }
  out.rp = rp;
  return out;
}
/** Fondu entre deux gestes : aucune pose ne saute à la suivante. */
function blend(st: State, pose: FighterPose, po: Posed, dt: number) {
  const mode = po.ko > 0 ? 'ko' : po.acting ? `${pose.act}|${pose.actSeed ?? 0}|${pose.actVar ?? 0}` : pose.expression === 'victory' ? 'v' : 'r';
  if (mode !== st.mode) {
    st.from = st.mode && dt > 0 ? st.last : null;
    st.fromT = 0;
    st.mode = mode;
  }
  if (st.from) {
    st.fromT += dt;
    const u = clamp(st.fromT / (mode === 'v' ? 0.34 : mode === 'ko' ? 0.07 : 0.11), 0, 1);
    if (u >= 1 || dt <= 0) st.from = null;
    else {
      const { face, smear } = po.rp;
      const spin = po.rp.spin;
      po.rp = mixPose(st.from, po.rp, u * u * (3 - 2 * u));
      po.rp.face = face;
      po.rp.smear = smear;
      po.rp.spin = spin;
    }
  }
  st.last = po.rp;
}
/** Nature et direction du coup que ce combattant est en train de porter. */
export function inkStrike(pose: FighterPose, weaponId: WeaponId | null | undefined): { kind: HitKind; ang: number } | null {
  if (!pose.act) return null;
  const a = animFor(pose.act, famOf(weaponId), pose.classId, pose.actVar, pose.actSeed ?? 0, pose.actBig, modelOf(weaponId)?.estoc);
  return a ? strikeOf(a.A) : null;
}
/** Famille de prise d'une arme (à une main, à deux mains, arc…). */
export function inkFamily(weaponId: WeaponId | null | undefined): GripFamily {
  return famOf(weaponId);
}
function famOf(weaponId: WeaponId | null | undefined): GripFamily {
  const m = modelOf(weaponId);
  return m ? m.fam : 'fist';
}
/** Les armes sont un peu plus grandes que nature : la silhouette se lit de loin. */
const WEAPON_K: Partial<Record<GripFamily, number>> = { blade: 1.14, heavy: 1.16, pole: 1.06, twin: 1.18, staff: 1.08, throw: 1.3, book: 1.12, whip: 1.12, gun: 1.12, shieldw: 1.12 };

/* ---------- physique légère ---------- */
const CAPE_SPEC: ChainSpec[] = [
  { n: 6, seg: 24 },
  { n: 6, seg: 24.5 },
  { n: 6, seg: 23 },
];
function physics(st: State, pose: FighterPose, dt: number, headX: number, tails: TailSpec | null, headM: DOMMatrix, cape: V2[] | null, unit: number, ang: number) {
  const key = tails ? JSON.stringify(tails.a) : '';
  const spec = tails ? tails.spec ?? [{ n: 5, seg: 8.5 }, { n: 4, seg: 8 }] : [];
  const anchors = tails ? tails.a.map(([x, y]) => headM.transformPoint(new DOMPoint(x, y))) : [];
  if (!tails) st.tails = null;
  else if (!st.tails || st.tailKey !== key) {
    st.tailKey = key;
    st.tails = makeChains(anchors, spec, -0.8, 0.6);
  }
  if (!cape) st.cloth = null;
  else if (!st.cloth) st.cloth = makeChains(cape, CAPE_SPEC, -0.22, 0.97);
  if (dt <= 0) {
    // image figée : les attaches suivent quand même le corps
    st.tails?.forEach((ch, k) => ((ch[0].x = anchors[k].x), (ch[0].y = anchors[k].y)));
    if (cape) st.cloth?.forEach((ch, k) => ((ch[0].x = cape[k].x), (ch[0].y = cape[k].y)));
    return;
  }
  // vitesse et cycle de course (unités du monde)
  const dx = pose.x - st.prevX;
  st.prevX = pose.x;
  const v = Math.abs(dx) / dt;
  st.speed = lerp(st.speed, Math.min(1400, v), Math.min(1, dt * 14));
  st.phase += Math.sign(dx * pose.facing || 1) * Math.abs(dx) * 0.047;
  // cimier, natte, fléau : pendule poussé par l'accélération de la tête
  if (st.prevHeadX !== null) {
    const hv = (headX - st.prevHeadX) / dt;
    const acc = clamp((hv - st.prevHeadV) / dt, -9000, 9000);
    st.prevHeadV = hv;
    st.crestV += (-120 * st.crest - 8 * st.crestV - acc * 0.0035 * pose.facing) * dt;
    st.crest = clamp(st.crest + st.crestV * dt, -0.6, 0.6);
    st.tabV += (-140 * st.tab - 9 * st.tabV + acc * 0.0045 * pose.facing) * dt;
    st.tab = clamp(st.tab + st.tabV * dt, -0.9, 0.9);
    st.capeV += (-30 * st.cape - 5 * st.capeV - acc * 0.0012 * pose.facing) * dt;
    st.cape = clamp(st.cape + st.capeV * dt, -1, 1);
  }
  st.prevHeadX = headX;
  // rubans et cape : chaînes de Verlet dans le repère du personnage ; elles traînent derrière lui
  const shift = clamp((dx / unit) * pose.facing, -60, 60);
  const t = pose.breath / 3.8;
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  if (tails && st.tails) stepChains(st.tails, anchors, spec, dt, shift, t, { wind: -380 * c - 520 * s, grav: 520 * c - 100 * s, gust: 170, drag: 0.94 });
  if (cape && st.cloth) stepChains(st.cloth, cape, CAPE_SPEC, dt, shift * 0.7, t, { wind: -150 * c - 900 * s, grav: 940 * c, gust: 95, drag: 0.95 }, -4, ang > 0.8 ? -44 : -Infinity);
}
function drawTails(dc: DC, st: State, spec: TailSpec) {
  if (!st.tails) return;
  const ctx = dc.ctx;
  const raw: MatRaw = spec.raw ? spec.raw : spec.mat === 'band' ? rawOf('#D23B2C') : spec.mat === 'prim' ? dc.look.prim : spec.mat === 'sec' ? dc.look.sec : RAW[spec.mat];
  const mat = dc.m(raw);
  const w0 = spec.w ?? [4.4, 3.6];
  st.tails.forEach((ch, k) => {
    const n = ch.length;
    const left: V2[] = [];
    const right: V2[] = [];
    for (let i = 0; i < n; i++) {
      const a = ch[Math.max(0, i - 1)];
      const b = ch[Math.min(n - 1, i + 1)];
      let tx = b.x - a.x;
      let ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const w = spec.flat ? w0[k] * (1 - (0.15 * i) / (n - 1)) : lerp(w0[k], 1.4, i / (n - 1));
      left.push({ x: ch[i].x - ty * w, y: ch[i].y + tx * w });
      right.push({ x: ch[i].x + ty * w, y: ch[i].y - tx * w });
    }
    const path = new Path2D();
    left.forEach((q, i) => (i ? path.lineTo(q.x, q.y) : path.moveTo(q.x, q.y)));
    if (spec.flat) {
      const e = ch[n - 1];
      const q = ch[n - 2];
      const l = Math.hypot(e.x - q.x, e.y - q.y) || 1;
      path.lineTo(e.x - ((e.x - q.x) / l) * w0[k] * 1.3, e.y - ((e.y - q.y) / l) * w0[k] * 1.3);
    }
    for (let i = n - 1; i >= 0; i--) path.lineTo(right[i].x, right[i].y);
    path.closePath();
    shp(ctx, path, mat, { d: 2.5, rim: 1.2, lw: 2, wo: 1 });
  });
}

/* ---------- flamme (brûlure, boule de feu) ---------- */
export function flamePath(R: number, L: number, ph: number) {
  const w = (i: number) => Math.sin(ph * 1.7 + i * 2.1) * 0.12;
  const p = new Path2D();
  p.moveTo(0, -R);
  p.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
  p.quadraticCurveTo(-L * 0.25, R * 1.05, -L * (0.5 + w(1)), R * (0.95 + w(2)));
  p.quadraticCurveTo(-L * 0.45, R * 0.45, -L * (0.78 + w(3)), R * (0.38 + w(4)));
  p.quadraticCurveTo(-L * 0.6, R * 0.12, -L * (1 + w(5)), w(6) * R);
  p.quadraticCurveTo(-L * 0.62, -R * 0.2, -L * (0.74 + w(7)), -R * (0.48 + w(8)));
  p.quadraticCurveTo(-L * 0.42, -R * 0.5, -L * (0.46 + w(9)), -R * (0.98 + w(10)));
  p.quadraticCurveTo(-L * 0.2, -R * 1.05, 0, -R);
  p.closePath();
  return p;
}
export function drawFlame(ctx: CanvasRenderingContext2D, R: number, L: number, ph: number, cold = false) {
  const o = flamePath(R, L, ph);
  const m = flamePath(R * 0.64, L * 0.62, ph + 1.3);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = INK;
  ctx.stroke(o);
  ctx.fillStyle = cold ? '#5FC4EE' : '#FF6E2A';
  ctx.fill(o);
  ctx.save();
  ctx.translate(R * 0.22, 0);
  ctx.fillStyle = cold ? '#BDEBFF' : '#FFB53C';
  ctx.fill(m);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(R * 0.3, 0, R * 0.4, 0, TAU);
  ctx.fillStyle = cold ? '#FFFFFF' : '#FFF4C8';
  ctx.fill();
}
const STAR = (() => {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 3.4 : 8;
    if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  p.closePath();
  return p;
})();
const ANGER = P('M-7 -2 C-3 -2 -2 -3 -2 -7 M2 -7 C2 -3 3 -2 7 -2 M7 2 C3 2 2 3 2 7 M-2 7 C-2 3 -3 2 -7 2');
const DROP = P('M0 -6 C3 -1 4 2 4 4 C4 7 -4 7 -4 4 C-4 2 -3 -1 0 -6 Z');
const SHARD = P('M0 0 L-4 -14 L0 -22 L4 -14 Z');
const FLASK = P('M-4 -14 L4 -14 L4 -8 C9 -6 10 0 9 4 C8 9 -8 9 -9 4 C-10 0 -9 -6 -4 -8 Z');

/* ---------- traînée de l'arme ---------- */
/** Croissant tranché : du plus récent (sous l'arme) au plus ancien, il s'affine jusqu'à une pointe. */
function drawTrail(ctx: CanvasRenderingContext2D, pts: { t: V2; b: V2 }[], color: string, k: number) {
  const n = pts.length - 1;
  if (n < 2) return;
  let len = 0;
  for (let i = 1; i <= n; i++) len += Math.hypot(pts[i].t.x - pts[i - 1].t.x, pts[i].t.y - pts[i - 1].t.y);
  if (len < 26) return;
  // courbes tendues d'un milieu à l'autre : aucun angle, même quand l'arme tourne très vite
  const curve = (p: Path2D, k0: number, back: boolean) => {
    const at = (i: number): V2 => {
      const j = back ? n - i : i;
      const w = Math.pow(1 - j / n, 0.8) * k0;
      return { x: lerp(pts[j].t.x, pts[j].b.x, w), y: lerp(pts[j].t.y, pts[j].b.y, w) };
    };
    const a = at(0);
    if (back) p.lineTo(a.x, a.y);
    else p.moveTo(a.x, a.y);
    for (let i = 1; i < n; i++) {
      const c = at(i);
      const d = at(i + 1);
      p.quadraticCurveTo(c.x, c.y, i === n - 1 ? d.x : (c.x + d.x) / 2, i === n - 1 ? d.y : (c.y + d.y) / 2);
    }
  };
  const band = (from: number, to: number) => {
    const p = new Path2D();
    curve(p, from, false);
    curve(p, to, true);
    p.closePath();
    return p;
  };
  ctx.save();
  ctx.globalAlpha *= clamp(len / 90, 0, 1);
  const a = ctx.globalAlpha;
  ctx.lineJoin = 'round';
  // bord extérieur à l'encre, puis trois bandes franches : éclat, couleur, voile
  const edge = band(0, 0.62 * k);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke(edge);
  ctx.globalAlpha = a * 0.62;
  ctx.fillStyle = color;
  ctx.fill(edge);
  ctx.globalAlpha = a * 0.92;
  ctx.fill(band(0, 0.4 * k));
  ctx.globalAlpha = a;
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(band(0, 0.2 * k));
  // filets de vitesse
  ctx.globalAlpha = a * 0.8;
  for (const w0 of [0.3, 0.48]) {
    const l = new Path2D();
    pts.forEach((q, i) => {
      if (i > n * 0.72) return;
      const w = Math.pow(1 - i / n, 0.75) * w0 * k;
      const x = lerp(q.t.x, q.b.x, w);
      const y = lerp(q.t.y, q.b.y, w);
      if (i) l.lineTo(x, y);
      else l.moveTo(x, y);
    });
    ink(ctx, l, 1.8, '#FFFFFF');
  }
  ctx.restore();
}

/* ---------- le combattant ---------- */
/** Places mesurées une fois pour toutes, dans le repère de chaque pièce. */
const TETE_NUE: Cadre = { x0: -63, y0: -113, x1: 54, y1: 54 };
const BUSTE: Cadre = { x0: -36, y0: -89, x1: 45, y1: 16 };
const POING: Cadre = { x0: -18, y0: -9, x1: 21, y1: 27 };
/** Où se trouve ce que porte la main gauche. */
export type OffPlace = 'main' | 'dos' | 'ceinture' | null;
export function offhandPlace(offhand: string | null, fam: GripFamily, twoHandModel: boolean): { place: OffPlace; twoHand: boolean } {
  // une lance se tient à une main dès qu'il y a un bouclier ; un bâton toujours : l'autre main reste libre
  const oneHand = fam === 'staff' || (fam === 'pole' && offhand === 'shield');
  const twoHand = twoHandModel && !oneHand;
  const free = !twoHand && fam !== 'bow' && fam !== 'twin' && fam !== 'gun';
  if (!offhand || offhand === 'quiver' || offhand === 'trophy') return { place: null, twoHand };
  if (free) return { place: 'main', twoHand };
  return { place: offhand === 'shield' ? 'dos' : 'ceinture', twoHand };
}
export function drawBruteInk(
  ctx: CanvasRenderingContext2D,
  pose: FighterPose,
  appearance: BruteAppearance,
  weaponId: WeaponId | null,
  groundY: number,
  scale = 1,
  equippedGear?: EquippedGear,
  weaponUpgradeTier = 0,
  gearCraft?: GearCraftVisuals
): void {
  void gearCraft;
  const st = stateOf(pose);
  let dt = (pose.breath - st.lastBreath) / 3.8;
  st.lastBreath = pose.breath;
  if (!(dt > 0) || dt > 0.12) dt = dt > 0.12 ? 0.033 : 0;
  const look = lookOf(appearance);
  const model = modelOf(weaponId);
  const fam = famOf(weaponId);
  const dg = drawnGear(equippedGear);
  const gear = dg.gear;
  const helmId = (gear.helm ?? null) as GearId | null;
  const armorId = (gear.armor ?? null) as GearId | null;
  const { place, twoHand } = offhandPlace(dg.offhand, fam, !!model?.twoHand);
  const holdsBow = fam === 'bow';
  const shieldInHand = place === 'main' && dg.offhand === 'shield';
  const bw = buildW(appearance.build);
  // ce que l'armure change sur le corps : manches, bas, ceinture, cape, jambières
  const hb = habitDe(armorId);
  const robe = hb?.bas && (hb.bas.forme === 'robe' || hb.bas.forme === 'pans') ? hb.bas : null;
  const capeEp = hb?.cape ? null : capeEpaule(gear.shoulders);
  const showCape = !!hb?.cape || !!capeEp || appearance.accessory === 'cape';
  const capeRaw = hb?.cape ?? capeEp?.raw ?? look.sec;
  const wk = WEAPON_K[fam] ?? 1.12;
  const wkOff = wk;

  const po = rigPoseFor(pose, st, fam, shieldInHand, !!model?.estoc);
  blend(st, pose, po, dt);
  const { rp, acting, at, q, ang, ko } = po;
  // visage
  const animFace = rp.face;
  let face: Face = FACE_OF[pose.expression] ?? 'calm';
  if (animFace !== 'calm' && (acting || pose.expression === 'victory')) face = animFace;
  if (po.react && pose.reactAt !== undefined && (pose.breath - pose.reactAt) / 3.8 < REACT_DUR[po.react] * 0.7) face = po.react === 'dodge' ? 'dodge' : po.react === 'block' ? 'fierce' : 'hurt';
  if (pose.koAngle !== 0) face = 'ko';
  const T = (pose.breath / 3.8) * 1000 + st.seed;
  const blink = (face === 'calm' || face === 'fierce') && T % 3700 < 120;

  const grip2 = fam === 'pole' ? -36 : (model?.grip2 ?? 18) * wk;
  const r = solve(rp, twoHand ? (ko ? 1 - clamp(ko / 0.15, 0, 1) : 1) : 0, grip2);
  // variantes de matière
  // éclair blanc du coup, suie, givre : posés sur la figure entière à la finition (voir finish.ts)
  const flash = pose.hitFlash > 0.42;
  const soot = pose.sootAt !== undefined ? clamp(1 - (pose.breath - pose.sootAt) / 3.8 / 1.7, 0, 1) : 0;
  const teinte = flash || soot > 0 || pose.frozen ? { eclair: flash ? 1 : 0, suie: soot, givre: pose.frozen ? 1 : 0 } : undefined;
  const dc: DC = {
    ctx,
    m: matieres({}),
    mf: matieres({ far: true }),
    t: T / 1000,
    face,
    blink,
    crest: st.crest,
    look,
    variante: `${inkScene()}${inkQuality()}|`,
  };

  // repère du personnage
  const unit = scale * INK_K;
  const arcFloat = pose.classId === 'arcaniste' && ko === 0 ? (Math.sin(pose.breath * 1.2) * 3.4 + 7) * (scale / 1.28) : 0;
  const world = new DOMMatrix()
    .translate(pose.x, groundY - pose.y - arcFloat - po.lift * unit)
    .scale(pose.facing * pose.scaleX * unit, pose.scaleY * unit)
    .rotate((-ang * 180) / Math.PI)
    .translate(rp.rx, rp.ry);
  const spin = rp.spin ? Math.cos(rp.spin * TAU) : 1;
  const rootLocal = new DOMMatrix().scale((Math.abs(spin) < 0.25 ? 0.25 * Math.sign(spin || 1) : spin) * rp.sx, rp.sy);
  const toWorld = world.multiply(rootLocal);
  const mondeN = m6(toWorld);
  const W = (p: V2) => porte(mondeN, p.x, p.y);

  // repères de la tête et du buste
  const deg = 180 / Math.PI;
  const headLocal = new DOMMatrix().translate(r.neck.x, r.neck.y).rotate(r.headR * deg).scale(HEAD_K, HEAD_K);
  const headM = toWorld.multiply(headLocal);
  const torsoM = new DOMMatrix()
    .translate(r.T.x, r.T.y)
    .rotate(r.torR * deg)
    .scale(TORSO_K, TORSO_K)
    .translate(5, 0)
    .scale(bw.torso, 1)
    .translate(-5, 0);
  const torseN = m6(torsoM);
  const onTorso = (x: number, y: number) => porte(torseN, x, y);
  const tails = tailsFor(appearance, helmId);
  const capeAt = showCape ? [onTorso(-22, -57), onTorso(-6, -66), onTorso(17, -62)] : null;
  physics(st, pose, dt, headM.transformPoint(new DOMPoint(8, -80)).x, tails, headLocal, capeAt, unit, ang);
  dc.crest = st.crest;

  // repères utiles aux effets (monde)
  st.headWorld = headM.transformPoint(new DOMPoint(6, -92));
  st.chestWorld = W(onTorso(10, -40));

  // arme : lâchée pendant la chute, elle tourne et se couche au sol
  const dropped = ko > 0.2 && !!model && !holdsBow && fam !== 'fist';
  const tipL = model ? add(r.gripN, rotv({ x: 0, y: model.tip * wk }, r.swR)) : r.wrN;
  const tipSrc = holdsBow ? r.gripF : tipL;
  const tw = W(tipSrc);
  st.tipWorld = { x: tw.x, y: tw.y };

  // ombre de contact
  ctx.save();
  const air = pose.y + arcFloat + po.lift * unit - rp.ry * unit;
  const shrink = Math.max(0.4, 1 - air / 190);
  ctx.fillStyle = shadowColor();
  ctx.globalAlpha = Math.max(0.35, shrink) * (1 - ko * 0.2);
  ctx.beginPath();
  const footMid = W({ x: (rp.fNx + rp.fFx) / 2, y: 0 });
  const lying = clamp((ang - 0.6) / 0.9, 0, 1);
  ctx.ellipse(footMid.x - pose.facing * lying * 120 * unit, groundY + 2, lerp(56, 140, lying) * unit * bw.torso * shrink, 11 * unit * shrink, 0, 0, TAU);
  ctx.fill();
  // une ombre franche sous chaque pied : la figure pèse sur le sol
  if (lying < 0.5 && air < 26) {
    ctx.beginPath();
    for (const fx of [rp.fNx, rp.fFx]) {
      const f = W({ x: fx + 6, y: 0 });
      ctx.moveTo(f.x + 27 * unit, groundY + 2.5);
      ctx.ellipse(f.x, groundY + 2.5, 27 * unit * shrink, 7.5 * unit * shrink, 0, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();

  const thrown = pose.act === 'throw' && acting && q >= at && q < 0.92;
  const style = appearance.outfitStyle;
  const plate = !!hb?.metal;
  const wear = footwearOf(style, plate);
  const greaveRaw = plate ? hb!.metal : style === 'champion' ? RAW.gold : style === 'gladiator' ? RAW.bronze : null;
  const greaveTrim = plate ? hb!.metalBord : style === 'champion' ? RAW.bronze : style === 'gladiator' ? RAW.brass : null;
  const cover = !plate && (style === 'nomad' || style === 'ronin') ? ('pants' as const) : ('bare' as const);
  const pantsRaw = rawShade(hexOfRaw(look.prim), 0.74);
  const sleeve = hb?.manche ?? null;
  const gloves = (gear.gloves ?? null) as GearId | null;
  const shoulders = (gear.shoulders ?? null) as GearId | null;
  const bracer = style !== 'brawler';
  const wraps = style === 'brawler';
  const gantelets = model?.fam === 'fist' ? weaponId : null;
  const lw = bw.limb;
  const bones = {
    thN: { at: r.hipN, a: r.thN },
    snN: { at: r.knN, a: r.snN },
    thF: { at: r.hipF, a: r.thF },
    snF: { at: r.knF, a: r.snF },
    upN: { at: r.shN, a: r.upN },
    foN: { at: r.elbN, a: r.foN },
    upF: { at: r.shF, a: r.upF },
    foF: { at: r.elbF, a: r.foF },
    pel: { at: r.P, a: r.pelR },
  };

  // cadre serré de la figure, pour la finition
  const ext: V2[] = [r.hipN, r.hipF, r.knN, r.knF, r.ankN, r.ankF, r.elbN, r.elbF, r.wrN, r.wrF, r.gripN, r.gripF, onTorso(-34, -20), onTorso(44, -30)];
  const rad = (d: number) => (d * Math.PI) / 180;
  const tete = etendue(`tete|p|${appearance.hairStyle}|${appearance.beardStyle}|${appearance.accessory}|${helmId}`, dc, { x0: -60, y0: -118, x1: 66, y1: 0 }, (d) => drawHead(d, appearance, helmId), () => reunir(TETE_NUE, helmId ? cadreCasque(helmId, 'profil') : TETE_NUE));
  const teteN = m6(headLocal);
  for (const c of coins(tete, 0, 0)) ext.push(porte(teteN, c.x, c.y));
  if (model && weaponId) {
    if (holdsBow) ext.push(...coins(etendueArme(dc, weaponId), r.gripF.x, r.gripF.y, rad(rp.sF), wk));
    else if (fam === 'fist') ext.push(...coins(etendueArme(dc, weaponId), r.wrN.x, r.wrN.y, r.foN, 1.12), ...coins(etendueArme(dc, weaponId), r.wrF.x, r.wrF.y, r.foF, 1.12));
    else if (!dropped) ext.push(...coins(etendueArme(dc, weaponId), r.gripN.x, r.gripN.y, r.swR, wk));
    if (fam === 'twin') ext.push(...coins(etendueArme(dc, weaponId, true), r.gripF.x, r.gripF.y, rad(rp.aimF), wk));
  }
  if (dg.offhandId && dg.offhand) {
    const off = etendue(`mg|p|${dg.offhandId}`, dc, { x0: -44, y0: -56, x1: 44, y1: 56 }, (d) => dessineMainGauche(d, dg.offhandId!, 'profil', dg.offhand!), () => cadreMainGauche(dg.offhandId!, 'profil', dg.offhand!));
    if (place === 'main') ext.push(...(dg.offhand === 'blade' ? coins(off, r.gripF.x, r.gripF.y, rad(rp.aimF)) : coins(off, r.shieldPos.x, r.shieldPos.y, rad(rp.sF), 1.12)));
    else if (dg.offhand === 'quiver') for (const c of coins(off, -32, -40, -0.36, 1.12)) ext.push(onTorso(c.x, c.y));
    else if (place === 'dos') for (const c of coins(off, -31, -36, -0.2)) ext.push(onTorso(c.x, c.y));
  }
  const epaule = (gear.shoulders ?? null) as GearId | null;
  if (epaule) {
    const ep = etendue(`ep|p|${epaule}`, dc, { x0: -36, y0: -34, x1: 36, y1: 34 }, (d) => { dessineEpaule(d, epaule, 'profil', false); dessineEpaule(d, epaule, 'profil', true, true); }, () => cadreEpaule(epaule, 'profil'));
    ext.push(...coins(ep, r.shN.x, r.shN.y, lerp(r.torR, r.upN, 0.35), 1.14), ...coins(ep, r.shF.x, r.shF.y, lerp(r.torR, r.upF, 0.35), 1.12));
  }
  if (showCape || robe) ext.push(...(st.cloth?.flatMap((c) => [c[2], c[5]]) ?? []), { x: r.knN.x - 60, y: r.knN.y + 40 }, { x: r.knF.x + 30, y: r.knF.y + 40 });
  if (tails && st.tails) for (const c of st.tails) ext.push(c[c.length - 1]);
  const ew = ext.map(W);
  const mg = 16 * unit;
  const box = {
    x0: Math.min(...ew.map((p) => p.x)) - mg,
    y0: Math.min(...ew.map((p) => p.y)) - mg,
    x1: Math.max(...ew.map((p) => p.x)) + mg,
    y1: Math.max(...ew.map((p) => p.y), groundY - pose.y) + mg,
  };
  const dropAt = (() => {
    if (!dropped) return null;
    const u = clamp((ko - 0.2) / 0.55, 0, 1);
    const from = W(r.gripN);
    const x = lerp(from.x, pose.x + pose.facing * 74 * unit, E.out(u));
    const y = lerp(from.y, groundY - 2 * unit, u * u) - Math.sin(u * Math.PI) * 46 * unit;
    const a = lerp(r.swR, Math.PI * 2.5 + 0.06, E.out(u));
    return { x, y, a };
  })();
  if (dropAt) {
    const l = 170 * unit * wk;
    box.x0 = Math.min(box.x0, dropAt.x - l);
    box.x1 = Math.max(box.x1, dropAt.x + l);
    box.y0 = Math.min(box.y0, dropAt.y - l * 0.5);
    box.y1 = Math.max(box.y1, dropAt.y + 34 * unit);
  }

  const paint = (g: CanvasRenderingContext2D) => {
    dc.ctx = g;
    const cam = g.getTransform();
    const base = cam.multiply(toWorld);
    const tb = base.multiply(torsoM);
    const [ba, bb, bc, bd] = m6(base);
    const [be, bf] = [base.e, base.f];
    const [ta, tbb, tc, td, te, tf] = m6(tb);
    const root = () => g.setTransform(ba, bb, bc, bd, be, bf);
    const at2 = (pt: V2, a = 0) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      g.setTransform(ba * c + bc * s, bb * c + bd * s, bc * c - ba * s, bd * c - bb * s, ba * pt.x + bc * pt.y + be, bb * pt.x + bd * pt.y + bf);
    };
    const torsoAt = () => g.setTransform(ta, tbb, tc, td, te, tf);
    const limbW = () => g.scale(lw, 1);
    const poing = (far: boolean) => {
      const main = (d: DC) => {
        drawFist(d, far, wraps);
        if (gloves) mainGant(d, gloves, 'profil', far, far);
      };
      if (gloves && !mainFigee(gloves, 'profil', far)) main(dc);
      else bloc(dc, `poing|${look.cle}|${wraps}|${gloves ?? ''}|${far}`, () => reunir(POING, gloves ? cadreMain(gloves, 'profil', far) : POING) ?? POING, main);
    };
    g.lineJoin = 'round';
    g.lineCap = 'round';

    // 0. arme tombée au sol, derrière lui
    if (dropAt && model) {
      g.setTransform(cam);
      g.translate(dropAt.x, dropAt.y);
      g.scale(pose.facing * unit * wk, unit * wk);
      g.rotate(dropAt.a);
      model.draw(dc, weaponUpgradeTier);
    }
    // 1. cape, bouclier ou carquois dans le dos
    if (showCape && st.cloth) {
      root();
      drawClothCape(dc, st.cloth, capeRaw, hb?.capeBord ?? capeEp?.bord ?? null);
    }
    if (dg.offhand === 'quiver') {
      torsoAt();
      // dans le dos, assez en arrière pour qu'on voie le fût
      g.translate(-32, -40);
      g.rotate(-0.36);
      g.scale(1.12, 1.12);
      dessineMainGauche(dc, dg.offhandId!, 'profil', 'quiver');
    }
    if (place === 'dos' && dg.offhandId) {
      // sanglé dans le dos : il dépasse largement de la silhouette
      torsoAt();
      g.translate(-31, -36);
      g.rotate(-0.2);
      dessineMainGauche(dc, dg.offhandId, 'profil', 'shield');
    }
    // 2. jambe éloignée
    root();
    drawLeg(dc, bones.thF, bones.snF, r.ankF, (-rp.fFa * Math.PI) / 180, true, lw, cover, wear, pantsRaw, greaveRaw);
    if (greaveRaw && cover === 'bare') drawGreave(dc, bones.snF, true, lw, greaveRaw, greaveTrim);
    if (!robe && cover === 'bare' && style !== 'gladiator') drawShortFar(dc, bones.thF, lw, shortRaw(style, look), style === 'champion' ? RAW.gold : null);
    // 3. bras éloigné, d'un seul tenant, derrière le buste
    drawArm(dc, bones.upF, bones.foF, true, lw);
    if (sleeve) drawSleeve(dc, bones.upF, bones.foF, true, lw, sleeve);
    else if (hb?.haut) {
      at2(r.shF, r.upF);
      limbW();
      mancheHaute(dc, armorId!, true);
    }
    if (shoulders) {
      at2(r.shF, lerp(r.torR, r.upF, 0.35));
      g.scale(1.12, 1.12);
      dessineEpaule(dc, shoulders, 'profil', true, true);
    }
    // 4. jambe proche
    root();
    drawLeg(dc, bones.thN, bones.snN, r.ankN, (-rp.fNa * Math.PI) / 180, false, lw, cover, wear, pantsRaw, greaveRaw);
    if (greaveRaw && cover === 'bare') drawGreave(dc, bones.snN, false, lw, greaveRaw, greaveTrim);
    // 5. bassin
    if (robe) drawRobeSkirt(dc, bones.pel, [r.knN, r.knF], [r.ankN, r.ankF], { raw: robe.raw, trim: robe.bord, open: robe.forme === 'pans', sway: clamp(st.cape + st.speed / 900, -1, 1), wave: pose.capeWave });
    else if (hb?.bas?.forme === 'pteruges') drawPteruges(dc, bones.pel, r.thN, r.thF, st.tab, rawShade(hexOfRaw(hb.bas.raw), 0.72), hb.bas.raw, hb.bas.bord ?? RAW.brass);
    else {
      if (cover === 'pants') drawHips(dc, bones.pel, bones.thN, lw, pantsRaw);
      else if (style === 'gladiator' && !hb?.bas) drawPteruges(dc, bones.pel, r.thN, r.thF, st.tab, look.prim, RAW.leather, RAW.brass);
      else drawShorts(dc, bones.pel, bones.thN, lw, shortRaw(style, look), style === 'champion' ? RAW.gold : null);
      if (hb?.bas) {
        root();
        basProfil(dc, armorId!, bones.pel, r.thN, r.thF, st.tab);
      }
    }
    // 6. buste
    const bareChest = hb ? hb.peau : style === 'gladiator' || style === 'brawler';
    torsoAt();
    const echarpe = appearance.accessory === 'aura_scarf' ? look.sec : style === 'nomad' && !armorId ? look.prim : null;
    const buste = (d: DC) => {
      if (armorId) dosArmure(d, armorId, 'profil');
      drawNeckAndTraps(d, bareChest);
      if (armorId) {
        if (bareChest) drawBareTorso(d);
        busteArmure(d, armorId, 'profil');
      } else drawOutfitTorso(d, style);
      if (echarpe) drawScarf(d, echarpe);
    };
    if (armorId && !armureFigee(armorId)) buste(dc);
    else bloc(dc, `buste|${look.cle}|${style}|${armorId ?? ''}|${echarpe === look.sec}`, () => reunir(BUSTE, armorId ? cadreArmure(armorId) : BUSTE) ?? { x0: -90, y0: -130, x1: 90, y1: 60 }, buste);
    if (gear.amulet) dessineAmulette(dc, gear.amulet, 'profil', bw.torso);
    // 7. ceinture et ce qui y pend
    at2(r.P, r.pelR);
    g.translate(0, -3);
    g.scale(1.08 * bw.torso, 1.08);
    if (hb?.ceinture) ceintureArmure(dc, armorId!, 'profil');
    else drawBelt(dc, robe ? 'nomad' : style === 'gladiator' ? 'brawler' : style, st.tab);
    if (dg.offhand === 'trophy') {
      // sur la hanche arrière : ni le bras ni l'arme ne le cachent
      g.translate(-19, 1);
      g.rotate(0.12 + st.tab * 1.4);
      g.scale(1.14, 1.14);
      dessineMainGauche(dc, dg.offhandId!, 'profil', 'trophy');
    } else if (place === 'ceinture' && dg.offhandId) {
      if (dg.offhand === 'blade') {
        // dague au fourreau, en travers des reins
        g.translate(-15, -3);
        g.rotate(-2.2 + st.tab * 0.3);
        g.scale(0.92, 0.92);
        dessineMainGauche(dc, dg.offhandId, 'profil', 'blade');
      } else {
        // grimoire ou focus suspendu par une sangle
        g.translate(-13, 12);
        g.rotate(0.1 + st.tab * 0.8);
        g.scale(0.74, 0.74);
        dessineMainGauche(dc, dg.offhandId, 'profil', dg.offhand ?? 'shield');
      }
    }
    // 8. rubans
    if (tails && st.tails) {
      root();
      drawTails(dc, st, tails);
    }
    // 9. avant-bras éloigné devant le buste ; s'il n'est pas caché, il se raccorde sans trait au coude
    g.save();
    torsoAt();
    const e = base.transformPoint(new DOMPoint(r.elbF.x, r.elbF.y));
    const hidden = g.isPointInPath(B.torso, e.x, e.y);
    if (!hidden) {
      at2(r.elbF, r.foF);
      g.beginPath();
      g.rect(-70, -0.5, 140, 140);
      g.clip();
    }
    root();
    drawArm(dc, bones.upF, bones.foF, true, lw, 'fore');
    if (sleeve) drawSleeve(dc, bones.upF, bones.foF, true, lw, sleeve, 'fore');
    g.restore();
    at2(r.elbF, r.foF);
    limbW();
    if (bracer && !gloves && !sleeve) drawBracer(dc, true);
    if (gloves) manchetteGant(dc, gloves, 'profil', true, true);
    at2(r.wrF, r.foF);
    g.scale(1.12, 1.12);
    if (gantelets) drawFistWeapon(dc, gantelets, true);
    else poing(true);
    if (holdsBow) {
      at2(r.gripF, (rp.sF * Math.PI) / 180);
      g.scale(wk, wk);
      let pull: V2 | null = null;
      if (rp.draw > 0.05) {
        const d = rotv({ x: r.gripN.x - r.gripF.x, y: r.gripN.y - r.gripF.y }, (-rp.sF * Math.PI) / 180);
        pull = { x: Math.min(-8, d.x / wk), y: clamp(d.y / wk, -10, 10) };
      }
      drawBow(dc, weaponId!, pull);
    } else if (fam === 'twin' && model) {
      at2(r.gripF, (rp.aimF * Math.PI) / 180);
      g.scale(wkOff, wkOff);
      if (model.drawOff) model.drawOff(dc, weaponUpgradeTier);
      else model.draw(dc, weaponUpgradeTier);
    } else if (place === 'main' && dg.offhandId) {
      if (dg.offhand === 'blade') {
        at2(r.gripF, (rp.aimF * Math.PI) / 180);
        dessineMainGauche(dc, dg.offhandId, 'profil', 'blade', true);
      } else {
        at2(r.shieldPos, (rp.sF * Math.PI) / 180);
        g.scale(1.12, 1.12);
        dessineMainGauche(dc, dg.offhandId, 'profil', dg.offhand ?? 'shield');
      }
    }
    if ((pose.act === 'potion' || pose.act === 'use_item') && acting && q < 0.85) {
      at2(r.wrF, r.foF);
      g.translate(2, 22);
      shp(g, FLASK, dc.m(pose.act === 'potion' ? RAW.gemG : RAW.gemR), { d: 2, rim: 1.2, lw: 2 });
    }
    // 10. tête
    g.setTransform(base.multiply(headLocal));
    drawHead(dc, appearance, helmId);
    // 11. bras proche, d'un seul tenant
    root();
    drawArm(dc, bones.upN, bones.foN, false, lw);
    if (sleeve) drawSleeve(dc, bones.upN, bones.foN, false, lw, sleeve);
    else if (hb?.haut) {
      at2(r.shN, r.upN);
      limbW();
      mancheHaute(dc, armorId!, false);
    }
    if (shoulders || appearance.accessory === 'pauldron') {
      at2(r.shN, lerp(r.torR, r.upN, 0.35));
      g.scale(1.14, 1.14);
      dessineEpaule(dc, shoulders ?? 'epaulieres_legion', 'profil', false);
    }
    at2(r.elbN, r.foN);
    limbW();
    if (bracer && !gloves && !sleeve) drawBracer(dc, false);
    if (gloves) manchetteGant(dc, gloves, 'profil', false);
    // 12. arme
    if (model && !holdsBow && fam !== 'fist' && !thrown && !dropped) {
      at2(r.gripN, r.swR);
      g.scale(wk, wk);
      model.draw(dc, weaponUpgradeTier);
      if (pose.venomCoated) {
        for (let i = 0; i < 2; i++) {
          g.save();
          g.translate(i ? -3 : 3, model.tip * (0.35 + i * 0.25) + ((T / 1000) * 24 + i * 7) % 12);
          shp(g, DROP, dc.m(RAW.gemG), { d: 0, lw: 1.2, wo: 0 });
          g.restore();
        }
      }
      weaponSparkle(dc, weaponId, weaponUpgradeTier);
    }
    // 13. main proche
    at2(r.wrN, r.foN);
    g.scale(1.12, 1.12);
    if (gantelets) drawFistWeapon(dc, gantelets, false);
    else poing(false);
  };
  const marques = () => {
  dc.ctx = ctx;
  ctx.save();
  const base = ctx.getTransform().multiply(toWorld);
  // traînée : la course réelle de l'arme pendant les derniers instants du geste
  if (acting && po.A && rp.smear >= 0.5 && model && !holdsBow && !thrown && !flash) {
    const n = 20;
    const span = 0.066;
    const near: { t: V2; b: V2 }[] = [];
    const off: { t: V2; b: V2 }[] = [];
    for (let i = 0; i <= n; i++) {
      const qi = q - (span * i) / n;
      const p = sampleFrom(po.A, qi, po.guard);
      if (p.smear < 0.5) break;
      const ri = solve(p, twoHand ? 1 : 0, grip2);
      const flip = Math.cos(p.spin * TAU) / (spin || 1);
      const f = (pt: V2): V2 => ({ x: pt.x * (Math.abs(flip) > 4 ? 1 : flip), y: pt.y });
      const tip = fam === 'fist' ? 26 : model.tip * wk;
      near.push({ t: f(add(ri.gripN, rotv({ x: 0, y: tip }, fam === 'fist' ? ri.foN : ri.swR))), b: f(ri.gripN) });
      if (fam === 'twin') off.push({ t: f(add(ri.gripF, rotv({ x: 0, y: tip }, (p.aimF * Math.PI) / 180))), b: f(ri.gripF) });
    }
    ctx.setTransform(base);
    drawTrail(ctx, near, model.slash, 1);
    if (off.length) drawTrail(ctx, off, model.slash, 1);
  }

  // 14. états et marques de classe
  ctx.setTransform(base);
  const headTop = add(r.neck, rotv({ x: 4, y: -96 * HEAD_K }, r.headR));
  const tS = T / 1000;
  if (!flash && !isInkFlat() && pose.koAngle === 0) {
    if (pose.netted) {
      const net = new Path2D();
      for (let i = -3; i <= 4; i++) {
        net.moveTo(-40 + i * 16, -230);
        net.lineTo(-10 + i * 16, -10);
        net.moveTo(30 + i * 16, -230);
        net.lineTo(i * 16, -10);
      }
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(6, -120, 58, 118, 0, 0, TAU);
      ctx.clip();
      ink(ctx, net, 4, INK);
      ink(ctx, net, 2, dc.m(RAW.rope).b);
      ctx.restore();
    }
    if (pose.stunned) {
      for (let i = 0; i < 3; i++) {
        const a = tS * 3 + (i * TAU) / 3;
        ctx.save();
        ctx.translate(headTop.x + Math.cos(a) * 30, headTop.y + 6 + Math.sin(a) * 8);
        ctx.rotate(a);
        shp(ctx, STAR, { b: '#FFD84A', s: '#E0A21E', l: '#FFF6C8' }, { d: 0, lw: 1.6, wo: 0 });
        ctx.restore();
      }
    }
    if (pose.burning) {
      for (let i = 0; i < 3; i++) {
        const ph = (tS * 1.4 + i / 3) % 1;
        ctx.save();
        ctx.translate(-14 + i * 18 + Math.sin(tS * 3 + i) * 4, -60 - i * 30 - ph * 40);
        ctx.rotate(-Math.PI / 2);
        ctx.globalAlpha = 1 - ph * ph;
        drawFlame(ctx, 6 + (1 - ph) * 4, 16, tS * 20 + i);
        ctx.restore();
      }
    }
    if (pose.bleeding) {
      for (let i = 0; i < 2; i++) {
        const ph = (tS * 0.9 + i * 0.5) % 1;
        ctx.save();
        ctx.translate(-4 + i * 22, -150 + ph * 90);
        ctx.globalAlpha = 1 - ph;
        shp(ctx, DROP, { b: '#C62E22', s: '#8E1E16', l: '#F06A55' }, { d: 0, lw: 1.4, wo: 0 });
        ctx.restore();
      }
    }
    if (pose.poisoned) {
      for (let i = 0; i < 3; i++) {
        // le venin perle et coule le long du corps
        const ph = (tS * 0.8 + i / 3) % 1;
        const s = 1.05 - ph * 0.45;
        ctx.save();
        ctx.translate(-18 + i * 19, -138 + (i % 2) * 22 + ph * 84);
        ctx.scale(s, s);
        ctx.globalAlpha = ph > 0.8 ? (1 - ph) / 0.2 : 1;
        shp(ctx, DROP, { b: '#8FD14F', s: '#5E9A2E', l: '#D8F7A8' }, { d: 0, lw: 1.6, wo: 0 });
        ctx.restore();
      }
    }
    if (pose.frozen) {
      for (const [x, a, s] of [[-30, -0.4, 1], [-8, 0.1, 1.3], [16, -0.15, 0.9], [36, 0.45, 1.1]]) {
        ctx.save();
        ctx.translate(x, 2);
        ctx.rotate(a);
        ctx.scale(s, s);
        shp(ctx, SHARD, { b: '#BFE8FA', s: '#7FB8DA', l: '#FFFFFF' }, { d: 1.5, lw: 1.6 });
        ctx.restore();
      }
    }
    if ((pose.manaShieldHp ?? 0) > 0) {
      // Barrière de mana : des éclats de glace en rempart devant lui, sans l'enfermer dans une bulle.
      const bob = Math.sin(tS * 2.2);
      for (const [k, f, dy] of [[0, 0.5, 0], [1, 0.36, -4], [2, 0.42, 3]] as const) {
        ctx.save();
        ctx.translate(bob * (1.5 + k), dy * bob * 0.6);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke(BARRIER[k]);
        ctx.globalAlpha = f;
        ctx.fillStyle = '#8FDBFF';
        ctx.fill(BARRIER[k]);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#D8F3FF';
        ctx.stroke(BARRIER_FACETS[k]);
        ctx.restore();
      }
    }
    const ch = pose.classCharges ?? 0;
    // Charges de classe : affichées par le HUD (pastilles), plus de boules en orbite autour du corps.
    if (pose.furieAura > 0.05 || (pose.classId === 'berserker' && ch >= 3)) {
      // marque de colère de BD près de la tête
      const k = 0.85 + Math.sin(tS * 9) * 0.15;
      const hp = add(r.neck, rotv({ x: -22, y: -76 }, r.headR));
      ctx.save();
      ctx.translate(hp.x, hp.y);
      ctx.scale(k * 1.3, k * 1.3);
      ink(ctx, ANGER, 5, INK);
      ink(ctx, ANGER, 2.6, '#E5432B');
      ctx.restore();
    }
  }
  ctx.restore();
  };
  // au repos : ni geste, ni réaction, ni fondu, ni course ; à terre, une fois couché
  const calme = !acting && !po.react && !st.from && st.speed < 24 && (ko === 0 ? pose.expression !== 'victory' : ko >= 1);
  drawFinished(ctx, { unit, groundY, box, pied: { x: pose.x, y: groundY - pose.y }, cast: 1 - clamp(air / 260, 0, 0.7), ghost: pose.ghost, teinte, repos: calme ? pose : null }, paint, marques);
  pose.ghost = null;
}

const BARRIER = [
  new Path2D('M74 -176 L96 -146 L100 -92 L84 -52 L72 -84 L70 -140 Z'),
  new Path2D('M62 -222 L84 -206 L90 -164 L70 -184 Z'),
  new Path2D('M72 -46 L92 -58 L88 -20 L68 -8 Z'),
];
const BARRIER_FACETS = [
  new Path2D('M74 -176 L83 -140 L85 -90 L84 -52 M83 -140 L96 -146 M85 -90 L100 -92'),
  new Path2D('M62 -222 L78 -198 L90 -164'),
  new Path2D('M72 -46 L80 -34 L68 -8 M80 -34 L92 -58'),
];
const shortRaw = (style: BruteAppearance['outfitStyle'], look: Look): MatRaw => (style === 'brawler' ? look.sec : rawShade(hexOfRaw(look.prim), 0.7));

let SHADOW = 'rgba(80,45,20,.32)';
export function setInkShadow(col: string) {
  SHADOW = col;
}
function shadowColor() {
  return SHADOW;
}
export type { Mat };
