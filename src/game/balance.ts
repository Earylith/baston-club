import { GEAR, PETS, SKILLS, WEAPONS } from './catalog';
import { Brute, BuildClassId, GearDef, GearId, PvpBruteSnapshot, Rarity, SkillId, WeaponId } from './types';
import { getMasteryXp, getWeaponMasteryBonuses } from './weaponMastery';
import { computeActiveGearSets } from './gearSets';
import { computeTalentBonuses } from './talents';
import { computeCraftingBonuses } from './crafting';

export const MAX_LEVEL = 75;

/**
 * PvP-ready global combat & progression balance constants.
 * Keeps every build archetype (Gladiateur, Berserker, Archer, Arcaniste, Assassin)
 * distinct, fun, and fair in both Arena and future multiplayer PvP.
 */
/** Une feinte est un geste vif : ce qu'elle rend du tour qu'elle coûte (100 = un tour). */
export const FEINT_INITIATIVE = 50;

/**
 * Part des dégâts qui passe encore à travers une parade : Garde levée, bouclier, arme seule. La Force la réduit.
 * `spell` : ce qu'une Garde levée laisse passer d'une Furie, d'un sort ou d'une technique, sauf ceux qui l'ignorent ou la brisent.
 * `dome` : ce que le dôme de l'Égide laisse passer d'un sort, d'un spécial ou d'une Furie, sauf techniques perçantes.
 */
export const BLOCKED_SHARE = { guard: 0.32, shield: 0.3, weapon: 0.38, spell: 0.5, dome: 0.35 } as const;

export const COMBAT_CAPS = {
  maxGuardBlockChance: 0.7,
  weaponDamageBonusPerTier: 0.1, // +10% / +20% / +30% at +1/+2/+3
  gearStatBonusPerTier: 0.2, // +20% / +40% / +60% gear stats at +1/+2/+3
  gearPassiveBonusPerTier: 0.03, // +1.5% bonus to gear's primary combat ratio per tier
  propertyBonusPerTier: 0.1, // +10 % de la valeur d'une propriété unique par niveau de forge
  maxUpgradeTier: 3,
} as const;

/**
 * Bouclier ou mains libres. Le bouclier apporte PV, parade, posture et réduction de dégâts ;
 * sans bouclier, tous les dégâts infligés montent (armes, sorts, spéciaux, Furie, brûlures…),
 * ainsi que le critique et le combo. Valeurs calées en combats simulés pour que les deux
 * choix se valent selon la classe (voir EQUILIBRAGE.md).
 */
export const NO_SHIELD_BONUS = {
  damageMult: 1.22, // +22 % de dégâts infligés
  critBonus: 0.14, // +14 Critique
  comboBonus: 0.12, // +12 Combo
} as const;

/** Texte court du bonus mains libres, pour l'interface. */
export const NO_SHIELD_BONUS_LABEL = `+${Math.round((NO_SHIELD_BONUS.damageMult - 1) * 100)} % dégâts, +${Math.round(
  NO_SHIELD_BONUS.critBonus * 100
)} Critique, +${Math.round(NO_SHIELD_BONUS.comboBonus * 100)} Combo`;

/**
 * PV de base ajoutés à tout combattant (joueur, rival, boss). Sans eux, un combat de
 * niveau 1 se jouait en 2 ou 3 coups chacun et le hasard décidait presque seul.
 */
export const BASE_VITALITY = 30;

/**
 * Tous les PV max (joueur, rivaux, boss) multipliés d'autant : les dégâts ont grimpé avec
 * la Furie des deux camps et le bonus mains libres, et un combat doit durer une douzaine
 * d'actions pour laisser le temps de lire l'adversaire et de réagir.
 */
export const VITALITY_MULT = 1.25;

/**
 * Brûlure, poison et saignement : part retirée par tour des PV d'un combattant ordinaire du niveau
 * de celui qui les pose (getReferenceHp). Ni les PV de la cible ni les siens n'entrent en compte : on ne
 * punit pas les plus résistants, et gonfler ses propres PV ne rend pas un poison plus fort.
 */
export const DOT_TICK_RATIO = { burn: 0.035, poison: 0.04, bleed: 0.035 } as const;

/**
 * Posture de départ de tous les combattants. À 100, un Gladiateur ou un Berserker faisait perdre un tour sur quatre
 * à qui ne savait ni parer ni esquiver, et le duel se jouait sans lui.
 */
export const BASE_POSTURE = 130;

/**
 * Ce qui reste d'un soin reçu par un combattant qui brûle : la Brûlure est la réponse aux adversaires qui se soignent
 * (vol de vie, potions, pouvoir du Berserker…), le Poison retire plus de PV, le Saignement suit les armes tranchantes.
 */
export const BURN_HEAL_SHARE = 0.5;

/** Fureur Sanguinaire : part des PV perdus que le Berserker récupère. Peu quand il mène, beaucoup quand il souffre. */
export const BLOOD_HEAL_SHARE = 0.3;

/** Part de la réduction de dégâts de la cible qui s'applique aux spéciaux de classe. */
export const SPECIAL_ARMOR_SHARE = 0.5;

/**
 * Les coups énormes : la part d'un coup au-delà de `from` (part des PV max de la cible) ne compte que pour `beyond`,
 * et un seul coup n'enlève jamais plus de `most`.
 * Sans cette règle, un critique bien préparé couche un adversaire en pleine forme, et le reste du combat ne sert à rien.
 */
export const BIG_HIT = { from: 0.35, beyond: 0.5, most: 0.8 } as const;

/**
 * Vitesse de remplissage de la jauge de Furie. Depuis que l'ordinateur s'en sert aussi,
 * la jauge pleine toutes les deux ou trois actions faisait de la Furie l'essentiel du combat.
 */
export const RAGE_GAIN_MULT = 0.45;

/** Chance d'étourdir à chaque coup porté avec une arme à étourdissement. */
export const WEAPON_STUN_CHANCE = 0.15;

/**
 * Réglage global des dégâts par école de sort, calé en combats simulés (voir EQUILIBRAGE.md).
 * La puissance propre à chaque sort est dans sa fiche (spells.ts, champ « power »).
 */
/**
 * Techniques et spécial partent des dégâts propres de l'arme tenue (dégâts, forge, qualité, maîtrise) : une
 * technique de `base` 12 les prend une fois, le spécial de `base` 20 aussi.
 */
export const WEAPON_SHARE = { technique: 12, special: 20 } as const;

/**
 * Puissance des sorts et techniques de chaque classe (dégâts seulement). Un sort coûte de la
 * ressource et le tour : il doit valoir nettement plus qu'un coup d'arme. L'arcaniste, lui, frappe
 * avant tout par ses sorts ; ses chiffres de base sont déjà hauts, d'où un réglage sous 1.
 */
export const SPELL_CLASS_SCALE: Record<BuildClassId, number> = {
  gladiateur: 1.85,
  berserker: 1.44,
  archer: 1.01,
  arcaniste: 0.54,
  assassin: 1.35,
};

export const SPELL_SCHOOL_SCALE: Record<'arcane' | 'melee' | 'ranged' | 'utility', number> = {
  arcane: 1,
  melee: 1,
  ranged: 1,
  utility: 1,
};

/**
 * Croissance des sorts arcaniques au-delà du niveau 12 : sans elle, ces sorts grandissent moins
 * vite que les armes et finissent sous un simple coup d'épée à haut niveau.
 */
export const SPELL_TUNING = { growth: 0.009, from: 12 };
export function getSpellLevelGrowth(level: number): number {
  return 1 + Math.max(0, Math.min(MAX_LEVEL, level) - SPELL_TUNING.from) * SPELL_TUNING.growth;
}

/**
 * Qualité d'une arme trouvée (montée de niveau, coffres, butin de champion) :
 * une arme peut tomber rouillée/usée (malus) comme mythique ou divine (gros bonus) !
 * ID 0 reste « Normale » (×1.00) pour rester 100 % compatible avec les sauvegardes existantes.
 */
export interface WeaponQualityDef {
  id: number;
  label: string;
  mult: number;
  weight: number;
  color: string;
  tierTag: 'bad' | 'neutral' | 'good' | 'epic' | 'divine';
}

export const WEAPON_QUALITY_ALL: readonly WeaponQualityDef[] = [
  { id: -2, label: 'Rouillée', mult: 0.84, weight: 10, color: '#A8A29E', tierTag: 'bad' },
  { id: -1, label: 'Émoussée', mult: 0.92, weight: 16, color: '#D6D3D1', tierTag: 'bad' },
  { id: 0, label: 'Normale', mult: 1, weight: 34, color: '#E7E5E4', tierTag: 'neutral' },
  { id: 1, label: 'Supérieure', mult: 1.08, weight: 22, color: '#22C55E', tierTag: 'good' },
  { id: 2, label: 'Exceptionnelle', mult: 1.16, weight: 11, color: '#38BDF8', tierTag: 'good' },
  { id: 3, label: 'Mythique', mult: 1.25, weight: 5, color: '#FACC15', tierTag: 'epic' },
  { id: 4, label: 'Divine', mult: 1.35, weight: 2, color: '#F43F5E', tierTag: 'divine' },
];

export const WEAPON_QUALITY = WEAPON_QUALITY_ALL.filter((q) => q.id >= 0);
export const MIN_WEAPON_QUALITY = -2;
export const MAX_WEAPON_QUALITY = 4;

export function getWeaponQualityInfo(quality = 0): WeaponQualityDef {
  const clamped = Math.max(MIN_WEAPON_QUALITY, Math.min(MAX_WEAPON_QUALITY, Math.round(quality)));
  return WEAPON_QUALITY_ALL.find((q) => q.id === clamped) ?? WEAPON_QUALITY_ALL[2];
}

export function getWeaponQuality(brute: Pick<Brute, 'weaponQuality'>, weaponId: WeaponId | null | undefined): number {
  if (!weaponId) return 0;
  return Math.max(MIN_WEAPON_QUALITY, Math.min(MAX_WEAPON_QUALITY, brute.weaponQuality?.[weaponId] ?? 0));
}
export function getWeaponQualityMult(brute: Pick<Brute, 'weaponQuality'>, weaponId: WeaponId | null | undefined): number {
  return getWeaponQualityInfo(getWeaponQuality(brute, weaponId)).mult;
}

/**
 * Réglage fin de la puissance de chaque classe selon le niveau, issu du simulateur
 * d'équilibrage (combats entre builds générés par le jeu, côtés alternés, des milliers
 * de duels par niveau). Multiplie tous les dégâts infligés par la classe : armes, sorts,
 * spéciaux, contres, Furie et dégâts sur la durée. Interpolation linéaire entre les
 * niveaux d'appui. Voir EQUILIBRAGE.md.
 */
export const CLASS_POWER_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 67, 68, 70, 72, 75];
export const CLASS_POWER_CURVE: Record<BuildClassId, number[]> = {
  gladiateur: [0.730, 0.672, 0.700, 0.744, 0.857, 0.862, 0.867, 0.872, 0.856, 0.883, 0.900, 0.911, 0.952, 0.989, 0.982, 0.959, 0.950, 0.967, 0.989, 1.009, 0.992, 0.958, 0.897, 0.903, 0.945, 0.950, 0.955, 0.961, 0.972, 0.968, 0.974, 0.998, 1.005, 1.003, 0.997, 1.019, 1.032, 1.003, 0.998, 1.000, 0.968, 0.930, 0.937, 1.005],
  berserker: [0.686, 0.718, 0.779, 0.792, 0.694, 0.681, 0.620, 0.621, 0.629, 0.696, 0.687, 0.684, 0.649, 0.606, 0.575, 0.559, 0.550, 0.540, 0.537, 0.532, 0.543, 0.565, 0.583, 0.588, 0.579, 0.569, 0.563, 0.578, 0.597, 0.589, 0.564, 0.549, 0.551, 0.553, 0.555, 0.544, 0.530, 0.532, 0.522, 0.523, 0.533, 0.534, 0.529, 0.527],
  archer: [1.160, 1.235, 1.035, 1.060, 1.042, 1.054, 1.096, 1.094, 1.100, 1.092, 1.069, 1.104, 1.106, 1.094, 1.101, 1.133, 1.174, 1.158, 1.145, 1.134, 1.110, 1.104, 1.133, 1.151, 1.145, 1.145, 1.169, 1.169, 1.141, 1.133, 1.143, 1.130, 1.154, 1.140, 1.124, 1.110, 1.094, 1.109, 1.140, 1.130, 1.127, 1.156, 1.166, 1.121],
  arcaniste: [1.447, 1.440, 1.487, 1.376, 1.484, 1.517, 1.477, 1.390, 1.414, 1.224, 1.321, 1.263, 1.263, 1.274, 1.289, 1.311, 1.292, 1.289, 1.274, 1.276, 1.294, 1.296, 1.274, 1.234, 1.215, 1.228, 1.242, 1.216, 1.193, 1.201, 1.226, 1.247, 1.234, 1.234, 1.255, 1.272, 1.276, 1.285, 1.271, 1.273, 1.277, 1.283, 1.269, 1.239],
  assassin: [1.190, 1.166, 1.194, 1.164, 1.088, 1.067, 1.151, 1.218, 1.195, 1.220, 1.147, 1.152, 1.159, 1.199, 1.248, 1.256, 1.262, 1.283, 1.289, 1.288, 1.293, 1.291, 1.324, 1.327, 1.316, 1.319, 1.284, 1.267, 1.266, 1.289, 1.300, 1.294, 1.268, 1.282, 1.281, 1.279, 1.311, 1.319, 1.327, 1.333, 1.347, 1.360, 1.366, 1.361],
};

/**
 * La résistance de chaque classe : ce qu'elle encaisse est divisé par ce nombre. Elle ne dit pas qui gagne (la puissance
 * ci-dessus s'en charge), elle règle la durée des duels : quand tout passait par les dégâts donnés, deux Assassins se
 * couchaient en trois tours et deux Gladiateurs s'affrontaient pendant trente. Réglée avec regler-tenue.mjs.
 */
export const CLASS_TOUGHNESS_LEVELS = [1, 5, 10, 20, 30, 40, 50, 60, 75];
export const CLASS_TOUGHNESS_CURVE: Record<BuildClassId, number[]> = {
  gladiateur: [0.951, 0.884, 0.808, 0.772, 0.805, 0.805, 0.760, 0.735, 0.756],
  berserker: [1.010, 1.054, 0.988, 1.049, 1.029, 0.991, 1.075, 1.000, 1.061],
  archer: [1.075, 1.128, 1.232, 1.191, 1.184, 1.197, 1.180, 1.308, 1.233],
  arcaniste: [1.023, 0.817, 0.869, 0.893, 0.899, 0.893, 0.889, 0.884, 0.846],
  assassin: [0.947, 1.164, 1.170, 1.162, 1.133, 1.173, 1.167, 1.176, 1.194],
};

/**
 * Rythme des combats : la part des dégâts réellement infligée, la même pour toutes les classes. Elle règle la
 * durée d'un duel (environ sept actions par camp dès le niveau 20), sans toucher à l'équilibre entre classes : assez long pour que
 * les états, l'élan, les récupérations et les réactions comptent. Voir tools/equilibrage/duree.ts et regler-rythme.ts.
 */
export const DAMAGE_PACE_LEVELS = [1, 5, 10, 20, 30, 40, 50, 60, 75];
export const DAMAGE_PACE = [0.453, 0.561, 0.413, 0.362, 0.329, 0.299, 0.276, 0.264, 0.265];

function interpolate(pts: number[], values: number[], level: number): number {
  if (level <= pts[0]) return values[0];
  for (let i = 1; i < pts.length; i++) {
    if (level <= pts[i]) {
      const t = (level - pts[i - 1]) / (pts[i] - pts[i - 1]);
      return values[i - 1] + (values[i] - values[i - 1]) * t;
    }
  }
  return values[values.length - 1];
}

export function getDamagePace(level: number): number {
  return interpolate(DAMAGE_PACE_LEVELS, DAMAGE_PACE, level);
}

export function getClassPowerMult(classId: BuildClassId, level: number): number {
  const curve = CLASS_POWER_CURVE[classId];
  return (curve ? interpolate(CLASS_POWER_LEVELS, curve, level) : 1) * getDamagePace(level);
}

/** PV max en combat d'un combattant ordinaire de chaque classe, équipement compris. Mesurés par tools/equilibrage/pv-usuels.ts. */
export const USUAL_HP_CURVE: Record<BuildClassId, number[]> = {
  gladiateur: [161, 382, 553, 767, 1123, 1500, 1926, 2274, 2670],
  berserker: [160, 391, 541, 715, 1070, 1473, 1758, 2162, 2479],
  archer: [155, 340, 456, 627, 961, 1271, 1568, 1890, 2208],
  arcaniste: [160, 318, 455, 641, 974, 1316, 1624, 1966, 2285],
  assassin: [158, 328, 439, 597, 907, 1204, 1450, 1799, 2082],
};

export function getUsualHp(classId: BuildClassId, level: number): number {
  return interpolate(CLASS_TOUGHNESS_LEVELS, USUAL_HP_CURVE[classId], level);
}

/**
 * Les PV ont eux aussi un rendement décroissant, comme les autres caractéristiques : à partir du niveau 40, au-delà de 120 %
 * des PV habituels de sa classe, un PV de plus ne compte que pour moitié. Tout miser sur les PV reste possible, sans remplacer
 * les autres choix. Un débutant bien équipé n'est pas freiné : la limite part de 200 % au niveau 1 et descend peu à peu.
 */
export const HP_STACK = { from: 1.2, early: 2, settled: 40, beyond: 0.5 } as const;

export function settleHp(hp: number, classId: BuildClassId, level: number): number {
  const { from, early, settled } = HP_STACK;
  const line = getUsualHp(classId, level) * (from + (early - from) * Math.max(0, 1 - (level - 1) / (settled - 1)));
  return hp <= line ? hp : line + (hp - line) * HP_STACK.beyond;
}

/** PV d'un combattant ordinaire de ce niveau, toutes classes confondues : la base des dégâts des états. */
export function getReferenceHp(level: number): number {
  const all = Object.keys(USUAL_HP_CURVE) as BuildClassId[];
  return all.reduce((sum, id) => sum + getUsualHp(id, level), 0) / all.length;
}

/**
 * Ce par quoi se divisent les dégâts que cette classe encaisse. Une classe naturellement résistante (au-dessus de 1) ne la
 * multiplie ni par les PV gagnés en plus de ses PV habituels, ni par son armure (`armor`, réduction de dégâts de 0 à 1) :
 * tout s'ajoute. Sinon, un Assassin équipé en tank devenait imbattable.
 */
export function getClassToughness(classId: BuildClassId, level: number, maxHp = 0, armor = 0): number {
  const curve = CLASS_TOUGHNESS_CURVE[classId];
  if (!curve) return 1;
  const own = interpolate(CLASS_TOUGHNESS_LEVELS, curve, level), usual = getUsualHp(classId, level);
  if (own <= 1) return own;
  return 1 + (own - 1) * Math.min(1, usual / Math.max(1, maxHp)) * (1 - armor);
}

export interface CombatClassDef {
  id: BuildClassId;
  name: string;
  roleLabel: string;
  playstyleTag: string;
  shieldAdvice: string;
  accentColor: string;
  auraColor: string;
  passiveName: string;
  passiveDesc: string;
  resourceName: string;
  resourceShort: string;
  maxCharges: number;
  specialThreshold: number;
  specialName: string;
  specialDesc: string;
  meleeDmgMult: number;
  rangedDmgMult: number;
  arcaneDmgMult: number;
  spellDmgMult: number;
  spellCooldownReduction: number;
  spellRageBonus: number;
  spellResist: number;
  accuracyBonus: number;
  blockBonus: number;
  postureBonus: number;
  counterDmgMult: number;
  dodgeBonus: number;
  critBonus: number;
  rangedCritBonus: number;
  critDmgBonus: number;
  comboBonus: number;
  rageGainBonus: number;
  guardBreakBonus: number;
  rangedArmorPierce: number;
  /** Multiplicateur des dégâts du spécial de classe (réglage d'équilibrage). */
  specialDmgMult?: number;
}

export const COMBAT_CLASSES: Record<BuildClassId, CombatClassDef> = {
  gladiateur: {
    id: 'gladiateur',
    name: 'Gladiateur',
    roleLabel: 'Corps-à-corps · Bastion & Bouclier',
    playstyleTag: 'Tank / Contre',
    shieldAdvice: 'Idéal avec Bouclier',
    accentColor: '#E11D48',
    auraColor: '#F59E0B',
    passiveName: 'Rempart d’Arène',
    passiveDesc: '+20 Parade, 16 % de dégâts de sorts en moins, contres 32 % plus forts. Chaque Bastion ajoute 5 Armure et charge l’Assaut.',
    resourceName: 'Bastion',
    resourceShort: 'Bastion',
    maxCharges: 3,
    specialThreshold: 2,
    specialName: 'Assaut du Bastion',
    specialDesc: 'Charge au bouclier : peut étourdir, rend 10 % des PV et 28 Posture, et lève la Garde.',
    meleeDmgMult: 1.22,
    rangedDmgMult: 1,
    arcaneDmgMult: 1,
    spellDmgMult: 1,
    spellCooldownReduction: 0,
    spellRageBonus: 0,
    spellResist: 0.16,
    accuracyBonus: 0.04,
    blockBonus: 0.2,
    postureBonus: 22,
    counterDmgMult: 1.32,
    dodgeBonus: 0,
    critBonus: 0,
    rangedCritBonus: 0,
    critDmgBonus: 0,
    comboBonus: 0,
    rageGainBonus: 0,
    guardBreakBonus: 0,
    rangedArmorPierce: 0,
  },
  berserker: {
    id: 'berserker',
    name: 'Berserker',
    roleLabel: 'Corps-à-corps · Frénésie 2 Mains',
    playstyleTag: 'Puissance / Brise-Garde',
    shieldAdvice: 'Recommandé Sans Bouclier',
    accentColor: '#DC2626',
    auraColor: '#EF4444',
    passiveName: 'Frénésie Sanguinaire',
    passiveDesc: '+18 % de dégâts en mêlée. Chaque coup ajoute 1 Frénésie (+5 % de dégâts, +5 Vol de vie).',
    resourceName: 'Frénésie',
    resourceShort: 'Frénésie',
    maxCharges: 5,
    specialThreshold: 3,
    specialName: 'Fureur Sanguinaire',
    specialDesc: 'Frappe qui brise la garde, fait saigner et rend 30 % des PV perdus.',
    meleeDmgMult: 1.18,
    rangedDmgMult: 1,
    arcaneDmgMult: 1,
    spellDmgMult: 1,
    spellCooldownReduction: 0,
    spellRageBonus: 0,
    spellResist: 0,
    accuracyBonus: 0.05,
    blockBonus: 0,
    postureBonus: 0,
    counterDmgMult: 1,
    dodgeBonus: 0,
    critBonus: 0,
    rangedCritBonus: 0,
    critDmgBonus: 0,
    comboBonus: 0,
    rageGainBonus: 0.24,
    guardBreakBonus: 0.25,
    rangedArmorPierce: 0,
  },
  archer: {
    id: 'archer',
    name: 'Rôdeur',
    roleLabel: 'Distance · Marques de Chasse',
    playstyleTag: 'Tir précis / Esquive',
    shieldAdvice: 'Recommandé Sans Bouclier',
    accentColor: '#10B981',
    auraColor: '#34D399',
    passiveName: 'Marques du Chasseur',
    passiveDesc: '+10 % de dégâts à distance, +6 Esquive, +6 Critique au tir, perce 16 % des parades. Chaque tir ou esquive pose 1 Marque sur la cible.',
    resourceName: 'Marques',
    resourceShort: 'Marques',
    maxCharges: 3,
    specialThreshold: 2,
    specialName: 'Salve Perforante',
    specialDesc: 'Volée de flèches qui traverse la garde et fait saigner, puis un bond en arrière pour esquiver.',
    meleeDmgMult: 1,
    rangedDmgMult: 1.1,
    arcaneDmgMult: 1,
    spellDmgMult: 1,
    spellCooldownReduction: 0,
    spellRageBonus: 0,
    spellResist: 0.04,
    accuracyBonus: 0.02,
    blockBonus: 0,
    postureBonus: 0,
    counterDmgMult: 1,
    dodgeBonus: 0.06,
    critBonus: 0,
    rangedCritBonus: 0.06,
    critDmgBonus: 0,
    comboBonus: 0,
    rageGainBonus: 0,
    guardBreakBonus: 0,
    rangedArmorPierce: 0.16,
  },
  arcaniste: {
    id: 'arcaniste',
    name: 'Arcaniste',
    roleLabel: 'Magicien · Orbes Arcaniques',
    playstyleTag: 'Sorts / Contrôle',
    shieldAdvice: 'Mains Libres ou Focus Astral',
    accentColor: '#7C3AED',
    auraColor: '#A855F7',
    passiveName: 'Orbes Arcaniques',
    passiveDesc: '+8 % de dégâts aux sorts et aux tirs arcaniques. Chaque sort ou tir arcanique charge 1 Orbe (+4 % aux sorts par Orbe).',
    resourceName: 'Orbes',
    resourceShort: 'Orbes',
    maxCharges: 3,
    specialThreshold: 2,
    specialName: 'Surcharge Cosmique',
    specialDesc: 'Météore qui brûle la cible, et barrière de mana de 12 % des PV.',
    meleeDmgMult: 1,
    rangedDmgMult: 1,
    arcaneDmgMult: 1.08,
    spellDmgMult: 1.08,
    spellCooldownReduction: 0,
    spellRageBonus: 8,
    spellResist: 0.08,
    accuracyBonus: 0,
    blockBonus: 0,
    postureBonus: 0,
    counterDmgMult: 1,
    dodgeBonus: 0,
    critBonus: 0,
    rangedCritBonus: 0,
    critDmgBonus: 0,
    comboBonus: 0,
    rageGainBonus: 0,
    guardBreakBonus: 0,
    rangedArmorPierce: 0,
  },
  assassin: {
    id: 'assassin',
    name: 'Assassin',
    roleLabel: 'Agile · Points d’Ombre',
    playstyleTag: 'Vitesse / Critique',
    shieldAdvice: 'Recommandé Sans Bouclier',
    accentColor: '#0284C7',
    auraColor: '#38BDF8',
    passiveName: 'Arts de l’Ombre',
    passiveDesc: '+10 Critique, +20 Dégâts critiques, +12 Combo, +6 Esquive. Une frappe rapide, un critique, une feinte ou une esquive donne 1 Point d’Ombre.',
    resourceName: 'Ombre',
    resourceShort: 'Ombre',
    maxCharges: 3,
    specialThreshold: 2,
    specialName: 'Éviscération Fantôme',
    specialDesc: 'Frappe dans le dos qui fait saigner 3 tours, puis se dérobe pour esquiver.',
    meleeDmgMult: 1,
    rangedDmgMult: 1,
    arcaneDmgMult: 1,
    spellDmgMult: 1,
    spellCooldownReduction: 0,
    spellRageBonus: 0,
    spellResist: 0.05,
    accuracyBonus: 0.03,
    blockBonus: 0,
    postureBonus: 0,
    counterDmgMult: 1,
    dodgeBonus: 0.06,
    critBonus: 0.1,
    rangedCritBonus: 0,
    critDmgBonus: 0.2,
    comboBonus: 0.12,
    rageGainBonus: 0,
    guardBreakBonus: 0,
    rangedArmorPierce: 0,
  },
};

export const COMBAT_CLASS_LIST: CombatClassDef[] = Object.values(COMBAT_CLASSES);

export function getBruteCombatClass(brute: Pick<Brute, 'originId' | 'archetype'>): CombatClassDef {
  if (brute.originId && COMBAT_CLASSES[brute.originId]) {
    return COMBAT_CLASSES[brute.originId];
  }
  const arch = (brute.archetype ?? '').toLowerCase();
  if (arch.includes('berserk') || arch.includes('colosse')) return COMBAT_CLASSES.berserker;
  if (arch.includes('rôdeur') || arch.includes('rodeur') || arch.includes('archer')) return COMBAT_CLASSES.archer;
  if (arch.includes('arcan') || arch.includes('mage') || arch.includes('magic')) return COMBAT_CLASSES.arcaniste;
  if (arch.includes('assassin') || arch.includes('ombre') || arch.includes('lame')) return COMBAT_CLASSES.assassin;
  return COMBAT_CLASSES.gladiateur;
}

export const RARITY_MIN_LEVEL: Record<Rarity, number> = {
  commun: 1,
  peu_commun: 3,
  rare: 6,
  epique: 12,
  legendaire: 20,
};

export const RARITY_TIER_LABEL: Record<Rarity, string> = {
  commun: 'Commun · niveau 1',
  peu_commun: 'Inhabituel · niveau 3',
  rare: 'Rare · niveau 6',
  epique: 'Épique · niveau 12',
  legendaire: 'Légendaire · niveau 20',
};

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    order: number;
    hex: string;
    darkText: string;
    lightText: string;
    border: string;
    cardBg: string;
  }
> = {
  commun: {
    label: 'Commun',
    order: 0,
    hex: '#A8A29E',
    darkText: 'text-[#CBB599]',
    lightText: 'text-[#6E5440]',
    border: 'border-[#3A2C22]/45',
    cardBg: 'bg-[#211813]',
  },
  peu_commun: {
    label: 'Inhabituel',
    order: 1,
    hex: '#22C55E',
    darkText: 'text-[#4ADE80]',
    lightText: 'text-[#15803D]',
    border: 'border-[#22C55E]/45',
    cardBg: 'bg-[#211813]',
  },
  rare: {
    label: 'Rare',
    order: 2,
    hex: '#38BDF8',
    darkText: 'text-[#38BDF8]',
    lightText: 'text-[#1D4ED8]',
    border: 'border-[#38BDF8]/45',
    cardBg: 'bg-[#211813]',
  },
  epique: {
    label: 'Épique',
    order: 3,
    hex: '#C084FC',
    darkText: 'text-[#C084FC]',
    lightText: 'text-[#7E22CE]',
    border: 'border-[#C084FC]/45',
    cardBg: 'bg-[#211813]',
  },
  legendaire: {
    label: 'Légendaire',
    order: 4,
    hex: '#FACC15',
    darkText: 'text-[#FACC15]',
    lightText: 'text-[#B45309]',
    border: 'border-[#FACC15]/45',
    cardBg: 'bg-[#211813]',
  },
};

export function getMinLevelForRarity(rarity: Rarity): number {
  return RARITY_MIN_LEVEL[rarity] ?? 1;
}

export function getItemMinLevel(item: { minLevel?: number; rarity: Rarity }): number {
  return item.minLevel ?? getMinLevelForRarity(item.rarity);
}

export function canClassUseItem(
  item: { allowedClasses?: BuildClassId[] },
  classId: BuildClassId
): boolean {
  if (!item.allowedClasses || item.allowedClasses.length === 0) return true;
  return item.allowedClasses.includes(classId);
}

export function getItemClassLabel(item: { allowedClasses?: BuildClassId[] }): string {
  if (!item.allowedClasses || item.allowedClasses.length === 0) return 'Toutes classes';
  return item.allowedClasses.map((id) => COMBAT_CLASSES[id]?.name ?? id).join(' / ');
}

export function getMinLevelForPet(petId: 'chien' | 'loup' | 'ours'): number {
  if (petId === 'chien') return 1;
  if (petId === 'loup') return 4;
  return 8;
}

/**
 * Smooth weapon & spell mastery scaling across levels 1..75 so weapons and
 * spells remain decisive in late-game PvP without overshadowing stats.
 */
export function getLevelWeaponMasteryMult(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  return 1 + (clamped - 1) * 0.024;
}

/**
 * Scales companion HP & attack with owner level so companions stay relevant
 * up to Level 75 without becoming overpowered at Level 1.
 */
/**
 * Les passifs qui donnent Force, Agilité ou Rapidité suivent le niveau : ×1 au niveau 1,
 * ×2 vers le niveau 34, ×3,2 au niveau 75. Sans cela, « +4 Force » ne pesait plus rien
 * passé le niveau 30. Les PV donnés par un passif ne changent pas.
 */
export function getPassiveStatScale(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  return 1 + (clamped - 1) * 0.03;
}

export function getLevelPetScaleMult(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  return 1 + (clamped - 1) * 0.042;
}

export function getGearUpgradeCost(gearId: GearId, currentTier: number): number {
  const base = GEAR[gearId]?.price ?? 90;
  const mult = currentTier === 0 ? 0.55 : currentTier === 1 ? 0.9 : 1.35;
  return Math.max(40, Math.round((base * mult) / 5) * 5);
}

/**
 * Fair PvP cap on gold-purchased stat training sessions per level.
 * Prevents infinite Level-1 stat grinding while rewarding steady investment up to Level 75.
 */
export function getMaxTrainingForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  return 4 + clamped * 2;
}

export function getRemainingTrainingForLevel(brute: Brute): number {
  const used = brute.trainingUsed ?? 0;
  return Math.max(0, getMaxTrainingForLevel(brute.level) - used);
}

/**
 * Computes effective stat contribution of a single equipped gear piece,
 * scaling cleanly with its upgrade tier (+0 to +3).
 */
export function getScaledGearStats(gear: GearDef, tier = 0): {
  hp: number;
  strength: number;
  agility: number;
  speed: number;
  intelligence: number;
} {
  const clamped = Math.max(0, Math.min(COMBAT_CAPS.maxUpgradeTier, tier));
  const mult = 1 + clamped * COMBAT_CAPS.gearStatBonusPerTier;
  return {
    hp: gear.statBonuses.hp ? Math.round(gear.statBonuses.hp * mult) : 0,
    strength: gear.statBonuses.strength
      ? Math.max(gear.statBonuses.strength + (clamped >= 2 ? 1 : 0), Math.round(gear.statBonuses.strength * mult))
      : 0,
    agility: gear.statBonuses.agility
      ? Math.max(gear.statBonuses.agility + (clamped >= 2 ? 1 : 0), Math.round(gear.statBonuses.agility * mult))
      : 0,
    speed: gear.statBonuses.speed
      ? Math.max(gear.statBonuses.speed + (clamped >= 2 ? 1 : 0), Math.round(gear.statBonuses.speed * mult))
      : 0,
    intelligence: gear.statBonuses.intelligence
      ? Math.max(gear.statBonuses.intelligence + (clamped >= 2 ? 1 : 0), Math.round(gear.statBonuses.intelligence * mult))
      : 0,
  };
}

/**
 * Deterministic PvP Power Rating ("Indice de Puissance" / IP).
 * Used for fair Arena difficulty tags now and PvP matchmaking brackets later.
 */
export function computePowerRating(brute: Brute): number {
  // Base stats weight
  let score =
    brute.stats.hp * 1.15 +
    brute.stats.strength * 9.5 +
    brute.stats.agility * 9.5 +
    brute.stats.speed * 9.0 +
    (brute.stats.intelligence ?? 0) * 7.5;

  // Equipped gear weight (rarity + scaled stats + upgrade tier)
  const rarityWeight: Record<Rarity, number> = {
    commun: 16,
    peu_commun: 26,
    rare: 38,
    epique: 58,
    legendaire: 82,
  };

  const eq = brute.equippedGear;
  if (eq) {
    for (const gearId of [eq.helm, eq.shoulders, eq.armor, eq.gloves, eq.amulet, eq.shield]) {
      if (!gearId) continue;
      const g = GEAR[gearId];
      if (!g) continue;
      const tier = brute.gearUpgrades?.[gearId] ?? 0;
      const scaled = getScaledGearStats(g, tier);
      score +=
        rarityWeight[g.rarity] +
        tier * 14 +
        scaled.hp * 0.9 +
        (scaled.strength + scaled.agility + scaled.speed + scaled.intelligence) * 6;
    }

    // Active Armor Set (Panoplie) tier bonuses (2pc / 4pc / 5-6pc)
    const activeSets = computeActiveGearSets(brute);
    for (const progress of activeSets) {
      for (const tier of progress.activeTiers) {
        if (tier.requiredPieces === 2) score += 28;
        else if (tier.requiredPieces === 4) score += 55;
        else if (tier.requiredPieces >= 5) score += 90;
      }
    }

    // Socketed Gems & Forge Enchantments weight
    const craftBonuses = computeCraftingBonuses(brute);
    score += craftBonuses.socketedGemCount * 14 + craftBonuses.enchantedCount * 20;
  }

  // Class Talent Tree specializations weight
  const talentBonuses = computeTalentBonuses(brute);
  score += talentBonuses.ipBonus;

  // Top 2 weapons weight (primary carries highest weight + weapon mastery rank)
  const weaponScores = brute.weapons
    .map((wId: WeaponId) => {
      const w = WEAPONS[wId];
      if (!w) return 0;
      const tier = brute.weaponUpgrades?.[wId] ?? 0;
      const mastery = getWeaponMasteryBonuses(brute, wId);
      const avgDmg =
        ((w.minDmg + w.maxDmg) / 2) *
        (w.guaranteedDouble ? 1.55 : 1) *
        (1 + tier * COMBAT_CAPS.weaponDamageBonusPerTier) *
        mastery.damageMult *
        getWeaponQualityMult(brute, wId);
      return avgDmg * 2.4 + rarityWeight[w.rarity] * 0.45 + tier * 12 + (mastery.rank - 1) * 7;
    })
    .sort((a, b) => b - a);

  if (weaponScores[0]) score += weaponScores[0];
  if (weaponScores[1]) score += weaponScores[1] * 0.35;

  // Skills weight (capped at top 5 so wide collections don't inflate PvP rating unfairly)
  const skillScore = brute.skills
    .slice(0, 5)
    .reduce((acc, sId) => {
      const s = SKILLS[sId];
      if (!s) return acc;
      return acc + (s.kind === 'active' ? 24 : 20) + rarityWeight[s.rarity] * 0.25;
    }, 0);
  score += skillScore;

  // Active companion weight (only first companion enters the duel, scaled with pet level 1..10)
  if (brute.pets.length > 0) {
    const petId = brute.pets[0];
    const pet = PETS[petId];
    if (pet) {
      const petMult = getLevelPetScaleMult(brute.level);
      const petLvl = Math.max(1, Math.min(10, brute.petLevels?.[petId] ?? 1));
      const petPowerMult = 1 + (petLvl - 1) * 0.1;
      score += (pet.hp * 0.55 + ((pet.minDmg + pet.maxDmg) / 2) * 2.8) * petMult * petPowerMult;
    }
  }

  return Math.round(score);
}

export function getPowerMatchupLabel(
  playerPower: number,
  rivalPower: number
): { label: string; colorClass: string } {
  const ratio = rivalPower / Math.max(1, playerPower);
  if (ratio <= 0.88) {
    return { label: 'Favorable', colorClass: 'text-[#15803D]' };
  }
  if (ratio <= 1.12) {
    return { label: 'Équilibré', colorClass: 'text-[#B45309]' };
  }
  if (ratio <= 1.28) {
    return { label: 'Défi', colorClass: 'text-[#C2410C]' };
  }
  return { label: 'Redoutable', colorClass: 'text-[#B91C1C]' };
}

/**
 * Gains d'un combat selon l'écart de niveau (voir EQUILIBRAGE.md).
 * Contre un adversaire de son niveau : le gain de base, calculé sur le niveau du joueur.
 * Chaque niveau en dessous retire 20 % (plus rien à 5 niveaux d'écart : battre plus faible
 * ne fait pas progresser) ; chaque niveau au-dessus ajoute 20 %, jusqu'à ×2.
 */
export const LEVEL_GAP_REWARD = {
  perLevelBelow: 0.2,
  perLevelAbove: 0.2,
  maxMult: 2,
};

export function getLevelGapRewardMult(playerLevel: number, opponentLevel: number): number {
  const gap = opponentLevel - playerLevel;
  if (gap >= 0) return Math.min(LEVEL_GAP_REWARD.maxMult, 1 + gap * LEVEL_GAP_REWARD.perLevelAbove);
  return Math.max(0, Math.round((1 + gap * LEVEL_GAP_REWARD.perLevelBelow) * 100) / 100);
}

/**
 * XP et or d'un combat ordinaire (hors première victoire contre un champion).
 * `streak` : la série de victoires avant ce combat. Le bonus de série en pourcentage
 * (computeStreakGoldBonus) s'ajoute ensuite à l'or, il suit donc la même règle.
 */
export function computeFightRewards(
  playerLevel: number,
  opponentLevel: number,
  won: boolean,
  streak = 0
): { xp: number; gold: number; mult: number } {
  const mult = getLevelGapRewardMult(playerLevel, opponentLevel);
  if (mult <= 0) return { xp: 0, gold: 0, mult: 0 };
  const lv = playerLevel;
  const lateXpBoost = Math.pow(Math.max(0, lv - 12), 1.32) * 0.16;
  const cappedStreakBonus = Math.min(5, Math.max(0, streak)) * 3;
  if (won) {
    return {
      xp: Math.max(1, Math.round((4 + Math.floor(lv * 0.7 + lateXpBoost)) * mult)),
      gold: Math.round((22 + lv * 2.1 + cappedStreakBonus) * mult),
      mult,
    };
  }
  return {
    xp: Math.max(1, Math.round(Math.max(2, Math.floor(1 + lv * 0.25 + lateXpBoost * 0.3)) * mult)),
    gold: Math.round((9 + lv * 0.8) * mult),
    mult,
  };
}

/**
 * Clean serializable snapshot ready for future Multiplayer PvP matchmaking & cloud sync.
 */
export function exportPvpSnapshot(brute: Brute): PvpBruteSnapshot {
  return {
    version: 1,
    id: brute.id,
    name: brute.name,
    originId: brute.originId ?? getBruteCombatClass(brute).id,
    level: brute.level,
    powerRating: computePowerRating(brute),
    stats: { ...brute.stats },
    weapons: [...brute.weapons],
    weaponUpgrades: { ...(brute.weaponUpgrades ?? {}) },
    weaponMastery: {},
    masteryXp: getMasteryXp(brute),
    weaponQuality: { ...(brute.weaponQuality ?? {}) },
    favoriteWeapon: brute.favoriteWeapon ?? brute.weapons[0] ?? null,
    equippedGear: { ...(brute.equippedGear ?? {}) },
    gearUpgrades: { ...(brute.gearUpgrades ?? {}) },
    gearGems: { ...(brute.gearGems ?? {}) },
    gearEnchants: { ...(brute.gearEnchants ?? {}) },
    selectedTalents: { ...(brute.selectedTalents ?? {}) },
    talents: brute.talents ? [...brute.talents] : undefined,
    skills: [...brute.skills],
    equippedSpells: brute.equippedSpells ? [...brute.equippedSpells] : undefined,
    pets: [...brute.pets],
    petLevels: brute.petLevels ? { ...brute.petLevels } : undefined,
    ...(brute.build ? { build: brute.build } : {}),
    appearance: { ...brute.appearance },
  };
}
