import { PETS } from './catalog';
import { getLevelPetScaleMult } from './balance';
import { Brute, PetId } from './types';

export const MAX_PET_LEVEL = 10;

export interface PetMilestone {
  level: number;
  name: string;
  desc: string;
}

export const PET_MILESTONES: readonly PetMilestone[] = [
  { level: 3, name: 'Crocs Acérés', desc: '+12 % chances de coup critique sur chaque morsure.' },
  { level: 6, name: 'Cuir Robuste', desc: '-15 % dégâts subis par le compagnon en duel.' },
  { level: 10, name: 'Alpha Légendaire', desc: '+20 % chances d’enchaîner une double morsure.' },
];

export function getPetLevel(brute: Pick<Brute, 'petLevels'>, petId: PetId): number {
  const raw = brute.petLevels?.[petId] ?? 1;
  return Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(raw)));
}

/** Niveau maximum atteignable par un compagnon selon le niveau du maître (anti-déséquilibre bas niveau). */
export function getMaxPetLevelForBrute(bruteLevel: number): number {
  return Math.max(1, Math.min(MAX_PET_LEVEL, 1 + Math.floor(Math.max(1, bruteLevel) / 5)));
}

export function getNextPetUnlockLevel(currentPetLevel: number): number {
  return Math.min(75, currentPetLevel * 5);
}

/** Coût d'entraînement d'un compagnon (Or + Éclats d'Acier dès le palier 3). */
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
  const hpLevelMult = 1 + (lvl - 1) * 0.11;
  const dmgLevelMult = 1 + (lvl - 1) * 0.09;
  const hp = Math.round(pet.hp * ownerScale * hpLevelMult * (hasBeastMasterSkill ? 1.25 : 1));
  const minDmg = Math.max(1, Math.round(pet.minDmg * ownerScale * dmgLevelMult));
  const maxDmg = Math.max(minDmg + 1, Math.round(pet.maxDmg * ownerScale * dmgLevelMult));
  const agility = Math.round((pet.agility + (lvl - 1) * 1.1) * ownerScale + bruteLevel * 0.6);
  const speed = pet.speed + (lvl - 1);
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

/** Entraîne et fait monter d'un niveau un compagnon possédé (consomme Or + Éclats). */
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
