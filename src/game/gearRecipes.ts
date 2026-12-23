import type { GearDef, GearSlot, Rarity } from './types';

/** Ce que partagent les générateurs de pièces (classContent.ts, themeGear.ts). */

export const SLOT_WEIGHT: Record<GearSlot, { hp: number; pts: number; price: number }> = {
  armor: { hp: 1, pts: 1, price: 1 },
  helm: { hp: 0.8, pts: 0.8, price: 0.92 },
  shoulders: { hp: 0.65, pts: 0.65, price: 0.86 },
  gloves: { hp: 0.6, pts: 0.7, price: 0.86 },
  amulet: { hp: 0.6, pts: 0.75, price: 0.9 },
  shield: { hp: 0.6, pts: 0.6, price: 0.9 },
};

export const RARITY_COLOR: Record<Rarity, string> = {
  commun: '#A8A29E',
  peu_commun: '#22C55E',
  rare: '#38BDF8',
  epique: '#C084FC',
  legendaire: '#FACC15',
};

export type GearEffect =
  | 'dr' | 'block' | 'counter' | 'crit' | 'critDmg' | 'dodge'
  | 'lifesteal' | 'spell' | 'rageGain' | 'posture' | 'startRage' | 'regen';

export const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Valeur d'un effet secondaire pour une grandeur donnée. Les facteurs sont calés pour que chaque effet
 * vaille à peu près le même nombre de victoires (tools/equilibrage/effets.ts).
 */
export function applyEffect(g: GearDef, effect: GearEffect, amount: number) {
  const ratio = (factor: number) => Math.max(0.02, round2(amount * factor));
  switch (effect) {
    case 'dr': g.damageReduction = ratio(0.4); break;
    case 'block': g.blockBonus = ratio(1.8); break;
    case 'counter': g.counterBonus = ratio(1.5); break;
    case 'crit': g.critBonus = ratio(1.05); break;
    case 'critDmg': g.critDamageBonus = ratio(0.6); break;
    case 'dodge': g.dodgeBonus = ratio(0.6); break;
    case 'lifesteal': g.lifestealRatio = ratio(1.1); break;
    case 'spell': g.spellBoost = ratio(0.5); break;
    case 'rageGain': g.rageGainBonus = ratio(2.2); break;
    case 'posture': g.postureBonus = Math.max(4, Math.round(amount * 130)); break;
    case 'startRage': g.startingRage = Math.max(3, Math.round(amount * 60)); break;
    case 'regen': g.resourceRegen = Math.max(1, Math.round(amount * 26)); break;
  }
}

/**
 * Pièces écrites à la main avant la règle des points : leurs effets sont remis au prix des autres.
 */
const HANDMADE: Partial<Record<keyof GearDef, number>> = {
  damageReduction: 0.75,
  blockBonus: 2,
  counterBonus: 1.9,
  critBonus: 1.9,
  critDamageBonus: 0.7,
  dodgeBonus: 1.4,
  lifestealRatio: 1.7,
  spellBoost: 1.1,
  rageGainBonus: 1.9,
  startingRage: 0.6,
  resourceRegen: 1.6,
};
export function repriceHandmade(g: GearDef): GearDef {
  const out = { ...g } as GearDef & Record<string, unknown>;
  for (const [k, m] of Object.entries(HANDMADE)) {
    const v = out[k];
    if (typeof v !== 'number' || v === 0) continue;
    out[k] = k === 'startingRage' || k === 'resourceRegen' ? Math.max(1, Math.round(v * m)) : Math.max(0.01, round2(v * m));
  }
  return out;
}
