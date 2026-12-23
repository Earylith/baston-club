// Vignettes de l'interface (portraits, armes, équipement, animaux) dessinées par le même code que le combat.
// Chaque vignette est dessinée une fois sur une toile hors écran, recadrée sur ce qui est dessiné, puis gardée en mémoire.
import { ecranDpr } from '../renderQuality';
import { GEAR } from '../catalog';
import type { BruteAppearance, ConsumableId, EquippedGear, GearId, GearSlot, PetId, WeaponId } from '../types';
import { INK, P, circ, ell, ink, matHex, shp, solid } from './core';
import type { DC, Look } from './dc';
import { lookOf } from './fighter';
import { offhandOf } from './gear';
import { drawHead } from './head';
import { grade, rawOf } from './palette';
import { vignetteCasque } from './tenues/casques';
import { vignetteAmulette } from './tenues/amulettes';
import { dessineMainGauche } from './tenues/boucliers';
import { vignetteEpaule } from './tenues/epaules';
import { vignetteGant } from './tenues/gants';
import { vignetteArmure } from './tenues/porte';
import { drawPetInk, petUnit } from './pets';
import { drawBow, drawFistWeapon, modelOf } from './weapons';

const CACHE = new Map<string, string>();
let readOnly = false;
/** L'icône si elle a déjà été dessinée, sinon une chaîne vide. Exemple : alreadyDrawn(() => weaponIconUrl(id, 40)). */
export function alreadyDrawn(ask: () => string): string {
  readOnly = true;
  try {
    return ask();
  } finally {
    readOnly = false;
  }
}
/** Toile de travail : 320 unités de dessin, en ×1,75 pour rester net sur les écrans à haute densité. */
/** Finesse du brouillon : une petite icône n'a pas besoin d'un grand dessin, et le lire coûte quatre fois moins. */
const NET_GRAND = 1.75;
const NET_PETIT = 0.95;
const PETIT = 176;
const brouillons = new Map<number, CanvasRenderingContext2D>();
function brouillon(cote: number): CanvasRenderingContext2D | null {
  let g = brouillons.get(cote) ?? null;
  if (!g) {
    const c = document.createElement('canvas');
    c.width = c.height = cote;
    g = c.getContext('2d', { willReadFrequently: true });
    if (g) brouillons.set(cote, g);
  }
  return g;
}

const NEUTRAL_APPEARANCE = {
  skinColor: '#D9A27A',
  hairColor: '#3B2416',
  primaryColor: '#8A3A2A',
  secondaryColor: '#2E4A6B',
  eyeColor: '#1B120C',
  build: 'balanced',
  hairStyle: 'shaved',
  beardStyle: 'none',
  warPaint: 'none',
  outfitStyle: 'brawler',
  accessory: 'none',
} as unknown as BruteAppearance;

function makeDc(ctx: CanvasRenderingContext2D, look: Look): DC {
  return {
    ctx,
    m: (raw) => grade(raw, {}),
    mf: (raw) => grade(raw, { far: true }),
    t: 0,
    face: 'calm',
    blink: false,
    crest: 0,
    fixedSpark: true,
    look,
  };
}

/** Dessine au centre d'une grande toile, mesure la zone peinte, la recadre dans un carré de `px` pixels. */
function render(key: string, px: number, draw: (ctx: CanvasRenderingContext2D) => void, fill = 0.88, anchor: 'center' | 'bottom' = 'center'): string {
  const out = Math.max(8, Math.round(px * ecranDpr()));
  const k = `${key}|${out}|${fill}|${anchor}`;
  const hit = CACHE.get(k);
  if (hit) return hit;
  if (readOnly || typeof document === 'undefined') return '';
  const NET = out <= PETIT ? NET_PETIT : NET_GRAND;
  const WORK = Math.round(320 * NET);
  const bctx = brouillon(WORK);
  if (!bctx) return '';
  const big = bctx.canvas;
  // la même toile sert à toutes les icônes : on la remet à neuf (canvas.reset() manque aux anciens Safari)
  bctx.save();
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.clearRect(0, 0, WORK, WORK);
  bctx.translate(WORK / 2, WORK / 2);
  bctx.scale(NET, NET);
  bctx.lineJoin = 'round';
  bctx.lineCap = 'round';
  draw(bctx);
  bctx.restore();
  const data = bctx.getImageData(0, 0, WORK, WORK).data;
  let x0 = WORK, y0 = WORK, x1 = -1, y1 = -1;
  for (let y = 0; y < WORK; y += 2) {
    for (let x = 0; x < WORK; x += 2) {
      if (data[(y * WORK + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = out;
  c.height = out;
  // toile relue aussitôt : sans cette option, chaque icône attend un aller-retour avec la carte graphique
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx || x1 < 0) return '';
  x0 = Math.max(0, x0 - 1);
  y0 = Math.max(0, y0 - 1);
  const w = Math.min(WORK, x1 + 2) - x0;
  const h = Math.min(WORK, y1 + 2) - y0;
  const s = (out * fill) / Math.max(w, h);
  const dx = (out - w * s) / 2;
  const dy = anchor === 'bottom' ? out - h * s : (out - h * s) / 2;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(big, x0, y0, w, h, dx, dy, w * s, h * s);
  const url = c.toDataURL('image/png');
  CACHE.set(k, url);
  return url;
}

/** Tête du combattant, casque compris. */
export function portraitUrl(a: BruteAppearance, gear: EquippedGear | undefined, px: number): string {
  const helm = (gear?.helm ?? null) as GearId | null;
  const key = `p|${a.skinColor}|${a.hairColor}|${a.hairStyle}|${a.beardStyle}|${a.warPaint}|${a.eyeColor}|${a.primaryColor}|${a.secondaryColor}|${a.accessory}|${helm}`;
  return render(
    key,
    px,
    (ctx) => {
      ctx.translate(0, 70);
      ctx.scale(1.3, 1.3);
      drawHead(makeDc(ctx, lookOf(a)), a, helm);
    },
    1,
    'bottom'
  );
}

/** Arme posée en diagonale, pointe vers le haut à droite. */
export function weaponIconUrl(weaponId: WeaponId, px: number): string {
  const key = `w|${weaponId}`;
  return render(key, px, (ctx) => {
    const model = modelOf(weaponId);
    const dc = makeDc(ctx, lookOf(NEUTRAL_APPEARANCE));
    ctx.rotate(Math.PI / 4);
    if (!model) return;
    ctx.translate(0, -model.tip * 0.45);
    if (model.fam === 'bow') drawBow(dc, weaponId, null);
    else if (model.fam === 'fist') {
      // le poing vers le haut, phalanges en avant
      ctx.translate(0, model.tip * 0.45);
      ctx.scale(3, -3);
      ctx.translate(0, -5);
      drawFistWeapon(dc, weaponId, false);
    } else model.draw(dc, 0);
  });
}

/** Pièce d'équipement seule ; sans pièce précise, une pièce type de l'emplacement. */
export function gearIconUrl(slot: GearSlot, gearId: GearId | null | undefined, px: number): string {
  const id = (gearId && GEAR[gearId] ? gearId : DEFAULT_PIECE[slot]) as GearId;
  const key = `g|${slot}|${id}`;
  return render(key, px, (ctx) => {
    const dc = makeDc(ctx, lookOf(NEUTRAL_APPEARANCE));
    if (slot === 'helm') {
      ctx.scale(1.3, 1.3);
      ctx.translate(0, 48);
      vignetteCasque(dc, id);
    } else if (slot === 'armor') {
      ctx.scale(1.8, 1.8);
      ctx.translate(0, 18);
      vignetteArmure(dc, id);
    } else if (slot === 'shoulders') {
      ctx.scale(2.2, 2.2);
      vignetteEpaule(dc, id);
    } else if (slot === 'gloves') {
      ctx.scale(1.9, 1.9);
      ctx.translate(0, 4);
      vignetteGant(dc, id);
    } else if (slot === 'amulet') {
      ctx.scale(2.2, 2.2);
      ctx.translate(0, 12);
      vignetteAmulette(dc, id);
    } else if (offhandOf(id) === 'quiver') {
      ctx.scale(2.2, 2.2);
      ctx.rotate(0.35);
      dessineMainGauche(dc, id, 'face', 'quiver');
    } else if (offhandOf(id) === 'trophy') {
      ctx.scale(2.6, 2.6);
      ctx.translate(0, -14);
      dessineMainGauche(dc, id, 'face', 'trophy');
    } else if (offhandOf(id) === 'blade') {
      ctx.scale(2, 2);
      ctx.rotate(-Math.PI / 4);
      ctx.translate(0, 18);
      dessineMainGauche(dc, id, 'face', 'blade');
    } else {
      ctx.scale(1.5, 1.5);
      dessineMainGauche(dc, id, 'face', offhandOf(id) ?? 'shield');
    }
  });
}

interface Flacon {
  verre: string;
  /** surface du liquide */
  niveau: number;
  col: number;
  liquide: [string, string, string];
}
/** Une silhouette par potion : ronde (soin), en larme trapue (furie), fine et haute (venin). */
const FLACONS: Record<ConsumableId, Flacon> = {
  potion_soin: {
    verre: 'M-13 -46 L13 -46 L13 -22 C44 -14 58 12 54 38 C50 64 28 78 0 78 C-28 78 -50 64 -54 38 C-58 12 -44 -14 -13 -22 Z',
    niveau: 6,
    col: 13,
    liquide: ['#D8433C', '#8E1F2B', '#FF9A86'],
  },
  elixir_furie: {
    verre: 'M-12 -46 L12 -46 L12 -30 L58 46 C64 60 56 76 40 76 L-40 76 C-56 76 -64 60 -58 46 L-12 -30 Z',
    niveau: 14,
    col: 12,
    liquide: ['#F08A24', '#B34A12', '#FFD27A'],
  },
  fiole_venin: {
    verre: 'M-14 -46 L14 -46 L14 -34 C30 -28 34 -14 32 2 L28 56 C27 70 16 78 0 78 C-16 78 -27 70 -28 56 L-32 2 C-34 -14 -30 -28 -14 -34 Z',
    niveau: -6,
    col: 14,
    liquide: ['#86B82E', '#4A6E18', '#D6F07A'],
  },
};

/** Fiole de potion : verre, liquide, bouchon de liège et signe distinctif. */
export function flaskIconUrl(id: ConsumableId, px: number): string {
  const f = FLACONS[id] ?? FLACONS.potion_soin;
  return render(`f|${id}`, px, (ctx) => {
    const dc = makeDc(ctx, lookOf(NEUTRAL_APPEARANCE));
    ctx.rotate(0.13);
    ctx.scale(1.35, 1.35);
    ctx.translate(0, -8);
    const verre = P(f.verre);
    shp(ctx, verre, dc.m(matHex('#D9E6E2', '#9DB6B8', '#FFFFFF')), { d: 8, rim: 3, lw: 6, wo: 2 });
    // le liquide, légèrement penché, puis sa surface
    ctx.save();
    ctx.clip(verre);
    const liquide = P(`M-90 ${f.niveau + 5} C-40 ${f.niveau - 4} 30 ${f.niveau + 6} 90 ${f.niveau - 6} L90 110 L-90 110 Z`);
    shp(ctx, liquide, dc.m(matHex(f.liquide[0], f.liquide[1], f.liquide[2])), { d: 14, rim: 5, lw: 3, wo: 0 });
    for (const [x, y, r] of [[-20, 44, 6], [8, 58, 4], [18, 34, 5], [-6, 26, 3.4]]) ink(ctx, circ(x, y, r), 2.4, f.liquide[2]);
    // reflets du verre
    solid(ctx, P(`M${id === 'fiole_venin' ? '-20 -10 C-24 10 -22 34 -18 52 L-11 52 C-15 32 -16 10 -13 -10 Z' : '-40 26 C-42 42 -34 56 -22 64 L-17 58 C-28 50 -33 40 -32 28 Z'}`), 'rgba(255,255,255,.62)');
    ctx.restore();
    ink(ctx, verre, 6);
    // goulot, ficelle et bouchon
    shp(ctx, P(`M${-f.col - 6} -50 L${f.col + 6} -50 L${f.col + 5} -39 L${-f.col - 5} -39 Z`), dc.m(matHex('#C99A5B', '#8A5E33', '#F1D29C')), { d: 3, rim: 1.4, lw: 4.4, wo: 1 });
    shp(ctx, P(`M${-f.col} -50 L${-f.col - 3} -70 C-6 -75 6 -75 ${f.col + 3} -70 L${f.col} -50 Z`), dc.m(matHex('#A9703C', '#6E4320', '#DBA76C')), { d: 5, rim: 2, lw: 5, wo: 1.4 });
    if (id === 'potion_soin') {
      solid(ctx, P('M-6 24 L6 24 L6 36 L18 36 L18 48 L6 48 L6 60 L-6 60 L-6 48 L-18 48 L-18 36 L-6 36 Z'), '#FFF3E2');
    } else if (id === 'elixir_furie') {
      solid(ctx, P('M2 18 C16 32 22 42 18 54 C15 65 6 70 -2 70 C-14 70 -22 60 -19 48 C-17 41 -11 38 -9 30 C-3 34 -1 38 -2 44 C4 38 5 28 2 18 Z'), '#FFF0C8');
    } else {
      // étiquette au crâne
      shp(ctx, P('M-21 14 L21 12 L20 48 L-19 50 Z'), dc.m(matHex('#EAD9B4', '#B99F70', '#FFF6DE')), { d: 4, rim: 1.6, lw: 3.4, wo: 0.8 });
      solid(ctx, ell(0, 28, 11, 10), INK);
      solid(ctx, P('M-6 34 L6 34 L5 43 L-5 43 Z'), INK);
      for (const x of [-4.4, 4.4]) solid(ctx, circ(x, 28, 2.9), '#EAD9B4');
    }
  });
}

const DEFAULT_PIECE: Record<GearSlot, string> = (() => {
  const pick = (slot: GearSlot) => Object.values(GEAR).find((g) => g.slot === slot)?.id ?? '';
  return { helm: pick('helm'), shoulders: pick('shoulders'), armor: pick('armor'), gloves: pick('gloves'), amulet: pick('amulet'), shield: pick('shield') };
})();

/** Cadre du portrait, en unités du dessin : centre et largeur, autour de la tête. */
const PET_FRAME: Record<PetId, [number, number, number]> = { chien: [70, -100, 124], loup: [76, -108, 132], ours: [78, -112, 156] };

/** Portrait du familier, de profil, équipé selon son niveau. */
export function petPortraitUrl(petId: PetId, px: number, stage = 0): string {
  if (typeof document === 'undefined') return '';
  const out = Math.max(8, Math.round(px * ecranDpr()));
  const key = `p|${petId}|${stage}|${out}`;
  const hit = CACHE.get(key);
  if (hit) return hit;
  if (readOnly) return '';
  // dessiné en grand puis réduit : les traits restent nets dans les petites tailles
  const big = Math.max(out, 192);
  const work = document.createElement('canvas');
  work.width = big;
  work.height = big;
  const w = work.getContext('2d', { willReadFrequently: true });
  if (!w) return '';
  const [cx, cy, width] = PET_FRAME[petId] ?? PET_FRAME.chien;
  const k = big / width;
  w.lineJoin = 'round';
  w.lineCap = 'round';
  w.translate(big / 2 - cx * k, big / 2 - cy * k);
  drawPetInk(w, petId, { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, stage, t: 0.4 }, 0, k / petUnit(petId, stage));
  const c = document.createElement('canvas');
  c.width = out;
  c.height = out;
  const cctx = c.getContext('2d', { willReadFrequently: true });
  if (!cctx) return '';
  cctx.imageSmoothingQuality = 'high';
  cctx.drawImage(work, 0, 0, out, out);
  const url = c.toDataURL('image/png');
  CACHE.set(key, url);
  return url;
}

export const ICON_INK = INK;
export { rawOf };
