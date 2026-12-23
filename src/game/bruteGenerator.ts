import { getStatAffinity } from './statAffinity';
import { DEFAULT_ELO, ELO_REV, getBotElo, type Care } from './elo';
import { getRivalPetLevel } from './pets';
import {
  ACCESSORY_STYLES,
  BEARD_STYLES,
  EYE_PALETTE,
  GEAR,
  GEAR_LIST,
  HAIR_PALETTE,
  HAIR_STYLES,
  LEAGUES,
  OUTFIT_PRIMARY_PALETTE,
  OUTFIT_SECONDARY_PALETTE,
  OUTFIT_STYLES,
  PET_LIST,
  SKILL_LIST,
  SKILLS,
  SKIN_PALETTE,
  STARTER_ORIGINS,
  WAR_PAINT_STYLES,
  WEAPON_LIST,
  WEAPONS,
} from './catalog';
import {
  BASE_VITALITY,
  getPassiveStatScale,
  VITALITY_MULT,
  settleHp,
  canClassUseItem,
  COMBAT_CAPS,
  COMBAT_CLASSES,
  getBruteCombatClass,
  getItemMinLevel,
  getRemainingTrainingForLevel,
  getScaledGearStats,
  getWeaponQuality,
  getWeaponQualityInfo,
  getWeaponQualityMult,
  MAX_LEVEL,
  MAX_WEAPON_QUALITY,
  MIN_WEAPON_QUALITY,
  WEAPON_QUALITY_ALL,
} from './balance';
import { MASTERY_RANK_XP, MAX_MASTERY_RANK } from './weaponMastery';
import { KIT_REV } from './classContent';
import { scalingValue, weaponScaling } from './attributes';
import { BUILD_CRAFT, BuildDef, buildOf, getClassBuilds, standardBuild } from './builds';
import { THEME_AGES, themePieceId } from './themeGear';
import { addProperties, PropertyMap } from './properties';
import { computeAggregatedSetBonuses } from './gearSets';
import { computeTalentBonuses, getAvailableTalents, getClassTalentTree, getOwnedTalentIds } from './talents';
import { computeCraftingBonuses } from './crafting';
import { computeChampionSealBonuses, getChampionProfile } from './champions';
import { drawRivalName, isWomanName } from './rivalNames';
import {
  BossDef,
  Brute,
  BruteAppearance,
  BruteStats,
  BuildClassId,
  EquippedGear,
  GearId,
  LeagueDef,
  LevelUpChoice,
  PetId,
  Rarity,
  SkillId,
  WeaponId,
} from './types';

export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

/** Une copie de la liste, mélangée. */
export function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function randomAppearance(seed: number): BruteAppearance {
  const rng = createRng(seed);
  const builds: BruteAppearance['build'][] = ['agile', 'balanced', 'heavy'];
  return {
    skinColor: pick(rng, SKIN_PALETTE),
    hairStyle: pick(rng, HAIR_STYLES).id,
    hairColor: pick(rng, HAIR_PALETTE),
    outfitStyle: pick(rng, OUTFIT_STYLES).id,
    primaryColor: pick(rng, OUTFIT_PRIMARY_PALETTE),
    secondaryColor: pick(rng, OUTFIT_SECONDARY_PALETTE),
    accessory: pick(rng, ACCESSORY_STYLES).id,
    build: pick(rng, builds),
    beardStyle: rng() < 0.55 ? 'none' : pick(rng, BEARD_STYLES).id,
    warPaint: rng() < 0.6 ? 'none' : pick(rng, WAR_PAINT_STYLES).id,
    eyeColor: pick(rng, EYE_PALETTE),
  };
}

/** Niveaux déjà gagnés mais pas encore pris : l'expérience reste, on peut les rattraper tous d'affilée. */
export function countPendingLevelUps(brute: Pick<Brute, 'level' | 'xp'>, untilLevel = MAX_LEVEL): number {
  let level = brute.level;
  let xp = brute.xp;
  let count = 0;
  while (level < Math.min(MAX_LEVEL, untilLevel)) {
    const need = getXpForNextLevel(level);
    if (xp < need) break;
    xp -= need;
    level++;
    count++;
  }
  return count;
}

export function getXpForNextLevel(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  const lv = Math.max(1, Math.floor(level));
  return Math.max(
    8,
    Math.round(
      5 +
        lv * 2.2 +
        lv * lv * 0.28 +
        Math.pow(Math.max(0, lv - 8), 2.02) * 0.14
    )
  );
}

export function getLeagueForLevel(level: number): LeagueDef {
  let current = LEAGUES[0];
  for (const league of LEAGUES) {
    if (level >= league.minLevel) current = league;
  }
  return current;
}

export function getTrainingCost(
  stat: keyof BruteStats,
  currentVal: number,
  _classId?: BuildClassId
): number {
  if (stat === 'hp') {
    return Math.round((35 + Math.max(0, currentVal - 75) * 1.0) / 5) * 5;
  }
  return Math.round((60 + Math.max(0, currentVal - 4) * 20) / 5) * 5;
}

export function trainBruteStat(brute: Brute, stat: keyof BruteStats): Brute | null {
  if (getRemainingTrainingForLevel(brute) <= 0) return null;
  const classId = getBruteCombatClass(brute).id;
  const cost = getTrainingCost(stat, brute.stats[stat], classId);
  if (brute.gold < cost) return null;
  const delta = stat === 'hp' ? LEVEL_UP_TUNING.trainHpPerPoint : 1;
  return {
    ...brute,
    gold: brute.gold - cost,
    trainingUsed: (brute.trainingUsed ?? 0) + 1,
    stats: {
      ...brute.stats,
      [stat]: brute.stats[stat] + delta,
    },
  };
}

/** Plusieurs séances d'affilée : combien l'or et le niveau en permettent, leur prix total et le résultat. */
export function planTraining(
  brute: Brute,
  stat: keyof BruteStats,
  sessions: number
): { brute: Brute; sessions: number; cost: number; gain: number } {
  let out = brute;
  let done = 0;
  while (done < sessions) {
    const next = trainBruteStat(out, stat);
    if (!next) break;
    out = next;
    done++;
  }
  return { brute: out, sessions: done, cost: brute.gold - out.gold, gain: out.stats[stat] - brute.stats[stat] };
}

export interface AggregatedGearBonuses {
  damageReduction: number;
  reflectRatio: number;
  lifestealRatio: number;
  critBonus: number;
  critDamageBonus: number;
  dodgeBonus: number;
  counterBonus: number;
  blockBonus: number;
  comboPenalty: number;
  spellBoost: number;
  postureBonus: number;
  startingRage: number;
  rageGainBonus: number;
  /** mana ou énergie rendue en plus à chaque tour */
  resourceRegen: number;
  /** un vrai bouclier en main gauche (carquois, grimoire, main-gauche et trophée n'en sont pas) */
  hasShield: boolean;
  /** propriétés uniques des pièces, ensembles, gemmes et runes (celles de l'arme s'y ajoutent en combat) */
  props: PropertyMap;
}

export const MAX_EQUIPPED_SPELLS = 4;

export function getEquippedActiveSpells(brute: Brute): SkillId[] {
  const ownedActive = brute.skills.filter((s) => SKILLS[s]?.kind === 'active');
  if (brute.equippedSpells && brute.equippedSpells.length > 0) {
    const valid = brute.equippedSpells.filter((s) => ownedActive.includes(s));
    if (valid.length > 0) return valid.slice(0, MAX_EQUIPPED_SPELLS);
  }
  return ownedActive.slice(0, MAX_EQUIPPED_SPELLS);
}

export function computeGearBonuses(brute: Brute): AggregatedGearBonuses {
  const result: AggregatedGearBonuses = {
    damageReduction: 0,
    reflectRatio: 0,
    lifestealRatio: 0,
    critBonus: 0,
    critDamageBonus: 0,
    dodgeBonus: 0,
    counterBonus: 0,
    blockBonus: 0,
    comboPenalty: 0,
    spellBoost: 0,
    postureBonus: 0,
    startingRage: 0,
    rageGainBonus: 0,
    resourceRegen: 0,
    hasShield: false,
    props: {},
  };
  const eq = brute.equippedGear;
  if (eq) {
    const offhand = eq.shield ? GEAR[eq.shield] : undefined;
    result.hasShield = Boolean(offhand && (offhand.offhand ?? 'shield') === 'shield');
    for (const id of [eq.helm, eq.shoulders, eq.armor, eq.gloves, eq.amulet, eq.shield]) {
      if (!id) continue;
      const def = GEAR[id];
      if (!def) continue;
      const tier = Math.max(0, Math.min(COMBAT_CAPS.maxUpgradeTier, brute.gearUpgrades?.[id] ?? 0));
      const tierRatio = tier * COMBAT_CAPS.gearPassiveBonusPerTier;
      result.damageReduction += (def.damageReduction ?? 0) + (def.damageReduction ? tierRatio : 0);
      result.reflectRatio += (def.reflectRatio ?? 0) + (def.reflectRatio ? tierRatio : 0);
      result.lifestealRatio += (def.lifestealRatio ?? 0) + (def.lifestealRatio ? tierRatio : 0);
      result.critBonus += (def.critBonus ?? 0) + (def.critBonus ? tierRatio : 0);
      result.critDamageBonus += (def.critDamageBonus ?? 0) + (def.critDamageBonus ? tier * 0.04 : 0);
      result.dodgeBonus += (def.dodgeBonus ?? 0) + (def.dodgeBonus ? tierRatio : 0);
      result.counterBonus += (def.counterBonus ?? 0) + (def.counterBonus ? tierRatio : 0);
      result.blockBonus += (def.blockBonus ?? 0) + (def.blockBonus ? tierRatio : 0);
      result.comboPenalty += def.comboPenalty ?? 0;
      result.spellBoost += (def.spellBoost ?? 0) + (def.spellBoost ? tier * 0.02 : 0);
      result.resourceRegen += def.resourceRegen ?? 0;
      result.postureBonus += (def.postureBonus ?? 0) + tier * 5;
      result.startingRage += (def.startingRage ?? 0) + (def.startingRage ? tier * 4 : 0);
      result.rageGainBonus += (def.rageGainBonus ?? 0) + (def.rageGainBonus ? tier * 0.03 : 0);
      // La forge renforce aussi les propriétés uniques : +10 % de leur valeur par niveau.
      addProperties(result.props, def.props, 1 + tier * COMBAT_CAPS.propertyBonusPerTier);
    }

    // Add unlocked Armor Set (Panoplie) bonuses before applying PvP combat caps
    const setBonuses = computeAggregatedSetBonuses(brute);
    result.damageReduction += setBonuses.damageReduction;
    result.reflectRatio += setBonuses.reflectRatio;
    result.lifestealRatio += setBonuses.lifestealRatio;
    result.critBonus += setBonuses.critBonus;
    result.critDamageBonus += setBonuses.critDamageBonus;
    result.dodgeBonus += setBonuses.dodgeBonus;
    result.counterBonus += setBonuses.counterBonus;
    result.blockBonus += setBonuses.blockBonus;
    result.spellBoost += setBonuses.spellBoost;
    result.postureBonus += setBonuses.postureBonus;
    result.startingRage += setBonuses.startingRage;
    result.rageGainBonus += setBonuses.rageGainBonus;
    result.resourceRegen += setBonuses.resourceRegen;
    addProperties(result.props, setBonuses.props);

    // Add socketed Gems & Forge Enchantments
    const craftBonuses = computeCraftingBonuses(brute);
    result.damageReduction += craftBonuses.damageReduction;
    result.reflectRatio += craftBonuses.reflectRatio;
    result.lifestealRatio += craftBonuses.lifestealRatio;
    result.critBonus += craftBonuses.critBonus;
    result.critDamageBonus += craftBonuses.critDamageBonus;
    result.dodgeBonus += craftBonuses.dodgeBonus;
    result.counterBonus += craftBonuses.counterBonus;
    result.blockBonus += craftBonuses.blockBonus;
    result.spellBoost += craftBonuses.spellBoost;
    result.postureBonus += craftBonuses.postureBonus;
    result.startingRage += craftBonuses.startingRage;
    addProperties(result.props, craftBonuses.props);
  }

  // Add Class Talent Tree combat bonuses (applies even without gear equipped)
  const talentBonuses = computeTalentBonuses(brute);
  result.damageReduction += talentBonuses.damageReduction;
  result.reflectRatio += talentBonuses.reflectRatio;
  result.lifestealRatio += talentBonuses.lifestealRatio;
  result.critBonus += talentBonuses.critBonus;
  result.critDamageBonus += talentBonuses.critDamageBonus;
  result.dodgeBonus += talentBonuses.dodgeBonus;
  result.counterBonus += talentBonuses.counterBonus;
  result.blockBonus += talentBonuses.blockBonus;
  result.spellBoost += talentBonuses.spellDmgMult;
  result.postureBonus += talentBonuses.postureBonus;
  result.startingRage += talentBonuses.startingRage;
  result.rageGainBonus += talentBonuses.rageGainBonus;

  // Add permanent PvE Champion Seal bonuses (exclusifs aux victoires sur les Champions)
  const sealBonuses = computeChampionSealBonuses(brute);
  result.damageReduction += sealBonuses.damageReduction;
  result.lifestealRatio += sealBonuses.lifestealRatio;
  result.critBonus += sealBonuses.critBonus;
  result.critDamageBonus += sealBonuses.critDamageBonus;
  result.dodgeBonus += sealBonuses.dodgeBonus;
  result.counterBonus += sealBonuses.counterBonus;
  result.blockBonus += sealBonuses.blockBonus;
  result.spellBoost += sealBonuses.spellBoost;
  result.postureBonus += sealBonuses.postureBonus;
  result.startingRage += sealBonuses.startingRage;

  // Des points, pas des parts : la règle share() (attributes.ts) les convertit en combat.
  return result;
}

export function computeEffectiveStats(brute: Brute): BruteStats {
  let hp = brute.stats.hp + BASE_VITALITY;
  let strength = brute.stats.strength;
  let agility = brute.stats.agility;
  let speed = brute.stats.speed;
  let intelligence = brute.stats.intelligence ?? 0;

  const passiveScale = getPassiveStatScale(brute.level);
  for (const skillId of brute.skills) {
    const def = SKILLS[skillId];
    if (def?.statBonuses) {
      hp += def.statBonuses.hp ?? 0;
      strength += Math.round((def.statBonuses.strength ?? 0) * passiveScale);
      agility += Math.round((def.statBonuses.agility ?? 0) * passiveScale);
      speed += Math.round((def.statBonuses.speed ?? 0) * passiveScale);
      intelligence += Math.round((def.statBonuses.intelligence ?? 0) * passiveScale);
    }
  }

  const eq = brute.equippedGear;
  if (eq) {
    for (const gearId of [eq.helm, eq.shoulders, eq.armor, eq.gloves, eq.amulet, eq.shield]) {
      if (!gearId) continue;
      const g = GEAR[gearId];
      if (!g) continue;
      const tier = brute.gearUpgrades?.[gearId] ?? 0;
      const scaled = getScaledGearStats(g, tier);
      hp += scaled.hp;
      strength += scaled.strength;
      agility += scaled.agility;
      speed += scaled.speed;
      intelligence += scaled.intelligence;
    }
  }

  // Add unlocked Armor Set (Panoplie) stat bonuses
  const setBonuses = computeAggregatedSetBonuses(brute);
  hp += setBonuses.statBonuses.hp;
  strength += setBonuses.statBonuses.strength;
  agility += setBonuses.statBonuses.agility;
  speed += setBonuses.statBonuses.speed;
  intelligence += setBonuses.statBonuses.intelligence;

  // Add socketed Gems & Forge Enchantment stat bonuses
  const craftBonuses = computeCraftingBonuses(brute);
  hp += craftBonuses.statBonuses.hp;
  strength += craftBonuses.statBonuses.strength;
  agility += craftBonuses.statBonuses.agility;
  speed += craftBonuses.statBonuses.speed;
  intelligence += craftBonuses.statBonuses.intelligence;

  // Add Class Talent Tree stat bonuses
  const talentBonuses = computeTalentBonuses(brute);
  hp += talentBonuses.statBonuses.hp;
  strength += talentBonuses.statBonuses.strength;
  agility += talentBonuses.statBonuses.agility;
  speed += talentBonuses.statBonuses.speed;
  intelligence += talentBonuses.statBonuses.intelligence;

  // Permanent PvE Champion Seal HP bonus (Gorgon & Kronos)
  const sealBonuses = computeChampionSealBonuses(brute);
  const fullHp = hp * VITALITY_MULT * (1 + sealBonuses.hpPct);
  const finalHp = Math.round(brute.bossId ? fullHp : settleHp(fullHp, getBruteCombatClass(brute).id, brute.level));

  return { hp: finalHp, strength, agility, speed, intelligence };
}

export function createStarterBrute(
  name = 'Valkor',
  seedOverride?: number,
  originId: BuildClassId = 'gladiateur'
): Brute {
  const cleanName = name.trim() || 'Valkor';
  const seed = seedOverride ?? hashString(`${cleanName.toLowerCase()}_${originId}_starter_v3`);
  const preset =
    STARTER_ORIGINS.find((o) => o.id === originId) ?? STARTER_ORIGINS[0];
  const classDef = COMBAT_CLASSES[preset.id];
  const starterShield = preset.starterShield ?? null;

  return {
    id: `brute_${seed.toString(16)}`,
    name: cleanName,
    originId: preset.id,
    archetype: classDef.name,
    level: 1,
    xp: 0,
    gold: 135,
    shards: 20,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    stats: { ...preset.stats },
    weapons:
      preset.weapon === preset.secondaryWeapon
        ? [preset.weapon]
        : [preset.weapon, preset.secondaryWeapon],
    weaponUpgrades: {},
    masteryXp: 0,
    weaponQuality: {},
    favoriteWeapon: preset.weapon,
    ownedGear: starterShield ? [starterShield] : [],
    equippedGear: starterShield ? { shield: starterShield } : {},
    gearUpgrades: {},
    gearGems: {},
    gearEnchants: {},
    selectedTalents: {},
    consumables: { potion_soin: 1 },
    trainingUsed: 0,
    skills: [preset.passiveSkill, preset.skill],
    equippedSpells: [preset.passiveSkill, preset.skill].filter((s) => SKILLS[s]?.kind === 'active'),
    pets: [],
    defeatedBosses: [],
    appearance: { ...preset.appearance },
    seed,
    kitRev: KIT_REV,
    socleRev: SOCLE_REV,
    statRev: STAT_REV,
    elo: DEFAULT_ELO,
    eloRev: ELO_REV,
  };
}

/** Classe de combat de chaque champion (d'après ses armes et ses sorts). */
const BOSS_CLASS: Record<string, BuildClassId> = {
  boss_gorgon: 'berserker',
  boss_sylla: 'archer',
  boss_pyrrhos: 'arcaniste',
  boss_kurokage: 'assassin',
  boss_valkyrie: 'gladiateur',
  boss_maximus: 'berserker',
  boss_boreas: 'arcaniste',
  boss_drakonis: 'berserker',
  boss_kronos: 'gladiateur',
};

/**
 * Surcroît de caractéristiques d'un champion sur un rival de son niveau :
 * véritable défi PvE supérieur aux rivaux classiques (1.12x -> 1.33x).
 */
export const BOSS_POWER: Record<string, number> = {
  boss_gorgon: 1,
  boss_sylla: 1.14,
  boss_pyrrhos: 1.16,
  boss_kurokage: 1.18,
  boss_valkyrie: 1.21,
  boss_maximus: 1.23,
  boss_boreas: 1.26,
  boss_drakonis: 1.29,
  boss_kronos: 1.33,
};

export interface CreateBossOptions {
  powerOverride?: number;
  /** Si défini, génère le Champion en mode Héroïque (scalé au niveau du joueur + 2) */
  heroicLevel?: number;
}

/**
 * Champion PvE : combattant d'élite nettement plus coriace qu'un rival classique,
 * équipé de son armure iconique, d'armes forgées de haute qualité et doté d'une Phase 2 à 50 % PV.
 */
export function createBossBrute(
  boss: BossDef,
  options?: number | CreateBossOptions
): Brute {
  const opts: CreateBossOptions = typeof options === 'number' ? { powerOverride: options } : options ?? {};
  const isHeroic = typeof opts.heroicLevel === 'number';
  const effectiveLevel = isHeroic ? Math.max(boss.level + 4, Math.min(MAX_LEVEL, opts.heroicLevel!)) : boss.level;
  const cls = BOSS_CLASS[boss.id] ?? 'gladiateur';
  const profile = getChampionProfile(boss.id);
  // Un champion suit toujours la voie classique de sa classe : ses armes sont faites pour elle.
  const base = generateRivalBrute(boss.name, effectiveLevel, isHeroic ? 8484 : 4242, cls, standardBuild(cls).id);
  const basePower = opts.powerOverride ?? profile?.powerMult ?? BOSS_POWER[boss.id] ?? 1.16;
  const m = isHeroic ? basePower * 1.08 : basePower;
  const hpMult = (profile?.hpMult ?? 1.26) * (isHeroic ? 1.12 : 1);
  const novice = !isHeroic && profile?.novice === true;
  const stats: BruteStats = {
    hp: Math.round(base.stats.hp * hpMult),
    strength: Math.round(base.stats.strength * m),
    agility: Math.round(base.stats.agility * m),
    speed: Math.round(base.stats.speed * m),
    intelligence: Math.round(base.stats.intelligence * m),
  };

  // Ses armes emblématiques d'abord, forgées selon son rang + qualité Exceptionnelle/Mythique
  const weapons = Array.from(new Set([...boss.weapons, ...base.weapons])).slice(0, Math.max(boss.weapons.length, base.weapons.length));
  const { weapon: wTier, gear: gTier } = getExpectedUpgradeTiers(effectiveLevel);
  const bossWeaponTier = novice ? 0 : Math.min(COMBAT_CAPS.maxUpgradeTier, Math.max(1, wTier + (isHeroic ? 1 : 0)));
  const weaponUpgrades: Partial<Record<WeaponId, number>> = {};
  if (weapons[0] && !novice) weaponUpgrades[weapons[0]] = bossWeaponTier;
  if (weapons[1] && !novice) weaponUpgrades[weapons[1]] = Math.max(1, bossWeaponTier - 1);
  const masteryRank = Math.min(MAX_MASTERY_RANK, 2 + Math.floor(effectiveLevel / 3.5));

  // Équipement visuel iconique du Champion (en Héroïque, garde le stuff scalé au niveau Héroïque)
  const validIconic: EquippedGear = {};
  if (!isHeroic && profile?.iconicGear) {
    for (const [slot, gId] of Object.entries(profile.iconicGear)) {
      if (gId && GEAR[gId]) validIconic[slot as keyof EquippedGear] = gId;
    }
  }
  const equippedGear: EquippedGear = {
    ...(novice ? {} : base.equippedGear ?? {}),
    ...validIconic,
  };
  const ownedGear = Array.from(
    new Set([
      ...(base.ownedGear ?? []),
      ...Object.values(equippedGear).filter((id): id is GearId => Boolean(id && GEAR[id])),
    ])
  );
  const gearUpgrades: Partial<Record<GearId, number>> = novice ? {} : { ...(base.gearUpgrades ?? {}) };
  const bossGearTier = novice ? 0 : Math.min(COMBAT_CAPS.maxUpgradeTier, Math.max(1, gTier + (isHeroic ? 1 : 0)));
  for (const gId of Object.values(equippedGear)) {
    if (gId && GEAR[gId] && !novice) gearUpgrades[gId] = bossGearTier;
  }

  // Ses sorts d'abord (équipés en priorité), complétés par ceux de sa classe.
  const skills = Array.from(new Set([...boss.skills, ...base.skills]));
  const actives = skills.filter((sk) => SKILLS[sk]?.kind === 'active');

  return {
    ...base,
    id: isHeroic ? `${boss.id}_heroic` : boss.id,
    bot: undefined,
    bossId: boss.id,
    bossHeroic: isHeroic || undefined,
    name: isHeroic ? `${boss.name} ★` : boss.name,
    originId: cls,
    archetype: isHeroic ? `${boss.title} · Héroïque` : boss.title,
    level: effectiveLevel,
    wins: effectiveLevel * 7,
    losses: 0,
    streak: effectiveLevel + 4,
    bestStreak: effectiveLevel + 6,
    stats,
    weapons,
    weaponUpgrades,
    masteryXp: novice ? 0 : MASTERY_RANK_XP[masteryRank - 1] ?? 0,
    weaponQuality: weapons[0] && !novice ? { [weapons[0]]: isHeroic ? 3 : 2 } : {},
    favoriteWeapon: weapons[0] ?? null,
    ownedGear,
    equippedGear,
    gearUpgrades,
    skills,
    equippedSpells: actives.slice(0, MAX_EQUIPPED_SPELLS),
    pets: [...boss.pets],
    petLevels: boss.pets.length > 0 ? Object.fromEntries(boss.pets.map((p) => [p, Math.min(10, 2 + Math.floor(effectiveLevel / 8))])) : undefined,
    defeatedBosses: [],
    appearance: { ...boss.appearance },
    seed: hashString(isHeroic ? `${boss.id}_heroic_${effectiveLevel}` : boss.id),
  };
}

/**
 * Silhouette et main gauche des rivaux de chaque classe. Leurs caractéristiques viennent de leur voie (builds.ts).
 */
const ARCHETYPES: {
  id: BuildClassId;
  name: string;
  build: BruteAppearance['build'];
  /** chance de porter l'objet de main gauche de sa classe (bouclier, trophée, carquois, grimoire, main-gauche) */
  usesShieldChance: number;
}[] = [
  { id: 'berserker', name: 'Berserker', build: 'heavy', usesShieldChance: 0.8 },
  { id: 'assassin', name: 'Assassin', build: 'agile', usesShieldChance: 0.8 },
  { id: 'arcaniste', name: 'Arcaniste', build: 'balanced', usesShieldChance: 0.8 },
  { id: 'gladiateur', name: 'Gladiateur', build: 'heavy', usesShieldChance: 0.7 },
  { id: 'archer', name: 'Rôdeur', build: 'agile', usesShieldChance: 0.8 },
];

/** Points de caractéristique par niveau d’un ancien barème : sert encore à donner l’Intelligence aux sauvegardes d’avant cette caractéristique. */
export const RIVAL_STAT_POINTS_PER_LEVEL = 4.2;

/** Armes de la voie accessibles à ce niveau, des plus récentes aux plus anciennes (voie classique par défaut). */
export function getPreferredWeaponsForClass(classId: BuildClassId, level: number, build?: string): WeaponId[] {
  const voie = buildOf(classId, build);
  const ready = WEAPON_LIST.filter((w) => w.allowedClasses?.includes(classId) && level >= getItemMinLevel(w))
    .sort((a, b) => getItemMinLevel(b) - getItemMinLevel(a));
  const own = ready.filter((w) => (voie.standard ? !w.build : w.build === voie.id));
  return (own.length > 0 ? own : ready.filter((w) => !w.build)).map((w) => w.id);
}

/** Nombre de pièces de stuff (hors bouclier) qu'un joueur porte en général à ce niveau. */
export function getExpectedGearSlotsForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level === 2) return 1;
  if (level === 3) return 2;
  if (level === 4) return 3;
  if (level <= 6) return 4;
  return 5;
}

/** Améliorations de forge qu'un joueur a en général à ce niveau. */
export function getExpectedUpgradeTiers(level: number): { weapon: number; gear: number } {
  return {
    weapon: level >= 30 ? 3 : level >= 16 ? 2 : level >= 6 ? 1 : 0,
    gear: level >= 38 ? 3 : level >= 22 ? 2 : level >= 10 ? 1 : 0,
  };
}

/**
 * Ce qu'un joueur de cette voie prend dans les ensembles à thème : quatre pièces d'un ensemble, deux et
 * deux, deux seulement, ou aucune. Les voies classiques s'en servent moins : la panoplie de classe leur va bien.
 */
function themePlan(build: BuildDef, level: number, rng: () => number): [string, GearId][] {
  const r = rng();
  const wanted: [string, number][] = build.standard
    ? r < 0.5 ? [] : r < 0.75 ? [[pick(rng, build.sets), 2]] : r < 0.92 ? [[build.sets[0], 4]] : build.sets.slice(0, 2).map((t) => [t, 2])
    : r < 0.12 ? [] : r < 0.3 ? [[pick(rng, build.sets), 2]] : r < 0.82 ? [[build.sets[0], 4]] : build.sets.slice(0, 2).map((t) => [t, 2]);
  const taken = new Set<string>();
  const out: [string, GearId][] = [];
  for (const [theme, count] of wanted) {
    for (let a = THEME_AGES.length - 1; a >= 0; a--) {
      const ready = ['armor', 'helm', 'amulet', 'shoulders', 'gloves'].filter((slot) => {
        const g = GEAR[themePieceId(theme, slot, THEME_AGES[a].age)];
        return !taken.has(slot) && g && getItemMinLevel(g) <= level;
      });
      if (ready.length < count) continue;
      while (ready.length > count) ready.splice(Math.floor(rng() * ready.length), 1);
      for (const slot of ready) {
        taken.add(slot);
        out.push([slot, themePieceId(theme, slot, THEME_AGES[a].age)]);
      }
      break;
    }
  }
  return out;
}

/** Les six adversaires d'un tableau : deux peu soigneux, trois ordinaires, un appliqué, dans le désordre. */
const BOARD_CARE: readonly Care[] = [0, 0, 1, 1, 1, 2];

/** Gemmes et runes qu'un joueur de ce niveau a serties, celles de sa voie. */
export function getExpectedCraft(level: number): { gems: number; runes: number } {
  return {
    gems: level >= 60 ? 6 : level >= 45 ? 5 : level >= 32 ? 3 : level >= 18 ? 2 : level >= 10 ? 1 : 0,
    runes: level >= 65 ? 5 : level >= 50 ? 4 : level >= 38 ? 2 : level >= 24 ? 1 : 0,
  };
}

export function craftForLevel(
  build: BuildDef,
  level: number,
  gear: GearId[],
  rng: () => number,
  care: Care = 2
): Pick<Brute, 'gearGems' | 'gearEnchants'> {
  const kit = BUILD_CRAFT[build.id];
  const full = getExpectedCraft(level);
  const gems = Math.ceil((full.gems * care) / 2);
  const runes = Math.floor((full.runes * care) / 2);
  const gearGems: Brute['gearGems'] = {};
  const gearEnchants: Brute['gearEnchants'] = {};
  gear.slice(0, gems).forEach((id) => (gearGems[id] = kit.gems[rng() < 0.65 ? 0 : 1]));
  gear.slice(0, runes).forEach((id) => (gearEnchants[id] = kit.runes[rng() < 0.65 ? 0 : 1]));
  return { gearGems, gearEnchants };
}

/**
 * Stuff d'un combattant de cette classe à ce niveau : le meilleur accessible, en nombre de
 * pièces croissant avec le niveau. Sert aux rivaux et, dans les tests, au « joueur type ».
 */
export function outfitForLevel(
  classId: BuildClassId,
  level: number,
  rng: () => number,
  shieldChance: number,
  build: BuildDef = standardBuild(classId),
  care: Care = 2
): Pick<Brute, 'equippedGear' | 'ownedGear' | 'gearUpgrades'> {
  // Les pièces à thème se choisissent par ensemble (themePlan) ; les pièces uniques, si elles servent la voie.
  const eligibleGear = GEAR_LIST.filter(
    (g) =>
      canClassUseItem(g, classId) &&
      getItemMinLevel(g) <= level &&
      !g.theme &&
      (!g.unique || Object.keys(g.props ?? {}).some((p) => build.props.includes(p as never)))
  );
  const pickBestGear = (slot: GearId) => {
    const pool = eligibleGear
      .filter((g) => g.slot === slot)
      .sort((a, b) => getItemMinLevel(b) - getItemMinLevel(a));
    if (pool.length === 0) return undefined;
    // Comme un joueur qui s'équipe en boutique : la pièce la plus récente le plus souvent,
    // parfois celle d'avant ; une pièce de sa classe quand elle figure dans les deux dernières.
    const topTier = pool.slice(0, Math.min(3, pool.length));
    const classOwn = topTier.slice(0, 2).filter((g) => g.allowedClasses?.includes(classId));
    if (classOwn.length > 0 && rng() < 0.5) return pick(rng, classOwn).id;
    const r = rng();
    const idx = r < 0.6 ? 0 : r < 0.88 ? 1 : 2;
    return topTier[Math.min(idx, topTier.length - 1)].id;
  };

  const equippedGear: EquippedGear = {};
  const slotOrder: GearId[] = ['armor', 'helm', 'gloves', 'shoulders', 'amulet'];
  const slots = getExpectedGearSlotsForLevel(level);
  if (care > 0) for (const [slot, id] of themePlan(build, level, rng)) equippedGear[slot as keyof EquippedGear] = id as never;
  for (const slot of slotOrder.slice(0, slots)) {
    if (equippedGear[slot as keyof EquippedGear]) continue;
    const id = pickBestGear(slot);
    if (id) equippedGear[slot as keyof EquippedGear] = id as never;
  }
  if (rng() < shieldChance) equippedGear.shield = pickBestGear('shield' as GearId) as never;

  const ownedGear = Object.values(equippedGear).filter(Boolean) as GearId[];
  const gearUpgrades: Partial<Record<GearId, number>> = {};
  const gTier = getExpectedUpgradeTiers(level).gear - (care === 0 ? 1 : 0);
  if (gTier > 0) for (const gId of ownedGear) gearUpgrades[gId] = gTier;
  return { equippedGear, ownedGear, gearUpgrades };
}

/**
 * Doublure d'une voie : la montée de niveau d'un joueur type (moyenne de DOUBLURE_RUNS parties), du niveau 1
 * au niveau demandé. Les bots prennent ses caractéristiques et ses talents : ils se construisent comme les
 * joueurs, qui les remplaceront en face à face. Gardée en mémoire : la partie reprend là où elle s'était arrêtée.
 */
const DOUBLURE_RUNS = 4;
interface Doublure {
  runs: Brute[];
  /** par niveau (rien au rang 0) */
  path: { stats: BruteStats; talents: string[] }[];
}
const DOUBLURE = new Map<string, Doublure>();
function doublureOf(cls: BuildClassId, build: BuildDef, level: number): { stats: BruteStats; talents: string[] } {
  let d = DOUBLURE.get(build.id);
  if (!d) {
    const runs = Array.from({ length: DOUBLURE_RUNS }, (_, run): Brute => ({ ...createStarterBrute('Doublure', hashString(`doublure_${cls}_${run}`), cls), build: build.id }));
    DOUBLURE.set(build.id, (d = { runs, path: [] }));
  }
  while (!d.path[level]) {
    if (d.path.length > 0) d.runs = d.runs.map((b) => applyLevelUpChoice({ ...b, xp: getXpForNextLevel(b.level) }, autoPickLevelUp(b, generateLevelUpChoices(b))));
    const stats: BruteStats = { hp: 0, strength: 0, agility: 0, speed: 0, intelligence: 0 };
    for (const b of d.runs) {
      stats.hp += b.stats.hp / DOUBLURE_RUNS;
      stats.strength += b.stats.strength / DOUBLURE_RUNS;
      stats.agility += b.stats.agility / DOUBLURE_RUNS;
      stats.speed += b.stats.speed / DOUBLURE_RUNS;
      stats.intelligence += (b.stats.intelligence ?? 0) / DOUBLURE_RUNS;
    }
    d.path[d.runs[0].level] = { stats, talents: [...(d.runs[0].talents ?? [])] };
  }
  return d.path[level];
}

type Butin = { id: string; rarity: Rarity; minLevel?: number; allowedClasses?: BuildClassId[] };
/** Ce qu'une classe peut trouver, avec le niveau et l'attrait de chaque objet pour sa voie. */
interface Vivier<T> {
  items: readonly T[];
  niveau: number[];
  attrait: number[];
}
/** Préparé une fois par voie : le catalogue ne change pas en cours de partie. */
const VIVIERS = new Map<string, Vivier<unknown>>();
function vivier<T extends Butin>(nom: string, liste: readonly T[], cls: BuildClassId, build: BuildDef, fit: (x: T) => number): Vivier<T> {
  const cle = `${nom}|${cls}|${build.id}`;
  let v = VIVIERS.get(cle) as Vivier<T> | undefined;
  if (!v) {
    const items = liste.filter((x) => canClassUseItem(x, cls));
    VIVIERS.set(cle, (v = { items, niveau: items.map((x) => getItemMinLevel(x)), attrait: items.map(fit) }));
  }
  return v;
}

/** Talents de la doublure, chaque palier pris dans la voie préférée du bot (ou l’autre, une fois sur cinq). */
function rivalTalents(classId: BuildClassId, ids: string[], rng: () => number): string[] {
  const tree = getClassTalentTree(classId);
  const preferred = rng() < 0.5 ? 0 : 1;
  return ids.map((id) => {
    const node = tree.nodes.find((n) => n.id === id);
    if (!node) return id;
    const branch = rng() < 0.8 ? preferred : 1 - preferred;
    return tree.nodes.find((n) => n.tier === node.tier && n.branchIndex === branch)?.id ?? id;
  });
}

export function generateRivalBrute(
  name: string,
  targetLevel: number,
  salt = 0,
  forcedClass?: BuildClassId,
  forcedBuild?: string,
  care: Care = 2
): Brute {
  const cleanName = name.trim() || 'Brutus';
  const lvl = Math.max(1, Math.min(MAX_LEVEL, targetLevel));
  const seed = hashString(`${cleanName.toLowerCase()}_lvl_${lvl}_${salt}`);
  const rng = createRng(seed);

  const rolled = pick(rng, ARCHETYPES);
  const arch = forcedClass ? ARCHETYPES.find((a) => a.id === forcedClass) ?? rolled : rolled;
  const origin = STARTER_ORIGINS.find((o) => o.id === arch.id) ?? STARTER_ORIGINS[0];

  // Sa voie : la classique quatre fois sur dix, sinon l'une des trois autres.
  const voies = getClassBuilds(arch.id);
  const build = forcedBuild ? buildOf(arch.id, forcedBuild) : rng() < 0.4 ? voies[0] : voies[1 + Math.floor(rng() * (voies.length - 1))];

  // Caractéristiques et talents d'un joueur de cette voie arrivé à ce niveau par les mêmes montées de niveau.
  const doublure = doublureOf(arch.id, build, lvl);
  const jitter = () => rng() * 2 - 1;
  const stats: BruteStats = {
    hp: Math.round(doublure.stats.hp + jitter() * 5),
    strength: Math.max(3, Math.round(doublure.stats.strength + jitter() * 1.5)),
    agility: Math.max(3, Math.round(doublure.stats.agility + jitter() * 1.5)),
    speed: Math.max(3, Math.round(doublure.stats.speed + jitter() * 1.5)),
    intelligence: Math.max(2, Math.round(doublure.stats.intelligence + jitter() * 1.2)),
  };

  const weaponCount = Math.min(5, 2 + Math.floor(lvl / 5));
  const weapons: WeaponId[] = [];
  // Les armes d'une autre voie que la sienne ne l'intéressent pas.
  const allowedWeapons = WEAPON_LIST.filter(
    (w) => canClassUseItem(w, arch.id) && lvl >= getItemMinLevel(w) && (!w.build || w.build === build.id)
  );
  const preferredAllowed = getPreferredWeaponsForClass(arch.id, lvl, build.id);

  for (let i = 0; i < weaponCount * 3 && weapons.length < weaponCount; i++) {
    let candidate: WeaponId;
    if (weapons.length === 0 && care === 0 && preferredAllowed.length > 1) {
      // Peu soigneux : il se bat encore avec une arme d'avant.
      candidate = preferredAllowed[Math.min(build.standard ? 2 : 1, preferredAllowed.length - 1)];
    } else if (weapons.length === 0 && preferredAllowed.length > 0) {
      // Une voie n'a que quatre armes, bien espacées : on garde la dernière en main.
      candidate = build.standard ? pick(rng, preferredAllowed.slice(0, Math.min(3, preferredAllowed.length))) : preferredAllowed[0];
    } else if (preferredAllowed.length > 0 && rng() < 0.7) {
      candidate = pick(rng, preferredAllowed);
    } else {
      candidate = pick(rng, allowedWeapons.length > 0 ? allowedWeapons : WEAPON_LIST).id;
    }
    if (!weapons.includes(candidate)) {
      weapons.push(candidate);
    }
  }

  const skillCount = Math.min(8, 2 + Math.floor(lvl / 4));
  // Uniquement les sorts et passifs de sa classe (plus la fiole, ouverte à tous).
  const allowedSkills = SKILL_LIST.filter((s) => canClassUseItem(s, arch.id) && lvl >= getItemMinLevel(s));
  // Le sort signature de la classe d'abord, puis son passif de départ, puis le reste au hasard.
  const skills: SkillId[] = [origin.skill, origin.passiveSkill];
  for (let i = 0; i < skillCount * 4 && skills.length < skillCount && skills.length < allowedSkills.length; i++) {
    const candidate = pick(rng, allowedSkills).id;
    if (!skills.includes(candidate)) skills.push(candidate);
  }

  const pets: PetId[] = [];
  const petChance = arch.id === 'archer' ? 0.62 : Math.min(0.68, 0.24 + lvl * 0.04);
  if (lvl >= 2 && rng() < petChance) {
    const petPool: PetId[] = lvl >= 8 ? ['chien', 'loup', 'ours'] : lvl >= 4 ? ['chien', 'loup'] : ['chien'];
    pets.push(pick(rng, petPool));
  }

  const appearance = randomAppearance(seed ^ 0x5f3759df);
  appearance.build = arch.build;
  if (isWomanName(cleanName)) appearance.beardStyle = 'none';

  const { equippedGear, ownedGear, gearUpgrades } = outfitForLevel(arch.id, lvl, rng, arch.usesShieldChance, build, care);
  const { gearGems, gearEnchants } = craftForLevel(build, lvl, ownedGear ?? [], rng, care);

  const weaponUpgrades: Partial<Record<WeaponId, number>> = {};
  const wTier = getExpectedUpgradeTiers(lvl).weapon - (care === 0 ? 1 : 0);
  if (weapons[0] && wTier > 0) {
    weaponUpgrades[weapons[0]] = wTier;
  }

  const rivalMasteryRank = Math.min(MAX_MASTERY_RANK, 1 + Math.floor(lvl / 4));
  // Son arme principale a pu sortir meilleure que la normale, comme celles du joueur.
  const weaponQuality: Partial<Record<WeaponId, number>> = {};
  if (weapons[0] && lvl >= 4 && care > 0) weaponQuality[weapons[0]] = rollWeaponQuality(rng);

  return {
    id: `rival_${seed.toString(16)}`,
    name: cleanName,
    originId: arch.id,
    archetype: arch.name,
    build: build.id,
    level: lvl,
    xp: 0,
    gold: 0,
    wins: lvl * 4 + Math.floor(rng() * 5),
    losses: Math.floor(lvl * 0.75 + rng() * 3),
    streak: Math.floor(rng() * 5),
    bestStreak: 3 + Math.floor(rng() * 6),
    stats,
    weapons,
    weaponUpgrades,
    masteryXp: MASTERY_RANK_XP[rivalMasteryRank - 1] ?? 0,
    weaponQuality,
    favoriteWeapon: weapons[0] ?? null,
    ownedGear,
    equippedGear,
    gearUpgrades,
    gearGems,
    gearEnchants,
    selectedTalents: {},
    talents: rivalTalents(arch.id, doublure.talents, rng),
    skills,
    equippedSpells: skills.filter((s) => SKILLS[s]?.kind === 'active').slice(0, MAX_EQUIPPED_SPELLS),
    pets,
    petLevels: pets.length > 0 ? { [pets[0]]: Math.max(1, Math.round((getRivalPetLevel(lvl) * (care + 1)) / 3)) } : undefined,
    defeatedBosses: [],
    appearance,
    seed,
    elo: getBotElo(lvl, seed, care),
    eloRev: ELO_REV,
    bot: { salt, care },
  };
}

/**
 * Ce qui renouvelle les bots de l'arène : le combattant, le nombre de ses combats et le jour.
 * Entre deux combats le tableau ne bouge pas : on peut se préparer à l'Atelier pour un adversaire et revenir le défier.
 */
export function getBoardSeed(player: Pick<Brute, 'id' | 'wins' | 'losses'>): string {
  return `${player.id}_${player.wins + player.losses}_${new Date().toDateString()}`;
}

/** Six bots autour du niveau. `boardSeed` donne d'autres bots à chaque combat ; `avoid` écarte les noms croisés récemment. */
export function generateArenaOpponents(
  playerLevel: number,
  refreshNonce = 0,
  boardSeed = '',
  avoid: readonly string[] = []
): Brute[] {
  const draw = hashString(`arena_board_v4_${playerLevel}_${refreshNonce}_${boardSeed}`);
  const rng = createRng(draw);
  const taken = new Set(avoid.map((name) => name.toLowerCase()));

  // Les cinq classes apparaissent sur le tableau, plus une au hasard.
  const classes = shuffle(rng, ARCHETYPES.map((a) => a.id));
  classes.push(pick(rng, ARCHETYPES).id);
  const cares = shuffle(rng, BOARD_CARE);

  return [-1, 0, 0, 1, 1, 2].map((offset, i) => {
    const name = drawRivalName(rng, taken);
    taken.add(name.toLowerCase());
    const lvl = Math.max(1, Math.min(MAX_LEVEL, playerLevel + offset));
    return generateRivalBrute(name, lvl, draw + i, classes[i], undefined, cares[i]);
  });
}

/** Version du socle de niveau : une sauvegarde plus ancienne reçoit au chargement les PV de classe déjà mérités. */
export const SOCLE_REV = 1;
/** Version du barème d'entraînement des PV : 1 depuis qu'un point vaut 4 PV (9 avant). */
export const STAT_REV = 1;
export const LEGACY_HP_PER_POINT = 9;

/** Réglages de la montée de niveau (voir EQUILIBRAGE.md, réglés par simulation). */
export const LEVEL_UP_TUNING = {
  /** socle gagné à chaque niveau, quel que soit le choix */
  baseHp: 8,
  /** points de caractéristique du socle, donnés à la caractéristique la plus en retard sur le profil de la classe */
  basePoints: 1,
  /** points de plus au début (on y prend surtout armes et sorts) */
  earlyBonus: 2,
  earlyUntil: 15,
  /** carte Entraînement : points dans la caractéristique choisie (+1 tous les trainStep niveaux), ou PV si « Vie » */
  trainPoints: 3,
  trainStep: 20,
  /** PV par point d'entraînement quand on choisit « Vie » */
  trainHpPerPoint: 4,
  /**
   * PV de socle en plus par niveau pour une classe fragile. L’arcaniste monté niveau par niveau restait loin
   * derrière l’arcaniste rival de même niveau (30 à 38 % de victoires contre les classes, 25 % vers le niveau 10).
   */
  classHp: { arcaniste: 2 } as Partial<Record<BuildClassId, number>>,
};

/** Points de la carte Entraînement à ce niveau : elle grandit, pour rester un vrai choix face aux talents. */
export function getTrainingPoints(nextLevel: number): number {
  return LEVEL_UP_TUNING.trainPoints + Math.floor(nextLevel / LEVEL_UP_TUNING.trainStep);
}

export type TrainStat = 'strength' | 'agility' | 'speed' | 'intelligence' | 'hp';
export const TRAIN_STATS: { stat: TrainStat; label: string; short: string }[] = [
  { stat: 'strength', label: 'Force', short: 'Force' },
  { stat: 'agility', label: 'Agilité', short: 'Agilité' },
  { stat: 'speed', label: 'Rapidité', short: 'Rapidité' },
  { stat: 'intelligence', label: 'Intelligence', short: 'Intelligence' },
  { stat: 'hp', label: 'Vie', short: 'PV' },
];

/** Poids de chaque caractéristique dans une voie (la classique par défaut). */
export function getClassStatWeights(classId: BuildClassId, build?: string): Record<'strength' | 'agility' | 'speed' | 'intelligence', number> {
  return buildOf(classId, build).weights;
}

/** Caractéristique la plus en retard sur le profil de la voie choisie. */
export function laggingStat(brute: Brute): 'strength' | 'agility' | 'speed' | 'intelligence' {
  const w = getClassStatWeights(getBruteCombatClass(brute).id, brute.build);
  return (['strength', 'agility', 'speed', 'intelligence'] as const)
    .map((k) => ({ k, r: (brute.stats[k] ?? 0) / w[k] }))
    .sort((a, b) => a.r - b.r)[0].k;
}

/** Caractéristique maîtresse de la voie (celle que son profil privilégie). */
export function mainStat(classId: BuildClassId, build?: string): 'strength' | 'agility' | 'speed' | 'intelligence' {
  const w = getClassStatWeights(classId, build);
  return (['strength', 'agility', 'speed', 'intelligence'] as const).slice().sort((a, b) => w[b] - w[a])[0];
}

/** Socle du niveau : quelques PV et des points pour la caractéristique la plus en retard sur le profil de la classe. */
export function getLevelBaseGrowth(brute: Brute, nextLevel: number): Partial<BruteStats> {
  const cls = getBruteCombatClass(brute).id;
  const pts = LEVEL_UP_TUNING.basePoints + (nextLevel <= LEVEL_UP_TUNING.earlyUntil ? LEVEL_UP_TUNING.earlyBonus : 0);
  return { hp: LEVEL_UP_TUNING.baseHp + (LEVEL_UP_TUNING.classHp[cls] ?? 0), [laggingStat(brute)]: pts };
}

/** Carte Entraînement une fois la caractéristique choisie (+1 point sur les deux caractéristiques de la voie). */
export function makeTrainingChoice(
  nextLevel: number,
  stat: TrainStat,
  classId?: BuildClassId,
  build?: string
): LevelUpChoice {
  const meta = TRAIN_STATS.find((t) => t.stat === stat)!;
  const affinity = classId ? getStatAffinity(classId, stat, build) : null;
  const pts = getTrainingPoints(nextLevel) + (affinity?.levelUpBonusPts ?? 0);
  return {
    id: `lvl_${nextLevel}_train_${stat}`,
    kind: 'train',
    title: `Entraînement · ${meta.label}`,
    subtitle:
      stat === 'hp'
        ? `Endurance : +${pts * LEVEL_UP_TUNING.trainHpPerPoint} PV${affinity?.levelUpBonusPts ? ' (votre voie : +1 point)' : ''}.`
        : `+${pts} en ${meta.label}${affinity?.levelUpBonusPts ? ' (votre voie : +1 point)' : ''}.`,
    statDeltas:
      stat === 'hp'
        ? { hp: pts * LEVEL_UP_TUNING.trainHpPerPoint }
        : { [stat]: pts },
  };
}

/** Poids de tirage d'un objet d'arsenal selon sa rareté : plus il est rare, moins il sort. */
export const DROP_RARITY_WEIGHT: Record<Rarity, number> = { commun: 40, peu_commun: 30, rare: 18, epique: 9, legendaire: 4 };
/** « Trouvaille » : chance qu'un objet d'arsenal vienne d'au-dessus du niveau du combattant. */
export const FIND_CHANCE = 0.08;
/** Jusqu'à combien de niveaux au-dessus une trouvaille peut aller chercher. */
export const FIND_LEVEL_SPAN = 12;

function weightedPick<T>(rng: () => number, list: readonly T[], weight: (x: T) => number): T | null {
  const ws = new Array<number>(list.length);
  let total = 0;
  for (let i = 0; i < list.length; i++) total += ws[i] = Math.max(0, weight(list[i]));
  if (total <= 0) return null;
  let roll = rng() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= ws[i];
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

/** Qualité d'une arme trouvée : peut tomber Rouillée (-16 %) comme Mythique (+25 %) ou Divine (+35 %) ! */
export function rollWeaponQuality(rng: () => number, minQuality = MIN_WEAPON_QUALITY): number {
  const pool = WEAPON_QUALITY_ALL.filter((q) => q.id >= minQuality);
  return weightedPick(rng, pool, (q) => q.weight)?.id ?? Math.max(minQuality, 0);
}

/**
 * Tire un objet dans une liste : à son niveau le plus souvent (les plus récents d'abord, les plus rares
 * moins souvent), et parfois au-dessus de son niveau : c'est une « trouvaille ».
 */
function drawLoot<T extends Butin>(rng: () => number, { items, niveau, attrait }: Vivier<T>, level: number, owned: readonly string[]): { item: T; isFind: boolean } | null {
  const pris = new Set(owned);
  const above: number[] = [];
  const inReach: number[] = [];
  for (let i = 0; i < items.length; i++) if (niveau[i] <= level + FIND_LEVEL_SPAN && !pris.has(items[i].id)) (niveau[i] > level ? above : inReach).push(i);
  if (above.length > 0 && rng() < FIND_CHANCE) {
    const i = weightedPick(rng, above, (i) => DROP_RARITY_WEIGHT[items[i].rarity] * attrait[i]);
    if (i !== null) return { item: items[i], isFind: true };
  }
  const i = weightedPick(rng, inReach, (i) => DROP_RARITY_WEIGHT[items[i].rarity] * (niveau[i] >= level - 10 ? 1 : 0.3) * attrait[i]);
  return i === null ? null : { item: items[i], isFind: false };
}

/** Une arme de sa voie sort plus souvent ; celle d'une autre voie reste possible. */
export function weaponLootFit(w: { build?: string }, build: BuildDef): number {
  if (build.standard) return w.build ? 0.45 : 1;
  return w.build === build.id ? 3.2 : w.build ? 0.35 : 0.6;
}

/** Pareil pour les pièces : les ensembles et les propriétés conseillés à sa voie. */
export function gearLootFit(g: { theme?: string; unique?: boolean; props?: PropertyMap }, build: BuildDef): number {
  if (g.theme) return build.sets.includes(g.theme) ? (build.standard ? 1.1 : 2.4) : 0.3;
  if (g.unique) return Object.keys(g.props ?? {}).some((p) => build.props.includes(p as never)) ? 3 : 0.8;
  return build.standard ? 1 : 0.7;
}

const GEAR_SLOT_LABEL: Record<string, string> = {
  helm: 'Casque',
  shoulders: 'Épaulières',
  armor: 'Armure',
  gloves: 'Gants',
  amulet: 'Amulette',
  shield: 'Main gauche',
};

/** Prix d'une relance des cartes d'arsenal (une par montée de niveau). */
export function getArsenalRerollCost(brute: Brute): number {
  return 25 + (brute.level + 1) * 6;
}

export function canRerollArsenal(brute: Brute): boolean {
  return brute.level < MAX_LEVEL && brute.rerollLevel !== brute.level + 1 && brute.gold >= getArsenalRerollCost(brute);
}

/** Paie la relance : les cartes d'arsenal de cette montée de niveau sont retirées. */
export function rerollArsenal(brute: Brute): Brute | null {
  if (!canRerollArsenal(brute)) return null;
  return { ...brute, gold: brute.gold - getArsenalRerollCost(brute), rerollLevel: brute.level + 1 };
}

/**
 * Les cartes de la montée de niveau : Entraînement (la caractéristique au choix), un Talent de la
 * classe aux paliers, et l'Arsenal : des objets tirés au hasard dans ce que sa classe peut porter
 * (arme de qualité variable, pièce d'équipement, sort, passif ou familier).
 * Une seule carte se prend ; le socle du niveau s'ajoute toujours.
 */
export function generateLevelUpChoices(brute: Brute): LevelUpChoice[] {
  const nextLvl = brute.level + 1;
  const rerolled = brute.rerollLevel === nextLvl;
  const rng = createRng(hashString(`${brute.id}_lvlup_${nextLvl}_${brute.wins}${rerolled ? '_relance' : ''}`));
  const cls = getBruteCombatClass(brute);
  const voie = buildOf(cls.id, brute.build);
  const choices: LevelUpChoice[] = [makeTrainingChoice(nextLvl, 'strength')];

  // Talent : au palier atteint, les deux voies (une seule se prend ; sinon elles reviennent au niveau suivant).
  const talents = getAvailableTalents(brute, nextLvl);
  for (const t of [...talents].sort((a, b) => a.branchIndex - b.branchIndex)) {
    choices.push({
      id: `lvl_${nextLvl}_talent_${t.id}`,
      kind: 'talent',
      title: t.name,
      subtitle: t.description,
      statDeltas: {},
      talentId: t.id,
    });
  }

  const arsenal: LevelUpChoice[] = [];

  // Familier : surtout en début de carrière, tant qu'il n'en a pas.
  const unownedPets = PET_LIST.filter((p) => !brute.pets.includes(p.id));
  if (unownedPets.length > 0 && brute.pets.length === 0 && (nextLvl <= 6 || rng() < 0.3)) {
    const pool = nextLvl >= 4 ? unownedPets : unownedPets.filter((p) => p.id !== 'ours');
    const p = pick(rng, pool.length > 0 ? pool : unownedPets);
    arsenal.push({ id: `lvl_${nextLvl}_pet_${p.id}`, kind: 'arsenal', title: p.name, subtitle: `Familier · ${p.description}`, statDeltas: {}, pet: p.id });
  }

  // Sort ou passif de sa classe, parmi ceux que son niveau ouvre.
  const unownedSkills = vivier('sorts', SKILL_LIST, cls.id, voie, () => 1).items.filter((sk) => getItemMinLevel(sk) <= nextLvl && !brute.skills.includes(sk.id));
  if (unownedSkills.length > 0) {
    const sk = weightedPick(rng, unownedSkills, (s) => (s.allowedClasses ? 3 : 1)) ?? unownedSkills[0];
    arsenal.push({
      id: `lvl_${nextLvl}_skill_${sk.id}`,
      kind: 'arsenal',
      title: sk.name,
      subtitle: sk.description,
      statDeltas: {},
      skill: sk.id,
      rarity: sk.rarity,
    });
  }

  // Arme de sa classe, de qualité totalement aléatoire (-2 Rouillée à +4 Divine !).
  const weaponDraw = drawLoot(rng, vivier('armes', WEAPON_LIST, cls.id, voie, (w) => weaponLootFit(w, voie)), nextLvl, brute.weapons);
  if (weaponDraw) {
    const w = weaponDraw.item;
    const quality = rollWeaponQuality(rng, MIN_WEAPON_QUALITY);
    const qInfo = getWeaponQualityInfo(quality);
    const flavour =
      quality === -2
        ? `Arme rouillée (-16 % dégâts) : tirage poisseux ! Relancez ou gardez-la pour la collection.`
        : quality === -1
        ? `Lame émoussée (-8 % dégâts) : pas la plus affûtée, mais reste utilisable.`
        : quality === 4
        ? `Tirage divin (+35 % de dégâts), très rare. ${w.description}`
        : quality === 3
        ? `Tirage mythique (+25 % de dégâts). ${w.description}`
        : w.description;
    arsenal.push({
      id: `lvl_${nextLvl}_weapon_${w.id}`,
      kind: 'arsenal',
      title: w.name,
      subtitle: flavour,
      statDeltas: {},
      weapon: w.id,
      rarity: w.rarity,
      quality,
      isFind: weaponDraw.isFind,
      isJackpot: quality >= 3,
    });
  } else {
    const upgradable = brute.weapons.filter((id) => WEAPONS[id] && getWeaponQuality(brute, id) < MAX_WEAPON_QUALITY);
    if (upgradable.length > 0) {
      const id = brute.favoriteWeapon && upgradable.includes(brute.favoriteWeapon) && rng() < 0.6 ? brute.favoriteWeapon : pick(rng, upgradable);
      const quality = Math.min(MAX_WEAPON_QUALITY, getWeaponQuality(brute, id) + 1);
      const qInfo = getWeaponQualityInfo(quality);
      const pct = Math.round((qInfo.mult - 1) * 100);
      arsenal.push({
        id: `lvl_${nextLvl}_qualite_${id}`,
        kind: 'arsenal',
        title: WEAPONS[id].name,
        subtitle: `Votre arme passe en qualité ${qInfo.label} (${pct >= 0 ? `+${pct}` : pct} % dégâts).`,
        statDeltas: {},
        weapon: id,
        rarity: WEAPONS[id].rarity,
        quality,
        duplicate: true,
        isJackpot: quality >= 3,
      });
    }
  }

  // Pièce d'équipement de sa classe — peut tomber déjà pré-forgée en +1 ou +2 !
  const gearDraw = drawLoot(rng, vivier('pieces', GEAR_LIST, cls.id, voie, (g) => gearLootFit(g, voie)), nextLvl, brute.ownedGear ?? []);
  if (gearDraw) {
    const g = gearDraw.item;
    const forgeRoll = rng();
    const gearUpgradeBonus = forgeRoll < 0.07 ? 2 : forgeRoll < 0.3 ? 1 : 0;
    const forgeNote =
      gearUpgradeBonus === 2
        ? ' · Déjà forgé +2'
        : gearUpgradeBonus === 1
        ? ' · Déjà forgé +1'
        : '';
    arsenal.push({
      id: `lvl_${nextLvl}_gear_${g.id}`,
      kind: 'arsenal',
      title: gearUpgradeBonus > 0 ? `${g.name} +${gearUpgradeBonus}` : g.name,
      subtitle: `${GEAR_SLOT_LABEL[g.slot] ?? 'Équipement'}${forgeNote} · ${g.description}`,
      statDeltas: {},
      gear: g.id,
      rarity: g.rarity,
      isFind: gearDraw.isFind,
      gearUpgradeBonus: gearUpgradeBonus || undefined,
      isJackpot: gearUpgradeBonus >= 2,
    });
  }

  // Carte Surprise (34 % de chance à chaque montée de niveau) : Coffre Mystère ou Trésor de la Forge !
  const surpriseRoll = rng();
  if (surpriseRoll < 0.34) {
    if (surpriseRoll < 0.2) {
      const cRoll = rng();
      const chestRarity: Rarity =
        cRoll < 0.06 ? 'legendaire' : cRoll < 0.24 ? 'epique' : cRoll < 0.62 ? 'rare' : 'peu_commun';
      const chestNames: Record<Rarity, string> = {
        commun: 'Coffre de Fer',
        peu_commun: 'Coffre d’Émeraude',
        rare: 'Coffre d’Azur',
        epique: 'Coffre d’Améthyste',
        legendaire: 'Coffre Solaire Légendaire',
      };
      const bonusShards = chestRarity === 'legendaire' ? 20 : chestRarity === 'epique' ? 12 : 6;
      arsenal.push({
        id: `lvl_${nextLvl}_chest_${chestRarity}`,
        kind: 'arsenal',
        title: `${chestNames[chestRarity]}`,
        subtitle: `Coffre surprise ajouté à votre réserve (+${bonusShards} Éclats bonus) ! Ouvrez-le depuis la Cellule.`,
        statDeltas: {},
        rarity: chestRarity,
        bonusChestRarity: chestRarity,
        shards: bonusShards,
        isJackpot: chestRarity === 'epique' || chestRarity === 'legendaire',
      });
    } else {
      const isBigJackpot = rng() < 0.22;
      const bonusGold = Math.round((45 + nextLvl * 3.5) * (isBigJackpot ? 1.8 : 1));
      const bonusShards = Math.round((12 + nextLvl * 0.6) * (isBigJackpot ? 1.7 : 1));
      const bonusFureur = isBigJackpot ? 4 : 2;
      arsenal.push({
        id: `lvl_${nextLvl}_treasure_${isBigJackpot ? 'jackpot' : 'forge'}`,
        kind: 'arsenal',
        title: isBigJackpot ? 'Jackpot de l’Arène !' : 'Trésor de la Forge',
        subtitle: `Butin immédiat : +${bonusGold} Or, +${bonusShards} Éclats d’Acier et +${bonusFureur} Fureur de combat !`,
        statDeltas: {},
        rarity: isBigJackpot ? 'legendaire' : 'rare',
        bonusGold,
        shards: bonusShards,
        bonusFureur,
        isJackpot: isBigJackpot,
      });
    }
  }

  // Deux cartes d'arsenal, une seule les niveaux où un talent se propose.
  // Sans familier en début de carrière, le familier passe devant.
  const order = arsenal
    .map((c) => ({ c, k: rng() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.c);
  const petIdx = order.findIndex((c) => !!c.pet);
  if (petIdx > 0 && nextLvl <= 6) order.unshift(...order.splice(petIdx, 1));
  choices.push(...order.slice(0, talents.length > 0 ? 1 : 2));
  return choices;
}

/** Ce que frappe une arme entre les mains de ce combattant : dégâts, affinité et qualité (sert à choisir l'arme favorite). */
export function weaponWorth(brute: Pick<Brute, 'weaponQuality' | 'stats'>, id: WeaponId | null | undefined): number {
  if (!id || !WEAPONS[id]) return 0;
  const w = WEAPONS[id];
  const hit = ((w.minDmg + w.maxDmg) / 2) * getWeaponQualityMult(brute, id) + scalingValue(weaponScaling(w), brute.stats);
  return hit * (w.guaranteedDouble ? 1.5 : 1);
}

export function applyLevelUpChoice(brute: Brute, choice: LevelUpChoice): Brute {
  if (brute.level >= MAX_LEVEL) return brute;
  const xpNeeded = getXpForNextLevel(brute.level);
  const nextLevel = Math.min(MAX_LEVEL, brute.level + 1);
  const nextWeapons =
    choice.weapon && !brute.weapons.includes(choice.weapon)
      ? [...brute.weapons, choice.weapon]
      : brute.weapons;
  const nextSkills =
    choice.skill && !brute.skills.includes(choice.skill)
      ? [...brute.skills, choice.skill]
      : brute.skills;
  const nextPets =
    choice.pet && !brute.pets.includes(choice.pet)
      ? [...brute.pets, choice.pet]
      : brute.pets;

  const goldReward = 35 + Math.floor(nextLevel * 4);
  const base = getLevelBaseGrowth(brute, nextLevel);
  const owned = getOwnedTalentIds(brute);
  const talents = choice.talentId && !owned.includes(choice.talentId) ? [...owned, choice.talentId] : owned;
  // Un sort actif gagné s'équipe tout seul s'il reste une place.
  let equippedSpells = brute.equippedSpells;
  if (choice.skill && SKILLS[choice.skill]?.kind === 'active') {
    const current = getEquippedActiveSpells(brute);
    if (current.length < MAX_EQUIPPED_SPELLS) equippedSpells = [...current, choice.skill];
  }
  // Qualité de l'arme gagnée (peut être négative si nouvelle arme !) ou améliorée (on garde la meilleure).
  let weaponQuality = brute.weaponQuality;
  if (choice.weapon && choice.quality !== undefined) {
    const alreadyOwned = brute.weapons.includes(choice.weapon);
    const nextQ = alreadyOwned
      ? Math.max(getWeaponQuality(brute, choice.weapon), choice.quality)
      : choice.quality;
    weaponQuality = {
      ...(brute.weaponQuality ?? {}),
      [choice.weapon]: Math.max(MIN_WEAPON_QUALITY, Math.min(MAX_WEAPON_QUALITY, nextQ)),
    };
  }
  // Une arme choisie à la montée de niveau s'équipe immédiatement (sauf si elle est rouillée/émoussée et plus faible).
  let favoriteWeapon = brute.favoriteWeapon;
  if (
    choice.weapon &&
    ((choice.quality ?? 0) >= 0 ||
      weaponWorth({ weaponQuality, stats: brute.stats }, choice.weapon) > weaponWorth({ weaponQuality, stats: brute.stats }, favoriteWeapon))
  ) {
    favoriteWeapon = choice.weapon;
  }
  // Une pièce gagnée rejoint l'équipement ; elle se porte d'office si l'emplacement est libre.
  let ownedGear = brute.ownedGear ?? [];
  let equippedGear = brute.equippedGear ?? {};
  let gearUpgrades = brute.gearUpgrades;
  if (choice.gear && GEAR[choice.gear] && !ownedGear.includes(choice.gear)) {
    ownedGear = [...ownedGear, choice.gear];
    const slot = GEAR[choice.gear].slot;
    if (!equippedGear[slot]) equippedGear = { ...equippedGear, [slot]: choice.gear };
    if (choice.gearUpgradeBonus && choice.gearUpgradeBonus > 0) {
      gearUpgrades = {
        ...(brute.gearUpgrades ?? {}),
        [choice.gear]: Math.min(COMBAT_CAPS.maxUpgradeTier, choice.gearUpgradeBonus),
      };
    }
  }

  return {
    ...brute,
    level: nextLevel,
    xp: nextLevel >= MAX_LEVEL ? 0 : Math.max(0, brute.xp - xpNeeded),
    gold: brute.gold + goldReward + (choice.bonusGold ?? 0),
    shards: (brute.shards ?? 0) + (choice.shards ?? 0),
    stats: {
      hp: brute.stats.hp + (base.hp ?? 0) + (choice.statDeltas.hp ?? 0),
      strength: brute.stats.strength + (base.strength ?? 0) + (choice.statDeltas.strength ?? 0),
      agility: brute.stats.agility + (base.agility ?? 0) + (choice.statDeltas.agility ?? 0),
      speed: brute.stats.speed + (base.speed ?? 0) + (choice.statDeltas.speed ?? 0),
      intelligence: (brute.stats.intelligence ?? 0) + (base.intelligence ?? 0) + (choice.statDeltas.intelligence ?? 0),
    },
    weapons: nextWeapons,
    weaponQuality,
    skills: nextSkills,
    pets: nextPets,
    talents,
    selectedTalents: undefined,
    equippedSpells,
    favoriteWeapon,
    ownedGear,
    equippedGear,
    gearUpgrades,
  };
}

/**
 * Choix d'un joueur « type » (outil ?niveau et simulations) : armes et sorts au rythme d'un rival,
 * un familier tôt, les talents quand ils sortent, sinon l'entraînement de sa caractéristique en retard.
 */
export function autoPickLevelUp(brute: Brute, choices: LevelUpChoice[]): LevelUpChoice {
  const nextLvl = brute.level + 1;
  const weaponTarget = Math.min(5, 2 + Math.floor(nextLvl / 5));
  const skillTarget = Math.min(8, 2 + Math.floor(nextLvl / 4));
  const byKind = (f: (c: LevelUpChoice) => boolean) => choices.find(f);
  const pet = byKind((c) => !!c.pet);
  const weapon = byKind((c) => !!c.weapon && !c.duplicate);
  const skill = byKind((c) => !!c.skill);
  const talent = byKind((c) => c.kind === 'talent');
  if (pet && brute.pets.length === 0) return pet;
  if (weapon && brute.weapons.length < weaponTarget) return weapon;
  if (skill && brute.skills.length < skillTarget) return skill;
  if (talent) return talent;
  const cls = getBruteCombatClass(brute).id;
  const share = buildOf(cls, brute.build).hpShare;
  const vie = Math.floor(nextLvl * share + 1e-6) > Math.floor((nextLvl - 1) * share + 1e-6);
  return makeTrainingChoice(nextLvl, vie ? 'hp' : laggingStat(brute), cls, brute.build);
}

/* ============================================================================
 * Butin des champions
 * ========================================================================== */

export interface BossLoot {
  weapon: WeaponId;
  quality: number;
  /** l'arme était déjà possédée : c'est sa qualité qui monte */
  isUpgrade: boolean;
  label: string;
}

/**
 * Butin d'un champion vaincu pour la première fois : une arme de la classe du joueur, calibrée sur le
 * palier exact du boss (évite que deux champions affichent la même arme !), de qualité Exceptionnelle
 * à Divine. S'il les a déjà, l'une d'elles gagne en qualité.
 */
export function rollBossLoot(brute: Brute, boss: Pick<BossDef, 'id' | 'level'>): BossLoot | null {
  const cls = getBruteCombatClass(brute).id;
  const rng = createRng(hashString(`${brute.id}_butin_${boss.id}_${boss.level}`));
  const classWeapons = WEAPON_LIST.filter((w) => w.allowedClasses?.includes(cls));
  if (classWeapons.length === 0) return null;
  // Privilégie les armes proches du niveau du boss (palier dédié) pour que chaque boss propose un butin distinct
  const nearBoss = classWeapons
    .filter((w) => getItemMinLevel(w) <= boss.level + 6)
    .sort((a, b) => Math.abs(getItemMinLevel(a) - boss.level) - Math.abs(getItemMinLevel(b) - boss.level));
  const pool = nearBoss.length > 0 ? nearBoss : classWeapons;
  const minQuality = boss.level >= 50 ? 3 : 2;
  const quality = rollWeaponQuality(rng, minQuality);
  const qLabel = getWeaponQualityInfo(quality).label;
  const unowned = pool.filter((w) => !brute.weapons.includes(w.id)).slice(0, 4);
  if (unowned.length > 0) {
    const w = pick(rng, unowned);
    return { weapon: w.id, quality, isUpgrade: false, label: `${w.name} · ${qLabel}` };
  }
  const upgradable = pool.filter((w) => getWeaponQuality(brute, w.id) < quality).slice(0, 4);
  if (upgradable.length === 0) return null;
  const w = pick(rng, upgradable);
  return { weapon: w.id, quality, isUpgrade: true, label: `${w.name} → ${qLabel}` };
}

export function applyBossLoot(brute: Brute, loot: BossLoot): Brute {
  const weapons = brute.weapons.includes(loot.weapon) ? brute.weapons : [...brute.weapons, loot.weapon];
  const weaponQuality = {
    ...(brute.weaponQuality ?? {}),
    [loot.weapon]: Math.max(getWeaponQuality(brute, loot.weapon), loot.quality),
  };
  const favoriteWeapon =
    weaponWorth({ weaponQuality, stats: brute.stats }, loot.weapon) > weaponWorth({ weaponQuality, stats: brute.stats }, brute.favoriteWeapon)
      ? loot.weapon
      : brute.favoriteWeapon;
  return { ...brute, weapons, weaponQuality, favoriteWeapon };
}
