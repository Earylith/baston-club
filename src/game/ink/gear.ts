// Équipement porté : armures, épaulières, gants, amulettes, boucliers.
// Chaque pièce du catalogue a sa matière et son détail ; les pièces inconnues prennent leur famille.
import { GEAR } from '../catalog';
import type { EquippedGear, GearId, OffhandKind } from '../types';
import { circ, ell, ink, INK_SOFT, MatRaw, P, shp, solid, sparkleAt, sparkleSize } from './core';
import type { DC } from './dc';
import { RAW, RawKey, rawOf } from './palette';

const mat = (k: RawKey | string): MatRaw => (k in RAW ? RAW[k as RawKey] : rawOf(k));
/** Matière d’une clé de palette ou d’une couleur. */
export const gearMat = mat;

/* ================= Pièces générées et main gauche ================= */
const METALS = new Set([
  'iron', 'darkiron', 'steel', 'bronze', 'bronzeD', 'brass', 'gold', 'silver', 'obsidian',
  'mithril', 'crimsonSteel', 'jade', 'cobalt', 'amethyst', 'voidSteel', 'sunGold', 'emeraldSteel', 'copper', 'frostCrystal', 'roseGold',
]);
const GEMS = new Set(['gemB', 'gemR', 'gemG', 'gemP', 'gemY', 'ice', 'fire', 'frostCrystal']);
export const isMetalKey = (k?: string) => !!k && METALS.has(k);
export const isGemKey = (k?: string) => !!k && GEMS.has(k);
/** Pièce générée : son modèle et les couleurs de son rang. */
export function tierLook(id: GearId | null | undefined): { model: GearId; mat?: string; trim?: string } | null {
  const g = id ? GEAR[id] : undefined;
  if (!g?.look) return null;
  return { model: g.look as GearId, mat: g.lookMat, trim: g.lookTrim };
}
/** Définition d'une pièce : la sienne, sinon celle de son modèle teinte aux couleurs de son rang. */
function tinted<D>(table: Record<string, D>, id: GearId, paint: (base: D, mat?: string, trim?: string) => D): D | undefined {
  if (table[id]) return table[id];
  const t = tierLook(id);
  if (!t || !table[t.model]) return undefined;
  return paint(table[t.model], t.mat, t.trim);
}
/** Ce que tient la main gauche (bouclier, grimoire, carquois, dague, trophée). */
export function offhandOf(id: GearId | null | undefined): OffhandKind | null {
  if (!id) return null;
  return GEAR[id]?.offhand ?? 'shield';
}
/** L’équipement tel qu’il se dessine : modèles résolus ; l’emplacement « bouclier » ne garde que bouclier et grimoire. */
export function drawnGear(g: EquippedGear | undefined): { gear: EquippedGear; offhand: OffhandKind | null; offhandId: GearId | null } {
  const src = g ?? {};
  const off = offhandOf(src.shield);
  const shield = off === 'shield' || off === 'focus' ? src.shield ?? null : null;
  return {
    gear: { helm: src.helm ?? null, shoulders: src.shoulders ?? null, armor: src.armor ?? null, gloves: src.gloves ?? null, amulet: src.amulet ?? null, shield },
    offhand: off,
    offhandId: src.shield ?? null,
  };
}
const QV = {
  tube: P('M-7.5 -26 C-7.5 -29 7.5 -29 7.5 -26 L6.5 24 C6.5 28 -6.5 28 -6.5 24 Z'),
  band: P('M-7.8 -20 L7.8 -20 L7.6 -14 L-7.6 -14 Z'),
  bandLow: P('M-7 12 L7 12 L6.9 17 L-6.9 17 Z'),
  chevron: P('M-5 -6 L0 -1 L5 -6 M-4.5 2 L0 7 L4.5 2'),
  shafts: P('M-4 -27 L-6 -40 M0.5 -28 L0.5 -44 M4.5 -27 L7 -39'),
  feathers: [
    [-6, -40, -0.15],
    [0.5, -44, 0],
    [7, -39, 0.18],
  ] as const,
  feather: P('M0 2 C-3.4 -1 -3.4 -8 0 -12 C3.4 -8 3.4 -1 0 2 Z'),
};
/** Carquois (repère : centre du carquois, ouverture vers -y). */
export function drawQuiver(dc: DC, id: GearId | null | undefined) {
  const ctx = dc.ctx;
  const g = id ? GEAR[id] : undefined;
  const body = dc.m(mat(g?.lookMat ?? 'leather'));
  const trim = dc.m(mat(g?.lookTrim && g.lookTrim !== 'fur' ? g.lookTrim : 'darkLeather'));
  const fletchKey = g?.lookTrim && g.lookTrim !== 'darkLeather' && g.lookTrim !== 'leather' ? g.lookTrim : 'plume';
  const fletch = dc.m(mat(fletchKey));
  ink(ctx, QV.shafts, 3.4);
  ink(ctx, QV.shafts, 1.6, dc.m(RAW.wood).b);
  for (const [x, y, a] of QV.feathers) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    shp(ctx, QV.feather, fletch, { d: 1, lw: 1.4, wo: 0.6 });
    ctx.restore();
  }
  shp(ctx, QV.tube, body, { d: 4, rim: 1.4, lw: 2.2 });
  shp(ctx, QV.band, trim, { d: 1, lw: 1.4, clip: QV.tube });
  shp(ctx, QV.bandLow, trim, { d: 1, lw: 1.4, clip: QV.tube });
  if (!dc.flash && g && g.rarity !== 'commun') {
    ink(ctx, QV.chevron, 1.4, trim.l);
  }
  if (isLegend(id)) sparkle(dc, 6, -36, 7, 1800);
}
const TR = {
  cord: P('M0 -4 L0 8'),
  skull: P('M-8.5 14 C-8.5 5.5 8.5 5.5 8.5 14 C8.5 19 6.5 21 4.5 22 L4.5 26.5 L-4.5 26.5 L-4.5 22 C-6.5 21 -8.5 19 -8.5 14 Z'),
  holes: P('M-5.4 13.4 C-5.4 11.2 -2 11.2 -2 13.4 C-2 15.8 -5.4 15.8 -5.4 13.4 Z M2 13.4 C2 11.2 5.4 11.2 5.4 13.4 C5.4 15.8 2 15.8 2 13.4 Z M-1.2 17.6 L0 19.6 L1.2 17.6 Z'),
  eyesOnly: P('M-5.4 13.4 C-5.4 11.2 -2 11.2 -2 13.4 C-2 15.8 -5.4 15.8 -5.4 13.4 Z M2 13.4 C2 11.2 5.4 11.2 5.4 13.4 C5.4 15.8 2 15.8 2 13.4 Z'),
  browMark: P('M-3.5 9.2 L0 11.4 L3.5 9.2'),
  teeth: P('M-2.4 22.4 L-2.4 26 M0 22.4 L0 26 M2.4 22.4 L2.4 26'),
  horns: P('M-7 9 C-13 7 -16.5 2 -15.5 -4 C-12.5 1 -9 3 -5 6 Z M7 9 C13 7 16.5 2 15.5 -4 C12.5 1 9 3 5 6 Z'),
};
/** Trophée du berserker : crâne cornu pendu à la ceinture (repère : point d’attache). */
export function drawTrophy(dc: DC, id: GearId | null | undefined) {
  const ctx = dc.ctx;
  const g = id ? GEAR[id] : undefined;
  const trimKey = g?.lookTrim ?? 'bone';
  const horn = dc.m(mat(trimKey === 'fur' || trimKey === 'leather' || trimKey === 'darkLeather' ? 'bone' : trimKey));
  const skullMat = g?.lookMat && (g.lookMat === 'obsidian' || g.lookMat === 'crimsonSteel' || g.lookMat === 'sunGold')
    ? dc.m(mat(g.lookMat))
    : dc.m(RAW.bone);
  ink(ctx, TR.cord, 3.2);
  ink(ctx, TR.cord, 1.6, dc.m(mat(g?.lookMat ?? 'leather')).b);
  shp(ctx, TR.horns, horn, { d: 1.5, rim: 0.8, lw: 1.6 });
  shp(ctx, TR.skull, skullMat, { d: 3, rim: 1.2, lw: 1.8 });
  solid(ctx, TR.holes, '#2A1810');
  if (!dc.flash && g && (g.rarity === 'epique' || g.rarity === 'legendaire' || g.rarity === 'rare')) {
    solid(ctx, TR.eyesOnly, g.rarity === 'legendaire' ? '#FACC15' : g.rarity === 'epique' ? '#F97316' : '#38BDF8');
    ink(ctx, TR.browMark, 1.3, horn.l);
  }
  ink(ctx, TR.teeth, 1, 'rgba(42,24,16,.7)');
  if (isLegend(id)) sparkle(dc, 8, 6, 7, 900);
}
/** Couleur d’accent d’une pièce (dague de main gauche). */
export function gearAccent(id: GearId | null | undefined): MatRaw {
  const g = id ? GEAR[id] : undefined;
  return mat(g?.lookTrim ?? g?.accentColor ?? 'iron');
}
function sparkle(dc: DC, x: number, y: number, size: number, phase: number) {
  if (dc.flash) return;
  sparkleAt(dc.ctx, x, y, sparkleSize(dc.t, phase, size, dc.fixedSpark));
}
export const isLegend = (id?: GearId | null) => !!id && GEAR[id]?.rarity === 'legendaire';

/* ================= Armures ================= */
const A = {
  cuirass: P('M-20 6 C-22 -10 -26 -28 -27.5 -42 C-28.5 -53 -22.5 -61.5 -12.5 -64.5 L-4 -66.5 C1 -60 12 -60 18 -66.5 C29 -65.5 36.5 -59 37.5 -48 C38.5 -38 34.5 -30 31.5 -24 C28.5 -18 27.5 -8 26.5 6 Z'),
  muscles: P('M8 -48 C13 -43 22 -43 30 -47 M18.5 -44 L19 -12 M10 -33 C13 -31 17 -31 20 -33 M21 -33 C24 -31 27 -31 29 -33 M10 -21 C13 -19 17 -19 20 -21 M21 -21 C24 -19 26 -19 28 -21'),
  neckTrim: P('M-4 -66.5 C1 -60 12 -60 18 -66.5 L19.5 -62 C12 -55 1 -55 -5.5 -62 Z'),
  waistTrim: P('M-20.6 6 L26.6 6 L27 0 L-21 0 Z'),
  segTop: P('M-15 -64 L19 -66.5 L23 -57 L-18 -55 Z'),
  segLines: P('M-27 -44 C-2 -38 22 -38 37 -44 M-25 -32 C0 -26 22 -26 35 -32 M-23 -20 C0 -14 22 -14 32 -20 M-21 -8 C0 -2 22 -2 29 -8'),
  laces: P('M13 -56 L21 -51 M21 -56 L13 -51 M14 -46 L22 -41 M22 -46 L14 -41 M15 -36 L23 -31 M23 -36 L15 -31'),
  stitch: P('M-19 -3 L26 -3 M-24 -40 C-22 -50 -16 -58 -8 -61'),
  harness: P('M-21 -57 L-11 -65 L31 -13 L25 -3 Z M31 -60 L37 -53 L-10 -4 L-17 -10 Z'),
  ring: circ(9, -33, 4.2),
  ringIn: circ(9, -33, 2.2),
  robeCollar: P('M-10 -64 L-1 -66 L7 -53 L16 -66 L22 -64.4 L7 -42 Z'),
  robeOpen: P('M7 -42 L9 6'),
  sunDisc: circ(10, -35, 8),
  sunRays: P('M10 -47 L10 -45 M10 -25 L10 -23 M-2 -35 L0 -35 M20 -35 L22 -35 M1.5 -43.5 L3 -42 M17 -28 L18.5 -26.5 M1.5 -26.5 L3 -28 M17 -42 L18.5 -43.5'),
  wingL: P('M8 -40 C2 -46 -6 -48 -14 -46 C-8 -42 -4 -40 0 -36 C-6 -36 -10 -34 -14 -30 C-6 -30 2 -32 8 -36 Z'),
  wingR: P('M14 -40 C20 -46 28 -48 34 -46 C30 -42 26 -40 24 -36 C28 -36 32 -34 34 -30 C28 -30 20 -32 14 -36 Z'),
  ridges: P('M-22 -44 C-4 -50 18 -50 34 -46 M-20 -30 C-2 -36 18 -36 32 -32 M-18 -16 C0 -22 18 -22 29 -18 M6 -60 L10 4'),
  gemBig: P('M10 -42 L16 -35 L10 -27 L4 -35 Z'),
  scales: (() => {
    const p = new Path2D();
    for (let y = -52; y <= -8; y += 9) {
      const off = ((y + 52) / 9) % 2 ? 5 : 0;
      for (let x = -22 + off; x <= 32; x += 10) {
        p.moveTo(x - 4.8, y);
        p.quadraticCurveTo(x, y + 6.5, x + 4.8, y);
      }
    }
    return p;
  })(),
  runes: P('M4 -54 L14 -48 L4 -42 M9 -54 L9 -36 M-8 -36 L-2 -28 L-8 -20 M20 -34 L25 -26 L20 -18 M5 -22 L12 -14 L5 -6'),
  lamellarCords: P('M-16 -46 L-16 -40 M-2 -44 L-2 -38 M12 -44 L12 -38 M26 -46 L26 -40 M-14 -34 L-14 -28 M0 -32 L0 -26 M14 -32 L14 -26 M24 -34 L24 -28 M-12 -22 L-12 -16 M2 -20 L2 -14 M16 -20 L16 -14'),
  cosmosArc: P('M-4 -36 C2 -48 18 -48 24 -36 C18 -24 2 -24 -4 -36 Z M10 -50 L10 -22 M-4 -36 L24 -36'),
  chainLinks: P('M-16 -56 L22 -10 M24 -56 L-12 -10 M-10 -50 L-4 -46 M2 -36 L8 -32 M14 -22 L20 -18 M18 -50 L12 -46 M6 -36 L0 -32 M-6 -22 L-12 -18'),
  wolfStrap: P('M-18 -60 L-8 -64 L26 -6 L18 2 Z'),
  wolfBuckle: P('M4 -38 L14 -38 L14 -28 L4 -28 Z'),
};
const FUR_COLLAR = (() => {
  const p = new Path2D();
  p.moveTo(-26, -56);
  p.bezierCurveTo(-24, -68, -8, -74, 8, -74);
  p.bezierCurveTo(22, -74, 33, -68, 36, -58);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = 36 - t * 62;
    const y = -58 + Math.sin(t * Math.PI) * 9 + (i % 2 ? 5 : -1);
    pts.push([x, y]);
  }
  for (const [x, y] of pts) p.lineTo(x, y);
  p.closePath();
  return p;
})();
const MAIL = (() => {
  const p = new Path2D();
  let row = 0;
  for (let y = -60; y <= 6; y += 6, row++) {
    for (let x = -30 + (row % 2) * 3.5; x <= 40; x += 7) {
      p.moveTo(x - 3.5, y);
      p.quadraticCurveTo(x, y + 4.4, x + 3.5, y);
    }
  }
  return p;
})();
const STUDS = (() => {
  const out: Path2D[] = [];
  for (let y = -50; y <= -6; y += 11) for (let x = -16; x <= 30; x += 11) out.push(circ(x + (((y / 11) | 0) % 2) * 5, y, 1.9));
  return out;
})();
const STARS = [[-12, -44, 2.6], [4, -24, 2], [22, -50, 2.4], [-6, -12, 2.2], [26, -20, 1.8], [12, -8, 2.2]].map(([x, y, r]) => {
  const p = new Path2D();
  p.moveTo(x, y - r * 1.6);
  p.quadraticCurveTo(x, y, x + r, y);
  p.quadraticCurveTo(x, y, x, y + r * 1.6);
  p.quadraticCurveTo(x, y, x - r, y);
  p.quadraticCurveTo(x, y, x, y - r * 1.6);
  return p;
});
type ArmorFam = 'plate' | 'segment' | 'mail' | 'studded' | 'leather' | 'harness' | 'robe' | 'coat';
type ArmorDetail =
  | 'laurel' | 'sun' | 'wings' | 'gem' | 'ridges' | 'stars' | 'flames' | 'tatters' | 'fur' | 'laces' | 'ring'
  | 'scales' | 'runes' | 'wolfPelt' | 'lamellar' | 'cosmos' | 'chains' | 'none';
interface ArmorDef {
  fam: ArmorFam;
  mat: string;
  trim: string;
  detail?: ArmorDetail;
  /** manches en tissu (robes, manteaux) */
  sleeve?: boolean;
  /** jupe longue jusqu'aux genoux */
  skirt?: boolean;
  cape?: string;
}
export const ARMORS: Record<string, ArmorDef> = {
  armure_olympe: { fam: 'plate', mat: 'gold', trim: 'gemB', detail: 'laurel', cape: '#2E5FB8' },
  armure_pantheon: { fam: 'plate', mat: 'gold', trim: 'white', detail: 'sun', cape: '#E9DFC9' },
  armure_valkyrie: { fam: 'plate', mat: 'silver', trim: 'ribbon', detail: 'wings', cape: '#3F72D4' },
  plastron_azur: { fam: 'plate', mat: '#4D8DC4', trim: 'silver', detail: 'none' },
  plastron_colosse: { fam: 'plate', mat: 'darkiron', trim: 'gold', detail: 'gem', cape: '#8F2119' },
  carapace_obsidienne: { fam: 'plate', mat: 'obsidian', trim: 'gemP', detail: 'ridges', cape: '#3A2A55' },
  brigandine_fer: { fam: 'studded', mat: '#2F7D4E', trim: 'iron', detail: 'none' },
  cuirasse_cloutee: { fam: 'studded', mat: 'leather', trim: 'iron', detail: 'none' },
  cotte_argent: { fam: 'mail', mat: 'silver', trim: 'leather', detail: 'none' },
  lorica_gladiateur: { fam: 'segment', mat: 'iron', trim: 'brass', detail: 'none' },
  tunique_brousse: { fam: 'leather', mat: '#6E7F3A', trim: 'leather', detail: 'laces' },
  tunique_nuit: { fam: 'leather', mat: '#2E2B3C', trim: 'silver', detail: 'laces' },
  justaucorps_chasseur: { fam: 'leather', mat: '#7A4E2C', trim: 'fur', detail: 'fur' },
  harnais_berserker: { fam: 'harness', mat: 'darkLeather', trim: 'fur', detail: 'fur' },
  robe_archimage: { fam: 'robe', mat: '#EDE6D8', trim: 'gold', detail: 'none', sleeve: true, skirt: true, cape: '#6B3FA0' },
  robe_etoiles: { fam: 'robe', mat: '#2B3566', trim: 'silver', detail: 'stars', sleeve: true, skirt: true },
  manteau_pyro: { fam: 'coat', mat: '#B8402A', trim: '#F2A03A', detail: 'flames', sleeve: true, skirt: true, cape: '#7C2416' },
  manteau_spectre: { fam: 'coat', mat: '#3A3A46', trim: 'shadowCloth', detail: 'tatters', sleeve: true, skirt: true, cape: '#26252F' },
  // Nouveaux skins d'armures (6 styles inédits avec motifs dédiés)
  armure_dragon: { fam: 'plate', mat: 'crimsonSteel', trim: 'sunGold', detail: 'scales', cape: '#7F1D1D' },
  cuirasse_runique: { fam: 'plate', mat: 'cobalt', trim: 'mithril', detail: 'runes', cape: '#1E3A8A' },
  tunique_loup: { fam: 'leather', mat: 'emeraldSteel', trim: 'furWhite', detail: 'wolfPelt', cape: '#1E3F2B' },
  veste_oni: { fam: 'segment', mat: 'voidSteel', trim: 'crimsonSteel', detail: 'lamellar', cape: '#3B0F26' },
  robe_cosmos: { fam: 'robe', mat: 'voidSteel', trim: 'sunGold', detail: 'cosmos', sleeve: true, skirt: true, cape: '#3B1D6A' },
  harnais_titan: { fam: 'harness', mat: 'crimsonSteel', trim: 'sunGold', detail: 'chains', cape: '#5C1814' },
};
export function armorFor(id: GearId | null | undefined): ArmorDef | null {
  if (!id) return null;
  const own = tinted(ARMORS, id, (b, m, t) => ({ ...b, mat: m ?? b.mat, trim: t ?? b.trim }));
  if (own) return own;
  const s = String(id);
  const g = GEAR[id];
  const col = g?.accentColor ?? '#8C959F';
  if (/robe|archimage|toge|stole|myst|astral|arcan/.test(s)) return { fam: 'robe', mat: col, trim: 'gold', sleeve: true, skirt: true };
  if (/manteau|cape/.test(s)) return { fam: 'coat', mat: col, trim: 'leather', sleeve: true, skirt: true };
  if (/harnais|peau|berserker|fureur|sang|buffle|rage/.test(s)) return { fam: 'harness', mat: 'darkLeather', trim: 'fur', detail: 'fur' };
  if (/tunique|cuir|justaucorps|veste|ombre|eclaireur|pisteur|traqueur|chasseur|rodeur|assassin|nuit|foret/.test(s)) return { fam: 'leather', mat: 'leather', trim: 'leather', detail: 'laces' };
  return { fam: 'plate', mat: g?.rarity === 'legendaire' ? 'gold' : 'iron', trim: 'brass' };
}
/** L'armure remplace le haut de la tenue. Repère du buste. */
export function drawArmorTorso(dc: DC, id: GearId) {
  const def = armorFor(id);
  if (!def) return;
  const ctx = dc.ctx;
  const body = dc.m(mat(def.mat));
  const trim = dc.m(mat(def.trim));
  switch (def.fam) {
    case 'plate':
      shp(ctx, A.cuirass, body, { d: 7, rim: 2.2, lw: 2.4 });
      ink(ctx, A.muscles, 1.3, INK_SOFT);
      shp(ctx, A.neckTrim, trim, { d: 1.2, rim: 0.8, lw: 1.6, clip: A.cuirass });
      shp(ctx, A.waistTrim, trim, { d: 1, lw: 1.6, clip: A.cuirass });
      break;
    case 'segment':
      shp(ctx, A.cuirass, body, { d: 7, rim: 2, lw: 2.4 });
      ink(ctx, A.segLines, 1.6);
      shp(ctx, A.segTop, body, { d: 2, rim: 1.2, lw: 1.8 });
      if (!dc.flash) for (const x of [-4, 14]) shp(ctx, circ(x, -38, 1.9), trim, { d: 0, rim: 0.6, lw: 1 });
      break;
    case 'mail':
      shp(ctx, A.cuirass, body, { d: 7, rim: 2, lw: 2.4 });
      ctx.save();
      ctx.clip(A.cuirass);
      ink(ctx, MAIL, 1, 'rgba(42,24,16,.45)');
      ctx.restore();
      shp(ctx, A.waistTrim, trim, { d: 1, lw: 1.6, clip: A.cuirass });
      break;
    case 'studded':
      shp(ctx, A.cuirass, body, { d: 7, rim: 1.8, lw: 2.4 });
      ink(ctx, A.stitch, 1.1, INK_SOFT);
      if (!dc.flash) for (const s of STUDS) shp(ctx, s, trim, { d: 0, rim: 0.7, lw: 1, wo: 0 });
      shp(ctx, A.waistTrim, dc.m(RAW.darkLeather), { d: 1, lw: 1.6, clip: A.cuirass });
      break;
    case 'leather':
      shp(ctx, A.cuirass, body, { d: 7, rim: 1.6, lw: 2.4 });
      ink(ctx, A.stitch, 1.1, INK_SOFT);
      ink(ctx, A.laces, 1.4, def.trim === 'silver' ? dc.m(RAW.silver).b : 'rgba(42,24,16,.85)');
      if (def.detail === 'fur') shp(ctx, FUR_COLLAR, dc.m(RAW.fur), { d: 3, rim: 1.2, lw: 2 });
      break;
    case 'harness':
      shp(ctx, A.cuirass, dc.m(dc.look.skin), { d: 7, rim: 1.8, lw: 2.4 });
      shp(ctx, A.harness, body, { d: 2.5, lw: 1.8, clip: A.cuirass });
      if (!dc.flash) {
        shp(ctx, A.ring, dc.m(RAW.iron), { d: 1.2, rim: 0.8, lw: 1.4 });
        solid(ctx, A.ringIn, body.s);
      }
      shp(ctx, FUR_COLLAR, dc.m(RAW.furDark), { d: 3, rim: 1.2, lw: 2.2 });
      break;
    case 'robe':
    case 'coat':
      shp(ctx, A.cuirass, body, { d: 7, rim: 1.8, lw: 2.4 });
      shp(ctx, A.robeCollar, trim, { d: 1.2, rim: 0.8, lw: 1.6, clip: A.cuirass });
      if (def.fam === 'coat') ink(ctx, A.robeOpen, 1.4);
      break;
  }
  if (dc.flash) return;
  switch (def.detail) {
    case 'laurel':
      for (let i = 0; i < 5; i++) {
        const x = -2 + i * 4.6;
        const y = -60 + Math.abs(i - 2) * 1.6;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.6 + i * 0.3);
        shp(ctx, P('M0 0 C-2 -2 -6 -2 -8 0 C-6 2 -2 2 0 0 Z'), dc.m(RAW.gold), { d: 0.8, lw: 0.9, wo: 0 });
        ctx.restore();
      }
      sparkle(dc, 28, -50, 8, 600);
      break;
    case 'sun':
      shp(ctx, A.sunDisc, dc.m(RAW.gold), { d: 1.6, rim: 1, lw: 1.8 });
      ink(ctx, A.sunRays, 1.8, dc.m(RAW.gold).s);
      sparkle(dc, 14, -40, 8, 1500);
      break;
    case 'wings':
      shp(ctx, A.wingL, dc.m(RAW.white), { d: 1.4, rim: 0.8, lw: 1.4 });
      shp(ctx, A.wingR, dc.m(RAW.white), { d: 1.4, rim: 0.8, lw: 1.4 });
      break;
    case 'gem':
      shp(ctx, A.gemBig, isGemKey(def.trim) ? trim : dc.m(RAW.gemR), { d: 1.4, rim: 1, lw: 1.6 });
      sparkle(dc, 14, -40, 8, 300);
      break;
    case 'ridges':
      ink(ctx, A.ridges, 1.6, trim.b);
      break;
    case 'stars':
      for (const s of STARS) shp(ctx, s, dc.m(RAW.gemY), { d: 0, lw: 1, wo: 0 });
      break;
    case 'scales':
      ctx.save();
      ctx.clip(A.cuirass);
      ink(ctx, A.scales, 1.4, trim.b);
      ctx.restore();
      shp(ctx, A.gemBig, trim, { d: 1.4, rim: 1, lw: 1.6 });
      sparkle(dc, 14, -40, 7, 450);
      break;
    case 'runes':
      ink(ctx, A.runes, 2.0, trim.l);
      ink(ctx, A.runes, 1.0, '#FFFFFF');
      sparkle(dc, 12, -46, 7, 1100);
      break;
    case 'wolfPelt':
      shp(ctx, A.wolfStrap, dc.m(RAW.darkLeather), { d: 2, lw: 1.6, clip: A.cuirass });
      shp(ctx, A.wolfBuckle, trim, { d: 1, rim: 0.8, lw: 1.4 });
      shp(ctx, FUR_COLLAR, def.trim === 'furWhite' || def.trim === 'fur' ? trim : dc.m(RAW.furWhite), { d: 3, rim: 1.4, lw: 2.2 });
      break;
    case 'lamellar':
      ink(ctx, A.lamellarCords, 2.0, trim.b);
      shp(ctx, A.gemBig, trim, { d: 1.2, rim: 0.8, lw: 1.5 });
      break;
    case 'cosmos':
      ink(ctx, A.cosmosArc, 1.6, trim.l);
      for (const s of STARS) shp(ctx, s, trim, { d: 0, lw: 1, wo: 0 });
      sparkle(dc, 10, -36, 8, 900);
      break;
    case 'chains':
      ink(ctx, A.chainLinks, 3.2, '#2A1810');
      ink(ctx, A.chainLinks, 1.7, trim.b);
      shp(ctx, A.gemBig, trim, { d: 1.4, rim: 1, lw: 1.6 });
      sparkle(dc, 10, -35, 7, 650);
      break;
  }
}
/** Ce que l'armure change ailleurs sur le corps. */
export function armorExtras(id: GearId | null | undefined) {
  const def = armorFor(id);
  return {
    sleeve: def?.sleeve ? mat(def.mat) : null,
    skirt: def?.skirt ? mat(def.mat) : null,
    skirtTrim: def?.skirt ? mat(def.trim) : null,
    detail: def?.detail ?? 'none',
    cape: def?.cape ? rawOf(def.cape) : null,
    capeTrim: def?.cape ? mat(def.trim) : null,
    plate: def ? def.fam === 'plate' || def.fam === 'segment' || def.fam === 'mail' : false,
  };
}
/** Bordure de la jupe des robes et manteaux (repère du bassin). */
export function drawSkirtTrim(dc: DC, id: GearId) {
  const def = armorFor(id);
  if (!def?.skirt || dc.flash) return;
  const ctx = dc.ctx;
  const hem = P('M-30 42 C-6 46 20 46 38 42 L38 48 C20 52 -6 52 -30 48 Z');
  const skirt = P('M-24 -4 L28 -4 C33 12 36 30 38 48 C20 52 -6 52 -30 48 C-30 30 -28 12 -24 -4 Z');
  if (def.detail === 'flames') {
    const f = new Path2D();
    f.moveTo(-31, 50);
    for (let i = 0; i <= 10; i++) {
      const x = -30 + i * 6.8;
      f.lineTo(x + 3.4, 34 + (i % 2 ? 4 : -2));
      f.lineTo(x + 6.8, 46);
    }
    f.lineTo(39, 54);
    f.closePath();
    shp(ctx, f, dc.m(mat(def.trim)), { d: 1.5, lw: 1.6, clip: skirt });
    return;
  }
  if (def.detail === 'tatters') {
    // bas effiloché : entailles sombres et trait déchiré
    const f = new Path2D();
    for (let i = 0; i < 9; i++) {
      const x = -28 + i * 7.6;
      f.moveTo(x, 53);
      f.lineTo(x + 3.8, 41 + (i % 3) * 2);
      f.lineTo(x + 7.6, 53);
    }
    ctx.save();
    ctx.clip(skirt);
    ctx.fillStyle = dc.m(mat(def.mat)).s;
    ctx.fill(f);
    ink(ctx, f, 1.2, INK_SOFT);
    ctx.restore();
    return;
  }
  shp(ctx, hem, dc.m(mat(def.trim)), { d: 1, lw: 1.4, clip: skirt });
}

/* ================= Épaulières ================= */
const SH = {
  dome: P('M-15 -4 C-16 -15 -6 -21 4 -20 C14 -19 19 -12 18 -2 C17 6 12 10 5 11 L-9 11 C-14 8 -15 3 -15 -4 Z'),
  domeLine: P('M-11 -8 C-4 -14 6 -15 14 -10'),
  lame: P('M-14 8 C-6 12 8 12 16 8 L15 15 C7 19 -5 19 -13 15 Z'),
  lame2: P('M-12 14 C-5 18 7 18 14 14 L13 20 C6 24 -4 24 -11 20 Z'),
  pad: P('M-14 -6 C-14 -16 -4 -20 5 -19 C13 -18 17 -11 16 -3 C15 4 11 8 5 9 L-9 9 C-13 6 -14 1 -14 -6 Z'),
  padStitch: P('M-10 -6 C-6 -12 4 -14 12 -8 M-12 2 L13 2'),
  spikes: P('M-9 -16 L-13 -31 L-3 -19 Z M1 -20 L1 -37 L8 -19 Z M11 -16 L18 -30 L17 -11 Z'),
  skull: P('M-12 -8 C-14 -20 -4 -25 6 -24 C16 -23 20 -15 18 -6 C17 0 14 2 12 2 L12 8 L-6 8 L-6 2 C-10 1 -12 -2 -12 -8 Z'),
  skullEyes: P('M-4 -12 C-6 -8 -2 -5 1 -8 C2 -11 -1 -14 -4 -12 Z M7 -12 C5 -8 9 -5 12 -8 C13 -11 10 -14 7 -12 Z'),
  skullTeeth: P('M-4 4 L-4 8 M0 4 L0 8 M4 4 L4 8 M8 4 L8 8'),
  feather: P('M0 0 C-5 -10 -6 -24 -2 -36 C3 -24 5 -10 0 0 Z'),
  featherRib: P('M0 -2 L-2 -32'),
  mantle: P('M-17 -8 C-15 -19 0 -23 10 -21 C19 -19 23 -11 21 0 L23 15 L13 11 L7 17 L1 11 L-7 17 L-11 9 C-16 5 -18 -2 -17 -8 Z'),
  runes: P('M-6 -10 L-6 -2 M-9 -7 L-3 -5 M6 -12 L4 -4 L9 -6 M12 2 L14 8'),
  leafP: P('M0 0 C-3 -3 -9 -3 -12 0 C-9 3 -3 3 0 0 Z'),
  crestRidge: P('M-8 -19 C-4 -26 6 -27 12 -20 L10 -17 C4 -22 -2 -22 -6 -16 Z'),
  rivets: [circ(-9, 4, 1.5), circ(0, 6, 1.5), circ(9, 4, 1.5)],
};
type ShFam = 'plate' | 'pad' | 'skull' | 'wing' | 'mantle' | 'leaf';
interface ShDef {
  fam: ShFam;
  mat: string;
  trim?: string;
  spikes?: boolean;
  lames?: number;
  ridge?: boolean;
  laurel?: boolean;
}
const SHOULDERS: Record<string, ShDef> = {
  epaulieres_cuir: { fam: 'pad', mat: 'leather' },
  epaulieres_ombre: { fam: 'pad', mat: 'shadowCloth' },
  epaulieres_fantome: { fam: 'skull', mat: 'bone', trim: 'obsidian' },
  epaulieres_crane: { fam: 'skull', mat: 'bone', trim: 'darkLeather' },
  epaulieres_feuillage: { fam: 'leaf', mat: 'leather' },
  epaulieres_faucon: { fam: 'wing', mat: '#8A6542', trim: 'leather' },
  epaulieres_olympe: { fam: 'wing', mat: 'gold', trim: 'gold' },
  epaulieres_runes: { fam: 'mantle', mat: '#3F4E8C', trim: 'gemB' },
  epaulieres_archimage: { fam: 'mantle', mat: '#6B3FA0', trim: 'gold' },
  epaulieres_bronze: { fam: 'plate', mat: 'silver', lames: 1 },
  epaulieres_legion: { fam: 'plate', mat: 'iron', lames: 2 },
  epaulieres_centurion: { fam: 'plate', mat: 'bronze', lames: 1, ridge: true },
  epaulieres_titan: { fam: 'plate', mat: 'gold', lames: 2 },
  epaulieres_warlord: { fam: 'plate', mat: 'darkiron', lames: 1, spikes: true },
  epaulieres_immortel: { fam: 'plate', mat: 'gold', lames: 2, laurel: true },
  // Nouveaux skins d'épaulières
  epaulieres_dragon: { fam: 'plate', mat: 'crimsonSteel', trim: 'sunGold', lames: 2, spikes: true },
  epaulieres_soleil: { fam: 'wing', mat: 'sunGold', trim: 'gemR' },
  epaulieres_oni: { fam: 'plate', mat: 'voidSteel', trim: 'crimsonSteel', lames: 2, ridge: true },
  epaulieres_cosmos: { fam: 'mantle', mat: 'amethyst', trim: 'sunGold' },
};
function shoulderFor(id: GearId): ShDef {
  const own = tinted(SHOULDERS, id, (b, m, t) => (b.fam === 'skull' ? { ...b, trim: m ?? b.trim } : { ...b, mat: m ?? b.mat, trim: t ?? b.trim }));
  if (own) return own;
  const g = GEAR[id];
  return { fam: 'plate', mat: g?.rarity === 'legendaire' ? 'gold' : 'iron', lames: 1 };
}
/** Épaulière, pivot à l'épaule. */
export function drawPauldron(dc: DC, id: GearId, far: boolean) {
  const def = shoulderFor(id);
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  const body = m(mat(def.mat));
  const rim = far ? 0 : 1.6;
  switch (def.fam) {
    case 'plate':
      if ((def.lames ?? 0) >= 2) shp(ctx, SH.lame2, body, { d: 2, rim, lw: 2 });
      if ((def.lames ?? 0) >= 1) shp(ctx, SH.lame, body, { d: 2, rim, lw: 2 });
      if (def.spikes) shp(ctx, SH.spikes, m(RAW.iron), { d: 2, rim, lw: 1.8 });
      shp(ctx, SH.dome, body, { d: 4, rim: far ? 0 : 2, lw: 2.2 });
      ink(ctx, SH.domeLine, 1.1, INK_SOFT);
      if (def.ridge) shp(ctx, SH.crestRidge, m(RAW.plume), { d: 1, lw: 1.4 });
      if (!dc.flash) for (const r of SH.rivets) shp(ctx, r, body, { d: 0, rim: 0.6, lw: 0.9, wo: 0 });
      if (def.laurel && !dc.flash) for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(-8 + i * 6, -14 + Math.abs(i - 1.5) * 2);
        ctx.rotate(-0.5 + i * 0.3);
        shp(ctx, SH.leafP, m(RAW.gold), { d: 0.8, lw: 0.9, wo: 0 });
        ctx.restore();
      }
      if (isLegend(id) && !far) sparkle(dc, 10, -14, 7, 800);
      break;
    case 'pad':
      shp(ctx, SH.pad, body, { d: 3, rim, lw: 2 });
      ink(ctx, SH.padStitch, 1, INK_SOFT);
      break;
    case 'leaf':
      shp(ctx, SH.pad, body, { d: 3, rim, lw: 2 });
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(-10 + i * 7, -12 + (i % 2) * 6);
        ctx.rotate(-0.8 + i * 0.4);
        shp(ctx, SH.leafP, m(RAW.hood), { d: 1, lw: 1.1, wo: 0 });
        ctx.restore();
      }
      break;
    case 'skull':
      shp(ctx, SH.pad, m(mat(def.trim ?? 'darkLeather')), { d: 3, rim, lw: 2 });
      shp(ctx, SH.skull, body, { d: 2.5, rim, lw: 1.8 });
      solid(ctx, SH.skullEyes, '#2A1810');
      ink(ctx, SH.skullTeeth, 1.1);
      break;
    case 'wing':
      for (const a of [-1.1, -0.75, -0.4]) {
        ctx.save();
        ctx.translate(-4, -8);
        ctx.rotate(a);
        shp(ctx, SH.feather, body, { d: 2, rim: far ? 0 : 1, lw: 1.6 });
        ink(ctx, SH.featherRib, 1, INK_SOFT);
        ctx.restore();
      }
      shp(ctx, SH.pad, m(mat(def.trim ?? 'leather')), { d: 3, rim, lw: 2 });
      if (isLegend(id) && !far) sparkle(dc, -12, -30, 7, 1700);
      break;
    case 'mantle':
      shp(ctx, SH.mantle, body, { d: 3, rim, lw: 2 });
      if (!dc.flash) ink(ctx, SH.runes, 1.4, m(mat(def.trim ?? 'gold')).b);
      break;
  }
}

/* ================= Gants ================= */
const GL = {
  cuff: P('M-9.6 14 L8.6 14 L7.8 34 L-7.6 34 Z'),
  flare: P('M-12 11 L11 11 L8.4 34 L-7.4 34 Z'),
  cuffLine: P('M-9 18 L8.4 18'),
  hand: P('M-8.8 0.2 C-8.8 -2.8 8.8 -2.8 9.8 0.2 L10.8 12.4 C10.8 18.8 -8.8 18.8 -9.8 12.4 Z'),
  knuckles: P('M-8 11 L10 11 L10.4 16 C6 19 -4 19 -8.6 16 Z'),
  plates: P('M-8 4 L9.6 4 M-8.4 8 L10 8'),
  spikes: P('M-6 16.5 L-7.4 24 L-2.2 17.6 Z M0.8 17.8 L0.8 26 L4.6 17.8 Z M7 16.6 L9.6 23 L9.6 14.6 Z'),
  wraps: P('M-9 17 L8 19 M-8.6 22 L7.6 24 M-8 27 L7 29 M-8.4 3 L9.2 3 M-8.8 9 L9.8 9'),
  scales: P('M-6 22 Q-4 25 -2 22 M0 22 Q2 25 4 22 M-4 27 Q-2 30 0 27 M2 27 Q4 30 6 27'),
};
type GlFam = 'wrap' | 'leather' | 'mitt' | 'plate' | 'cestus';
interface GlDef {
  fam: GlFam;
  mat: string;
  trim?: string;
  spikes?: boolean;
  scales?: boolean;
}
const GLOVES: Record<string, GlDef> = {
  gants_fosse: { fam: 'wrap', mat: 'cloth' },
  gants_archer: { fam: 'leather', mat: 'leather' },
  gants_vipere: { fam: 'leather', mat: '#4F7A3A', trim: 'darkLeather' },
  gants_lynx: { fam: 'leather', mat: '#B98A4A', trim: 'darkLeather' },
  gants_nuit: { fam: 'leather', mat: '#2E2B3C', trim: 'silver', spikes: true },
  gants_arcanes: { fam: 'mitt', mat: '#3F4E8C', trim: 'gemB' },
  gants_nebuleuse: { fam: 'mitt', mat: '#4B2F6E', trim: 'gemP' },
  gantelets_gladiateur: { fam: 'cestus', mat: 'leather', trim: 'bronze' },
  gantelets_fureur: { fam: 'plate', mat: 'iron', trim: 'darkLeather', spikes: true },
  gantelets_sang: { fam: 'plate', mat: '#8E2A22', trim: 'darkiron', spikes: true },
  gantelets_acier: { fam: 'plate', mat: 'steel', trim: 'darkLeather' },
  gantelets_imperiaux: { fam: 'plate', mat: 'bronze', trim: 'gemR' },
  gantelets_dragon: { fam: 'plate', mat: '#B8322A', trim: 'gold', scales: true },
  gantelets_celestes: { fam: 'plate', mat: 'silver', trim: 'gemB' },
  gantelets_olympe: { fam: 'plate', mat: 'gold', trim: 'gemR' },
  // Nouveaux skins de gants
  gantelets_mithril: { fam: 'plate', mat: 'mithril', trim: 'gemB', scales: true },
  gantelets_oni: { fam: 'plate', mat: 'voidSteel', trim: 'gemP', spikes: true },
  gants_cosmos: { fam: 'mitt', mat: 'amethyst', trim: 'gemY' },
};
function gloveFor(id: GearId): GlDef {
  return tinted(GLOVES, id, (b, m, t) => ({ ...b, mat: m ?? b.mat, trim: t ?? b.trim })) ?? { fam: 'plate', mat: GEAR[id]?.rarity === 'legendaire' ? 'gold' : 'iron' };
}
/** Manchette du gant (repère de l'avant-bras). */
export function drawGloveCuff(dc: DC, id: GearId, far: boolean) {
  const def = gloveFor(id);
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  const body = m(mat(def.mat));
  if (def.fam === 'wrap') {
    ctx.save();
    ctx.clip(P('M-9 -2 C-10 -8 9 -8 9 -2 C10 8 8 20 6 34 C4 38 -5 38 -6 34 C-8 22 -10 10 -9 -2 Z'));
    ink(ctx, GL.wraps, 3.4, body.b);
    ctx.restore();
    return;
  }
  shp(ctx, def.fam === 'plate' ? GL.flare : GL.cuff, body, { d: 2.5, rim: far ? 0 : 1.2, lw: 2 });
  ink(ctx, GL.cuffLine, 1.1, INK_SOFT);
  if (def.scales) ink(ctx, GL.scales, 1, INK_SOFT);
}
/** Main gantée (repère du poing). */
export function drawGloveHand(dc: DC, id: GearId, far: boolean) {
  const def = gloveFor(id);
  const ctx = dc.ctx;
  const m = far ? dc.mf : dc.m;
  const body = m(mat(def.mat));
  if (def.fam === 'wrap') {
    ctx.save();
    ctx.clip(GL.hand);
    ink(ctx, GL.wraps, 3.4, body.b);
    ctx.restore();
    return;
  }
  if (def.fam === 'mitt') {
    shp(ctx, GL.knuckles, body, { d: 1.5, lw: 1.6 });
    if (!dc.flash && def.trim) shp(ctx, circ(1, 14, 1.8), m(mat(def.trim)), { d: 0, lw: 0.9, wo: 0 });
    return;
  }
  if (def.fam === 'cestus') {
    shp(ctx, GL.hand, body, { d: 2.5, rim: far ? 0 : 1.2, lw: 2 });
    shp(ctx, GL.knuckles, m(mat(def.trim ?? 'bronze')), { d: 1.5, rim: far ? 0 : 1, lw: 1.6 });
    return;
  }
  shp(ctx, GL.hand, body, { d: 3, rim: far ? 0 : 1.4, lw: 2 });
  if (def.fam === 'plate') ink(ctx, GL.plates, 1.1, INK_SOFT);
  if (def.spikes) shp(ctx, GL.spikes, m(mat(def.fam === 'plate' ? 'iron' : 'silver')), { d: 1, lw: 1.4 });
  if (def.trim && def.fam === 'plate' && !dc.flash && /gem/.test(def.trim)) shp(ctx, circ(1, 7, 2), m(mat(def.trim)), { d: 0.6, lw: 1, wo: 0 });
}

/* ================= Amulettes ================= */
const AM = {
  chain: P('M-2 -64 C0 -54 4 -49 8 -47.5 M17 -65 C15 -55 12 -50 8 -47.5'),
  fang: P('M-3 -2 L3 -2 C3 4 1 9 0 13 C-1 9 -3 4 -3 -2 Z'),
  heart: P('M0 9 C-8 3 -9 -3 -5 -5 C-2 -6 0 -4 0 -2 C0 -4 2 -6 5 -5 C9 -3 8 3 0 9 Z'),
  feather: P('M0 -3 C4 1 5 9 1 15 C-3 9 -3 1 0 -3 Z'),
  featherRib: P('M0.4 -1 L0.8 13'),
  totem: P('M-3.6 -3 L3.6 -3 L4 11 L-4 11 Z'),
  totemLines: P('M-3.6 1 L3.8 1 M-3.8 5 L3.9 5 M-1.2 7.4 L1.2 7.4'),
  prism: P('M0 -4 L5 1 L3.4 10 L-3.4 10 L-5 1 Z'),
  prismFacet: P('M0 -4 L0 10 M-5 1 L5 1'),
  bail: circ(0, -3.6, 1.8),
};
type AmFam = 'fang' | 'gem' | 'heart' | 'disc' | 'feather' | 'totem' | 'orb' | 'prism';
const AMULETS: Record<string, { fam: AmFam; mat: string; gem?: string }> = {
  croc_loup: { fam: 'fang', mat: 'bone' },
  croc_ombre: { fam: 'fang', mat: 'obsidian' },
  coeur_furie: { fam: 'heart', mat: 'gemR' },
  coeur_titan: { fam: 'heart', mat: 'gemY' },
  cristal_mana: { fam: 'gem', mat: 'gold', gem: 'gemB' },
  oeil_phoenix: { fam: 'gem', mat: 'gold', gem: 'fire' },
  pendentif_jade: { fam: 'gem', mat: 'silver', gem: 'gemG' },
  orbe_abysses: { fam: 'orb', mat: 'gold', gem: '#1D3F7A' },
  prisme_boreal: { fam: 'prism', mat: 'ice' },
  medaillon_olympe: { fam: 'disc', mat: 'gold', gem: 'gemB' },
  medaillon_sang: { fam: 'disc', mat: 'silver', gem: 'gemR' },
  sceau_bastion: { fam: 'disc', mat: 'bronze', gem: 'iron' },
  sceau_duelliste: { fam: 'disc', mat: 'silver', gem: 'gemG' },
  plume_vent: { fam: 'feather', mat: 'plumeW' },
  talisman_vent: { fam: 'feather', mat: 'gemB' },
  totem_rage: { fam: 'totem', mat: 'darkwood' },
  // Nouveaux skins d'amulettes
  amulette_dragon: { fam: 'heart', mat: 'crimsonSteel', gem: 'fire' },
  pendentif_astral: { fam: 'prism', mat: 'amethyst', gem: 'gemY' },
  sceau_solaire: { fam: 'disc', mat: 'sunGold', gem: 'gemR' },
};
/** Amulette sur la poitrine (repère du buste). */
export function drawAmulet(dc: DC, id: GearId) {
  const def =
    tinted(AMULETS, id, (b, m, t) => ({ ...b, mat: isMetalKey(b.mat) && isMetalKey(m) ? m! : b.mat, gem: isGemKey(t) ? t : b.gem })) ??
    { fam: 'gem' as AmFam, mat: 'gold', gem: GEAR[id]?.accentColor ?? '#38BDF8' };
  const ctx = dc.ctx;
  ink(ctx, AM.chain, 2.6);
  ink(ctx, AM.chain, 1.1, dc.m(RAW.gold).l);
  ctx.save();
  ctx.translate(8, -44);
  const body = dc.m(mat(def.mat));
  shp(ctx, AM.bail, dc.m(RAW.gold), { d: 0, lw: 1, wo: 0 });
  switch (def.fam) {
    case 'fang':
      shp(ctx, AM.fang, body, { d: 1.5, rim: 1, lw: 1.6 });
      break;
    case 'heart':
      shp(ctx, AM.heart, body, { d: 1.6, rim: 1, lw: 1.6 });
      break;
    case 'feather':
      shp(ctx, AM.feather, body, { d: 1.2, rim: 0.8, lw: 1.4 });
      ink(ctx, AM.featherRib, 0.9, INK_SOFT);
      break;
    case 'totem':
      shp(ctx, AM.totem, body, { d: 1.2, lw: 1.4 });
      ink(ctx, AM.totemLines, 1, INK_SOFT);
      break;
    case 'prism':
      shp(ctx, AM.prism, body, { d: 1.2, rim: 1, lw: 1.4 });
      ink(ctx, AM.prismFacet, 0.8, 'rgba(255,255,255,.7)');
      break;
    case 'orb':
      shp(ctx, circ(0, 3, 6.4), body, { d: 0, lw: 1.4, wo: 0 });
      shp(ctx, circ(0, 3, 5), dc.m(mat(def.gem ?? 'gemB')), { d: 1.4, rim: 1, lw: 1 });
      break;
    case 'disc':
      shp(ctx, circ(0, 3.5, 7), body, { d: 1.6, rim: 1, lw: 1.6 });
      shp(ctx, circ(0, 3.5, 3.2), dc.m(mat(def.gem ?? 'gemR')), { d: 0.8, rim: 0.6, lw: 1 });
      break;
    default:
      shp(ctx, circ(0, 3, 6.4), body, { d: 1, lw: 1.4 });
      shp(ctx, circ(0, 3, 4.6), dc.m(mat(def.gem ?? 'gemB')), { d: 1.2, rim: 1, lw: 1 });
  }
  ctx.restore();
  if (isLegend(id)) sparkle(dc, 14, -40, 6, 2100);
}

/* ================= Boucliers ================= */
const SD = {
  round: ell(0, 0, 24, 36),
  roundRim: (() => {
    const p = new Path2D();
    p.ellipse(0, 0, 24, 36, 0, 0, Math.PI * 2);
    p.ellipse(0, 0, 19, 30, 0, 0, Math.PI * 2, true);
    return p;
  })(),
  planks: P('M-9 -27 C-10.5 -10 -10.5 10 -9 27 M1 -30 L1 30 M11 -26 C12 -10 12 10 11 26'),
  boss: ell(1.5, 0, 8, 10),
  hoplon: ell(0, 0, 28, 40),
  hoplonRim: (() => {
    const p = new Path2D();
    p.ellipse(0, 0, 28, 40, 0, 0, Math.PI * 2);
    p.ellipse(0, 0, 23, 34, 0, 0, Math.PI * 2, true);
    return p;
  })(),
  lambda: P('M-2 -22 L10 20 L5 21 L-2 -6 L-9 21 L-14 20 Z'),
  sun: P('M0 -16 L4 -6 L14 -8 L8 0 L14 8 L4 6 L0 16 L-4 6 L-14 8 L-8 0 L-14 -8 L-4 -6 Z'),
  kite: P('M0 -40 C14 -40 22 -34 22 -22 C22 4 12 26 0 42 C-12 26 -22 4 -22 -22 C-22 -34 -14 -40 0 -40 Z'),
  kiteRim: P('M0 -40 C14 -40 22 -34 22 -22 C22 4 12 26 0 42 C-12 26 -22 4 -22 -22 C-22 -34 -14 -40 0 -40 Z M0 -35 C-11 -35 -17 -30 -17 -21 C-17 2 -9 21 0 35 C9 21 17 2 17 -21 C17 -30 11 -35 0 -35 Z'),
  kiteBand: P('M-22 -14 L22 -14 L22 -6 L-22 -6 Z'),
  wingEmb: P('M0 -4 C-6 -14 -14 -18 -16 -10 C-12 -10 -10 -6 -12 -2 C-8 -4 -4 -4 0 -4 Z M0 -4 C6 -14 14 -18 16 -10 C12 -10 10 -6 12 -2 C8 -4 4 -4 0 -4 Z'),
  dragonEmb: P('M-8 -20 C0 -24 10 -18 10 -8 C10 0 4 4 -2 4 C4 8 6 14 2 20 C0 12 -6 8 -12 8 C-6 4 -4 -2 -8 -6 C-12 -10 -12 -16 -8 -20 Z'),
  scutum: P('M-17 -38 C-12 -42 12 -42 17 -38 L17 38 C12 42 -12 42 -17 38 Z'),
  scutumRim: P('M-17 -38 C-12 -42 12 -42 17 -38 L17 38 C12 42 -12 42 -17 38 Z M-13.5 -34.5 L-13.5 34.5 C-10 37.5 10 37.5 13.5 34.5 L13.5 -34.5 C10 -38 -10 -38 -13.5 -34.5 Z'),
  bolts: P('M-3 -30 L4 -18 L-1 -16 L5 -6 L-6 -20 L-1 -22 Z M-3 6 L4 18 L-1 20 L5 30 L-6 16 L-1 14 Z'),
  runesS: P('M0 -26 L0 -12 M-5 -22 L5 -16 M-4 2 L4 2 L-4 14 L4 14 M0 20 L0 30 M-4 24 L0 20 L4 24'),
  lionEmb: P('M0 -18 L8 -10 L12 2 L6 14 L0 18 L-6 14 L-12 2 L-8 -10 Z M-6 -6 L-2 -4 M6 -6 L2 -4 M0 2 L0 10'),
  frostEmb: P('M0 -20 L0 20 M-14 -10 L14 10 M14 -10 L-14 10 M-5 -16 L0 -11 L5 -16 M-5 16 L0 11 L5 16'),
  sBoss: ell(0, 0, 7, 9),
  tower: P('M-20 -44 C-10 -48 10 -48 20 -44 L20 34 C12 44 -12 44 -20 34 Z'),
  towerRim: P('M-20 -44 C-10 -48 10 -48 20 -44 L20 34 C12 44 -12 44 -20 34 Z M-15.5 -39.5 L-15.5 32 C-9 39 9 39 15.5 32 L15.5 -39.5 C8 -43 -8 -43 -15.5 -39.5 Z'),
  book: P('M-14 -18 L14 -18 L14 18 L-14 18 Z'),
  bookSpine: P('M-14 -18 L-18 -15 L-18 21 L-14 18 Z'),
  bookCorners: P('M8 -18 L14 -18 L14 -12 Z M8 18 L14 18 L14 12 Z'),
  bookStar: P('M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z'),
  rivets: Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return circ(Math.cos(a) * 21.5, Math.sin(a) * 33, 1.6);
  }),
};
type SdFam = 'round' | 'hoplon' | 'kite' | 'scutum' | 'tower' | 'focus' | 'book';
interface SdDef {
  fam: SdFam;
  mat: string;
  rim: string;
  emb?: 'lambda' | 'sun' | 'wings' | 'dragon' | 'bolts' | 'runes' | 'lion' | 'frost';
  scale?: number;
}
const SHIELDS: Record<string, SdDef> = {
  rondache_bois: { fam: 'round', mat: 'wood', rim: 'iron' },
  targe_fer: { fam: 'round', mat: 'iron', rim: 'darkiron', scale: 0.84 },
  bouclier_spartiate: { fam: 'hoplon', mat: 'bronzeD', rim: 'bronze', emb: 'lambda' },
  egide_solaire: { fam: 'hoplon', mat: 'gold', rim: 'bronze', emb: 'sun' },
  ecu_chasseur: { fam: 'kite', mat: '#4E7A3A', rim: 'leather' },
  bouclier_valkyrie: { fam: 'kite', mat: 'silver', rim: 'ribbon', emb: 'wings' },
  egide_dragon: { fam: 'kite', mat: '#B8322A', rim: 'gold', emb: 'dragon' },
  pavois_centurion: { fam: 'scutum', mat: '#A9281F', rim: 'brass', emb: 'bolts' },
  pavois_runique: { fam: 'tower', mat: '#6F7682', rim: 'darkiron', emb: 'runes' },
  rempart_olympe: { fam: 'tower', mat: 'gold', rim: 'ribbon', emb: 'sun' },
  focus_astral: { fam: 'focus', mat: 'gemB', rim: 'gold' },
  tome_celeste: { fam: 'book', mat: '#2B3566', rim: 'gold' },
  // Nouveaux skins de boucliers & grimoires
  bouclier_lion: { fam: 'hoplon', mat: 'cobalt', rim: 'sunGold', emb: 'lion' },
  bouclier_glace: { fam: 'kite', mat: 'frostCrystal', rim: 'mithril', emb: 'frost' },
  bouclier_crimson: { fam: 'scutum', mat: 'crimsonSteel', rim: 'sunGold', emb: 'dragon' },
  grimoire_neant: { fam: 'book', mat: 'voidSteel', rim: 'amethyst' },
  focus_solaire: { fam: 'focus', mat: 'fire', rim: 'sunGold' },
};
/** Bouclier ou grimoire : le sien, sinon le modèle de son rang à ses couleurs (bord en métal seulement). */
function shieldDef(id: GearId): SdDef {
  const own = tinted(SHIELDS, id, (b, m, t) => ({ ...b, mat: m ?? b.mat, rim: isMetalKey(t) || (t && !isGemKey(t) && b.fam !== 'book' && b.fam !== 'focus') ? t! : b.rim }));
  if (own) return own;
  if (GEAR[id]?.offhand === 'focus') return SHIELDS.tome_celeste;
  return { fam: 'round', mat: 'wood', rim: 'iron' };
}
export function shieldFam(id: GearId): SdFam {
  return shieldDef(id).fam;
}
/** Bouclier tenu (pivot dans la main éloignée, déjà tourné). */
export function drawShield(dc: DC, id: GearId, far = true) {
  const def = shieldDef(id);
  const ctx = dc.ctx;
  const m = far ? dc.m : dc.m;
  const body = m(mat(def.mat));
  const rim = m(mat(def.rim));
  ctx.save();
  if (def.scale) ctx.scale(def.scale, def.scale);
  const thick = (p: Path2D) => {
    ctx.translate(-5, 0);
    shp(ctx, p, { b: body.s, s: body.s, l: body.s }, { d: 0, lw: 2.4 });
    ctx.translate(5, 0);
  };
  switch (def.fam) {
    case 'round':
      thick(SD.round);
      shp(ctx, SD.round, body, { d: 5, lw: 2.4 });
      if (def.mat === 'wood') ink(ctx, SD.planks, 1.3);
      shp(ctx, SD.roundRim, rim, { d: 3, rim: 1.6, lw: 2.2 });
      if (!dc.flash) for (const rv of SD.rivets) shp(ctx, rv, rim, { d: 0, rim: 0.8, lw: 0.9, wo: 0 });
      shp(ctx, SD.boss, rim, { d: 3, rim: 1.8, lw: 2 });
      break;
    case 'hoplon':
      thick(SD.hoplon);
      shp(ctx, SD.hoplon, body, { d: 6, rim: 2, lw: 2.4 });
      shp(ctx, SD.hoplonRim, rim, { d: 3, rim: 1.6, lw: 2.2 });
      if (!dc.flash) {
        if (def.emb === 'lambda') shp(ctx, SD.lambda, m(RAW.plume), { d: 1.4, lw: 1.6 });
        if (def.emb === 'sun') shp(ctx, SD.sun, m(RAW.gemY), { d: 1.4, rim: 1, lw: 1.6 });
        if (def.emb === 'lion') shp(ctx, SD.lionEmb, rim, { d: 1.6, rim: 1, lw: 1.6 });
      }
      break;
    case 'kite':
      thick(SD.kite);
      shp(ctx, SD.kite, body, { d: 5, rim: 1.6, lw: 2.4 });
      if (def.emb === 'wings' && !dc.flash) shp(ctx, SD.wingEmb, m(RAW.white), { d: 1.2, lw: 1.4 });
      else if (def.emb === 'dragon' && !dc.flash) shp(ctx, SD.dragonEmb, m(RAW.gold), { d: 1.4, rim: 1, lw: 1.6 });
      else if (def.emb === 'frost' && !dc.flash) {
        ink(ctx, SD.frostEmb, 2.8, '#2A1810');
        ink(ctx, SD.frostEmb, 1.5, '#FFFFFF');
      }
      else shp(ctx, SD.kiteBand, rim, { d: 1.5, lw: 1.6, clip: SD.kite });
      shp(ctx, SD.kiteRim, rim, { d: 2, rim: 1.2, lw: 1.8, rule: 'evenodd' });
      break;
    case 'scutum':
      thick(SD.scutum);
      shp(ctx, SD.scutum, body, { d: 5, lw: 2.4 });
      shp(ctx, SD.scutumRim, rim, { d: 2, rim: 1.2, lw: 1.6, rule: 'evenodd' });
      if (!dc.flash) {
        if (def.emb === 'dragon') shp(ctx, SD.dragonEmb, rim, { d: 1.4, rim: 1, lw: 1.6 });
        else shp(ctx, SD.bolts, rim, { d: 1.5, rim: 1, lw: 1.4 });
      }
      shp(ctx, SD.sBoss, rim, { d: 3, rim: 1.6, lw: 2 });
      break;
    case 'tower':
      thick(SD.tower);
      shp(ctx, SD.tower, body, { d: 6, rim: 1.6, lw: 2.4 });
      shp(ctx, SD.towerRim, rim, { d: 2, rim: 1.2, lw: 1.8, rule: 'evenodd' });
      if (!dc.flash) {
        if (def.emb === 'runes') ink(ctx, SD.runesS, 2.2, m(RAW.gemB).b);
        if (def.emb === 'sun') shp(ctx, SD.sun, m(RAW.white), { d: 1.4, rim: 1, lw: 1.6 });
      }
      break;
    case 'focus': {
      const bob = Math.sin(dc.t * 3) * 3;
      ctx.translate(4, -30 + bob);
      shp(ctx, P('M0 -14 L8 -2 L0 14 L-8 -2 Z'), body, { d: 2, rim: 1.4, lw: 2 });
      ink(ctx, P('M0 -14 L0 14 M-8 -2 L8 -2'), 1, 'rgba(255,255,255,.7)');
      break;
    }
    case 'book':
      shp(ctx, SD.bookSpine, rim, { d: 1, lw: 1.8 });
      shp(ctx, SD.book, body, { d: 3, rim: 1.4, lw: 2.2 });
      if (!dc.flash) {
        shp(ctx, SD.bookCorners, rim, { d: 0.8, lw: 1.2 });
        shp(ctx, SD.bookStar, m(RAW.gemY), { d: 1, lw: 1.2 });
      }
      break;
  }
  ctx.restore();
  if (isLegend(id)) sparkle(dc, 10, -26, 8, 2400);
}
