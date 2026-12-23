// Têtes : visage de trois quarts, expressions, coiffures, barbes, peintures et casques.
// Repère de la tête : pivot en haut du cou, visage tourné vers +x.
import type { BruteAppearance, GearId } from '../types';
import { bez, circ, ell, ink, INK, INK_SOFT, MatRaw, P, shp, solid } from './core';
import { bloc } from './calque';
import type { DC } from './dc';
import { type Cadre, reunir } from './etendue';
import { RAW, rawOf } from './palette';
import { cadreCasque, casqueDe, casqueFige, dessineCasque, rubansDe } from './tenues/casques';

/* ================= Tête et visage ================= */
export const HEAD = {
  head: P('M-20 -14 C-28 -20 -32 -30 -31 -40 C-30 -56 -18 -70 0 -74 C14 -77 28 -70 33 -58 C36 -51 37 -46 36 -42 C36 -39 38 -36 41 -32 C42 -30 39 -28 35 -28 C36 -25 37 -22 35 -19 C36 -15 35 -11 32 -8 C28 -2 18 -1 8 -4 C0 -6 -8 -10 -12 -13 C-15 -14 -18 -14 -20 -14 Z'),
  foreheadShade: P('M-8 -61 C8 -58 24 -57 40 -58 L40 -49 C24 -53 8 -54 -8 -55 Z'),
  jawShade: P('M2 -3 C10 -5 22 -4 32 -9 L34 0 L2 4 Z'),
  ear: P('M-3 -41 C-12 -45 -17 -32 -10 -26 C-6 -23 -2 -26 -2 -30 Z'),
  earLine: P('M-6 -37 C-9 -35 -9 -31 -6 -29'),
  blinkN: P('M18.8 -43.8 C23 -40.4 28.6 -40.2 32.4 -42.4'),
  happy: P('M18.8 -41.6 C21.8 -49.4 29.6 -49.4 32.4 -41.8'),
  koEyes: P('M20.5 -48.5 L31 -38 M31 -48.5 L20.5 -38'),
  browN: P('M16.8 -54 C22.2 -57 28.8 -55.6 34.4 -51 L33 -48 C28 -52 22.4 -53.2 17.4 -50.8 Z'),
  browNangry: P('M16.6 -56.4 C22.6 -57 29 -53.6 34.6 -48 L32.8 -45.4 C27.8 -49.8 22.6 -51.8 17.2 -52.8 Z'),
  noseLine: P('M33.5 -30.5 C35.5 -29.2 37 -29.8 37.4 -31'),
  // au repos aussi, le coin de la bouche tombe : personne ne sourit avant d'avoir gagné
  mouthCalm: P('M26 -16.8 C27.8 -19 31 -20 34.6 -19.2'),
  mouthFierce: P('M25.5 -19.6 C28.5 -20.6 32 -20.6 35 -19.4'),
  mouthOpen: P('M23 -23 C27 -25.5 34 -25.5 36.5 -22 C36 -14 27 -11.5 23 -20 Z'),
  mouthSmile: P('M23 -23 C27 -22 33 -22 36.5 -24.5 C36 -16 28 -12.5 23.5 -19 Z'),
  mouthO: ell(30.5, -19.5, 2.8, 3.6),
  mouthKo: P('M25 -21 C28 -23 33 -23 35.5 -20.5 C34.5 -16.5 27 -16 25 -21 Z'),
  teeth: P('M22 -24 L37 -24 L36.5 -20.6 C32 -22 27 -22 22.6 -20.4 Z'),
  mouthGrit: P('M22.5 -23 C27 -24.5 33 -24.5 36.5 -22.5 L36 -17 C31 -15.5 27 -15.5 23 -17 Z'),
  gritLines: P('M23 -20 L36 -20 M27 -23.8 L27 -16.2 M31.5 -24 L31.5 -16'),
  eyeShutN: P('M19.5 -48 L31 -43.4 L19.5 -38.6'),
};
/** Œil de profil : coin arrière (x0, y0), coin avant (x1, y1), sommet et creux des paupières. */
const almond = (x0: number, y0: number, x1: number, y1: number, top: number, bot: number) => {
  const dx = x1 - x0;
  const white = new Path2D();
  white.moveTo(x0, y0);
  white.bezierCurveTo(x0 + dx * 0.2, top, x0 + dx * 0.72, top, x1, y1);
  white.bezierCurveTo(x0 + dx * 0.74, bot, x0 + dx * 0.26, bot, x0, y0);
  white.closePath();
  const lid = new Path2D();
  lid.moveTo(x0 - 2.4, y0 - 1.4);
  lid.lineTo(x0, y0);
  lid.bezierCurveTo(x0 + dx * 0.2, top, x0 + dx * 0.72, top, x1, y1);
  const low = new Path2D();
  low.moveTo(x0 + dx * 0.32, bot + (y0 - bot) * 0.3);
  low.bezierCurveTo(x0 + dx * 0.48, bot + 0.7, x0 + dx * 0.72, bot + 0.5, x1 - dx * 0.06, y1 + 0.9);
  return { white, lid, low };
};
/* Un seul œil, comme dans un vrai profil : grosse pupille sombre tournée vers l'adversaire, double reflet. */
const EYES = [
  { ...almond(18.6, -44.6, 32.4, -42.4, -52.6, -35.2), px: 27.7, py: -43, prx: 4.2, pry: 5.2, hx: 29.1, hy: -46.3, hr: 1.5, h2x: 26.2, h2y: -39.8, h2r: 0.7 },
];

/* ================= Peintures, cicatrice, bandeau sur l'œil ================= */
const PAINT = {
  stripes: P('M6 -33.5 L18.5 -31.5 L17.5 -28.3 L6 -30.3 Z M7 -27 L16.5 -25.3 L15.6 -22.2 L7 -23.9 Z'),
  fangs: P('M8.5 -35 L13.5 -35 L11.2 -25.5 Z M15 -35 L19.5 -35 L17.4 -27.5 Z'),
  flame: P('M10 -24 C7.5 -29 10.5 -33.5 12 -37 C13 -33.6 15.5 -32 15 -28.5 C16.8 -30.4 17.6 -32.4 17.8 -34.6 C21 -30.6 20.2 -25.4 16.2 -23.4 C13.4 -22.2 11.2 -22.6 10 -24 Z'),
  rune: P('M20 -67 L20 -56.5 M15.6 -64.2 L24.4 -59.4 M15.6 -59.4 L24.4 -64.2'),
  scar: P('M18 -53 L24 -45 M21.5 -38 L28 -28 M19.5 -51.5 L22.5 -51 M24.4 -33.5 L26.8 -34.6 M22.8 -30.6 L25.3 -31.7'),
  patch: P('M19.6 -49.4 C23 -52.2 30.6 -52.2 33.4 -48.8 C35 -44.8 34.2 -38.4 31.2 -36.2 C27 -33.8 22.2 -34.4 20 -37.4 C18 -40.8 18 -46.2 19.6 -49.4 Z'),
  patchStrap: P('M20.4 -48.6 C6 -53.6 -14 -57 -32 -57.4 M32.8 -49.4 L36.6 -55'),
};

/* ================= Coiffures ================= */
const CAP = P('M-21 -13 C-29 -21 -34 -34 -33 -47 C-32 -62 -19 -76 1 -79 C17 -81 32 -73 38 -61 C31 -63 20 -62 11 -59 C3 -57 -4 -52 -8 -44 C-11 -36 -13 -25 -15 -14 Z');
const CAP_LINES = P('M-18 -66 C-10 -71 0 -73 10 -72 M-26 -50 C-24 -58 -18 -64 -10 -67');
const HAIR = {
  spiky: P('M-22 -12 C-30 -20 -36 -34 -34 -48 L-45 -50 L-34 -60 L-43 -74 L-24 -71 L-22 -90 L-6 -78 L4 -97 L14 -78 L29 -91 L28 -72 L43 -74 L34 -60 C26 -62 16 -60 8 -58 C0 -56 -6 -50 -10 -42 C-12 -34 -14 -24 -16 -14 Z'),
  spikyLines: P('M-10 -64 L-4 -77 M9 -65 L15 -77 M-24 -58 L-31 -66'),
  bun: circ(-11, -85, 11),
  bunLines: P('M-18 -88 C-14 -92 -8 -93 -4 -90 M-17 -82 C-12 -86 -6 -86 -3 -83'),
  bunTie: P('M-20.5 -77.5 L-2 -79.5 L-1 -74 L-19.5 -72 Z'),
  mohawk: P('M-26 -58 L-33 -79 L-15 -72 L-14 -95 L-1 -79 L6 -102 L14 -80 L27 -94 L27 -75 L40 -80 L35 -64 C20 -71 -2 -70 -26 -58 Z'),
  mohawkLines: P('M-14 -74 L-12 -86 M2 -76 L5 -90 M16 -75 L22 -86'),
  shaggy: P('M-20 -6 L-25 -12 C-32 -20 -36 -32 -35 -46 C-35 -64 -20 -80 2 -82 C21 -84 37 -74 42 -60 L35.5 -58.2 L37.5 -51.5 L30.5 -55.8 L29.8 -48.5 L23.6 -55 L19.2 -49.6 L15.6 -56 C8 -54.6 0 -50 -6 -43 C-10 -36 -12.5 -26 -14 -16 L-11 -5 L-16 -9.5 Z'),
  shaggyLines: P('M-22 -60 C-16 -68 -6 -73 6 -74 M-30 -36 C-29 -46 -24 -54 -16 -60 M12 -66 L22 -60'),
  braid: [0, 1, 2, 3, 4].map((i) => ({ x: -30 - i * 2.2, y: -30 + i * 11.5, rx: 6.6 - i * 0.6, ry: 7.4 - i * 0.5 })),
  braidTie: P('M-42.5 26 L-33.5 26 L-34 31 L-42 31 Z'),
  braidTuft: P('M-41.5 30 C-44 36 -42 42 -38 44 C-35 41 -33 36 -34.5 30 Z'),
  ponytail: P('M-22 -70 C-36 -72 -48 -62 -52 -46 C-55 -32 -52 -16 -46 -4 C-44 -14 -43 -24 -42 -34 C-40 -46 -34 -56 -24 -60 Z'),
  ponytailLines: P('M-30 -64 C-40 -56 -45 -42 -46 -26 M-26 -62 C-34 -54 -39 -44 -41 -32'),
  ponyTie: P('M-26.5 -71.5 L-19.5 -68.5 L-22 -61 L-29 -64.5 Z'),
  curls: [
    [-29, -22, 7], [-34, -34, 8], [-33, -48, 8.5], [-27, -61, 9], [-15, -72, 9.5], [0, -78, 9.5], [15, -78, 9], [28, -71, 8.5], [37, -62, 6.5],
  ] as [number, number, number][],
  crown: P('M-15 -75 L-13 -93 L-5 -83 L3 -98 L11 -83 L20 -93 L22 -75 C10 -78.5 -3 -78.5 -15 -75 Z'),
  crownGems: [circ(3, -86, 2.3), circ(-7, -80.4, 1.7), circ(14, -80.4, 1.7)],
  shine: P('M-16 -66 C-8 -73 4 -76 14 -74'),
  nape: P('M-33 -51 L-45 -48 L-35 -43 L-44 -36 L-33 -33 C-31 -25 -26 -19 -18 -14 C-15 -16 -13 -19 -12 -23 C-13 -32 -13 -42 -10 -51 Z'),
  napeSoft: P('M-31 -50 C-33 -40 -31 -28 -26 -20 C-22 -16 -19 -14 -17 -14 C-14 -18 -13 -24 -12.6 -30 C-13 -38 -12.6 -45 -10.4 -51 Z'),
};
const BEARD = {
  stubble: P('M-12 -13 C-4 -8 6 -4 14 -3 C22 -2 29 -4 33 -9 C34 -12 35 -15 35 -18 C31 -15 27 -14 24 -16 C18 -13 10 -14 4 -18 C-2 -20 -8 -24 -11 -27 Z'),
  mustache: P('M23.6 -22.6 C27.6 -25.4 33.4 -25.6 37.2 -23 L36.4 -20.6 C33.2 -22.4 28 -22.4 24.6 -20.4 Z'),
  goatee: P('M23.4 -14.4 C25 -10.2 26.2 -5 26.6 1 C28.6 -3.4 31.8 -8.6 33.6 -13.2 C30.4 -11.4 26.4 -11.6 23.4 -14.4 Z'),
  full: P('M5 -6 C16 -1 30 -5 34.5 -13.5 C35 -18 31 -18.5 29 -16 C22 -11.5 14 -13 8 -16 C5.5 -12.5 5 -9 5 -6 Z'),
  sideburn: P('M-7 -41 L-2.6 -41 C-1.6 -31 1.6 -21 6.4 -14.6 L2.4 -11.6 C-2.6 -19.6 -6 -30 -7 -41 Z'),
  viking: P('M2 -10 C8 -4 13 5 15 16 C17 24 21 30 26 35 C28 27 30 19 31 9 C34 3 36 -5 35 -13 C31 -15 29 -14 27 -16 C22 -12 14 -13 8 -16 C5 -14 3 -12 2 -10 Z'),
  vikingLines: P('M12 -8 C15 0 18 10 21 22 M20 -9 C22 0 24 10 25 20'),
  vikingRings: [P('M18.4 13 L27.6 13 L27.2 18 L18.6 18 Z'), P('M20.4 22.5 L27 22.5 L26.6 27 L20.8 27 Z')],
};

interface LeafPos {
  x: number;
  y: number;
  a: number;
  s: number;
}
function swing(dc: DC, px: number, py: number, k: number, draw: () => void) {
  const ctx = dc.ctx;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(dc.crest * k);
  ctx.translate(-px, -py);
  draw();
  ctx.restore();
}
type BZ = [number, number];
const HS = {
  horn: P('M-6 -60 C-20 -62 -33 -71 -35 -86 C-36 -97 -30 -106 -21 -111 C-25 -103 -27 -95 -25 -87 C-23 -78 -13 -71 3 -68 Z'),
  knot: P('M-30 -65 C-41 -67 -43 -53 -33 -51 C-28 -52 -27 -61 -30 -65 Z'),
  band: P('M-32 -62 C-10 -70 18 -70 38.5 -62 L37.5 -52.5 C18 -60 -8 -60 -31 -52.5 Z'),
};
const HORN_RINGS = (() => {
  const out1: BZ[] = [[-6, -60], [-20, -62], [-33, -71], [-35, -86]];
  const out2: BZ[] = [[-35, -86], [-36, -97], [-30, -106], [-21, -111]];
  const in1: BZ[] = [[-21, -111], [-25, -103], [-27, -95], [-25, -87]];
  const in2: BZ[] = [[-25, -87], [-23, -78], [-13, -71], [3, -68]];
  const p = new Path2D();
  for (const s of [0.3, 0.62]) {
    const a = bez(out1[0], out1[1], out1[2], out1[3], s);
    const b = bez(in2[0], in2[1], in2[2], in2[3], 1 - s);
    p.moveTo(a.x, a.y);
    p.quadraticCurveTo((a.x + b.x) / 2 - 1.5, (a.y + b.y) / 2 - 2, b.x, b.y);
  }
  const a = bez(out2[0], out2[1], out2[2], out2[3], 0.3);
  const b = bez(in1[0], in1[1], in1[2], in1[3], 0.7);
  p.moveTo(a.x, a.y);
  p.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 1.5, b.x, b.y);
  return p;
})();
const OL_NEAR: LeafPos[] = [];
const OL_FAR: LeafPos[] = [];
for (let i = 0; i < 11; i++) {
  const th = 0.22 + (i / 10) * 2.75;
  const x = 4 + 38 * Math.cos(th);
  const y = -67 + 7 * Math.sin(th);
  const dir = Math.atan2(7 * Math.cos(th), -38 * Math.sin(th));
  OL_NEAR.push({ x, y: y - 1.5, a: dir - Math.PI + 0.5, s: 1.1 }, { x: x + 1, y: y + 1.5, a: dir - Math.PI - 0.32, s: 0.96 });
}
for (let i = 0; i < 8; i++) {
  const th = Math.PI + 0.35 + (i / 7) * 2.45;
  const x = 4 + 38 * Math.cos(th);
  const y = -67 + 7 * Math.sin(th);
  const dir = Math.atan2(-7 * Math.cos(th), 38 * Math.sin(th));
  OL_FAR.push({ x, y: y - 1, a: dir - Math.PI + 0.5, s: 0.95 });
}

/* ================= Casques ================= */
export interface TailSpec {
  a: [number, number][];
  mat: keyof typeof RAW | 'prim' | 'sec' | 'band';
  /** matière précise (rubans d'un casque) */
  raw?: MatRaw;
  w?: number[];
  flat?: boolean;
  spec?: { n: number; seg: number }[];
}
/* ================= Rubans (bandeau, masque, couronne, écharpe) ================= */
export const HEADBAND_TAILS: TailSpec = { a: [[-37, -59], [-36, -54]], mat: 'band' };

/* ================= Dessin de la tête ================= */
function drawEyes(dc: DC) {
  const ctx = dc.ctx;
  const st = dc.face;
  if (st === 'hurt') {
    ink(ctx, HEAD.eyeShutN, 2.6);
    return;
  }
  if (st === 'ko') {
    ink(ctx, HEAD.koEyes, 2.4);
    return;
  }
  if (st === 'victory') {
    ink(ctx, HEAD.happy, 2.4);
    return;
  }
  if (dc.blink) {
    ink(ctx, HEAD.blinkN, 2.4);
    return;
  }
  const k = st === 'shout' ? 0.8 : st === 'dodge' ? 0.62 : st === 'fierce' ? 0.88 : 1;
  const eye = dc.m(RAW.eye);
  const iris = dc.look.eyeHex;
  const darkIris = !iris || iris.toLowerCase() === '#1b120c';
  for (const e of EYES) {
    solid(ctx, e.white, eye.b);
    ctx.save();
    ctx.clip(e.white);
    if (!darkIris) {
      solid(ctx, ell(e.px, e.py, e.prx * k, e.pry * k), iris);
      solid(ctx, ell(e.px + 0.3, e.py + 0.2, e.prx * k * 0.6, e.pry * k * 0.6), INK);
    } else solid(ctx, ell(e.px, e.py, e.prx * k, e.pry * k), INK);
    solid(ctx, circ(e.hx, e.hy, e.hr), '#FFFFFF');
    solid(ctx, circ(e.h2x, e.h2y, e.h2r), '#FFFFFF');
    ctx.restore();
    ink(ctx, e.low, 1.1);
    ink(ctx, e.lid, 3.3);
  }
}
function drawBrowsMouth(dc: DC) {
  const ctx = dc.ctx;
  const st = dc.face;
  ctx.save();
  if (st === 'hurt') ctx.translate(0, -2.5);
  else if (st === 'dodge' || st === 'victory') ctx.translate(0, -3.5);
  else if (st === 'shout') ctx.translate(0, 1);
  if (st === 'fierce' || st === 'shout') {
    solid(ctx, HEAD.browNangry, INK);
  } else {
    solid(ctx, HEAD.browN, INK);
  }
  ctx.restore();
  ink(ctx, HEAD.noseLine, 1.5);
  const mouth = dc.m(RAW.mouth);
  if (st === 'shout') {
    shp(ctx, HEAD.mouthOpen, mouth, { d: 0, lw: 1.6, wo: 0 });
    ctx.save();
    ctx.clip(HEAD.mouthOpen);
    solid(ctx, HEAD.teeth, '#FFF5E8');
    ctx.restore();
  } else if (st === 'victory') {
    shp(ctx, HEAD.mouthSmile, mouth, { d: 0, lw: 1.6, wo: 0 });
    ctx.save();
    ctx.clip(HEAD.mouthSmile);
    solid(ctx, HEAD.teeth, '#FFF5E8');
    ctx.restore();
  } else if (st === 'hurt') {
    shp(ctx, HEAD.mouthGrit, { b: '#FFF5E8', s: '#E8DCCB', l: '#FFFFFF' }, { d: 1, lw: 1.6, wo: 0 });
    ink(ctx, HEAD.gritLines, 1.1);
  } else if (st === 'dodge') {
    shp(ctx, HEAD.mouthO, mouth, { d: 0, lw: 1.4, wo: 0 });
  } else if (st === 'ko') {
    shp(ctx, HEAD.mouthKo, mouth, { d: 0, lw: 1.4, wo: 0 });
  } else if (st === 'fierce') ink(ctx, HEAD.mouthFierce, 2);
  else ink(ctx, HEAD.mouthCalm, 2);
}
function drawPaint(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const wp = a.warPaint ?? 'none';
  if (wp === 'stripes') {
    ctx.globalAlpha = 0.92;
    solid(ctx, PAINT.stripes, '#C8372A');
    ctx.globalAlpha = 1;
  } else if (wp === 'fangs') {
    shp(ctx, PAINT.fangs, { b: '#F6F1E6', s: '#D8CFBF', l: '#FFFFFF' }, { d: 0, lw: 0.9, wo: 0 });
  } else if (wp === 'flame') {
    ctx.globalAlpha = 0.95;
    solid(ctx, PAINT.flame, '#E8661F');
    ctx.globalAlpha = 1;
  } else if (wp === 'rune') {
    ink(ctx, PAINT.rune, 2.4, '#2C7FB8');
  }
  if (a.accessory === 'scar') ink(ctx, PAINT.scar, 1.6, '#8F2A22');
}
function drawBeard(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const b = a.beardStyle ?? 'none';
  if (b === 'none') return;
  const hair = dc.m(dc.look.hair);
  if (b === 'stubble') {
    ctx.globalAlpha = 0.34;
    solid(ctx, BEARD.stubble, hair.b);
    ctx.globalAlpha = 1;
    return;
  }
  if (b === 'goatee') {
    shp(ctx, BEARD.goatee, hair, { d: 1.5, rim: 0.8, lw: 1.6 });
    shp(ctx, BEARD.mustache, hair, { d: 1, lw: 1.4 });
    return;
  }
  if (b === 'full_beard') {
    shp(ctx, BEARD.sideburn, hair, { d: 1.5, lw: 1.6 });
    shp(ctx, BEARD.full, hair, { d: 2.5, rim: 1, lw: 1.8 });
    shp(ctx, BEARD.mustache, hair, { d: 1, lw: 1.4 });
    return;
  }
  // viking : longue barbe tressée, anneaux d'or
  shp(ctx, BEARD.sideburn, hair, { d: 1.5, lw: 1.6 });
  shp(ctx, BEARD.viking, hair, { d: 3, rim: 1.2, lw: 2 });
  ink(ctx, BEARD.vikingLines, 1.1, INK_SOFT);
  shp(ctx, BEARD.mustache, hair, { d: 1, lw: 1.4 });
  for (const r of BEARD.vikingRings) shp(ctx, r, dc.m(RAW.gold), { d: 1, rim: 0.8, lw: 1.3 });
}
/** Mèches de derrière (natte, queue de cheval) : dessinées avant la tête. */
function drawHairBack(dc: DC, a: BruteAppearance) {
  const hair = dc.m(dc.look.hair);
  if (a.hairStyle === 'ponytail') {
    swing(dc, -24, -66, 0.9, () => bloc(dc, `queue|${dc.look.cle}`, () => TETE, ({ ctx }) => {
      shp(ctx, HAIR.ponytail, hair, { d: 4, rim: 1.4, lw: 2.2 });
      ink(ctx, HAIR.ponytailLines, 1.2, INK_SOFT);
    }));
  } else if (a.hairStyle === 'braid') {
    swing(dc, -28, -36, 0.8, () => bloc(dc, `natte|${dc.look.cle}`, () => TETE, ({ ctx }) => {
      for (let i = HAIR.braid.length - 1; i >= 0; i--) {
        const s = HAIR.braid[i];
        shp(ctx, ell(s.x, s.y, s.rx, s.ry), hair, { d: 2, rim: 1, lw: 1.8 });
      }
      shp(ctx, HAIR.braidTuft, hair, { d: 1.5, lw: 1.6 });
      shp(ctx, HAIR.braidTie, dc.m(dc.look.sec), { d: 1, lw: 1.4 });
    }));
  }
}
function drawHairFront(dc: DC, a: BruteAppearance, mode: 'full' | 'nape') {
  const ctx = dc.ctx;
  const hair = dc.m(dc.look.hair);
  const st = a.hairStyle;
  if (st === 'bald') {
    ink(ctx, HAIR.shine, 2.6, dc.m(dc.look.skin).l);
    return;
  }
  if (mode === 'nape') {
    if (st === 'mohawk') return;
    shp(ctx, st === 'spiky' || st === 'shaggy' ? HAIR.nape : HAIR.napeSoft, hair, { d: 3, rim: 1.4, lw: 2.2 });
    return;
  }
  switch (st) {
    case 'spiky':
      shp(ctx, HAIR.spiky, hair, { d: 6, rim: 2.4 });
      ink(ctx, HAIR.spikyLines, 1.4);
      return;
    case 'topknot':
      shp(ctx, HAIR.bun, hair, { d: 3, rim: 1.6, lw: 2.2 });
      ink(ctx, HAIR.bunLines, 1.2, INK_SOFT);
      shp(ctx, CAP, hair, { d: 5, rim: 2 });
      ink(ctx, CAP_LINES, 1.2, INK_SOFT);
      shp(ctx, HAIR.bunTie, dc.m(dc.look.sec), { d: 1.2, rim: 0.8, lw: 1.6 });
      return;
    case 'mohawk':
      ctx.globalAlpha = 0.55;
      solid(ctx, CAP, dc.m(dc.look.shaved).b);
      ctx.globalAlpha = 1;
      shp(ctx, HAIR.mohawk, hair, { d: 5, rim: 2 });
      ink(ctx, HAIR.mohawkLines, 1.3);
      return;
    case 'shaggy':
      shp(ctx, HAIR.shaggy, hair, { d: 6, rim: 2.2 });
      ink(ctx, HAIR.shaggyLines, 1.3, INK_SOFT);
      return;
    case 'curls': {
      shp(ctx, CAP, hair, { d: 5, rim: 1.6 });
      for (const [x, y, r] of HAIR.curls) shp(ctx, circ(x, y, r), hair, { d: 2.4, rim: 1.2, lw: 2 });
      return;
    }
    case 'horned': {
      const bone = dc.m(RAW.bone);
      ctx.save();
      ctx.translate(30, -22);
      ctx.scale(0.62, 0.62);
      shp(ctx, HS.horn, dc.mf(RAW.bone), { d: 4, rim: 1.2, lw: 3 });
      ctx.restore();
      shp(ctx, CAP, hair, { d: 5, rim: 2 });
      ink(ctx, CAP_LINES, 1.2, INK_SOFT);
      ctx.save();
      ctx.translate(8, -30);
      ctx.scale(0.62, 0.62);
      shp(ctx, HS.horn, bone, { d: 4, rim: 1.6, lw: 3 });
      ink(ctx, HORN_RINGS, 1.8);
      ctx.restore();
      return;
    }
    case 'crown':
      shp(ctx, CAP, hair, { d: 5, rim: 2 });
      ink(ctx, CAP_LINES, 1.2, INK_SOFT);
      shp(ctx, HAIR.crown, dc.m(RAW.gold), { d: 2.4, rim: 1.4, lw: 2 });
      HAIR.crownGems.forEach((g, i) => shp(ctx, g, dc.m(i ? RAW.gemB : RAW.gemR), { d: 0.8, rim: 0.6, lw: 1 }));
      return;
    default:
      // braid, ponytail : calotte lisse (la natte ou la queue est déjà dessinée derrière)
      shp(ctx, CAP, hair, { d: 5, rim: 2 });
      ink(ctx, CAP_LINES, 1.2, INK_SOFT);
      if (st === 'ponytail') shp(ctx, HAIR.ponyTie, dc.m(dc.look.sec), { d: 1, lw: 1.4 });
  }
}

/** Place de la tête nue, mesurée sur toutes les coiffures, barbes et accessoires. */
const TETE: Cadre = { x0: -63, y0: -113, x1: 54, y1: 54 };
/** Tête complète dans son repère (pivot en haut du cou). */
export function drawHead(dc: DC, a: BruteAppearance, helmId: GearId | null | undefined) {
  const H = casqueDe(helmId);
  const cheveux = H?.ch ?? 'full';
  if (H) dessineCasque(dc, helmId!, 'profil', 'dos');
  if (cheveux !== 'none') drawHairBack(dc, a);
  // un casque où rien ne se balance tient dans le même calque que la tête
  const entier = !!H && casqueFige(helmId!, 'profil');
  bloc(dc, `tete|${dc.look.cle}|${a.hairStyle}|${a.beardStyle}|${a.accessory}|${a.warPaint}|${helmId ?? ''}|${dc.face}|${dc.blink}`, () => (entier ? reunir(TETE, cadreCasque(helmId!, 'profil')) ?? TETE : TETE), (d) => {
    visage(d, a, H, cheveux);
    if (entier) devant(d, helmId!);
  });
  if (H && !entier) devant(dc, helmId!);
}
function devant(dc: DC, helmId: string) {
  dc.yeux = () => drawEyes(dc);
  dessineCasque(dc, helmId, 'profil', 'devant');
  dc.yeux = undefined;
}
function visage(dc: DC, a: BruteAppearance, H: ReturnType<typeof casqueDe>, cheveux: 'full' | 'nape' | 'none') {
  const ctx = dc.ctx;
  const skin = dc.m(dc.look.skin);
  shp(ctx, HEAD.head, skin, {
    d: 6,
    rim: 2.2,
    extra: (c) => {
      solid(c, HEAD.foreheadShade, skin.s);
      solid(c, HEAD.jawShade, skin.s);
    },
  });
  if (cheveux !== 'none') drawHairFront(dc, a, cheveux);
  if (!H || H.or) {
    shp(ctx, HEAD.ear, skin, { d: 2.5, rim: 1.2, lw: 1.8 });
    ink(ctx, HEAD.earLine, 1.2);
  }
  drawPaint(dc, a);
  drawEyes(dc);
  if (a.accessory === 'eyepatch' && H?.couvre !== 'visage') {
    shp(ctx, PAINT.patch, dc.m(RAW.darkLeather), { d: 1.5, lw: 1.8 });
    ink(ctx, PAINT.patchStrap, 3.2);
    ink(ctx, PAINT.patchStrap, 1.4, dc.m(RAW.darkLeather).b);
  }
  drawBrowsMouth(dc);
  if (!H?.couvre) drawBeard(dc, a);
  if (!H && a.accessory === 'headband') {
    const band = dc.m(rawOf('#D23B2C'));
    shp(ctx, HS.band, band, { d: 3, rim: 1.5, lw: 2.2 });
    shp(ctx, HS.knot, band, { d: 2.5, lw: 2 });
  }
}
/** Rubans qui flottent derrière la tête selon l'accessoire et le casque. */
const RUBANS = new Map<string, TailSpec | null>();
export function tailsFor(a: BruteAppearance, helmId: GearId | null | undefined): TailSpec | null {
  if (helmId) {
    if (!RUBANS.has(helmId)) {
      const r = rubansDe(helmId);
      RUBANS.set(helmId, r ? { a: [[-37, r.y - 2], [-36, r.y + 3]], mat: 'mask', raw: r.raw, w: [4.4, 3.8], flat: true, spec: [{ n: 4, seg: 7 }, { n: 3, seg: 7 }] } : null);
    }
    return RUBANS.get(helmId)!;
  }
  if (a.accessory === 'headband') return HEADBAND_TAILS;
  return null;
}
