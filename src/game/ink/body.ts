// Corps : membres, buste, bassin, tenues, cape. Repères (pivots) donnés par le squelette.
import type { BruteAppearance, OutfitStyle } from '../types';
import { circ, ink, INK_SOFT, Mat, MatRaw, P, shp, solid } from './core';
import type { DC } from './dc';
import { RAW, rawShade } from './palette';

export const B = {
  // buste (pivot à la taille)
  neck: P('M0 -50 L0 -72 C4 -77 14 -77 18 -72 L18 -50 Z'),
  neckShade: P('M-3 -64 C6 -59 13 -59 21 -64 L21 -80 L-3 -80 Z'),
  torso: P('M-18 4 C-20 -10 -24 -28 -26 -42 C-27 -52 -22 -60 -12 -63 L-1 -65 L7 -52 L16 -65 C27 -64 35 -58 36 -48 C37 -38 33 -30 29 -24 C26 -18 25 -8 24 4 Z'),
  torsoLines: P('M12 -40 C18 -36 25 -37 30 -40 M-12 -18 C-6 -15 0 -15 5 -18 M12 -12 C16 -9 20 -9 23 -12'),
  chestLines: P('M9 -45 C14 -40 23 -40 30 -45 M10 -31 C13 -29 17 -29 20 -31 M9 -20 C12 -18 16 -18 19 -20 M16 -42 L16.5 -14 M-14 -40 C-10 -36 -6 -36 -2 -38'),
  strap: P('M-21 -57 L-11 -65 L31 -13 L25 -3 Z'),
  strapLine: P('M-15 -58 L26 -9'),
  stud: circ(6, -35, 3.2),
  sash: P('M-24 -58 L-9 -66 L34 -16 L25 1 Z'),
  sashLines: P('M-13 -57 L26 -8 M-6 -61 L30 -16'),
  hem: P('M-20 4 L26 4 L26.4 -3 L-20.4 -3 Z'),
  emblem: circ(10, -34, 7.5),
  emblemIn: circ(10, -34, 4),
  collarV: P('M-10 -64 L-1 -66 L7 -53 L16 -66 L22 -64.4 L7 -45 Z'),
  lapel: P('M2 -65 L10 -65 L22 -8 L15 -6 Z'),
  vestN: P('M-18 4 C-20 -10 -24 -28 -26 -42 C-27 -52 -22 -60 -12 -63 L-1 -65 L4 -42 L8 4 Z'),
  vestF: P('M16 -65 C27 -64 35 -58 36 -48 C37 -38 33 -30 29 -24 C26 -18 25 -8 24 4 L19 4 L21 -30 Z'),
  scarf: P('M-8 -70 C2 -77 16 -77 24 -70 L23 -59 C14 -64 2 -64 -7 -59 Z'),
  scarfLines: P('M-2 -68 C6 -71 14 -71 20 -67'),
  // bassin (pivot au centre des hanches)
  shorts: P('M-22 -2 L26 -2 C28 8 30 16 31 24 L9 27 L5 19 L1 27 L-24 25 C-25 16 -24 6 -22 -2 Z'),
  shortsLine: P('M5 2 L5 17'),
  loin: P('M-22 -2 L26 -2 C27 6 27 12 26 18 L-23 18 C-24 12 -24 6 -22 -2 Z'),
  loinFlap: P('M-2 0 L14 0 L15 32 C10 35 2 35 -3 32 Z'),
  belt: P('M-22 -10 C0 -12 14 -12 27 -10 L27 0 C14 -2 0 -2 -23 0 Z'),
  obi: P('M-23 -16 C0 -18 14 -18 28 -16 L28 2 C14 0 0 0 -24 2 Z'),
  obiKnot: P('M-28 -12 C-36 -16 -38 -4 -30 -2 L-26 -6 Z M-28 -6 L-36 6 L-31 8 L-25 -2 Z'),
  buckle: P('M12 -12.5 L21 -12.5 Q22 -12.5 22 -11.5 L22 1 Q22 2 21 2 L12 2 Q11 2 11 1 L11 -11.5 Q11 -12.5 12 -12.5 Z'),
  buckleHole: P('M14 -9 L19 -9 L19 -1 L14 -1 Z'),
  tab: P('M-3.6 0 L3.6 0 L3.6 15 C3.6 18.5 -3.6 18.5 -3.6 15 Z'),
  tabStud: circ(0, 11, 1.7),
  skirt: P('M-24 -4 L28 -4 C33 12 36 30 38 48 C20 52 -6 52 -30 48 C-30 30 -28 12 -24 -4 Z'),
  skirtLines: P('M-12 6 C-14 20 -15 34 -16 48 M4 6 C4 20 4 36 4 50 M18 6 C20 20 22 34 24 49'),
  skirtHem: P('M-30 42 C-6 46 20 46 38 42 L38 48 C20 52 -6 52 -30 48 Z'),
  // membres (pivot à l'articulation, vers le bas)
  thigh: P('M-12 -4 C-14 -12 13 -13 13 -4 C14 10 12 28 9 42 C7 47 -8 47 -9 42 C-12 28 -14 10 -12 -4 Z'),
  kneeLine: P('M-4 36 C0 39 4 39 7 36'),
  shin: P('M-9 -3 C-10 -8 9 -8 9 -3 C10 10 8 26 6 40 C5 44 -6 44 -7 40 C-12 28 -13 12 -9 -3 Z'),
  wraps: P('M-9 10 L8 8 M-10 17 L8 15 M-9 24 L7 22'),
  greave: P('M-9.6 2 L9.4 0 C10.4 12 8.6 26 6.6 37 L-6.6 39 C-9.6 27 -10.8 13 -9.6 2 Z'),
  greaveLine: P('M0 4 L0.4 34'),
  boot: P('M-8 -20 L8 -20 C9 -9 10 -3 14 -1 C22 1 28 3 29 8 L29 12 L-10 12 C-12 5 -10 -6 -8 -20 Z'),
  bootCuff: P('M-9.5 -21 L9.5 -21 L9 -14 L-9 -14 Z'),
  sole: P('M-10.5 8.5 L29.5 8.5 L29.5 12.5 L-10.5 12.5 Z'),
  bootLines: P('M9 -8 L15 -6 M10 -3 L17 -1'),
  upperArm: P('M-11 -2 C-12 -11 12 -11 11 -2 C12 10 10 26 8 38 C6 43 -6 43 -8 38 C-11 26 -13 12 -11 -2 Z'),
  deltLine: P('M8 7 C4 11 -2 11 -6 7'),
  sleeveUp: P('M-13 -4 C-14 -13 14 -13 13 -4 C14 10 13 24 12 36 C6 41 -6 41 -11 36 C-13 24 -15 10 -13 -4 Z'),
  forearm: P('M-9 -2 C-10 -8 9 -8 9 -2 C10 8 8 20 6 34 C4 38 -5 38 -6 34 C-8 22 -10 10 -9 -2 Z'),
  sleeveFo: P('M-11 -4 C-12 -10 11 -10 11 -4 C13 8 14 20 15 30 C8 35 -8 35 -14 30 C-12 20 -12 8 -11 -4 Z'),
  sleeveCuff: P('M-14 26 C-8 30 8 30 15 26 L15 32 C8 36 -8 36 -14 32 Z'),
  bracer: P('M-8.5 17 L7.6 17 L6.6 33 L-6.4 33 Z'),
  bracerLines: P('M-8 22 L7 22 M-7.5 28 L6.8 28'),
  fist: P('M-8 1 C-8 -2 8 -2 9 1 L10 12 C10 18 -8 18 -9 12 Z'),
  fistLines: P('M-6 7 L8 7 M-2 7 L-2 12 M3 7 L3 12'),
  thumb: P('M5 2 C11 1 13 7 9 10 C7 11 5 9 5 7 Z'),
  handWrap: P('M-8.4 3 L9.2 3 M-8.8 9 L9.8 9 M-8.6 13.5 L9.6 13.5'),
  // cape (pivot à la taille, comme le buste)
};
export const TABS = [{ x: 7, y: 0 }, { x: 15, y: 0 }, { x: 23, y: -1 }];
export const TABS_WIDE = [{ x: -16, y: 0 }, { x: -6, y: 0 }, { x: 4, y: 0 }, { x: 14, y: 0 }, { x: 24, y: -1 }];

/** Largeur selon la carrure. */
export function buildW(build: BruteAppearance['build']) {
  return build === 'heavy' ? { torso: 1.13, limb: 1.14 } : build === 'agile' ? { torso: 0.91, limb: 0.9 } : { torso: 1, limb: 1 };
}

/* ---------- jambes ---------- */
export type LegWear = 'bare' | 'pants' | 'greaves' | 'goldGreaves';
export function legWear(style: OutfitStyle): LegWear {
  if (style === 'nomad' || style === 'ronin') return 'pants';
  if (style === 'gladiator') return 'greaves';
  if (style === 'champion') return 'goldGreaves';
  return 'bare';
}
export function drawThigh(dc: DC, far: boolean, wear: LegWear, pantsRaw: MatRaw) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  const mat = wear === 'pants' ? m(pantsRaw) : m(dc.look.skin);
  shp(ctx, B.thigh, mat, { d: 5, rim: far ? 0 : 1.6 });
  ink(ctx, B.kneeLine, 1.3);
}
export function drawShin(dc: DC, far: boolean, wear: LegWear, pantsRaw: MatRaw) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  if (wear === 'pants') {
    shp(ctx, B.shin, m(pantsRaw), { d: 4, rim: far ? 0 : 1.6 });
    ink(ctx, B.wraps, 1.2, INK_SOFT);
    return;
  }
  shp(ctx, B.shin, m(dc.look.skin), { d: 4, rim: far ? 0 : 1.6 });
  if (wear === 'greaves' || wear === 'goldGreaves') {
    if (!dc.flash) {
      shp(ctx, B.greave, m(wear === 'goldGreaves' ? RAW.gold : RAW.bronze), { d: 3, rim: far ? 0 : 1.4, lw: 2 });
      ink(ctx, B.greaveLine, 1.1, INK_SOFT);
    }
  } else ink(ctx, B.wraps, 1.3);
}
export function drawBoot(dc: DC, far: boolean) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  const c = m(RAW.boot);
  shp(ctx, B.boot, c, { d: 3.5, rim: far ? 0 : 1.2 });
  shp(ctx, B.sole, { b: c.s, s: c.s, l: c.s }, { d: 0, lw: 1.8 });
  shp(ctx, B.bootCuff, c, { d: 2, rim: 1, lw: 1.8 });
  ink(ctx, B.bootLines, 1.2);
}

/* ---------- bras ---------- */
export function drawUpperArm(dc: DC, far: boolean, sleeve: MatRaw | null) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  if (sleeve) {
    shp(ctx, B.sleeveUp, m(sleeve), { d: 4, rim: far ? 0 : 1.6 });
    return;
  }
  shp(ctx, B.upperArm, m(dc.look.skin), { d: 4, rim: far ? 0 : 2 });
  if (!far) ink(ctx, B.deltLine, 1.3);
}
export function drawForearm(dc: DC, far: boolean, sleeve: MatRaw | null, bracer: boolean) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  shp(ctx, B.forearm, m(dc.look.skin), { d: 4, rim: far ? 0 : 2 });
  if (sleeve) {
    shp(ctx, B.sleeveFo, m(sleeve), { d: 4, rim: far ? 0 : 1.4 });
    return;
  }
  if (bracer) {
    shp(ctx, B.bracer, m(RAW.leather), { d: 2, lw: 1.8 });
    if (!far) ink(ctx, B.bracerLines, 1.2);
  }
}
export function drawFist(dc: DC, far: boolean, wraps: boolean) {
  const m = far ? dc.mf : dc.m;
  const ctx = dc.ctx;
  const skin = m(dc.look.skin);
  shp(ctx, B.fist, skin, { d: 3, rim: far ? 0 : 1.6, lw: 2 });
  if (wraps && !dc.flash) {
    ctx.save();
    ctx.clip(B.fist);
    ink(ctx, B.handWrap, 3.2, m(RAW.cloth).b);
    ctx.restore();
  }
  if (!far) {
    ink(ctx, B.fistLines, 1.2);
    shp(ctx, B.thumb, skin, { d: 2, lw: 1.6 });
  }
}

/* ---------- buste selon la tenue ---------- */
interface OutfitMats {
  prim: Mat;
  sec: Mat;
  skin: Mat;
}
export function drawNeck(dc: DC) {
  const skin = dc.m(dc.look.skin);
  shp(dc.ctx, B.neck, skin, { d: 4, extra: (c) => solid(c, B.neckShade, skin.s) });
}
export function drawOutfitTorso(dc: DC, style: OutfitStyle) {
  const ctx = dc.ctx;
  const o: OutfitMats = { prim: dc.m(dc.look.prim), sec: dc.m(dc.look.sec), skin: dc.m(dc.look.skin) };
  switch (style) {
    case 'gladiator': {
      shp(ctx, B.torso, o.skin, { d: 7, rim: 1.8 });
      ink(ctx, B.chestLines, 1.3, INK_SOFT);
      shp(ctx, B.strap, dc.m(RAW.leather), { d: 2.5, clip: B.torso, lw: 1.8 });
      ink(ctx, B.strapLine, 1, 'rgba(42,24,16,.5)');
      if (!dc.flash) shp(ctx, B.stud, dc.m(RAW.bronze), { d: 1.5, rim: 1, lw: 1.4 });
      return;
    }
    case 'brawler': {
      shp(ctx, B.torso, o.skin, { d: 7, rim: 1.8 });
      ink(ctx, B.chestLines, 1.3, INK_SOFT);
      shp(ctx, B.vestN, o.prim, { d: 5, rim: 1.4, lw: 2.2 });
      shp(ctx, B.vestF, o.prim, { d: 4, lw: 2.2 });
      return;
    }
    case 'nomad': {
      shp(ctx, B.torso, o.prim, { d: 7, rim: 1.8 });
      ink(ctx, B.torsoLines, 1.4);
      shp(ctx, B.sash, o.sec, { d: 3, clip: B.torso, lw: 1.8 });
      ink(ctx, B.sashLines, 1, INK_SOFT);
      return;
    }
    case 'ronin': {
      shp(ctx, B.torso, o.prim, { d: 7, rim: 1.8 });
      ink(ctx, B.torsoLines, 1.2, INK_SOFT);
      shp(ctx, B.lapel, o.sec, { d: 1.5, clip: B.torso, lw: 1.6 });
      return;
    }
    case 'champion': {
      shp(ctx, B.torso, o.prim, { d: 7, rim: 1.8 });
      ink(ctx, B.torsoLines, 1.4);
      if (!dc.flash) {
        shp(ctx, B.hem, dc.m(RAW.gold), { d: 1, clip: B.torso, lw: 1.4, wo: 0 });
        shp(ctx, B.collarV, dc.m(RAW.gold), { d: 1.2, clip: B.torso, lw: 1.4, wo: 0 });
        shp(ctx, B.emblem, dc.m(RAW.gold), { d: 1.5, rim: 1, lw: 1.6 });
        shp(ctx, B.emblemIn, o.sec, { d: 1, lw: 1.2 });
      }
      return;
    }
    default: {
      // tunique
      shp(ctx, B.torso, o.prim, { d: 7, rim: 1.8 });
      ink(ctx, B.torsoLines, 1.4);
      shp(ctx, B.strap, o.sec, { d: 2.5, clip: B.torso, lw: 1.8 });
      ink(ctx, B.strapLine, 1, 'rgba(42,24,16,.5)');
      if (!dc.flash) shp(ctx, B.stud, dc.m(RAW.brass), { d: 1.5, rim: 1, lw: 1.4 });
    }
  }
}
export function drawScarf(dc: DC, raw: MatRaw) {
  shp(dc.ctx, B.scarf, dc.m(raw), { d: 3, rim: 1.2, lw: 2 });
  ink(dc.ctx, B.scarfLines, 1.1, INK_SOFT);
}

/* ---------- bassin selon la tenue ---------- */
export function drawPelvisWear(dc: DC, style: OutfitStyle, skirt: MatRaw | null) {
  const ctx = dc.ctx;
  const prim = dc.m(dc.look.prim);
  const sec = dc.m(dc.look.sec);
  if (skirt) {
    const s = dc.m(skirt);
    shp(ctx, B.skirt, s, { d: 6, rim: 1.4 });
    ink(ctx, B.skirtLines, 1.2, INK_SOFT);
    return;
  }
  if (style === 'gladiator') {
    shp(ctx, B.loin, prim, { d: 4 });
    shp(ctx, B.loinFlap, prim, { d: 3, rim: 1, lw: 2 });
    return;
  }
  if (style === 'brawler') {
    shp(ctx, B.shorts, sec, { d: 5 });
    ink(ctx, B.shortsLine, 1.3);
    return;
  }
  const pants = style === 'nomad' || style === 'ronin' ? dc.m(rawShade(hexOfRaw(dc.look.prim), 0.72)) : dc.m(rawShade(hexOfRaw(dc.look.prim), 0.64));
  shp(ctx, B.shorts, pants, { d: 5 });
  ink(ctx, B.shortsLine, 1.3);
}
export function drawBelt(dc: DC, style: OutfitStyle, tab: number) {
  const ctx = dc.ctx;
  if (style === 'ronin') {
    const sec = dc.m(dc.look.sec);
    shp(ctx, B.obiKnot, sec, { d: 2, lw: 1.8 });
    shp(ctx, B.obi, sec, { d: 3, rim: 1, lw: 2 });
    return;
  }
  if (style === 'nomad') {
    const sec = dc.m(dc.look.sec);
    shp(ctx, B.belt, sec, { d: 3 });
    return;
  }
  const leather = dc.m(RAW.leather);
  shp(ctx, B.belt, leather, { d: 3 });
  if (!dc.flash) {
    shp(ctx, B.buckle, dc.m(RAW.brass), { d: 2, rim: 1.2, lw: 1.6 });
    solid(ctx, B.buckleHole, leather.s);
  }
  if (style === 'gladiator' || style === 'champion' || style === 'tunic') {
    TABS.forEach((t, i) => {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(tab * (1 + i * 0.2));
      shp(ctx, B.tab, leather, { d: 2, lw: 1.8 });
      if (!dc.flash) shp(ctx, B.tabStud, dc.m(RAW.brass), { d: 0, lw: 1 });
      ctx.restore();
    });
  }
}
/** Couleur de base (hex) d'une matière brute. */
export function hexOfRaw(r: MatRaw) {
  return '#' + r[0].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}

/* ---------- cape ---------- */
/** Cape accrochée aux épaules, dessinée derrière tout le corps (repère du buste). sway de -1 à 1. */
export function drawCape(dc: DC, raw: MatRaw, sway: number, wave: number, trim?: MatRaw) {
  const ctx = dc.ctx;
  const s = sway * 16;
  const w = Math.sin(wave) * 4;
  const p = new Path2D();
  p.moveTo(-6, -66);
  p.bezierCurveTo(4, -72, 16, -70, 22, -63);
  p.bezierCurveTo(16, -30, 14, 10, 14, 52);
  p.quadraticCurveTo(-4 + w, 60, -24 + s, 56);
  p.quadraticCurveTo(-38 + s, 54, -46 + s * 1.3, 46 + w);
  p.bezierCurveTo(-44 + s * 0.6, 12, -36, -32, -26, -58);
  p.closePath();
  const c = dc.m(raw);
  shp(ctx, p, c, { d: 7, rim: 1.4 });
  const folds = new Path2D();
  folds.moveTo(-18, -52);
  folds.quadraticCurveTo(-30 + s * 0.4, 0, -32 + s * 0.9, 48 + w * 0.5);
  folds.moveTo(-4, -50);
  folds.quadraticCurveTo(-10 + s * 0.3, 0, -12 + s * 0.6, 52);
  ink(ctx, folds, 1.3, INK_SOFT);
  if (trim && !dc.flash) {
    const hemP = new Path2D();
    hemP.moveTo(14, 46);
    hemP.quadraticCurveTo(-4 + w, 54, -24 + s, 50);
    hemP.quadraticCurveTo(-38 + s, 48, -46 + s * 1.3, 40 + w);
    ctx.save();
    ctx.clip(p);
    ink(ctx, hemP, 7, dc.m(trim).b);
    ctx.restore();
  }
}
