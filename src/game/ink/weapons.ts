// Armes : 29 modèles. Repère de l'arme : la main en (0,0), la lame ou la tête vers -y, le pommeau vers +y.
import { WEAPONS } from '../catalog';
import type { WeaponId } from '../types';
import { circ, ell, ink, INK, INK_SOFT, MatRaw, P, shp, solid, sparkleAt, sparkleSize, V2 } from './core';
import type { DC } from './dc';
import { RAW, rawOf } from './palette';
import type { GripFamily } from './rig';

export interface WeaponModel {
  fam: GripFamily;
  /** la main éloignée tient aussi le manche */
  twoHand?: boolean;
  /** distance de la seconde main, le long du manche (vers +y) */
  grip2?: number;
  /** distance de la pointe (vers -y) : traînée, sorts */
  tip: number;
  /** point de la lame qui borde la traînée */
  mid: number;
  /** couleur de la traînée */
  slash: string;
  draw: (dc: DC, accent: MatRaw, tier: number) => void;
}

const S = {
  pommel: circ(0, 13.5, 4.8),
  grip: P('M-3.6 -9 L3.6 -9 L3.6 10 L-3.6 10 Z'),
  gripLong: P('M-3.4 -9 L3.4 -9 L3.4 26 L-3.4 26 Z'),
  gripWrap: P('M-3.4 -4 L3.4 -1 M-3.4 3 L3.4 6 M-3.4 10 L3.4 13 M-3.4 17 L3.4 20'),
  guard: P('M-15.5 -9 C-17.5 -12.5 -15 -14.5 -11 -13.5 L11 -13.5 C15 -14.5 17.5 -12.5 15.5 -9 C13 -7 -13 -7 -15.5 -9 Z'),
  blade: P('M-7.4 -13 L-6.6 -97 L0 -116 L6.6 -97 L7.4 -13 Z'),
  fuller: P('M0 -20 L0 -92'),
  knife: P('M-5.6 -11 L-5 -40 L2 -54 C5 -46 6 -30 5.6 -11 Z'),
  knifeGuard: P('M-9 -9 L9 -9 L9 -13 L-9 -13 Z'),
  kat: P('M-4.6 -12 C-5 -50 -2 -90 8 -122 C10 -100 7 -56 4.6 -12 Z'),
  katEdge: P('M3 -16 C3.6 -56 6 -92 8.4 -116'),
  tsuba: ell(0, -11, 9, 3.6),
  katGrip: P('M-3.4 -8 L3.4 -8 L3.4 30 L-3.4 30 Z'),
  katWrap: P('M-3.4 -4 L3.4 0 L-3.4 4 M3.4 8 L-3.4 12 L3.4 16 M-3.4 20 L3.4 24'),
  ice: P('M-7 -13 L-8.6 -36 L-5 -40 L-9.6 -66 L-5.4 -70 L-8.4 -98 L0 -124 L8.4 -98 L5.4 -70 L9.6 -66 L5 -40 L8.6 -36 L7 -13 Z'),
  iceFacets: P('M0 -18 L0 -116 M-5 -40 L5 -40 M-5.4 -70 L5.4 -70'),
  iceGuard: P('M-17 -10 L-10 -16 L0 -12 L10 -16 L17 -10 L10 -8 L0 -10 L-10 -8 Z'),
  great: P('M-9 -16 L-8 -132 L0 -152 L8 -132 L9 -16 Z'),
  greatFuller: P('M0 -24 L0 -126'),
  greatGuard: P('M-24 -12 C-27 -17 -22 -19 -17 -17 L17 -17 C22 -19 27 -17 24 -12 C20 -9 -20 -9 -24 -12 Z'),
  greatRicasso: P('M-6 -16 L6 -16 L6 -30 L-6 -30 Z'),
  haft: P('M-3.2 -112 L3.2 -112 L3.6 34 L-3.6 34 Z'),
  haftShort: P('M-3.2 -84 L3.2 -84 L3.6 30 L-3.6 30 Z'),
  axeHead: P('M2 -108 C14 -116 34 -116 44 -104 C40 -86 40 -72 44 -56 C34 -46 14 -48 2 -58 Z'),
  axeEdge: P('M40 -102 C36 -86 36 -72 40 -58'),
  axeBack: P('M-2 -100 L-14 -92 L-14 -78 L-2 -70 Z'),
  club: P('M-4 10 L-4 -20 C-6 -40 -12 -62 -12 -78 C-12 -92 -4 -98 2 -98 C8 -98 15 -92 14 -78 C14 -62 8 -40 4 -20 L4 10 Z'),
  clubLines: P('M-6 -70 C-2 -74 4 -74 8 -70 M-4 -50 C0 -53 4 -53 6 -50'),
  hamHead: P('M-22 -98 L18 -98 L18 -70 L-22 -70 Z'),
  hamFace: P('M18 -96 L24 -94 L24 -74 L18 -72 Z M-22 -96 L-28 -94 L-28 -74 L-22 -72 Z'),
  hamBand: P('M-8 -98 L-8 -70 M4 -98 L4 -70'),
  thunHead: P('M-26 -104 L22 -104 L26 -96 L26 -72 L22 -64 L-26 -64 L-30 -72 L-30 -96 Z'),
  thunRune: P('M-6 -96 L-10 -84 L-4 -84 L-8 -72 L2 -88 L-4 -88 L0 -96 Z'),
  flailHandle: P('M-3.4 -30 L3.4 -30 L3.6 12 L-3.6 12 Z'),
  flailCap: P('M-5 -34 L5 -34 L5 -28 L-5 -28 Z'),
  spikeBall: (() => {
    const p = new Path2D();
    const n = 8;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const r = i % 2 ? 11 : 16;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i) p.lineTo(x, y);
      else p.moveTo(x, y);
    }
    p.closePath();
    return p;
  })(),
  shaft: P('M-2.8 -124 L2.8 -124 L3.2 44 L-3.2 44 Z'),
  spearTip: P('M0 -160 C6 -148 8 -136 5 -124 L-5 -124 C-8 -136 -6 -148 0 -160 Z'),
  spearSocket: P('M-4.6 -126 L4.6 -126 L3.8 -114 L-3.8 -114 Z'),
  spearRib: P('M0 -156 L0 -128'),
  halbAxe: P('M3 -130 C16 -134 30 -128 34 -116 C30 -106 18 -104 3 -108 Z'),
  halbSpike: P('M-3 -120 L-16 -118 L-3 -112 Z'),
  halbTip: P('M0 -170 L4 -132 L-4 -132 Z'),
  trident: P('M-14 -126 L-14 -150 L-18 -150 L-11 -164 L-9 -150 L-10 -132 L-2.4 -132 L-2.4 -158 L-6 -158 L0 -174 L6 -158 L2.4 -158 L2.4 -132 L10 -132 L9 -150 L11 -164 L18 -150 L14 -150 L14 -126 Z'),
  dragonHead: P('M-6 -112 C-10 -122 -4 -132 6 -132 C14 -132 18 -126 22 -120 L14 -118 L18 -112 L8 -114 C6 -108 0 -106 -6 -112 Z'),
  dragonBlade: P('M0 -170 C9 -156 10 -142 6 -132 L-6 -132 C-10 -144 -8 -156 0 -170 Z'),
  dragonFlame: P('M0 -164 C4 -154 4 -146 2 -138 C-2 -144 -3 -152 0 -164 Z'),
  scyBlade: P('M2 -114 C-20 -126 -52 -122 -72 -100 C-56 -108 -34 -110 -14 -102 C-8 -100 -2 -98 2 -98 Z'),
  scyEdge: P('M-68 -101 C-50 -112 -28 -114 -10 -106'),
  scyCollar: P('M-4.6 -116 L4.6 -116 L4.6 -96 L-4.6 -96 Z'),
  twin: P('M-4 -10 C-6 -30 -4 -54 6 -76 C8 -54 6 -30 4 -10 Z'),
  twinGuard: P('M-8 -8 L8 -8 L8 -12 L-8 -12 Z'),
  dagger: P('M-4.4 -10 L-4 -40 L0 -54 L4 -40 L4.4 -10 Z'),
  daggerGuard: P('M-10 -8 C-12 -12 -8 -13 -6 -12 L6 -12 C8 -13 12 -12 10 -8 Z'),
  drip: P('M0 0 C2 3 2.6 6 0 8 C-2.6 6 -2 3 0 0 Z'),
  staff: P('M-3.4 -116 L3.4 -116 L3.8 44 L-3.8 44 Z'),
  staffKnots: P('M-3.6 -60 L3.6 -58 M-3.6 6 L3.6 8'),
  staffClaw: P('M-3 -112 C-12 -118 -12 -132 -6 -140 C-6 -130 -4 -124 0 -120 C4 -124 6 -130 6 -140 C12 -132 12 -118 3 -112 Z'),
  ember: P('M0 -146 C6 -140 8 -132 4 -124 C2 -128 -2 -128 -4 -124 C-8 -132 -6 -140 0 -146 Z'),
  sceptre: P('M-2.8 -70 L2.8 -70 L3.4 22 L-3.4 22 Z'),
  sceptreHead: P('M-10 -70 L10 -70 L6 -78 L-6 -78 Z'),
  sceptreCrystal: P('M0 -110 L7 -90 L4 -78 L-4 -78 L-7 -90 Z'),
  sceptreFacet: P('M0 -110 L0 -78 M-7 -90 L7 -90'),
  orb: circ(0, -16, 13),
  orbHand: P('M-10 -4 C-12 -10 -10 -16 -6 -18 L6 -18 C10 -16 12 -10 10 -4 Z'),
  cannon: P('M-8 -76 L8 -76 L9 -70 L7 -8 L-7 -8 L-9 -70 Z'),
  cannonMouth: ell(0, -78, 10, 4.6),
  cannonMouthIn: ell(0, -78, 6.4, 2.8),
  cannonBands: P('M-8.6 -66 L8.6 -66 M-7.6 -40 L7.6 -40 M-7.2 -16 L7.2 -16'),
  cannonStock: P('M-6 -8 L6 -8 L8 26 L-4 30 Z'),
  shuriken: (() => {
    const p = new Path2D();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 4 : 13;
      if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    p.closePath();
    return p;
  })(),
  chakram: (() => {
    const p = new Path2D();
    const n = 10;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const r = i % 2 ? 22 : 27;
      if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    p.closePath();
    p.moveTo(15, 0);
    p.ellipse(0, 0, 15, 15, 0, 0, Math.PI * 2, true);
    return p;
  })(),
  fan: P('M0 6 L-34 -40 C-24 -54 -8 -62 4 -62 C16 -62 30 -54 38 -42 Z'),
  fanRibs: P('M0 6 L-24 -50 M0 6 L-10 -58 M0 6 L4 -60 M0 6 L18 -58 M0 6 L30 -50'),
  whipHandle: P('M-3.6 -18 L3.6 -18 L3.6 12 L-3.6 12 Z'),
  spikeShield: P('M-20 -38 C-10 -42 10 -42 20 -38 L20 32 C12 40 -12 40 -20 32 Z'),
  spikeShieldRim: P('M-20 -38 C-10 -42 10 -42 20 -38 L20 32 C12 40 -12 40 -20 32 Z M-15.5 -34 L-15.5 30 C-9 36 9 36 15.5 30 L15.5 -34 C8 -37 -8 -37 -15.5 -34 Z'),
  spikeCone: P('M-7 -6 L0 -24 L7 -6 Z'),
  gauntlet: P('M-11 -6 C-12 -12 12 -12 12 -6 L13 14 C13 22 -11 22 -12 14 Z'),
  gauntletPlates: P('M-11 0 L12 0 M-11.6 6 L12.6 6'),
  gauntletKnuckles: P('M-10 14 L12 14 L12.6 19 C8 23 -6 23 -10.6 19 Z'),
  // Nouveaux skins d'armes (16 silhouettes inédites)
  scimitar: P('M-5 -12 C-8 -44 -2 -82 18 -114 C20 -94 14 -58 5 -12 Z'),
  scimitarEdge: P('M5 -16 C12 -52 17 -84 18 -108'),
  scimitarGuard: P('M-16 -10 C-10 -4 10 -4 18 -14 C14 -16 6 -12 0 -11 C-6 -11 -12 -14 -16 -10 Z'),
  gladius: P('M-9 -13 L-9.5 -78 L0 -100 L9.5 -78 L9 -13 Z'),
  gladiusRib: P('M0 -18 L0 -92 M-4 -18 L-4 -76 M4 -18 L4 -76'),
  gladiusGuard: P('M-15 -10 C-15 -16 15 -16 15 -10 L13 -7 L-13 -7 Z'),
  dblAxeL: P('M-2 -106 C-14 -116 -34 -114 -42 -98 C-36 -84 -36 -72 -42 -58 C-34 -44 -14 -46 -2 -56 Z'),
  dblAxeR: P('M2 -106 C14 -116 34 -114 42 -98 C36 -84 36 -72 42 -58 C34 -44 14 -46 2 -56 Z'),
  dblAxeSpike: P('M-4 -104 L0 -128 L4 -104 Z'),
  dblAxeEdgeL: P('M-38 -96 C-33 -84 -33 -72 -38 -60'),
  dblAxeEdgeR: P('M38 -96 C33 -84 33 -72 38 -60'),
  mornHead: circ(0, -86, 15),
  mornSpikes: P('M-4 -100 L0 -116 L4 -100 Z M12 -94 L26 -104 L16 -86 Z M14 -82 L30 -82 L14 -74 Z M-12 -94 L-26 -104 L-16 -86 Z M-14 -82 L-30 -82 L-14 -74 Z M-10 -72 L-20 -60 L-4 -72 Z M10 -72 L20 -60 L4 -72 Z'),
  sunSpearBlade: P('M0 -174 C8 -158 10 -142 6 -124 L-6 -124 C-10 -142 -8 -158 0 -174 Z'),
  sunSpearWings: P('M-6 -126 C-16 -136 -24 -134 -26 -122 C-18 -124 -12 -118 -6 -114 Z M6 -126 C16 -136 24 -134 26 -122 C18 -124 12 -118 6 -114 Z'),
  xbowStock: P('M-4.5 -58 L4.5 -58 L6 16 L-6 22 Z'),
  xbowProd: P('M-34 -42 C-22 -58 22 -58 34 -42 L30 -36 C18 -49 -18 -49 -30 -36 Z'),
  xbowString: P('M-32 -39 L0 -18 L32 -39'),
  xbowBolt: P('M0 -18 L0 -66 M-4 -58 L0 -70 L4 -58 Z'),
  tomeOpenL: P('M-2 -34 L-22 -38 L-24 -2 L-2 2 Z'),
  tomeOpenR: P('M2 -34 L22 -38 L24 -2 L2 2 Z'),
  tomeSpine: P('M-3 -35 L3 -35 L3 3 L-3 3 Z'),
  tomeStar: P('M0 -56 L4 -46 L14 -44 L5 -38 L8 -28 L0 -34 L-8 -28 L-5 -38 L-14 -44 L-4 -46 Z'),
  sunStaffRing: P('M0 -148 A17 17 0 1 0 0.1 -148 Z M0 -142 A11 11 0 1 1 -0.1 -142 Z'),
  sunStaffRays: P('M0 -168 L0 -158 M0 -116 L0 -106 M-28 -131 L-18 -131 M18 -131 L28 -131 M-20 -152 L-13 -145 M13 -118 L20 -111 M20 -152 L13 -145 M-13 -118 L-20 -111'),
  voidCrescent: P('M-4 -116 C-22 -120 -26 -144 -10 -156 C2 -164 16 -158 20 -146 C10 -152 -4 -150 -10 -138 C-14 -128 -6 -118 8 -116 Z'),
  voidOrb: circ(5, -136, 9),
  clawBase: P('M-11 -10 L11 -10 L9 6 L-9 6 Z'),
  clawBlades: P('M-9 -10 L-13 -54 L-5 -10 Z M-3 -10 L0 -68 L3 -10 Z M5 -10 L13 -54 L9 -10 Z'),
  kusaHandle: P('M-3 -44 L3 -44 L3.4 14 L-3.4 14 Z'),
  kusaBlade: P('M2 -44 C18 -54 34 -48 40 -32 C28 -38 16 -38 2 -32 Z'),
  kusaEdge: P('M4 -36 C18 -42 28 -40 36 -34'),
  runeGreat: P('M-10 -16 L-11 -128 L0 -154 L11 -128 L10 -16 Z'),
  runeGuard: P('M-26 -14 L-16 -22 L0 -14 L16 -22 L26 -14 L18 -8 L0 -11 L-18 -8 Z'),
  runeGlyphs: P('M0 -34 L0 -122 M-5 -48 L5 -42 M-5 -68 L5 -62 M-5 -88 L5 -82 M-4 -108 L4 -102'),
  crysScy: P('M2 -116 L-24 -132 L-48 -120 L-76 -94 L-50 -104 L-28 -108 L2 -96 Z'),
  crysScyInner: P('M-64 -98 L-34 -116 L-4 -106'),
  forgeHamHead: P('M-24 -104 L24 -104 L28 -90 L24 -66 L-24 -66 L-28 -90 Z'),
  forgeHamCracks: P('M-18 -96 L-6 -84 L-12 -72 M18 -94 L6 -82 L14 -72 M-6 -84 L6 -82'),
};

const M = (dc: DC, k: keyof typeof RAW) => dc.m(RAW[k]);
const steelBlade = (dc: DC, p: Path2D, fuller?: Path2D) => {
  shp(dc.ctx, p, M(dc, 'steel'), { d: 3, rim: 1.6, lw: 2.2 });
  if (fuller) ink(dc.ctx, fuller, 1.3, 'rgba(42,24,16,.55)');
};
const accentGrip = (dc: DC, accent: MatRaw, long = false) => {
  shp(dc.ctx, long ? S.gripLong : S.grip, M(dc, 'leather'), { d: 1.5, lw: 1.6 });
  ink(dc.ctx, S.gripWrap, 1.6, dc.m(accent).b);
};
const tierRing = (dc: DC, tier: number, y = -7) => {
  if (tier >= 1 && !dc.flash) shp(dc.ctx, P(`M-4.4 ${y - 2.2} L4.4 ${y - 2.2} L4.4 ${y + 2.2} L-4.4 ${y + 2.2} Z`), M(dc, 'gold'), { d: 0.6, rim: 0.6, lw: 1.2 });
};

export const MODELS: Record<string, WeaponModel> = {
  couteau: {
    fam: 'blade', tip: -54, mid: -28, slash: '#E9EEF2',
    draw(dc, a, t) {
      steelBlade(dc, S.knife);
      shp(dc.ctx, S.knifeGuard, M(dc, 'brass'), { d: 1.2, rim: 0.8, lw: 1.6 });
      accentGrip(dc, a);
      tierRing(dc, t);
    },
  },
  epee_large: {
    fam: 'blade', tip: -116, mid: -52, slash: '#FFB48F',
    draw(dc, a, t) {
      steelBlade(dc, S.blade, S.fuller);
      accentGrip(dc, a);
      shp(dc.ctx, S.guard, M(dc, 'brass'), { d: 2, rim: 1.2, lw: 2 });
      shp(dc.ctx, S.pommel, dc.m(a), { d: 2, rim: 1.2, lw: 2 });
      tierRing(dc, t);
    },
  },
  katana: {
    fam: 'blade', twoHand: true, grip2: 20, tip: -122, mid: -56, slash: '#FFE1A6',
    draw(dc, a, t) {
      shp(dc.ctx, S.kat, M(dc, 'steel'), { d: 2.4, rim: 1.4, lw: 2 });
      ink(dc.ctx, S.katEdge, 1.2, 'rgba(255,255,255,.9)');
      shp(dc.ctx, S.katGrip, dc.m(a), { d: 1.4, lw: 1.6 });
      ink(dc.ctx, S.katWrap, 1.4, INK_SOFT);
      shp(dc.ctx, S.tsuba, M(dc, 'darkiron'), { d: 1, rim: 1, lw: 1.8 });
      tierRing(dc, t, 26);
    },
  },
  lame_givre: {
    fam: 'blade', tip: -124, mid: -56, slash: '#BFEFFF',
    draw(dc, a, t) {
      shp(dc.ctx, S.ice, M(dc, 'ice'), { d: 3, rim: 1.6, lw: 2.2 });
      ink(dc.ctx, S.iceFacets, 1.1, 'rgba(255,255,255,.85)');
      accentGrip(dc, a);
      shp(dc.ctx, S.iceGuard, M(dc, 'silver'), { d: 1.6, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.pommel, M(dc, 'ice'), { d: 1.6, rim: 1, lw: 1.8 });
      tierRing(dc, t);
    },
  },
  espadon: {
    fam: 'heavy', twoHand: true, grip2: 20, tip: -152, mid: -70, slash: '#FFB48F',
    draw(dc, a, t) {
      steelBlade(dc, S.great, S.greatFuller);
      shp(dc.ctx, S.greatRicasso, M(dc, 'steel'), { d: 1.2, lw: 1.4 });
      accentGrip(dc, a, true);
      shp(dc.ctx, S.greatGuard, M(dc, 'iron'), { d: 2, rim: 1.2, lw: 2 });
      shp(dc.ctx, circ(0, 30, 5.4), dc.m(a), { d: 2, rim: 1.2, lw: 2 });
      tierRing(dc, t);
    },
  },
  hache: {
    fam: 'heavy', twoHand: true, grip2: 26, tip: -112, mid: -82, slash: '#FFC9A0',
    draw(dc, a, t) {
      shp(dc.ctx, S.haft, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.axeBack, M(dc, 'darkiron'), { d: 2, rim: 1, lw: 2 });
      shp(dc.ctx, S.axeHead, M(dc, 'steel'), { d: 4, rim: 1.8, lw: 2.4 });
      ink(dc.ctx, S.axeEdge, 1.4, 'rgba(255,255,255,.9)');
      ink(dc.ctx, P('M-3.6 16 L3.6 19 M-3.6 22 L3.6 25'), 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  massue: {
    fam: 'blade', tip: -98, mid: -60, slash: '#F4D9A8',
    draw(dc, a, t) {
      shp(dc.ctx, S.club, M(dc, 'wood'), { d: 4, rim: 1.6, lw: 2.2 });
      ink(dc.ctx, S.clubLines, 1.2, INK_SOFT);
      for (const [x, y] of [[-8, -80], [8, -82], [0, -64], [-6, -50], [6, -48], [0, -92]]) shp(dc.ctx, circ(x, y, 2.4), M(dc, 'iron'), { d: 0, rim: 0.8, lw: 1, wo: 0 });
      ink(dc.ctx, S.gripWrap, 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  marteau: {
    fam: 'heavy', twoHand: true, grip2: 24, tip: -98, mid: -84, slash: '#FFC9A0',
    draw(dc, a, t) {
      shp(dc.ctx, S.haftShort, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.hamFace, M(dc, 'darkiron'), { d: 1.5, lw: 1.8 });
      shp(dc.ctx, S.hamHead, M(dc, 'iron'), { d: 4, rim: 1.8, lw: 2.4 });
      ink(dc.ctx, S.hamBand, 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  marteau_tonnerre: {
    fam: 'heavy', twoHand: true, grip2: 24, tip: -104, mid: -84, slash: '#9FE6FF',
    draw(dc, a, t) {
      shp(dc.ctx, S.haftShort, M(dc, 'darkiron'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.thunHead, M(dc, 'silver'), { d: 4, rim: 2, lw: 2.4 });
      shp(dc.ctx, S.thunRune, M(dc, 'gemB'), { d: 1, rim: 0.8, lw: 1.4 });
      ink(dc.ctx, P('M-3.6 16 L3.6 19 M-3.6 22 L3.6 25'), 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  fleau: {
    fam: 'blade', tip: -78, mid: -50, slash: '#F4D9A8',
    draw(dc, a, t) {
      const ctx = dc.ctx;
      shp(ctx, S.flailHandle, M(dc, 'darkwood'), { d: 1.5, lw: 1.8 });
      shp(ctx, S.flailCap, M(dc, 'iron'), { d: 1, lw: 1.6 });
      const sw = dc.crest * 0.8;
      const bx = Math.sin(sw) * 40;
      const by = -34 - Math.cos(sw) * 40;
      const chain = new Path2D();
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        chain.moveTo(bx * u + 3, -34 + (by + 34) * u);
        chain.ellipse(bx * u, -34 + (by + 34) * u, 3, 3, 0, 0, Math.PI * 2);
      }
      ink(ctx, chain, 2, INK);
      ctx.save();
      ctx.translate(bx, by);
      shp(ctx, S.spikeBall, M(dc, 'iron'), { d: 3, rim: 1.4, lw: 2.2 });
      ctx.restore();
      ink(ctx, S.gripWrap, 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  lance: {
    fam: 'pole', twoHand: true, grip2: 30, tip: -160, mid: -128, slash: '#E9EEF2',
    draw(dc, a, t) {
      shp(dc.ctx, S.shaft, M(dc, 'wood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.spearSocket, M(dc, 'iron'), { d: 1, lw: 1.6 });
      shp(dc.ctx, S.spearTip, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2.2 });
      ink(dc.ctx, S.spearRib, 1.1, INK_SOFT);
      ink(dc.ctx, P('M-3.4 -112 L3.4 -109 M-3.4 -106 L3.4 -103'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  hallebarde: {
    fam: 'pole', twoHand: true, grip2: 30, tip: -170, mid: -124, slash: '#FFE1A6',
    draw(dc, a, t) {
      shp(dc.ctx, S.shaft, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.halbTip, M(dc, 'steel'), { d: 1.5, rim: 1, lw: 2 });
      shp(dc.ctx, S.halbSpike, M(dc, 'steel'), { d: 1.5, lw: 1.8 });
      shp(dc.ctx, S.halbAxe, M(dc, 'steel'), { d: 3, rim: 1.6, lw: 2.2 });
      shp(dc.ctx, S.spearSocket, M(dc, 'gold'), { d: 1, rim: 0.8, lw: 1.6 });
      ink(dc.ctx, P('M-3.4 -100 L3.4 -97 M-3.4 -94 L3.4 -91'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  trident: {
    fam: 'pole', twoHand: true, grip2: 30, tip: -174, mid: -130, slash: '#BFEFFF',
    draw(dc, a, t) {
      shp(dc.ctx, S.shaft, M(dc, 'bronze'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.trident, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2 });
      ink(dc.ctx, P('M-3.4 -112 L3.4 -109 M-3.4 -106 L3.4 -103'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  lance_dragon: {
    fam: 'pole', twoHand: true, grip2: 30, tip: -170, mid: -136, slash: '#FFB070',
    draw(dc, a, t) {
      shp(dc.ctx, S.shaft, dc.m(rawOf('#7A2418')), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.dragonBlade, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2.2 });
      if (!dc.flash) shp(dc.ctx, S.dragonFlame, M(dc, 'fire'), { d: 0.8, lw: 1 });
      shp(dc.ctx, S.dragonHead, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 2 });
      tierRing(dc, t);
    },
  },
  faux_ombre: {
    fam: 'heavy', twoHand: true, grip2: 28, tip: -122, mid: -104, slash: '#D8B4FE',
    draw(dc, a, t) {
      shp(dc.ctx, S.haft, M(dc, 'obsidian'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.scyBlade, M(dc, 'steel'), { d: 3, rim: 1.6, lw: 2.2 });
      ink(dc.ctx, S.scyEdge, 1.2, 'rgba(255,255,255,.9)');
      shp(dc.ctx, S.scyCollar, M(dc, 'gemP'), { d: 1, rim: 0.8, lw: 1.6 });
      ink(dc.ctx, P('M-3.6 16 L3.6 19 M-3.6 22 L3.6 25'), 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  lames_doubles: {
    fam: 'twin', tip: -76, mid: -40, slash: '#FFC2CC',
    draw(dc, a, t) {
      steelBlade(dc, S.twin);
      shp(dc.ctx, S.twinGuard, dc.m(a), { d: 1, lw: 1.6 });
      accentGrip(dc, a);
      tierRing(dc, t);
    },
  },
  dagues_venin: {
    fam: 'twin', tip: -54, mid: -30, slash: '#C8F07A',
    draw(dc, a, t) {
      shp(dc.ctx, S.dagger, dc.m(rawOf('#9BC46A')), { d: 2.5, rim: 1.2, lw: 2 });
      shp(dc.ctx, S.daggerGuard, M(dc, 'darkiron'), { d: 1, lw: 1.6 });
      accentGrip(dc, a);
      if (!dc.flash) {
        dc.ctx.save();
        dc.ctx.translate(2, -36 + ((dc.t * 30) % 14));
        shp(dc.ctx, S.drip, dc.m(rawOf('#7BC043')), { d: 0, lw: 1, wo: 0 });
        dc.ctx.restore();
      }
      tierRing(dc, t);
    },
  },
  gantelets_titan: {
    fam: 'fist', tip: 20, mid: 10, slash: '#FFD38A',
    draw() {},
  },
  arc_court: { fam: 'bow', tip: -40, mid: -20, slash: '#C8F0D8', draw() {} },
  arc_chasse: { fam: 'bow', tip: -50, mid: -24, slash: '#C8F0D8', draw() {} },
  baton_arcanique: {
    fam: 'staff', twoHand: true, grip2: 30, tip: -146, mid: -120, slash: '#FFB070',
    draw(dc, a, t) {
      shp(dc.ctx, S.staff, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      ink(dc.ctx, S.staffKnots, 1.2, INK_SOFT);
      shp(dc.ctx, S.staffClaw, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      if (!dc.flash) {
        dc.ctx.save();
        dc.ctx.translate(0, -136);
        dc.ctx.scale(1, 1 + Math.sin(dc.t * 9) * 0.06);
        dc.ctx.translate(0, 136);
        shp(dc.ctx, S.ember, M(dc, 'fire'), { d: 1.5, rim: 1, lw: 1.8 });
        dc.ctx.restore();
      }
      ink(dc.ctx, P('M-3.6 -100 L3.6 -97 M-3.6 -94 L3.6 -91'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  sceptre_givre: {
    fam: 'staff', tip: -110, mid: -90, slash: '#BFEFFF',
    draw(dc, a, t) {
      shp(dc.ctx, S.sceptre, M(dc, 'silver'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.sceptreHead, M(dc, 'silver'), { d: 1.5, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.sceptreCrystal, M(dc, 'ice'), { d: 2, rim: 1.4, lw: 2 });
      ink(dc.ctx, S.sceptreFacet, 1, 'rgba(255,255,255,.85)');
      ink(dc.ctx, S.gripWrap, 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  grimoire_feu: {
    fam: 'book', tip: -30, mid: -16, slash: '#FFB070',
    draw(dc, a) {
      const bob = Math.sin(dc.t * 4) * 2;
      dc.ctx.save();
      dc.ctx.translate(0, bob - 10);
      shp(dc.ctx, S.orb, dc.m(a), { d: 3, rim: 2, lw: 2.2 });
      if (!dc.flash) {
        shp(dc.ctx, circ(0, -16, 7), M(dc, 'fire'), { d: 1.5, rim: 1, lw: 0 });
        solid(dc.ctx, circ(-4, -20, 2.4), '#FFF4C8');
      }
      dc.ctx.restore();
    },
  },
  canon_mitraille: {
    fam: 'gun', twoHand: true, grip2: 22, tip: -80, mid: -60, slash: '#FFB070',
    draw(dc, a, t) {
      shp(dc.ctx, S.cannonStock, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.cannon, M(dc, 'bronze'), { d: 3, rim: 1.6, lw: 2.2 });
      ink(dc.ctx, S.cannonBands, 1.6, dc.m(a).b);
      shp(dc.ctx, S.cannonMouth, M(dc, 'bronze'), { d: 1, rim: 1, lw: 1.8 });
      solid(dc.ctx, S.cannonMouthIn, INK);
      tierRing(dc, t, 0);
    },
  },
  shurikens: {
    fam: 'throw', tip: -24, mid: -12, slash: '#E9EEF2',
    draw(dc) {
      for (const [x, y, r] of [[-10, -14, -0.3], [0, -20, 0], [10, -14, 0.3]]) {
        dc.ctx.save();
        dc.ctx.translate(x, y);
        dc.ctx.rotate(r + dc.t * 0.5);
        shp(dc.ctx, S.shuriken, M(dc, 'steel'), { d: 1.5, rim: 1, lw: 1.8 });
        solid(dc.ctx, circ(0, 0, 2), INK);
        dc.ctx.restore();
      }
    },
  },
  chakram_solaire: {
    fam: 'throw', tip: -40, mid: -20, slash: '#FFE1A6',
    draw(dc, a) {
      dc.ctx.save();
      dc.ctx.translate(0, -18);
      shp(dc.ctx, S.chakram, M(dc, 'gold'), { d: 2.5, rim: 1.4, lw: 2.2, rule: 'evenodd' });
      ink(dc.ctx, circ(0, 0, 18.5), 1.4, dc.m(a).b);
      dc.ctx.restore();
    },
  },
  eventail: {
    fam: 'blade', tip: -62, mid: -40, slash: '#FFC2A0',
    draw(dc, a) {
      shp(dc.ctx, S.fan, dc.m(a), { d: 3, rim: 1.4, lw: 2.2 });
      ink(dc.ctx, S.fanRibs, 1.4, M(dc, 'darkiron').b);
      shp(dc.ctx, S.grip, M(dc, 'darkiron'), { d: 1, lw: 1.6 });
    },
  },
  fouet: {
    fam: 'whip', tip: -110, mid: -70, slash: '#F4D9A8',
    draw(dc, a) {
      const ctx = dc.ctx;
      const sw = dc.crest;
      const lash = new Path2D();
      lash.moveTo(0, -18);
      lash.bezierCurveTo(10 + sw * 30, -50, -20 + sw * 40, -80, 6 + sw * 60, -110);
      ink(ctx, lash, 6.4, INK);
      ink(ctx, lash, 3.2, M(dc, 'leather').b);
      shp(ctx, S.whipHandle, M(dc, 'darkLeather'), { d: 1.5, lw: 1.8 });
      ink(ctx, S.gripWrap, 1.6, dc.m(a).b);
    },
  },
  bouclier_pique: {
    fam: 'shieldw', tip: -24, mid: -12, slash: '#FFE1A6',
    draw(dc, a) {
      const ctx = dc.ctx;
      ctx.save();
      ctx.rotate(Math.PI / 2);
      ctx.translate(0, 6);
      shp(ctx, S.spikeShield, M(dc, 'iron'), { d: 5, rim: 1.6, lw: 2.4 });
      shp(ctx, S.spikeShieldRim, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 1.8, rule: 'evenodd' });
      ctx.rotate(-Math.PI / 2);
      shp(ctx, S.spikeCone, M(dc, 'steel'), { d: 2, rim: 1.2, lw: 1.8 });
      ctx.restore();
      void a;
    },
  },
  cimeterre_sable: {
    fam: 'blade', tip: -114, mid: -56, slash: '#FFE1A6',
    draw(dc, a, t) {
      shp(dc.ctx, S.scimitar, M(dc, 'steel'), { d: 3, rim: 1.8, lw: 2.2 });
      ink(dc.ctx, S.scimitarEdge, 1.3, 'rgba(255,255,255,.9)');
      accentGrip(dc, a);
      shp(dc.ctx, S.scimitarGuard, M(dc, 'sunGold'), { d: 1.8, rim: 1.2, lw: 1.8 });
      shp(dc.ctx, S.pommel, M(dc, 'gold'), { d: 1.5, rim: 1, lw: 1.8 });
      tierRing(dc, t);
    },
  },
  glaive_romain: {
    fam: 'blade', tip: -100, mid: -52, slash: '#FFD8A8',
    draw(dc, a, t) {
      shp(dc.ctx, S.gladius, M(dc, 'steel'), { d: 3.2, rim: 1.8, lw: 2.2 });
      ink(dc.ctx, S.gladiusRib, 1.1, 'rgba(42,24,16,.55)');
      accentGrip(dc, a);
      shp(dc.ctx, S.gladiusGuard, M(dc, 'bronzeD'), { d: 2, rim: 1.2, lw: 2 });
      shp(dc.ctx, S.pommel, M(dc, 'bronzeD'), { d: 1.8, rim: 1, lw: 1.8 });
      tierRing(dc, t);
    },
  },
  hache_double: {
    fam: 'heavy', twoHand: true, grip2: 26, tip: -128, mid: -82, slash: '#FFA88C',
    draw(dc, a, t) {
      shp(dc.ctx, S.haft, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.dblAxeSpike, M(dc, 'steel'), { d: 1.8, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.dblAxeL, M(dc, 'steel'), { d: 3.5, rim: 1.8, lw: 2.4 });
      shp(dc.ctx, S.dblAxeR, M(dc, 'steel'), { d: 3.5, rim: 1.8, lw: 2.4 });
      ink(dc.ctx, S.dblAxeEdgeL, 1.3, 'rgba(255,255,255,.9)');
      ink(dc.ctx, S.dblAxeEdgeR, 1.3, 'rgba(255,255,255,.9)');
      shp(dc.ctx, circ(0, -82, 6), dc.m(a), { d: 1.5, rim: 1, lw: 1.8 });
      ink(dc.ctx, P('M-3.6 16 L3.6 19 M-3.6 22 L3.6 25'), 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  morgenstern: {
    fam: 'heavy', twoHand: true, grip2: 22, tip: -116, mid: -84, slash: '#E2E8F0',
    draw(dc, a, t) {
      shp(dc.ctx, S.haftShort, M(dc, 'darkwood'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.mornSpikes, M(dc, 'steel'), { d: 1.8, rim: 1.2, lw: 1.8 });
      shp(dc.ctx, S.mornHead, M(dc, 'darkiron'), { d: 3.5, rim: 1.8, lw: 2.4 });
      shp(dc.ctx, circ(0, -86, 5), dc.m(a), { d: 1.2, rim: 0.8, lw: 1.4 });
      ink(dc.ctx, S.gripWrap, 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  lance_soleil: {
    fam: 'pole', twoHand: true, grip2: 30, tip: -174, mid: -136, slash: '#FEF08A',
    draw(dc, a, t) {
      shp(dc.ctx, S.shaft, M(dc, 'sunGold'), { d: 1.5, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.sunSpearWings, M(dc, 'gold'), { d: 2, rim: 1.2, lw: 2 });
      shp(dc.ctx, S.sunSpearBlade, M(dc, 'mithril'), { d: 2.8, rim: 1.8, lw: 2.2 });
      if (!dc.flash) shp(dc.ctx, circ(0, -124, 4.6), dc.m(a), { d: 1.2, rim: 1, lw: 1.4 });
      ink(dc.ctx, P('M-3.4 -108 L3.4 -105 M-3.4 -102 L3.4 -99'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  arbalete: {
    fam: 'gun', twoHand: true, grip2: 18, tip: -70, mid: -45, slash: '#C8F0D8',
    draw(dc, a, t) {
      ink(dc.ctx, S.xbowString, 1.5, '#F4EBDA');
      shp(dc.ctx, S.xbowProd, M(dc, 'steel'), { d: 2.5, rim: 1.4, lw: 2.2 });
      shp(dc.ctx, S.xbowStock, M(dc, 'darkwood'), { d: 2.2, rim: 1, lw: 2 });
      shp(dc.ctx, S.xbowBolt, M(dc, 'mithril'), { d: 1, rim: 0.8, lw: 1.6 });
      ink(dc.ctx, P('M-4.6 -42 L4.6 -42 M-4.6 -26 L4.6 -26'), 1.6, dc.m(a).b);
      tierRing(dc, t, 2);
    },
  },
  arc_composite: { fam: 'bow', tip: -54, mid: -26, slash: '#FDE68A', draw() {} },
  arc_cristal: { fam: 'bow', tip: -56, mid: -26, slash: '#BAE6FD', draw() {} },
  grimoire_astral: {
    fam: 'book', tip: -56, mid: -28, slash: '#DDD6FE',
    draw(dc, a) {
      const bob = Math.sin(dc.t * 3.8) * 2.5;
      dc.ctx.save();
      dc.ctx.translate(0, bob - 6);
      shp(dc.ctx, S.tomeOpenL, M(dc, 'cloth'), { d: 2, rim: 1, lw: 2 });
      shp(dc.ctx, S.tomeOpenR, M(dc, 'cloth'), { d: 2, rim: 1, lw: 2 });
      shp(dc.ctx, S.tomeSpine, M(dc, 'gold'), { d: 1.2, rim: 0.8, lw: 1.8 });
      if (!dc.flash) {
        shp(dc.ctx, S.tomeStar, dc.m(a), { d: 1.6, rim: 1.2, lw: 1.5 });
      }
      dc.ctx.restore();
    },
  },
  baton_soleil: {
    fam: 'staff', twoHand: true, grip2: 30, tip: -168, mid: -130, slash: '#FDE047',
    draw(dc, a, t) {
      shp(dc.ctx, S.staff, M(dc, 'sunGold'), { d: 1.5, rim: 1, lw: 1.8 });
      if (!dc.flash) ink(dc.ctx, S.sunStaffRays, 2, M(dc, 'gold').l);
      shp(dc.ctx, S.sunStaffRing, M(dc, 'gold'), { d: 2, rim: 1.4, lw: 2, rule: 'evenodd' });
      if (!dc.flash) shp(dc.ctx, circ(0, -131, 7.5), dc.m(a), { d: 1.6, rim: 1.2, lw: 1.6 });
      ink(dc.ctx, P('M-3.6 -96 L3.6 -93 M-3.6 -90 L3.6 -87'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  baton_neant: {
    fam: 'staff', twoHand: true, grip2: 30, tip: -162, mid: -132, slash: '#C084FC',
    draw(dc, a, t) {
      shp(dc.ctx, S.staff, M(dc, 'voidSteel'), { d: 1.5, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.voidCrescent, M(dc, 'amethyst'), { d: 2.5, rim: 1.6, lw: 2.2 });
      if (!dc.flash) {
        const pulse = 1 + Math.sin(dc.t * 6) * 0.1;
        dc.ctx.save();
        dc.ctx.translate(5, -136);
        dc.ctx.scale(pulse, pulse);
        dc.ctx.translate(-5, 136);
        shp(dc.ctx, S.voidOrb, dc.m(a), { d: 1.8, rim: 1.4, lw: 1.6 });
        dc.ctx.restore();
      }
      ink(dc.ctx, P('M-3.6 -98 L3.6 -95 M-3.6 -92 L3.6 -89'), 1.8, dc.m(a).b);
      tierRing(dc, t);
    },
  },
  griffe_ombre: {
    fam: 'twin', tip: -68, mid: -34, slash: '#C4B5FD',
    draw(dc, a, t) {
      shp(dc.ctx, S.clawBlades, M(dc, 'steel'), { d: 2.4, rim: 1.6, lw: 2 });
      shp(dc.ctx, S.clawBase, M(dc, 'voidSteel'), { d: 2, rim: 1, lw: 1.8 });
      shp(dc.ctx, circ(0, -2, 3.4), dc.m(a), { d: 0.8, rim: 0.8, lw: 1.2 });
      tierRing(dc, t, 4);
    },
  },
  kusarigama: {
    fam: 'twin', tip: -52, mid: -34, slash: '#A7F3D0',
    draw(dc, a, t) {
      shp(dc.ctx, S.kusaBlade, M(dc, 'steel'), { d: 2.6, rim: 1.4, lw: 2.2 });
      ink(dc.ctx, S.kusaEdge, 1.2, 'rgba(255,255,255,.9)');
      shp(dc.ctx, S.kusaHandle, M(dc, 'darkwood'), { d: 1.5, lw: 1.8 });
      ink(dc.ctx, S.gripWrap, 1.5, dc.m(a).b);
      tierRing(dc, t, 6);
    },
  },
  lame_runique: {
    fam: 'heavy', twoHand: true, grip2: 20, tip: -154, mid: -72, slash: '#7DD3FC',
    draw(dc, a, t) {
      shp(dc.ctx, S.runeGreat, M(dc, 'mithril'), { d: 3.4, rim: 1.8, lw: 2.2 });
      if (!dc.flash) ink(dc.ctx, S.runeGlyphs, 2, dc.m(a).l);
      accentGrip(dc, a, true);
      shp(dc.ctx, S.runeGuard, M(dc, 'gold'), { d: 2, rim: 1.4, lw: 2 });
      shp(dc.ctx, circ(0, 30, 5.4), dc.m(a), { d: 1.8, rim: 1.2, lw: 1.8 });
      tierRing(dc, t);
    },
  },
  faux_cristal: {
    fam: 'heavy', twoHand: true, grip2: 28, tip: -132, mid: -104, slash: '#93C5FD',
    draw(dc, a, t) {
      shp(dc.ctx, S.haft, M(dc, 'voidSteel'), { d: 1.5, rim: 1, lw: 1.8 });
      shp(dc.ctx, S.crysScy, M(dc, 'frostCrystal'), { d: 3, rim: 1.8, lw: 2.2 });
      ink(dc.ctx, S.crysScyInner, 1.4, 'rgba(255,255,255,.9)');
      shp(dc.ctx, S.scyCollar, dc.m(a), { d: 1.2, rim: 1, lw: 1.6 });
      tierRing(dc, t);
    },
  },
  marteau_forge: {
    fam: 'heavy', twoHand: true, grip2: 24, tip: -104, mid: -84, slash: '#FB923C',
    draw(dc, a, t) {
      shp(dc.ctx, S.haftShort, M(dc, 'darkiron'), { d: 1.5, rim: 0.8, lw: 1.8 });
      shp(dc.ctx, S.forgeHamHead, M(dc, 'crimsonSteel'), { d: 4, rim: 2, lw: 2.4 });
      if (!dc.flash) ink(dc.ctx, S.forgeHamCracks, 2.2, M(dc, 'fire').l);
      ink(dc.ctx, P('M-3.6 16 L3.6 19 M-3.6 22 L3.6 25'), 1.6, dc.m(a).b);
      tierRing(dc, t);
    },
  },
};
/** Gantelets de Titan : dessinés sur les poings. */
export function drawTitanGauntlet(dc: DC, far: boolean) {
  const m = far ? dc.mf : dc.m;
  shp(dc.ctx, S.gauntlet, m(RAW.darkiron), { d: 3, rim: far ? 0 : 1.6, lw: 2.2 });
  ink(dc.ctx, S.gauntletPlates, 1.2, INK_SOFT);
  shp(dc.ctx, S.gauntletKnuckles, m(RAW.gold), { d: 1.5, rim: far ? 0 : 1, lw: 1.8 });
}

/* ---------- arcs (tenus dans la main éloignée) ---------- */
const BOWS = {
  arc_court: { limb: P('M-2 -4 C6 -18 6 -36 -4 -48 L-8 -46 C0 -36 0 -18 -6 -4 Z'), tipY: 48, tipX: -6, mat: 'wood' as const },
  arc_chasse: { limb: P('M-2 -4 C8 -20 10 -42 0 -58 C-4 -62 -10 -62 -12 -58 L-8 -56 C-4 -56 -2 -58 -4 -56 C2 -42 2 -20 -6 -4 Z'), tipY: 58, tipX: -10, mat: 'darkwood' as const },
  arc_composite: { limb: P('M-2 -4 C11 -20 12 -40 2 -54 C-4 -62 -12 -64 -16 -58 L-11 -54 C-6 -57 -2 -55 -2 -50 C5 -38 4 -20 -6 -4 Z'), tipY: 58, tipX: -13, mat: 'sunGold' as const },
  arc_cristal: { limb: P('M-2 -4 C12 -22 14 -44 0 -60 C-6 -64 -13 -64 -15 -58 L-10 -55 C-5 -58 -1 -56 -3 -51 C6 -38 5 -20 -6 -4 Z'), tipY: 60, tipX: -12, mat: 'frostCrystal' as const },
};
/** Arc dans la main éloignée (repère de l'arc : poignée en 0,0, branches haut et bas, ventre vers +x). */
export function drawBow(dc: DC, key: string, accent: MatRaw, pull: V2 | null) {
  const ctx = dc.ctx;
  const b = BOWS[key as keyof typeof BOWS] ?? BOWS.arc_court;
  const top = { x: b.tipX, y: -b.tipY };
  const bot = { x: b.tipX, y: b.tipY };
  const string = new Path2D();
  string.moveTo(top.x, top.y);
  if (pull) string.lineTo(pull.x, pull.y);
  string.lineTo(bot.x, bot.y);
  ink(ctx, string, 1.6, '#F4EBDA');
  ink(ctx, string, 0.6, INK);
  const wood = dc.m(RAW[b.mat]);
  shp(ctx, b.limb, wood, { d: 1.5, rim: 1, lw: 1.8 });
  ctx.save();
  ctx.scale(1, -1);
  shp(ctx, b.limb, wood, { d: 1.5, rim: 1, lw: 1.8 });
  ctx.restore();
  shp(ctx, P('M-5 -7 L3 -7 L3 7 L-5 7 Z'), dc.m(accent), { d: 1, lw: 1.6 });
  if (pull) {
    // flèche encochée
    const arrow = new Path2D();
    arrow.moveTo(pull.x, pull.y);
    arrow.lineTo(26, 0);
    ink(ctx, arrow, 3.2, INK);
    ink(ctx, arrow, 1.6, dc.m(RAW.wood).b);
    shp(ctx, P('M24 -3.6 L34 0 L24 3.6 Z'), dc.m(RAW.steel), { d: 0, lw: 1.4, wo: 0 });
  }
}

export function modelKey(weaponId: WeaponId | null | undefined): string {
  if (!weaponId) return '';
  const def = WEAPONS[weaponId];
  return def?.visualKey ?? weaponId;
}
export function modelOf(weaponId: WeaponId | null | undefined): WeaponModel | null {
  const k = modelKey(weaponId);
  return k ? MODELS[k] ?? MODELS.epee_large : null;
}
export function weaponAccent(weaponId: WeaponId | null | undefined): MatRaw {
  const c = weaponId ? WEAPONS[weaponId]?.accentColor : null;
  return rawOf(c ?? '#8D5A33');
}
export function weaponSparkle(dc: DC, weaponId: WeaponId | null | undefined, tier: number) {
  if (!weaponId || dc.flash) return;
  const r = WEAPONS[weaponId]?.rarity;
  const m = modelOf(weaponId);
  if (!m) return;
  if (r === 'legendaire' || tier >= 3) sparkleAt(dc.ctx, 4, m.tip * 0.7, sparkleSize(dc.t, 500, 9, dc.fixedSpark));
}
