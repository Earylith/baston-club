import {
  BASE_VITALITY,
  COMBAT_CAPS,
  getBruteCombatClass,
  getLevelWeaponMasteryMult,
  getWeaponQualityMult,
  NO_SHIELD_BONUS,
  VITALITY_MULT,
} from './balance';
import { computeEffectiveStats, computeGearBonuses } from './bruteGenerator';
import { WEAPONS } from './catalog';
import { computeCraftingBonuses } from './crafting';
import { computeActiveGearSets, computeAggregatedSetBonuses } from './gearSets';
import { INTELLIGENCE, RESOURCE, resourceKindOf } from './spells';
import { computeTalentBonuses, getOwnedTalentIds } from './talents';
import { AggregatedChampionSeals, computeChampionSealBonuses } from './champions';
import { Brute, ResourceKind, WeaponId } from './types';
import { getWeaponMasteryBonuses } from './weaponMastery';

export interface StatLineBreakdown {
  base: number;
  bonus: number;
  total: number;
}

export interface FullCombatStats {
  core: {
    hp: StatLineBreakdown;
    strength: StatLineBreakdown;
    agility: StatLineBreakdown;
    speed: StatLineBreakdown;
    intelligence: StatLineBreakdown;
  };
  // Offensif
  critChance: number;
  critCapped: boolean;
  critDamageMult: number;
  comboChance: number;
  lifestealRatio: number;
  lifestealCapped: boolean;
  spellBoost: number;
  intSpellPower: number;
  rangedDmgBonus: number;
  guardBreakBonus: number;
  noShieldActive: boolean;
  activeWeaponId: WeaponId | null;
  activeWeaponDmg: { min: number; max: number } | null;
  // Défensif
  dodgeChance: number;
  dodgeCapped: boolean;
  blockChance: number;
  blockCapped: boolean;
  counterChance: number;
  counterCapped: boolean;
  damageReduction: number;
  drCapped: boolean;
  spellResist: number;
  reflectRatio: number;
  reflectCapped: boolean;
  controlResist: number;
  // Ressources & Maîtrise
  maxPosture: number;
  startingRage: number;
  rageGainBonus: number;
  resourceKind: ResourceKind;
  resourceRegen: number;
  masteryRank: number;
  masteryDamagePct: number;
  // Sources actives (pour le récapitulatif)
  equippedGearCount: number;
  activeSetsCount: number;
  talentsCount: number;
  gemsCount: number;
  enchantsCount: number;
  championSeals: AggregatedChampionSeals;
  /** Part directe apportée par l'équipement + gemmes + enchantements + panoplies + talents */
  gearContribution: {
    dodgeBonus: number;
    blockBonus: number;
    counterBonus: number;
    critBonus: number;
    critDamageBonus: number;
    damageReduction: number;
    lifestealRatio: number;
    reflectRatio: number;
    spellBoost: number;
    postureBonus: number;
    startingRage: number;
    rageGainBonus: number;
    resourceRegen: number;
  };
}

function levelNormalized(value: number, level: number): number {
  return Math.max(0, value) / (8 + 1.6 * Math.max(1, level));
}

/**
 * Calcule l'ensemble des statistiques effectives et des taux réels de combat d'un combattant
 * (équipement, +1/+2/+3, gemmes, enchantements, panoplies, talents, passifs, classe, maîtrise,
 * bonus Mains Libres et plafonds PvP).
 * Les formules reflètent fidèlement CombatSession contre un adversaire équilibré de même niveau.
 */
export function computeFullCombatStats(brute: Brute): FullCombatStats {
  const cls = getBruteCombatClass(brute);
  const effective = computeEffectiveStats(brute);
  const gearBonuses = computeGearBonuses(brute);
  const setBonuses = computeAggregatedSetBonuses(brute);
  const talentBonuses = computeTalentBonuses(brute);
  const craftBonuses = computeCraftingBonuses(brute);
  const championSeals = computeChampionSealBonuses(brute);
  const activeSets = computeActiveGearSets(brute);

  const activeWeaponId: WeaponId | null =
    brute.favoriteWeapon && brute.weapons.includes(brute.favoriteWeapon)
      ? brute.favoriteWeapon
      : brute.weapons[0] ?? null;
  const weaponDef = activeWeaponId ? WEAPONS[activeWeaponId] : null;
  const mastery = getWeaponMasteryBonuses(brute, activeWeaponId);
  const hasSkill = (id: string) => brute.skills.includes(id);

  // Décomposition Base vs Bonus (PV inclut le socle BASE_VITALITY et VITALITY_MULT)
  const baseHpEffective = Math.round((brute.stats.hp + BASE_VITALITY) * VITALITY_MULT);
  const core = {
    hp: {
      base: baseHpEffective,
      bonus: Math.max(0, effective.hp - baseHpEffective),
      total: effective.hp,
    },
    strength: {
      base: brute.stats.strength,
      bonus: Math.max(0, effective.strength - brute.stats.strength),
      total: effective.strength,
    },
    agility: {
      base: brute.stats.agility,
      bonus: Math.max(0, effective.agility - brute.stats.agility),
      total: effective.agility,
    },
    speed: {
      base: brute.stats.speed,
      bonus: Math.max(0, effective.speed - brute.stats.speed),
      total: effective.speed,
    },
    intelligence: {
      base: brute.stats.intelligence ?? 0,
      bonus: Math.max(0, (effective.intelligence ?? 0) - (brute.stats.intelligence ?? 0)),
      total: effective.intelligence ?? 0,
    },
  };

  const intNorm = levelNormalized(effective.intelligence ?? 0, brute.level);
  const agiNorm = levelNormalized(effective.agility, brute.level);

  // Offensif
  const noShieldActive = !gearBonuses.hasShield;
  const hunterCrit =
    (hasSkill('instinct_chasseur') ? 0.08 : 0) +
    (hasSkill('oeil_lynx') ? 0.08 : 0) +
    (hasSkill('ombre_mortelle') ? 0.07 : 0);
  const classCrit =
    cls.critBonus + (weaponDef?.type === 'ranged' ? cls.rangedCritBonus : 0);
  const rawCrit =
    0.11 +
    gearBonuses.critBonus +
    mastery.critBonus +
    classCrit +
    (noShieldActive ? NO_SHIELD_BONUS.critBonus : 0) +
    hunterCrit +
    Math.min(0.22, 0.085 * agiNorm);
  const critChance = Math.min(COMBAT_CAPS.maxCritChance, rawCrit);

  const critDamageMult =
    1.5 +
    Math.min(
      0.46,
      gearBonuses.critDamageBonus +
        cls.critDmgBonus +
        mastery.critDamageBonus +
        (hasSkill('instinct_chasseur') ? 0.12 : 0) +
        (hasSkill('ombre_mortelle') ? 0.16 : 0)
    );

  const shieldComboMod = gearBonuses.hasShield
    ? -gearBonuses.comboPenalty
    : NO_SHIELD_BONUS.comboBonus;
  const rawCombo =
    (weaponDef ? weaponDef.comboChance : 0.24) +
    mastery.comboBonus +
    cls.comboBonus +
    shieldComboMod +
    (hasSkill('tornade') ? 0.25 : 0);
  const comboChance = Math.min(0.68, Math.max(0.04, rawCombo));

  const rawLifesteal =
    (hasSkill('vampirisme') ? 0.18 : 0) +
    (hasSkill('soif_sang') ? 0.1 : 0) +
    gearBonuses.lifestealRatio +
    (weaponDef?.lifestealRatio ?? 0);
  const lifestealRatio = Math.min(COMBAT_CAPS.maxLifestealRatio, rawLifesteal);

  const intSpellPower = INTELLIGENCE.spellPower * intNorm;
  const spellBoost =
    gearBonuses.spellBoost +
    mastery.spellBoost +
    (hasSkill('maitrise_arcanes') ? 0.1 : 0);

  const rangedDmgBonus =
    Math.max(0, cls.rangedDmgMult - 1) +
    setBonuses.rangedDmgBonus +
    talentBonuses.rangedDmgMult;
  const guardBreakBonus =
    cls.guardBreakBonus + setBonuses.guardBreakBonus + talentBonuses.guardBreakBonus;

  let activeWeaponDmg: { min: number; max: number } | null = null;
  if (weaponDef && activeWeaponId) {
    const upg = brute.weaponUpgrades?.[activeWeaponId] ?? 0;
    const mult =
      (1 + upg * COMBAT_CAPS.weaponDamageBonusPerTier) *
      getLevelWeaponMasteryMult(brute.level) *
      mastery.damageMult *
      getWeaponQualityMult(brute, activeWeaponId) *
      (1 + championSeals.weaponDamagePct) *
      (1 + championSeals.allDamagePct);
    activeWeaponDmg = {
      min: Math.round(weaponDef.minDmg * mult),
      max: Math.round(weaponDef.maxDmg * mult),
    };
  }

  // Défensif (contre un adversaire de niveau et précision équilibrés)
  const rawDodge =
    0.07 +
    gearBonuses.dodgeBonus +
    cls.dodgeBonus +
    mastery.dodgeBonus +
    (hasSkill('felin') ? 0.03 : 0) +
    (hasSkill('ombre_fuyante') ? 0.04 : 0);
  const dodgeChance = Math.min(COMBAT_CAPS.maxDodgeChance, Math.max(0.04, rawDodge));

  const rawBlock =
    0.06 +
    (hasSkill('mur_acier') ? 0.08 : 0) +
    gearBonuses.blockBonus +
    cls.blockBonus +
    mastery.blockBonus +
    (weaponDef ? weaponDef.blockBonus : 0);
  const blockChance = Math.min(COMBAT_CAPS.maxBlockChance, rawBlock);

  const rawCounter =
    0.1 +
    gearBonuses.counterBonus +
    mastery.counterBonus +
    (weaponDef ? weaponDef.counterBonus : 0.05) +
    (hasSkill('sixieme_sens') ? 0.18 : 0);
  const counterChance = Math.min(COMBAT_CAPS.maxCounterChance, rawCounter);

  const rawDr = (hasSkill('peau_renforcee') ? 0.12 : 0) + gearBonuses.damageReduction;
  const damageReduction = Math.min(COMBAT_CAPS.maxDamageReduction, rawDr);

  const spellResist = Math.min(
    0.5,
    gearBonuses.damageReduction * 0.55 +
      (hasSkill('peau_renforcee') ? 0.08 : 0) +
      (gearBonuses.hasShield ? 0.08 : 0) +
      Math.min(0.1, effective.agility * 0.0009) +
      cls.spellResist +
      setBonuses.spellResist +
      talentBonuses.spellResist +
      championSeals.spellResist +
      Math.min(INTELLIGENCE.spellResistMax, INTELLIGENCE.spellResist * intNorm)
  );

  const rawReflect = gearBonuses.reflectRatio;
  const reflectRatio = Math.min(COMBAT_CAPS.maxReflectRatio, rawReflect);

  const controlResist = Math.min(
    INTELLIGENCE.controlResistMax,
    INTELLIGENCE.controlResist * intNorm
  );

  // Ressources & Posture
  const maxPosture =
    100 +
    gearBonuses.postureBonus +
    cls.postureBonus +
    (hasSkill('mur_acier') ? 22 : 0);
  const startingRage = Math.min(100, 20 + gearBonuses.startingRage);
  const rageGainBonus = gearBonuses.rageGainBonus + cls.rageGainBonus;
  const resourceKind = resourceKindOf(cls.id);
  const resourceRegen =
    RESOURCE[resourceKind].regen +
    RESOURCE[resourceKind].intRegen * intNorm +
    Math.min(
      RESOURCE.maxBonusRegen,
      gearBonuses.resourceRegen + (hasSkill('esprit_vif') ? 4 : 0)
    );

  const eq = brute.equippedGear ?? {};
  const equippedGearCount = [
    eq.helm,
    eq.shoulders,
    eq.armor,
    eq.gloves,
    eq.amulet,
    eq.shield,
  ].filter(Boolean).length;

  return {
    core,
    critChance,
    critCapped: rawCrit >= COMBAT_CAPS.maxCritChance - 0.0005,
    critDamageMult,
    comboChance,
    lifestealRatio,
    lifestealCapped: rawLifesteal >= COMBAT_CAPS.maxLifestealRatio - 0.0005,
    spellBoost,
    intSpellPower,
    rangedDmgBonus,
    guardBreakBonus,
    noShieldActive,
    activeWeaponId,
    activeWeaponDmg,
    dodgeChance,
    dodgeCapped: rawDodge >= COMBAT_CAPS.maxDodgeChance - 0.0005,
    blockChance,
    blockCapped: rawBlock >= COMBAT_CAPS.maxBlockChance - 0.0005,
    counterChance,
    counterCapped: rawCounter >= COMBAT_CAPS.maxCounterChance - 0.0005,
    damageReduction,
    drCapped: rawDr >= COMBAT_CAPS.maxDamageReduction - 0.0005,
    spellResist,
    reflectRatio,
    reflectCapped: rawReflect >= COMBAT_CAPS.maxReflectRatio - 0.0005,
    controlResist,
    maxPosture,
    startingRage,
    rageGainBonus,
    resourceKind,
    resourceRegen,
    masteryRank: mastery.rank,
    masteryDamagePct: Math.round((mastery.damageMult - 1) * 100),
    equippedGearCount,
    activeSetsCount: activeSets.filter((s) => s.activeTiers.length > 0).length,
    talentsCount: getOwnedTalentIds(brute).length,
    gemsCount: craftBonuses.socketedGemCount,
    enchantsCount: craftBonuses.enchantedCount,
    championSeals,
    gearContribution: {
      dodgeBonus: gearBonuses.dodgeBonus,
      blockBonus: gearBonuses.blockBonus,
      counterBonus: gearBonuses.counterBonus,
      critBonus: gearBonuses.critBonus,
      critDamageBonus: gearBonuses.critDamageBonus,
      damageReduction: gearBonuses.damageReduction,
      lifestealRatio: gearBonuses.lifestealRatio,
      reflectRatio: gearBonuses.reflectRatio,
      spellBoost: gearBonuses.spellBoost,
      postureBonus: gearBonuses.postureBonus,
      startingRage: gearBonuses.startingRage,
      rageGainBonus: gearBonuses.rageGainBonus,
      resourceRegen: gearBonuses.resourceRegen,
    },
  };
}
