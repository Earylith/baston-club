import { EXTRA_WEAPONS } from './expandedCatalog';
import { Brute, BuildClassId, WeaponId, WeaponMasteryFamily } from './types';

/**
 * Maîtrise du combat : une jauge de carrière sur 20 rangs (4 paliers : Apprenti, Vétéran,
 * Maître d’Armes, Grand Maître) calibrée pour accompagner toute la progression du Niv. 1 au Niv. 75.
 */
export const MAX_MASTERY_RANK = 20;

/**
 * XP cumulée pour atteindre les rangs 1 à 20.
 * Calibrée (~70–95 XP par combat) pour qu'un joueur Niv. 16 soit autour du Rang 6–7/20,
 * Niv. 35 autour du Rang 11–12/20, Niv. 55 autour du Rang 16/20 et Niv. 75 au Rang 20/20.
 */
export const MASTERY_RANK_XP: readonly number[] = [
  0, // Rang 1
  180, // Rang 2
  460, // Rang 3
  880, // Rang 4
  1480, // Rang 5  (Palier I : Apprenti accompli)
  2300, // Rang 6
  3380, // Rang 7
  4750, // Rang 8
  6450, // Rang 9
  8500, // Rang 10 (Palier II : Vétéran accompli)
  11000, // Rang 11
  14000, // Rang 12
  17600, // Rang 13
  21800, // Rang 14
  26700, // Rang 15 (Palier III : Maître d’Armes)
  32400, // Rang 16
  39000, // Rang 17
  46500, // Rang 18
  55000, // Rang 19
  65000, // Rang 20 (Palier IV : Grand Maître Légendaire)
];

/** Dégâts d'arme gagnés par rang au-dessus du premier (+1,2 % par rang + bonus de paliers). */
export const MASTERY_DAMAGE_PER_RANK = 0.012;

export interface MasteryTierDef {
  id: 'apprenti' | 'veteran' | 'maitre' | 'grand_maitre';
  label: string;
  minRank: number;
  maxRank: number;
  milestoneRank: number;
  color: string;
  milestoneBonusLabel: string;
  bonusDamage: number;
  bonusCrit: number;
  bonusPosture: number;
}

export const MASTERY_TIERS: readonly MasteryTierDef[] = [
  {
    id: 'apprenti',
    label: 'Apprenti',
    minRank: 1,
    maxRank: 5,
    milestoneRank: 5,
    color: '#A8A29E',
    milestoneBonusLabel: '+2 % dégâts d’arme',
    bonusDamage: 0.02,
    bonusCrit: 0,
    bonusPosture: 0,
  },
  {
    id: 'veteran',
    label: 'Vétéran',
    minRank: 6,
    maxRank: 10,
    milestoneRank: 10,
    color: '#22C55E',
    milestoneBonusLabel: '+4 % dégâts d’arme · +2 % Critique',
    bonusDamage: 0.04,
    bonusCrit: 0.02,
    bonusPosture: 0,
  },
  {
    id: 'maitre',
    label: 'Maître d’Armes',
    minRank: 11,
    maxRank: 15,
    milestoneRank: 15,
    color: '#38BDF8',
    milestoneBonusLabel: '+6 % dégâts d’arme · +3 % Critique · +10 Posture',
    bonusDamage: 0.06,
    bonusCrit: 0.03,
    bonusPosture: 10,
  },
  {
    id: 'grand_maitre',
    label: 'Grand Maître',
    minRank: 16,
    maxRank: 20,
    milestoneRank: 20,
    color: '#FACC15',
    milestoneBonusLabel: '+8 % dégâts d’arme · +5 % Critique · +20 Posture',
    bonusDamage: 0.08,
    bonusCrit: 0.05,
    bonusPosture: 20,
  },
];

export function getMasteryTier(rank: number): MasteryTierDef {
  for (let i = MASTERY_TIERS.length - 1; i >= 0; i--) {
    if (rank >= MASTERY_TIERS[i].minRank) return MASTERY_TIERS[i];
  }
  return MASTERY_TIERS[0];
}

/** Bonus cumulatif du plus haut palier (R.5 / R.10 / R.15 / R.20) déjà atteint. */
export function getMasteryMilestoneBonus(rank: number): {
  bonusDamage: number;
  bonusCrit: number;
  bonusPosture: number;
} {
  let highest: MasteryTierDef | null = null;
  for (const t of MASTERY_TIERS) {
    if (rank >= t.milestoneRank) highest = t;
  }
  if (!highest) return { bonusDamage: 0, bonusCrit: 0, bonusPosture: 0 };
  return {
    bonusDamage: highest.bonusDamage,
    bonusCrit: highest.bonusCrit,
    bonusPosture: highest.bonusPosture,
  };
}

interface MasteryPerk {
  critBonus?: number;
  critDamageBonus?: number;
  comboBonus?: number;
  postureBonus?: number;
  counterBonus?: number;
  blockBonus?: number;
  dodgeBonus?: number;
  spellBoost?: number;
  /** ce que la classe gagne à chaque rang, en clair */
  label: string;
}

/** Ce que chaque rang apporte en plus des dégâts d'arme, selon la classe (sur 20 rangs). */
export const CLASS_MASTERY_PERKS: Record<BuildClassId, MasteryPerk> = {
  gladiateur: { counterBonus: 0.0075, blockBonus: 0.005, label: '+0,75 % de contre et +0,5 % de parade' },
  berserker: { postureBonus: 2, critDamageBonus: 0.011, label: '+2 Posture et +1,1 % de dégâts critiques' },
  archer: { comboBonus: 0.008, dodgeBonus: 0.005, label: '+0,8 % de combo et +0,5 % d’esquive' },
  arcaniste: { spellBoost: 0.011, label: '+1,1 % de dégâts des sorts' },
  assassin: { critBonus: 0.005, comboBonus: 0.008, label: '+0,5 % de critique et +0,8 % de combo' },
};

/** Famille d'une arme : ne sert plus qu'à ranger les armes dans les écrans. */
export const WEAPON_TO_MASTERY: Record<WeaponId, WeaponMasteryFamily> = {
  couteau: 'blade',
  epee_large: 'blade',
  katana: 'blade',
  lames_doubles: 'blade',
  espadon: 'blade',
  lame_givre: 'blade',
  dagues_venin: 'blade',
  hache: 'axe',
  hallebarde: 'axe',
  faux_ombre: 'axe',
  massue: 'blunt',
  marteau: 'blunt',
  fleau: 'blunt',
  gantelets_titan: 'blunt',
  marteau_tonnerre: 'blunt',
  lance: 'polearm',
  trident: 'polearm',
  lance_dragon: 'polearm',
  arc_court: 'ranged',
  shurikens: 'ranged',
  arc_chasse: 'ranged',
  canon_mitraille: 'ranged',
  chakram_solaire: 'ranged',
  baton_arcanique: 'arcane',
  grimoire_feu: 'arcane',
  sceptre_givre: 'arcane',
  bouclier_pique: 'arcane',
  fouet: 'arcane',
  eventail: 'arcane',
};

export function getWeaponMasteryFamily(weaponId: WeaponId): WeaponMasteryFamily {
  return EXTRA_WEAPONS[weaponId]?.masteryFamily ?? WEAPON_TO_MASTERY[weaponId] ?? 'blade';
}

/**
 * XP de maîtrise du combattant. Les anciennes sauvegardes en tenaient une par famille d'armes :
 * on reprend alors la plus haute.
 */
export function getMasteryXp(brute: Pick<Brute, 'masteryXp' | 'weaponMastery'>): number {
  if (typeof brute.masteryXp === 'number') return brute.masteryXp;
  const old = Object.values(brute.weaponMastery ?? {}).map((v) => v ?? 0);
  return old.length > 0 ? Math.max(...old) : 0;
}

export function getMasteryRankFromXp(xp = 0): number {
  let rank = 1;
  for (let i = 1; i < MASTERY_RANK_XP.length; i++) {
    if (xp >= MASTERY_RANK_XP[i]) rank = i + 1;
    else break;
  }
  return Math.min(MAX_MASTERY_RANK, rank);
}

export function getMasteryRank(brute: Pick<Brute, 'masteryXp' | 'weaponMastery'>): number {
  return getMasteryRankFromXp(getMasteryXp(brute));
}

export function getMasteryProgress(xp = 0): {
  rank: number;
  xp: number;
  currentFloor: number;
  nextThreshold: number;
  pct: number;
  isMax: boolean;
  tier: MasteryTierDef;
} {
  const rank = getMasteryRankFromXp(xp);
  const isMax = rank >= MAX_MASTERY_RANK;
  const currentFloor = MASTERY_RANK_XP[rank - 1] ?? 0;
  const nextThreshold = isMax ? currentFloor : MASTERY_RANK_XP[rank] ?? currentFloor;
  const span = Math.max(1, nextThreshold - currentFloor);
  const pct = isMax ? 100 : Math.min(100, Math.round(((xp - currentFloor) / span) * 100));
  return { rank, xp, currentFloor, nextThreshold, pct, isMax, tier: getMasteryTier(rank) };
}

export interface WeaponMasteryBonuses {
  family: WeaponMasteryFamily;
  rank: number;
  damageMult: number;
  critBonus: number;
  critDamageBonus: number;
  comboBonus: number;
  postureBonus: number;
  disarmBonus: number;
  counterBonus: number;
  blockBonus: number;
  dodgeBonus: number;
  spellBoost: number;
}

/** Bonus de combat donnés par le rang de maîtrise : dégâts d'arme + paliers (5/10/15/20) + avantage de classe. */
export function getWeaponMasteryBonuses(brute: Brute, weaponId: WeaponId | null): WeaponMasteryBonuses {
  const rank = getMasteryRank(brute);
  const steps = Math.max(0, rank - 1); // 0 à 19
  const perk = CLASS_MASTERY_PERKS[brute.originId ?? 'gladiateur'] ?? CLASS_MASTERY_PERKS.gladiateur;
  const milestone = getMasteryMilestoneBonus(rank);
  return {
    family: weaponId ? getWeaponMasteryFamily(weaponId) : 'blade',
    rank,
    damageMult: 1 + steps * MASTERY_DAMAGE_PER_RANK + milestone.bonusDamage,
    critBonus: steps * (perk.critBonus ?? 0) + milestone.bonusCrit,
    critDamageBonus: steps * (perk.critDamageBonus ?? 0),
    comboBonus: steps * (perk.comboBonus ?? 0),
    postureBonus: steps * (perk.postureBonus ?? 0) + milestone.bonusPosture,
    disarmBonus: 0,
    counterBonus: steps * (perk.counterBonus ?? 0),
    blockBonus: steps * (perk.blockBonus ?? 0),
    dodgeBonus: steps * (perk.dodgeBonus ?? 0),
    spellBoost: steps * (perk.spellBoost ?? 0),
  };
}

/** Ce qu'un rang apporte, écrit pour l'écran de maîtrise. */
export function describeMasteryPerRank(classId: BuildClassId): string {
  return `+${String(Math.round(MASTERY_DAMAGE_PER_RANK * 1000) / 10).replace('.', ',')} % de dégâts d’arme, ${CLASS_MASTERY_PERKS[classId].label} par rang`;
}

export function applyMasteryXpGains(brute: Brute, gain?: number): Brute {
  if (!gain || gain <= 0) return brute;
  const maxXp = MASTERY_RANK_XP[MAX_MASTERY_RANK - 1];
  return { ...brute, masteryXp: Math.min(maxXp, getMasteryXp(brute) + Math.round(gain)) };
}

/** Rang maximal atteignable via l'entraînement à l'or selon le niveau (Niv. 1 -> 2, Niv. 16 -> 6, Niv. 40 -> 12, Niv. 72 -> 20). */
export function getMaxDrillRankForLevel(level: number): number {
  return Math.min(MAX_MASTERY_RANK, 2 + Math.floor(Math.max(1, level) / 4));
}

/** Niveau requis pour débloquer l'entraînement à l'or vers le rang suivant. */
export function getNextDrillUnlockLevel(currentRank: number): number {
  return Math.max(1, (currentRank - 1) * 4);
}

export function getMasteryDrillCost(currentRank: number): number {
  return Math.round((95 + Math.pow(Math.max(0, currentRank - 1), 1.48) * 45) / 5) * 5;
}

/** Entraînement payant : avance la jauge d'environ 30 % d'un rang, plafonné par le niveau du personnage. */
export function drillMastery(brute: Brute): Brute | null {
  const xp = getMasteryXp(brute);
  const prog = getMasteryProgress(xp);
  if (prog.isMax) return null;
  if (prog.rank >= getMaxDrillRankForLevel(brute.level)) return null;
  const cost = getMasteryDrillCost(prog.rank);
  if (brute.gold < cost) return null;
  const xpGain = Math.max(45, Math.round((prog.nextThreshold - prog.currentFloor) * 0.3));
  const maxXp = MASTERY_RANK_XP[MAX_MASTERY_RANK - 1];
  return { ...brute, gold: brute.gold - cost, masteryXp: Math.min(maxXp, xp + xpGain) };
}
