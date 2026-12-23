// Vue de face du combattant, pour les menus (Cellule, Atelier, Boutique). Le combat reste de profil.
// Même encre, mêmes matières et mêmes pièces que le profil ; seules les formes du corps et de la tête changent.
import type { BruteAppearance, EquippedGear, GearId, WeaponId } from '../types';
import { B, buildW, drawFist, drawForearm, drawShin, drawThigh, drawUpperArm, hexOfRaw, legWear } from './body';
import { bloc } from './calque';
import { circ, ell, ink, INK, INK_SOFT, inkQuality, MatRaw, P, shp, solid, TAU } from './core';
import type { DC } from './dc';
import { Cadre, coins, etendue, reunir } from './etendue';
import { drawFinished } from './finish';
import { INK_K, inkFamily, lookOf, offhandPlace } from './fighter';
import { drawnGear } from './gear';
import { cadreCasque, casqueDe, casqueFige, dessineCasque } from './tenues/casques';
import { inkScene, matieres, RAW, rawOf, rawShade } from './palette';
import type { FighterPose } from './pose';
import type { Face } from './rig';
import { BUSTE } from './tenues/commun';
import { dessineAmulette } from './tenues/amulettes';
import { cadreMainGauche, dessineMainGauche } from './tenues/boucliers';
import { cadreEpaule, capeEpaule, dessineEpaule } from './tenues/epaules';
import { cadreMain, mainFigee, mainGant, manchetteGant } from './tenues/gants';
import { armureFigee, basFace, busteArmure, cadreArmure, ceintureArmure, dosArmure, habitDe, mancheHaute } from './tenues/porte';
import { drawBow, drawFistWeapon, etendueArme, modelOf, weaponSparkle } from './weapons';

/* ================= Outils ================= */
const MIR = new DOMMatrix([-1, 0, 0, 1, 0, 0]);
/** Une forme et son reflet (gauche et droite du visage, du buste). */
function sym(d: string) {
  const p = P(d);
  const q = new Path2D(p);
  q.addPath(p, MIR);
  return q;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/* ================= Corps ================= */
const F = {
  // buste (repère : taille ; le haut du buste vers -y)
  torso: P('M-23 4 C-24 -10 -29 -26 -31 -40 C-32 -52 -28 -60 -18 -63 C-12 -65 -8 -66 -6 -67 L6 -67 C8 -66 12 -65 18 -63 C28 -60 32 -52 31 -40 C29 -26 24 -10 23 4 Z'),
  chest: P('M-21 -45 C-15 -39 -7 -39 -2 -44 M2 -44 C7 -39 15 -39 21 -45 M0 -41 L0 -12 M-9 -30 C-6 -28 -3 -28 -1.5 -30 M1.5 -30 C3 -28 6 -28 9 -30 M-9 -20 C-6 -18 -3 -18 -1.5 -20 M1.5 -20 C3 -18 6 -18 9 -20'),
  folds: P('M-18 -46 C-11 -42 -5 -42 -2 -45 M2 -45 C5 -42 11 -42 18 -46 M-13 -16 C-8 -13 -3 -13 0 -16 M0 -16 C3 -13 8 -13 13 -16'),
  neck: P('M-8.5 -60 L-8.5 -73 C-6 -77 6 -77 8.5 -73 L8.5 -60 Z'),
  neckShade: P('M-10 -69 C-4 -63 4 -63 10 -69 L10 -80 L-10 -80 Z'),
  strap: P('M-24 -57 L-15 -65 L24 -6 L17 2 Z'),
  strapLine: P('M-19 -59 L20 -3'),
  stud: circ(0, -31, 3.2),
  sash: P('M-26 -55 L-13 -66 L27 -10 L17 4 Z'),
  sashLines: P('M-17 -59 L21 -5 M-11 -63 L25 -11'),
  vest: sym('M-23 4 C-24 -10 -29 -26 -31 -40 C-32 -52 -28 -60 -18 -63 L-8 -66 L-11 -40 L-9 4 Z'),
  lapels: P('M-9 -67 L0 -42 L9 -67 L13 -65.5 L1.5 -33 L-1.5 -33 L-13 -65.5 Z'),
  collarV: P('M-9 -67 L0 -50 L9 -67 L14 -65 L0 -42 L-14 -65 Z'),
  hem: P('M-24 4 L24 4 L24.4 -3 L-24.4 -3 Z'),
  emblem: circ(0, -33, 7.5),
  emblemIn: circ(0, -33, 4),
  scarf: P('M-15 -71 C-6 -77 6 -77 15 -71 L16 -61 C6 -65 -6 -65 -16 -61 Z'),
  scarfLines: P('M-9 -69 C-3 -72 3 -72 9 -69'),
  // bassin (repère : centre des hanches)
  shorts: P('M-25 -2 L25 -2 C26 8 27 16 27 24 L4 26 L0 17 L-4 26 L-27 24 C-27 16 -26 8 -25 -2 Z'),
  shortsLine: P('M0 2 L0 15'),
  loin: P('M-25 -2 L25 -2 C26 6 26 12 25 17 L-25 17 C-26 12 -26 6 -25 -2 Z'),
  loinFlap: P('M-9 0 L9 0 L10 34 C5 37 -5 37 -10 34 Z'),
  belt: P('M-26 -10 C-8 -12 8 -12 26 -10 L26 0 C8 -2 -8 -2 -26 0 Z'),
  obi: P('M-26 -16 C-8 -18 8 -18 26 -16 L26 2 C8 0 -8 0 -26 2 Z'),
  obiKnot: P('M12 -12 C6 -20 22 -22 21 -11 Z M15 -6 L10 12 L15 13 L20 -4 Z'),
  buckle: P('M-5.5 -12.5 L5.5 -12.5 Q6.5 -12.5 6.5 -11.5 L6.5 1 Q6.5 2 5.5 2 L-5.5 2 Q-6.5 2 -6.5 1 L-6.5 -11.5 Q-6.5 -12.5 -5.5 -12.5 Z'),
  buckleHole: P('M-3 -9 L3 -9 L3 -1.5 L-3 -1.5 Z'),
  // botte vue de face (repère : cheville)
  boot: P('M-11.5 -21 L11.5 -21 L12.6 -9 C16.6 -7 20 -1 19 5.6 L-19 5.6 C-20 -1 -16.6 -7 -12.6 -9 Z'),
  bootCuff: P('M-13 -23 L13 -23 L12.6 -14.6 L-12.6 -14.6 Z'),
  sole: P('M-19.6 4.4 L19.6 4.4 L19.6 10 L-19.6 10 Z'),
  bootLines: P('M-8 -3 C-3 -0.6 3 -0.6 8 -3 M-3 -12 L-3 -6'),
  sabatonLines: P('M-12.6 -9 C-5 -5 5 -5 12.6 -9 M-15.6 -4.4 C-6 0 6 0 15.6 -4.4 M-18 0.6 C-7 4.6 7 4.6 18 0.6 M0 -20 L0 -7'),
  greave: P('M-9.4 -2 C-5 -6 5 -6 9.4 -2 C10.2 12 8.6 27 6.8 39 L-6.8 39 C-8.6 27 -10.2 12 -9.4 -2 Z'),
  greaveLine: P('M0 2 L0 37'),
  kneeGuard: P('M-8 -7.6 C-4 -12 4 -12 8 -7.6 C9.8 -1 6.4 5.6 0 8.6 C-6.4 5.6 -9.8 -1 -8 -7.6 Z'),
};
const TABS_F = [-18, -9, 9, 18];

/* ================= Armures vues de face ================= */
const CUIRASS = P(BUSTE);
function drawArmorFront(dc: DC, id: GearId, bare: boolean) {
  if (bare) {
    shp(dc.ctx, CUIRASS, dc.m(dc.look.skin), { d: 7, rim: 1.8, lw: 2.4 });
    ink(dc.ctx, F.chest, 1.3, INK_SOFT);
  }
  busteArmure(dc, id, 'face');
}

function drawOutfitFront(dc: DC, style: BruteAppearance['outfitStyle']) {
  const ctx = dc.ctx;
  const prim = dc.m(dc.look.prim);
  const sec = dc.m(dc.look.sec);
  const skin = dc.m(dc.look.skin);
  switch (style) {
    case 'gladiator':
      shp(ctx, F.torso, skin, { d: 7, rim: 1.8 });
      ink(ctx, F.chest, 1.3, INK_SOFT);
      shp(ctx, F.strap, dc.m(RAW.leather), { d: 2.5, clip: F.torso, lw: 1.8 });
      ink(ctx, F.strapLine, 1, 'rgba(42,24,16,.5)');
      shp(ctx, F.stud, dc.m(RAW.bronze), { d: 1.5, rim: 1, lw: 1.4 });
      return;
    case 'brawler':
      shp(ctx, F.torso, skin, { d: 7, rim: 1.8 });
      ink(ctx, F.chest, 1.3, INK_SOFT);
      shp(ctx, F.vest, prim, { d: 5, rim: 1.4, lw: 2.2 });
      return;
    case 'nomad':
      shp(ctx, F.torso, prim, { d: 7, rim: 1.8 });
      ink(ctx, F.folds, 1.3, INK_SOFT);
      shp(ctx, F.sash, sec, { d: 3, clip: F.torso, lw: 1.8 });
      ink(ctx, F.sashLines, 1, INK_SOFT);
      return;
    case 'ronin':
      shp(ctx, F.torso, prim, { d: 7, rim: 1.8 });
      ink(ctx, F.folds, 1.2, INK_SOFT);
      shp(ctx, F.lapels, sec, { d: 1.5, clip: F.torso, lw: 1.6 });
      return;
    case 'champion':
      shp(ctx, F.torso, prim, { d: 7, rim: 1.8 });
      ink(ctx, F.folds, 1.3, INK_SOFT);
      shp(ctx, F.hem, dc.m(RAW.gold), { d: 1, clip: F.torso, lw: 1.4, wo: 0 });
      shp(ctx, F.collarV, dc.m(RAW.gold), { d: 1.2, clip: F.torso, lw: 1.4, wo: 0 });
      shp(ctx, F.emblem, dc.m(RAW.gold), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, F.emblemIn, sec, { d: 1, lw: 1.2 });
      return;
    default:
      shp(ctx, F.torso, prim, { d: 7, rim: 1.8 });
      ink(ctx, F.folds, 1.3, INK_SOFT);
      shp(ctx, F.strap, sec, { d: 2.5, clip: F.torso, lw: 1.8 });
      ink(ctx, F.strapLine, 1, 'rgba(42,24,16,.5)');
      shp(ctx, F.stud, dc.m(RAW.brass), { d: 1.5, rim: 1, lw: 1.4 });
  }
}

function drawPelvisFront(dc: DC, style: BruteAppearance['outfitStyle']) {
  const ctx = dc.ctx;
  const prim = dc.m(dc.look.prim);
  if (style === 'gladiator') {
    shp(ctx, F.loin, prim, { d: 4 });
    shp(ctx, F.loinFlap, prim, { d: 3, rim: 1, lw: 2 });
    return;
  }
  if (style === 'brawler') {
    shp(ctx, F.shorts, dc.m(dc.look.sec), { d: 5 });
    ink(ctx, F.shortsLine, 1.3);
    return;
  }
  const k = style === 'nomad' || style === 'ronin' ? 0.72 : 0.64;
  shp(ctx, F.shorts, dc.m(rawShade(hexOfRaw(dc.look.prim), k)), { d: 5 });
  ink(ctx, F.shortsLine, 1.3);
}

function drawBeltFront(dc: DC, style: BruteAppearance['outfitStyle'], sway: number) {
  const ctx = dc.ctx;
  if (style === 'ronin') {
    const sec = dc.m(dc.look.sec);
    shp(ctx, F.obi, sec, { d: 3, rim: 1, lw: 2 });
    shp(ctx, F.obiKnot, sec, { d: 2, lw: 1.8 });
    return;
  }
  if (style === 'nomad') {
    shp(ctx, F.belt, dc.m(dc.look.sec), { d: 3 });
    return;
  }
  const leather = dc.m(RAW.leather);
  if (style === 'gladiator' || style === 'champion' || style === 'tunic') {
    TABS_F.forEach((x, i) => {
      ctx.save();
      ctx.translate(x, -1);
      ctx.rotate(sway * (i % 2 ? 1 : -1) * 0.6);
      shp(ctx, B.tab, leather, { d: 2, lw: 1.8 });
      shp(ctx, B.tabStud, dc.m(RAW.brass), { d: 0, lw: 1 });
      ctx.restore();
    });
  }
  shp(ctx, F.belt, leather, { d: 3 });
  shp(ctx, F.buckle, dc.m(RAW.brass), { d: 2, rim: 1.2, lw: 1.6 });
  solid(ctx, F.buckleHole, leather.s);
}

/** Jambière de métal et sa genouillère (repère du tibia). */
function drawGreaveFront(dc: DC, metal: MatRaw, trim: MatRaw) {
  const ctx = dc.ctx;
  shp(ctx, F.greave, dc.m(metal), { d: 3.6, rim: 1.6, lw: 2 });
  ink(ctx, F.greaveLine, 1.3, INK_SOFT);
  shp(ctx, F.kneeGuard, dc.m(trim), { d: 2.6, rim: 1.3, lw: 1.9 });
}
function drawBootFront(dc: DC, metal: MatRaw | null) {
  const ctx = dc.ctx;
  const c = dc.m(metal ?? RAW.boot);
  shp(ctx, F.boot, c, { d: 3.5, rim: 1.2 });
  shp(ctx, F.sole, metal ? dc.m(RAW.darkLeather) : { b: c.s, s: c.s, l: c.s }, { d: 0, lw: 1.8 });
  if (metal) {
    ink(ctx, F.sabatonLines, 1.3);
    return;
  }
  shp(ctx, F.bootCuff, c, { d: 2, rim: 1, lw: 1.8 });
  ink(ctx, F.bootLines, 1.2);
}

function drawCapeFront(dc: DC, raw: MatRaw, wave: number, trim?: MatRaw | null) {
  const ctx = dc.ctx;
  const w = Math.sin(wave) * 3;
  const p = new Path2D();
  p.moveTo(-25, -63);
  p.bezierCurveTo(-36, -30, -42, 20, -44 + w, 70);
  p.quadraticCurveTo(-20, 76 - w, 0, 73 + w);
  p.quadraticCurveTo(20, 76 + w, 44 - w, 70);
  p.bezierCurveTo(42, 20, 36, -30, 25, -63);
  p.closePath();
  shp(ctx, p, dc.m(raw), { d: 7, rim: 1.4 });
  if (trim) {
    const h = new Path2D();
    h.moveTo(-44 + w, 70);
    h.quadraticCurveTo(-20, 76 - w, 0, 73 + w);
    h.quadraticCurveTo(20, 76 + w, 44 - w, 70);
    ink(ctx, h, 4.5, INK);
    ink(ctx, h, 2.6, dc.m(trim).b);
  }
}

/* ================= Tête vue de face ================= */
const HF = {
  // repère : bas du menton en 0, sommet du crâne vers -80. Yeux bas et grands, comme une figurine.
  head: P('M-11 -0.5 L11 -0.5 C16 -0.5 20.6 -2.6 24.6 -7.6 L31.4 -18.4 C33.8 -24.4 35 -33 35 -44 C35 -58 31 -72 18 -77.6 C12 -80 -12 -80 -18 -77.6 C-31 -72 -35 -58 -35 -44 C-35 -33 -33.8 -24.4 -31.4 -18.4 L-24.6 -7.6 C-20.6 -2.6 -16 -0.5 -11 -0.5 Z'),
  jaw: P('M-36 -22 L-26.6 -7.6 C-20 -1.6 20 -1.6 26.6 -7.6 L36 -22 L36 4 L-36 4 Z'),
  cheekLines: sym('M-30.6 -25 C-29.4 -20 -27.6 -16.4 -24.6 -13'),
  frown: P('M-2.6 -36.4 L-1.4 -31.4 M2.6 -36.4 L1.4 -31.4'),
  lowLip: P('M-3.2 -4.2 C-1.2 -3.4 1.2 -3.4 3.2 -4.2'),
  forehead: P('M-37 -57 C-18 -51 18 -51 37 -57 L37 -48 C18 -43 -18 -43 -37 -48 Z'),
  ears: sym('M-34.5 -36 C-42.5 -40 -45 -25 -39 -18.5 C-36.5 -15.8 -33.6 -17 -33.4 -20.4 Z'),
  earLines: sym('M-37.6 -33.6 C-40.4 -31 -40.6 -26 -38 -22.6'),
  nose: P('M-1 -29 C-0.6 -24.6 -1.8 -20 -4 -16.4 C-3.2 -14.4 -1 -13.8 0.8 -14.6 M3 -14.8 C3.8 -15.2 4.4 -16 4.4 -16.8'),
  mouthCalm: P('M-7 -6.2 C-3.4 -8.6 3.4 -8.6 7 -6.2'),
  mouthFierce: P('M-7.6 -5.6 C-3.4 -9.8 3.4 -9.8 7.6 -5.6'),
  mouthSmile: P('M-8.5 -10.6 C-5 -2.6 5 -2.6 8.5 -10.6 C4 -9 -4 -9 -8.5 -10.6 Z'),
  teeth: P('M-8.5 -11.2 L8.5 -11.2 L8.5 -8.2 L-8.5 -8.2 Z'),
  // sourcils épais, en biais vers le nez (air décidé)
  browCalm: sym('M-26.6 -39.8 C-19.4 -42.6 -11.4 -40 -3.8 -33.4 L-6.6 -29.8 C-12.2 -35.2 -18.8 -37.4 -25.6 -36 Z'),
  browAngry: sym('M-26.6 -42.4 C-18.8 -43 -10.4 -39 -3.4 -31.6 L-6.6 -28.4 C-12.4 -34.2 -18.6 -37.2 -25.8 -38.2 Z'),
  blink: sym('M-21.5 -28 C-17.5 -24.8 -10 -24.8 -6 -28'),
  happy: sym('M-21.5 -26 C-18.5 -32.6 -9 -32.6 -6 -26'),
};
interface EyeF {
  white: Path2D;
  lid: Path2D;
  low: Path2D;
  cx: number;
  inward: number;
}
function eyeAt(cx: number): EyeF {
  const out = cx < 0 ? -1 : 1;
  const xo = cx + out * 7.8; // coin extérieur
  const xi = cx - out * 7.4; // coin intérieur (côté nez)
  const white = new Path2D();
  white.moveTo(xo, -29.4);
  white.bezierCurveTo(xo - out * 1.6, -35.6, xi + out * 4.4, -34.6, xi, -28.8);
  white.bezierCurveTo(xi + out * 2, -20.6, xo - out * 2.4, -20.2, xo, -29.4);
  white.closePath();
  const lid = new Path2D();
  lid.moveTo(xo + out * 0.8, -29.8);
  lid.bezierCurveTo(xo - out * 1.6, -36, xi + out * 4.4, -35, xi - out * 0.6, -28.4);
  const low = new Path2D();
  low.moveTo(xi + out * 2.4, -24.8);
  low.bezierCurveTo(xi + out * 4.6, -21.4, xo - out * 4.6, -21.4, xo - out * 2, -24.4);
  return { white, lid, low, cx, inward: -out };
}
const EYES_F = [eyeAt(-13.6), eyeAt(13.6)];

const HR = {
  cap: P('M-36.4 -38 C-38.6 -62 -26 -85 0 -86 C26 -85 38.6 -62 36.4 -38 L33 -40 C32.4 -46 30.4 -50 26 -52 C16 -55 8 -52 0 -54 C-8 -52 -16 -55 -26 -52 C-30.4 -50 -32.4 -46 -33 -40 Z'),
  capLines: P('M-15 -81 C-19 -74 -21 -66 -21 -57 M0 -85 C-1 -77 -1 -68 0 -58 M15 -81 C19 -74 21 -66 21 -57'),
  spiky: P('M-36.4 -38 C-39.6 -50 -39.6 -60 -35.6 -68 L-41 -78 L-29.4 -78.4 L-29.6 -92 L-17.4 -84.6 L-9 -101 L0 -88.6 L9.4 -101 L16.6 -85 L28.6 -92.6 L29.4 -79 L41 -78.4 L35.6 -68 C39.6 -60 39.6 -50 36.4 -38 L33 -40 C32.4 -46 30.4 -50 26 -52 L21 -46.6 L17 -54 C11 -55 6 -52 0 -55 C-6 -52 -11 -55 -17 -54 L-21 -46.6 L-26 -52 C-30.4 -50 -32.4 -46 -33 -40 Z'),
  spikyLines: P('M-21 -76 L-15 -66 M-2 -86 L-2 -72 M15 -80 L11 -68'),
  bun: circ(0, -93, 10.6),
  bunLines: P('M-6.4 -97 C-2 -93 2 -93 6.4 -97 M-7.4 -90 C-2 -87 2 -87 7.4 -90'),
  bunTie: P('M-7.4 -85.4 L7.4 -85.4 L6.4 -81.4 L-6.4 -81.4 Z'),
  mohawk: P('M-8 -54 C-9.6 -74 -7.4 -94 0 -108 C7.4 -94 9.6 -74 8 -54 C4 -56 -4 -56 -8 -54 Z'),
  mohawkLines: P('M-3 -64 L-2 -94 M3 -64 L2 -94'),
  shaggy: P('M-39 -22 C-43 -48 -37 -82 0 -87 C37 -82 43 -48 39 -22 L35 -30 L33.4 -41 C30.4 -48 26 -52 19 -52.4 L14.6 -45.6 L9 -53.6 L0 -47.6 L-9 -53.6 L-14.6 -45.6 L-19 -52.4 C-26 -52 -30.4 -48 -33.4 -41 L-35 -30 Z'),
  shaggyLines: P('M-23 -79 C-28 -70 -32 -58 -34 -42 M23 -79 C28 -70 32 -58 34 -42 M0 -86 L0 -70'),
  shine: P('M-15 -71 C-10 -75.6 -2 -76.6 4.4 -75.6'),
  horns: sym('M-23 -77 C-31 -85 -37 -95 -35 -106 C-29 -98 -21 -92 -13 -84 Z'),
  ponytail: P('M17 -74 C31 -70 41 -52 39 -28 C38 -16 34 -8 30 -4 C31 -18 30 -34 23 -48 Z'),
  ponytailLines: P('M27 -62 C33 -48 35 -34 33 -18'),
  braid: [[32, -44, 6.2, 7.2], [33, -32, 5.8, 6.8], [33, -20, 5.4, 6.4], [32, -9, 5, 5.8]] as const,
  crownBraid: [[-31, -52], [-28, -64], [-21, -74], [-11, -80], [0, -82], [11, -80], [21, -74], [28, -64], [31, -52]] as const,
  curls: [[-33, -42], [-33.6, -53], [-28, -65], [-19, -74], [-7, -79], [6, -79], [18, -74], [27, -65], [33, -53], [33, -42]] as const,
  band: P('M-36.4 -50 C-18 -55.6 18 -55.6 36.4 -50 L36.4 -42.6 C18 -48.2 -18 -48.2 -36.4 -42.6 Z'),
  knot: P('M35.4 -49 C42.4 -54 46.4 -44 40.4 -41 Z M37.4 -44 L46.4 -34 L41.4 -32 L35.4 -42 Z'),
  fringe: P('M-25 -38 C-17 -51.6 17 -51.6 25 -38 L19.6 -36.6 L13.6 -43.4 L7 -38.6 L0 -44.6 L-7 -38.6 L-13.6 -43.4 L-19.6 -36.6 Z'),
};
const BD = {
  stubble: P('M-33 -22 L-24.6 -7.6 C-20.6 -2.6 -16 -0.5 -11 -0.5 L11 -0.5 C16 -0.5 20.6 -2.6 24.6 -7.6 L33 -22 C26 -12 18 -6.6 10 -8.4 C5 -10.4 -5 -10.4 -10 -8.4 C-18 -6.6 -26 -12 -33 -22 Z'),
  goatee: P('M-5.6 -5.2 C-5.6 0 -3 4.4 0 6.4 C3 4.4 5.6 0 5.6 -5.2 C2.6 -4 -2.6 -4 -5.6 -5.2 Z'),
  mustache: P('M-10.2 -10.8 C-6.8 -15 -2.4 -14.2 0 -12.8 C2.4 -14.2 6.8 -15 10.2 -10.8 C6.8 -11.4 2.8 -10.4 0 -9.6 C-2.8 -10.4 -6.8 -11.4 -10.2 -10.8 Z'),
  full: P('M-34.4 -26 C-34.4 -8 -20.4 8.6 0 10.6 C20.4 8.6 34.4 -8 34.4 -26 L30.4 -22 C28.4 -14 20.4 -9.6 12 -10.8 C6 -12.2 -6 -12.2 -12 -10.8 C-20.4 -9.6 -28.4 -14 -30.4 -22 Z'),
  viking: P('M-34.4 -26 C-34.4 -8 -22.4 4.6 -11 10.6 C-9 18.6 -4.6 26.6 0 30.6 C4.6 26.6 9 18.6 11 10.6 C22.4 4.6 34.4 -8 34.4 -26 L30.4 -22 C28.4 -14 20.4 -9.6 12 -10.8 C6 -12.2 -6 -12.2 -12 -10.8 C-20.4 -9.6 -28.4 -14 -30.4 -22 Z'),
  vikingLines: P('M-4 8 L-2 24 M4 8 L2 24 M-18 -4 C-16 2 -13 6 -10 9 M18 -4 C16 2 13 6 10 9'),
  vikingRings: [circ(-1.6, 16.4, 2.4), circ(1.6, 23.4, 2.2)],
};
const PT = {
  stripes: sym('M-30 -21.4 L-18.4 -19.8 L-18.8 -17 L-30 -18.6 Z M-29 -15.4 L-18.4 -13.8 L-18.8 -11 L-29 -12.6 Z'),
  fangs: sym('M-22.6 -20 L-18.2 -20 L-20.4 -13 Z M-16.6 -20 L-12.2 -20 L-14.4 -14 Z'),
  flame: P('M0 -36.4 C-4.2 -39.4 -3.6 -44.6 0 -49.6 C1 -45.4 3.6 -44.8 2.8 -41.4 C4.6 -42.4 5.2 -43.8 5.2 -45.4 C6.8 -41.4 5.2 -37.4 0 -36.4 Z'),
  rune: P('M0 -38.6 L0 -49.4 M-4.2 -44 L4.2 -44'),
  runeRing: circ(0, -44, 4.6),
  scar: P('M-22 -41 L-10 -17 M-19 -35 L-15 -36.6 M-15.6 -28.4 L-11.6 -30'),
  patch: ell(13.6, -28.6, 8.8, 7.8),
  patchStrap: P('M-36 -44 C-18 -47 -2 -40 5 -33.4 M22.4 -25 L36 -21'),
};

function drawEyesFront(dc: DC, look: number) {
  const ctx = dc.ctx;
  const st = dc.face;
  if (st === 'hurt' || st === 'ko' || dc.blink) {
    ink(ctx, HF.blink, 2.8);
    return;
  }
  if (st === 'victory') {
    ink(ctx, HF.happy, 2.6);
    return;
  }
  for (const e of EYES_F) {
    solid(ctx, e.white, '#FFF8EE');
    ctx.save();
    ctx.clip(e.white);
    const px = e.cx + e.inward * 0.5 + look;
    const py = -26.8;
    ctx.fillStyle = dc.look.eyeHex;
    ctx.beginPath();
    ctx.ellipse(px, py, 5.3, 6.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0E0906';
    ctx.beginPath();
    ctx.ellipse(px, py + 0.3, 3.1, 3.7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px + 1.7, py - 2.7, 1.8, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1.7, py + 2.9, 0.8, 0, TAU);
    ctx.fill();
    ctx.restore();
    ink(ctx, e.low, 1.1);
    ink(ctx, e.lid, 4);
  }
}
function drawMouthFront(dc: DC) {
  const ctx = dc.ctx;
  const st = dc.face;
  if (st === 'victory' || st === 'shout') {
    shp(ctx, HF.mouthSmile, dc.m(RAW.mouth), { d: 0, lw: 1.6, wo: 0 });
    ctx.save();
    ctx.clip(HF.mouthSmile);
    solid(ctx, HF.teeth, '#FFF5E8');
    ctx.restore();
  } else if (st === 'fierce') ink(ctx, HF.mouthFierce, 2.1);
  else ink(ctx, HF.mouthCalm, 2);
  if (st !== 'victory' && st !== 'shout') ink(ctx, HF.lowLip, 1.1, INK_SOFT);
}
function drawBrowsNoseFront(dc: DC) {
  const ctx = dc.ctx;
  const st = dc.face;
  solid(ctx, st === 'fierce' || st === 'shout' ? HF.browAngry : HF.browCalm, INK);
  ink(ctx, HF.frown, 1.2, INK_SOFT);
  ink(ctx, HF.nose, 1.7);
}
function drawBeardFront(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const b = a.beardStyle ?? 'none';
  if (b === 'none') return;
  const hair = dc.m(dc.look.hair);
  if (b === 'stubble') {
    ctx.globalAlpha = 0.34;
    solid(ctx, BD.stubble, hair.b);
    ctx.globalAlpha = 1;
    return;
  }
  if (b === 'goatee') {
    shp(ctx, BD.goatee, hair, { d: 1.5, rim: 0.8, lw: 1.6 });
    shp(ctx, BD.mustache, hair, { d: 1, lw: 1.4 });
    return;
  }
  if (b === 'full_beard') {
    shp(ctx, BD.full, hair, { d: 2.5, rim: 1, lw: 1.8 });
    shp(ctx, BD.mustache, hair, { d: 1, lw: 1.4 });
    return;
  }
  shp(ctx, BD.viking, hair, { d: 3, rim: 1.2, lw: 2 });
  ink(ctx, BD.vikingLines, 1.1, INK_SOFT);
  shp(ctx, BD.mustache, hair, { d: 1, lw: 1.4 });
  for (const r of BD.vikingRings) shp(ctx, r, dc.m(RAW.gold), { d: 1, rim: 0.8, lw: 1.3 });
}
function drawPaintFront(dc: DC, a: BruteAppearance, cache: boolean) {
  const ctx = dc.ctx;
  const wp = a.warPaint ?? 'none';
  if (wp === 'stripes') solid(ctx, PT.stripes, '#C8372A');
  else if (wp === 'fangs') shp(ctx, PT.fangs, { b: '#F6F1E6', s: '#D8CFBF', l: '#FFFFFF' }, { d: 0, lw: 0.9, wo: 0 });
  else if (wp === 'flame') solid(ctx, PT.flame, '#E8661F');
  else if (wp === 'rune') {
    ink(ctx, PT.runeRing, 2.2, '#2C7FB8');
    ink(ctx, PT.rune, 2.2, '#2C7FB8');
  }
  if (a.accessory === 'scar') ink(ctx, PT.scar, 1.6, '#8F2A22');
  if (a.accessory === 'eyepatch' && !cache) {
    ink(ctx, PT.patchStrap, 3.2);
    ink(ctx, PT.patchStrap, 1.4, dc.m(RAW.darkLeather).b);
    shp(ctx, PT.patch, dc.m(RAW.darkLeather), { d: 1.5, lw: 1.8 });
  }
}
function drawHairBackFront(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const hair = dc.m(dc.look.hair);
  if (a.hairStyle === 'ponytail') {
    shp(ctx, HR.ponytail, hair, { d: 4, rim: 1.4, lw: 2.2 });
    ink(ctx, HR.ponytailLines, 1.2, INK_SOFT);
  } else if (a.hairStyle === 'braid') {
    for (let i = HR.braid.length - 1; i >= 0; i--) {
      const [x, y, rx, ry] = HR.braid[i];
      shp(ctx, ell(x, y, rx, ry), hair, { d: 2, rim: 1, lw: 1.8 });
    }
    shp(ctx, P('M29 -4 L35 -4 L34 0 L30 0 Z'), dc.m(dc.look.sec), { d: 1, lw: 1.4 });
  } else if (a.hairStyle === 'shaggy') {
    shp(ctx, P('M-39 -22 C-41 -12 -38 -4 -34 0 L-32 -22 Z M39 -22 C41 -12 38 -4 34 0 L32 -22 Z'), hair, { d: 2, lw: 2 });
  }
}
function drawHairFrontF(dc: DC, a: BruteAppearance) {
  const ctx = dc.ctx;
  const hair = dc.m(dc.look.hair);
  switch (a.hairStyle) {
    case 'bald':
      ink(ctx, HR.shine, 2.6, dc.m(dc.look.skin).l);
      return;
    case 'spiky':
      shp(ctx, HR.spiky, hair, { d: 6, rim: 2.4 });
      ink(ctx, HR.spikyLines, 1.4);
      return;
    case 'topknot':
      shp(ctx, HR.bun, hair, { d: 3, rim: 1.6, lw: 2.2 });
      ink(ctx, HR.bunLines, 1.2, INK_SOFT);
      shp(ctx, HR.cap, hair, { d: 5, rim: 2 });
      ink(ctx, HR.capLines, 1.2, INK_SOFT);
      shp(ctx, HR.bunTie, dc.m(dc.look.sec), { d: 1.2, rim: 0.8, lw: 1.6 });
      return;
    case 'mohawk':
      ctx.globalAlpha = 0.55;
      solid(ctx, HR.cap, dc.m(dc.look.shaved).b);
      ctx.globalAlpha = 1;
      shp(ctx, HR.mohawk, hair, { d: 5, rim: 2 });
      ink(ctx, HR.mohawkLines, 1.3);
      return;
    case 'shaggy':
      shp(ctx, HR.shaggy, hair, { d: 6, rim: 2.2 });
      ink(ctx, HR.shaggyLines, 1.3, INK_SOFT);
      return;
    case 'horned':
      shp(ctx, HR.horns, hair, { d: 3, rim: 1.4, lw: 2.2 });
      shp(ctx, HR.cap, hair, { d: 5, rim: 2 });
      ink(ctx, HR.capLines, 1.2, INK_SOFT);
      return;
    case 'curls':
      shp(ctx, HR.cap, hair, { d: 5, rim: 2 });
      for (const [x, y] of HR.curls) shp(ctx, circ(x, y, 6.6), hair, { d: 2, rim: 1, lw: 1.8 });
      return;
    case 'crown':
      shp(ctx, HR.cap, hair, { d: 5, rim: 2 });
      for (const [x, y] of HR.crownBraid) shp(ctx, ell(x, y, 5.8, 4.8), hair, { d: 2, rim: 1, lw: 1.6 });
      return;
    default:
      shp(ctx, HR.cap, hair, { d: 5, rim: 2 });
      ink(ctx, HR.capLines, 1.2, INK_SOFT);
  }
}
function drawHeadFront(dc: DC, a: BruteAppearance, helmId: GearId | null, look: number, devant = true) {
  const ctx = dc.ctx;
  const H = casqueDe(helmId);
  const cheveux = H?.ch ?? 'full';
  const skin = dc.m(dc.look.skin);
  if (H) dessineCasque(dc, helmId!, 'face', 'dos');
  if (cheveux === 'full') drawHairBackFront(dc, a);
  if (!H || H.or) {
    shp(ctx, HF.ears, skin, { d: 2.5, rim: 1.2, lw: 1.8 });
    ink(ctx, HF.earLines, 1.2);
  }
  shp(ctx, HF.head, skin, {
    d: 6,
    rim: 2.2,
    extra: (c) => {
      solid(c, HF.forehead, skin.s);
      solid(c, HF.jaw, skin.s);
    },
  });
  ink(ctx, HF.cheekLines, 1.2, INK_SOFT);
  drawPaintFront(dc, a, H?.couvre === 'visage');
  drawEyesFront(dc, look);
  drawBrowsNoseFront(dc);
  if (!H?.couvre) {
    drawBeardFront(dc, a);
    drawMouthFront(dc);
  }
  if (cheveux === 'full') drawHairFrontF(dc, a);
  if (!H && a.accessory === 'headband') {
    const band = dc.m(rawOf('#D23B2C'));
    shp(ctx, HR.knot, band, { d: 2.5, lw: 2 });
    shp(ctx, HR.band, band, { d: 3, rim: 1.5, lw: 2.2 });
  }
  if (H && H.frange && a.hairStyle !== 'bald') shp(ctx, HR.fringe, dc.m(dc.look.hair), { d: 2, rim: 1, lw: 1.8 });
  if (H && devant) drawHelmFrontOn(dc, helmId!, look);
}
function drawHelmFrontOn(dc: DC, helmId: GearId, look: number) {
  dc.yeux = () => drawEyesFront(dc, look);
  dessineCasque(dc, helmId, 'face', 'devant');
  dc.yeux = undefined;
}
/** Place des morceaux du corps vus de face, chacun dans son repère : coiffures, barbes et tenues comprises. */
const TETE_F: Cadre = { x0: -50, y0: -118, x1: 56, y1: 38 };
const BUSTE_F: Cadre = { x0: -41, y0: -80, x1: 41, y1: 15 };
const BASSIN_F: Cadre = { x0: -36, y0: -13, x1: 36, y1: 45 };
const JAMBES_F: Cadre = { x0: -78, y0: -120, x1: 78, y1: 12 };
const BRAS_F: Cadre = { x0: -25, y0: -22, x1: 25, y1: 51 };
const POING_F: Cadre = { x0: -20, y0: -11, x1: 23, y1: 29 };

/* ================= Le combattant ================= */
const SANGLE_F = P('M15 -66 L24 -60 L-20 4 L-28 -2 Z');
const SEEDS = new WeakMap<object, number>();
/** Largeur du buste et du bassin vus de face (plus larges que de profil). */
const TORSO_W = 1.25;
const PELVIS_W = 1.2;
const LIMB_W = 1.28;

/**
 * Dessine le combattant de face, dans les menus. Mêmes arguments que le dessin de profil : la pose
 * apporte l’horloge (breath), le saut (y), l’écrasement (scaleX, scaleY) et la bravade (furieAura).
 */
/** Pose d'un bras vu de face : angles du bras et de l'avant-bras, raccourci, angle du poing. */
interface ArmPose {
  u: number;
  f: number;
  k: number;
  fist: number;
}
export function drawBruteFrontInk(
  ctx: CanvasRenderingContext2D,
  pose: FighterPose,
  appearance: BruteAppearance,
  weaponId: WeaponId | null,
  groundY: number,
  scale = 1,
  equippedGear?: EquippedGear,
  weaponUpgradeTier = 0
): void {
  const look = lookOf(appearance);
  let seed = SEEDS.get(appearance);
  if (seed === undefined) {
    seed = Math.random() * 3000;
    SEEDS.set(appearance, seed);
  }
  const t = pose.breath / 3.4;
  const T = t * 1000 + seed;
  const flex = clamp01((pose.furieAura ?? 0) / 0.5);
  const face: Face = flex > 0.2 || pose.expression === 'fierce' ? 'fierce' : pose.expression === 'victory' ? 'victory' : 'calm';
  const blink = face === 'calm' && T % 3700 < 120;
  const dc: DC = {
    ctx,
    m: matieres({}),
    mf: matieres({ far: true }),
    t,
    face,
    blink,
    crest: 0,
    look,
    variante: `${inkScene()}${inkQuality()}|`,
  };

  const dg = drawnGear(equippedGear);
  const gear = dg.gear;
  const helmId = (gear.helm ?? null) as GearId | null;
  const armorId = (gear.armor ?? null) as GearId | null;
  const shieldId = (gear.shield ?? null) as GearId | null;
  const shoulders = (gear.shoulders ?? null) as GearId | null;
  const gloves = (gear.gloves ?? null) as GearId | null;
  const model = modelOf(weaponId);
  const fam = model?.fam;
  const holdsBow = fam === 'bow';
  // même règle qu'au combat : ce que porte la main gauche se voit toujours (en main, dans le dos ou à la ceinture)
  const { place } = offhandPlace(dg.offhand, inkFamily(weaponId), !!model?.twoHand);
  const gantelets = fam === 'fist' ? weaponId : null;
  const offIsBook = !!shieldId && dg.offhand === 'focus' && place === 'main';
  const shieldInHand = !!shieldId && dg.offhand === 'shield' && place === 'main';
  const shieldOnBack = !!shieldId && place === 'dos';
  const offBlade = dg.offhand === 'blade' && place === 'main';
  const bw = buildW(appearance.build);
  const hb = habitDe(armorId);
  const robe = hb?.bas?.forme === 'robe' || hb?.bas?.forme === 'pans';
  const capeEp = hb?.cape ? null : capeEpaule(gear.shoulders);
  const showCape = !!hb?.cape || !!capeEp || appearance.accessory === 'cape';
  const capeRaw = hb?.cape ?? capeEp?.raw ?? look.sec;
  // comme au combat : une armure de métal amène ses jambières
  const wear = hb?.metal ? 'bare' : legWear(appearance.outfitStyle);
  const pantsRaw = rawOf(hexOfRaw(look.prim));
  const sleeve = hb?.manche ?? null;
  const bracer = appearance.outfitStyle !== 'brawler';
  const wraps = appearance.outfitStyle === 'brawler';

  const unit = scale * INK_K;
  const breath = Math.sin(t * 2.3);
  const world = new DOMMatrix().translate(pose.x, groundY - pose.y).scale(pose.scaleX * unit, pose.scaleY * unit);
  const tw = TORSO_W * bw.torso;

  // ombre au sol
  ctx.save();
  ctx.fillStyle = 'rgba(80,45,20,.32)';
  ctx.globalAlpha = Math.max(0.35, 1 - pose.y / 210);
  ctx.beginPath();
  ctx.ellipse(pose.x, groundY + 2, 50 * unit * 1.2 * bw.torso, 10 * unit * 1.2, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // bras. s = -1 : main de l'arme (à gauche de l'écran) ; s = 1 : main gauche du personnage.
  const armIdle = Math.sin(t * 2.4) * 0.025;
  const HOLD: ArmPose = { u: 0.42, f: 1.02, k: 0.8, fist: 0.42 };
  const HANG: ArmPose = { u: 0.22, f: 0.12, k: 1, fist: 0.12 };
  const SHIELD: ArmPose = { u: 0.3, f: 0.5, k: 1, fist: 0.4 };
  const BOOK: ArmPose = { u: 0.34, f: 0.95, k: 0.82, fist: 0.5 };
  const FLEX: ArmPose = { u: 1.55, f: 2.95, k: 1, fist: 2.95 };
  const mix = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({ u: lerp(a.u, b.u, k), f: lerp(a.f, b.f, k), k: lerp(a.k, b.k, k), fist: lerp(a.fist, b.fist, k) });
  const poseArme = mix(model && fam !== 'fist' ? HOLD : HANG, FLEX, flex);
  const poseGauche = shieldInHand ? SHIELD : offIsBook ? BOOK : offBlade || fam === 'twin' ? HOLD : mix(HANG, FLEX, flex);
  const os = (s: -1 | 1, p: ArmPose) => {
    const S = { x: s * 36 * bw.torso, y: -151 - breath * 0.6 };
    const u = p.u + armIdle;
    const f = p.f + armIdle;
    const E = { x: S.x + s * Math.sin(u) * 38, y: S.y + Math.cos(u) * 38 };
    const Wr = { x: E.x + s * Math.sin(f) * 33 * p.k, y: E.y + Math.cos(f) * 33 * p.k };
    return { S, E, Wr, G: { x: Wr.x + s * Math.sin(p.fist) * 10.4, y: Wr.y + Math.cos(p.fist) * 10.4 }, u, f };
  };
  const rad = (d: number) => (d * Math.PI) / 180;
  /** inclinaison de l'arme et de l'arc dans la main */
  const penche = lerp(-17, -8, flex);
  const pencheArc = lerp(-6, -12, flex);

  // cadre de la figure : tout ce qu'elle porte y tient
  const cadreTete = reunir(TETE_F, helmId ? cadreCasque(helmId, 'face') : TETE_F) ?? { x0: -90, y0: -150, x1: 90, y1: 40 };
  const ext = [{ x: -84, y: -236 }, { x: 84, y: 14 }];
  {
    const [A, B] = [os(-1, poseArme), os(1, poseGauche)];
    ext.push(A.E, B.E, A.Wr, B.Wr);
    if (model && weaponId) {
      const e = etendueArme(dc, weaponId);
      if (holdsBow) ext.push(...coins(e, A.G.x, A.G.y, rad(pencheArc), -1.1, 1.1));
      else if (fam === 'fist') ext.push(...coins(e, A.Wr.x, A.Wr.y, poseArme.fist, 1.3 * bw.limb, 1.3), ...coins(e, B.Wr.x, B.Wr.y, -poseGauche.fist, -1.3 * bw.limb, 1.3));
      else ext.push(...coins(e, A.G.x, A.G.y, rad(penche), 1.12));
      if (fam === 'twin') ext.push(...coins(etendueArme(dc, weaponId, true), B.G.x, B.G.y, rad(17), -1, 1));
    }
    if (dg.offhandId && dg.offhand) {
      const e = etendue(`mg|f|${dg.offhandId}`, dc, { x0: -44, y0: -56, x1: 44, y1: 56 }, (d) => dessineMainGauche(d, dg.offhandId!, 'face', dg.offhand!), () => cadreMainGauche(dg.offhandId!, 'face', dg.offhand!));
      if (dg.offhand === 'quiver') ext.push(...coins(e, 33, -161, rad(27), 1.1));
      else if (place === 'dos') ext.push(...coins(e, 47, -150, rad(20), 1.24));
      else if (place === 'main') ext.push(...(offBlade ? coins(e, B.G.x, B.G.y, rad(17), -0.95, 0.95) : coins(e, B.G.x, B.G.y - 5, rad(6), 1.12)));
    }
    ext.push(...coins(cadreTete, 0, -173));
    if (shoulders) {
      const e = etendue(`ep|f|${shoulders}`, dc, { x0: -36, y0: -34, x1: 36, y1: 34 }, (d) => { dessineEpaule(d, shoulders, 'face', false); dessineEpaule(d, shoulders, 'face', true); }, () => cadreEpaule(shoulders, 'face'));
      ext.push(...coins(e, A.S.x, A.S.y, poseArme.u * 0.35, 1.3), ...coins(e, B.S.x, B.S.y, -poseGauche.u * 0.35, -1.3, 1.3));
    }
  }
  const mg = 14;
  const box = {
    x0: pose.x + (Math.min(...ext.map((p) => p.x)) - mg) * unit * pose.scaleX,
    y0: groundY - pose.y + (Math.min(...ext.map((p) => p.y)) - mg) * unit * pose.scaleY,
    x1: pose.x + (Math.max(...ext.map((p) => p.x)) + mg) * unit * pose.scaleX,
    y1: groundY + 24 * unit,
  };
  // même finition qu'au combat : contour épais, ombre propre hachurée, lumière de la scène
  drawFinished(ctx, { unit, groundY, box, cast: Math.max(0.3, 1 - pose.y / 120) }, (layer) => paintFront(layer));

  function paintFront(ctx: CanvasRenderingContext2D) {
  dc.ctx = ctx;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const cam = ctx.getTransform();
  const base = cam.multiply(world);
  const set = (m: DOMMatrix) => ctx.setTransform(m);
  const deg = (r: number) => (r * 180) / Math.PI;
  const torsoM = base.translate(0, -100).scale(tw, 1 + breath * 0.012);
  const pelvisM = base.translate(0, -97).scale(PELVIS_W * bw.torso, 1);
  const headM = base.translate(0, -172 - breath * 0.5).rotate(Math.sin(t * 0.9) * 1.2);
  // le regard glisse par crans : chaque position ne se dessine qu'une fois
  const lookX = Math.round(Math.sin(t * 0.37) * 2) * 0.35;

  // 0. cape, carquois, bouclier dans le dos
  if (showCape) {
    set(torsoM);
    drawCapeFront(dc, capeRaw, pose.capeWave, hb?.capeBord ?? capeEp?.bord);
  }
  if (dg.offhand === 'quiver') {
    set(base.translate(33, -161).rotate(27).scale(1.1, 1.1));
    dessineMainGauche(dc, dg.offhandId!, 'face', 'quiver');
  }
  if (shieldOnBack && shieldId) {
    // dans le dos : il dépasse nettement au-dessus de l'épaule gauche
    set(base.translate(47, -150).rotate(20).scale(1.24, 1.24));
    dessineMainGauche(dc, shieldId, 'face', dg.offhand ?? 'shield');
  }

  // 1. jambes : courtes et écartées, grosses bottes
  set(base);
  bloc(dc, `jambes|f|${look.cle}|${wear}|${hb?.metal ? armorId : ''}`, () => JAMBES_F, (d) => {
    const c = d.ctx;
    const a = 0.15;
    const thighL = 43 * 0.74;
    const shinL = 44 * 0.86;
    for (const s of [-1, 1] as const) {
      const hip = { x: s * 15 * bw.torso, y: -96 };
      const knee = { x: hip.x + s * Math.sin(a) * thighL, y: hip.y + Math.cos(a) * thighL };
      const ankle = { x: knee.x + s * Math.sin(a) * shinL, y: knee.y + Math.cos(a) * shinL };
      const en = (x: number, y: number, rot: number, sx: number, sy: number, peint: () => void) => {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(sx * (s > 0 ? -1 : 1), sy);
        peint();
        c.restore();
      };
      en(hip.x, hip.y, -s * a, LIMB_W * bw.limb, 0.74, () => drawThigh(d, false, wear, pantsRaw));
      en(knee.x, knee.y, -s * a, LIMB_W * bw.limb, 0.86, () => {
        drawShin(d, false, wear, pantsRaw);
        if (hb?.metal) drawGreaveFront(d, hb.metal, hb.metalBord ?? hb.metal);
      });
      en(ankle.x + s * 1.5, -10, 0, 1.08 * bw.limb, 1, () => drawBootFront(d, hb?.metal ?? null));
    }
  });
  // 2. bassin
  set(pelvisM);
  if (!robe) bloc(dc, `bassin|f|${look.cle}|${appearance.outfitStyle}`, () => BASSIN_F, (d) => drawPelvisFront(d, appearance.outfitStyle));
  if (hb?.bas) {
    set(base.translate(0, -98).scale(PELVIS_W * bw.torso * 1.02, 1.02));
    basFace(dc, armorId!);
  }
  // 3. buste
  set(torsoM);
  const carquois = dg.offhand === 'quiver';
  const echarpe = appearance.accessory === 'aura_scarf' ? look.sec : appearance.outfitStyle === 'nomad' && !armorId ? look.prim : null;
  const buste = (d: DC) => {
    const c = d.ctx;
    if (armorId) dosArmure(d, armorId, 'face');
    const skin = d.m(look.skin);
    shp(c, F.neck, skin, { d: 4, extra: (x) => solid(x, F.neckShade, skin.s) });
    if (armorId) drawArmorFront(d, armorId, !!hb?.peau);
    else drawOutfitFront(d, appearance.outfitStyle);
    if (carquois) shp(c, SANGLE_F, d.m(RAW.darkLeather), { d: 2, lw: 1.6, clip: armorId ? CUIRASS : F.torso });
    if (echarpe) {
      shp(c, F.scarf, d.m(echarpe), { d: 3, rim: 1.2, lw: 2 });
      ink(c, F.scarfLines, 1.1, INK_SOFT);
    }
    if (showCape) for (const x of [-20, 20]) shp(c, circ(x, -62, 3.6), d.m(RAW.gold), { d: 1.2, rim: 0.8, lw: 1.4 });
  };
  if (armorId && !armureFigee(armorId, 'face')) buste(dc);
  else bloc(dc, `buste|f|${look.cle}|${appearance.outfitStyle}|${armorId ?? ''}|${carquois}|${echarpe === look.sec}|${showCape}`, () => reunir(BUSTE_F, armorId ? cadreArmure(armorId, 'face') : BUSTE_F) ?? { x0: -100, y0: -140, x1: 100, y1: 70 }, buste);
  if (gear.amulet) {
    set(torsoM);
    dessineAmulette(dc, gear.amulet, 'face', tw);
  }
  // 4. ceinture, trophée
  if (hb?.ceinture) {
    set(base.translate(0, -101).scale(1.28 * bw.torso, 1.08));
    ceintureArmure(dc, armorId!, 'face');
  } else {
    set(pelvisM);
    drawBeltFront(dc, robe ? 'nomad' : appearance.outfitStyle, Math.sin(t * 2.1) * 0.03);
  }
  if (dg.offhand === 'trophy') {
    set(base.translate(-24, -100).rotate(Math.sin(t * 2.1) * 2).scale(1.1, 1.1));
    dessineMainGauche(dc, dg.offhandId!, 'face', 'trophy');
  }
  if (place === 'ceinture') {
    if (dg.offhand === 'blade') {
      set(base.translate(30 * bw.torso, -98).rotate(158).scale(0.8, 0.8));
      dessineMainGauche(dc, dg.offhandId!, 'face', 'blade');
    } else if (shieldId) {
      set(base.translate(27 * bw.torso, -84).rotate(9).scale(0.72, 0.72));
      dessineMainGauche(dc, shieldId, 'face', dg.offhand ?? 'shield');
    }
  }
  // 5. tête
  set(headM);
  const fige = !helmId || casqueFige(helmId, 'face');
  bloc(dc, `tete|f|${look.cle}|${appearance.hairStyle}|${appearance.beardStyle}|${appearance.warPaint}|${appearance.accessory}|${helmId}|${face}|${blink}|${lookX}`, () => cadreTete, (d) => drawHeadFront(d, appearance, helmId, lookX, fige));
  if (helmId && !fige) drawHelmFrontOn(dc, helmId, lookX);

  // 6. bras
  const arm = (s: -1 | 1, p: ArmPose) => {
    const mir = s > 0 ? -1 : 1;
    const { S, E, Wr, G, u, f } = os(s, p);
    set(base.translate(S.x, S.y).rotate(deg(-s * u)).scale(LIMB_W * bw.limb * mir, 1));
    bloc(dc, `bras|f|${look.cle}|${sleeve ? armorId : ''}`, () => BRAS_F, (d) => drawUpperArm(d, false, sleeve?.raw ?? null));
    if (hb?.haut) {
      set(base.translate(S.x, S.y).rotate(deg(-s * u)).scale(1.02 * bw.limb * mir, 1));
      mancheHaute(dc, armorId!, false);
    }
    set(base.translate(E.x, E.y).rotate(deg(-s * f)).scale(LIMB_W * bw.limb * mir, p.k));
    bloc(dc, `avant|f|${look.cle}|${sleeve ? armorId : ''}|${bracer && !gloves}`, () => BRAS_F, (d) => drawForearm(d, false, sleeve, bracer && !gloves));
    if (gloves) manchetteGant(dc, gloves, 'face', s > 0);
    const pauld = shoulders ?? (appearance.accessory === 'pauldron' && s < 0 ? ('epaulieres_legion' as GearId) : null);
    if (pauld) {
      set(base.translate(S.x, S.y).rotate(deg(-s * u * 0.35)).scale(1.3 * mir, 1.3));
      dessineEpaule(dc, pauld, 'face', s > 0);
    }
    const fistM = base.translate(Wr.x, Wr.y).rotate(deg(-s * p.fist)).scale(1.3 * mir * bw.limb, 1.3);
    return { fistM, G };
  };
  const hand = (m: DOMMatrix, gauche: boolean) => {
    set(m);
    if (gantelets) drawFistWeapon(dc, gantelets, false);
    else {
      const main = (d: DC) => {
        drawFist(d, false, wraps);
        if (gloves) mainGant(d, gloves, 'face', gauche);
      };
      if (gloves && !mainFigee(gloves, 'face', gauche)) main(dc);
      else bloc(dc, `poing|f|${look.cle}|${wraps}|${gloves ?? ''}|${gauche}`, () => reunir(POING_F, gloves ? cadreMain(gloves, 'face', gauche) : POING_F) ?? { x0: -40, y0: -40, x1: 40, y1: 50 }, main);
    }
  };
  // bras de l'arme
  const W = arm(-1, poseArme);
  if (model && fam !== 'fist') {
    if (holdsBow) {
      set(base.translate(W.G.x, W.G.y).rotate(pencheArc).scale(-1.1, 1.1));
      drawBow(dc, weaponId!, null);
    } else {
      set(base.translate(W.G.x, W.G.y).rotate(penche).scale(1.12, 1.12));
      model.draw(dc, weaponUpgradeTier);
      weaponSparkle(dc, weaponId, weaponUpgradeTier);
    }
  }
  hand(W.fistM, false);
  // main gauche : bouclier, grimoire, dague, seconde lame
  const O = arm(1, poseGauche);
  if (fam === 'twin' && model) {
    set(base.translate(O.G.x, O.G.y).rotate(17).scale(-1, 1));
    if (model.drawOff) model.drawOff(dc, weaponUpgradeTier);
    else model.draw(dc, weaponUpgradeTier);
  } else if (offBlade) {
    set(base.translate(O.G.x, O.G.y).rotate(17).scale(-0.95, 0.95));
    dessineMainGauche(dc, dg.offhandId!, 'face', 'blade');
  }
  hand(O.fistM, true);
  if (shieldInHand && shieldId) {
    set(base.translate(O.G.x - 2, O.G.y - 6).rotate(4).scale(1.12, 1.12));
    dessineMainGauche(dc, shieldId, 'face', 'shield');
  } else if (offIsBook && shieldId) {
    set(base.translate(O.G.x + 2, O.G.y - 4).rotate(8).scale(1.1, 1.1));
    dessineMainGauche(dc, shieldId, 'face', 'focus');
  }
  ctx.restore();
  }
}
