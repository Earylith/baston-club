// Vue de face du combattant, pour les menus (Cellule, Atelier, Boutique). Le combat reste de profil.
// Même encre, mêmes matières et mêmes pièces que le profil ; seules les formes du corps et de la tête changent.
import type { BruteAppearance, EquippedGear, GearId, WeaponId } from '../types';
import { B, buildW, drawFist, drawForearm, drawShin, drawThigh, drawUpperArm, hexOfRaw, legWear } from './body';
import { circ, ell, ink, INK, INK_SOFT, MatRaw, P, shp, solid, TAU } from './core';
import type { DC } from './dc';
import { INK_K, lookOf } from './fighter';
import {
  armorExtras,
  armorFor,
  drawAmulet,
  drawGloveCuff,
  drawGloveHand,
  drawnGear,
  drawPauldron,
  drawQuiver,
  drawShield,
  drawTrophy,
  gearAccent,
  gearMat,
  isGemKey,
  shieldFam,
} from './gear';
import { HELMS, helmFor, helmRemap } from './head';
import { grade, RAW, rawOf, rawShade } from './palette';
import type { FighterPose } from './pose';
import type { Face } from './rig';
import { drawBow, drawTitanGauntlet, MODELS, modelKey, modelOf, weaponAccent, weaponSparkle } from './weapons';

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
const M = (dc: DC, k: keyof typeof RAW) => dc.m(dc.remap?.[k] ?? RAW[k]);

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
  skirt: P('M-26 -4 L26 -4 C31 12 34 30 36 48 C14 52 -14 52 -36 48 C-34 30 -31 12 -26 -4 Z'),
  skirtLines: P('M-14 6 C-16 20 -18 34 -20 48 M0 6 L0 50 M14 6 C16 20 18 34 20 48'),
  skirtHem: P('M-35 42 C-12 46 12 46 35 42 L36 48 C14 52 -14 52 -36 48 Z'),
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
};
const TABS_F = [-18, -9, 9, 18];

/* ================= Armures vues de face ================= */
const AF = {
  cuirass: P('M-25 6 C-26 -10 -30 -26 -32 -40 C-33 -53 -28 -62 -18 -65 L-8 -67.5 C-4 -61 4 -61 8 -67.5 L18 -65 C28 -62 33 -53 32 -40 C30 -26 26 -10 25 6 Z'),
  muscles: P('M-22 -46 C-15 -40 -6 -40 -1 -45 M1 -45 C6 -40 15 -40 22 -46 M0 -42 L0 -10 M-10 -32 C-7 -30 -3 -30 -1 -32 M1 -32 C3 -30 7 -30 10 -32 M-10 -21 C-7 -19 -3 -19 -1 -21 M1 -21 C3 -19 7 -19 10 -21'),
  neckTrim: P('M-8 -67.5 C-4 -61 4 -61 8 -67.5 L10.5 -63 C4 -55 -4 -55 -10.5 -63 Z'),
  waistTrim: P('M-25.5 6 L25.5 6 L25.8 0 L-25.8 0 Z'),
  segLines: P('M-31 -46 C-10 -42 10 -42 31 -46 M-30 -36 C-10 -32 10 -32 30 -36 M-28.5 -26 C-10 -22 10 -22 28.5 -26 M-27 -16 C-10 -12 10 -12 27 -16 M-26 -6 C-10 -2 10 -2 26 -6'),
  segTop: P('M-27 -62 C-14 -57 14 -57 27 -62 L30 -50 C14 -46 -14 -46 -30 -50 Z'),
  stitch: P('M-26 -8 C-10 -5 10 -5 26 -8 M-28 -50 C-20 -46 -12 -46 -6 -52 M6 -52 C12 -46 20 -46 28 -50'),
  laces: P('M0 -62 L0 -30 M-4 -58 L4 -54 M4 -58 L-4 -54 M-4 -50 L4 -46 M4 -50 L-4 -46 M-4 -42 L4 -38 M4 -42 L-4 -38'),
  harness: P('M-25 -61 L-16 -66 L23 -4 L14 2 Z M25 -61 L16 -66 L-23 -4 L-14 2 Z'),
  ring: circ(0, -34, 6),
  ringIn: circ(0, -34, 3),
  fur: P('M-28 -60 C-22 -73 22 -73 28 -60 C24 -55 20 -59 15 -55 C11 -60 6 -55 0 -58 C-6 -55 -11 -60 -15 -55 C-20 -59 -24 -55 -28 -60 Z'),
  robeCollar: P('M-10 -67.5 L0 -46 L10 -67.5 L15 -65.5 L0 -37 L-15 -65.5 Z'),
  robeOpen: P('M0 -42 L0 6'),
  sunDisc: circ(0, -36, 8),
  sunRays: P('M0 -48 L0 -45 M0 -27 L0 -24 M-12 -36 L-9 -36 M9 -36 L12 -36 M-8.5 -44.5 L-6.4 -42.4 M6.4 -29.6 L8.5 -27.5 M8.5 -44.5 L6.4 -42.4 M-6.4 -29.6 L-8.5 -27.5'),
  wings: sym('M-3 -38 C-10 -46 -20 -48 -26 -44 C-20 -42 -16 -40 -14 -36 C-18 -36 -22 -34 -24 -31 C-16 -32 -9 -33 -3 -32 Z'),
  gem: P('M0 -46 L7 -37 L0 -28 L-7 -37 Z'),
  ridges: P('M-22 -50 L0 -40 L22 -50 M-20 -36 L0 -26 L20 -36 M-18 -22 L0 -12 L18 -22'),
  flames: P('M-18 6 C-20 -4 -14 -10 -14 -18 C-10 -12 -8 -8 -8 -2 C-6 -10 -2 -14 0 -22 C2 -14 6 -10 8 -2 C8 -8 10 -12 14 -18 C14 -10 20 -4 18 6 Z'),
  scales: (() => {
    const p = new Path2D();
    for (let y = -52; y <= -8; y += 9) {
      const off = ((y + 52) / 9) % 2 ? 5 : 0;
      for (let x = -24 + off; x <= 24; x += 10) {
        p.moveTo(x - 4.8, y);
        p.quadraticCurveTo(x, y + 6.5, x + 4.8, y);
      }
    }
    return p;
  })(),
  runes: P('M-5 -54 L5 -48 L-5 -42 M0 -54 L0 -36 M-16 -36 L-10 -28 L-16 -20 M16 -36 L10 -28 L16 -20 M-4 -20 L0 -12 L4 -20'),
  lamellarCords: P('M-18 -47 L-18 -41 M-6 -45 L-6 -39 M6 -45 L6 -39 M18 -47 L18 -41 M-16 -37 L-16 -31 M-6 -35 L-6 -29 M6 -35 L6 -29 M16 -37 L16 -31 M-15 -27 L-15 -21 M-5 -25 L-5 -19 M5 -25 L5 -19 M15 -27 L15 -21'),
  cosmosArc: P('M-13 -36 C-8 -48 8 -48 13 -36 C8 -24 -8 -24 -13 -36 Z M0 -50 L0 -22 M-14 -36 L14 -36'),
  chainLinks: P('M-22 -58 L20 -6 M22 -58 L-20 -6 M-16 -52 L-10 -48 M-4 -38 L2 -34 M8 -24 L14 -20 M16 -52 L10 -48 M4 -38 L-2 -34 M-8 -24 L-14 -20'),
  wolfStrap: P('M-22 -61 L-12 -65 L22 -5 L14 2 Z'),
  wolfBuckle: P('M-5 -39 L5 -39 L5 -29 L-5 -29 Z'),
};
const MAIL_F = (() => {
  const p = new Path2D();
  for (let y = -64; y <= 6; y += 5) {
    const off = ((y + 64) / 5) % 2 ? 3 : 0;
    for (let x = -36 + off; x <= 36; x += 6) {
      p.moveTo(x - 3, y);
      p.quadraticCurveTo(x, y + 3.6, x + 3, y);
    }
  }
  return p;
})();
const STUDS_F = [
  [-18, -50], [18, -50], [-22, -36], [22, -36], [-20, -22], [20, -22], [-16, -9], [16, -9], [-8, -44], [8, -44], [-9, -28], [9, -28], [0, -16],
].map(([x, y]) => circ(x, y, 2));
const STARS_F = [[-14, -46, 2.4], [12, -50, 2], [-6, -28, 2.2], [18, -30, 1.8], [-18, -16, 2], [8, -12, 2.2]].map(([x, y, r]) => circ(x, y, r));

function drawArmorFront(dc: DC, id: GearId) {
  const def = armorFor(id);
  if (!def) return;
  const ctx = dc.ctx;
  const body = dc.m(gearMat(def.mat));
  const trim = dc.m(gearMat(def.trim));
  switch (def.fam) {
    case 'plate':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 2.2, lw: 2.4 });
      ink(ctx, AF.muscles, 1.3, INK_SOFT);
      shp(ctx, AF.neckTrim, trim, { d: 1.2, rim: 0.8, lw: 1.6, clip: AF.cuirass });
      shp(ctx, AF.waistTrim, trim, { d: 1, lw: 1.6, clip: AF.cuirass });
      break;
    case 'segment':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 2, lw: 2.4 });
      ink(ctx, AF.segLines, 1.6);
      shp(ctx, AF.segTop, body, { d: 2, rim: 1.2, lw: 1.8 });
      for (const x of [-12, 12]) shp(ctx, circ(x, -54, 1.9), trim, { d: 0, rim: 0.6, lw: 1 });
      break;
    case 'mail':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 2, lw: 2.4 });
      ctx.save();
      ctx.clip(AF.cuirass);
      ink(ctx, MAIL_F, 1, 'rgba(42,24,16,.45)');
      ctx.restore();
      shp(ctx, AF.waistTrim, trim, { d: 1, lw: 1.6, clip: AF.cuirass });
      break;
    case 'studded':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 1.8, lw: 2.4 });
      ink(ctx, AF.stitch, 1.1, INK_SOFT);
      for (const s of STUDS_F) shp(ctx, s, trim, { d: 0, rim: 0.7, lw: 1, wo: 0 });
      shp(ctx, AF.waistTrim, dc.m(RAW.darkLeather), { d: 1, lw: 1.6, clip: AF.cuirass });
      break;
    case 'leather':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 1.6, lw: 2.4 });
      ink(ctx, AF.stitch, 1.1, INK_SOFT);
      ink(ctx, AF.laces, 1.4, def.trim === 'silver' ? dc.m(RAW.silver).b : 'rgba(42,24,16,.85)');
      if (def.detail === 'fur') shp(ctx, AF.fur, dc.m(RAW.fur), { d: 3, rim: 1.2, lw: 2 });
      break;
    case 'harness':
      shp(ctx, AF.cuirass, dc.m(dc.look.skin), { d: 7, rim: 1.8, lw: 2.4 });
      ink(ctx, F.chest, 1.3, INK_SOFT);
      shp(ctx, AF.harness, body, { d: 2.5, lw: 1.8, clip: AF.cuirass });
      shp(ctx, AF.ring, dc.m(RAW.iron), { d: 1.2, rim: 0.8, lw: 1.4 });
      solid(ctx, AF.ringIn, body.s);
      shp(ctx, AF.fur, dc.m(RAW.furDark), { d: 3, rim: 1.2, lw: 2.2 });
      break;
    case 'robe':
    case 'coat':
      shp(ctx, AF.cuirass, body, { d: 7, rim: 1.8, lw: 2.4 });
      shp(ctx, AF.robeCollar, trim, { d: 1.2, rim: 0.8, lw: 1.6, clip: AF.cuirass });
      if (def.fam === 'coat') ink(ctx, AF.robeOpen, 1.4);
      break;
  }
  switch (def.detail) {
    case 'sun':
      shp(ctx, AF.sunDisc, dc.m(RAW.gold), { d: 1.6, rim: 1, lw: 1.8 });
      ink(ctx, AF.sunRays, 1.8, dc.m(RAW.gold).s);
      break;
    case 'wings':
      shp(ctx, AF.wings, dc.m(RAW.white), { d: 1.4, rim: 0.8, lw: 1.4 });
      break;
    case 'gem':
      shp(ctx, AF.gem, isGemKey(def.trim) ? trim : dc.m(RAW.gemR), { d: 1.4, rim: 1, lw: 1.6 });
      break;
    case 'laurel':
      for (let i = 0; i < 4; i++) {
        for (const sgn of [-1, 1]) {
          ctx.save();
          ctx.translate(sgn * (7 + i * 4.4), -60 + i * 1.2);
          ctx.rotate(sgn * (0.5 + i * 0.25));
          shp(ctx, P('M0 0 C-2 -2 -6 -2 -8 0 C-6 2 -2 2 0 0 Z'), dc.m(RAW.gold), { d: 0.8, lw: 0.9, wo: 0 });
          ctx.restore();
        }
      }
      break;
    case 'ridges':
      ink(ctx, AF.ridges, 1.6, trim.b);
      break;
    case 'stars':
      for (const s of STARS_F) shp(ctx, s, dc.m(RAW.gemY), { d: 0, lw: 1, wo: 0 });
      break;
    case 'flames':
      shp(ctx, AF.flames, dc.m(gearMat(def.trim)), { d: 1.4, lw: 1.4, clip: AF.cuirass });
      break;
    case 'scales':
      ctx.save();
      ctx.clip(AF.cuirass);
      ink(ctx, AF.scales, 1.4, trim.b);
      ctx.restore();
      shp(ctx, AF.gem, trim, { d: 1.4, rim: 1, lw: 1.6 });
      break;
    case 'runes':
      ink(ctx, AF.runes, 2.0, trim.l);
      ink(ctx, AF.runes, 1.0, '#FFFFFF');
      break;
    case 'wolfPelt':
      shp(ctx, AF.wolfStrap, dc.m(RAW.darkLeather), { d: 2, lw: 1.6, clip: AF.cuirass });
      shp(ctx, AF.wolfBuckle, trim, { d: 1, rim: 0.8, lw: 1.4 });
      shp(ctx, AF.fur, def.trim === 'furWhite' || def.trim === 'fur' ? trim : dc.m(RAW.furWhite), { d: 3, rim: 1.4, lw: 2.2 });
      break;
    case 'lamellar':
      ink(ctx, AF.lamellarCords, 2.0, trim.b);
      shp(ctx, AF.gem, trim, { d: 1.2, rim: 0.8, lw: 1.5 });
      break;
    case 'cosmos':
      ink(ctx, AF.cosmosArc, 1.6, trim.l);
      for (const s of STARS_F) shp(ctx, s, trim, { d: 0, lw: 1, wo: 0 });
      break;
    case 'chains':
      ink(ctx, AF.chainLinks, 3.2, '#2A1810');
      ink(ctx, AF.chainLinks, 1.7, trim.b);
      shp(ctx, AF.gem, trim, { d: 1.4, rim: 1, lw: 1.6 });
      break;
  }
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

function drawPelvisFront(dc: DC, style: BruteAppearance['outfitStyle'], skirt: MatRaw | null, skirtTrim: MatRaw | null) {
  const ctx = dc.ctx;
  const prim = dc.m(dc.look.prim);
  if (skirt) {
    shp(ctx, F.skirt, dc.m(skirt), { d: 6, rim: 1.4 });
    ink(ctx, F.skirtLines, 1.2, INK_SOFT);
    if (skirtTrim) shp(ctx, F.skirtHem, dc.m(skirtTrim), { d: 1, lw: 1.6, clip: F.skirt });
    return;
  }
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

function drawBootFront(dc: DC) {
  const ctx = dc.ctx;
  const c = dc.m(RAW.boot);
  shp(ctx, F.boot, c, { d: 3.5, rim: 1.2 });
  shp(ctx, F.sole, { b: c.s, s: c.s, l: c.s }, { d: 0, lw: 1.8 });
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

/* ---------- casques vus de face ---------- */
const HF2 = {
  dome: P('M-38.6 -34 C-40.6 -64 -27 -92 0 -93 C27 -92 40.6 -64 38.6 -34 L37.6 -7 C34.6 -4 30.6 -3 27.6 -5 L27 -32 C25.6 -41 14 -46.4 0 -46.4 C-14 -46.4 -25.6 -41 -27 -32 L-27.6 -5 C-30.6 -3 -34.6 -4 -37.6 -7 Z'),
  domeRim: P('M-40.2 -51 C-22 -57 22 -57 40.2 -51 L40.2 -44 C22 -50 -22 -50 -40.2 -44 Z'),
  domeRidge: P('M-3 -91.6 L3 -91.6 L3 -54 L-3 -54 Z'),
  cap: P('M-38 -45 C-40 -69 -26.6 -91 0 -92 C26.6 -91 40 -69 38 -45 C20 -51 -20 -51 -38 -45 Z'),
  crest: P('M-5.4 -91 C-7.4 -105 -5.4 -117 0 -124 C5.4 -117 7.4 -105 5.4 -91 Z'),
  crestLines: P('M0 -120 L0 -93 M-2.6 -114 L-3 -95 M2.6 -114 L3 -95'),
  crestWide: P('M-37 -83 C-35 -105 -18.6 -115 0 -116 C18.6 -115 35 -105 37 -83 C24.6 -91 -24.6 -91 -37 -83 Z'),
  crestWideLines: P('M-29 -91 C-27 -101 -20.6 -107 -12.6 -111 M0 -113 L0 -93 M29 -91 C27 -101 20.6 -107 12.6 -111'),
  corinthHoles: P('M-25 -35.4 C-17 -39.6 -7.6 -38.6 -4.4 -35.4 L-4.8 -22.4 C-9.4 -19.4 -17.6 -19.4 -24 -22.4 Z M25 -35.4 C17 -39.6 7.6 -38.6 4.4 -35.4 L4.8 -22.4 C9.4 -19.4 17.6 -19.4 24 -22.4 Z M-6.6 -14 C-3.6 -16 3.6 -16 6.6 -14 L7.6 8.6 L-7.6 8.6 Z'),
  corinthBrow: P('M-27.6 -41 C-15.6 -45 -4.4 -43 0 -39 C4.4 -43 15.6 -45 27.6 -41 L26.6 -36 C15.6 -40 5 -38 0 -35 C-5 -38 -15.6 -40 -26.6 -36 Z'),
  ridgeNarrow: P('M-4.2 -93 C-6.2 -103 -4.2 -110 0 -114 C4.2 -110 6.2 -103 4.2 -93 Z'),
  dragonHorns: sym('M-31.6 -62 C-41.6 -68 -49.6 -82 -47.6 -100 C-41.6 -88 -35.6 -80 -25.6 -74 Z'),
  hood: P('M-43 -10 C-47 -48 -38 -95 0 -99 C38 -95 47 -48 43 -10 C42 4 35 12 27 14 L28 -24 C27 -43 15.6 -53.4 0 -53.4 C-15.6 -53.4 -27 -43 -28 -24 L-27 14 C-35 12 -42 4 -43 -10 Z'),
  hoodIn: P('M-28 -24 C-27 -43 -15.6 -53.4 0 -53.4 C15.6 -53.4 27 -43 28 -24 L25.4 -22 C24.4 -38.6 14.6 -49 0 -49 C-14.6 -49 -24.4 -38.6 -25.4 -22 Z'),
  hoodTip: P('M-6.2 -96 C-2 -105 3 -111.6 9.4 -114.6 C9.4 -106.6 7.4 -100 6.2 -96 Z'),
  lowMask: P('M-33.6 -21 C-25 -25.4 -8.6 -24.4 0 -22 C8.6 -24.4 25 -25.4 33.6 -21 C33.6 -5 23 6.6 0 9.6 C-23 6.6 -33.6 -5 -33.6 -21 Z'),
  lowMaskLines: P('M-19.6 -11 C-11 -7 11 -7 19.6 -11 M-13 -2 C-6.6 1 6.6 1 13 -2'),
  maskStrap: P('M-37 -26 C-36 -24 -34.6 -22.4 -33.6 -21 M37 -26 C36 -24 34.6 -22.4 33.6 -21'),
  boneMask: (() => {
    const p = P('M-29.6 -50 C-15 -55.4 15 -55.4 29.6 -50 C31.6 -32 27.6 -8 15.6 4.6 C8.4 9.6 -8.4 9.6 -15.6 4.6 C-27.6 -8 -31.6 -32 -29.6 -50 Z');
    p.addPath(P('M-22.4 -35.4 C-18 -39.6 -8.4 -39.6 -5.2 -34.4 C-7.4 -27 -17 -25 -22.4 -29 Z M22.4 -35.4 C18 -39.6 8.4 -39.6 5.2 -34.4 C7.4 -27 17 -25 22.4 -29 Z M-2 -19 L0 -15 L2 -19 Z'));
    return p;
  })(),
  boneHoles: P('M-22.4 -35.4 C-18 -39.6 -8.4 -39.6 -5.2 -34.4 C-7.4 -27 -17 -25 -22.4 -29 Z M22.4 -35.4 C18 -39.6 8.4 -39.6 5.2 -34.4 C7.4 -27 17 -25 22.4 -29 Z'),
  boneTeeth: P('M-8.4 -4 L-8.4 1 M-4.2 -3 L-4.2 2.6 M0 -3 L0 3 M4.2 -3 L4.2 2.6 M8.4 -4 L8.4 1'),
  horn: sym('M-32.6 -58 C-43.6 -58 -54 -68 -57 -89 C-48 -79 -40 -75 -31.6 -73 Z'),
  hornLines: sym('M-39.6 -63 L-37.6 -69 M-46.6 -70 L-43.6 -75 M-52 -78 L-49 -82'),
  fur: P('M-40 -49 C-22 -56 22 -56 40 -49 L40 -40.6 C34 -43.6 30 -39.6 24 -43.6 C18 -39.6 12 -43.6 5.4 -41.6 C-1 -43.6 -7.4 -39.6 -13.6 -43.6 C-19.6 -39.6 -26 -43.6 -32 -39.6 L-40 -40.6 Z'),
  featherW: P('M29 -58 C37 -72 43 -86 41 -101 C35 -91 31 -79 25.6 -62 Z'),
  featherRib: P('M28 -62 C34 -76 38 -88 40 -98'),
  circlet: P('M-36.4 -52 C-20 -57.4 20 -57.4 36.4 -52 L36.4 -45.4 C20 -50.8 -20 -50.8 -36.4 -45.4 Z'),
  crystal: P('M0 -73 L5.6 -61 L0 -51.6 L-5.6 -61 Z'),
  crystalS: sym('M-14.6 -64.6 L-11.2 -57.2 L-14.6 -51.2 L-18 -57.2 Z'),
  star: P('M0 -84 L2.6 -77 L10 -76.6 L4.2 -72 L6.2 -65 L0 -69 L-6.2 -65 L-4.2 -72 L-10 -76.6 L-2.6 -77 Z'),
  ironCrown: P('M-36.4 -48 L-36.4 -60 L-28 -55 L-21.6 -68.4 L-13.6 -56.4 L0 -72.6 L13.6 -56.4 L21.6 -68.4 L28 -55 L36.4 -60 L36.4 -48 C20.6 -53.4 -20.6 -53.4 -36.4 -48 Z'),
  titanWings: sym('M-34 -53 C-44 -58 -50 -68 -52 -80 C-46 -72 -40 -68 -34 -64 C-40 -69 -44 -75 -46 -83 C-38 -75 -32 -67 -29 -56 Z'),
  medal: circ(0, -51.4, 5.4),
  medalGem: circ(0, -51.4, 2.6),
  cheek: sym('M-38.2 -34 L-27.2 -34 L-27.6 -5 C-30.8 -2.6 -34.6 -2.6 -37.6 -5 Z'),
  // 6 nouveaux casques vus de face (correspondance 100 % avec head.ts)
  knightHelm: P('M-38 -10 L-40 -54 C-40 -78 -24 -94 0 -95 C24 -94 40 -78 40 -54 L38 -10 C22 4 -22 4 -38 -10 Z'),
  knightSlit: P('M-28 -36 L28 -36 L28 -28 L-28 -28 Z'),
  knightCross: P('M-3.5 -56 L3.5 -56 L3.5 -4 L-3.5 -4 Z M-26 -35 L26 -35 L26 -29 L-26 -29 Z'),
  knightBreaths: sym('M-22 -18 L-10 -18 M-20 -11 L-10 -11'),
  wolfHood: P('M-43 -12 C-47 -48 -38 -92 0 -96 C38 -92 47 -48 43 -12 C40 4 33 10 26 12 L27 -24 C25 -42 15 -50 0 -52 C-15 -50 -25 -42 -27 -24 L-26 12 C-33 10 -40 4 -43 -12 Z'),
  wolfEars: sym('M-30 -82 L-38 -114 L-12 -90 Z'),
  wolfFangs: sym('M-16 -52 L-12 -40 L-7 -51 Z M-25 -48 L-22 -38 L-17 -48 Z'),
  wolfSnout: P('M-12 -64 C-6 -72 6 -72 12 -64 C8 -56 -8 -56 -12 -64 Z'),
  oniMask: (() => {
    const p = P('M-33 -52 C-16 -59 16 -59 33 -52 C37 -32 34 -8 22 4 C10 11 -10 11 -22 4 C-34 -8 -37 -32 -33 -52 Z');
    p.addPath(P('M-24 -35 C-18 -40 -8 -40 -5 -33 C-8 -26 -18 -25 -24 -29 Z M24 -35 C18 -40 8 -40 5 -33 C8 -26 18 -25 24 -29 Z'));
    return p;
  })(),
  oniHoles: P('M-24 -35 C-18 -40 -8 -40 -5 -33 C-8 -26 -18 -25 -24 -29 Z M24 -35 C18 -40 8 -40 5 -33 C8 -26 18 -25 24 -29 Z'),
  oniHorns: sym('M-22 -56 C-34 -74 -34 -98 -22 -114 C-18 -96 -14 -82 -8 -66 Z'),
  oniTusks: sym('M-15 -4 L-11 -17 L-6 -3 Z'),
  oniLines: P('M-10 -20 C-4 -17 4 -17 10 -20 M-6 -46 L0 -41 L6 -46'),
  wizBrim: P('M-58 -48 C-28 -58 28 -58 58 -48 C34 -39 -34 -39 -58 -48 Z'),
  wizCone: P('M-36 -50 L-8 -118 L18 -124 L6 -100 L36 -50 Z'),
  wizBand: P('M-35 -53 C-14 -59 14 -59 35 -53 L33 -46 C12 -51 -12 -51 -33 -46 Z'),
  wizBuckle: P('M-6 -55 L6 -55 L6 -45 L-6 -45 Z'),
  sunCrown: P('M-37 -48 C-16 -55 16 -55 37 -48 L36 -41 C16 -48 -16 -48 -36 -41 Z M-34 -49 L-44 -74 L-24 -52 Z M-22 -52 L-26 -86 L-10 -54 Z M-7 -54 L0 -96 L7 -54 Z M10 -54 L26 -86 L22 -52 Z M24 -52 L44 -74 L34 -49 Z'),
  valkWings: sym('M-35 -58 C-52 -72 -62 -92 -62 -114 C-48 -100 -38 -90 -28 -86 C-38 -94 -44 -104 -44 -116 C-32 -98 -20 -86 -10 -78 L-24 -56 Z'),
};
const LEAF = P('M0 0 C-2.4 -2.6 -7.2 -2.6 -9.6 0 C-7.2 2.6 -2.4 2.6 0 0 Z');
const WREATH = Array.from({ length: 8 }, (_, i) => ({ x: 6 + i * 4.3, y: -50.6 - Math.sin((i / 7) * 1.7) * 7 + i * 0.9, a: -0.35 - i * 0.16 }));

type HelmFam =
  | 'dome' | 'storm' | 'pisteur' | 'spartan' | 'obsidian' | 'dragon' | 'spectre' | 'horns'
  | 'hoodGreen' | 'hoodShadow' | 'hoodEclipse' | 'arcanes' | 'archimage' | 'ironCrown' | 'titan' | 'mask' | 'warlord' | 'olympe'
  | 'knight' | 'wolf' | 'oni' | 'wizard' | 'sunCrown' | 'valkyrie';
export const FRONT_HELM_FAM: Record<string, HelmFam> = {
  heaume_gladiateur: 'dome',
  heaume_tempete: 'storm',
  casque_pisteur: 'pisteur',
  casque_spartiate: 'spartan',
  heaume_obsidienne: 'obsidian',
  masque_dragon: 'dragon',
  masque_spectre: 'spectre',
  casque_cornes: 'horns',
  capuche_sylvestre: 'hoodGreen',
  capuche_ombre: 'hoodShadow',
  capuche_eclipse: 'hoodEclipse',
  couronne_arcanes: 'arcanes',
  couronne_archimage: 'archimage',
  couronne_fer: 'ironCrown',
  diademe_titan: 'titan',
  masque_assassin: 'mask',
  heaume_warlord: 'warlord',
  couronne_olympe: 'olympe',
  heaume_chevalier: 'knight',
  casque_loup: 'wolf',
  masque_oni: 'oni',
  chapeau_mage: 'wizard',
  couronne_solaire: 'sunCrown',
  casque_valkyrie: 'valkyrie',
};
function helmFamOf(id: GearId | null | undefined): HelmFam | null {
  if (!id) return null;
  const H = helmFor(id);
  if (!H) return null;
  const key = Object.keys(HELMS).find((k) => HELMS[k] === H);
  return key ? FRONT_HELM_FAM[key] ?? 'dome' : 'dome';
}
/** Ce que le casque laisse voir : cheveux, oreilles. */
function helmShows(f: HelmFam | null): { hair: 'full' | 'fringe' | 'none'; ears: boolean } {
  if (!f) return { hair: 'full', ears: true };
  switch (f) {
    case 'arcanes':
    case 'archimage':
    case 'ironCrown':
    case 'titan':
    case 'olympe':
    case 'sunCrown':
    case 'mask':
      return { hair: 'full', ears: true };
    case 'hoodGreen':
    case 'hoodShadow':
    case 'hoodEclipse':
      return { hair: 'fringe', ears: false };
    case 'pisteur':
    case 'horns':
    case 'wizard':
      return { hair: 'none', ears: true };
    default:
      return { hair: 'none', ears: false };
  }
}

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
function drawPaintFront(dc: DC, a: BruteAppearance, helm: HelmFam | null) {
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
  if (a.accessory === 'eyepatch' && helmShows(helm).hair !== 'none') {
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
function visorGlow(dc: DC, holes: Path2D, col: string | null) {
  const ctx = dc.ctx;
  solid(ctx, holes, '#2A1810');
  if (!col) return;
  ctx.fillStyle = col;
  for (const x of [-13.6, 13.6]) {
    ctx.beginPath();
    ctx.ellipse(x, -29, 3.6, 2.5, 0, 0, TAU);
    ctx.fill();
  }
}
function drawHelmFront(dc: DC, f: HelmFam, back: boolean) {
  const ctx = dc.ctx;
  const sway = Math.sin(dc.t * 2.2) * 0.04;
  const plume = (p: Path2D, lines: Path2D, k: keyof typeof RAW) => {
    ctx.save();
    ctx.translate(0, -91);
    ctx.rotate(sway);
    ctx.translate(0, 91);
    shp(ctx, p, M(dc, k), { d: 4, rim: 1.6, lw: 2.2 });
    ink(ctx, lines, 1.2);
    ctx.restore();
  };
  const hoodBack = (cloth: keyof typeof RAW) => shp(ctx, P('M-43 -10 C-47 -48 -38 -95 0 -99 C38 -95 47 -48 43 -10 L38 16 L-38 16 Z'), M(dc, cloth), { d: 2, lw: 2.2 });
  if (back) {
    if (f === 'hoodGreen') hoodBack('hoodIn');
    if (f === 'hoodShadow' || f === 'hoodEclipse' || f === 'spectre') hoodBack('shadowCloth');
    if (f === 'wolf') hoodBack('furDark');
    return;
  }
  switch (f) {
    case 'dome':
    case 'storm': {
      const metal: keyof typeof RAW = f === 'dome' ? 'bronze' : 'steel';
      const trim: keyof typeof RAW = f === 'dome' ? 'brass' : 'iron';
      plume(HF2.crest, HF2.crestLines, f === 'dome' ? 'plume' : 'ribbon');
      shp(ctx, HF2.dome, M(dc, metal), { d: 6, rim: 2.2, lw: 2.4 });
      shp(ctx, HF2.domeRidge, M(dc, trim), { d: 1.4, rim: 1, lw: 1.6 });
      shp(ctx, HF2.domeRim, M(dc, trim), { d: 2.2, rim: 1.4, lw: 2.2 });
      for (const x of [-31, -16, 16, 31]) shp(ctx, circ(x, -47.6 - (Math.abs(x) < 20 ? 2.4 : 0), 1.6), M(dc, 'brass'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      if (f === 'storm') shp(ctx, P('M-2 -88 L4 -78 L0 -77 L5 -68 L-4 -80 L0 -81 Z'), M(dc, 'gemY'), { d: 1.2, rim: 0.8, lw: 1.4 });
      return;
    }
    case 'pisteur':
      shp(ctx, HF2.cap, M(dc, 'leather'), { d: 5, rim: 1.8, lw: 2.4 });
      shp(ctx, HF2.fur, M(dc, 'fur'), { d: 3, rim: 1.2, lw: 2.2 });
      shp(ctx, HF2.featherW, M(dc, 'plumeW'), { d: 2.5, rim: 1, lw: 1.8 });
      ink(ctx, HF2.featherRib, 1.1, INK_SOFT);
      return;
    case 'spartan':
    case 'obsidian':
    case 'dragon': {
      const shell = f === 'spartan' ? M(dc, 'bronzeD') : f === 'obsidian' ? M(dc, 'obsidian') : M(dc, 'dragon');
      if (f === 'spartan') plume(HF2.crestWide, HF2.crestWideLines, 'plume');
      if (f === 'obsidian') shp(ctx, HF2.ridgeNarrow, M(dc, 'obsidian'), { d: 3, rim: 1.4, lw: 2.2 });
      if (f === 'dragon') shp(ctx, HF2.dragonHorns, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      if (f === 'dragon') visorGlow(dc, HF2.corinthHoles, '#FFD86A');
      const shellP = P('M-39.6 -32 C-41.6 -64 -27.6 -94 0 -95 C27.6 -94 41.6 -64 39.6 -32 L38.6 -5 C32 5 18.6 9.6 0 9.6 C-18.6 9.6 -32 5 -38.6 -5 Z');
      shellP.addPath(HF2.corinthHoles);
      shp(ctx, shellP, shell, { d: 6, rim: 2.2, lw: 2.4, rule: 'evenodd' });
      shp(ctx, HF2.corinthBrow, f === 'spartan' ? M(dc, 'bronzeD') : f === 'obsidian' ? M(dc, 'gemP') : M(dc, 'gold'), { d: 1.5, rim: 1.4, lw: 1.8, wo: 0.8 });
      return;
    }
    case 'spectre':
      shp(ctx, HF2.hood, M(dc, 'shadowCloth'), { d: 6, rim: 2, lw: 2.4 });
      shp(ctx, HF2.hoodIn, M(dc, 'shadowCloth'), { d: 0, lw: 1.2, wo: 0 });
      visorGlow(dc, HF2.boneHoles, '#9FE6FF');
      shp(ctx, HF2.boneMask, M(dc, 'bone'), { d: 4, rim: 1.8, lw: 2.2, rule: 'evenodd' });
      ink(ctx, HF2.boneTeeth, 1.2, INK_SOFT);
      return;
    case 'horns':
      shp(ctx, HF2.horn, M(dc, 'bone'), { d: 4, rim: 1.8, lw: 2.4 });
      ink(ctx, HF2.hornLines, 1.2, INK_SOFT);
      shp(ctx, HF2.cap, M(dc, 'darkiron'), { d: 6, rim: 2.2, lw: 2.4 });
      for (const x of [-25, -8, 8, 25]) shp(ctx, circ(x, -56 - (Math.abs(x) < 20 ? 3 : 0), 1.6), M(dc, 'darkiron'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      shp(ctx, HF2.fur, M(dc, 'fur'), { d: 3, rim: 1.2, lw: 2.2 });
      return;
    case 'hoodGreen':
    case 'hoodShadow':
    case 'hoodEclipse': {
      const cloth = f === 'hoodGreen' ? M(dc, 'hood') : M(dc, 'shadowCloth');
      shp(ctx, HR.fringe, dc.m(dc.look.hair), { d: 2, rim: 1, lw: 1.8 });
      if (f !== 'hoodGreen') shp(ctx, HF2.lowMask, M(dc, 'shadowCloth'), { d: 5, rim: 1.6, lw: 2.4 });
      shp(ctx, HF2.hoodTip, cloth, { d: 2, rim: 1, lw: 2 });
      shp(ctx, HF2.hood, cloth, { d: 6, rim: 2, lw: 2.4 });
      shp(ctx, HF2.hoodIn, f === 'hoodGreen' ? M(dc, 'hoodIn') : dc.m(rawShade('#34314A', 0.6)), { d: 0, lw: 1.2, wo: 0 });
      if (f === 'hoodGreen') ink(ctx, P('M-38 -30 C-32 -54 -19 -72 0 -78 M38 -30 C32 -54 19 -72 0 -78'), 1.2, INK_SOFT);
      if (f === 'hoodEclipse') {
        shp(ctx, circ(0, -70, 6.4), M(dc, 'gold'), { d: 1.4, rim: 1, lw: 1.6 });
        solid(ctx, circ(2.6, -71.6, 5), M(dc, 'shadowCloth').b);
      }
      return;
    }
    case 'arcanes':
    case 'archimage': {
      const gem = f === 'arcanes' ? M(dc, 'gemB') : M(dc, 'gemP');
      if (f === 'archimage') shp(ctx, HF2.star, M(dc, 'gold'), { d: 2.2, rim: 1.4, lw: 2 });
      shp(ctx, HF2.crystalS, gem, { d: 2, rim: 1.2, lw: 1.8 });
      shp(ctx, HF2.crystal, gem, { d: 2, rim: 1.2, lw: 1.8 });
      shp(ctx, HF2.circlet, M(dc, 'gold'), { d: 1.6, rim: 1, lw: 1.8 });
      shp(ctx, circ(0, -51, 3.4), M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      return;
    }
    case 'ironCrown':
      shp(ctx, HF2.ironCrown, M(dc, 'darkiron'), { d: 3, rim: 1.4, lw: 2.2 });
      for (const x of [-21, 0, 21]) shp(ctx, circ(x, -52.4 + (x === 0 ? -1 : 0), 1.6), M(dc, 'iron'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      return;
    case 'titan':
      shp(ctx, HF2.titanWings, M(dc, 'gold'), { d: 2.4, rim: 1.2, lw: 2 });
      shp(ctx, HF2.circlet, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 2 });
      shp(ctx, P('M0 -65 L6 -55 L0 -47 L-6 -55 Z'), M(dc, 'gold'), { d: 1.6, rim: 1, lw: 1.8 });
      shp(ctx, P('M0 -61 L3 -55 L0 -50.6 L-3 -55 Z'), M(dc, 'gemY'), { d: 1.4, rim: 1, lw: 1.2 });
      return;
    case 'olympe':
      for (const sgn of [-1, 1]) {
        for (const l of WREATH) {
          ctx.save();
          ctx.translate(sgn * l.x, l.y);
          ctx.rotate(sgn * l.a);
          ctx.scale(sgn, 1);
          ctx.scale(1.35, 1.35);
          shp(ctx, LEAF, M(dc, 'gold'), { d: 0.8, lw: 1, wo: 0 });
          ctx.restore();
        }
      }
      shp(ctx, HF2.medal, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, HF2.medalGem, M(dc, 'gemB'), { d: 1.2, rim: 0.8, lw: 1 });
      return;
    case 'mask':
      shp(ctx, HF2.lowMask, M(dc, 'mask'), { d: 5, rim: 1.8, lw: 2.4 });
      ink(ctx, HF2.lowMaskLines, 1.1, INK_SOFT);
      ink(ctx, HF2.maskStrap, 3, M(dc, 'mask').s);
      return;
    case 'warlord':
      plume(HF2.crest, HF2.crestLines, 'plumeP');
      shp(ctx, HF2.dome, M(dc, 'gold'), { d: 6, rim: 2.4, lw: 2.4 });
      shp(ctx, HF2.domeRim, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2.2 });
      for (const sgn of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(sgn * (10 + i * 7), -58 - i * 4);
          ctx.rotate(sgn * (0.6 + i * 0.3));
          ctx.scale(sgn, 1);
          shp(ctx, LEAF, M(dc, 'gold'), { d: 0.8, lw: 1, wo: 0 });
          ctx.restore();
        }
      }
      shp(ctx, HF2.cheek, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      shp(ctx, circ(0, -53, 4.6), M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, circ(0, -53, 2.6), M(dc, 'gemR'), { d: 1.2, rim: 0.8, lw: 1 });
      return;
    case 'knight':
      plume(HF2.crest, HF2.crestLines, 'plume');
      shp(ctx, HF2.knightHelm, M(dc, 'steel'), { d: 6, rim: 2.4, lw: 2.4 });
      solid(ctx, HF2.knightSlit, '#1A110C');
      shp(ctx, HF2.knightCross, M(dc, 'gold'), { d: 1.4, rim: 1, lw: 1.5 });
      ink(ctx, HF2.knightBreaths, 1.5, '#1A110C');
      for (const x of [-28, 28]) shp(ctx, circ(x, -48, 1.6), M(dc, 'gold'), { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      return;
    case 'wolf':
      shp(ctx, HF2.wolfEars, M(dc, 'furDark'), { d: 2.5, rim: 1.2, lw: 2 });
      shp(ctx, HF2.wolfHood, M(dc, 'fur'), { d: 6, rim: 2, lw: 2.4 });
      shp(ctx, HF2.wolfSnout, M(dc, 'furDark'), { d: 2, rim: 1, lw: 1.8 });
      shp(ctx, HF2.wolfFangs, M(dc, 'bone'), { d: 1.2, rim: 0.8, lw: 1.5 });
      return;
    case 'oni':
      shp(ctx, HF2.oniHorns, M(dc, 'gold'), { d: 3, rim: 1.4, lw: 2.2 });
      visorGlow(dc, HF2.oniHoles, '#FACC15');
      shp(ctx, HF2.oniMask, M(dc, 'crimsonSteel'), { d: 5, rim: 2, lw: 2.4, rule: 'evenodd' });
      ink(ctx, HF2.oniLines, 1.4, INK_SOFT);
      shp(ctx, HF2.oniTusks, M(dc, 'bone'), { d: 1.2, rim: 0.8, lw: 1.6 });
      return;
    case 'wizard':
      shp(ctx, HF2.wizCone, M(dc, 'amethyst'), { d: 5, rim: 1.8, lw: 2.4 });
      shp(ctx, HF2.wizBrim, M(dc, 'amethyst'), { d: 4, rim: 1.6, lw: 2.4 });
      shp(ctx, HF2.wizBand, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.6 });
      shp(ctx, HF2.wizBuckle, M(dc, 'gemY'), { d: 1.2, rim: 0.8, lw: 1.4 });
      return;
    case 'sunCrown':
      shp(ctx, HF2.sunCrown, M(dc, 'sunGold'), { d: 3, rim: 1.8, lw: 2.2 });
      shp(ctx, circ(0, -50, 4.4), M(dc, 'gemR'), { d: 1.2, rim: 1, lw: 1.4 });
      return;
    case 'valkyrie':
      shp(ctx, HF2.valkWings, M(dc, 'white'), { d: 3, rim: 1.6, lw: 2.2 });
      shp(ctx, HF2.dome, M(dc, 'mithril'), { d: 6, rim: 2.2, lw: 2.4 });
      shp(ctx, HF2.domeRim, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 1.8 });
      shp(ctx, circ(0, -52, 3.2), M(dc, 'gold'), { d: 1, rim: 0.8, lw: 1.2 });
      return;
  }
}
function drawHeadFront(dc: DC, a: BruteAppearance, helmId: GearId | null, look: number) {
  const ctx = dc.ctx;
  const hf = helmFamOf(helmId);
  const show = helmShows(hf);
  const skin = dc.m(dc.look.skin);
  const tint = helmRemap(helmId);
  if (hf) {
    dc.remap = tint;
    drawHelmFront(dc, hf, true);
    dc.remap = undefined;
  }
  if (show.hair === 'full') drawHairBackFront(dc, a);
  if (show.ears) {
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
  drawPaintFront(dc, a, hf);
  drawEyesFront(dc, look);
  drawBrowsNoseFront(dc);
  const masked = !!hf && ['spartan', 'obsidian', 'dragon', 'spectre', 'mask', 'hoodShadow', 'hoodEclipse', 'knight', 'oni'].includes(hf);
  if (!masked) {
    drawBeardFront(dc, a);
    drawMouthFront(dc);
  }
  if (show.hair === 'full') drawHairFrontF(dc, a);
  if (!hf && a.accessory === 'headband') {
    const band = dc.m(rawOf('#D23B2C'));
    shp(ctx, HR.knot, band, { d: 2.5, lw: 2 });
    shp(ctx, HR.band, band, { d: 3, rim: 1.5, lw: 2.2 });
  }
  if (hf) {
    dc.remap = tint;
    drawHelmFront(dc, hf, false);
    dc.remap = undefined;
  }
}

/* ================= Le combattant ================= */
const SEEDS = new WeakMap<object, number>();
/** Largeur du buste et du bassin vus de face (plus larges que de profil). */
const TORSO_W = 1.25;
const PELVIS_W = 1.2;
const LIMB_W = 1.28;

/**
 * Dessine le combattant de face, dans les menus. Mêmes arguments que le dessin de profil : la pose
 * apporte l’horloge (breath), le saut (y), l’écrasement (scaleX, scaleY) et la bravade (furieAura).
 */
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
    m: (raw) => grade(raw, {}),
    mf: (raw) => grade(raw, { far: true }),
    t,
    face,
    blink,
    crest: 0,
    flash: false,
    look,
  };

  const dg = drawnGear(equippedGear);
  const gear = dg.gear;
  const helmId = (gear.helm ?? null) as GearId | null;
  const armorId = (gear.armor ?? null) as GearId | null;
  const shieldId = (gear.shield ?? null) as GearId | null;
  const shoulders = (gear.shoulders ?? null) as GearId | null;
  const gloves = (gear.gloves ?? null) as GearId | null;
  const model = modelOf(weaponId);
  const key = modelKey(weaponId);
  const fam = model?.fam;
  const holdsBow = fam === 'bow';
  const twoHand = !!model?.twoHand;
  const titan = key === 'gantelets_titan';
  const offIsBook = !!shieldId && (shieldFam(shieldId) === 'book' || shieldFam(shieldId) === 'focus');
  const shieldInHand = !!shieldId && !offIsBook && !twoHand && !holdsBow && fam !== 'twin';
  const shieldOnBack = !!shieldId && !offIsBook && !shieldInHand;
  const offBlade = dg.offhand === 'blade' && !twoHand && !holdsBow;
  const bw = buildW(appearance.build);
  const ex = armorExtras(armorId);
  const showCape = !!ex.cape || appearance.accessory === 'cape';
  const capeRaw = ex.cape ?? look.sec;
  const wear = legWear(appearance.outfitStyle);
  const pantsRaw = rawOf(hexOfRaw(look.prim));
  const sleeve = ex.sleeve;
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
  const lookX = Math.sin(t * 0.37) * 0.7;

  // 0. cape, carquois, bouclier dans le dos
  if (showCape) {
    set(torsoM);
    drawCapeFront(dc, capeRaw, pose.capeWave, ex.capeTrim);
  }
  if (dg.offhand === 'quiver') {
    set(base.translate(26, -158).rotate(26));
    drawQuiver(dc, dg.offhandId);
  }
  if (shieldOnBack && shieldId) {
    set(base.translate(28, -140).rotate(14).scale(1.2, 1));
    drawShield(dc, shieldId, false);
  }

  // 1. jambes : courtes et écartées, grosses bottes
  for (const s of [-1, 1] as const) {
    const a = 0.15;
    const hip = { x: s * 15 * bw.torso, y: -96 };
    const thighL = 43 * 0.74;
    const shinL = 44 * 0.86;
    const knee = { x: hip.x + s * Math.sin(a) * thighL, y: hip.y + Math.cos(a) * thighL };
    const ankle = { x: knee.x + s * Math.sin(a) * shinL, y: knee.y + Math.cos(a) * shinL };
    set(base.translate(hip.x, hip.y).rotate(deg(-s * a)).scale(LIMB_W * bw.limb * (s > 0 ? -1 : 1), 0.74));
    drawThigh(dc, false, wear, pantsRaw);
    set(base.translate(knee.x, knee.y).rotate(deg(-s * a)).scale(LIMB_W * bw.limb * (s > 0 ? -1 : 1), 0.86));
    drawShin(dc, false, wear, pantsRaw);
    set(base.translate(ankle.x + s * 1.5, -10).scale((s > 0 ? -1 : 1) * 1.08 * bw.limb, 1));
    drawBootFront(dc);
  }
  // 2. bassin
  set(pelvisM);
  drawPelvisFront(dc, appearance.outfitStyle, ex.skirt, ex.skirtTrim);
  // 3. buste
  set(torsoM);
  {
    const skin = dc.m(look.skin);
    shp(ctx, F.neck, skin, { d: 4, extra: (c) => solid(c, F.neckShade, skin.s) });
  }
  if (armorId) drawArmorFront(dc, armorId);
  else drawOutfitFront(dc, appearance.outfitStyle);
  if (dg.offhand === 'quiver') shp(ctx, P('M15 -66 L24 -60 L-20 4 L-28 -2 Z'), dc.m(RAW.darkLeather), { d: 2, lw: 1.6, clip: armorId ? AF.cuirass : F.torso });
  if (appearance.accessory === 'aura_scarf' || (appearance.outfitStyle === 'nomad' && !armorId)) {
    shp(ctx, F.scarf, dc.m(appearance.accessory === 'aura_scarf' ? look.sec : look.prim), { d: 3, rim: 1.2, lw: 2 });
    ink(ctx, F.scarfLines, 1.1, INK_SOFT);
  }
  if (showCape) for (const x of [-20, 20]) shp(ctx, circ(x, -62, 3.6), dc.m(RAW.gold), { d: 1.2, rim: 0.8, lw: 1.4 });
  if (gear.amulet) {
    set(base.translate(-8 * 1.1, -101).scale(1.1, 1));
    drawAmulet(dc, gear.amulet as GearId);
  }
  // 4. ceinture, trophée
  set(pelvisM);
  drawBeltFront(dc, ex.skirt ? 'nomad' : appearance.outfitStyle, Math.sin(t * 2.1) * 0.03);
  if (dg.offhand === 'trophy') {
    set(base.translate(-24, -100).rotate(Math.sin(t * 2.1) * 2).scale(1.1, 1.1));
    drawTrophy(dc, dg.offhandId);
  }
  // 5. tête
  set(headM);
  drawHeadFront(dc, appearance, helmId, lookX);

  // 6. bras. s = -1 : main de l'arme (à gauche de l'écran) ; s = 1 : main gauche du personnage.
  const accent = weaponAccent(weaponId);
  const armIdle = Math.sin(t * 2.4) * 0.025;
  interface ArmPose { u: number; f: number; k: number; fist: number }
  const HOLD: ArmPose = { u: 0.42, f: 1.02, k: 0.8, fist: 0.42 };
  const HANG: ArmPose = { u: 0.22, f: 0.12, k: 1, fist: 0.12 };
  const SHIELD: ArmPose = { u: 0.3, f: 0.5, k: 1, fist: 0.4 };
  const BOOK: ArmPose = { u: 0.34, f: 0.95, k: 0.82, fist: 0.5 };
  const FLEX: ArmPose = { u: 1.55, f: 2.95, k: 1, fist: 2.95 };
  const mix = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({ u: lerp(a.u, b.u, k), f: lerp(a.f, b.f, k), k: lerp(a.k, b.k, k), fist: lerp(a.fist, b.fist, k) });
  const arm = (s: -1 | 1, p: ArmPose) => {
    const mir = s > 0 ? -1 : 1;
    const S = { x: s * 36 * bw.torso, y: -151 - breath * 0.6 };
    const u = p.u + armIdle;
    const f = p.f + armIdle;
    const E = { x: S.x + s * Math.sin(u) * 38, y: S.y + Math.cos(u) * 38 };
    const fl = 33 * p.k;
    const Wr = { x: E.x + s * Math.sin(f) * fl, y: E.y + Math.cos(f) * fl };
    set(base.translate(S.x, S.y).rotate(deg(-s * u)).scale(LIMB_W * bw.limb * mir, 1));
    drawUpperArm(dc, false, sleeve);
    set(base.translate(E.x, E.y).rotate(deg(-s * f)).scale(LIMB_W * bw.limb * mir, p.k));
    drawForearm(dc, false, sleeve, bracer && !gloves);
    if (gloves) drawGloveCuff(dc, gloves, false);
    const pauld = shoulders ?? (appearance.accessory === 'pauldron' && s < 0 ? ('epaulieres_legion' as GearId) : null);
    if (pauld) {
      set(base.translate(S.x, S.y).rotate(deg(-s * u * 0.35)).scale(1.3 * mir, 1.3));
      drawPauldron(dc, pauld, false);
    }
    const fistM = base.translate(Wr.x, Wr.y).rotate(deg(-s * p.fist)).scale(1.3 * mir * bw.limb, 1.3);
    const G = { x: Wr.x + s * Math.sin(p.fist) * 10.4, y: Wr.y + Math.cos(p.fist) * 10.4 };
    return { fistM, G };
  };
  const hand = (m: DOMMatrix) => {
    set(m);
    if (titan) drawTitanGauntlet(dc, false);
    else {
      drawFist(dc, false, wraps);
      if (gloves) drawGloveHand(dc, gloves, false);
    }
  };
  // bras de l'arme
  const W = arm(-1, mix(model && !titan && fam !== 'fist' ? HOLD : HANG, FLEX, flex));
  if (model && !titan && fam !== 'fist') {
    if (holdsBow) {
      set(base.translate(W.G.x, W.G.y).rotate(lerp(-6, -12, flex)).scale(-1.1, 1.1));
      drawBow(dc, key, accent, null);
    } else {
      set(base.translate(W.G.x, W.G.y).rotate(lerp(-17, -8, flex)).scale(1.12, 1.12));
      model.draw(dc, accent, weaponUpgradeTier);
      weaponSparkle(dc, weaponId, weaponUpgradeTier);
    }
  }
  hand(W.fistM);
  // main gauche : bouclier, grimoire, dague, seconde lame
  const offPose = shieldInHand ? SHIELD : offIsBook ? BOOK : offBlade || fam === 'twin' ? HOLD : mix(HANG, FLEX, flex);
  const O = arm(1, offPose);
  if (fam === 'twin' && model) {
    set(base.translate(O.G.x, O.G.y).rotate(17).scale(-1, 1));
    model.draw(dc, accent, weaponUpgradeTier);
  } else if (offBlade) {
    set(base.translate(O.G.x, O.G.y).rotate(17).scale(-0.85, 0.85));
    MODELS.couteau.draw(dc, gearAccent(dg.offhandId), 0);
  }
  hand(O.fistM);
  if (shieldInHand && shieldId) {
    const sf = shieldFam(shieldId);
    const wide = sf === 'round' || sf === 'hoplon' ? 1.5 : 1;
    set(base.translate(O.G.x - 2, O.G.y - 6).rotate(4).scale(1.12 * wide, 1.12));
    drawShield(dc, shieldId, false);
  } else if (offIsBook && shieldId) {
    set(base.translate(O.G.x + 2, O.G.y - 4).rotate(8).scale(1.1, 1.1));
    drawShield(dc, shieldId, false);
  }
  ctx.restore();
}
