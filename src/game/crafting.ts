import { GEAR } from './catalog';
import { Brute, BruteStats, EnchantId, GearId, GemId, Rarity } from './types';

export interface GemDef {
  id: GemId;
  name: string;
  shortName: string;
  color: string;
  shardCost: number;
  label: string;
  statBonuses?: Partial<BruteStats>;
  critBonus?: number;
  critDamageBonus?: number;
  dodgeBonus?: number;
  blockBonus?: number;
  lifestealRatio?: number;
  spellBoost?: number;
  postureBonus?: number;
  startingRage?: number;
}

export interface EnchantDef {
  id: EnchantId;
  name: string;
  shortName: string;
  color: string;
  shardCost: number;
  goldCost: number;
  label: string;
  statBonuses?: Partial<BruteStats>;
  damageReduction?: number;
  reflectRatio?: number;
  critBonus?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  spellBoost?: number;
  postureBonus?: number;
  startingRage?: number;
}

export const GEMS: Record<GemId, GemDef> = {
  rubis_furie: {
    id: 'rubis_furie',
    name: 'Rubis de Furie',
    shortName: 'Rubis',
    color: '#EF4444',
    shardCost: 15,
    label: '+3 Force · +8 Furie initiale',
    statBonuses: { strength: 3 },
    startingRage: 8,
  },
  emeraude_vent: {
    id: 'emeraude_vent',
    name: 'Émeraude du Vent',
    shortName: 'Émeraude',
    color: '#10B981',
    shardCost: 15,
    label: '+3 Agilité · +3 % Esquive',
    statBonuses: { agility: 3 },
    dodgeBonus: 0.03,
  },
  saphir_rempart: {
    id: 'saphir_rempart',
    name: 'Saphir du Rempart',
    shortName: 'Saphir',
    color: '#3B82F6',
    shardCost: 15,
    label: '+18 PV · +4 % Parade · +8 Posture',
    statBonuses: { hp: 18 },
    blockBonus: 0.04,
    postureBonus: 8,
  },
  amethyste_arcane: {
    id: 'amethyste_arcane',
    name: 'Améthyste Arcanique',
    shortName: 'Améthyste',
    color: '#A855F7',
    shardCost: 20,
    label: '+3 Rapidité · +4 % Puiss. Sorts',
    statBonuses: { speed: 3 },
    spellBoost: 0.04,
  },
  onyx_vampire: {
    id: 'onyx_vampire',
    name: 'Onyx Sanguinaire',
    shortName: 'Onyx',
    color: '#DC2626',
    shardCost: 25,
    label: '+14 PV · +3 % Vol de vie · +2 % Crit',
    statBonuses: { hp: 14 },
    lifestealRatio: 0.03,
    critBonus: 0.02,
  },
  topaze_execution: {
    id: 'topaze_execution',
    name: 'Topaze Brise-Garde',
    shortName: 'Topaze',
    color: '#F59E0B',
    shardCost: 25,
    label: '+2 Force · +2 Agilité · +6 % Dég. Crit',
    statBonuses: { strength: 2, agility: 2 },
    critDamageBonus: 0.06,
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
    label: '+26 PV · -2 % dégâts subis',
    statBonuses: { hp: 26 },
    damageReduction: 0.02,
  },
  rune_foudre: {
    id: 'rune_foudre',
    name: 'Rune de Foudre',
    shortName: 'Foudre',
    color: '#38BDF8',
    shardCost: 25,
    goldCost: 140,
    label: '+4 Rapidité · +3 % Contre',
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
    label: '+4 Force · +3 % Crit',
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
    label: '+4 Agilité · +3 % Esquive',
    statBonuses: { agility: 4 },
    dodgeBonus: 0.03,
  },
  rune_epines: {
    id: 'rune_epines',
    name: 'Rune d’Épines',
    shortName: 'Épines',
    color: '#22C55E',
    shardCost: 30,
    goldCost: 180,
    label: '+16 PV · +4 % Renvoi · +10 Posture',
    statBonuses: { hp: 16 },
    reflectRatio: 0.04,
    postureBonus: 10,
  },
  rune_surcharge: {
    id: 'rune_surcharge',
    name: 'Rune Astrale',
    shortName: 'Astrale',
    color: '#C084FC',
    shardCost: 35,
    goldCost: 220,
    label: '+3 Rapidité · +5 % Puiss. Sorts · +6 Furie',
    statBonuses: { speed: 3 },
    spellBoost: 0.05,
    startingRage: 6,
  },
};

export const ENCHANT_LIST: EnchantDef[] = Object.values(ENCHANTS);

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
  socketedGemCount: number;
  enchantedCount: number;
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
      if (g.statBonuses) {
        res.statBonuses.hp += g.statBonuses.hp ?? 0;
        res.statBonuses.strength += g.statBonuses.strength ?? 0;
        res.statBonuses.agility += g.statBonuses.agility ?? 0;
        res.statBonuses.speed += g.statBonuses.speed ?? 0;
        res.statBonuses.intelligence += g.statBonuses.intelligence ?? 0;
      }
      res.critBonus += g.critBonus ?? 0;
      res.critDamageBonus += g.critDamageBonus ?? 0;
      res.dodgeBonus += g.dodgeBonus ?? 0;
      res.blockBonus += g.blockBonus ?? 0;
      res.lifestealRatio += g.lifestealRatio ?? 0;
      res.spellBoost += g.spellBoost ?? 0;
      res.postureBonus += g.postureBonus ?? 0;
      res.startingRage += g.startingRage ?? 0;
    }

    const enchantId = brute.gearEnchants?.[gearId];
    if (enchantId && ENCHANTS[enchantId]) {
      const e = ENCHANTS[enchantId];
      res.enchantedCount += 1;
      if (e.statBonuses) {
        res.statBonuses.hp += e.statBonuses.hp ?? 0;
        res.statBonuses.strength += e.statBonuses.strength ?? 0;
        res.statBonuses.agility += e.statBonuses.agility ?? 0;
        res.statBonuses.speed += e.statBonuses.speed ?? 0;
        res.statBonuses.intelligence += e.statBonuses.intelligence ?? 0;
      }
      res.damageReduction += e.damageReduction ?? 0;
      res.reflectRatio += e.reflectRatio ?? 0;
      res.critBonus += e.critBonus ?? 0;
      res.dodgeBonus += e.dodgeBonus ?? 0;
      res.counterBonus += e.counterBonus ?? 0;
      res.spellBoost += e.spellBoost ?? 0;
      res.postureBonus += e.postureBonus ?? 0;
      res.startingRage += e.startingRage ?? 0;
    }
  }

  return res;
}
