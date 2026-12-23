import { BruteStats, WeaponDef } from './types';

/**
 * Ce que chaque caractéristique apporte à TOUTES les classes. Le moteur de combat, la fiche du
 * combattant et le camp d'entraînement lisent les mêmes fonctions : ce que l'écran annonce est
 * ce qui se passe en combat.
 *
 *  - Force : l'impact. Tous les coups d'arme (lame, flèche ou bâton), les dégâts critiques,
 *    les dégâts de posture, et une garde plus solide.
 *  - Agilité : la finesse. Critique, esquive, contre et précision.
 *  - Rapidité : le rythme. Des tours plus fréquents, des enchaînements, l'initiative.
 *  - Intelligence : l'esprit. Techniques, sorts et spécial, énergie ou mana, brûlures, poisons et
 *    saignements, soins et barrières, résistances.
 *  - PV : l'endurance.
 *
 * S'y ajoute l'affinité de l'arme tenue (weaponScaling) : c'est elle qui dit quelle
 * caractéristique nourrit les dégâts.
 */

/** Stat rapportée à ce qu'un combattant équilibré possède à ce niveau (1 = un profil moyen, 2 à 2,6 = une caractéristique maîtresse bien équipée). */
export function levelNormalizedStat(value: number, level: number): number {
  return Math.max(0, value) / (8 + 1.6 * Math.max(1, level));
}

/**
 * La règle des points. Critique, esquive, contre, parade, enchaînement, dégâts critiques, vol de vie,
 * renvoi, réduction de dégâts et puissance des sorts se cumulent en points, puis : 100 points
 * donnent 50 %, 200 en donnent 67 %, 300 en donnent 75 %. Aucun plafond : chaque point compte,
 * toujours un peu moins que le précédent. (Dans le code, un point vaut 0,01.)
 */
export function share(points: number): number {
  return points > 0 ? points / (1 + points) : 0;
}

/**
 * [maximum, demi-valeur] : maximum × norme / (norme + demi-valeur). Rendements décroissants : les
 * premiers points d'une caractéristique valent plus que les derniers. Un combattant peut donc
 * s'offrir une deuxième ou une troisième caractéristique sans jeter ses points.
 */
type Rate = readonly [number, number];
const at = (r: Rate, norm: number) => (r[0] * norm) / (norm + r[1]);

/** Points de départ de tout combattant, avant ses caractéristiques, sa classe et ses objets. */
export const BASE_CHANCE = { crit: 0.06, dodge: 0.03, counter: 0.03 } as const;

/** Réglés par simulation (tools/equilibrage/caracteristiques.ts), voir EQUILIBRAGE.md. */
export const ATTRIBUTES = {
  strength: {
    /** dégâts de tous les coups d'arme */
    impact: [0.75, 1.4] as Rate,
    /** multiplicateur des coups critiques */
    critDamage: [0.55, 1.4] as Rate,
    /** dégâts de posture */
    posture: [1.3, 1.4] as Rate,
    /** ce que la parade retient en plus */
    guard: [0.4, 1.4] as Rate,
  },
  agility: {
    /** points de critique, d'esquive et de contre, par point de norme */
    crit: 0.33,
    dodge: 0.185,
    counter: 0.13,
    /** l'esquive, la parade et les résistances aux sorts adverses perdent cette part */
    precision: [0.6, 1.4] as Rate,
  },
  speed: {
    /** points d'enchaînement, par point de norme */
    combo: 0.085,
    /** jauge d'action : base × (1 + turns), qui dit combien de tours en plus */
    paceBase: 46,
    turns: [0.73, 5.7] as Rate,
    /** avance au premier tour, par point de norme (jusqu'à 3) */
    opening: 18,
  },
  intelligence: {
    /** dégâts des sorts, des techniques et du spécial, par point de norme */
    spellPower: 0.17,
    /** brûlure, poison et saignement infligés */
    affliction: [0.8, 1.2] as Rate,
    /** soins et barrières reçus de ses propres techniques, potions et effets */
    healing: [0.45, 1.2] as Rate,
    /** chance de résister à un étourdissement, un piège, un silence ou un désarmement */
    controlResist: [0.36, 1.2] as Rate,
    spellResist: [0.16, 1.2] as Rate,
  },
} as const;

/** Précision : l'Agilité surtout, la Rapidité et la Force un peu. */
export function precisionStat(s: BruteStats): number {
  return s.agility * 0.75 + s.speed * 0.35 + s.strength * 0.2;
}

export interface AttributeEffects {
  norm: { strength: number; agility: number; speed: number; intelligence: number };
  /** Force */
  impact: number;
  critDamage: number;
  posture: number;
  guard: number;
  /** Agilité */
  crit: number;
  dodge: number;
  counter: number;
  precision: number;
  /** Rapidité */
  combo: number;
  pace: number;
  opening: number;
  /** Intelligence */
  spellPower: number;
  affliction: number;
  healing: number;
  controlResist: number;
  spellResist: number;
}

/** Tous les effets des caractéristiques d'un combattant à son niveau. */
export function attributeEffects(s: BruteStats, level: number): AttributeEffects {
  const A = ATTRIBUTES;
  const n = {
    strength: levelNormalizedStat(s.strength, level),
    agility: levelNormalizedStat(s.agility, level),
    speed: levelNormalizedStat(s.speed, level),
    intelligence: levelNormalizedStat(s.intelligence ?? 0, level),
  };
  return {
    norm: n,
    impact: at(A.strength.impact, n.strength),
    critDamage: at(A.strength.critDamage, n.strength),
    posture: at(A.strength.posture, n.strength),
    guard: at(A.strength.guard, n.strength),
    crit: A.agility.crit * n.agility,
    dodge: A.agility.dodge * n.agility,
    counter: A.agility.counter * n.agility,
    precision: at(A.agility.precision, levelNormalizedStat(precisionStat(s), level)),
    combo: A.speed.combo * n.speed,
    pace: A.speed.paceBase * (1 + at(A.speed.turns, n.speed)),
    opening: A.speed.opening * Math.min(3, n.speed),
    spellPower: A.intelligence.spellPower * n.intelligence,
    affliction: at(A.intelligence.affliction, n.intelligence),
    healing: at(A.intelligence.healing, n.intelligence),
    controlResist: at(A.intelligence.controlResist, n.intelligence),
    spellResist: at(A.intelligence.spellResist, n.intelligence),
  };
}

/* ---------- affinités des armes ---------- */

/** Part de chaque caractéristique dans les dégâts d'une arme. « hp » : par tranche de HP_PER_POINT PV max. */
export interface WeaponScaling {
  strength?: number;
  agility?: number;
  speed?: number;
  intelligence?: number;
  hp?: number;
}
export type ScalingStat = keyof WeaponScaling;

/** PV max qui valent un point de caractéristique (4 PV d'entraînement × 1,25). */
export const HP_PER_POINT = 5;

export const FIST_SCALING: WeaponScaling = { strength: 0.92 };
const RANGED: WeaponScaling = { agility: 0.6, speed: 0.22 };
const ARCANE: WeaponScaling = { intelligence: 0.56, speed: 0.17 };
const NIMBLE: WeaponScaling = { strength: 0.36, agility: 0.48 };
const HEAVY: WeaponScaling = { strength: 0.82 };
const NIMBLE_KEYS = new Set(['couteau', 'dagues_venin', 'lames_doubles', 'katana']);

const BOW_KEYS = new Set(['arc_court', 'arc_chasse', 'arc_composite', 'arc_cristal', 'arbalete']);

/** Arcs et arbalètes : l'arme reste en main et tire. Les autres armes à distance se lancent. */
export function shootsArrows(w: Pick<WeaponDef, 'id' | 'type' | 'visualKey' | 'bow'> | null | undefined): boolean {
  return w?.type === 'ranged' && (w.bow === true || BOW_KEYS.has(w.visualKey ?? w.id));
}

/** L'affinité d'une arme : la sienne si elle en a une, sinon celle de sa famille. */
export function weaponScaling(w: Pick<WeaponDef, 'type' | 'speedBonus' | 'visualKey' | 'scaling'> | null | undefined): WeaponScaling {
  if (!w) return FIST_SCALING;
  if (w.scaling) return w.scaling;
  if (w.type === 'ranged') return RANGED;
  if (w.type === 'arcane') return ARCANE;
  if (w.speedBonus >= 3 || w.type === 'whip' || w.type === 'exotic' || NIMBLE_KEYS.has(w.visualKey ?? '')) return NIMBLE;
  return HEAVY;
}

/** Ce que l'affinité ajoute aux dégâts, pour ces caractéristiques. */
export function scalingValue(sc: WeaponScaling, s: BruteStats): number {
  return (
    (sc.strength ?? 0) * s.strength +
    (sc.agility ?? 0) * s.agility +
    (sc.speed ?? 0) * s.speed +
    (sc.intelligence ?? 0) * (s.intelligence ?? 0) +
    (sc.hp ?? 0) * (s.hp / HP_PER_POINT)
  );
}

const sumScaling = (sc: WeaponScaling) =>
  (sc.strength ?? 0) + (sc.agility ?? 0) + (sc.speed ?? 0) + (sc.intelligence ?? 0) + (sc.hp ?? 0);

/** Affinité totale d'une arme ordinaire : au-dessus, l'arme renforce aussi les techniques ; en dessous, elle les affaiblit. */
const USUAL_AFFINITY = 0.76;

/**
 * Techniques et spécial de classe : on les porte avec l'arme tenue. La moitié de ce que donnent les
 * caractéristiques suit les affinités de l'arme ; l'autre suit la formule d'origine de la technique (`own`),
 * ou l'arme encore si elle convient mieux au combattant. Un berserker à la hache d'agilité garde donc un
 * spécial digne de ce nom, et une arme mal choisie se paie aussi sur les techniques.
 */
export function techniqueValue(own: WeaponScaling, weapon: WeaponScaling, s: BruteStats): number {
  const held = (scalingValue(weapon, s) / USUAL_AFFINITY) * sumScaling(own);
  return (held + Math.max(scalingValue(own, s), held)) / 2;
}

export const SCALING_LABEL: Record<ScalingStat, string> = {
  strength: 'Force',
  agility: 'Agilité',
  speed: 'Rapidité',
  intelligence: 'Intelligence',
  hp: 'PV',
};
export type ScalingGrade = 'S' | 'A' | 'B' | 'C' | 'D';
/** Note d'affinité, pour l'affichage. */
export function scalingGrade(stat: ScalingStat, v: number): ScalingGrade {
  const x = stat === 'hp' ? v * 1.6 : v;
  return x >= 0.7 ? 'S' : x >= 0.5 ? 'A' : x >= 0.34 ? 'B' : x >= 0.2 ? 'C' : 'D';
}
/** Les affinités d'une arme, de la plus forte à la plus faible. */
export function scalingList(w: Parameters<typeof weaponScaling>[0]): { stat: ScalingStat; label: string; value: number; grade: ScalingGrade }[] {
  const sc = weaponScaling(w);
  return (Object.keys(sc) as ScalingStat[])
    .filter((k) => (sc[k] ?? 0) > 0)
    .map((k) => ({ stat: k, label: SCALING_LABEL[k], value: sc[k]!, grade: scalingGrade(k, sc[k]!) }))
    .sort((a, b) => b.value * (b.stat === 'hp' ? 1.6 : 1) - a.value * (a.stat === 'hp' ? 1.6 : 1));
}
