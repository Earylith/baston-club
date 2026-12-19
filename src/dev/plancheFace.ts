// Planche de contrôle de la vue de face (outil de développement, hors du jeu).
import { GEAR } from '../game/catalog';
import { drawBruteFrontInk } from '../game/ink/front';
import type { FighterPose } from '../game/ink/pose';
import type { BruteAppearance, EquippedGear, GearId } from '../game/types';

const off = (k: string) => (Object.values(GEAR).find((g) => g.offhand === k)?.id ?? null) as GearId | null;
const A = (p: Partial<BruteAppearance>): BruteAppearance => ({
  skinColor: '#E0A878', hairStyle: 'spiky', hairColor: '#1F1A17', outfitStyle: 'gladiator', primaryColor: '#C8372A', secondaryColor: '#2E5FB8',
  accessory: 'none', build: 'balanced', beardStyle: 'none', warPaint: 'stripes', eyeColor: '#5A3820', ...p,
});
const CASES: { name: string; a: BruteAppearance; w: string; g: EquippedGear; flex?: number }[] = [
  { name: 'gladiateur (modèle)', a: A({}), w: 'epee_large', g: { helm: 'couronne_olympe' as GearId, armor: 'armure_olympe' as GearId, shoulders: 'epaulieres_olympe' as GearId, shield: 'ecu_chasseur' as GearId, amulet: 'medaillon_olympe' as GearId } },
  { name: 'lance + casque', a: A({ hairStyle: 'shaggy', beardStyle: 'full_beard', warPaint: 'none', skinColor: '#C68A5C' }), w: 'lance', g: { helm: 'heaume_gladiateur' as GearId, armor: 'lorica_gladiateur' as GearId, shield: 'bouclier_spartiate' as GearId } },
  { name: 'arcaniste', a: A({ hairStyle: 'ponytail', hairColor: '#E8E2D6', outfitStyle: 'tunic', warPaint: 'rune', skinColor: '#F0C49A', primaryColor: '#2B3566' }), w: 'baton_arcanique', g: { helm: 'couronne_arcanes' as GearId, armor: 'robe_etoiles' as GearId, shield: off('focus') } },
  { name: 'archer', a: A({ hairStyle: 'braid', hairColor: '#8A4B22', outfitStyle: 'nomad', warPaint: 'none', primaryColor: '#4F6B3A', secondaryColor: '#C9A23A' }), w: 'arc_court', g: { helm: 'capuche_sylvestre' as GearId, armor: 'tunique_brousse' as GearId, shield: off('quiver') } },
  { name: 'assassin', a: A({ hairStyle: 'mohawk', outfitStyle: 'ronin', warPaint: 'none', primaryColor: '#2E2B3C', secondaryColor: '#8E2A22', skinColor: '#B07A52' }), w: 'katana', g: { helm: 'masque_assassin' as GearId, armor: 'tunique_nuit' as GearId, shield: off('blade') } },
  { name: 'berserker (bravade)', a: A({ hairStyle: 'horned', beardStyle: 'viking', hairColor: '#B5541E', outfitStyle: 'brawler', build: 'heavy', warPaint: 'fangs' }), w: 'hache', g: { helm: 'casque_cornes' as GearId, armor: 'harnais_berserker' as GearId, shield: off('trophy'), shoulders: 'epaulieres_crane' as GearId }, flex: 1 },
];
const W = 360, H = 460, COLS = 3;
const cv = document.createElement('canvas');
const dpr = 2;
cv.width = W * COLS * dpr;
cv.height = H * Math.ceil(CASES.length / COLS) * dpr;
cv.style.width = `${W * COLS}px`;
cv.id = 'planche';
document.body.style.margin = '0';
document.body.style.background = '#E9D8B4';
document.body.appendChild(cv);
const ctx = cv.getContext('2d')!;
ctx.scale(dpr, dpr);
CASES.forEach((c, i) => {
  const x0 = (i % COLS) * W;
  const y0 = Math.floor(i / COLS) * H;
  ctx.fillStyle = i % 2 ? '#E4CFA4' : '#EBD9B2';
  ctx.fillRect(x0, y0, W, H);
  ctx.fillStyle = '#5A3A1E';
  ctx.font = '600 14px sans-serif';
  ctx.fillText(c.name, x0 + 12, y0 + 22);
  const pose = {
    x: x0 + W / 2, y: 0, facing: 1, scaleX: 1, scaleY: 1, bodyLean: 0, walkCycle: 0, armSwing: 0, offArmAngle: 0,
    breath: 1.2, expression: 'idle', hitFlash: 0, furieAura: (c.flex ?? 0) * 0.5, netted: false, koAngle: 0, capeWave: 1.4, classCharges: 0,
  } as unknown as FighterPose;
  drawBruteFrontInk(ctx, pose, c.a, c.w, y0 + H - 30, 1.55, c.g, 0);
});
(window as unknown as { __ok: boolean }).__ok = true;
