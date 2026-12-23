// Les familiers de combat au style encré : molosse, loup, ours (de profil, tournés vers +x).
// Même technique que les combattants : tronc articulé (hanches et épaules), pattes en cinématique inverse,
// silhouette d'un seul tenant, finition peinte. Ils évoluent avec leur niveau : collier, armure, alpha.
import { PETS } from '../catalog';
import type { PetId } from '../types';
import { add, circ, clamp, E, ink, INK, INK_SOFT, inkQuality, lerp, m6, Mat, MatRaw, P, porte, rad, rotv, shp, solid, TAU, V2 } from './core';
import { bloc } from './calque';
import { drawFinished } from './finish';
import { inkScene, matieres, RAW, rawOf, rawShade } from './palette';
import type { PetPose } from './pose';

/** Même unité de dessin que les combattants : le trait garde la même épaisseur. */
const UNIT = 0.58;

/* ================= Géométrie ================= */
/** Fuseau arrondi entre deux points (toujours dans le même sens, pour les réunir dans un seul contour). */
function taper(p: Path2D, a: V2, b: V2, ra: number, rb: number) {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: (b.y - a.y) / l, y: -(b.x - a.x) / l };
  const t = Math.atan2(n.y, n.x);
  p.moveTo(a.x + n.x * ra, a.y + n.y * ra);
  p.lineTo(b.x + n.x * rb, b.y + n.y * rb);
  p.arc(b.x, b.y, rb, t, t + Math.PI);
  p.lineTo(a.x - n.x * ra, a.y - n.y * ra);
  p.arc(a.x, a.y, ra, t + Math.PI, t + TAU);
  p.closePath();
}
/** Courbe fermée passant par tous les points. */
function loop(pts: V2[]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  p.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n];
    const b = pts[i];
    const c = pts[(i + 1) % n];
    const d = pts[(i + 2) % n];
    p.bezierCurveTo(b.x + (c.x - a.x) / 5.6, b.y + (c.y - a.y) / 5.6, c.x - (d.x - b.x) / 5.6, c.y - (d.y - b.y) / 5.6, c.x, c.y);
  }
  p.closePath();
  return p;
}
function poly(pts: V2[]): Path2D {
  const p = new Path2D();
  pts.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
  p.closePath();
  return p;
}
/** Articulation du milieu d'une patte ; side = 1 : vers l'avant, -1 : vers l'arrière. */
function joint(a: V2, b: V2, l1: number, l2: number, side: 1 | -1): V2 {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  const u = Math.atan2(dy, dx);
  const k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { x: a.x + Math.cos(u - k * side) * l1, y: a.y + Math.sin(u - k * side) * l1 };
}

/* ================= Espèces ================= */
interface Beast {
  size: number;
  hip: V2;
  sho: V2;
  /** contour du tronc au repos, dans le sens horaire depuis la croupe */
  trunk: [number, number][];
  /** touffes du garrot et du dos, réunies au contour */
  tufts: [number, number][];
  /** dos plus sombre */
  back: [number, number][];
  belly: [number, number][];
  fur: Path2D;
  neck: { at: V2; l: number; r0: number; r1: number; a: number };
  ruff: Path2D | null;
  /** pattes : longueurs et épaisseurs */
  front: { l1: number; l2: number; r: [number, number, number, number]; x: number };
  hind: { l1: number; l2: number; l3: number; r: [number, number, number, number]; x: number };
  paw: Path2D;
  claws: Path2D;
  tail: { at: V2; p: Path2D; tip: Path2D | null; rest: number; wag: number };
  head: {
    k: number;
    skull: Path2D;
    jaw: Path2D;
    pivot: V2;
    mouth: V2;
    patch: Path2D;
    /** masque sombre et crocs du bas apparents (molosse) */
    mask: boolean;
    cheek: Path2D | null;
    ear: Path2D;
    earIn: Path2D;
    earAt: V2;
    earFar: V2;
    eye: Path2D;
    pupil: V2;
    brow: Path2D;
    lines: Path2D;
    nose: Path2D;
    fangs: Path2D;
    fangsLow: Path2D;
    guard: Path2D;
    guardRidge: Path2D;
  };
  eyeCol: string;
  light: MatRaw;
  metal: MatRaw;
  trim: MatRaw;
}

const PAW = P('M-9 -13 C-9 -16 7 -17 10 -11 C16 -9 20 -5 19 0 L-9 0 C-12 -4 -11 -9 -9 -13 Z');
const PAW_BIG = P('M-13 -18 C-13 -22 11 -23 15 -14 C23 -12 27 -6 26 0 L-13 0 C-16 -6 -15 -13 -13 -18 Z');

const BEASTS: Record<PetId, Beast> = {
  loup: {
    size: 1,
    hip: { x: -44, y: -84 },
    sho: { x: 40, y: -84 },
    trunk: [[-68, -88], [-58, -104], [-34, -109], [-8, -104], [16, -108], [38, -116], [56, -110], [69, -94], [70, -72], [58, -52], [32, -46], [4, -52], [-20, -63], [-44, -66], [-64, -74]],
    tufts: [[12, -104], [4, -119], [20, -114], [17, -130], [33, -119], [36, -133], [47, -118], [58, -126], [60, -106], [44, -96], [18, -96]],
    back: [[-70, -92], [-58, -106], [-34, -111], [-8, -106], [16, -110], [40, -120], [60, -112], [48, -98], [30, -92], [16, -97], [2, -88], [-10, -94], [-24, -86], [-38, -93], [-56, -84]],
    belly: [[70, -78], [60, -48], [32, -42], [4, -48], [-22, -60], [-30, -66], [-4, -62], [14, -64], [30, -60], [46, -66], [58, -78]],
    fur: P('M-22 -80 L-32 -72 M-10 -84 L-20 -75 M-16 -70 L-25 -63 M4 -80 L-5 -71 M14 -72 L6 -64 M-40 -96 L-50 -90'),
    neck: { at: { x: 50, y: -96 }, l: 32, r0: 26, r1: 18, a: -22 },
    ruff: P('M-20 -28 L-4 -36 L-2 -28 L14 -34 L14 -25 L28 -28 L26 -16 L33 -4 L25 4 L31 14 L20 16 L24 27 L10 25 L11 38 L-3 30 L-7 43 L-16 30 L-26 36 L-26 18 C-32 4 -30 -14 -20 -28 Z'),
    front: { l1: 35, l2: 37, r: [15, 10, 8.4, 6.6], x: 50 },
    hind: { l1: 39, l2: 36, l3: 28, r: [21, 11.5, 10, 6.4], x: -46 },
    paw: PAW,
    claws: P('M14 -3 L22 0 L14 0 Z M8 -2 L15 0 L8 0 Z'),
    tail: {
      at: { x: -64, y: -94 },
      p: P('M8 -9 C-8 -17 -34 -12 -52 2 C-62 10 -70 22 -72 34 C-62 32 -58 34 -54 37 C-50 30 -44 29 -38 29 C-22 27 -4 17 8 9 Z'),
      tip: P('M-52 2 C-62 10 -70 22 -72 34 C-62 32 -58 34 -54 37 C-50 30 -44 29 -40 29 C-46 22 -44 16 -48 12 C-46 8 -48 4 -52 2 Z'),
      rest: -14,
      wag: 7,
    },
    head: {
      k: 1,
      skull: P('M-14 -10 C-14 -24 -4 -33 10 -33 C17 -33 22 -32 26 -29 L34 -25 C37 -21.6 40 -20.6 44 -19.6 L62 -15.4 C69 -14 72 -11 71 -7 C70 -2.6 66 -1 61 -0.6 C54 1.6 46 2.6 38 4 C31 6 27 9.4 22 14 C14 20 2 22 -8 17 C-16 12 -16 0 -14 -10 Z'),
      jaw: P('M20 5 C34 7 46 5.4 58 2.6 C63.6 3.6 63.6 9 58 11 L40 16.4 C30 19 20 16 18 10 Z'),
      pivot: { x: 25, y: 8 },
      mouth: { x: 59, y: 0 },
      patch: P('M30 -4 C44 -10 60 -7 74 -4 L74 14 L18 24 C16 12 22 0 30 -4 Z'),
      mask: false,
      cheek: P('M10 2 L-3 20 L6 18 L0 32 L13 24 L13 35 L24 18 L25 6 Z'),
      ear: P('M1 -29 C-9 -38 -14 -51 -12 -65 C2 -60 14 -47 18 -31 Z'),
      earIn: P('M4 -33 C-4 -40 -7.6 -49 -7.4 -57 C2 -51 10 -43 13 -33 Z'),
      earAt: { x: 8, y: -30 },
      earFar: { x: 13, y: 1 },
      eye: P('M26.4 -21.6 L38.4 -17.4 C36 -13.6 29.4 -14 26.4 -21.6 Z'),
      pupil: { x: 33, y: -17.4 },
      brow: P('M20.6 -28 L40.4 -18.6'),
      lines: P('M43.6 -16 L47 -10.6 M49 -14.8 L52.4 -9.4 M38.6 -14.6 L41 -10 M20 -12 C24 -8 30 -7 34 -8'),
      nose: P('M61.4 -15.8 C68 -17 74 -13.6 73 -8.6 C71.6 -5.6 66 -6.4 63.4 -9 C61 -11.4 60.6 -14.4 61.4 -15.8 Z'),
      fangs: P('M53.6 1.4 L57.4 11.6 L60.4 -0.4 Z M46.4 2.6 L48.4 7.6 L50.6 1.8 Z M40.4 3.6 L42.4 8 L44.6 3 Z'),
      fangsLow: P('M49.6 5.4 L51.6 -3.8 L54.8 4.2 Z M42.6 6.2 L44.4 1 L46.6 5.6 Z'),
      guard: P('M-8 -26 C0 -38 18 -39 28 -31 L36 -26 L60 -18 L58 -11 L38 -16 C28 -20 22 -24 10 -23 C2 -22 -4 -20 -8 -26 Z'),
      guardRidge: P('M-4 -28 C6 -35 18 -35 27 -28.6 L57 -15.6'),
    },
    eyeCol: '#FFC83A',
    light: [[201, 206, 214], [146, 152, 166], [236, 240, 246]],
    metal: RAW.steel,
    trim: RAW.brass,
  },
  chien: {
    size: 0.92,
    hip: { x: -40, y: -78 },
    sho: { x: 36, y: -80 },
    trunk: [[-62, -82], [-54, -98], [-32, -103], [-6, -100], [16, -106], [36, -112], [54, -108], [69, -92], [71, -66], [58, -44], [30, -39], [2, -46], [-20, -58], [-42, -61], [-59, -68]],
    tufts: [],
    back: [[-64, -84], [-54, -100], [-32, -105], [-6, -102], [16, -108], [38, -114], [56, -108], [40, -98], [12, -93], [-14, -90], [-40, -90], [-54, -80]],
    belly: [[72, -80], [70, -54], [54, -38], [28, -34], [0, -42], [-22, -55], [-8, -58], [18, -54], [40, -58], [56, -72]],
    fur: P('M-4 -84 C2 -76 2 -66 -4 -58 M8 -86 C14 -76 14 -64 8 -54 M-16 -82 C-11 -75 -11 -68 -15 -62'),
    neck: { at: { x: 47, y: -92 }, l: 27, r0: 28, r1: 23, a: -26 },
    ruff: null,
    front: { l1: 34, l2: 34, r: [18, 12.5, 10.6, 8.4], x: 45 },
    hind: { l1: 37, l2: 34, l3: 26, r: [23, 13, 11.4, 7.6], x: -42 },
    paw: PAW,
    claws: P('M14 -3 L21 0 L14 0 Z M8 -2 L14 0 L8 0 Z'),
    tail: {
      at: { x: -59, y: -90 },
      p: P('M7 -7 C-6 -11 -24 -14 -38 -28 C-42 -32 -47 -29 -44 -23 C-34 -6 -12 6 7 7 Z'),
      tip: null,
      rest: 4,
      wag: 13,
    },
    head: {
      k: 0.98,
      skull: P('M-16 -12 C-17 -28 -4 -38 10 -37 C20 -36 26 -34 30 -28 C33 -24.6 36 -23.6 40 -23.6 L54 -22.6 C62 -21.6 66 -15 65 -9 C65 -4 63 2 59.6 6 C55 11 49 10 45 5.6 C38 7 32 8 28 11 C20 19 6 22 -6 17 C-16 12 -17 0 -16 -12 Z'),
      jaw: P('M22 7 C34 10 46 9 56 6.4 C62.6 7.6 63 14.6 56.6 17 L40 21.6 C30 23.6 21 20 20 12 Z'),
      pivot: { x: 25, y: 10 },
      mouth: { x: 57, y: 5 },
      patch: P('M34 -26 C46 -28 60 -26 70 -18 L70 24 L18 26 C20 14 26 -8 34 -26 Z'),
      mask: true,
      cheek: null,
      ear: P('M8 -36 C-4 -46 -19 -44 -24 -31 C-27 -22 -21 -14 -13 -15 C-5 -18 3 -24 13 -31 Z'),
      earIn: P('M4 -34 C-6 -40 -15 -37 -18 -29 C-12 -30 -4 -31 4 -34 Z'),
      earAt: { x: 6, y: -33 },
      earFar: { x: 15, y: -4 },
      eye: P('M22.8 -24.4 L34.8 -20.6 C32.4 -16.6 25.6 -17 22.8 -24.4 Z'),
      pupil: { x: 29.4, y: -20.4 },
      brow: P('M16.4 -30.6 L37 -21.8'),
      lines: P('M40 -19 C42 -15 42 -12 40 -9 M46 -18.6 C48.6 -14.6 48.6 -11 46.6 -8 M12 -32 C15 -29 16 -26 15.4 -23 M34 7.6 C40 2 48 1 54 2.4'),
      nose: P('M55 -23.4 C62 -24.6 68.6 -20.4 68 -14.6 C66.6 -11.4 60.6 -12.4 57.6 -15 C55 -17.6 54.2 -21.4 55 -23.4 Z'),
      fangs: P('M49 8 L51.4 14.6 L54.4 7.4 Z'),
      fangsLow: P('M52.6 9 L55.4 -2.6 L59.4 7.6 Z M41.6 10 L43.6 4.6 L46 9.6 Z'),
      guard: P('M-9 -28 C0 -41 17 -42 28 -34 L36 -27.4 L54 -26 L54 -19 L36 -20.6 C28 -25 22 -28 10 -27 C2 -26 -5 -23 -9 -28 Z'),
      guardRidge: P('M-4 -30.6 C6 -38 17 -38 26 -31.6 L52 -22.6'),
    },
    eyeCol: '#F0B23C',
    light: [[222, 186, 142], [170, 128, 92], [248, 226, 196]],
    metal: RAW.bronze,
    trim: RAW.gold,
  },
  ours: {
    size: 1.12,
    hip: { x: -46, y: -84 },
    sho: { x: 42, y: -88 },
    trunk: [[-76, -82], [-70, -108], [-44, -122], [-14, -122], [12, -130], [36, -138], [60, -128], [80, -102], [82, -70], [66, -42], [34, -34], [0, -36], [-32, -42], [-60, -48], [-74, -62]],
    tufts: [[4, -122], [-4, -134], [12, -132], [12, -147], [28, -138], [36, -151], [46, -137], [60, -142], [64, -122], [44, -110], [12, -112]],
    back: [[-78, -88], [-70, -111], [-44, -125], [-14, -125], [12, -133], [38, -141], [64, -130], [50, -112], [24, -108], [8, -114], [-10, -104], [-28, -110], [-46, -100], [-62, -100]],
    belly: [[84, -78], [70, -38], [34, -29], [0, -31], [-34, -37], [-18, -48], [8, -50], [34, -50], [56, -60], [70, -78]],
    fur: P('M-20 -88 L-32 -78 M-4 -92 L-16 -81 M-12 -74 L-23 -65 M12 -86 L1 -75 M24 -74 L14 -64 M-42 -104 L-54 -96 M-34 -72 L-44 -64 M6 -64 L-4 -56'),
    neck: { at: { x: 56, y: -104 }, l: 27, r0: 38, r1: 29, a: -8 },
    ruff: P('M-26 -40 L-8 -48 L-6 -39 L12 -44 L14 -33 L28 -34 L28 -18 L36 -4 L28 6 L32 20 L20 24 L22 38 L6 36 L4 50 L-10 41 L-18 52 L-26 36 L-36 38 L-34 18 C-40 -4 -38 -24 -26 -40 Z'),
    front: { l1: 38, l2: 34, r: [26, 20, 18, 15], x: 52 },
    hind: { l1: 38, l2: 32, l3: 22, r: [32, 20, 18, 13.5], x: -48 },
    paw: PAW_BIG,
    claws: P('M20 -8 C28 -7 33 -3 34 1 C29 0 24 -1 20 -2 Z M14 -6 C22 -4 26 -1 27 1 L14 0 Z M8 -4 L18 1 L7 0 Z'),
    tail: { at: { x: -72, y: -98 }, p: P('M6 -10 C-6 -14 -16 -8 -15 2 C-12 10 0 10 8 6 Z'), tip: null, rest: 0, wag: 5 },
    head: {
      k: 1.1,
      skull: P('M-20 -12 C-20 -32 -4 -44 14 -43 C24 -42 31 -38 35 -31 C38 -26.6 42 -25.6 47 -24.6 L60 -21.6 C69 -19.6 72 -13 70 -7 C69 -2 62 0.4 56 1.4 C48 3 42 4 36 6 C30 12 18 20 4 20 C-10 20 -20 8 -20 -12 Z'),
      jaw: P('M20 7 C34 10 46 8 57 4.6 C64 6 64 13.4 57 15.6 L40 21 C30 24 19 20 18 12 Z'),
      pivot: { x: 25, y: 10 },
      mouth: { x: 58, y: 2 },
      patch: P('M37 -13 C46 -24 62 -20 76 -12 L76 10 L24 18 C26 4 30 -5 37 -13 Z'),
      mask: false,
      cheek: P('M6 6 L-8 24 L2 22 L-2 36 L12 28 L14 38 L26 20 L26 8 Z'),
      ear: circ(-3, -41, 11.5),
      earIn: circ(-1.6, -40, 6),
      earAt: { x: 2, y: -34 },
      earFar: { x: 20, y: -3 },
      eye: P('M27.6 -27 L38.4 -23.4 C36 -19.6 30.4 -20 27.6 -27 Z'),
      pupil: { x: 33.6, y: -23.2 },
      brow: P('M20.6 -34 L41.6 -24.4'),
      lines: P('M46 -20.6 L49.6 -14.6 M52 -19.4 L55.4 -13.4 M22 -16 C27 -12 33 -11 37 -12'),
      nose: P('M58.6 -23 C67 -25.4 75 -20 74 -12.6 C72 -8.6 65 -10 61.6 -13.6 C58.6 -16.6 57.4 -20.6 58.6 -23 Z'),
      fangs: P('M52.6 2 L56.6 14 L60 1 Z M45 3.4 L47 9.4 L49.6 2.8 Z M38.6 5 L40.6 10 L43 4.4 Z'),
      fangsLow: P('M48.6 7.4 L50.6 -3.6 L54.6 6 Z M41.4 8.4 L43.4 2.6 L45.8 7.6 Z'),
      guard: P('M-13 -32 C-4 -48 18 -50 31 -40 L38 -32 L58 -25.6 L56 -17 L38 -22.6 C28 -28 22 -32 8 -31 C-1 -30 -9 -26 -13 -32 Z'),
      guardRidge: P('M-8 -34.6 C4 -44 18 -44 29 -36.6 L56 -21.4'),
    },
    eyeCol: '#F08A2C',
    light: [[186, 146, 108], [140, 100, 74], [220, 188, 154]],
    metal: RAW.darkiron,
    trim: RAW.brass,
  },
};

/* ================= Poses ================= */
interface Paw {
  x: number;
  y: number;
  /** inclinaison de la patte (degrés, positif : pointe vers le bas) */
  a: number;
}
interface BPose {
  hx: number;
  hy: number;
  /** redressement du tronc autour des hanches (degrés, positif : avant levé) */
  pitch: number;
  /** cambrure (degrés, positif : dos rond) */
  flex: number;
  stretch: number;
  neck: number;
  head: number;
  jaw: number;
  ear: number;
  tail: number;
  shut: number;
  fN: Paw;
  fF: Paw;
  bN: Paw;
  bF: Paw;
}
const paw = (x: number, y = 0, a = 0): Paw => ({ x, y, a });
function stand(b: Beast): BPose {
  return {
    hx: b.hip.x, hy: b.hip.y, pitch: 0, flex: 0, stretch: 0, neck: b.neck.a, head: 6, jaw: 0.14, ear: 0.25, tail: b.tail.rest, shut: 0,
    fN: paw(b.front.x - 3), fF: paw(b.front.x + 13), bN: paw(b.hind.x - 8), bF: paw(b.hind.x + 11),
  };
}
function mix(a: BPose, b: BPose, u: number): BPose {
  const o = {} as Record<string, unknown>;
  for (const k in a) {
    const x = a[k as keyof BPose];
    const y = b[k as keyof BPose];
    o[k] = typeof x === 'number' ? lerp(x, y as number, u) : { x: lerp(x.x, (y as Paw).x, u), y: lerp(x.y, (y as Paw).y, u), a: lerp(x.a, (y as Paw).a, u) };
  }
  return o as unknown as BPose;
}
/** À l'arrêt : il gronde, tête basse, prêt à bondir. */
function idle(b: Beast, t: number, bear: boolean): BPose {
  const p = stand(b);
  const s = Math.sin(t * (bear ? 1.9 : 2.7));
  const look = Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.31));
  p.hy += s * 0.9 + 3;
  p.pitch = -2.4 - s * 0.7;
  p.neck += (bear ? 5 : 8) + s * 2 + look * 7;
  p.head = 7 - s * 2 - look * 6;
  p.jaw = 0.13 + Math.max(0, Math.sin(t * 1.3)) * 0.1;
  p.ear = 0.3 + (Math.sin(t * 5.1) > 0.94 ? 0.4 : 0);
  p.tail = b.tail.rest + Math.sin(t * (b.tail.wag > 10 ? 7 : 2.6)) * b.tail.wag;
  p.shut = t % 4.3 < 0.12 ? 1 : 0;
  return p;
}
/** Course : g = 1 au galop (avant et arrière opposés), 0 au trot (diagonales). */
function run(b: Beast, ph: number, g: number, bear: boolean): BPose {
  const p = stand(b);
  const A = lerp(17, bear ? 30 : 38, g);
  const lift = lerp(13, 24, g);
  const leg = (x0: number, f: number): Paw => {
    const up = Math.max(0, Math.sin(f));
    return { x: x0 + Math.cos(f) * A, y: -up * lift, a: up * 42 - 4 };
  };
  const off = lerp(Math.PI, 0.62, g);
  p.fN = leg(b.front.x + 4, ph);
  p.fF = leg(b.front.x + 8, ph + off);
  p.bN = leg(b.hind.x - 2, ph + Math.PI);
  p.bF = leg(b.hind.x + 2, ph + Math.PI + off);
  const c = Math.cos(ph + 0.3);
  p.flex = -c * 11 * g;
  p.stretch = c * 7 * g;
  p.pitch = Math.sin(ph) * 6 * g - 2;
  p.hy += -Math.abs(Math.sin(ph)) * lerp(2.4, 8, g) + 3;
  p.neck += lerp(2, 12, g) - c * 4 * g;
  p.head = lerp(4, 0, g) + c * 4 * g;
  p.jaw = lerp(0.16, 0.4, g);
  p.ear = lerp(0.3, 0.95, g);
  p.tail = b.tail.rest + lerp(4, 24, g) + Math.sin(ph) * 6;
  return p;
}
/** Bond et morsure : p suit la progression de l'attaque (0,3 : appel ; 0,45 : morsure ; 0,62 : il lâche). */
function pounce(b: Beast, p: number, t: number, bear: boolean): BPose {
  const crouch: BPose = { ...stand(b), hy: b.hip.y + 24, pitch: -4, flex: 8, neck: b.neck.a + 16, head: 2, jaw: 0.4, ear: 1, tail: b.tail.rest + 10 };
  crouch.fN = paw(b.front.x + 12);
  crouch.fF = paw(b.front.x + 24);
  const fly: BPose = {
    ...stand(b), hy: b.hip.y - 6, pitch: bear ? 34 : 24, flex: -10, stretch: 10, neck: b.neck.a - 2, head: -16, jaw: 1, ear: 1, tail: b.tail.rest + 34,
    fN: paw(b.front.x + 46, -78, -36), fF: paw(b.front.x + 60, -96, -46), bN: paw(b.hind.x - 48, -10, 62), bF: paw(b.hind.x - 34, -24, 66),
  };
  const sh = Math.sin(t * 52);
  const bite: BPose = {
    ...stand(b), hy: b.hip.y + 4, pitch: bear ? 44 : 30, flex: 4 + sh * 5, neck: b.neck.a + 6 + sh * 9, head: -8 - sh * 12, jaw: 0.24, ear: 1, tail: b.tail.rest + 22 + sh * 8, shut: 0,
    fN: paw(b.front.x + 34, -64 + sh * 5, -10), fF: paw(b.front.x + 44, -84 - sh * 5, -24), bN: paw(b.hind.x - 18, 0, 20), bF: paw(b.hind.x + 8, -6, 26),
  };
  if (p < 0.36) return mix(crouch, fly, E.out(clamp((p - 0.3) / 0.06, 0, 1)));
  if (p < 0.45) return fly;
  if (p < 0.62) return mix(fly, bite, clamp((p - 0.45) / 0.03, 0, 1));
  return mix(bite, { ...stand(b), hy: b.hip.y + 14, pitch: -6, neck: b.neck.a + 10, jaw: 0.3, ear: 0.7 }, E.out(clamp((p - 0.62) / 0.08, 0, 1)));
}
function hurtPose(b: Beast): BPose {
  const p = stand(b);
  return { ...p, hy: b.hip.y + 16, pitch: -9, flex: 15, stretch: -7, neck: b.neck.a + 34, head: 34, jaw: 0.5, ear: 1.15, tail: b.tail.rest - 34, shut: 1, fN: paw(b.front.x + 16), fF: paw(b.front.x + 27), bN: paw(b.hind.x - 2), bF: paw(b.hind.x + 14) };
}
/** Victoire : le loup et le molosse hurlent assis, l'ours se dresse et rugit. */
function howlPose(b: Beast, t: number, bear: boolean): BPose {
  const s = Math.sin(t * 9);
  if (bear) {
    return {
      ...stand(b), hx: b.hip.x + 16, hy: b.hip.y + 6, pitch: 62, flex: -8, neck: 14, head: -14 + s * 1.5, jaw: 0.9 + s * 0.08, ear: 0.6, tail: 0,
      fN: paw(b.front.x + 34, -128 + s * 4, -30), fF: paw(b.front.x + 26, -160 - s * 4, -46), bN: paw(b.hind.x + 4), bF: paw(b.hind.x + 26),
    };
  }
  return {
    ...stand(b), hx: b.hip.x + 8, hy: b.hip.y + 40, pitch: 30, flex: -6, neck: b.neck.a - 44, head: -58 + s * 1.6, jaw: 0.46 + s * 0.08, ear: 0.95, tail: b.tail.rest + 6,
    fN: paw(b.front.x - 6), fF: paw(b.front.x + 7), bN: paw(b.hind.x + 26), bF: paw(b.hind.x + 38),
  };
}
/** Hors de combat : il s'affaisse, puis repose sur le flanc. */
function downPose(b: Beast, k: number): BPose {
  const lie: BPose = {
    ...stand(b), hy: b.hip.y + 54, pitch: -3, flex: 6, stretch: 6, neck: 22, head: 10, jaw: 0.2, ear: 1.1, tail: b.tail.rest - 26, shut: 1,
    fN: paw(b.front.x + 46, -2, 8), fF: paw(b.front.x + 56, -12, 4), bN: paw(b.hind.x + 34, -2, 6), bF: paw(b.hind.x + 46, -11, 4),
  };
  return k < 0.35 ? mix(stand(b), hurtPose(b), E.out(k / 0.35)) : mix(hurtPose(b), lie, E.in(Math.min(1, (k - 0.35) / 0.5)));
}

/* ---------- état propre à chaque animal ---------- */
interface State {
  prevX: number;
  prevT: number;
  speed: number;
  phase: number;
  mode: string;
  last: BPose | null;
  from: BPose | null;
  fromT: number;
  seed: number;
}
const STATES = new WeakMap<object, State>();

const smooth = (u: number) => u * u * (3 - 2 * u);
function poseOf(b: Beast, pose: PetPose, st: State, t: number, dt: number, bear: boolean): BPose {
  let mode: string;
  let bp: BPose;
  const k = pose.ko ?? 0;
  if (k > 0) {
    mode = 'ko';
    bp = downPose(b, k);
  } else if (pose.act !== undefined && pose.act >= 0.3 && pose.act < 0.7) {
    mode = 'bond';
    bp = pounce(b, pose.act, t, bear);
  } else if (st.speed > 45) {
    mode = 'course';
    bp = run(b, st.phase, clamp((st.speed - 120) / 260, 0, 1), bear);
  } else if (pose.howl) {
    mode = 'victoire';
    bp = howlPose(b, t, bear);
  } else {
    mode = 'repos';
    bp = idle(b, t, bear);
  }
  if ((pose.hurt ?? 0) > 0 && k === 0) bp = mix(bp, hurtPose(b), smooth(clamp((pose.hurt ?? 0) * 1.6, 0, 1)));
  if (mode !== st.mode) {
    st.from = st.mode && dt > 0 ? st.last : null;
    st.fromT = 0;
    st.mode = mode;
  }
  if (st.from) {
    st.fromT += dt;
    const u = clamp(st.fromT / (mode === 'victoire' ? 0.4 : mode === 'bond' ? 0.06 : 0.13), 0, 1);
    if (u >= 1) st.from = null;
    else bp = mix(st.from, bp, smooth(u));
  }
  st.last = bp;
  return bp;
}

/* ================= Dessin ================= */
const ALPHA_SIZE = [0.9, 0.98, 1.05, 1.14];

/** Taille d'une unité du dessin à l'écran, pour une échelle de scène de 1. */
export const petUnit = (petId: PetId, stage = 0) => UNIT * (BEASTS[petId] ?? BEASTS.chien).size * ALPHA_SIZE[clamp(Math.round(stage), 0, 3)];
type Skin = (x: number, y: number, w?: number) => V2;
type Paint = (r: MatRaw) => Mat;

/** Animal de combat. `groundY` : sol sous ses pattes ; `worldScale` = 1 à la taille des combats. */
export function drawPetInk(ctx: CanvasRenderingContext2D, petId: PetId, pose: PetPose, groundY: number, worldScale = 1): void {
  if (pose.koAlpha <= 0.02) return;
  const def = PETS[petId];
  const b = BEASTS[petId] ?? BEASTS.chien;
  const bear = petId === 'ours';
  const stage = clamp(Math.round(pose.stage ?? 0), 0, 3);
  const unit = UNIT * worldScale * b.size * ALPHA_SIZE[stage];
  const t = pose.t ?? performance.now() / 1000;

  let st = STATES.get(pose);
  if (!st) {
    st = { prevX: pose.x, prevT: t, speed: 0, phase: 0, mode: '', last: null, from: null, fromT: 0, seed: (petId.charCodeAt(0) * 37 + Math.round(pose.x)) % 97 };
    STATES.set(pose, st);
  }
  const dt = clamp(t - st.prevT, 0, 0.1);
  st.prevT = t;
  if (dt > 0) {
    const dx = pose.x - st.prevX;
    st.speed = lerp(st.speed, Math.abs(dx) / dt / Math.max(0.2, worldScale), Math.min(1, dt * 18));
    st.phase += Math.min(Math.abs(dx) * 0.085, dt * 30);
  }
  st.prevX = pose.x;
  const bp = poseOf(b, pose, st, t + st.seed, dt, bear);

  const flash = pose.hitFlash > 0.42;
  const fur = rawOf(def.furPrimary);
  const furD = rawOf(def.furSecondary);
  const m: Paint = matieres({});
  const mf: Paint = matieres({ far: true });
  const variante = `${inkScene()}${inkQuality()}|`;

  // repères du tronc : hanches et épaules, avec un raccord progressif entre les deux
  const aH = -rad(bp.pitch);
  const aS = aH + rad(bp.flex);
  const H = { x: bp.hx, y: bp.hy };
  const S = add(H, rotv({ x: b.sho.x - b.hip.x + bp.stretch, y: b.sho.y - b.hip.y }, aH));
  const skin: Skin = (x, y, w = smooth(clamp((x + 34) / 66, 0, 1))) => {
    const p = add(H, rotv({ x: x - b.hip.x, y: y - b.hip.y }, aH));
    const q = add(S, rotv({ x: x - b.sho.x, y: y - b.sho.y }, aS));
    return { x: lerp(p.x, q.x, w), y: lerp(p.y, q.y, w) };
  };
  const N0 = skin(b.neck.at.x, b.neck.at.y, 1);
  const aN = rad(bp.neck) + aH * 0.4;
  const N1 = { x: N0.x + Math.cos(aN) * b.neck.l, y: N0.y + Math.sin(aN) * b.neck.l };
  const aHd = rad(bp.head);

  /** Patte : l'avant plie vers l'arrière au coude, l'arrière plie vers l'avant au genou puis casse au jarret. */
  const legOf = (pw: Paw, front: boolean, far: boolean) => {
    const top = front ? skin(b.sho.x + (far ? 8 : 2), b.sho.y + 6, 1) : skin(b.hip.x + (far ? 8 : 0), b.hip.y + 6, 0);
    const a = rad(pw.a);
    const p = new Path2D();
    const F = front ? b.front : b.hind;
    const r = F.r;
    const low = front ? add({ x: pw.x, y: pw.y }, rotv({ x: -1, y: -17 }, a)) : add({ x: pw.x, y: pw.y }, rotv({ x: -13, y: -b.hind.l3 }, a));
    const mid = joint(top, low, F.l1, F.l2, front ? -1 : 1);
    taper(p, top, mid, r[0], r[1]);
    taper(p, mid, low, r[2] + 1.2, r[3]);
    taper(p, low, add({ x: pw.x, y: pw.y }, rotv({ x: 0, y: -7 }, a)), r[3], r[3] - 0.7);
    return { p, x: pw.x, y: pw.y, a, top, mid };
  };
  const LfN = legOf(bp.fN, true, false);
  const LfF = legOf(bp.fF, true, true);
  const LbN = legOf(bp.bN, false, false);
  const LbF = legOf(bp.bF, false, true);

  const trunk = loop(b.trunk.map(([x, y]) => skin(x, y)));
  const world = new DOMMatrix().translate(pose.x, groundY - pose.y).scale(pose.facing * pose.scaleX * unit, pose.scaleY * unit);
  const mondeN = m6(world);
  const W = (p: V2) => porte(mondeN, p.x, p.y);

  // ombre de contact
  ctx.save();
  const low = Math.max(0.35, 1 - pose.y / 150);
  ctx.globalAlpha = 0.34 * pose.koAlpha * low;
  ctx.fillStyle = 'rgba(48,24,12,1)';
  ctx.beginPath();
  ctx.ellipse(pose.x + 6 * unit * pose.facing, groundY + 2, 78 * unit * low, 10 * unit * low, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  const tip = { x: N1.x + Math.cos(aHd) * 78 * b.head.k, y: N1.y + Math.sin(aHd) * 78 * b.head.k };
  const T0 = skin(b.tail.at.x, b.tail.at.y, 0);
  const ext = [
    ...b.trunk.map(([x, y]) => skin(x, y)), ...b.tufts.map(([x, y]) => skin(x, y, 1)),
    add(N1, { x: -30, y: -72 * b.head.k }), add(N1, { x: 40, y: 48 }), tip, add(tip, { x: -8, y: -34 }), add(tip, { x: -8, y: 34 }),
    { x: bp.fN.x + 28, y: bp.fN.y }, { x: bp.fF.x + 28, y: bp.fF.y }, { x: bp.bN.x - 22, y: bp.bN.y }, { x: bp.bF.x - 22, y: bp.bF.y }, LbN.mid, LfN.mid,
    add(T0, { x: -78, y: -40 }), add(T0, { x: -70, y: 46 }),
  ].map(W);
  const mg = (stage >= 3 ? 30 : 16) * unit;
  const box = {
    x0: Math.min(...ext.map((p) => p.x)) - mg,
    y0: Math.min(...ext.map((p) => p.y)) - mg,
    x1: Math.max(...ext.map((p) => p.x)) + mg,
    y1: Math.max(...ext.map((p) => p.y), groundY - pose.y) + mg,
  };

  const paint = (g: CanvasRenderingContext2D) => {
    const base = g.getTransform().multiply(world);
    const bn = m6(base);
    const root = () => g.setTransform(...bn);
    root();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const O = { d: 6, rim: 2, lw: 2.6 };
    const leg = (L: ReturnType<typeof legOf>, far: boolean) => {
      root();
      g.save();
      if (!far) {
        // la patte proche se fond dans le corps : rien au-dessus de l'articulation
        g.translate(L.top.x, L.top.y);
        g.rotate(aH);
        g.beginPath();
        g.rect(-300, -2, 600, 600);
        g.clip();
        root();
      }
      const u = new Path2D();
      u.addPath(L.p);
      u.addPath(b.paw, new DOMMatrix().translate(L.x, L.y).rotate((L.a * 180) / Math.PI));
      g.save();
      g.translate(L.x, L.y);
      g.rotate(L.a);
      shp(g, b.claws, (far ? mf : m)(RAW.boneDark), { d: 0, rim: 0, lw: 1.6, wo: 0 });
      g.restore();
      shp(g, u, far ? mf(fur) : m(fur), { ...O, d: far ? 4 : 6, rim: far ? 0 : 2 });
      g.translate(L.x, L.y);
      g.rotate(L.a);
      ink(g, TOES, 1.4);
      g.restore();
    };
    // 1. queue
    g.save();
    g.translate(T0.x, T0.y);
    g.rotate(rad(bp.tail) + aH * 0.6);
    shp(g, b.tail.p, m(fur), O);
    if (b.tail.tip) {
      g.save();
      g.clip(b.tail.p);
      solid(g, b.tail.tip, m(furD).b);
      g.restore();
    }
    g.restore();
    // 2. pattes éloignées
    leg(LbF, true);
    leg(LfF, true);
    // 3. tronc et cou d'un seul tenant
    root();
    const u = new Path2D();
    u.addPath(trunk);
    taper(u, N0, N1, b.neck.r0, b.neck.r1);
    if (b.tufts.length) u.addPath(poly(b.tufts.map(([x, y]) => skin(x, y, 1))));
    shp(g, u, m(fur), {
      d: 9,
      rim: 2.4,
      lw: 2.8,
      extra: (c) => {
        c.fillStyle = m(b.light).s;
        c.globalAlpha = 0.75;
        c.fill(loop(b.belly.map(([x, y]) => skin(x, y))));
        c.globalAlpha = 1;
        c.fillStyle = m(furD).b;
        c.fill(poly(b.back.map(([x, y]) => skin(x, y))));
        const q = skin(0, 0, 0.4);
        c.save();
        c.translate(q.x, q.y);
        c.rotate(aH + (aS - aH) * 0.4);
        ink(c, b.fur, 1.8, INK_SOFT);
        c.restore();
      },
    });
    // 4. pattes proches, avec la ligne de la cuisse et celle de l'épaule
    leg(LbN, false);
    root();
    {
      const r = b.hind.r;
      const c = new Path2D();
      c.moveTo(LbN.top.x + r[0] * 0.1, LbN.top.y - r[0] * 0.86);
      c.quadraticCurveTo(LbN.top.x + r[0] * 0.86, LbN.top.y - r[0] * 0.66, LbN.top.x + r[0] * 0.99, LbN.top.y);
      ink(g, c, 2, INK_SOFT);
    }
    leg(LfN, false);
    root();
    {
      const r = b.front.r;
      const c = new Path2D();
      c.moveTo(LfN.top.x + r[0] * 0.2, LfN.top.y - r[0] * 1.5);
      c.quadraticCurveTo(LfN.top.x - r[0] * 1.1, LfN.top.y - r[0] * 0.9, LfN.top.x - r[0] * 0.99, LfN.top.y);
      ink(g, c, 2, INK_SOFT);
    }
    // 5. armure de dos, crinière, collier
    const metal = stage >= 3 ? b.trim : b.metal;
    const trim = stage >= 3 ? RAW.crimsonSteel : b.trim;
    if (stage >= 2) barding(g, b, skin, m, metal, trim, stage, bear);
    root();
    g.translate(N0.x, N0.y);
    g.rotate(aN);
    if (b.ruff || stage >= 1) bloc({ ctx: g, variante }, `collier|${petId}|${stage}`, () => COLLIER, ({ ctx: g }) => {
      if (b.ruff) shp(g, b.ruff, m(bear ? rawShade(def.furPrimary, 0.86) : fur), { d: 6, rim: 2, lw: 2.4 });
      if (stage >= 1) collar(g, b, m, stage, b.metal, b.trim);
    });
    // 6. tête
    root();
    g.translate(N1.x, N1.y);
    g.rotate(aHd);
    g.scale(b.head.k, b.head.k);
    head(g, b, bp, m, mf, fur, furD, stage, metal, trim, pose.ko ?? 0, variante, `${petId}|${stage}`);
  };
  const calme = !st.from && (st.mode === 'repos' ? !((pose.hurt ?? 0) > 0) : st.mode === 'ko' && (pose.ko ?? 0) >= 1);
  drawFinished(ctx, { unit, groundY, box, pied: { x: pose.x, y: groundY - pose.y }, cast: 1 - clamp(pose.y / 200, 0, 0.7), alpha: pose.koAlpha, ghost: pose.ghost, teinte: flash ? { eclair: 1 } : undefined, repos: calme ? pose : null }, paint);
  pose.ghost = null;
}

/** Places du collier et de la tête, assez larges pour les trois bêtes. */
const COLLIER = { x0: -60, y0: -72, x1: 60, y1: 72 };
const MUSEAU = { x0: -64, y0: -92, x1: 104, y1: 64 };
const TOES = P('M9 -8 L10.6 -1.6 M3.6 -8.4 L5 -1.6');
const TONGUE = P('M2 -3 C12 -5 22 -5 31 -3 C35 -1 34 3 30 3.6 C20 5 10 4 2 2 Z');
const TONGUE_RAW: MatRaw = [[214, 96, 88], [158, 56, 58], [240, 150, 140]];
const CREST = P('M-14 6 C-18 -8 -10 -24 6 -28 C2 -22 4 -19 12 -20 C8 -15 10 -11 17 -9 C10 -7 8 -2 10 4 C2 1 -6 2 -14 6 Z');

function head(g: CanvasRenderingContext2D, b: Beast, bp: BPose, m: Paint, mf: Paint, fur: MatRaw, furD: MatRaw, stage: number, metal: MatRaw, trim: MatRaw, ko: number, variante: string, cle: string) {
  const h = b.head;
  const garde = (nom: string, peint: (g: CanvasRenderingContext2D) => void) => bloc({ ctx: g, variante }, `${nom}|${cle}`, () => MUSEAU, ({ ctx }) => peint(ctx));
  const O = { d: 4.4, rim: 1.8, lw: 2.4 };
  const ear = (far: boolean) => {
    g.save();
    if (far) g.translate(h.earFar.x, h.earFar.y);
    g.translate(h.earAt.x, h.earAt.y);
    g.rotate(-bp.ear * 0.72);
    g.translate(-h.earAt.x, -h.earAt.y);
    garde(far ? 'oreilleL' : 'oreille', (g) => {
      shp(g, h.ear, (far ? mf : m)(furD), { ...O, d: 3 });
      if (!far) solid(g, h.earIn, m(b.light).s);
    });
    g.restore();
  };
  ear(true);
  if (h.cheek) garde('joue', (g) => shp(g, h.cheek!, m(fur), { ...O, d: 3 }));
  // gueule : elle s'ouvre autour de la charnière, langue et crocs visibles
  const open = bp.jaw * 0.62;
  const inJaw = (draw: (g: CanvasRenderingContext2D) => void, nom: string) => {
    g.save();
    g.translate(h.pivot.x, h.pivot.y);
    g.rotate(open);
    g.translate(-h.pivot.x, -h.pivot.y);
    garde(nom, draw);
    g.restore();
  };
  const low = (g: CanvasRenderingContext2D) => shp(g, h.fangsLow, m(RAW.bone), { d: 0, rim: 0, lw: 1.3, wo: 0 });
  if (bp.jaw > 0.2) {
    const e = rotv({ x: h.mouth.x - h.pivot.x - 4, y: h.mouth.y - h.pivot.y + 5 }, open);
    const mo = new Path2D();
    mo.moveTo(h.pivot.x - 5, h.pivot.y - 3);
    mo.lineTo(h.mouth.x - 1, h.mouth.y - 2);
    mo.lineTo(h.mouth.x - 3, h.mouth.y + 4);
    mo.lineTo(h.pivot.x + e.x, h.pivot.y + e.y);
    mo.closePath();
    shp(g, mo, m(RAW.mouth), { d: 0, rim: 0, lw: 2, wo: 0 });
    g.save();
    g.translate(h.pivot.x, h.pivot.y);
    g.rotate(open * 0.78);
    shp(g, TONGUE, m(TONGUE_RAW), { d: 1.6, rim: 0, lw: 1.4, wo: 0 });
    g.restore();
  }
  inJaw((g) => {
    if (!h.mask) low(g);
    shp(g, h.jaw, m(h.mask ? furD : b.light), { ...O, d: 3 });
  }, 'machoire');
  const clos = bp.shut > 0.5 || ko > 0.3;
  garde(clos ? 'crane clos' : 'crane', (g) => crane(g, b, m, fur, furD, stage, metal, trim, clos));
  // molosse : ses crocs du bas passent par-dessus les babines
  if (h.mask) inJaw(low, 'crocs');
  ear(false);
}
/** Ce que le crâne porte d'un seul tenant : crocs du haut, museau, regard, balafre, têtière. */
function crane(g: CanvasRenderingContext2D, b: Beast, m: Paint, fur: MatRaw, furD: MatRaw, stage: number, metal: MatRaw, trim: MatRaw, clos: boolean) {
  const h = b.head;
  const O = { d: 4.4, rim: 1.8, lw: 2.4 };
  // les crocs du haut passent devant la mâchoire
  shp(g, h.fangs, m(RAW.bone), { d: 0, rim: 0, lw: 1.4, wo: 0 });
  shp(g, h.skull, m(fur), {
    ...O,
    extra: (c) => {
      c.fillStyle = m(h.mask ? furD : b.light).b;
      c.fill(h.patch);
      ink(c, h.lines, 1.8, h.mask ? INK : INK_SOFT);
    },
  });
  shp(g, h.nose, m(RAW.darkLeather), { d: 1.4, rim: 1, lw: 1.8, wo: 0 });
  const { x, y } = h.pupil;
  if (clos) ink(g, P(`M${x - 6} ${y - 2} C${x - 2} ${y + 2.4} ${x + 3} ${y + 2.4} ${x + 6} ${y + 1}`), 2.6);
  else {
    solid(g, h.eye, b.eyeCol);
    ink(g, h.eye, 1.8);
    solid(g, circ(x, y, 1.9), INK);
    ink(g, h.brow, 4.6);
  }
  if (stage >= 1) {
    // balafre en travers de l'œil : une entaille, pas une croix
    const cut = P(`M${x - 13} ${y - 21} L${x - 9} ${y - 12} M${x - 2} ${y + 5} L${x + 5} ${y + 17}`);
    ink(g, cut, 3.4, INK_SOFT);
    ink(g, cut, 1.5, m(b.light).b);
  }
  if (stage >= 2) {
    shp(g, h.guard, m(metal), { d: 2.6, rim: 1.4, lw: 2.2 });
    ink(g, h.guardRidge, 1.6, m(trim).b);
    if (stage >= 3) {
      // cimier de l'alpha
      g.save();
      g.translate(h.earAt.x + 6, h.earAt.y - 6);
      shp(g, CREST, m(RAW.plume), { d: 3, rim: 1.4, lw: 2 });
      g.restore();
    }
  }
}

/** Collier : cuir clouté, puis hérissé de pointes. */
function collar(g: CanvasRenderingContext2D, b: Beast, m: Paint, stage: number, metal: MatRaw, trim: MatRaw) {
  // à la base du cou, par-dessus la crinière : la tête ne le cache pas
  const x = b.ruff ? 3 : 0;
  const r = b.neck.r0 + (b.ruff ? 7 : 3);
  const band = P(`M${x - 8} ${-r + 1} C${x - 1} ${-r - 4} ${x + 6} ${-r - 3} ${x + 9} ${-r + 1} C${x + 15} ${-r * 0.4} ${x + 15} ${r * 0.4} ${x + 9} ${r} C${x + 4} ${r + 4} ${x - 5} ${r + 4} ${x - 9} ${r} C${x - 3} ${r * 0.4} ${x - 3} ${-r * 0.4} ${x - 8} ${-r + 1} Z`);
  if (stage >= 2) {
    for (const a of [-1, -0.45, 0.45, 1]) {
      const y = Math.sin(a * 1.35) * r;
      const px = x + 4 + Math.cos(a * 1.35) * 5;
      const l = stage >= 3 ? 17 : 11;
      const ang = a * 1.25;
      const s = new Path2D();
      s.moveTo(px - Math.sin(ang) * 4.6, y + Math.cos(ang) * 4.6);
      s.lineTo(px + Math.cos(ang) * l, y + Math.sin(ang) * l);
      s.lineTo(px + Math.sin(ang) * 4.6, y - Math.cos(ang) * 4.6);
      s.closePath();
      shp(g, s, m(metal), { d: 1.6, rim: 0.8, lw: 1.8 });
    }
  }
  // médaille sous la gorge
  shp(g, circ(x + 4, r + 9, 7.4), m(trim), { d: 2, rim: 1, lw: 2 });
  shp(g, band, m(stage >= 3 ? RAW.crimsonSteel : RAW.plume), { d: 3, rim: 1.4, lw: 2.4 });
  for (const a of [-1.02, -0.52, 0, 0.52, 1.02]) shp(g, circ(x + 5 + Math.cos(a) * 3, Math.sin(a) * r, 3.4), m(trim), { d: 0.8, rim: 0.6, lw: 1.5, wo: 0 });
}

/** Barde : lames qui suivent le dos, sangle sous le ventre ; pointes et étoffe chez l'alpha. */
function barding(g: CanvasRenderingContext2D, b: Beast, skin: Skin, m: Paint, metal: MatRaw, trim: MatRaw, stage: number, bear: boolean) {
  const pts = b.trunk.filter(([, y]) => y < -86).sort((p, q) => p[0] - q[0]);
  /** hauteur du dos à cette abscisse */
  const top = (x: number) => {
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], clamp((x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1), 0, 1));
    return pts[pts.length - 1][1];
  };
  const low = bear ? 46 : 34;
  // sangle
  const s0 = skin(2, top(2) + low);
  const s1 = skin(4, bear ? -36 : -50);
  const strap = new Path2D();
  strap.moveTo(s0.x, s0.y - 6);
  strap.lineTo(s1.x, s1.y);
  ink(g, strap, 10);
  ink(g, strap, 6, m(RAW.darkLeather).b);
  if (stage >= 3) {
    const c = [[-38, 0], [-8, 0], [-9, low + 18], [-16, low + 10], [-23, low + 20], [-30, low + 10], [-37, low + 17]].map(([x, d]) => skin(x, top(x) + d + 6));
    shp(g, poly(c), m(RAW.plume), { d: 5, rim: 1.6, lw: 2.2 });
  }
  for (const [x0, x1] of [[-36, -10], [-14, 14], [10, 38]]) {
    const mid = (x0 + x1) / 2;
    if (stage >= 3) {
      const spike = [skin(mid - 6, top(mid - 6) + 1), skin(mid - 6, top(mid) - 19), skin(mid + 6, top(mid + 6) + 1)];
      shp(g, poly(spike), m(RAW.steel), { d: 2, rim: 1, lw: 2 });
    }
    const pl = [skin(x0, top(x0) - 3), skin(mid, top(mid) - 4), skin(x1, top(x1) - 3), skin(x1 + 3, top(x1) + low * 0.55), skin(x1 - 3, top(x1) + low), skin(mid, top(mid) + low + 5), skin(x0 + 1, top(x0) + low), skin(x0 + 3, top(x0) + low * 0.5)];
    shp(g, loop(pl), m(metal), {
      d: 5,
      rim: 2,
      lw: 2.4,
      extra: (c) => {
        const e = new Path2D();
        e.moveTo(pl[6].x, pl[6].y);
        e.quadraticCurveTo(pl[5].x, pl[5].y - 1, pl[4].x, pl[4].y);
        ink(c, e, 9, m(trim).b);
        const f = new Path2D();
        f.moveTo(pl[6].x, pl[6].y - 5.4);
        f.quadraticCurveTo(pl[5].x, pl[5].y - 6.4, pl[4].x, pl[4].y - 5.4);
        ink(c, f, 1.4);
      },
    });
    const r = skin(mid, top(mid) + low * 0.4);
    shp(g, circ(r.x, r.y, 2.6), m(trim), { d: 0.8, rim: 0.6, lw: 1.3, wo: 0 });
  }
}
