import { EXTRA_WEAPONS } from './expandedCatalog';
import { Brute, BuildClassId, WeaponId, WeaponMasteryFamily } from './types';

/**
 * Maîtrise : une seule jauge par combattant. Elle monte à chaque combat, quelle que soit
 * l'arme en main, et chaque rang apporte un bonus de dégâts d'arme et un avantage propre à la classe.
 */
export const MAX_MASTERY_RANK = 10;

/** XP cumulée pour atteindre les rangs 1 à 10. */
export const MASTERY_RANK_XP: readonly number[] = [0, 60, 150, 280, 460, 700, 1000, 1380, 1850, 2450];

/** Dégâts d'arme gagnés par rang au-dessus du premier. */
export const MASTERY_DAMAGE_PER_RANK = 0.025;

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

/** Ce que chaque rang apporte en plus des dégâts d'arme, selon la classe. */
export const CLASS_MASTERY_PERKS: Record<BuildClassId, MasteryPerk> = {
  gladiateur: { counterBonus: 0.014, blockBonus: 0.01, label: '+1,4 % de contre et +1 % de parade' },
  berserker: { postureBonus: 3, critDamageBonus: 0.02, label: '+3 de dégâts de Posture et +2 % de dégâts critiques' },
  archer: { comboBonus: 0.015, dodgeBonus: 0.01, label: '+1,5 % de combo et +1 % d’esquive' },
  arcaniste: { spellBoost: 0.02, label: '+2 % de dégâts des sorts' },
  assassin: { critBonus: 0.01, comboBonus: 0.015, label: '+1 % de critique et +1,5 % de combo' },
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
} {
  const rank = getMasteryRankFromXp(xp);
  const isMax = rank >= MAX_MASTERY_RANK;
  const currentFloor = MASTERY_RANK_XP[rank - 1] ?? 0;
  const nextThreshold = isMax ? currentFloor : MASTERY_RANK_XP[rank] ?? currentFloor;
  const span = Math.max(1, nextThreshold - currentFloor);
  const pct = isMax ? 100 : Math.min(100, Math.round(((xp - currentFloor) / span) * 100));
  return { rank, xp, currentFloor, nextThreshold, pct, isMax };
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

/** Bonus de combat donnés par le rang de maîtrise : dégâts d'arme pour tous, le reste selon la classe. */
export function getWeaponMasteryBonuses(brute: Brute, weaponId: WeaponId | null): WeaponMasteryBonuses {
  const rank = getMasteryRank(brute);
  const steps = Math.max(0, rank - 1); // 0 à 9
  const perk = CLASS_MASTERY_PERKS[brute.originId ?? 'gladiateur'] ?? CLASS_MASTERY_PERKS.gladiateur;
  return {
    family: weaponId ? getWeaponMasteryFamily(weaponId) : 'blade',
    rank,
    damageMult: 1 + steps * MASTERY_DAMAGE_PER_RANK,
    critBonus: steps * (perk.critBonus ?? 0),
    critDamageBonus: steps * (perk.critDamageBonus ?? 0),
    comboBonus: steps * (perk.comboBonus ?? 0),
    postureBonus: steps * (perk.postureBonus ?? 0),
    disarmBonus: 0,
    counterBonus: steps * (perk.counterBonus ?? 0),
    blockBonus: steps * (perk.blockBonus ?? 0),
    dodgeBonus: steps * (perk.dodgeBonus ?? 0),
    spellBoost: steps * (perk.spellBoost ?? 0),
  };
}

/** Ce qu'un rang apporte, écrit pour l'écran de maîtrise. */
export function describeMasteryPerRank(classId: BuildClassId): string {
  return `+${String(MASTERY_DAMAGE_PER_RANK * 100).replace('.', ',')} % de dégâts d’arme, ${CLASS_MASTERY_PERKS[classId].label} par rang`;
}

export function applyMasteryXpGains(brute: Brute, gain?: number): Brute {
  if (!gain || gain <= 0) return brute;
  const maxXp = MASTERY_RANK_XP[MAX_MASTERY_RANK - 1];
  return { ...brute, masteryXp: Math.min(maxXp, getMasteryXp(brute) + Math.round(gain)) };
}

/** Rang maximal atteignable via l'entraînement à l'or selon le niveau (aligné sur la progression des rivaux). */
export function getMaxDrillRankForLevel(level: number): number {
  return Math.min(MAX_MASTERY_RANK, 2 + Math.floor(Math.max(1, level) / 7));
}

/** Niveau requis pour débloquer l'entraînement à l'or vers le rang suivant. */
export function getNextDrillUnlockLevel(currentRank: number): number {
  return Math.max(1, (currentRank - 1) * 7);
}

export function getMasteryDrillCost(currentRank: number): number {
  return Math.round((85 + Math.pow(Math.max(0, currentRank - 1), 1.5) * 75) / 5) * 5;
}

/** Entraînement payant : avance la jauge d'un tiers de rang environ, plafonné par le niveau du personnage. */
export function drillMastery(brute: Brute): Brute | null {
  const xp = getMasteryXp(brute);
  const prog = getMasteryProgress(xp);
  if (prog.isMax) return null;
  if (prog.rank >= getMaxDrillRankForLevel(brute.level)) return null;
  const cost = getMasteryDrillCost(prog.rank);
  if (brute.gold < cost) return null;
  const xpGain = Math.max(35, Math.round((prog.nextThreshold - prog.currentFloor) * 0.35));
  const maxXp = MASTERY_RANK_XP[MAX_MASTERY_RANK - 1];
  return { ...brute, gold: brute.gold - cost, masteryXp: Math.min(maxXp, xp + xpGain) };
}
