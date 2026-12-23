import { PETS } from './catalog';
import { getLevelPetScaleMult, getMinLevelForPet } from './balance';
import { Brute, PetId } from './types';

export const MAX_PET_LEVEL = 10;

export interface PetMilestone {
  level: number;
  name: string;
  desc: string;
}

/** Rôle d'une espèce : ce qui fait qu'on choisit l'une plutôt que l'autre. Il grandit au niveau 6. */
export interface PetTrait {
  name: string;
  desc: string;
  descGrown: string;
  /** posture retirée à l'adversaire par chaque morsure */
  posture: number;
  postureGrown: number;
  /** tours de saignement laissés par une morsure critique */
  bleed: number;
  bleedGrown: number;
  /** part des coups ordinaires qu'il prend à la place de son maître */
  guard: number;
  guardGrown: number;
}

export const PET_TRAITS: Record<PetId, PetTrait> = {
  chien: {
    name: 'Harceleur',
    desc: 'Chaque morsure use la posture adverse (-7).',
    descGrown: 'Chaque morsure use la posture adverse (-12).',
    posture: 7,
    postureGrown: 12,
    bleed: 0,
    bleedGrown: 0,
    guard: 0.18,
    guardGrown: 0.18,
  },
  loup: {
    name: 'Égorgeur',
    desc: 'Une morsure critique fait saigner 2 tours.',
    descGrown: 'Une morsure critique fait saigner 3 tours.',
    posture: 0,
    postureGrown: 0,
    bleed: 2,
    bleedGrown: 3,
    guard: 0.16,
    guardGrown: 0.16,
  },
  ours: {
    name: 'Rempart',
    desc: 'Prend 26 % des coups ordinaires à votre place.',
    descGrown: 'Prend 32 % des coups ordinaires à votre place.',
    posture: 0,
    postureGrown: 0,
    bleed: 0,
    bleedGrown: 0,
    guard: 0.26,
    guardGrown: 0.32,
  },
};

/** Niveau à partir duquel le rôle de l'espèce est à son plein effet. */
export const PET_TRAIT_GROWN_LEVEL = 6;

export function getPetTraitValues(petId: PetId, petLevel: number): { posture: number; bleed: number; guard: number; desc: string } {
  const t = PET_TRAITS[petId];
  const grown = petLevel >= PET_TRAIT_GROWN_LEVEL;
  return {
    posture: grown ? t.postureGrown : t.posture,
    bleed: grown ? t.bleedGrown : t.bleed,
    guard: grown ? t.guardGrown : t.guard,
    desc: grown ? t.descGrown : t.desc,
  };
}

export const PET_MILESTONES: readonly PetMilestone[] = [
  { level: 3, name: 'Crocs acérés', desc: '+12 % de chances de morsure critique. Il gagne un collier de combat.' },
  { level: 6, name: 'Cuir de guerre', desc: 'Son rôle passe à son plein effet et il encaisse 15 % de mieux. Il porte une armure.' },
  { level: 10, name: 'Alpha', desc: '20 % de chances de mordre deux fois. Armure lourde et taille d’alpha.' },
];

/** Allure du familier selon son niveau : 0 jeune, 1 aguerri, 2 en armure, 3 alpha. */
export function getPetStage(petLevel: number): 0 | 1 | 2 | 3 {
  if (petLevel >= 10) return 3;
  if (petLevel >= 6) return 2;
  if (petLevel >= 3) return 1;
  return 0;
}

export const PET_STAGE_LABELS = ['Jeune', 'Aguerri', 'En armure', 'Alpha'] as const;

/** Rapidité d'un familier, entraînement compris : elle règle la cadence de ses attaques. */
export function getPetSpeed(petId: PetId, petLevel: number): number {
  return PETS[petId].speed + (Math.max(1, petLevel) - 1) * 0.4;
}

export function getPetLevel(brute: Pick<Brute, 'petLevels'>, petId: PetId): number {
  const raw = brute.petLevels?.[petId] ?? 1;
  return Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(raw)));
}

/** Niveau maximum atteignable par un familier selon le niveau du maître (anti-déséquilibre bas niveau). */
export function getMaxPetLevelForBrute(bruteLevel: number): number {
  return Math.max(1, Math.min(MAX_PET_LEVEL, 1 + Math.floor(Math.max(1, bruteLevel) / 5)));
}

/** Niveau du familier d'une doublure : celui d'un joueur qui entraîne le sien sans se presser. */
export function getRivalPetLevel(bruteLevel: number): number {
  return Math.max(1, Math.min(MAX_PET_LEVEL, 1 + Math.floor(Math.max(1, bruteLevel) / 7)));
}

export function getNextPetUnlockLevel(currentPetLevel: number): number {
  return Math.min(75, currentPetLevel * 5);
}

/** Coût d'entraînement d'un familier : de l'or, et des éclats dès le niveau 3. */
export function getPetUpgradeCost(currentPetLevel: number): { gold: number; shards: number } {
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL - 1, currentPetLevel));
  const gold = Math.round((120 + lvl * 85) / 5) * 5;
  const shards = lvl >= 3 ? (lvl - 2) * 5 : 0;
  return { gold, shards };
}

export interface ScaledPetCombatStats {
  petLevel: number;
  hp: number;
  minDmg: number;
  maxDmg: number;
  agility: number;
  speed: number;
  critBonus: number;
  damageReduction: number;
  doubleBiteChance: number;
  isAlpha: boolean;
}

export function getScaledPetCombatStats(
  petId: PetId,
  petLevel: number,
  bruteLevel: number,
  hasBeastMasterSkill = false
): ScaledPetCombatStats {
  const pet = PETS[petId];
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL, petLevel));
  const ownerScale = getLevelPetScaleMult(bruteLevel);
  const hpLevelMult = 1 + (lvl - 1) * 0.09;
  const dmgLevelMult = 1 + (lvl - 1) * 0.055;
  const hp = Math.round(pet.hp * ownerScale * hpLevelMult * (hasBeastMasterSkill ? 1.25 : 1));
  const minDmg = Math.max(1, Math.round(pet.minDmg * ownerScale * dmgLevelMult));
  const maxDmg = Math.max(minDmg + 1, Math.round(pet.maxDmg * ownerScale * dmgLevelMult));
  const agility = Math.round((pet.agility + (lvl - 1) * 1.1) * ownerScale + bruteLevel * 0.6);
  const speed = Math.round(getPetSpeed(petId, lvl));
  return {
    petLevel: lvl,
    hp,
    minDmg,
    maxDmg,
    agility,
    speed,
    critBonus: lvl >= 3 ? 0.12 : 0,
    damageReduction: lvl >= 6 ? 0.15 : 0,
    doubleBiteChance: lvl >= 10 ? 0.2 : 0,
    isAlpha: lvl >= 10,
  };
}

/** Met un familier en tête de liste : c'est lui qui accompagne le combattant. */
export function setActivePet(brute: Brute, petId: PetId): Brute {
  if (!brute.pets.includes(petId) || brute.pets[0] === petId) return brute;
  return { ...brute, pets: [petId, ...brute.pets.filter((p) => p !== petId)] };
}

/** Dompte un familier (prix en or, niveau minimum de l'espèce). Le premier dompté combat d'office. */
export function adoptPet(brute: Brute, petId: PetId): Brute | null {
  const def = PETS[petId];
  if (!def || brute.pets.includes(petId) || brute.level < getMinLevelForPet(petId) || brute.gold < def.price) return null;
  return { ...brute, gold: brute.gold - def.price, pets: [...brute.pets, petId] };
}

/** Entraîne un familier possédé : un niveau de plus, contre de l'or et, dès le niveau 3, des éclats. */
export function upgradePet(brute: Brute, petId: PetId): Brute | null {
  if (!brute.pets.includes(petId)) return null;
  const curLvl = getPetLevel(brute, petId);
  const cap = getMaxPetLevelForBrute(brute.level);
  if (curLvl >= MAX_PET_LEVEL || curLvl >= cap) return null;
  const cost = getPetUpgradeCost(curLvl);
  const shards = brute.shards ?? 0;
  if (brute.gold < cost.gold || shards < cost.shards) return null;
  return {
    ...brute,
    gold: brute.gold - cost.gold,
    shards: shards - cost.shards,
    petLevels: {
      ...(brute.petLevels ?? {}),
      [petId]: curLvl + 1,
    },
  };
}
