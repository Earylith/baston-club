// Vignettes de l'interface (portraits, armes, équipement, animaux) dessinées par le même code que le combat.
// Chaque vignette est dessinée une fois sur une toile hors écran, recadrée sur ce qui est dessiné, puis gardée en mémoire.
import { GEAR } from '../catalog';
import type { BruteAppearance, EquippedGear, GearId, GearSlot, PetId, WeaponId } from '../types';
import { INK } from './core';
import type { DC, Look } from './dc';
import { lookOf } from './fighter';
import { drawAmulet, drawArmorTorso, drawGloveCuff, drawGloveHand, drawPauldron, drawQuiver, drawShield, drawTrophy, gearAccent, offhandOf } from './gear';
import { drawHead } from './head';
import { grade, rawOf } from './palette';
import { drawPetInk } from './pets';
import { drawBow, drawTitanGauntlet, MODELS, modelKey, modelOf, weaponAccent } from './weapons';

const CACHE = new Map<string, string>();
const WORK = 320;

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
    flash: false,
    look,
  };
}

/** Dessine au centre d'une grande toile, mesure la zone peinte, la recadre dans un carré de `px` pixels. */
function render(key: string, px: number, draw: (ctx: CanvasRenderingContext2D) => void, fill = 0.88, anchor: 'center' | 'bottom' = 'center'): string {
  const dpr = typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;
  const out = Math.max(8, Math.round(px * dpr));
  const k = `${key}|${out}|${fill}|${anchor}`;
  const hit = CACHE.get(k);
  if (hit) return hit;
  if (typeof document === 'undefined') return '';
  const big = document.createElement('canvas');
  big.width = WORK;
  big.height = WORK;
  const bctx = big.getContext('2d', { willReadFrequently: true });
  if (!bctx) return '';
  bctx.translate(WORK / 2, WORK / 2);
  bctx.lineJoin = 'round';
  bctx.lineCap = 'round';
  draw(bctx);
  const data = bctx.getImageData(0, 0, WORK, WORK).data;
  let x0 = WORK, y0 = WORK, x1 = -1, y1 = -1;
  for (let y = 0; y < WORK; y++) {
    for (let x = 0; x < WORK; x++) {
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
  const ctx = c.getContext('2d');
  if (!ctx || x1 < 0) return '';
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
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
    const accent = weaponAccent(weaponId);
    ctx.rotate(Math.PI / 4);
    if (!model) return;
    ctx.translate(0, -model.tip * 0.45);
    if (model.fam === 'bow') drawBow(dc, modelKey(weaponId), accent, null);
    else if (modelKey(weaponId) === 'gantelets_titan') {
      ctx.rotate(-Math.PI / 4);
      drawTitanGauntlet(dc, false);
    } else model.draw(dc, accent, 0);
  });
}

/** Pièce d'équipement seule ; sans pièce précise, une pièce type de l'emplacement. */
export function gearIconUrl(slot: GearSlot, gearId: GearId | null | undefined, px: number): string {
  const id = (gearId && GEAR[gearId] ? gearId : DEFAULT_PIECE[slot]) as GearId;
  const key = `g|${slot}|${id}`;
  return render(key, px, (ctx) => {
    const dc = makeDc(ctx, lookOf(NEUTRAL_APPEARANCE));
    if (slot === 'helm') {
      // casque posé sur une tête neutre, puis la tête est masquée par le casque lui-même
      ctx.scale(1.2, 1.2);
      ctx.translate(0, 60);
      drawHead(dc, NEUTRAL_APPEARANCE, id);
    } else if (slot === 'armor') {
      ctx.scale(1.3, 1.3);
      ctx.translate(-4, 50);
      drawArmorTorso(dc, id);
    } else if (slot === 'shoulders') {
      ctx.scale(2.2, 2.2);
      drawPauldron(dc, id, false);
    } else if (slot === 'gloves') {
      ctx.scale(2.4, 2.4);
      ctx.rotate(0.3);
      ctx.translate(0, -14);
      drawGloveCuff(dc, id, false);
      ctx.translate(0, 18);
      drawGloveHand(dc, id, false);
    } else if (slot === 'amulet') {
      ctx.scale(2.4, 2.4);
      ctx.translate(-8, 30);
      drawAmulet(dc, id);
    } else if (offhandOf(id) === 'quiver') {
      ctx.scale(2.2, 2.2);
      ctx.rotate(0.35);
      drawQuiver(dc, id);
    } else if (offhandOf(id) === 'trophy') {
      ctx.scale(2.6, 2.6);
      ctx.translate(0, -10);
      drawTrophy(dc, id);
    } else if (offhandOf(id) === 'blade') {
      ctx.scale(2, 2);
      ctx.rotate(-Math.PI / 4);
      MODELS.couteau.draw(dc, gearAccent(id), 0);
    } else {
      ctx.scale(1.6, 1.6);
      drawShield(dc, id, false);
    }
  });
}
const DEFAULT_PIECE: Record<GearSlot, string> = (() => {
  const pick = (slot: GearSlot) => Object.values(GEAR).find((g) => g.slot === slot)?.id ?? '';
  return { helm: pick('helm'), shoulders: pick('shoulders'), armor: pick('armor'), gloves: pick('gloves'), amulet: pick('amulet'), shield: pick('shield') };
})();

/** Animal de profil. */
export function petIconUrl(petId: PetId, px: number): string {
  return render(`a|${petId}`, px, (ctx) => {
    drawPetInk(ctx, petId, { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1 }, 40, 2.2);
  });
}

export const ICON_INK = INK;
export { rawOf };
