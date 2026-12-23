import { GEAR } from './catalog';
import { addProperties, describePropertyFull, listProperties, PropertyMap } from './properties';
import { pointLines } from './points';
import { Brute, BruteStats, EnchantId, GearId, GemId, Rarity } from './types';

export interface GemDef {
  id: GemId;
  name: string;
  shortName: string;
  color: string;
  shardCost: number;
  statBonuses?: Partial<BruteStats>;
  critBonus?: number;
  critDamageBonus?: number;
  dodgeBonus?: number;
  blockBonus?: number;
  lifestealRatio?: number;
  spellBoost?: number;
  postureBonus?: number;
  startingRage?: number;
  props?: PropertyMap;
}

export interface EnchantDef {
  id: EnchantId;
  name: string;
  shortName: string;
  color: string;
  shardCost: number;
  goldCost: number;
  statBonuses?: Partial<BruteStats>;
  damageReduction?: number;
  reflectRatio?: number;
  critBonus?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  spellBoost?: number;
  postureBonus?: number;
  startingRage?: number;
  props?: PropertyMap;
}

export const GEMS: Record<GemId, GemDef> = {
  rubis_furie: {
    id: 'rubis_furie',
    name: 'Rubis de Furie',
    shortName: 'Rubis',
    color: '#EF4444',
    shardCost: 15,
    statBonuses: { strength: 3 },
    startingRage: 5,
  },
  emeraude_vent: {
    id: 'emeraude_vent',
    name: 'Émeraude du Vent',
    shortName: 'Émeraude',
    color: '#10B981',
    shardCost: 15,
    statBonuses: { agility: 3.5 },
    dodgeBonus: 0.05,
  },
  saphir_rempart: {
    id: 'saphir_rempart',
    name: 'Saphir du Rempart',
    shortName: 'Saphir',
    color: '#3B82F6',
    shardCost: 15,
    statBonuses: { hp: 10 },
    blockBonus: 0.05,
    postureBonus: 8,
  },
  amethyste_arcane: {
    id: 'amethyste_arcane',
    name: 'Améthyste Arcanique',
    shortName: 'Améthyste',
    color: '#A855F7',
    shardCost: 20,
    statBonuses: { speed: 3 },
    spellBoost: 0.03,
  },
  onyx_vampire: {
    id: 'onyx_vampire',
    name: 'Onyx Sanguinaire',
    shortName: 'Onyx',
    color: '#DC2626',
    shardCost: 25,
    statBonuses: { hp: 11 },
    lifestealRatio: 0.04,
    critBonus: 0.02,
  },
  topaze_execution: {
    id: 'topaze_execution',
    name: 'Topaze Brise-Garde',
    shortName: 'Topaze',
    color: '#F59E0B',
    shardCost: 25,
    statBonuses: { strength: 1.5, agility: 1.5 },
    critDamageBonus: 0.06,
  },
  diamant_esprit: {
    id: 'diamant_esprit',
    name: 'Diamant de l’Esprit',
    shortName: 'Diamant',
    color: '#A9D6E5',
    shardCost: 15,
    statBonuses: { intelligence: 3 },
    spellBoost: 0.03,
  },
  perle_riposte: {
    id: 'perle_riposte',
    name: 'Perle du Duelliste',
    shortName: 'Perle',
    color: '#E6E1D3',
    shardCost: 20,
    statBonuses: { agility: 3 },
    props: { riposte: 0.22 },
  },
  jade_contagion: {
    id: 'jade_contagion',
    name: 'Jade Vénéneux',
    shortName: 'Jade',
    color: '#6BA539',
    shardCost: 20,
    statBonuses: { intelligence: 2.5 },
    props: { contagion: 0.08 },
  },
  ambre_fauve: {
    id: 'ambre_fauve',
    name: 'Ambre du Fauve',
    shortName: 'Ambre',
    color: '#D98324',
    shardCost: 20,
    statBonuses: { hp: 8 },
    props: { dompteur: 0.06 },
  },
  opale_elan: {
    id: 'opale_elan',
    name: 'Opale de l’Élan',
    shortName: 'Opale',
    color: '#F2C79B',
    shardCost: 25,
    statBonuses: { speed: 2.5 },
    props: { elan: 0.009 },
  },
  grenat_execution: {
    id: 'grenat_execution',
    name: 'Grenat du Couperet',
    shortName: 'Grenat',
    color: '#A3243B',
    shardCost: 25,
    statBonuses: { strength: 2 },
    props: { execution: 0.09 },
  },
};

export const GEM_LIST: GemDef[] = Object.values(GEMS);

export const ENCHANTS: Record<EnchantId, EnchantDef> = {
  rune_titan: {
    id: 'rune_titan',
    name: 'Rune du Titan',
    shortName: 'Titan',
    color: '#FACC15',
    shardCost: 25,
    goldCost: 140,
    statBonuses: { hp: 12 },
    damageReduction: 0.02,
  },
  rune_foudre: {
    id: 'rune_foudre',
    name: 'Rune de Foudre',
    shortName: 'Foudre',
    color: '#38BDF8',
    shardCost: 25,
    goldCost: 140,
    statBonuses: { speed: 4 },
    counterBonus: 0.03,
  },
  rune_lame: {
    id: 'rune_lame',
    name: 'Rune Tranchante',
    shortName: 'Tranchant',
    color: '#F97316',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { strength: 4 },
    critBonus: 0.03,
  },
  rune_ombre: {
    id: 'rune_ombre',
    name: 'Rune d’Ombre',
    shortName: 'Ombre',
    color: '#818CF8',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { agility: 4 },
    dodgeBonus: 0.04,
  },
  rune_epines: {
    id: 'rune_epines',
    name: 'Rune d’Épines',
    shortName: 'Épines',
    color: '#22C55E',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { hp: 9 },
    reflectRatio: 0.05,
    postureBonus: 10,
  },
  rune_surcharge: {
    id: 'rune_surcharge',
    name: 'Rune Astrale',
    shortName: 'Astrale',
    color: '#C084FC',
    shardCost: 35,
    goldCost: 220,
    statBonuses: { speed: 2.6 },
    spellBoost: 0.06,
    startingRage: 2,
  },
  rune_sagesse: {
    id: 'rune_sagesse',
    name: 'Rune de Sagesse',
    shortName: 'Sagesse',
    color: '#6CA8E0',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { intelligence: 3.5 },
    spellBoost: 0.03,
  },
  rune_breche: {
    id: 'rune_breche',
    name: 'Rune de Brèche',
    shortName: 'Brèche',
    color: '#C9A15A',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { strength: 2.5 },
    props: { briseur: 0.08, cogneur: 0.04 },
  },
  rune_siphon: {
    id: 'rune_siphon',
    name: 'Rune du Siphon',
    shortName: 'Siphon',
    color: '#A8609A',
    shardCost: 30,
    goldCost: 180,
    statBonuses: { intelligence: 2 },
    props: { siphon: 0.07 },
  },
  rune_lame_sort: {
    id: 'rune_lame_sort',
    name: 'Rune du Lame-sort',
    shortName: 'Lame-sort',
    color: '#8E7BE0',
    shardCost: 35,
    goldCost: 220,
    statBonuses: { intelligence: 3 },
    props: { lame_sort: 0.15 },
  },
  rune_rempart: {
    id: 'rune_rempart',
    name: 'Rune du Dernier Rempart',
    shortName: 'Rempart',
    color: '#7D93B2',
    shardCost: 35,
    goldCost: 220,
    statBonuses: { hp: 8 },
    props: { dernier_rempart: 0.025 },
  },
  rune_colosse: {
    id: 'rune_colosse',
    name: 'Rune du Colosse',
    shortName: 'Colosse',
    color: '#C27A45',
    shardCost: 35,
    goldCost: 220,
    statBonuses: { hp: 11 },
    props: { poids: 0.0035 },
  },
};

export const ENCHANT_LIST: EnchantDef[] = Object.values(ENCHANTS);

/**
 * Les PV et les caractéristiques d'une gemme ou d'une rune grandissent avec le niveau de celui qui la
 * porte : × 1 jusqu'au niveau 10, × 2,6 au niveau 75. Les pourcentages, eux, ne bougent pas.
 */
export function getCraftScale(level: number): number {
  return 1 + (Math.max(0, Math.min(75, level) - 10) / 65) * 1.6;
}

export function getCraftStats(def: GemDef | EnchantDef, level: number): Partial<BruteStats> {
  const k = getCraftScale(level);
  const out: Partial<BruteStats> = {};
  for (const key of Object.keys(def.statBonuses ?? {}) as (keyof BruteStats)[]) {
    out[key] = Math.round((def.statBonuses?.[key] ?? 0) * k);
  }
  return out;
}

/** Le texte d'une gemme ou d'une rune, écrit à partir de ses valeurs pour ce niveau. */
export function describeCraft(d: GemDef | EnchantDef, level: number): string {
  const def = d as Omit<GemDef, 'id'> & Omit<EnchantDef, 'id'>;
  const st = getCraftStats(d, level);
  const out: string[] = [];
  if (st.hp) out.push(`+${st.hp} PV`);
  if (st.strength) out.push(`+${st.strength} Force`);
  if (st.agility) out.push(`+${st.agility} Agilité`);
  if (st.speed) out.push(`+${st.speed} Rapidité`);
  if (st.intelligence) out.push(`+${st.intelligence} Intelligence`);
  out.push(...pointLines(def));
  if (def.postureBonus) out.push(`+${def.postureBonus} Posture`);
  if (def.startingRage) out.push(`+${def.startingRage} Furie au départ`);
  for (const x of listProperties(def.props)) out.push(describePropertyFull(x.id, x.value));
  return out.join(' · ');
}

const DISMANTLE_BASE_SHARDS: Record<Rarity, number> = {
  commun: 10,
  peu_commun: 22,
  rare: 45,
  epique: 90,
  legendaire: 180,
};

export function getDismantleYield(brute: Brute, gearId: GearId): number {
  const def = GEAR[gearId];
  if (!def) return 0;
  const tier = brute.gearUpgrades?.[gearId] ?? 0;
  const gemId = brute.gearGems?.[gearId];
  const enchantId = brute.gearEnchants?.[gearId];
  let yieldShards = DISMANTLE_BASE_SHARDS[def.rarity] + tier * 10;
  if (gemId && GEMS[gemId]) yieldShards += Math.round(GEMS[gemId].shardCost * 0.5);
  if (enchantId && ENCHANTS[enchantId]) yieldShards += Math.round(ENCHANTS[enchantId].shardCost * 0.5);
  return yieldShards;
}

export function isGearEquipped(brute: Brute, gearId: GearId): boolean {
  const eq = brute.equippedGear;
  if (!eq) return false;
  return (
    eq.helm === gearId ||
    eq.shoulders === gearId ||
    eq.armor === gearId ||
    eq.gloves === gearId ||
    eq.amulet === gearId ||
    eq.shield === gearId
  );
}

export function dismantleGearPiece(brute: Brute, gearId: GearId): { brute: Brute; shardsGained: number } | null {
  const owned = brute.ownedGear ?? [];
  if (!owned.includes(gearId)) return null;
  if (isGearEquipped(brute, gearId)) return null;
  const shardsGained = getDismantleYield(brute, gearId);
  if (shardsGained <= 0) return null;

  const nextUpgrades = { ...(brute.gearUpgrades ?? {}) };
  delete nextUpgrades[gearId];
  const nextGems = { ...(brute.gearGems ?? {}) };
  delete nextGems[gearId];
  const nextEnchants = { ...(brute.gearEnchants ?? {}) };
  delete nextEnchants[gearId];

  return {
    shardsGained,
    brute: {
      ...brute,
      shards: (brute.shards ?? 0) + shardsGained,
      ownedGear: owned.filter((id) => id !== gearId),
      gearUpgrades: nextUpgrades,
      gearGems: nextGems,
      gearEnchants: nextEnchants,
    },
  };
}

export function socketGemOnGear(brute: Brute, gearId: GearId, gemId: GemId): Brute | null {
  const owned = brute.ownedGear ?? [];
  if (!owned.includes(gearId)) return null;
  const gem = GEMS[gemId];
  if (!gem) return null;
  if (brute.gearGems?.[gearId] === gemId) return null;
  const currentShards = brute.shards ?? 0;
  if (currentShards < gem.shardCost) return null;

  return {
    ...brute,
    shards: currentShards - gem.shardCost,
    gearGems: {
      ...(brute.gearGems ?? {}),
      [gearId]: gemId,
    },
  };
}

export function applyEnchantOnGear(brute: Brute, gearId: GearId, enchantId: EnchantId): Brute | null {
  const owned = brute.ownedGear ?? [];
  if (!owned.includes(gearId)) return null;
  const ench = ENCHANTS[enchantId];
  if (!ench) return null;
  if (brute.gearEnchants?.[gearId] === enchantId) return null;
  const currentShards = brute.shards ?? 0;
  if (currentShards < ench.shardCost || brute.gold < ench.goldCost) return null;

  return {
    ...brute,
    shards: currentShards - ench.shardCost,
    gold: brute.gold - ench.goldCost,
    gearEnchants: {
      ...(brute.gearEnchants ?? {}),
      [gearId]: enchantId,
    },
  };
}

export interface AggregatedCraftingBonuses {
  statBonuses: BruteStats;
  damageReduction: number;
  reflectRatio: number;
  lifestealRatio: number;
  critBonus: number;
  critDamageBonus: number;
  dodgeBonus: number;
  counterBonus: number;
  blockBonus: number;
  spellBoost: number;
  postureBonus: number;
  startingRage: number;
  props: PropertyMap;
  socketedGemCount: number;
  enchantedCount: number;
}

function addStats(into: BruteStats, from: Partial<BruteStats>) {
  into.hp += from.hp ?? 0;
  into.strength += from.strength ?? 0;
  into.agility += from.agility ?? 0;
  into.speed += from.speed ?? 0;
  into.intelligence += from.intelligence ?? 0;
}

export function computeCraftingBonuses(brute: Brute): AggregatedCraftingBonuses {
  const res: AggregatedCraftingBonuses = {
    statBonuses: { hp: 0, strength: 0, agility: 0, speed: 0, intelligence: 0 },
    damageReduction: 0,
    reflectRatio: 0,
    lifestealRatio: 0,
    critBonus: 0,
    critDamageBonus: 0,
    dodgeBonus: 0,
    counterBonus: 0,
    blockBonus: 0,
    spellBoost: 0,
    postureBonus: 0,
    startingRage: 0,
    props: {},
    socketedGemCount: 0,
    enchantedCount: 0,
  };

  const eq = brute.equippedGear;
  if (!eq) return res;

  for (const gearId of [eq.helm, eq.shoulders, eq.armor, eq.gloves, eq.amulet, eq.shield]) {
    if (!gearId) continue;

    const gemId = brute.gearGems?.[gearId];
    if (gemId && GEMS[gemId]) {
      const g = GEMS[gemId];
      res.socketedGemCount += 1;
      addStats(res.statBonuses, getCraftStats(g, brute.level));
      res.critBonus += g.critBonus ?? 0;
      res.critDamageBonus += g.critDamageBonus ?? 0;
      res.dodgeBonus += g.dodgeBonus ?? 0;
      res.blockBonus += g.blockBonus ?? 0;
      res.lifestealRatio += g.lifestealRatio ?? 0;
      res.spellBoost += g.spellBoost ?? 0;
      res.postureBonus += g.postureBonus ?? 0;
      res.startingRage += g.startingRage ?? 0;
      addProperties(res.props, g.props);
    }

    const enchantId = brute.gearEnchants?.[gearId];
    if (enchantId && ENCHANTS[enchantId]) {
      const e = ENCHANTS[enchantId];
      res.enchantedCount += 1;
      addStats(res.statBonuses, getCraftStats(e, brute.level));
      res.damageReduction += e.damageReduction ?? 0;
      res.reflectRatio += e.reflectRatio ?? 0;
      res.critBonus += e.critBonus ?? 0;
      res.dodgeBonus += e.dodgeBonus ?? 0;
      res.counterBonus += e.counterBonus ?? 0;
      res.spellBoost += e.spellBoost ?? 0;
      res.postureBonus += e.postureBonus ?? 0;
      res.startingRage += e.startingRage ?? 0;
      addProperties(res.props, e.props);
    }
  }

  return res;
}
