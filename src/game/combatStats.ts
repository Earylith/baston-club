import {
  AttributeEffects,
  attributeEffects,
  BASE_CHANCE,
  scalingList,
  scalingValue,
  share,
  weaponScaling,
} from './attributes';
import {
  BASE_POSTURE,
  BASE_VITALITY,
  BLOCKED_SHARE,
  COMBAT_CAPS,
  getBruteCombatClass,
  getClassPowerMult,
  getLevelWeaponMasteryMult,
  getWeaponQualityMult,
  NO_SHIELD_BONUS,
  VITALITY_MULT,
} from './balance';
import { computeEffectiveStats, computeGearBonuses } from './bruteGenerator';
import { WEAPONS } from './catalog';
import { computeCraftingBonuses } from './crafting';
import { computeActiveGearSets, computeAggregatedSetBonuses } from './gearSets';
import { PASSIVE_POINTS } from './points';
import { addProperties, listProperties, PropertyId, PropertyMap, propertyValue } from './properties';
import { ARCANE_MELEE_MULT, ARCANE_SHOT_MULT, RESOURCE, resourceKindOf } from './spells';
import { computeTalentBonuses, getOwnedTalentIds } from './talents';
import { AggregatedChampionSeals, computeChampionSealBonuses } from './champions';
import { Brute, BruteStats, ResourceKind, WeaponId } from './types';
import { getWeaponMasteryBonuses } from './weaponMastery';

export interface StatLineBreakdown {
  base: number;
  bonus: number;
  total: number;
}

/** Les valeurs qui se cumulent en points. */
export type PointStat =
  | 'crit' | 'critDamage' | 'combo' | 'dodge' | 'block' | 'counter' | 'damageReduction' | 'lifesteal' | 'reflect' | 'spellBoost';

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
  critDamageMult: number;
  comboChance: number;
  lifestealRatio: number;
  spellBoost: number;
  intSpellPower: number;
  rangedDmgBonus: number;
  guardBreakBonus: number;
  noShieldActive: boolean;
  activeWeaponId: WeaponId | null;
  activeWeaponDmg: { min: number; max: number } | null;
  /** Dégâts d'un coup simple avant l'armure adverse : arme, affinité, Force, classe et mains libres. */
  hitDmg: { min: number; max: number; avg: number };
  /** Part des caractéristiques dans ce coup (0 à 1). */
  hitStatShare: number;
  /** Affinités de l'arme en main, de la plus forte à la plus faible. */
  scaling: ReturnType<typeof scalingList>;
  /** Ce que ses caractéristiques lui apportent (voir attributes.ts). */
  attributes: AttributeEffects;
  /** Rythme : tours joués quand un combattant moyen de son niveau en joue 10. */
  turnsPerTen: number;
  /** Dégâts de posture (1 = référence). */
  postureDmgMult: number;
  /** Part des dégâts qu'il encaisse encore sur un coup paré. */
  blockedShare: number;
  /** Brûlures, poisons et saignements infligés (1 = référence). */
  afflictionMult: number;
  /** Ses soins et ses barrières (1 = référence). */
  healingMult: number;
  /** Points cumulés derrière chaque pourcentage (100 points = 50 %, voir share). */
  points: Record<PointStat, number>;
  /** Propriétés uniques actives, arme en main comprise, sous leur plafond. */
  properties: { id: PropertyId; value: number; capped: boolean }[];
  // Défensif
  dodgeChance: number;
  blockChance: number;
  counterChance: number;
  damageReduction: number;
  spellResist: number;
  reflectRatio: number;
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

/**
 * Calcule l'ensemble des statistiques effectives et des taux réels de combat d'un combattant
 * (équipement, +1/+2/+3, gemmes, enchantements, panoplies, talents, passifs, classe, maîtrise,
 * bonus Mains Libres).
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

  const attr = attributeEffects(effective, brute.level);
  const intNorm = attr.norm.intelligence;
  const prop = (id: PropertyId) => propertyValue(id, gearBonuses.props, weaponDef?.props);

  // Offensif
  const noShieldActive = !gearBonuses.hasShield;
  const hunterCrit =
    (hasSkill('instinct_chasseur') ? PASSIVE_POINTS.instinct_chasseur.critBonus : 0) +
    (hasSkill('oeil_lynx') ? PASSIVE_POINTS.oeil_lynx.critBonus : 0) +
    (hasSkill('ombre_mortelle') ? PASSIVE_POINTS.ombre_mortelle.critBonus : 0);
  const classCrit =
    cls.critBonus + (weaponDef?.type === 'ranged' ? cls.rangedCritBonus : 0);
  const rawCrit =
    BASE_CHANCE.crit +
    gearBonuses.critBonus +
    mastery.critBonus +
    classCrit +
    (noShieldActive ? NO_SHIELD_BONUS.critBonus : 0) +
    hunterCrit +
    attr.crit;
  const critChance = share(rawCrit);

  const rawCritDamage =
    gearBonuses.critDamageBonus +
      cls.critDmgBonus +
      mastery.critDamageBonus +
      (hasSkill('instinct_chasseur') ? PASSIVE_POINTS.instinct_chasseur.critDamageBonus : 0) +
      (hasSkill('ombre_mortelle') ? PASSIVE_POINTS.ombre_mortelle.critDamageBonus : 0);
  const critDamageMult = 1.5 + share(rawCritDamage) + attr.critDamage;

  const shieldComboMod = gearBonuses.hasShield
    ? -gearBonuses.comboPenalty
    : NO_SHIELD_BONUS.comboBonus;
  const rawCombo =
    (weaponDef ? weaponDef.comboChance : 0.24) +
    mastery.comboBonus +
    cls.comboBonus +
    shieldComboMod +
    (hasSkill('tornade') ? PASSIVE_POINTS.tornade.comboBonus : 0) +
    (weaponDef?.type === 'ranged' && hasSkill('tir_jumele') ? PASSIVE_POINTS.tir_jumele.comboBonus : 0) +
    attr.combo;
  const comboChance = share(rawCombo);

  const rawLifesteal =
    (hasSkill('vampirisme') ? PASSIVE_POINTS.vampirisme.lifestealRatio : 0) +
    (hasSkill('soif_sang') ? PASSIVE_POINTS.soif_sang.lifestealRatio : 0) +
    gearBonuses.lifestealRatio +
    (weaponDef?.lifestealRatio ?? 0);
  const lifestealRatio = share(rawLifesteal);

  const intSpellPower = attr.spellPower;
  const rawSpellBoost =
    gearBonuses.spellBoost +
    mastery.spellBoost +
    (hasSkill('maitrise_arcanes') ? PASSIVE_POINTS.maitrise_arcanes.spellBoost : 0);
  const spellBoost = share(rawSpellBoost);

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

  // Un coup simple, tel que le moteur le calcule avant l'armure de la cible.
  const wUpg = activeWeaponId ? brute.weaponUpgrades?.[activeWeaponId] ?? 0 : 0;
  const weaponMult =
    getLevelWeaponMasteryMult(brute.level) *
    (weaponDef
      ? (1 + wUpg * COMBAT_CAPS.weaponDamageBonusPerTier) *
        mastery.damageMult *
        getWeaponQualityMult(brute, activeWeaponId) *
        (1 + championSeals.weaponDamagePct)
      : 1);
  const statPart =
    (scalingValue(weaponScaling(weaponDef), effective) + effective.hp * prop('poids')) *
    (weaponDef?.guaranteedDouble ? 0.72 : 1);
  const kindMult =
    weaponDef?.type === 'arcane'
      ? (1 + spellBoost * 0.5) * cls.arcaneDmgMult * (weaponDef.melee ? ARCANE_MELEE_MULT : ARCANE_SHOT_MULT)
      : weaponDef?.type === 'ranged'
      ? cls.rangedDmgMult * (1 + setBonuses.rangedDmgBonus + talentBonuses.rangedDmgMult)
      : cls.meleeDmgMult * (1 + talentBonuses.meleeDmgMult);
  const allMult =
    kindMult *
    (1 + attr.impact) *
    (weaponDef && hasSkill('maitre_armes') ? 1.22 : 1) *
    (weaponDef && hasSkill('force_herculeenne') ? 1.12 : 1) *
    getClassPowerMult(cls.id, brute.level) *
    (noShieldActive ? NO_SHIELD_BONUS.damageMult : 1) *
    (1 + championSeals.allDamagePct);
  const hitOf = (dmg: number) => (dmg * weaponMult + statPart) * allMult;
  const hitDmg = {
    min: Math.round(hitOf(weaponDef ? weaponDef.minDmg : 7)),
    max: Math.round(hitOf(weaponDef ? weaponDef.maxDmg : 11)),
    avg: hitOf(weaponDef ? (weaponDef.minDmg + weaponDef.maxDmg) / 2 : 9),
  };
  const hitStatShare = hitDmg.avg > 0 ? (statPart * allMult) / hitDmg.avg : 0;

  // Défensif : l'esquive avant la précision de l'adversaire
  const rawDodge =
    BASE_CHANCE.dodge +
    gearBonuses.dodgeBonus +
    cls.dodgeBonus +
    mastery.dodgeBonus +
    (hasSkill('felin') ? PASSIVE_POINTS.felin.dodgeBonus : 0) +
    (hasSkill('ombre_fuyante') ? PASSIVE_POINTS.ombre_fuyante.dodgeBonus : 0) +
    attr.dodge;
  const dodgeChance = Math.max(0.03, share(rawDodge));

  const rawBlock =
    0.06 +
    (hasSkill('mur_acier') ? PASSIVE_POINTS.mur_acier.blockBonus : 0) +
    gearBonuses.blockBonus +
    cls.blockBonus +
    mastery.blockBonus +
    (weaponDef ? weaponDef.blockBonus : 0);
  const blockChance = share(rawBlock);

  const rawCounter =
    BASE_CHANCE.counter +
    gearBonuses.counterBonus +
    mastery.counterBonus +
    (weaponDef ? weaponDef.counterBonus : 0.05) +
    (hasSkill('sixieme_sens') ? PASSIVE_POINTS.sixieme_sens.counterBonus : 0) +
    attr.counter;
  const counterChance = share(rawCounter);

  const rawDr = (hasSkill('peau_renforcee') ? PASSIVE_POINTS.peau_renforcee.damageReduction : 0) + gearBonuses.damageReduction;
  const damageReduction = share(rawDr);

  const spellResist = Math.min(
    0.5,
    share(gearBonuses.damageReduction) * 0.6 +
      (hasSkill('peau_renforcee') ? 0.08 : 0) +
      (gearBonuses.hasShield ? 0.08 : 0) +
      cls.spellResist +
      setBonuses.spellResist +
      talentBonuses.spellResist +
      championSeals.spellResist +
      attr.spellResist
  );

  const rawReflect = gearBonuses.reflectRatio;
  const reflectRatio = share(rawReflect);

  const controlResist = Math.min(0.6, attr.controlResist + prop('tenacite'));

  // Ressources & Posture
  const maxPosture =
    BASE_POSTURE +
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

  const allProps: PropertyMap = {};
  addProperties(allProps, gearBonuses.props);
  addProperties(allProps, weaponDef?.props);
  const properties = listProperties(allProps).map((p) => ({
    id: p.id,
    value: prop(p.id),
    capped: p.value >= p.def.cap - 1e-6,
  }));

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
    critDamageMult,
    comboChance,
    lifestealRatio,
    spellBoost,
    intSpellPower,
    rangedDmgBonus,
    guardBreakBonus,
    noShieldActive,
    activeWeaponId,
    activeWeaponDmg,
    hitDmg,
    hitStatShare,
    scaling: scalingList(weaponDef),
    attributes: attr,
    turnsPerTen: (10 * attr.pace) / averagePace(brute.level),
    postureDmgMult: 1 + attr.posture + prop('briseur'),
    blockedShare: (gearBonuses.hasShield ? BLOCKED_SHARE.shield : BLOCKED_SHARE.weapon) * (1 - attr.guard),
    afflictionMult: 1 + talentBonuses.dotDamageMult + attr.affliction + prop('contagion'),
    healingMult: 1 + attr.healing,
    points: {
      crit: rawCrit,
      critDamage: rawCritDamage,
      combo: rawCombo,
      dodge: rawDodge,
      block: rawBlock,
      counter: rawCounter,
      damageReduction: rawDr,
      lifesteal: rawLifesteal,
      reflect: rawReflect,
      spellBoost: rawSpellBoost,
    },
    properties,
    dodgeChance,
    blockChance,
    counterChance,
    damageReduction,
    spellResist,
    reflectRatio,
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

/** Rythme d'un combattant moyen (Rapidité de profil équilibré) à ce niveau. */
function averagePace(level: number): number {
  const avg = 8 + 1.6 * Math.max(1, level);
  return attributeEffects({ hp: 0, strength: avg, agility: avg, speed: avg, intelligence: avg }, level).pace;
}

export interface StatGain {
  key: string;
  label: string;
  before: string;
  after: string;
  /** en faveur du combattant (toutes les lignes sont écrites pour que « plus » soit « mieux ») */
  better: boolean;
}

/**
 * Ce que change vraiment un gain de caractéristique sur CE combattant, avec son arme et ses pièces :
 * sa fiche avant et après, ligne à ligne. Sert au camp d'entraînement et à la montée de niveau.
 */
export function describeStatGain(brute: Brute, delta: Partial<BruteStats>): StatGain[] {
  const stats = { ...brute.stats };
  for (const k of Object.keys(delta) as (keyof BruteStats)[]) stats[k] = (stats[k] ?? 0) + (delta[k] ?? 0);
  const a = computeFullCombatStats(brute);
  const b = computeFullCombatStats({ ...brute, stats });
  const out: StatGain[] = [];
  const num = (v: number, digits: number) =>
    v.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const line = (key: string, label: string, x: number, y: number, kind: 'n' | 'n1' | '%' | '+%') => {
    const base = kind === 'n' ? 0 : 1;
    // Un effet petit mais réel ne doit pas disparaître derrière l'arrondi : une ou deux décimales de plus.
    for (let digits = base; digits <= base + 2; digits++) {
      const fmt = (v: number) =>
        kind === 'n' || kind === 'n1' ? num(v, digits) : `${kind === '+%' ? '+' : ''}${num(v * 100, digits)} %`;
      const before = fmt(x);
      const after = fmt(y);
      if (before === after) continue;
      out.push({ key, label, before, after, better: y > x });
      return;
    }
  };
  line('hp', 'PV en combat', a.core.hp.total, b.core.hp.total, 'n');
  line('hit', 'Dégâts par coup', a.hitDmg.avg, b.hitDmg.avg, 'n1');
  line('spell', 'Sorts, techniques et spécial', a.intSpellPower, b.intSpellPower, '+%');
  line('crit', 'Chance de critique', a.critChance, b.critChance, '%');
  line('critDmg', 'Dégâts critiques', a.critDamageMult - 1, b.critDamageMult - 1, '+%');
  line('turns', 'Tours joués (pour 10)', a.turnsPerTen, b.turnsPerTen, 'n1');
  line('combo', 'Enchaînement', a.comboChance, b.comboChance, '%');
  line('dodge', 'Esquive', a.dodgeChance, b.dodgeChance, '%');
  line('precision', 'Précision', a.attributes.precision, b.attributes.precision, '%');
  line('counter', 'Contre', a.counterChance, b.counterChance, '%');
  line('posture', 'Dégâts de posture', a.postureDmgMult - 1, b.postureDmgMult - 1, '+%');
  line('guard', 'Solidité de la parade', 1 - a.blockedShare, 1 - b.blockedShare, '%');
  line('affliction', 'Brûlures, poisons, saignements', a.afflictionMult - 1, b.afflictionMult - 1, '+%');
  line('healing', 'Soins et barrières', a.healingMult - 1, b.healingMult - 1, '+%');
  line('control', 'Résistance aux contrôles', a.controlResist, b.controlResist, '%');
  line('spellResist', 'Résistance aux sorts', a.spellResist, b.spellResist, '%');
  line('regen', a.resourceKind === 'mana' ? 'Mana par tour' : 'Énergie par tour', a.resourceRegen, b.resourceRegen, 'n1');
  return out;
}
