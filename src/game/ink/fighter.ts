// Le combattant au style encré : squelette, pose de l'action en cours, tenue, équipement, états.
import { WEAPONS } from '../catalog';
import type { BruteAppearance, EquippedGear, GearId, WeaponId } from '../types';
import {
  armorExtras,
  drawAmulet,
  drawArmorTorso,
  drawGloveCuff,
  drawGloveHand,
  drawPauldron,
  drawnGear,
  drawQuiver,
  drawShield,
  drawSkirtTrim,
  drawTrophy,
  gearAccent,
  shieldFam,
} from './gear';
import {
  B,
  buildW,
  drawBelt,
  drawBoot,
  drawCape,
  drawFist,
  drawForearm,
  drawNeck,
  drawOutfitTorso,
  drawPelvisWear,
  drawScarf,
  drawShin,
  drawThigh,
  drawUpperArm,
  hexOfRaw,
  legWear,
} from './body';
import { add, circ, clamp, E, ink, INK, lerp, Mat, MatRaw, mixRgb, P, rotv, shp, solid, TAU, V2 } from './core';
import type { DC, Look } from './dc';
import { drawHead, tailsFor, TailSpec } from './head';
import { grade, RAW, rawOf, toHex, Variant } from './palette';
import type { FighterPose, GearCraftVisuals } from './pose';
import { animFor, Face, GUARD, idleOverlay, KO, mixPose, REACT, REACT_DUR, RigPose, runOverlay, sample, solve, VICTORY, warp } from './rig';
import { drawBow, drawTitanGauntlet, MODELS, modelKey, modelOf, weaponAccent, weaponSparkle } from './weapons';

/** Facteur entre les unités du dessin et celles du monde du jeu (taille d'origine conservée). */
export const INK_K = 0.453;

/* ---------- état propre à chaque pose (physique légère, réactions, traînée) ---------- */
interface Chain {
  x: number;
  y: number;
  px: number;
  py: number;
}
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
  tails: Chain[][] | null;
  tailKey: string;
  hist: { b: V2; t: V2 }[];
  tipWorld: V2 | null;
  headWorld: V2 | null;
  chestWorld: V2 | null;
  lastExpr: string;
  exprAt: number;
  seed: number;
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
      hist: [],
      tipWorld: null,
      headWorld: null,
      chestWorld: null,
      lastExpr: pose.expression,
      exprAt: pose.breath,
      seed: Math.random() * 1000,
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
    build: a.build,
  };
  LOOKS.set(a, { key, look });
  return look;
}

const FACE_OF: Record<string, Face> = { idle: 'calm', fierce: 'fierce', hurt: 'hurt', dodge: 'dodge', victory: 'victory', ko: 'ko' };
const RAISED_FB: Partial<RigPose> = { bx: -6, by: 9, tor: -12, head: -8, shN: 160, elN: 30, aim: -40, shF: 70, elF: 30 };
const LOW_FB: Partial<RigPose> = { bx: 8, by: 6, tor: 20, head: 6, shN: 70, elN: 10, aim: 120, shF: 20, elF: 60 };
const GUARD_UP: Partial<RigPose> = { bx: -2, by: 8, tor: 2, head: -6, shN: 60, elN: 70, aim: 10, shF: 74, elF: 16, sF: 18, fNx: -38, fFx: 36 };

/** Pose du squelette à partir de la pose du jeu. */
function rigPoseFor(pose: FighterPose, st: State, fam: ReturnType<typeof famOf>, hasShield: boolean): { rp: RigPose; acting: boolean; at: number; q: number } {
  const T = (pose.breath / 3.8) * 1000;
  let rp: RigPose;
  let acting = false;
  let at = 0;
  let q = 0;
  const A = pose.act ? animFor(pose.act, fam, pose.classId, pose.actVar) : null;
  if (pose.koAngle !== 0) {
    const k = clamp(pose.koAngle / (Math.PI / 2), 0, 1);
    rp = mixPose(GUARD, KO, E.out(k));
  } else if (A && pose.actP !== undefined && pose.actP < 1) {
    acting = true;
    at = A.at;
    q = warp(pose.actP, A.A.imp, A.at);
    rp = sample(A.A, q);
    const w = 1 - Math.min(1, q / 0.12, (1 - q) / 0.16);
    idleOverlay(rp, T, clamp(w, 0, 1));
  } else {
    // pose libre (écrans hors combat, retour au repos) : on suit armSwing et bodyLean
    const a = pose.armSwing;
    const base: RigPose = { ...GUARD };
    if (pose.expression === 'victory') Object.assign(base, VICTORY);
    else if (pose.guardActive && hasShield) Object.assign(base, GUARD_UP);
    rp = base;
    if (pose.expression !== 'victory') {
      if (a < -0.4) rp = mixPose(base, { ...base, ...RAISED_FB }, clamp((-0.4 - a) / 2.1, 0, 1));
      else if (a > -0.3) rp = mixPose(base, { ...base, ...LOW_FB }, clamp((a + 0.3) / 1.3, 0, 1));
    }
    const lean = clamp(pose.bodyLean, -0.6, 0.6);
    rp.tor += lean * 40;
    rp.bx += lean * 10;
    idleOverlay(rp, T, 1);
  }
  // réaction au coup reçu
  if (pose.react && pose.reactAt !== undefined) {
    const e = (pose.breath - pose.reactAt) / 3.8;
    const dur = REACT_DUR[pose.react];
    if (e >= 0 && e < dur) {
      const u = e / dur;
      const rr = sample(REACT[pose.react], u);
      rp = mixPose(rp, rr, 1 - E.in(u));
    }
  }
  // course : d'après la vitesse réelle du personnage
  if (st.speed > 30 && pose.koAngle === 0) runOverlay(rp, st.phase, clamp((st.speed - 30) / 420, 0, 1) * (acting ? 0.85 : 1));
  return { rp, acting, at, q };
}
function famOf(weaponId: WeaponId | null | undefined) {
  const m = modelOf(weaponId);
  return m ? m.fam : 'fist';
}

/* ---------- physique légère ---------- */
function physics(st: State, pose: FighterPose, dt: number, headX: number, tails: TailSpec | null, headM: DOMMatrix, unit: number) {
  if (dt <= 0) return;
  // vitesse et cycle de course (unités du monde)
  const dx = pose.x - st.prevX;
  st.prevX = pose.x;
  const v = Math.abs(dx) / dt;
  st.speed = lerp(st.speed, Math.min(1400, v), Math.min(1, dt * 14));
  st.phase += Math.sign(dx * pose.facing || 1) * Math.abs(dx) * 0.085;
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
  // rubans : chaînes de Verlet dans le repère du personnage (unités du dessin)
  if (!tails) {
    st.tails = null;
    return;
  }
  const key = JSON.stringify(tails.a);
  const anchors = tails.a.map(([x, y]) => headM.transformPoint(new DOMPoint(x, y)));
  const spec = tails.spec ?? [{ n: 5, seg: 8.5 }, { n: 4, seg: 8 }];
  if (!st.tails || st.tailKey !== key) {
    st.tailKey = key;
    st.tails = spec.map((sp, k) =>
      Array.from({ length: sp.n }, (_, i) => {
        const x = anchors[k].x - i * sp.seg * 0.8;
        const y = anchors[k].y + i * sp.seg * 0.6;
        return { x, y, px: x, py: y };
      })
    );
  }
  // le personnage se déplace : les rubans traînent derrière
  const shift = (dx / unit) * pose.facing;
  const steps = Math.max(1, Math.ceil((dt * 1000) / 8));
  const h = dt / steps;
  const t = pose.breath / 3.8;
  st.tails.forEach((ch, k) => {
    for (let i = 1; i < ch.length; i++) {
      ch[i].x -= shift;
      ch[i].px -= shift;
    }
    const sp = spec[k];
    for (let s = 0; s < steps; s++) {
      ch[0].x = anchors[k].x;
      ch[0].y = anchors[k].y;
      ch[0].px = ch[0].x;
      ch[0].py = ch[0].y;
      for (let i = 1; i < ch.length; i++) {
        const q = ch[i];
        const vx = (q.x - q.px) * 0.94;
        const vy = (q.y - q.py) * 0.94;
        q.px = q.x;
        q.py = q.y;
        const wv = 170 * Math.sin(t * 11 + i * 1.3 + k * 2);
        q.x += vx - 380 * h * h;
        q.y += vy + (520 + wv) * h * h;
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 1; i < ch.length; i++) {
          const a = ch[i - 1];
          const b = ch[i];
          const ddx = b.x - a.x;
          const ddy = b.y - a.y;
          const dd = Math.hypot(ddx, ddy) || 1;
          const diff = (dd - sp.seg) / dd;
          if (i === 1) {
            b.x -= ddx * diff;
            b.y -= ddy * diff;
          } else {
            a.x += ddx * diff * 0.5;
            a.y += ddy * diff * 0.5;
            b.x -= ddx * diff * 0.5;
            b.y -= ddy * diff * 0.5;
          }
        }
      }
    }
  });
}
function drawTails(dc: DC, st: State, spec: TailSpec) {
  if (!st.tails) return;
  const ctx = dc.ctx;
  const raw: MatRaw = spec.mat === 'band' ? rawOf('#D23B2C') : spec.mat === 'prim' ? dc.look.prim : spec.mat === 'sec' ? dc.look.sec : RAW[spec.mat];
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

/* ---------- le combattant ---------- */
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
  const key = modelKey(weaponId);
  const dg = drawnGear(equippedGear);
  const gear = dg.gear;
  const helmId = (gear.helm ?? null) as GearId | null;
  const armorId = (gear.armor ?? null) as GearId | null;
  const shieldId = (gear.shield ?? null) as GearId | null;
  const twoHand = !!model?.twoHand;
  const holdsBow = fam === 'bow';
  const shieldInHand = !!shieldId && !twoHand && !holdsBow && fam !== 'twin' && fam !== 'fist';
  const shieldOnBack = !!shieldId && !shieldInHand;
  const bw = buildW(appearance.build);
  const ex = armorExtras(armorId);
  const showCape = !!ex.cape || appearance.accessory === 'cape';
  const capeRaw = ex.cape ?? look.sec;

  const { rp, acting, at, q } = rigPoseFor(pose, st, fam, shieldInHand);
  // visage
  const animFace = rp.face;
  let face: Face = FACE_OF[pose.expression] ?? 'calm';
  if (acting && animFace !== 'calm') face = animFace;
  if (pose.react && pose.reactAt !== undefined && (pose.breath - pose.reactAt) / 3.8 < REACT_DUR[pose.react] * 0.7) face = pose.react === 'hit' ? 'hurt' : pose.react === 'dodge' ? 'dodge' : 'fierce';
  if (pose.koAngle !== 0) face = 'ko';
  const T = (pose.breath / 3.8) * 1000 + st.seed;
  const blink = (face === 'calm' || face === 'fierce') && T % 3700 < 120;

  const r = solve(rp, twoHand ? 1 : 0, model?.grip2 ?? 18);
  // variantes de matière
  const flash = clamp((pose.hitFlash - 0.3) / 0.5, 0, 1);
  const soot = pose.sootAt !== undefined ? clamp(1 - (pose.breath - pose.sootAt) / 3.8 / 1.7, 0, 1) : 0;
  const frost = pose.frozen ? 0.6 : 0;
  const v: Variant = { flash, soot, frost };
  const vf: Variant = { far: true, flash, soot, frost };
  const dc: DC = {
    ctx,
    m: (raw) => grade(raw, v),
    mf: (raw) => grade(raw, vf),
    t: T / 1000,
    face,
    blink,
    crest: st.crest,
    flash: flash > 0.5,
    look,
  };

  // repère du personnage
  const unit = scale * INK_K;
  const arcFloat = pose.classId === 'arcaniste' && pose.koAngle === 0 ? Math.sin(pose.breath * 1.2) * 3 + 4 : 0;
  const world = new DOMMatrix()
    .translate(pose.x, groundY - pose.y - arcFloat)
    .scale(pose.facing * pose.scaleX * unit, pose.scaleY * unit)
    .rotate((-pose.koAngle * 180) / Math.PI)
    .translate(rp.rx, rp.ry);
  const spin = rp.spin ? Math.cos(rp.spin * TAU) : 1;
  const rootLocal = new DOMMatrix().scale((Math.abs(spin) < 0.25 ? 0.25 * Math.sign(spin || 1) : spin) * rp.sx, rp.sy);
  const toWorld = world.multiply(rootLocal);

  // ombre au sol
  ctx.save();
  const shrink = Math.max(0.38, 1 - pose.y / 210);
  ctx.fillStyle = shadowColor();
  ctx.globalAlpha = Math.max(0.35, shrink);
  ctx.beginPath();
  const footMid = toWorld.transformPoint(new DOMPoint((rp.fNx + rp.fFx) / 2, 0));
  ctx.ellipse(footMid.x, groundY + 2, 44 * unit * 1.28 * bw.torso * shrink, 9 * unit * 1.28 * shrink, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const cam = ctx.getTransform();
  const base = cam.multiply(toWorld);
  const at2 = (pt: V2, a?: number) => {
    ctx.setTransform(base);
    ctx.translate(pt.x, pt.y);
    if (a) ctx.rotate(a);
  };
  const torsoAt = () => {
    at2(r.T, r.torR);
    ctx.translate(5, 0);
    ctx.scale(bw.torso, 1);
    ctx.translate(-5, 0);
  };
  const limbW = () => ctx.scale(bw.limb, 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // tête (repère) pour la physique et les rubans
  const headM = toWorld.translate(r.neck.x, r.neck.y).rotate((r.headR * 180) / Math.PI);
  const headLocal = new DOMMatrix().translate(r.neck.x, r.neck.y).rotate((r.headR * 180) / Math.PI);
  const tails = tailsFor(appearance, helmId);
  physics(st, pose, dt, headM.transformPoint(new DOMPoint(8, -80)).x, tails, headLocal, unit);
  dc.crest = st.crest;

  // repères utiles aux effets (monde)
  st.headWorld = headM.transformPoint(new DOMPoint(6, -86));
  const chestL = add(r.T, rotv({ x: 10, y: -40 }, r.torR));
  st.chestWorld = toWorld.transformPoint(new DOMPoint(chestL.x, chestL.y));

  const wear = legWear(appearance.outfitStyle);
  const pantsRaw = rawOf(hexOfRaw(look.prim));
  const sleeve = ex.sleeve;
  const gloves = (gear.gloves ?? null) as GearId | null;
  const shoulders = (gear.shoulders ?? null) as GearId | null;
  const bracer = appearance.outfitStyle !== 'brawler';
  const wraps = appearance.outfitStyle === 'brawler';
  const titan = key === 'gantelets_titan';

  // 0. cape, derrière tout
  if (showCape && pose.koAngle < 1.2) {
    torsoAt();
    drawCape(dc, capeRaw, clamp(st.cape + Math.sin(pose.capeWave * 0.5) * 0.15 + Math.min(1, st.speed / 800) * 0.6, -1, 1), pose.capeWave, ex.capeTrim ?? undefined);
  }
  // 0 bis. carquois dans le dos
  if (dg.offhand === 'quiver' && pose.koAngle < 1.2) {
    torsoAt();
    ctx.translate(-14, -40);
    ctx.rotate(-0.42);
    drawQuiver(dc, dg.offhandId);
  }
  // 1. jambe éloignée
  at2(r.hipF, r.thF);
  limbW();
  drawThigh(dc, true, wear, pantsRaw);
  at2(r.knF, r.snF);
  limbW();
  drawShin(dc, true, wear, pantsRaw);
  at2(r.ankF, (-rp.fFa * Math.PI) / 180);
  drawBoot(dc, true);
  // 2. bras éloigné (haut)
  at2(r.shF, r.upF);
  limbW();
  drawUpperArm(dc, true, sleeve);
  if (shoulders) {
    at2(r.shF, lerp(r.torR, r.upF, 0.35));
    drawPauldron(dc, shoulders, true);
  }
  // 3. bouclier dans le dos (arme à deux mains, arc)
  if (shieldOnBack && shieldId && shieldFam(shieldId) !== 'focus' && shieldFam(shieldId) !== 'book') {
    torsoAt();
    ctx.translate(-22, -34);
    ctx.rotate(-0.25);
    ctx.scale(0.82, 0.82);
    drawShield(dc, shieldId);
  }
  // 4. jambe proche
  at2(r.hipN, r.thN);
  limbW();
  drawThigh(dc, false, wear, pantsRaw);
  at2(r.knN, r.snN);
  limbW();
  drawShin(dc, false, wear, pantsRaw);
  at2(r.ankN, (-rp.fNa * Math.PI) / 180);
  drawBoot(dc, false);
  // 5. bassin
  at2(r.P, r.pelR);
  drawPelvisWear(dc, appearance.outfitStyle, ex.skirt);
  if (armorId && ex.skirt) drawSkirtTrim(dc, armorId);
  // 6. buste
  torsoAt();
  drawNeck(dc);
  if (armorId) drawArmorTorso(dc, armorId);
  else drawOutfitTorso(dc, appearance.outfitStyle);
  if (appearance.accessory === 'aura_scarf' || (appearance.outfitStyle === 'nomad' && !armorId)) drawScarf(dc, appearance.accessory === 'aura_scarf' ? look.sec : look.prim);
  if (gear.amulet && !dc.flash) drawAmulet(dc, gear.amulet as GearId);
  // 7. ceinture
  at2(r.P, r.pelR);
  drawBelt(dc, ex.skirt ? 'nomad' : appearance.outfitStyle, st.tab);
  if (dg.offhand === 'trophy') {
    ctx.translate(-8, -2);
    ctx.rotate(st.tab * 1.4);
    drawTrophy(dc, dg.offhandId);
  }
  // 8. rubans
  if (tails && st.tails) {
    ctx.setTransform(base);
    drawTails(dc, st, tails);
  }
  // 9. avant-bras éloigné, main, bouclier, arc, seconde lame
  at2(r.elbF, r.foF);
  limbW();
  drawForearm(dc, true, sleeve, bracer && !gloves);
  if (gloves) drawGloveCuff(dc, gloves, true);
  at2(r.wrF, r.foF);
  if (titan) drawTitanGauntlet(dc, true);
  else {
    drawFist(dc, true, wraps);
    if (gloves) drawGloveHand(dc, gloves, true);
  }
  const accent = weaponAccent(weaponId);
  if (holdsBow) {
    at2(r.gripF, (rp.sF * Math.PI) / 180);
    let pull: V2 | null = null;
    if (rp.draw > 0.25) {
      const d = rotv({ x: r.gripN.x - r.gripF.x, y: r.gripN.y - r.gripF.y }, (-rp.sF * Math.PI) / 180);
      pull = { x: Math.min(-8, d.x), y: clamp(d.y, -10, 10) };
    }
    drawBow(dc, key, accent, pull);
  } else if (fam === 'twin' && model) {
    at2(r.gripF, (rp.aimF * Math.PI) / 180);
    model.draw(dc, accent, weaponUpgradeTier);
  } else if (dg.offhand === 'blade' && !twoHand && !holdsBow) {
    at2(r.gripF, (rp.aimF * Math.PI) / 180);
    ctx.scale(0.82, 0.82);
    MODELS.couteau.draw(dc, gearAccent(dg.offhandId), 0);
  } else if (shieldInHand && shieldId) {
    at2(r.shieldPos, (rp.sF * Math.PI) / 180);
    drawShield(dc, shieldId);
  } else if (shieldId && (shieldFam(shieldId) === 'focus' || shieldFam(shieldId) === 'book') && !twoHand) {
    at2(r.shieldPos, (rp.sF * Math.PI) / 180);
    drawShield(dc, shieldId);
  }
  if ((pose.act === 'potion' || pose.act === 'use_item') && acting && q < 0.85 && !dc.flash) {
    at2(r.wrF, r.foF);
    ctx.translate(2, 22);
    shp(ctx, FLASK, dc.m(pose.act === 'potion' ? RAW.gemG : RAW.gemR), { d: 2, rim: 1.2, lw: 2 });
  }
  // 10. tête
  at2(r.neck, r.headR);
  drawHead(dc, appearance, helmId);
  // 11. bras proche
  at2(r.shN, r.upN);
  limbW();
  drawUpperArm(dc, false, sleeve);
  if (shoulders) {
    at2(r.shN, lerp(r.torR, r.upN, 0.35));
    drawPauldron(dc, shoulders, false);
  } else if (appearance.accessory === 'pauldron') {
    at2(r.shN, lerp(r.torR, r.upN, 0.35));
    drawPauldron(dc, 'epaulieres_legion' as GearId, false);
  }
  at2(r.elbN, r.foN);
  limbW();
  drawForearm(dc, false, sleeve, bracer && !gloves);
  if (gloves) drawGloveCuff(dc, gloves, false);
  // 12. arme (traînée puis arme)
  const thrown = pose.act === 'throw' && acting && q >= at && q < 0.92;
  const tipL = model ? add(r.gripN, rotv({ x: 0, y: model.tip }, r.swR)) : r.wrN;
  const baseL = model ? add(r.gripN, rotv({ x: 0, y: -14 }, r.swR)) : r.wrN;
  st.hist.push({ b: baseL, t: tipL });
  if (st.hist.length > 3) st.hist.shift();
  const tipSrc = holdsBow ? r.gripF : tipL;
  const tw = toWorld.transformPoint(new DOMPoint(tipSrc.x, tipSrc.y));
  st.tipWorld = { x: tw.x, y: tw.y };
  if (model && !holdsBow && fam !== 'fist' && !thrown) {
    if (rp.smear >= 0.5 && st.hist.length >= 3 && !dc.flash) {
      const [h0, h1, h2] = st.hist;
      const sm = new Path2D();
      sm.moveTo(h0.b.x, h0.b.y);
      sm.lineTo(h0.t.x, h0.t.y);
      sm.quadraticCurveTo(h1.t.x, h1.t.y, h2.t.x, h2.t.y);
      sm.lineTo(h2.b.x, h2.b.y);
      sm.quadraticCurveTo(h1.b.x, h1.b.y, h0.b.x, h0.b.y);
      sm.closePath();
      ctx.setTransform(base);
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.stroke(sm);
      ctx.fillStyle = dc.m(RAW.steel).l;
      ctx.fill(sm);
    }
    at2(r.gripN, r.swR);
    model.draw(dc, accent, weaponUpgradeTier);
    if (pose.venomCoated && !dc.flash) {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(i ? -3 : 3, model.tip * (0.35 + i * 0.25) + ((T / 1000) * 24 + i * 7) % 12);
        shp(ctx, DROP, dc.m(RAW.gemG), { d: 0, lw: 1.2, wo: 0 });
        ctx.restore();
      }
    }
    weaponSparkle(dc, weaponId, weaponUpgradeTier);
  }
  // 13. main proche
  at2(r.wrN, r.foN);
  if (titan) drawTitanGauntlet(dc, false);
  else {
    drawFist(dc, false, wraps);
    if (gloves) drawGloveHand(dc, gloves, false);
  }

  // 14. états et marques de classe
  ctx.setTransform(base);
  const headTop = add(r.neck, rotv({ x: 4, y: -96 }, r.headR));
  const tS = T / 1000;
  if (!dc.flash && pose.koAngle === 0) {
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
        const ph = (tS * 0.8 + i / 3) % 1;
        ctx.save();
        ctx.translate(-20 + i * 20 + Math.sin(tS * 2 + i) * 5, -70 - ph * 120);
        ctx.globalAlpha = 1 - ph;
        shp(ctx, circ(0, 0, 4 + i), { b: '#8FD14F', s: '#5E9A2E', l: '#D8F7A8' }, { d: 1, lw: 1.4, wo: 0 });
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
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(6, -120, 74, 126, 0, 0, TAU);
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#7DD3FC';
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#8FDBFF';
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = tS * 0.8 + (i * TAU) / 8;
        const x = 6 + Math.cos(a) * 74;
        const y = -120 + Math.sin(a) * 126;
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, TAU);
        ctx.fillStyle = '#E8F8FF';
        ctx.fill();
      }
      ctx.restore();
    }
    const ch = pose.classCharges ?? 0;
    // Charges de classe : affichées par le HUD (pastilles), plus de boules en orbite autour du corps.
    if ((pose.hunterMarks ?? 0) > 0) {
      ctx.save();
      ctx.translate(headTop.x, headTop.y - 34 + Math.sin(tS * 4) * 3);
      ctx.rotate(tS * 0.8);
      const ret = new Path2D();
      ret.arc(0, 0, 16, 0, TAU);
      ret.moveTo(-24, 0);
      ret.lineTo(-10, 0);
      ret.moveTo(10, 0);
      ret.lineTo(24, 0);
      ret.moveTo(0, -24);
      ret.lineTo(0, -10);
      ret.moveTo(0, 10);
      ret.lineTo(0, 24);
      ink(ctx, ret, 6, INK);
      ink(ctx, ret, 2.8, '#3FBF6A');
      ctx.restore();
    }
    if (pose.furieAura > 0.05 || (pose.classId === 'berserker' && ch >= 3)) {
      // marque de colère de BD près de la tête
      const k = 0.85 + Math.sin(tS * 9) * 0.15;
      const hp = add(r.neck, rotv({ x: -16, y: -78 }, r.headR));
      ctx.save();
      ctx.translate(hp.x, hp.y);
      ctx.scale(k * 1.3, k * 1.3);
      ink(ctx, ANGER, 5, INK);
      ink(ctx, ANGER, 2.6, '#E5432B');
      ctx.restore();
    }
  }
  ctx.restore();
}

let SHADOW = 'rgba(80,45,20,.32)';
export function setInkShadow(col: string) {
  SHADOW = col;
}
function shadowColor() {
  return SHADOW;
}
export type { Mat };
