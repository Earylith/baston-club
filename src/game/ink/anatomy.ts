// Anatomie du combattant de profil : membres d'un seul tenant (os supérieur, articulation et os inférieur fondus
// dans un même contour), masses musculaires, pieds chaussés selon la tenue, bas de tenue qui suit les jambes.
// Repères : chaque os part de son articulation (0,0) et descend vers +y ; +x est l'avant du corps.
import type { OutfitStyle } from '../types';
import { circ, ink, INK, INK_SOFT, lerp, Mat, MatRaw, P, shp, ShpOpts, smoothThrough, solid, V2 } from './core';
import { bloc, numero } from './calque';
import type { DC } from './dc';
import { RAW } from './palette';

/** Position d'un os à l'écran du personnage : articulation et rotation (radians), largeur relative. */
export interface Bone {
  at: V2;
  a: number;
}
export const boneM = (b: Bone, w = 1): DOMMatrix => {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  return new DOMMatrix([c * w, s * w, -s, c, b.at.x, b.at.y]);
};

/* ================= Masses ================= */
const S = {
  /* bras (40) */
  upperArm: P('M-12.6 -2 C-14.6 -15.5 13 -17.5 14.4 -3 C15.6 4 12.8 9.4 12.6 13.4 C15 20 13 31 9 40 C7 46 -6.6 46.4 -8.2 40.6 C-9.8 35 -14 25 -13.8 15 C-13.6 9 -12.9 4 -12.6 -2 Z'),
  elbow: circ(0, 0, 9.4),
  forearm: P('M-8.8 -4.6 C-9.4 -11.4 9 -12 10 -5 C13.8 3 12.6 13 9.2 22 C7.4 27.4 6.4 31 6.4 36.4 C4 40.6 -4.6 40.6 -6 36.4 C-6.4 30 -8.8 24 -11 16 C-12.8 8 -11 1 -8.8 -4.6 Z'),
  deltShade: P('M12.8 11.6 C7 17.8 -4.6 18.2 -13.6 10.4 L-13.8 15.6 C-6 23 6 22.4 13 15.4 Z'),
  triShade: P('M-14.4 13 C-9.4 20 -7.6 30 -8 42 L-15.4 42 Z'),
  bicLine: P('M3.2 21 C6.6 25.4 7.4 31 5.2 36.6'),
  deltLine: P('M12.6 11.4 C7 17 -3 17.6 -10.4 12.2'),
  foreShade: P('M-13 4 C-7.6 10 -5.6 20 -5.8 38 L-13 38 Z'),
  foreLine: P('M8.6 1.4 C6.2 9 3.2 16.4 2.8 25'),
  tendons: P('M-1.8 28.6 L-1.4 35 M1.8 29.4 L2.2 35'),
  sleeveUp: P('M-15.4 -4 C-17 -18 16 -19.4 17 -4.6 C18.6 8 17.6 24 15.4 41 C12 47 -11 47 -13.6 41 C-16 28 -17 10 -15.4 -4 Z'),
  sleeveFo: P('M-13.4 -4 C-14 -13 14 -13 15 -4 C18 8 19.4 19 20 29 C10 35 -10 35 -18.6 29 C-16.8 19 -15.4 8 -13.4 -4 Z'),
  sleeveCuff: P('M-18.4 24.6 C-9 30 10 30 19.8 24.4 L20 31 C10 36.6 -10 36.6 -18.6 31 Z'),
  sleeveNarrow: P('M-11.8 -5 C-12.6 -13.4 12.2 -13.4 13 -5 C15.6 5 14.4 17 12 29 C11.4 33 10.8 35 10.6 37 C5 40.4 -6 40.4 -9.8 37 C-10.4 30 -13.4 18 -14 10 C-14.2 4 -13 0 -11.8 -5 Z'),
  sleeveNarrowCuff: P('M-10.8 29.6 C-5 32.8 6 32.8 12 28.8 L10.6 37 C5 40.4 -6 40.4 -9.8 37 Z'),
  sleeveFold: P('M-9 32 C-3 36 5 36 11 31 M12 4 C13 14 12 22 9 28'),
  sleeveFold2: P('M4 -4 C9 2 11 12 10 20 M-10 6 C-8 14 -9 20 -12 25'),
  /* jambe (52 + 50) */
  thigh: P('M-14.8 -6 C-15.4 -17.4 15.4 -18.4 17 -6 C20.4 8 19 24 13 38 C11.4 43 10.9 47 10.9 52 C8.4 59.6 -7.8 59.6 -9.8 52 C-10.4 46 -14.2 36 -16.4 22 C-17.8 11 -16 2 -14.8 -6 Z'),
  knee: circ(0.4, 0, 10.8),
  shin: P('M-9.8 -4 C-10.4 -12.4 10.2 -12.4 10.9 -4 C12 6 10.6 20 8.2 34 C7.4 40 6.9 45 7.1 51 C4.8 56 -5.2 56 -6.4 51 C-6.8 45 -8.6 38 -12 30 C-17 19 -15.4 4 -9.8 -4 Z'),
  hamShade: P('M-18 2 C-9.6 12 -7.4 30 -8.4 54 L-18 54 Z'),
  quadLine: P('M2 6 C5.6 18 5.8 30 3 41 M12.4 35 C9.4 41.6 5.8 44 1.4 43.4'),
  hamLine: P('M-9.4 14 C-7.4 26 -7 36 -8 45'),
  kneeCap: P('M4.4 -8.4 C10.6 -7.2 12 1.6 6.4 7.4 M-0.6 -4.4 C1.6 -6.6 3.6 -6.4 5.2 -4.8'),
  calfShade: P('M-17 0 C-8.4 10 -8.2 24 -5.2 36 L-5.4 54 L-17 54 Z'),
  calfLine: P('M-3.4 6 C-6.8 16 -6.4 26 -2.2 34.4'),
  shinLine: P('M7 5 C7.4 16 6.2 28 4.8 39'),
  /* pieds (cheville en 0,0 ; semelle à y = 12) */
  foot: P('M-6.8 -8 L6.8 -8 C8 -3 13 0.4 19 2.6 C24.6 4.4 29 5.8 29.6 9 L29.6 12 L-9.4 12 C-11.2 7 -9.6 -1 -6.8 -8 Z'),
  toes: P('M23.6 6.4 L23 11.6 M26.8 7.6 L26.4 11.6'),
  boot: P('M-9 -21 L9 -21 C8.6 -12.6 9.2 -6.6 12.8 -3.4 C18.6 -0.4 26.6 2 30 5.8 C31.6 8 31.6 10.6 30.6 12 L-10.4 12 C-12.8 7 -12 0 -10 -6 C-9.2 -10 -9 -15.6 -9 -21 Z'),
  bootCuff: P('M-11 -24.6 L11 -24.6 L10.4 -15 C4 -12.8 -4 -12.8 -10.4 -15 Z'),
  bootLines: P('M9.2 -7.6 L15.6 -5.4 M10.8 -2.8 L18 -0.8 M-8.4 -9 C-5 -7.4 -1 -7.2 2 -8'),
  bootStrap: P('M-10.4 -4.6 C-3 -1.4 5 -1.4 11.6 -6 L13.8 -2.6 C6 3 -4 3 -11.6 -0.4 Z'),
  sole: P('M-11.8 8.4 L31 8.4 C32 10.4 31.6 13 30.2 13.2 L7.4 13.2 C4.8 11 1.2 11 -1 13.4 L-11.2 14 C-12.6 12.2 -12.6 10 -11.8 8.4 Z'),
  sandalSole: P('M-11.4 9.6 L30.6 9.6 C31.4 11 31 13 29.8 13.2 L-10.8 13.2 C-12 12 -12 10.8 -11.4 9.6 Z'),
  sandalStraps: P('M-9.8 0.4 C-3 4 4 4 9.6 -1 M10.4 -0.4 L13.6 9 M17.4 2.6 L20.6 9.4 M-7.4 -7.6 L7.4 -7.6'),
  shinStraps: P('M-13.6 14 L9.8 19 M9.9 13 L-13.4 20 M-11.6 28 L8.6 33 M8.8 27 L-10.4 34 M-7.4 42 L7.2 46'),
  footWraps: P('M-8.6 -5 L7.8 -1.4 M-9.6 1 L13 5 M-9.6 7 L16 11 M7 -8 L-9 0'),
  sabatonLines: P('M12.4 -3.4 C10.6 2 10.6 8 11.6 12 M19 -0.4 C17.4 4 17.4 8.6 18.2 12 M25 2.6 C23.8 6 23.8 9 24.4 12'),
  greave: P('M-10 -1 C-6 -5.4 6 -6 11.6 -2 C12.6 12 11 26 8.6 40 L-6.4 42 C-8.6 36 -10.8 31 -12.4 24 C-13.6 14 -12 6 -10 -1 Z'),
  greaveRidge: P('M4.6 -2 C5.6 12 4.4 27 2.4 39'),
  greaveTrim: P('M-10.6 -2.4 C-6 -6.4 6 -7 12 -3 L11.8 2 C6 -2 -5 -1.4 -11.4 2.6 Z'),
  kneeGuard: P('M-6 -9.6 C1 -14 11.6 -11 13 -3 C13.6 4 8.6 9.6 3 10 C-3 9.6 -7.6 3 -6 -9.6 Z'),
  /* bas de tenue */
  hipBlock: P('M-22 -9 C-6 -13 14 -13 27 -9 C29 0 29.4 9 26 16.6 C16 24 -8 24.6 -20.4 17.4 C-24.6 10 -24.6 0 -22 -9 Z'),
  shortLeg: P('M-17.6 -8 C-18.4 -20 18 -21 19.8 -8 C22.6 3 22.8 13 21.6 24.4 C11 29.6 -8 30.2 -18.8 26 C-20.4 14 -18.8 2 -17.6 -8 Z'),
  shortHem: P('M-19 20 C-8 24.6 11 24 21.9 18.6 L21.6 24.4 C11 29.6 -8 30.2 -18.8 26 Z'),
  shortFold: P('M7 2 C9 10 8.6 17 6 23 M-9 6 C-8 13 -8.6 19 -10.4 24.4'),
  pantThigh: P('M-17.4 -8 C-18.2 -20 17.6 -21 19.6 -8 C23.4 8 22 26 15.4 42 C14 47 13.6 50 13.6 54 C10 62 -9.6 62 -12 54 C-12.6 48 -16.6 38 -19.2 24 C-20.6 12 -18.8 2 -17.4 -8 Z'),
  pantShin: P('M-12.4 -5 C-13 -14 12.6 -14 13.6 -5 C16 6 16.2 18 14 28 C12.6 33 10.4 36 8.8 38 L-8 38 C-12 35 -16.6 30 -17.8 22 C-18.8 12 -16.6 2 -12.4 -5 Z'),
  pantFolds: P('M9 28 C5 33 -4 34 -12 31 M10.6 22 C6 26 0 27 -5 26 M4 -2 C8 1 9 5 8.6 10'),
  pantThighFolds: P('M10 36 C5 41 -2 42 -8 40 M6 4 C9 14 9.6 24 7.4 32'),
  pter: P('M-5 -1 L5 -1 L5.6 22 C5.6 27.6 -5.6 27.6 -5.6 22 Z'),
  pterStud: circ(0, 18.6, 2),
  pterStud2: circ(0, 10, 1.5),
  flap: P('M-9 -2 L9 -2 C10 12 10 26 8.4 38 L0 45 L-8.4 38 C-10 26 -10 12 -9 -2 Z'),
  flapTrim: P('M-9.6 32 L0 39.6 L9.6 32 L8.4 38 L0 45 L-8.4 38 Z'),
  /* cou et trapèzes (repère du buste) */
  traps: P('M-25 -52 C-22 -62 -10 -64.6 -3 -72 L18 -73 C20.6 -66 27 -62.6 34 -58 C34 -52 10 -46 -4 -46 C-12 -46 -22 -47 -25 -52 Z'),
  neck: P('M-2.4 -50 L-1.6 -74 C3 -79 14 -79 18.6 -74 L20.4 -50 Z'),
  neckShade: P('M-5 -63 C5 -57.4 14 -57.4 23 -63 L23 -82 L-5 -82 Z'),
  sterno: P('M15.6 -68 C14.6 -62 12.4 -57.4 9.6 -54.6'),
};

export interface LimbDetail {
  bone: Bone;
  w?: number;
  shade?: Path2D[];
  lines?: Path2D[];
  soft?: Path2D[];
}
/** Peint un membre d'un seul tenant : un seul contour, puis les masses et les lignes de muscle dans leur repère d'os. */
export function drawLimb(ctx: CanvasRenderingContext2D, parts: { p: Path2D; b: Bone; w?: number }[], m: Mat, details: LimbDetail[], o: ShpOpts = {}) {
  const u = new Path2D();
  for (const k of parts) u.addPath(k.p, boneM(k.b, k.w ?? 1));
  shp(ctx, u, m, {
    d: 5.4,
    rim: 2,
    ...o,
    extra: (c) => {
      for (const d of details) {
        c.save();
        c.translate(d.bone.at.x, d.bone.at.y);
        c.rotate(d.bone.a);
        c.scale(d.w ?? 1, 1);
        for (const s of d.shade ?? []) solid(c, s, m.s);
        for (const l of d.lines ?? []) ink(c, l, 1.5);
        for (const l of d.soft ?? []) ink(c, l, 1.2, INK_SOFT);
        c.restore();
      }
      o.extra?.(c);
    },
  });
}

/* ================= Bras ================= */
export function drawArm(dc: DC, upper: Bone, fore: Bone, far: boolean, w: number, only: 'both' | 'fore' = 'both') {
  const m = (far ? dc.mf : dc.m)(dc.look.skin);
  const parts = [
    { p: S.elbow, b: fore, w },
    { p: S.forearm, b: fore, w },
  ];
  if (only === 'both') parts.unshift({ p: S.upperArm, b: upper, w });
  drawLimb(
    dc.ctx,
    parts,
    m,
    [
      ...(only === 'both' ? [{ bone: upper, w, shade: [S.triShade, S.deltShade], lines: far ? [] : [S.bicLine], soft: [S.deltLine] }] : []),
      { bone: fore, w, shade: [S.foreShade], lines: far ? [] : [S.foreLine], soft: [S.tendons] },
    ],
    { rim: far ? 0 : 2.2 }
  );
}

export interface SleeveOpts {
  raw: MatRaw;
  /** parement du poignet */
  bord: MatRaw | null;
  /** large : poignet évasé des robes ; sinon la manche serre l'avant-bras */
  large: boolean;
}
/** Manche longue : bras et avant-bras dans un même tissu. */
export function drawSleeve(dc: DC, upper: Bone, fore: Bone, far: boolean, w: number, o: SleeveOpts, only: 'both' | 'fore' = 'both') {
  const m = (far ? dc.mf : dc.m)(o.raw);
  const cuff = o.large ? S.sleeveCuff : S.sleeveNarrowCuff;
  const parts = [{ p: o.large ? S.sleeveFo : S.sleeveNarrow, b: fore, w }];
  if (only === 'both') parts.unshift({ p: S.sleeveUp, b: upper, w });
  drawLimb(
    dc.ctx,
    parts,
    m,
    [
      ...(only === 'both' ? [{ bone: upper, w, soft: [S.sleeveFold] }] : []),
      { bone: fore, w, soft: [S.sleeveFold2], shade: [cuff] },
    ],
    { rim: far ? 0 : 1.8, d: 6 }
  );
  if (!o.bord) return;
  const ctx = dc.ctx;
  ctx.save();
  ctx.translate(fore.at.x, fore.at.y);
  ctx.rotate(fore.a);
  ctx.scale(w, 1);
  shp(ctx, cuff, (far ? dc.mf : dc.m)(o.bord), { d: 1.4, rim: far ? 0 : 0.9, lw: 1.7, wo: 0.7 });
  ctx.restore();
}

/* ================= Jambes ================= */
export type Footwear = 'boots' | 'sandals' | 'wraps' | 'sabatons';
export type LegCover = 'bare' | 'pants';
export function footwearOf(style: OutfitStyle, plate: boolean): Footwear {
  if (style === 'champion') return 'sabatons';
  if (style === 'gladiator') return 'sandals';
  if (style === 'brawler') return plate ? 'sabatons' : 'wraps';
  return 'boots';
}
export function drawLeg(dc: DC, thigh: Bone, shin: Bone, ankle: V2, footA: number, far: boolean, w: number, cover: LegCover, wear: Footwear, pants: MatRaw, metal: MatRaw | null = null) {
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  const skin = m(dc.look.skin);
  drawLimb(
    ctx,
    [
      { p: S.thigh, b: thigh, w },
      { p: S.knee, b: shin, w },
      { p: S.shin, b: shin, w },
    ],
    skin,
    [
      { bone: thigh, w, shade: [S.hamShade], lines: far ? [] : [S.quadLine], soft: [S.hamLine] },
      { bone: shin, w, shade: [S.calfShade], lines: far ? [S.calfLine] : [S.calfLine, S.kneeCap], soft: [S.shinLine] },
    ],
    { rim: far ? 0 : 2 }
  );
  drawFoot(dc, shin, ankle, footA, far, w, wear, metal);
  if (cover === 'pants') {
    drawLimb(
      ctx,
      [
        { p: S.pantThigh, b: thigh, w },
        { p: S.pantShin, b: shin, w },
      ],
      m(pants),
      [
        { bone: thigh, w, soft: [S.pantThighFolds] },
        { bone: shin, w, lines: [S.pantFolds] },
      ],
      { rim: far ? 0 : 1.8, d: 6 }
    );
  }
}
function drawFoot(dc: DC, shin: Bone, ankle: V2, footA: number, far: boolean, w: number, wear: Footwear, metal: MatRaw | null) {
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  const rim = far ? 0 : 1.4;
  const at = (b: Bone, k = w) => {
    ctx.save();
    ctx.translate(b.at.x, b.at.y);
    ctx.rotate(b.a);
    ctx.scale(k, 1);
  };
  const foot: Bone = { at: ankle, a: footA };
  const cadre = () => ({ x0: -21, y0: -32, x1: 41, y1: 24 });
  if (wear === 'sandals') {
    at(foot);
    bloc(dc, `sandale|${dc.look.cle}|${far}`, cadre, ({ ctx }) => {
      shp(ctx, S.foot, m(dc.look.skin), { d: 3.4, rim });
      ink(ctx, S.toes, 1.3);
      shp(ctx, S.sandalSole, m(RAW.darkLeather), { d: 0, lw: 1.8 });
      ink(ctx, S.sandalStraps, 4.6, INK);
      ink(ctx, S.sandalStraps, 2.4, m(RAW.leather).b);
    });
    ctx.restore();
    at(shin);
    ink(ctx, S.shinStraps, 4.2, INK);
    ink(ctx, S.shinStraps, 2.2, m(RAW.leather).b);
    ctx.restore();
    return;
  }
  if (wear === 'wraps') {
    at(foot);
    bloc(dc, `bandes|${dc.look.cle}|${far}`, cadre, ({ ctx }) => {
      shp(ctx, S.foot, m(dc.look.skin), { d: 3.4, rim });
      ink(ctx, S.toes, 1.3);
      ctx.save();
      ctx.clip(S.foot);
      ink(ctx, S.footWraps, 5.4, INK);
      ink(ctx, S.footWraps, 3.4, m(RAW.cloth).b);
      ctx.restore();
    });
    ctx.restore();
    at(shin);
    ctx.save();
    ctx.clip(S.shin);
    ink(ctx, S.shinStraps, 6, INK);
    ink(ctx, S.shinStraps, 4, m(RAW.cloth).b);
    ctx.restore();
    ctx.restore();
    return;
  }
  const c = m(wear === 'sabatons' ? metal ?? RAW.steel : RAW.boot);
  at(foot);
  bloc(dc, `botte|${wear}|${numero(metal)}|${far}`, cadre, ({ ctx }) => {
    shp(ctx, S.boot, c, { d: 4, rim });
    shp(ctx, S.sole, wear === 'sabatons' ? m(RAW.darkLeather) : { b: c.s, s: c.s, l: c.s }, { d: 0, lw: 1.8 });
    if (wear === 'sabatons') ink(ctx, S.sabatonLines, 1.4);
    else {
      ink(ctx, S.bootLines, 1.3);
      shp(ctx, S.bootStrap, m(RAW.darkLeather), { d: 1.4, lw: 1.5, clip: S.boot });
      shp(ctx, S.bootCuff, c, { d: 2.4, rim, lw: 1.9 });
    }
  });
  ctx.restore();
}
/** Jambières de métal, avec genouillère. */
export function drawGreave(dc: DC, shin: Bone, far: boolean, w: number, metal: MatRaw, trim: MatRaw | null) {
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  ctx.save();
  ctx.translate(shin.at.x, shin.at.y);
  ctx.rotate(shin.a);
  ctx.scale(w, 1);
  bloc(dc, `jambiere|${numero(metal)}|${numero(trim)}|${far}`, () => ({ x0: -21, y0: -21, x1: 21, y1: 50 }), ({ ctx }) => {
    shp(ctx, S.greave, m(metal), { d: 4, rim: far ? 0 : 1.8, lw: 2.1 });
    ink(ctx, S.greaveRidge, 1.3, INK_SOFT);
    if (trim) shp(ctx, S.greaveTrim, m(trim), { d: 1, lw: 1.4, clip: S.greave });
    shp(ctx, S.kneeGuard, m(trim ?? metal), { d: 3, rim: far ? 0 : 1.4, lw: 2 });
  });
  ctx.restore();
}

/* ================= Bas de tenue ================= */
/** Short : le bassin et la jambe proche d'un seul tenant (la jambe éloignée est posée avant). */
export function drawShorts(dc: DC, pelvis: Bone, near: Bone, w: number, cloth: MatRaw, trim: MatRaw | null) {
  drawLimb(dc.ctx, [{ p: S.hipBlock, b: pelvis }, { p: S.shortLeg, b: near, w }], dc.m(cloth), [{ bone: near, w, soft: [S.shortFold] }], { d: 6, rim: 1.6 });
  if (trim) hem(dc, near, w, false, trim);
}
export function drawShortFar(dc: DC, far: Bone, w: number, cloth: MatRaw, trim: MatRaw | null) {
  drawLimb(dc.ctx, [{ p: S.shortLeg, b: far, w }], dc.mf(cloth), [{ bone: far, w, soft: [S.shortFold] }], { d: 6, rim: 0 });
  if (trim) hem(dc, far, w, true, trim);
}
function hem(dc: DC, b: Bone, w: number, far: boolean, trim: MatRaw) {
  const ctx = dc.ctx;
  ctx.save();
  ctx.translate(b.at.x, b.at.y);
  ctx.rotate(b.a);
  ctx.scale(w, 1);
  shp(ctx, S.shortHem, (far ? dc.mf : dc.m)(trim), { d: 1.4, lw: 1.6, wo: 0.6 });
  ctx.restore();
}
/** Pantalon : le bassin seul, les jambes sont déjà couvertes. */
export function drawHips(dc: DC, pelvis: Bone, near: Bone, w: number, cloth: MatRaw) {
  drawLimb(dc.ctx, [{ p: S.hipBlock, b: pelvis }, { p: S.pantThigh, b: near, w }], dc.m(cloth), [{ bone: near, w, soft: [S.pantThighFolds] }], { d: 6, rim: 1.6 });
}
/** Ptéryges du gladiateur : lanières de cuir cloutées qui suivent les cuisses, et pan de tissu. */
export function drawPteruges(dc: DC, pelvis: Bone, thN: number, thF: number, swing: number, cloth: MatRaw, leather: MatRaw, stud: MatRaw) {
  const ctx = dc.ctx;
  drawLimb(ctx, [{ p: S.hipBlock, b: pelvis }], dc.m(cloth), [], { d: 5 });
  const strip = (x: number, y: number, a: number, far: boolean, k: number) => {
    const m = far ? dc.mf : dc.m;
    ctx.save();
    ctx.translate(pelvis.at.x, pelvis.at.y);
    ctx.rotate(pelvis.a);
    ctx.translate(x, y);
    ctx.rotate(a - pelvis.a);
    ctx.scale(k, 1);
    shp(ctx, S.pter, m(leather), { d: 2.4, rim: far ? 0 : 1, lw: 1.9 });
    shp(ctx, S.pterStud, m(stud), { d: 0, lw: 1.1, wo: 0 });
    shp(ctx, S.pterStud2, m(stud), { d: 0, lw: 1, wo: 0 });
    ctx.restore();
  };
  // rangée du fond, puis pan de tissu, puis rangée de devant
  for (const [x, t] of [[24, 0.7], [15, 0.55]]) strip(x, 0, thF * t + swing * 0.8, true, 1);
  ctx.save();
  ctx.translate(pelvis.at.x, pelvis.at.y);
  ctx.rotate(pelvis.a);
  ctx.translate(12, 0);
  ctx.rotate((thN + thF) * 0.18 + swing * 1.1 - pelvis.a);
  shp(ctx, S.flap, dc.m(cloth), { d: 4, rim: 1.2, lw: 2 });
  shp(ctx, S.flapTrim, dc.m(stud), { d: 1, lw: 1.4, wo: 0 });
  ctx.restore();
  for (const [x, t] of [[4, 0.45], [-6, 0.6], [-16, 0.74]]) strip(x, 1, thN * t + swing, false, 1.04);
}

export interface SkirtOpts {
  raw: MatRaw;
  trim: MatRaw | null;
  /** manteau ouvert sur la jambe avant */
  open: boolean;
  sway: number;
  wave: number;
}
/** Robe et manteau : l'ourlet suit les genoux et se balance (repère du personnage). */
export function drawRobeSkirt(dc: DC, pelvis: Bone, knees: V2[], ankles: V2[], o: SkirtOpts) {
  const ctx = dc.ctx;
  const m = dc.m(o.raw);
  const c = Math.cos(pelvis.a);
  const s = Math.sin(pelvis.a);
  const w = (x: number, y: number): V2 => ({ x: pelvis.at.x + x * c - y * s, y: pelvis.at.y + x * s + y * c });
  const L0 = w(-23, -8);
  const R0 = w(28, -8);
  const back = knees[0].x < knees[1].x ? 0 : 1;
  const front = 1 - back;
  const kb = knees[back];
  const kf = knees[front];
  const hy = Math.max(kb.y, kf.y) + 30;
  const wob = Math.sin(o.wave) * 2.6;
  const lb: V2 = { x: Math.min(kb.x - 16, (kb.x + ankles[back].x) / 2 - 12, L0.x - 6) - 8 - o.sway * 22, y: hy + wob - Math.abs(o.sway) * 10 };
  const rf: V2 = { x: Math.max(kf.x + 13, (kf.x + ankles[front].x) / 2 + 12, R0.x + 2) + 6 - o.sway * 8, y: hy - wob * 0.6 };
  const hemPts: V2[] = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    hemPts.push({ x: lerp(rf.x, lb.x, t), y: lerp(rf.y, lb.y, t) + Math.sin(t * Math.PI) * 6 + (i % 2 ? 3.2 : -1.4) });
  }
  const p = new Path2D();
  p.moveTo(L0.x, L0.y);
  p.quadraticCurveTo((L0.x + R0.x) / 2, L0.y - 4, R0.x, R0.y);
  p.bezierCurveTo(R0.x + 5, R0.y + 22, Math.max(kf.x + 15, R0.x + 4), kf.y - 14, rf.x, rf.y);
  smoothThrough(p, hemPts, false);
  p.bezierCurveTo(Math.min(kb.x - 17, L0.x - 8), kb.y - 6, L0.x - 7, L0.y + 24, L0.x, L0.y);
  p.closePath();
  shp(ctx, p, m, {
    d: 8,
    rim: 2,
    extra: (x) => {
      // plis : ils partent de la taille et s'ouvrent vers l'ourlet
      const folds = new Path2D();
      const deep = new Path2D();
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        const a: V2 = { x: lerp(R0.x, L0.x, 0.12 + t * 0.76), y: lerp(R0.y, L0.y, t) + 9 };
        const b = hemPts[Math.min(n, Math.round(t * n))];
        const mx = lerp(a.x, b.x, 0.45) + (i % 2 ? 2.4 : -2.4);
        const my = lerp(a.y, b.y, 0.5);
        folds.moveTo(a.x, a.y);
        folds.quadraticCurveTo(mx, my, b.x, b.y);
        if (i % 2) {
          deep.moveTo(a.x, a.y);
          deep.quadraticCurveTo(mx, my, b.x, b.y);
          deep.lineTo(b.x - 9, b.y + 2);
          deep.quadraticCurveTo(mx - 4, my, a.x, a.y);
        }
      }
      solid(x, deep, m.s);
      ink(x, folds, 1.4, INK_SOFT);
      const hemLine = new Path2D();
      smoothThrough(hemLine, hemPts, true);
      if (o.trim) {
        ink(x, hemLine, 15, INK);
        ink(x, hemLine, 11.6, dc.m(o.trim).b);
        ink(x, hemLine, 3, dc.m(o.trim).s);
      }
      if (o.open) {
        // le manteau s'ouvre devant : l'intérieur sombre entre deux bords gansés
        const T: V2 = { x: lerp(L0.x, R0.x, 0.74), y: L0.y };
        const h1 = hemPts[1];
        const h3 = hemPts[3];
        const gap = new Path2D();
        gap.moveTo(T.x, T.y);
        gap.quadraticCurveTo(lerp(T.x, h1.x, 0.5) + 2, lerp(T.y, h1.y, 0.5), h1.x, h1.y + 14);
        gap.lineTo(h3.x, h3.y + 14);
        gap.quadraticCurveTo(lerp(T.x, h3.x, 0.5), lerp(T.y, h3.y, 0.5), T.x, T.y);
        gap.closePath();
        solid(x, gap, '#2B2126');
        ink(x, gap, o.trim ? 6.4 : 2, INK);
        if (o.trim) ink(x, gap, 3.6, dc.m(o.trim).b);
      }
    },
  });
}

/* ================= Cou ================= */
export function drawNeckAndTraps(dc: DC, bare: boolean) {
  const skin = dc.m(dc.look.skin);
  if (bare) shp(dc.ctx, S.traps, skin, { d: 4, rim: 1.4 });
  shp(dc.ctx, S.neck, skin, {
    d: 4,
    extra: (c) => {
      solid(c, S.neckShade, skin.s);
      ink(c, S.sterno, 1.3, INK_SOFT);
    },
  });
}

/* ================= Tissu : chaînes de Verlet ================= */
export interface ChainPt {
  x: number;
  y: number;
  px: number;
  py: number;
}
export interface ChainSpec {
  n: number;
  seg: number;
}
export interface ChainForces {
  /** poussée du vent (unités/s²), vers l'arrière si négatif */
  wind: number;
  grav: number;
  gust: number;
  drag: number;
}
export function makeChains(anchors: V2[], spec: ChainSpec[], lx = -0.35, ly = 0.94): ChainPt[][] {
  return spec.map((sp, k) =>
    Array.from({ length: sp.n }, (_, i) => {
      const x = anchors[k].x + i * sp.seg * lx;
      const y = anchors[k].y + i * sp.seg * ly;
      return { x, y, px: x, py: y };
    })
  );
}
/** Avance les chaînes ; `shift` est le déplacement du personnage depuis l'image précédente (elles traînent derrière lui). */
export function stepChains(chains: ChainPt[][], anchors: V2[], spec: ChainSpec[], dt: number, shift: number, t: number, f: ChainForces, floor = Infinity, wall = -Infinity) {
  const steps = Math.max(1, Math.ceil((dt * 1000) / 8));
  const h = dt / steps;
  chains.forEach((ch, k) => {
    for (let i = 1; i < ch.length; i++) {
      ch[i].x -= shift;
      ch[i].px -= shift;
    }
    const sp = spec[k];
    for (let s = 0; s < steps; s++) {
      ch[0].x = ch[0].px = anchors[k].x;
      ch[0].y = ch[0].py = anchors[k].y;
      for (let i = 1; i < ch.length; i++) {
        const q = ch[i];
        const vx = (q.x - q.px) * f.drag;
        const vy = (q.y - q.py) * f.drag;
        q.px = q.x;
        q.py = q.y;
        const g = f.gust * Math.sin(t * 5.2 + i * 1.1 + k * 0.7);
        q.x += vx + (f.wind + g) * h * h;
        q.y += vy + (f.grav + g * 0.6) * h * h;
        if (q.y > floor) q.y = floor;
        if (q.x < wall) q.x = wall;
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 1; i < ch.length; i++) {
          const a = ch[i - 1];
          const b = ch[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const e = (d - sp.seg) / d;
          if (i === 1) {
            b.x -= dx * e;
            b.y -= dy * e;
          } else {
            a.x += dx * e * 0.5;
            a.y += dy * e * 0.5;
            b.x -= dx * e * 0.5;
            b.y -= dy * e * 0.5;
          }
        }
      }
    }
  });
}
/** Cape portée par trois chaînes (épaule proche, nuque, épaule éloignée), derrière tout le corps. */
export function drawClothCape(dc: DC, ch: ChainPt[][], raw: MatRaw, trim: MatRaw | null) {
  const ctx = dc.ctx;
  const m = dc.m(raw);
  const [a, b, c] = ch;
  const n = a.length - 1;
  const p = new Path2D();
  p.moveTo(c[0].x, c[0].y);
  p.quadraticCurveTo(b[0].x, b[0].y - 5, a[0].x, a[0].y);
  smoothThrough(p, a, false);
  const e1 = a[n];
  const e2 = b[n];
  const e3 = c[n];
  p.quadraticCurveTo((e1.x + e2.x) / 2, Math.max(e1.y, e2.y) + 9, e2.x, e2.y + 2);
  p.quadraticCurveTo((e2.x + e3.x) / 2, Math.max(e2.y, e3.y) + 9, e3.x, e3.y);
  smoothThrough(p, [...c].reverse(), false);
  p.closePath();
  shp(ctx, p, m, {
    d: 9,
    rim: 2,
    extra: (x) => {
      // le creux des plis, entre les chaînes
      for (const [u, v, k] of [[a, b, 0.55], [b, c, 0.5]] as [ChainPt[], ChainPt[], number][]) {
        const f = new Path2D();
        const mid = u.map((q, i) => ({ x: lerp(q.x, v[i].x, k), y: lerp(q.y, v[i].y, k) + (i === n ? 10 : 0) }));
        const mid2 = u.map((q, i) => ({ x: lerp(q.x, v[i].x, k + 0.05 + (i / n) * 0.24), y: lerp(q.y, v[i].y, k) + (i === n ? 10 : 0) })).reverse();
        smoothThrough(f, mid, true);
        smoothThrough(f, mid2, false);
        f.closePath();
        solid(x, f, m.s);
        const l = new Path2D();
        smoothThrough(l, mid, true);
        ink(x, l, 1.5, INK_SOFT);
      }
      if (trim) {
        const hemP = new Path2D();
        hemP.moveTo(e1.x - 6, e1.y - 2);
        hemP.quadraticCurveTo((e1.x + e2.x) / 2, Math.max(e1.y, e2.y) + 7, e2.x, e2.y);
        hemP.quadraticCurveTo((e2.x + e3.x) / 2, Math.max(e2.y, e3.y) + 7, e3.x + 4, e3.y - 2);
        ink(x, hemP, 14, INK);
        ink(x, hemP, 10.6, dc.m(trim).b);
      }
    },
  });
}
