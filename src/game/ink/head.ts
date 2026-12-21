// Têtes : visage de trois quarts, expressions, coiffures, barbes, peintures et casques.
// Repère de la tête : pivot en haut du cou, visage tourné vers +x.
import { GEAR } from '../catalog';
import type { BruteAppearance, GearId } from '../types';
import { bez, bezAng, circ, ell, ink, INK, INK_SOFT, lerp, MatRaw, P, rad, shp, solid, sparkleAt, sparkleSize } from './core';
import type { DC } from './dc';
import { RAW, RawKey, rawOf, rawShade, toHex } from './palette';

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
  mouthCalm: P('M26.5 -18.5 C29.5 -17.2 32 -17.6 34.2 -19.4'),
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

/* ================= Casques : formes (portées de la démo) ================= */
function plume(o: { cx: number; cy: number; rx: number; ry: number; a0: number; a1: number; n: number; k: number; icx: number; icy: number; irx: number; iry: number }) {
  const pt = (a: number, k: number): [number, number] => [o.cx + Math.cos(a) * o.rx * k, o.cy + Math.sin(a) * o.ry * k];
  const pi = (a: number): [number, number] => [o.icx + Math.cos(a) * o.irx, o.icy + Math.sin(a) * o.iry];
  const p = new Path2D();
  p.moveTo(...pi(o.a0));
  p.lineTo(...pt(o.a0, 1));
  for (let i = 0; i < o.n; i++) {
    const am = o.a0 + ((o.a1 - o.a0) * (i + 0.5)) / o.n;
    const ae = o.a0 + ((o.a1 - o.a0) * (i + 1)) / o.n;
    p.quadraticCurveTo(...pt(am, o.k), ...pt(ae, 1));
  }
  for (let i = 0; i <= 16; i++) p.lineTo(...pi(o.a1 + ((o.a0 - o.a1) * i) / 16));
  p.closePath();
  const lines = new Path2D();
  for (let i = 1; i < o.n; i++) {
    const a = o.a0 + ((o.a1 - o.a0) * i) / o.n;
    const A = pi(a);
    const B = pt(a, 0.96);
    lines.moveTo(lerp(A[0], B[0], 0.5), lerp(A[1], B[1], 0.5));
    lines.lineTo(B[0], B[1]);
  }
  return { p, lines };
}
const LEAF = P('M0 0 C-3.5 -3.4 -10 -3.6 -14 0 C-10 3.2 -3.5 3 0 0 Z');
const LEAF_RIB = P('M-1.5 0 L-11 0');
interface LeafPos {
  x: number;
  y: number;
  a: number;
  s: number;
}
function leaf(dc: DC, l: LeafPos, c: ReturnType<DC['m']>) {
  const ctx = dc.ctx;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(l.a);
  ctx.scale(l.s, l.s);
  shp(ctx, LEAF, c, { d: 1.4, rim: 0.9, lw: 1.1, wo: 0.6 });
  ink(ctx, LEAF_RIB, 0.8, 'rgba(42,24,16,.5)');
  ctx.restore();
}
function crystal(h: number, w: number) {
  return {
    p: P(`M0 0 L${-w} ${-h * 0.2} L${-w * 0.8} ${-h * 0.78} L0 ${-h} L${w * 0.8} ${-h * 0.78} L${w} ${-h * 0.2} Z`),
    facet: P(`M${-w * 0.4} ${-h * 0.24} L${-w * 0.34} ${-h * 0.74}`),
  };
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
function sparkle(dc: DC, x: number, y: number, size: number, phase: number) {
  if (dc.flash) return;
  sparkleAt(dc.ctx, x, y, sparkleSize(dc.t, phase, size, dc.fixedSpark));
}
type BZ = [number, number];
const HS = {
  glPlume: plume({ cx: 2, cy: -74, rx: 30, ry: 22, a0: rad(-28), a1: rad(-188), n: 8, k: 1.12, icx: 3, icy: -70, irx: 22, iry: 10 }),
  glDome: P('M-34 -50 C-37 -68 -20 -84 4 -85 C27 -86 42 -72 41 -58 L40 -55 C18 -62 -8 -62 -34 -50 Z'),
  glLine: P('M-30 -61 C-6 -71 18 -72 40 -66'),
  glRim: P('M-36 -54 C-8 -66 18 -66 43 -60 L42 -53 C18 -59.5 -8 -59.5 -35 -47 Z'),
  spPlume: plume({ cx: -4, cy: -72, rx: 47, ry: 46, a0: rad(-14), a1: rad(-206), n: 11, k: 1.1, icx: 0, icy: -64, irx: 26, iry: 16 }),
  spShell: P('M-37 -40 C-39 -63 -24 -84 2 -86 C27 -88 43 -73 43 -57 C43 -51 44 -46 44 -42 L46 -34 C46 -30 44 -28 41 -28 L34 -29.5 C28 -30 25.5 -28 25 -24 L24.5 -10 C24.2 -5.5 23 -2.5 20.5 0 C12 -1 2 -5 -6 -10 C-14 -15 -24 -16.5 -35 -15 C-42 -16 -45 -22 -41 -31 Z M6 -45 C8 -52 19 -54 22.5 -48 C22 -41 15 -36 7.5 -39.5 Z M26 -47 C27.5 -52 34 -52.5 36.5 -48 C36 -42 31 -38.5 27 -41.5 Z'),
  spHoles: P('M6 -45 C8 -52 19 -54 22.5 -48 C22 -41 15 -36 7.5 -39.5 Z M26 -47 C27.5 -52 34 -52.5 36.5 -48 C36 -42 31 -38.5 27 -41.5 Z'),
  spBrow: P('M-6 -56.5 C10 -60 28 -60.5 44.5 -56.5 L44.5 -52.5 C28 -56.5 10 -56 -6 -52.5 Z'),
  spLines: P('M0 -40 C2 -30 8 -18 16 -8 M-31 -22 C-27 -30 -27 -40 -31 -48 M2 -30 C2 -24 8 -22 11 -26 C13 -29 10 -32 7 -30'),
  spStand: P('M-7 -85 C-5 -91 7 -91 9 -85 L7 -83 L-5 -83 Z'),
  cnDome: P('M-34 -51 C-36 -69 -19 -85 4 -86 C27 -87 41 -74 41 -60 L40 -57 C18 -63 -8 -63 -34 -51 Z'),
  cnLines: P('M4 -86 C9 -76 11 -67 11 -61'),
  horn: P('M-6 -60 C-20 -62 -33 -71 -35 -86 C-36 -97 -30 -106 -21 -111 C-25 -103 -27 -95 -25 -87 C-23 -78 -13 -71 3 -68 Z'),
  hornSocket: P('M-10 -57 C-12 -62 -8 -68 -2 -70 L5 -66 C0 -64 -3 -60 -3 -55 Z'),
  foTip: P('M-30 -84 C-44 -85 -58 -79 -68 -66 C-62 -64 -55 -64 -49 -66 C-43 -68 -37 -70 -31 -70 Z'),
  foHood: P('M43 -59 C42 -74 26 -87 4 -88 C-14 -89 -30 -84 -38 -74 C-44 -66 -44 -56 -42 -46 C-41 -32 -44 -16 -50 0 C-30 7 8 9 36 3 C38 -1 36 -5 31 -6 C22 -4 10 -3 6 -10 C3 -24 2 -44 6 -58 C12 -65 28 -66 39 -63 Z'),
  foLining: P('M31 -6 C22 -4 10 -3 6 -10 C3 -24 2 -44 6 -58 C12 -65 28 -66 39 -63 L43 -59 L44 -64 C30 -71 10 -70 1 -61 C-3 -46 -3 -24 1 -8 C6 2 22 1 33 -1 Z'),
  foFringe: P('M7 -60.5 C11 -66 22 -68 38 -65 L40 -62 C35 -63 31 -62.5 28 -61 C29 -59.5 30.5 -58.5 32.5 -58 C27 -57.8 24 -59 22.5 -61 C21.5 -59.5 21.8 -58 23 -57 C18 -57.5 15.5 -59 15 -61.5 C13.5 -60 13 -58.5 13.5 -57.5 C10 -58 8 -59 7 -60.5 Z'),
  foFolds: P('M-22 -80 C-28 -66 -30 -50 -31 -34 M-8 -84 C-12 -74 -14 -66 -14 -60 M-36 -8 C-30 -2 -22 2 -14 3 M14 2 C20 4 26 4 31 2'),
  foTrim: P('M43 -59 C42 -74 26 -87 4 -88 C-14 -89 -30 -84 -38 -74 L-35 -71 C-27 -80 -13 -84 4 -84 C24 -83 38 -72 39 -62 Z'),
  arBand: P('M-32 -63.5 C-10 -71.5 18 -71.5 38.5 -63.5 L38.2 -59.5 C18 -66.5 -8 -66.5 -31.6 -59.5 Z'),
  arSetting: P('M18.5 -66.5 C20 -63 28 -63 29.5 -66.5 L28 -61.5 C26 -59.5 22 -59.5 20 -61.5 Z'),
  muMask: P('M-2 -34.5 C8 -35 18 -34.2 24 -35 C29 -35.6 34 -37.6 37.5 -37.5 C40 -36 42.2 -33.5 43 -31.6 C43.4 -29.8 41.6 -28.4 39 -28.2 C39.4 -25.5 39.6 -22.5 38.4 -20 C38.8 -16.5 38.2 -13 36.8 -10.5 C35 -6.5 31 -2.5 25 -1 C18 0.3 11 -0.8 5 -3.5 C0.5 -5.5 -2.5 -9 -3 -14 C-3.4 -21 -3 -28 -2 -34.5 Z'),
  muStrap: P('M-33 -36 L-1 -35 L-1.5 -27.5 L-32 -28 Z'),
  muKnot: P('M-31 -37.5 C-40 -39.5 -42 -27 -33 -25 C-28.5 -26 -27.5 -34 -31 -37.5 Z'),
  muFolds: P('M33 -28 C30 -21 27 -14 23 -7 M38 -24 C35.5 -17 32.5 -11 28.5 -5.5 M2 -31.5 C10 -32 19 -31 25 -32'),
  cqPlume: plume({ cx: -2, cy: -76, rx: 46, ry: 56, a0: rad(-12), a1: rad(-204), n: 13, k: 1.1, icx: 2, icy: -68, irx: 26, iry: 16 }),
  cqDome: P('M-35 -51 C-37 -71 -20 -89 4 -90 C29 -91 43 -76 42 -60 L41 -56 C18 -62.5 -8 -62.5 -35 -50 Z'),
  cqLines: P('M4 -90 C10 -78 12 -68 12 -63 M-26 -74 C-12 -82 8 -85 26 -81'),
  cqBand: P('M-37 -54.5 C-8 -66.5 18 -67 44 -61 L43 -53.5 C18 -60 -8 -60 -36 -47.5 Z'),
  cqVisor: P('M31 -60.5 C39 -63.5 48 -61.5 52 -56.5 C47 -53 41 -53 35 -54 Z'),
  cqNeck: P('M-33 -52 C-43 -50 -51 -44 -55 -35 C-56 -31 -52 -30 -49 -33 C-43 -39 -37 -42 -31 -44 Z'),
  cqCheek: P('M-13 -52 L7 -54 C9 -46 10 -37 8 -29 C6 -22 1 -18 -5 -18 C-10 -25 -13 -38 -13 -52 Z'),
  cqCheekLine: P('M3 -48 C5 -40 5.5 -32 3.5 -25'),
  cqCheekSet: circ(-3, -39, 3.8),
  cqCheekRuby: circ(-3, -39, 2.5),
  cqHolder: P('M-9 -88 C-6 -95 10 -95 13 -88 L11 -85 L-7 -85 Z'),
  cqSetting: circ(25, -62.5, 5),
  cqRuby: circ(25, -62.5, 3.4),
  olMedal: circ(36, -64.5, 4.4),
  olGem: circ(36, -64.5, 2.8),
  knot: P('M-30 -65 C-41 -67 -43 -53 -33 -51 C-28 -52 -27 -61 -30 -65 Z'),
  band: P('M-32 -62 C-10 -70 18 -70 38.5 -62 L37.5 -52.5 C18 -60 -8 -60 -31 -52.5 Z'),
  // nouvelles formes
  ironCrown: P('M-33 -60 C-10 -68 18 -68 39 -61 L38 -54 C18 -60.5 -8 -60.5 -32 -53 Z M-30 -61 L-30 -74 L-22 -66 Z M-12 -66 L-8 -84 L-2 -67.5 Z M10 -67.6 L16 -87 L20 -67.4 Z M30 -64.5 L36 -78 L38 -62 Z'),
  ironCrownLines: P('M-31 -57 C-8 -64 18 -64 38.5 -57.5'),
  titanBand: P('M-33 -61 C-10 -70 18 -70 39 -62 L38.4 -55 C18 -62 -8 -62 -32.4 -54 Z'),
  titanWing: P('M-26 -62 C-34 -70 -38 -80 -36 -92 C-31 -84 -26 -80 -18 -77 C-24 -82 -26 -88 -25 -96 C-19 -86 -13 -80 -6 -76 L-12 -64 Z'),
  titanSet: P('M15 -78 L22 -70 L15 -61 L8 -70 Z'),
  titanGem: P('M15 -75.5 L19.6 -70 L15 -64 L10.4 -70 Z'),
  tiaraStar: P('M22 -98 L25 -86 L36 -84 L27 -77 L30 -66 L22 -73 L14 -66 L17 -77 L8 -84 L19 -86 Z'),
  obCrest: P('M-30 -66 L-26 -80 L-18 -74 L-12 -91 L-4 -80 L4 -96 L10 -84 L20 -92 L22 -80 C8 -84 -12 -80 -30 -66 Z'),
  stormFin: P('M-28 -62 C-38 -66 -48 -76 -52 -90 C-44 -84 -36 -82 -28 -82 C-36 -86 -40 -94 -40 -102 C-30 -92 -20 -86 -10 -84 Z'),
  stormBolt: P('M2 -80 L-4 -70 L1 -70 L-3 -60 L7 -72 L2 -72 L6 -80 Z'),
  pisteurCap: P('M-34 -50 C-36 -68 -19 -83 4 -84 C26 -85 40 -73 40 -60 L39 -56 C18 -62 -8 -62 -34 -50 Z'),
  pisteurSeams: P('M4 -84 C8 -75 10 -66 10 -61 M-16 -78 C-12 -70 -10 -62 -10 -57'),
  feather: P('M-26 -66 C-34 -76 -42 -92 -40 -108 C-34 -96 -28 -86 -22 -72 Z'),
  featherRib: P('M-25 -68 C-31 -80 -36 -94 -38.5 -104'),
  dragonShell: P('M-37 -40 C-39 -63 -24 -84 2 -86 C27 -88 43 -73 43 -57 C43 -51 44 -46 44 -42 L48 -34 C48 -30 46 -28 42 -28 L36 -28.5 L35 -24 L31.5 -27 L29 -22.5 L27 -27 C25.5 -26 25 -22 24.5 -14 C24 -6 22 -2 19 0 C12 -1 2 -5 -6 -10 C-14 -15 -24 -16.5 -35 -15 C-42 -16 -45 -22 -41 -31 Z M6 -45 C8 -52 19 -54 22.5 -48 C22 -41 15 -36 7.5 -39.5 Z M26 -47 C27.5 -52 34 -52.5 36.5 -48 C36 -42 31 -38.5 27 -41.5 Z'),
  dragonScales: P('M-24 -74 C-20 -70 -14 -70 -10 -74 M-8 -80 C-4 -76 2 -76 6 -80 M10 -80 C14 -76 20 -76 24 -79 M-30 -58 C-26 -54 -20 -54 -16 -58 M-14 -64 C-10 -60 -4 -60 0 -64 M-34 -40 C-30 -36 -24 -36 -20 -40'),
  dragonHorn: P('M-14 -80 C-26 -84 -42 -86 -56 -80 C-46 -90 -32 -96 -18 -92 Z'),
  dragonHorn2: P('M2 -84 C-6 -94 -18 -106 -32 -110 C-20 -100 -12 -92 -8 -82 Z'),
  spectreMask: P('M3 -63 C16 -68 36 -66 42 -55 C44.5 -47 44.4 -38 42.6 -29.5 C40.4 -17 34 -7 22 -3.6 C12 -1.4 4 -6 2.2 -14 C0 -30 0 -48 3 -63 Z M6 -45 C8 -52 19 -54 22.5 -48 C22 -41 15 -36 7.5 -39.5 Z M26 -47 C27.5 -52 34 -52.5 36.5 -48 C36 -42 31 -38.5 27 -41.5 Z'),
  spectreLines: P('M10 -30 C16 -26 26 -26 34 -30 M14 -20 C20 -17 27 -17 32 -21 M22 -60 L22 -55'),
  eclipse: circ(23, -70.5, 5.6),
  eclipseCut: circ(25.6, -72.4, 4.4),
  // Nouveaux skins de casques (6 silhouettes inédites)
  knightHelm: P('M-34 -12 L-37 -56 C-37 -76 -16 -90 6 -90 C28 -90 42 -76 43 -54 L41 -14 C24 -4 -8 -4 -34 -12 Z'),
  knightSlit: P('M4 -48 L41 -48 L41 -41 L4 -41 Z'),
  knightCross: P('M22 -56 L26 -56 L26 -20 L22 -20 Z M10 -46 L38 -46 L38 -43 L10 -43 Z'),
  wolfHood: P('M-38 -14 C-42 -34 -42 -60 -34 -76 C-24 -88 2 -92 22 -86 C36 -80 46 -68 48 -54 L36 -58 L30 -50 L22 -58 L12 -52 C6 -42 6 -24 10 -8 C-4 -2 -24 -4 -38 -14 Z'),
  wolfEars: P('M-16 -84 L-26 -112 L-2 -90 Z M8 -86 L4 -114 L22 -88 Z'),
  wolfFangs: P('M24 -58 L28 -47 L33 -57 Z M34 -57 L39 -47 L43 -55 Z'),
  oniMask: P('M4 -60 C16 -66 36 -64 42 -52 C45 -42 44 -28 40 -16 C34 -4 20 0 8 -4 C2 -10 0 -22 1 -36 Z M7 -46 C10 -52 20 -53 23 -47 C22 -41 14 -38 8 -41 Z M27 -47 C29 -52 36 -52 38 -47 C37 -41 31 -39 27 -42 Z'),
  oniTusks: P('M20 -16 L24 -27 L29 -15 Z M31 -17 L36 -27 L39 -16 Z'),
  oniHorns: P('M-4 -66 C-12 -82 -8 -102 4 -112 C2 -98 4 -86 10 -76 Z M24 -68 C22 -86 30 -100 42 -108 C36 -94 34 -84 36 -72 Z'),
  wizBrim: P('M-52 -52 C-24 -62 24 -62 56 -52 C32 -44 -22 -44 -52 -52 Z'),
  wizCone: P('M-34 -54 L-12 -118 L-28 -126 L12 -102 L34 -54 Z'),
  wizBand: P('M-32 -57 C-10 -63 14 -63 32 -57 L30 -50 C12 -55 -10 -55 -30 -50 Z'),
  wizBuckle: P('M14 -58 L24 -58 L24 -49 L14 -49 Z'),
  sunCrown: P('M-33 -60 C-10 -68 18 -68 39 -60 L38 -53 C18 -60 -8 -60 -32 -53 Z M-28 -61 L-36 -84 L-18 -65 Z M-12 -66 L-14 -94 L-2 -68 Z M4 -68 L10 -100 L16 -68 Z M22 -66 L34 -92 L32 -63 Z M34 -62 L48 -78 L38 -56 Z'),
  valkWing: P('M-8 -66 C-24 -76 -42 -92 -48 -114 C-34 -102 -24 -94 -12 -90 C-22 -96 -28 -104 -30 -116 C-16 -100 -4 -90 10 -84 L2 -66 Z'),
};
const RIV_GL = [0.1, 0.28, 0.46, 0.64, 0.82, 0.95].map((t) => {
  const q = bez([-35.5, -50.5], [-8, -62.75], [18, -62.75], [42.5, -56.5], t);
  return circ(q.x, q.y, 1.7);
});
const RIV_CN = [[7.5, -80], [10, -70]].map(([x, y]) => circ(x, y, 1.5));
const FUR = (() => {
  const top: BZ[] = [[-37, -55], [-8, -67], [18, -67.5], [44, -61.5]];
  const bot: BZ[] = [[43, -54], [18, -60.5], [-8, -60.5], [-36, -47]];
  const p = new Path2D();
  p.moveTo(...top[0]);
  p.bezierCurveTo(...top[1], ...top[2], ...top[3]);
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = bez(bot[0], bot[1], bot[2], bot[3], t);
    p.lineTo(q.x, q.y + (i % 2 ? (t < 0.5 ? 2.2 : 4.2) : -0.8));
  }
  p.closePath();
  const lines = new Path2D();
  for (let i = 1; i < n; i += 2) {
    const t = i / n;
    const a = bez(bot[0], bot[1], bot[2], bot[3], t);
    const b = bez(top[3], top[2], top[1], top[0], t);
    lines.moveTo(lerp(a.x, b.x, 0.25), lerp(a.y, b.y, 0.25));
    lines.lineTo(lerp(a.x, b.x, 0.62), lerp(a.y, b.y, 0.62));
  }
  return { p, lines };
})();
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
const AR_CRYSTALS = [
  { t: 0.45, h: 10, w: 2.6, a: -0.3 },
  { t: 0.66, h: 14, w: 3.2, a: -0.2 },
  { t: 0.97, h: 8, w: 2.2, a: 0.3 },
  { t: 0.88, h: 13, w: 3, a: 0.2 },
  { t: 0.78, h: 23, w: 4.2, a: 0 },
].map((c) => {
  const q = bez([-32, -63.5], [-10, -71.5], [18, -71.5], [38.5, -63.5], c.t);
  return { x: q.x, y: q.y + 1.5, a: c.a, h: c.h, ...crystal(c.h, c.w) };
});
const CQ_LEAVES: LeafPos[] = Array.from({ length: 10 }, (_, i) => {
  const t = 0.07 + i * 0.094;
  const c: BZ[] = [[-36.5, -51], [-8, -63.25], [18, -63.5], [43.5, -57.25]];
  const q = bez(c[0], c[1], c[2], c[3], t);
  return { x: q.x, y: q.y, a: bezAng(c[0], c[1], c[2], c[3], t) + (i % 2 ? 0.42 : -0.42), s: 0.62 };
});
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

/* ================= Yeux derrière une visière ================= */
const VISOR_EYES = [
  { x: 31.2, y: -45.6, rx: 3.0, ry: 4.4, px: 32.0, py: -45.3, prx: 1.9, pry: 3.0, hx: 32.6, hy: -47.1, hr: 0.75 },
  { x: 14.9, y: -45.2, rx: 4.4, ry: 5.0, px: 16.7, py: -44.8, prx: 2.7, pry: 3.4, hx: 17.8, hy: -46.7, hr: 1.0 },
];
const VISOR_SHUT = P('M11 -48.6 L18 -45 L11.2 -41.4 M33.8 -48.6 L29.2 -45.4 L33.8 -42.2');
const VISOR_BLINK = P('M11 -45 C13.5 -43.6 16.5 -43.6 19 -45 M29 -45.4 C30.6 -44.4 32.2 -44.4 33.6 -45.4');
const VISOR_ANGRY = P('M8 -53 L23 -53 L23 -46.6 L8 -50.4 Z M25 -53 L38 -53 L38 -50.4 L25 -47.2 Z');
function visorEyes(dc: DC, holes: Path2D, glow?: string) {
  const ctx = dc.ctx;
  const st = dc.face;
  const visor = dc.m(RAW.visor);
  const eye = dc.m(RAW.eye);
  ctx.save();
  ctx.clip(holes);
  solid(ctx, holes, visor.b);
  if (st === 'hurt' || st === 'ko') {
    ink(ctx, VISOR_SHUT, 4.2);
    ink(ctx, VISOR_SHUT, 2.1, glow ?? eye.b);
  } else if (dc.blink) {
    ink(ctx, VISOR_BLINK, 3.6);
    ink(ctx, VISOR_BLINK, 1.7, glow ?? eye.b);
  } else {
    const k = st === 'shout' ? 0.8 : 1;
    for (const e of VISOR_EYES) {
      const w = ell(e.x, e.y, e.rx, e.ry);
      solid(ctx, w, glow ?? eye.b);
      ink(ctx, w, 1.3);
      solid(ctx, ell(e.px, e.py, e.prx * k, e.pry * k), INK);
      solid(ctx, circ(e.hx, e.hy, e.hr), '#FFFFFF');
    }
    if (st === 'shout' || st === 'fierce') solid(ctx, VISOR_ANGRY, visor.b);
  }
  ctx.restore();
}

/* ================= Casques ================= */
export interface TailSpec {
  a: [number, number][];
  mat: keyof typeof RAW | 'prim' | 'sec' | 'band';
  w?: number[];
  flat?: boolean;
  spec?: { n: number; seg: number }[];
}
export interface HelmDef {
  hair: 'full' | 'nape' | 'none';
  ear: boolean;
  /** la barbe dépasse-t-elle ? */
  beard?: boolean;
  back?: (dc: DC) => void;
  front: (dc: DC) => void;
  tails?: TailSpec;
}
const M = (dc: DC, k: keyof typeof RAW) => dc.m(dc.remap?.[k] ?? RAW[k]);
const MF = (dc: DC, k: keyof typeof RAW) => dc.mf(dc.remap?.[k] ?? RAW[k]);

function hood(dc: DC, cloth: keyof typeof RAW, lining: keyof typeof RAW, trim?: keyof typeof RAW) {
  const ctx = dc.ctx;
  swing(dc, -34, -78, 1.1, () => shp(ctx, HS.foTip, M(dc, cloth), { d: 3, rim: 1.2, lw: 2.2 }));
  shp(ctx, HS.foHood, M(dc, cloth), { d: 6, rim: 2, lw: 2.4 });
  shp(ctx, HS.foLining, M(dc, lining), { d: 0, lw: 1.4, wo: 0 });
  if (trim) shp(ctx, HS.foTrim, M(dc, trim), { d: 1.5, rim: 1, lw: 1.6, wo: 0.6, clip: HS.foHood });
  ink(ctx, HS.foFolds, 1.3, 'rgba(42,24,16,.65)');
}

export const HELMS: Record<string, HelmDef> = {
  heaume_gladiateur: {
    hair: 'nape', ear: true, beard: true,
    back(dc) { swing(dc, 2, -84, 0.6, () => { shp(dc.ctx, HS.glPlume.p, M(dc, 'plume'), { d: 3, rim: 1.4, lw: 2.2 }); ink(dc.ctx, HS.glPlume.lines, 1.2); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.glDome, M(dc, 'bronze'), { d: 6, rim: 2.2, lw: 2.4 });
      ink(ctx, HS.glLine, 1.2, INK_SOFT);
      shp(ctx, HS.glRim, M(dc, 'brass'), { d: 2.2, rim: 1.4, lw: 2.2 });
      for (const rv of RIV_GL) shp(ctx, rv, M(dc, 'brass'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
    },
  },
  heaume_tempete: {
    hair: 'nape', ear: true, beard: true,
    back(dc) { swing(dc, 0, -84, 0.6, () => { shp(dc.ctx, HS.glPlume.p, M(dc, 'ribbon'), { d: 3, rim: 1.4, lw: 2.2 }); ink(dc.ctx, HS.glPlume.lines, 1.2); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.stormFin, M(dc, 'steel'), { d: 3, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.glDome, M(dc, 'steel'), { d: 6, rim: 2.2, lw: 2.4 });
      ink(ctx, HS.glLine, 1.2, INK_SOFT);
      shp(ctx, HS.glRim, M(dc, 'iron'), { d: 2.2, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.stormBolt, M(dc, 'gemY'), { d: 1.2, rim: 0.8, lw: 1.4 });
      for (const rv of RIV_GL) shp(ctx, rv, M(dc, 'iron'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
    },
  },
  casque_pisteur: {
    hair: 'nape', ear: true, beard: true,
    back(dc) { swing(dc, -26, -66, 0.9, () => { shp(dc.ctx, HS.feather, M(dc, 'plumeW'), { d: 2.5, rim: 1, lw: 1.8 }); ink(dc.ctx, HS.featherRib, 1.1, INK_SOFT); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.pisteurCap, M(dc, 'leather'), { d: 5, rim: 1.8, lw: 2.4 });
      ink(ctx, HS.pisteurSeams, 1.2, INK_SOFT);
      shp(ctx, FUR.p, M(dc, 'fur'), { d: 3, rim: 1.2, lw: 2.2 });
      ink(ctx, FUR.lines, 1.1, 'rgba(42,24,16,.7)');
    },
  },
  casque_spartiate: {
    hair: 'none', ear: false,
    back(dc) { swing(dc, 0, -86, 0.8, () => { shp(dc.ctx, HS.spPlume.p, M(dc, 'plume'), { d: 5, rim: 1.8, lw: 2.4 }); ink(dc.ctx, HS.spPlume.lines, 1.4); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.spShell, M(dc, 'bronzeD'), { d: 6, rim: 2.2, lw: 2.4, rule: 'evenodd' });
      visorEyes(dc, HS.spHoles);
      shp(ctx, HS.spBrow, M(dc, 'bronzeD'), { d: 1.5, rim: 1.4, lw: 1.8, wo: 0.8 });
      ink(ctx, HS.spLines, 1.3, 'rgba(42,24,16,.7)');
      shp(ctx, HS.spStand, M(dc, 'bronzeD'), { d: 2, rim: 1, lw: 2 });
    },
  },
  heaume_obsidienne: {
    hair: 'none', ear: false,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.obCrest, M(dc, 'obsidian'), { d: 3, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.spShell, M(dc, 'obsidian'), { d: 6, rim: 2.2, lw: 2.4, rule: 'evenodd' });
      visorEyes(dc, HS.spHoles, dc.flash ? undefined : '#D9B8FF');
      shp(ctx, HS.spBrow, M(dc, 'gemP'), { d: 1.5, rim: 1.4, lw: 1.8, wo: 0.8 });
      ink(ctx, HS.spLines, 1.3, 'rgba(42,24,16,.7)');
    },
  },
  masque_dragon: {
    hair: 'none', ear: false,
    back(dc) { const ctx = dc.ctx; shp(ctx, HS.dragonHorn2, MF(dc, 'gold'), { d: 3, rim: 1, lw: 2.2 }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.dragonShell, M(dc, 'dragon'), { d: 6, rim: 2.2, lw: 2.4, rule: 'evenodd' });
      ink(ctx, HS.dragonScales, 1.2, INK_SOFT);
      visorEyes(dc, HS.spHoles, dc.flash ? undefined : '#FFD86A');
      shp(ctx, HS.spBrow, M(dc, 'gold'), { d: 1.5, rim: 1.4, lw: 1.8, wo: 0.8 });
      shp(ctx, HS.dragonHorn, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      sparkle(dc, 30, -86, 9, 400);
    },
  },
  masque_spectre: {
    hair: 'none', ear: false,
    front(dc) {
      const ctx = dc.ctx;
      hood(dc, 'plumeP', 'shadowCloth');
      shp(ctx, HS.spectreMask, M(dc, 'bone'), { d: 4, rim: 1.8, lw: 2.2, rule: 'evenodd' });
      visorEyes(dc, HS.spHoles, dc.flash ? undefined : '#D8B4FE');
      ink(ctx, HS.spectreLines, 1.2, INK_SOFT);
    },
  },
  casque_cornes: {
    hair: 'nape', ear: true, beard: true,
    back(dc) { const ctx = dc.ctx; ctx.save(); ctx.translate(26, -5); ctx.scale(0.9, 0.9); shp(ctx, HS.horn, MF(dc, 'bone'), { d: 4, rim: 1.2, lw: 2.4 }); ink(ctx, HORN_RINGS, 1.2); ctx.restore(); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.cnDome, M(dc, 'darkiron'), { d: 6, rim: 2.2, lw: 2.4 });
      ink(ctx, HS.cnLines, 1.2);
      for (const rv of RIV_CN) shp(ctx, rv, M(dc, 'darkiron'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      shp(ctx, FUR.p, M(dc, 'fur'), { d: 3, rim: 1.2, lw: 2.2 });
      ink(ctx, FUR.lines, 1.1, 'rgba(42,24,16,.7)');
      shp(ctx, HS.horn, M(dc, 'bone'), { d: 4, rim: 1.8, lw: 2.4 });
      ink(ctx, HORN_RINGS, 1.2);
      shp(ctx, HS.hornSocket, M(dc, 'darkiron'), { d: 2, rim: 1, lw: 2 });
    },
  },
  capuche_sylvestre: {
    hair: 'none', ear: false, beard: true,
    front(dc) { hood(dc, 'hood', 'hoodIn'); shp(dc.ctx, HS.foFringe, dc.m(dc.look.hair), { d: 2, rim: 1, lw: 1.8 }); },
  },
  capuche_ombre: {
    hair: 'none', ear: false,
    front(dc) {
      const ctx = dc.ctx;
      hood(dc, 'shadowCloth', 'visor');
      shp(ctx, HS.foFringe, dc.m(dc.look.hair), { d: 2, rim: 1, lw: 1.8 });
      shp(ctx, HS.muMask, M(dc, 'shadowCloth'), { d: 5, rim: 1.6, lw: 2.4 });
      ink(ctx, HS.muFolds, 1.2, INK_SOFT);
    },
  },
  capuche_eclipse: {
    hair: 'none', ear: false,
    front(dc) {
      const ctx = dc.ctx;
      hood(dc, 'shadowCloth', 'visor', 'gold');
      shp(ctx, HS.foFringe, dc.m(dc.look.hair), { d: 2, rim: 1, lw: 1.8 });
      shp(ctx, HS.muMask, M(dc, 'shadowCloth'), { d: 5, rim: 1.6, lw: 2.4 });
      ink(ctx, HS.muFolds, 1.2, INK_SOFT);
      shp(ctx, HS.eclipse, M(dc, 'gold'), { d: 1.4, rim: 1, lw: 1.6 });
      solid(ctx, HS.eclipseCut, M(dc, 'shadowCloth').b);
      sparkle(dc, 18, -78, 8, 900);
    },
  },
  couronne_arcanes: {
    hair: 'full', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.arBand, M(dc, 'gold'), { d: 1.6, rim: 1, lw: 1.8 });
      for (const cr of AR_CRYSTALS) {
        ctx.save();
        ctx.translate(cr.x, cr.y);
        ctx.rotate(cr.a);
        shp(ctx, cr.p, M(dc, 'gemB'), { d: 2, rim: 1.2, lw: 1.8 });
        ink(ctx, cr.facet, 1.1, 'rgba(255,255,255,.8)');
        ctx.restore();
      }
      shp(ctx, HS.arSetting, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
    },
  },
  couronne_archimage: {
    hair: 'full', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.arBand, M(dc, 'gold'), { d: 1.6, rim: 1, lw: 1.8 });
      for (const cr of AR_CRYSTALS) {
        if (cr.h > 20) continue;
        ctx.save();
        ctx.translate(cr.x, cr.y);
        ctx.rotate(cr.a);
        shp(ctx, cr.p, M(dc, 'gemP'), { d: 2, rim: 1.2, lw: 1.8 });
        ctx.restore();
      }
      shp(ctx, HS.tiaraStar, M(dc, 'gold'), { d: 2.2, rim: 1.4, lw: 2 });
      shp(ctx, HS.arSetting, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      sparkle(dc, 22, -82, 9, 1100);
    },
  },
  couronne_fer: {
    hair: 'full', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.ironCrown, M(dc, 'darkiron'), { d: 3, rim: 1.4, lw: 2.2 });
      ink(ctx, HS.ironCrownLines, 1.1, INK_SOFT);
      for (const x of [-20, 2, 24]) shp(ctx, circ(x, -61 - (x > 0 ? 3 : 0), 1.6), M(dc, 'iron'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
    },
  },
  diademe_titan: {
    hair: 'full', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.titanWing, M(dc, 'gold'), { d: 2.4, rim: 1.2, lw: 2 });
      shp(ctx, HS.titanBand, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 2 });
      shp(ctx, HS.titanSet, M(dc, 'gold'), { d: 1.6, rim: 1, lw: 1.8 });
      shp(ctx, HS.titanGem, M(dc, 'gemY'), { d: 1.4, rim: 1, lw: 1.2 });
      sparkle(dc, 15, -80, 9, 200);
    },
  },
  masque_assassin: {
    hair: 'full', ear: true,
    tails: { a: [[-37, -33], [-36, -28]], mat: 'mask', w: [4.4, 3.8], flat: true, spec: [{ n: 4, seg: 7 }, { n: 3, seg: 7 }] },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.muStrap, M(dc, 'mask'), { d: 2, rim: 1, lw: 2 });
      shp(ctx, HS.muKnot, M(dc, 'mask'), { d: 2.5, lw: 2 });
      shp(ctx, HS.muMask, M(dc, 'mask'), { d: 5, rim: 1.8, lw: 2.4 });
      ink(ctx, HS.muFolds, 1.2, INK_SOFT);
    },
  },
  heaume_warlord: {
    hair: 'nape', ear: false, beard: true,
    back(dc) { swing(dc, 2, -90, 0.8, () => { shp(dc.ctx, HS.cqPlume.p, M(dc, 'plumeP'), { d: 5, rim: 1.8, lw: 2.4 }); ink(dc.ctx, HS.cqPlume.lines, 1.4); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.cqNeck, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.cqDome, M(dc, 'gold'), { d: 6, rim: 2.4, lw: 2.4 });
      ink(ctx, HS.cqLines, 1.2, 'rgba(42,24,16,.55)');
      shp(ctx, HS.cqBand, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2.2 });
      for (const l of CQ_LEAVES) leaf(dc, l, M(dc, 'gold'));
      shp(ctx, HS.cqVisor, M(dc, 'gold'), { d: 2.5, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.cqHolder, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 2 });
      shp(ctx, HS.cqSetting, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, HS.cqRuby, M(dc, 'gemR'), { d: 1.5, rim: 1, lw: 1.2 });
      shp(ctx, HS.cqCheek, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      ink(ctx, HS.cqCheekLine, 1.1);
      shp(ctx, HS.cqCheekSet, M(dc, 'gold'), { d: 1, lw: 1.2 });
      shp(ctx, HS.cqCheekRuby, M(dc, 'gemR'), { d: 1.2, rim: 0.8, lw: 1 });
      sparkle(dc, 22, -80, 9, 0);
    },
  },
  couronne_olympe: {
    hair: 'full', ear: true, beard: true,
    tails: { a: [[-37, -66], [-36, -61]], mat: 'ribbon', w: [4.6, 4], flat: true },
    front(dc) {
      const ctx = dc.ctx;
      for (const l of OL_FAR) leaf(dc, l, MF(dc, 'gold'));
      ctx.save();
      ctx.translate(-1, -3);
      shp(ctx, HS.knot, M(dc, 'ribbon'), { d: 2.5, rim: 1, lw: 2 });
      ctx.restore();
      for (const l of OL_NEAR) leaf(dc, l, M(dc, 'gold'));
      shp(ctx, HS.olMedal, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, HS.olGem, M(dc, 'gemB'), { d: 1.2, rim: 0.8, lw: 1 });
      sparkle(dc, 14, -64, 8, 1300);
    },
  },
  heaume_chevalier: {
    hair: 'none', ear: false,
    back(dc) { swing(dc, 2, -90, 0.7, () => { shp(dc.ctx, HS.glPlume.p, M(dc, 'plume'), { d: 4, rim: 1.5, lw: 2.2 }); }); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.knightHelm, M(dc, 'steel'), { d: 6, rim: 2.4, lw: 2.4 });
      solid(ctx, HS.knightSlit, '#1A110C');
      shp(ctx, HS.knightCross, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.5 });
      sparkle(dc, 28, -72, 7, 500);
    },
  },
  casque_loup: {
    hair: 'none', ear: false, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.wolfEars, M(dc, 'furDark'), { d: 2.5, rim: 1, lw: 2 });
      shp(ctx, HS.wolfHood, M(dc, 'fur'), { d: 5, rim: 1.8, lw: 2.4 });
      shp(ctx, HS.wolfFangs, M(dc, 'bone'), { d: 1, rim: 0.8, lw: 1.4 });
    },
  },
  masque_oni: {
    hair: 'nape', ear: false,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.oniHorns, M(dc, 'gold'), { d: 2.5, rim: 1.4, lw: 2.2 });
      shp(ctx, HS.oniMask, M(dc, 'crimsonSteel'), { d: 5, rim: 2, lw: 2.4, rule: 'evenodd' });
      visorEyes(dc, HS.spHoles, dc.flash ? undefined : '#FACC15');
      shp(ctx, HS.oniTusks, M(dc, 'bone'), { d: 1.2, rim: 0.8, lw: 1.5 });
    },
  },
  chapeau_mage: {
    hair: 'nape', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.wizCone, M(dc, 'amethyst'), { d: 5, rim: 1.8, lw: 2.4 });
      shp(ctx, HS.wizBrim, M(dc, 'amethyst'), { d: 4, rim: 1.6, lw: 2.4 });
      shp(ctx, HS.wizBand, M(dc, 'gold'), { d: 1.4, rim: 1, lw: 1.6 });
      shp(ctx, HS.wizBuckle, M(dc, 'gemY'), { d: 1, rim: 0.8, lw: 1.4 });
      sparkle(dc, -10, -108, 8, 1200);
    },
  },
  couronne_solaire: {
    hair: 'full', ear: true, beard: true,
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.sunCrown, M(dc, 'sunGold'), { d: 3, rim: 1.8, lw: 2.2 });
      shp(ctx, circ(10, -64, 4.2), M(dc, 'gemR'), { d: 1.2, rim: 1, lw: 1.4 });
      sparkle(dc, 10, -94, 9, 300);
    },
  },
  casque_valkyrie: {
    hair: 'nape', ear: false, beard: true,
    back(dc) { const ctx = dc.ctx; ctx.save(); ctx.translate(22, -4); ctx.scale(0.82, 0.82); shp(ctx, HS.valkWing, MF(dc, 'white'), { d: 2, rim: 1, lw: 2 }); ctx.restore(); },
    front(dc) {
      const ctx = dc.ctx;
      shp(ctx, HS.glDome, M(dc, 'mithril'), { d: 6, rim: 2.2, lw: 2.4 });
      shp(ctx, HS.glRim, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 1.8 });
      shp(ctx, HS.valkWing, M(dc, 'white'), { d: 3, rim: 1.6, lw: 2.2 });
      sparkle(dc, 18, -80, 8, 700);
    },
  },
};
/** Un casque inconnu du catalogue prend le modèle de sa famille. */
export function helmFor(id: GearId | null | undefined): HelmDef | null {
  if (!id) return null;
  if (HELMS[id]) return HELMS[id];
  const model = GEAR[id as GearId]?.look;
  if (model && HELMS[model]) return HELMS[model];
  const s = String(id);
  if (/capuche|cagoule|voile|ombre|nuit|rodeur|pisteur|traqueur|archer/.test(s)) return HELMS.capuche_ombre;
  if (/couronne|diademe|tiare|aureole|cercle|astral|archimage|mage|savant/.test(s)) return HELMS.couronne_arcanes;
  if (/masque|visage|bandana|spectre/.test(s)) return HELMS.masque_assassin;
  if (/cornes|dragon|titan|demon|berserker|minotaure|crane|loup|ours|buffle|fureur|sang/.test(s)) return HELMS.casque_cornes;
  const g = GEAR[id as GearId];
  if (g && (g.rarity === 'legendaire' || g.rarity === 'epique')) return HELMS.heaume_warlord;
  return HELMS.heaume_gladiateur;
}

/* ================= Couleurs de rang des casques générés ================= */
/**
 * Où va la couleur du rang sur chaque modèle : main = matière principale, trim = garniture en métal,
 * gem = pierre, cloth = garniture souple (fourrure, plume), shade = doublure assombrie de la matière principale,
 * alt = seconde clé qui prend la même matière (capuche dessinée d’une autre couleur de face et de profil).
 * gemFromMat : sans pierre dans la garniture, la pierre prend la couleur du rang (diadèmes de mage).
 */
const HELM_TINT: Record<string, { main?: RawKey; alt?: RawKey; trim?: RawKey; gem?: RawKey; cloth?: RawKey; shade?: RawKey; gemFromMat?: boolean }> = {
  heaume_gladiateur: { main: 'bronze', trim: 'brass', cloth: 'plume' },
  heaume_tempete: { main: 'steel', gem: 'gemY' },
  casque_pisteur: { main: 'leather', cloth: 'fur' },
  casque_spartiate: { main: 'bronzeD', cloth: 'plume' },
  heaume_obsidienne: { main: 'obsidian', gem: 'gemP' },
  masque_dragon: { main: 'dragon', trim: 'gold' },
  masque_spectre: { main: 'plumeP', alt: 'shadowCloth' },
  casque_cornes: { main: 'darkiron', cloth: 'fur' },
  capuche_sylvestre: { main: 'hood', shade: 'hoodIn' },
  capuche_ombre: { main: 'shadowCloth' },
  capuche_eclipse: { main: 'shadowCloth', trim: 'gold' },
  couronne_arcanes: { trim: 'gold', gem: 'gemB', gemFromMat: true },
  couronne_archimage: { trim: 'gold', gem: 'gemP', gemFromMat: true },
  couronne_fer: { main: 'darkiron', trim: 'iron' },
  diademe_titan: { main: 'gold', gem: 'gemY' },
  masque_assassin: { main: 'mask' },
  heaume_warlord: { main: 'gold', trim: 'steel', gem: 'gemR', cloth: 'plumeP' },
  couronne_olympe: { main: 'gold', gem: 'gemB' },
  heaume_chevalier: { main: 'steel', trim: 'gold', cloth: 'plume' },
  casque_loup: { main: 'fur', shade: 'furDark', cloth: 'furDark', trim: 'bone' },
  masque_oni: { main: 'crimsonSteel', trim: 'gold' },
  chapeau_mage: { main: 'amethyst', trim: 'gold', gem: 'gemY' },
  couronne_solaire: { main: 'sunGold', trim: 'sunGold', gem: 'gemR' },
  casque_valkyrie: { main: 'mithril', trim: 'gold', cloth: 'white' },
};
const rawKey = (k: string): MatRaw => (k in RAW ? RAW[k as RawKey] : rawOf(k));
/** Matières d'un casque généré, aux couleurs de son rang (null pour une pièce du catalogue). */
export function helmRemap(id: GearId | null | undefined): Partial<Record<string, MatRaw>> | undefined {
  const g = id ? GEAR[id as GearId] : undefined;
  if (!g?.look) return undefined;
  const spec = HELM_TINT[g.look];
  if (!spec) return undefined;
  const out: Partial<Record<string, MatRaw>> = {};
  const m = g.lookMat;
  const t = g.lookTrim;
  const metal = (k?: string) => !!k && [
    'iron', 'darkiron', 'steel', 'bronze', 'bronzeD', 'brass', 'gold', 'silver', 'obsidian',
    'mithril', 'crimsonSteel', 'jade', 'cobalt', 'amethyst', 'voidSteel', 'sunGold', 'emeraldSteel', 'copper', 'frostCrystal', 'roseGold',
  ].includes(k);
  const gem = (k?: string) => !!k && (k.startsWith('gem') || k === 'ice' || k === 'fire' || k === 'frostCrystal');
  if (m && spec.main) {
    out[spec.main] = rawKey(m);
    if (spec.alt) out[spec.alt] = rawKey(m);
    if (spec.shade) out[spec.shade] = rawShade(m in RAW ? toHex(RAW[m as RawKey][0]) : m, 0.62);
  }
  if (t) {
    if (gem(t) && spec.gem) out[spec.gem] = rawKey(t);
    else if (metal(t) && spec.trim && spec.trim !== spec.main) out[spec.trim] = rawKey(t);
    // un plumet ne prend qu’une vraie couleur : ni cuir, ni os, ni fourrure
    else if (!metal(t) && !gem(t) && spec.cloth && (!spec.cloth.startsWith('plume') || t.startsWith('#'))) out[spec.cloth] = rawKey(t);
  }
  if (spec.gemFromMat && spec.gem && m && !gem(t)) out[spec.gem] = rawKey(m);
  return out;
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
    if (!darkIris && !dc.flash) {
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
  else ink(ctx, HEAD.mouthCalm, 1.8);
}
function drawPaint(dc: DC, a: BruteAppearance) {
  if (dc.flash) return;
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
  if (!dc.flash) for (const r of BEARD.vikingRings) shp(ctx, r, dc.m(RAW.gold), { d: 1, rim: 0.8, lw: 1.3 });
}
/** Mèches de derrière (natte, queue de cheval) : dessinées avant la tête. */
function drawHairBack(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const hair = dc.m(dc.look.hair);
  if (a.hairStyle === 'ponytail') {
    swing(dc, -24, -66, 0.9, () => {
      shp(ctx, HAIR.ponytail, hair, { d: 4, rim: 1.4, lw: 2.2 });
      ink(ctx, HAIR.ponytailLines, 1.2, INK_SOFT);
    });
  } else if (a.hairStyle === 'braid') {
    swing(dc, -28, -36, 0.8, () => {
      for (let i = HAIR.braid.length - 1; i >= 0; i--) {
        const s = HAIR.braid[i];
        shp(ctx, ell(s.x, s.y, s.rx, s.ry), hair, { d: 2, rim: 1, lw: 1.8 });
      }
      shp(ctx, HAIR.braidTuft, hair, { d: 1.5, lw: 1.6 });
      if (!dc.flash) shp(ctx, HAIR.braidTie, dc.m(dc.look.sec), { d: 1, lw: 1.4 });
    });
  }
}
function drawHairFront(dc: DC, a: BruteAppearance, mode: 'full' | 'nape') {
  const ctx = dc.ctx;
  const hair = dc.m(dc.look.hair);
  const st = a.hairStyle;
  if (st === 'bald') {
    if (!dc.flash) ink(ctx, HAIR.shine, 2.6, dc.m(dc.look.skin).l);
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
      if (!dc.flash) shp(ctx, HAIR.bunTie, dc.m(dc.look.sec), { d: 1.2, rim: 0.8, lw: 1.6 });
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
      if (!dc.flash) {
        shp(ctx, HAIR.crown, dc.m(RAW.gold), { d: 2.4, rim: 1.4, lw: 2 });
        HAIR.crownGems.forEach((g, i) => shp(ctx, g, dc.m(i ? RAW.gemB : RAW.gemR), { d: 0.8, rim: 0.6, lw: 1 }));
      }
      return;
    default:
      // braid, ponytail : calotte lisse (la natte ou la queue est déjà dessinée derrière)
      shp(ctx, CAP, hair, { d: 5, rim: 2 });
      ink(ctx, CAP_LINES, 1.2, INK_SOFT);
      if (st === 'ponytail' && !dc.flash) shp(ctx, HAIR.ponyTie, dc.m(dc.look.sec), { d: 1, lw: 1.4 });
  }
}

/** Tête complète dans son repère (pivot en haut du cou). */
export function drawHead(dc: DC, a: BruteAppearance, helmId: GearId | null | undefined) {
  const ctx = dc.ctx;
  const H = helmFor(helmId);
  const skin = dc.m(dc.look.skin);
  const prevRemap = dc.remap;
  dc.remap = helmRemap(helmId);
  if (H?.back) H.back(dc);
  dc.remap = prevRemap;
  if (!H || H.hair !== 'none') drawHairBack(dc, a);
  shp(ctx, HEAD.head, skin, {
    d: 6,
    rim: 2.2,
    extra: (c) => {
      solid(c, HEAD.foreheadShade, skin.s);
      solid(c, HEAD.jawShade, skin.s);
    },
  });
  if (!H) drawHairFront(dc, a, 'full');
  else if (H.hair === 'full') drawHairFront(dc, a, 'full');
  else if (H.hair === 'nape') drawHairFront(dc, a, 'nape');
  if (!H || H.ear) {
    shp(ctx, HEAD.ear, skin, { d: 2.5, rim: 1.2, lw: 1.8 });
    ink(ctx, HEAD.earLine, 1.2);
  }
  drawPaint(dc, a);
  drawEyes(dc);
  if (a.accessory === 'eyepatch' && (!H || H.hair !== 'none')) {
    shp(ctx, PAINT.patch, dc.m(RAW.darkLeather), { d: 1.5, lw: 1.8 });
    ink(ctx, PAINT.patchStrap, 3.2);
    ink(ctx, PAINT.patchStrap, 1.4, dc.m(RAW.darkLeather).b);
  }
  drawBrowsMouth(dc);
  if (!H || H.beard) drawBeard(dc, a);
  if (!H && a.accessory === 'headband') {
    const band = dc.m(rawOf('#D23B2C'));
    shp(ctx, HS.band, band, { d: 3, rim: 1.5, lw: 2.2 });
    shp(ctx, HS.knot, band, { d: 2.5, lw: 2 });
  }
  if (H) {
    dc.remap = helmRemap(helmId);
    H.front(dc);
    dc.remap = prevRemap;
  }
}
/** Rubans qui flottent derrière la tête selon l'accessoire et le casque. */
export function tailsFor(a: BruteAppearance, helmId: GearId | null | undefined): TailSpec | null {
  const H = helmFor(helmId);
  if (H) return H.tails ?? null;
  if (a.accessory === 'headband') return HEADBAND_TAILS;
  return null;
}
