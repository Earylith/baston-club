import { GEAR_LIST } from './catalog';
import { CHARGE_NAMES, CLASS_IDS, UNIVERSAL_GEAR, gearLevelOf } from './classContent';
import { addProperties, describePropertyFull, listProperties, PropertyMap } from './properties';
import { pointLines } from './points';
import { THEME_AGES, THEME_LIST, themePieceId, themeTierBonus } from './themeGear';
import { Brute, BuildClassId, BruteStats, GearId, Rarity } from './types';

/** « fosse », ou « classe_âge » : gladiateur_1, arcaniste_3… */
export type GearSetId = string;

export interface GearSetTierBonus {
  requiredPieces: 2 | 4 | 5 | 6;
  label: string;
  passiveTitle?: string;
  statBonuses?: Partial<BruteStats>;
  damageReduction?: number;
  reflectRatio?: number;
  lifestealRatio?: number;
  critBonus?: number;
  critDamageBonus?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  blockBonus?: number;
  spellBoost?: number;
  spellResist?: number;
  postureBonus?: number;
  startingRage?: number;
  rangedDmgBonus?: number;
  guardBreakBonus?: number;
  lowHpDmgBonus?: number;
  startingClassCharges?: number;
  startingGuard?: boolean;
  startingManaShieldRatio?: number;
  startingVenomTurns?: number;
  startingHunterMarks?: number;
  rageGainBonus?: number;
  /** mana ou énergie rendue en plus à chaque tour */
  resourceRegen?: number;
  /** propriétés uniques ouvertes par ce palier (voir properties.ts) */
  props?: PropertyMap;
}

export interface GearSetDef {
  id: GearSetId;
  name: string;
  shortName: string;
  classId?: BuildClassId;
  /** ensemble à thème, ouvert à toutes les classes (paliers à 2 et 4 pièces) */
  theme?: string;
  /** 1, 2 ou 3 pour une panoplie de classe, 1 à 4 pour un ensemble à thème */
  age?: number;
  /** niveaux des pièces qui la composent */
  levelRange: [number, number];
  tierRarity: Rarity;
  accentColor: string;
  glowColor: string;
  description: string;
  itemIds: GearId[];
  bonuses: GearSetTierBonus[];
}

export interface ActiveGearSetProgress {
  set: GearSetDef;
  equippedIds: GearId[];
  equippedCount: number;
  ownedIds: GearId[];
  activeTiers: GearSetTierBonus[];
  nextTier: GearSetTierBonus | null;
}

export interface AggregatedSetBonuses {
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
  spellResist: number;
  postureBonus: number;
  startingRage: number;
  rangedDmgBonus: number;
  guardBreakBonus: number;
  lowHpDmgBonus: number;
  startingClassCharges: number;
  startingGuard: boolean;
  startingManaShieldRatio: number;
  startingVenomTurns: number;
  startingHunterMarks: number;
  rageGainBonus: number;
  resourceRegen: number;
  props: PropertyMap;
  activeSetCount: number;
  highestTierUnlocked: 0 | 2 | 4 | 5 | 6;
  auraColor: string | null;
  primarySetName: string | null;
  activePassives: string[];
}

/**
 * Panoplies. Une seule est commune : la Fosse, la tenue de recrue du niveau 1.
 * Chaque classe a ensuite trois panoplies, une par âge : ses pièces des niveaux 2 à 17,
 * 18 à 39 puis 40 à 75. Porter 2, 4 puis 5 pièces du même âge ouvre les trois paliers.
 * Les valeurs suivent l'âge : les PV et les caractéristiques grandissent vite (elles sont
 * fixes face à des combattants qui grossissent), les pourcentages peu.
 */
export const SET_AGES = [
  { age: 1, roman: 'I', from: 2, to: 17, flat: 0.8, pct: 0.6, rarity: 'peu_commun' as Rarity },
  { age: 2, roman: 'II', from: 18, to: 39, flat: 1.8, pct: 1, rarity: 'epique' as Rarity },
  { age: 3, roman: 'III', from: 40, to: 75, flat: 3.3, pct: 1.4, rarity: 'legendaire' as Rarity },
];

type Age = (typeof SET_AGES)[number];
type Tier = Omit<GearSetTierBonus, 'label'>;

const pv = (a: Age, v: number) => Math.round((v * a.flat) / 2) * 2;
const pts = (a: Age, v: number) => Math.max(1, Math.round(v * a.flat));
const pct = (a: Age, v: number) => Math.round(v * a.pct * 100) / 100;
const flat = (a: Age, v: number) => Math.round(v * a.pct);
const pick = <T,>(a: Age, values: [T, T, T]) => values[a.age - 1];

interface ClassSetSpec {
  names: [string, string, string];
  article: [string, string, string];
  passive: [string, string, string];
  accent: string;
  glow: string;
  focus: string;
  tiers: (a: Age) => [Tier, Tier, Tier];
}

const CLASS_SETS: Record<BuildClassId, ClassSetSpec> = {
  gladiateur: {
    names: ['Légionnaire', 'Centurion', 'Olympe'],
    article: ['du Légionnaire', 'du Centurion', 'de l’Olympe'],
    passive: ['Mur de boucliers', 'Rempart du Centurion', 'Rempart de l’Olympe'],
    accent: '#D97706',
    glow: '#F59E0B',
    focus: 'Parade, posture et contre',
    tiers: (a) => [
      { requiredPieces: 2, statBonuses: { hp: pv(a, 26) }, blockBonus: pct(a, 0.05), postureBonus: flat(a, 16) },
      { requiredPieces: 4, statBonuses: { hp: pv(a, 46), strength: pts(a, 5) }, spellResist: pct(a, 0.06), counterBonus: pct(a, 0.1) },
      { requiredPieces: 5, startingClassCharges: 1, startingGuard: true, damageReduction: pick(a, [0.04, 0.06, 0.09]) },
    ],
  },
  berserker: {
    names: ['Pillard', 'Seigneur de guerre', 'Ragnarök'],
    article: ['du Pillard', 'du Seigneur de guerre', 'du Ragnarök'],
    passive: ['Sang chaud', 'Sang des Seigneurs', 'Sang du Ragnarök'],
    accent: '#DC2626',
    glow: '#F87171',
    focus: 'Force, Furie et vol de vie',
    tiers: (a) => [
      { requiredPieces: 2, statBonuses: { hp: pv(a, 24), strength: pts(a, 4) }, startingRage: flat(a, 14) },
      { requiredPieces: 4, statBonuses: { hp: pv(a, 44), strength: pts(a, 6) }, lifestealRatio: pct(a, 0.06), guardBreakBonus: pct(a, 0.12) },
      { requiredPieces: 5, statBonuses: { hp: pv(a, 30) }, startingClassCharges: pick(a, [1, 2, 3]), lowHpDmgBonus: pct(a, 0.14) },
    ],
  },
  archer: {
    names: ['Pisteur', 'Faucon', 'Artémis'],
    article: ['du Pisteur', 'du Faucon', 'd’Artémis'],
    passive: ['Œil du Pisteur', 'Œil du Faucon', 'Œil d’Artémis'],
    accent: '#10B981',
    glow: '#34D399',
    focus: 'Agilité, esquive et tirs',
    tiers: (a) => [
      { requiredPieces: 2, statBonuses: { hp: pv(a, 24), agility: pts(a, 4), speed: pts(a, 4) }, dodgeBonus: pct(a, 0.05) },
      { requiredPieces: 4, statBonuses: { hp: pv(a, 36), agility: pts(a, 8) }, critBonus: pct(a, 0.06), rangedDmgBonus: pct(a, 0.12) },
      { requiredPieces: 5, startingHunterMarks: pick(a, [1, 1, 2]), startingClassCharges: pick(a, [1, 1, 2]), critDamageBonus: pct(a, 0.16) },
    ],
  },
  arcaniste: {
    names: ['Apprenti', 'Archimage', 'Éternité'],
    article: ['de l’Apprenti', 'de l’Archimage', 'de l’Éternité'],
    passive: ['Aura de l’Apprenti', 'Aura de l’Archimage', 'Aura d’Éternité'],
    accent: '#7C3AED',
    glow: '#C084FC',
    focus: 'Intelligence, sorts et barrière',
    tiers: (a) => [
      { requiredPieces: 2, statBonuses: { hp: pv(a, 22), intelligence: pts(a, 4) }, spellBoost: pct(a, 0.05) },
      { requiredPieces: 4, statBonuses: { intelligence: pts(a, 6), speed: pts(a, 4) }, spellBoost: pct(a, 0.07), startingRage: flat(a, 10) },
      { requiredPieces: 5, startingClassCharges: 1, startingManaShieldRatio: pick(a, [0.08, 0.12, 0.16]) },
    ],
  },
  assassin: {
    names: ['Murmures', 'Faucheur', 'Néant'],
    article: ['des Murmures', 'du Faucheur', 'du Néant'],
    passive: ['Lame des Murmures', 'Lame du Faucheur', 'Lame du Néant'],
    accent: '#0284C7',
    glow: '#38BDF8',
    focus: 'Critiques, esquive et poison',
    tiers: (a) => [
      { requiredPieces: 2, statBonuses: { hp: pv(a, 24), agility: pts(a, 4), speed: pts(a, 4) }, critBonus: pct(a, 0.05) },
      { requiredPieces: 4, statBonuses: { hp: pv(a, 36), agility: pts(a, 6), speed: pts(a, 6) }, dodgeBonus: pct(a, 0.05), critDamageBonus: pct(a, 0.12) },
      { requiredPieces: 5, startingClassCharges: 1, startingVenomTurns: pick(a, [1, 2, 3]) },
    ],
  },
};

const CLASS_NOUN: Record<BuildClassId, string> = {
  gladiateur: 'de gladiateur',
  berserker: 'de berserker',
  archer: 'de rôdeur',
  arcaniste: 'd’arcaniste',
  assassin: 'd’assassin',
};

const pc = (v: number) => `${Math.round(v * 100)} %`;

/** Le texte d'un palier, écrit depuis ses valeurs : il ne peut pas mentir. */
export function describeSetTier(t: Tier, classId?: BuildClassId): string {
  const out: string[] = [];
  const st = t.statBonuses ?? {};
  if (st.hp) out.push(`+${st.hp} PV`);
  const four = [st.strength, st.agility, st.speed, st.intelligence];
  if (four.every((v) => v && v === four[0])) {
    out.push(`+${four[0]} à toutes les caractéristiques`);
  } else {
    if (st.strength) out.push(`+${st.strength} Force`);
    if (st.agility) out.push(`+${st.agility} Agilité`);
    if (st.speed) out.push(`+${st.speed} Rapidité`);
    if (st.intelligence) out.push(`+${st.intelligence} Intelligence`);
  }
  out.push(...pointLines(t));
  if (t.spellResist) out.push(`+${pc(t.spellResist)} Résistance aux sorts`);
  if (t.rangedDmgBonus) out.push(`+${pc(t.rangedDmgBonus)} Dégâts à distance`);
  if (t.guardBreakBonus) out.push(`+${pc(t.guardBreakBonus)} Brise-garde`);
  if (t.lowHpDmgBonus) out.push(`+${pc(t.lowHpDmgBonus)} dégâts sous 50 % PV`);
  if (t.postureBonus) out.push(`+${t.postureBonus} Posture`);
  if (t.startingRage) out.push(`+${t.startingRage} Furie au départ`);
  if (t.rageGainBonus) out.push(`+${pc(t.rageGainBonus)} gain de Furie`);
  if (t.resourceRegen) out.push(`+${t.resourceRegen} énergie ou mana par tour`);
  if (t.startingHunterMarks) {
    out.push(`${t.startingHunterMarks} ${t.startingHunterMarks > 1 ? 'Marques posées' : 'Marque posée'} dès le premier tour`);
  } else if (t.startingClassCharges) {
    const n = t.startingClassCharges;
    const names = classId ? CHARGE_NAMES[classId] : (['charge de classe', 'charges de classe'] as [string, string]);
    out.push(`+${n} ${n > 1 ? names[1] : names[0]} au départ`);
  }
  if (t.startingGuard) out.push('Garde levée au départ');
  if (t.startingManaShieldRatio) out.push(`Barrière de mana au départ (${pc(t.startingManaShieldRatio)} des PV)`);
  if (t.startingVenomTurns) {
    out.push(`Lames empoisonnées pendant ${t.startingVenomTurns} tour${t.startingVenomTurns > 1 ? 's' : ''}`);
  }
  for (const p of listProperties(t.props)) out.push(describePropertyFull(p.id, p.value));
  return out.join(' · ');
}

function buildSets(): Record<GearSetId, GearSetDef> {
  const out: Record<GearSetId, GearSetDef> = {};
  const fosseTiers: Tier[] = [
    { requiredPieces: 2, statBonuses: { hp: 16, strength: 2, agility: 2, speed: 2, intelligence: 2 } },
    { requiredPieces: 4, statBonuses: { hp: 28 }, critBonus: 0.04, damageReduction: 0.04 },
    { requiredPieces: 5, passiveTitle: 'Cœur de la Fosse', startingRage: 15, lifestealRatio: 0.05, postureBonus: 18 },
  ];
  out.fosse = {
    id: 'fosse',
    name: 'Panoplie de la Fosse',
    shortName: 'Fosse',
    levelRange: [1, 1],
    tierRarity: 'commun',
    accentColor: '#A16207',
    glowColor: '#D6B37A',
    description: 'La tenue de recrue, la seule que toutes les classes portent. Elle tient jusqu’aux premières pièces de classe.',
    itemIds: [...UNIVERSAL_GEAR, 'rondache_bois'],
    bonuses: fosseTiers.map((t) => ({ ...t, label: describeSetTier(t) })),
  };

  const inFosse = new Set(out.fosse.itemIds);
  for (const classId of CLASS_IDS) {
    const spec = CLASS_SETS[classId];
    const mine = GEAR_LIST.filter(
      (g) => g.allowedClasses?.length === 1 && g.allowedClasses[0] === classId && !inFosse.has(g.id)
    );
    for (const a of SET_AGES) {
      const i = a.age - 1;
      const items = mine
        .filter((g) => {
          const lv = gearLevelOf(g);
          return a.age === 1 ? lv <= a.to : lv >= a.from && lv <= a.to;
        })
        .sort((x, y) => gearLevelOf(x) - gearLevelOf(y));
      const tiers = spec.tiers(a);
      tiers[2].passiveTitle = spec.passive[i];
      const id = `${classId}_${a.age}`;
      out[id] = {
        id,
        name: `Panoplie ${spec.article[i]}`,
        shortName: spec.names[i],
        classId,
        age: a.age,
        levelRange: [a.from, a.to],
        tierRarity: a.rarity,
        accentColor: spec.accent,
        glowColor: spec.glow,
        description: `Les pièces ${CLASS_NOUN[classId]} des niveaux ${a.from} à ${a.to}. ${spec.focus}.`,
        itemIds: items.map((g) => g.id),
        bonuses: tiers.map((t) => ({ ...t, label: describeSetTier(t, classId) })),
      };
    }
  }

  for (const t of THEME_LIST) {
    for (const a of THEME_AGES) {
      const itemIds = (['gloves', 'shoulders', 'helm', 'amulet', 'armor'] as const).map((slot) => themePieceId(t.id, slot, a.age));
      const levels = GEAR_LIST.filter((g) => itemIds.includes(g.id)).map(gearLevelOf);
      const id = `th_${t.id}_${a.age}`;
      out[id] = {
        id,
        name: `Ensemble ${t.ages[a.age - 1]}`,
        shortName: `${t.name} ${a.roman}`,
        theme: t.id,
        age: a.age,
        levelRange: [Math.min(...levels), Math.max(...levels)],
        tierRarity: a.rarity,
        accentColor: t.accent,
        glowColor: t.glow,
        description: `Ouvert à toutes les classes. ${t.focus}.`,
        itemIds,
        bonuses: t.tiers.map((tier, i) => {
          const bonus = themeTierBonus(tier, a);
          return { ...bonus, ...(i === 1 ? { passiveTitle: t.passive } : {}), label: describeSetTier(bonus) };
        }),
      };
    }
  }
  return out;
}

export const GEAR_SETS: Record<GearSetId, GearSetDef> = buildSets();

/** La panoplie de classe qui correspond à un niveau. */
export function getClassSetForLevel(classId: BuildClassId, level: number): GearSetDef {
  const a = SET_AGES.find((x) => level <= x.to) ?? SET_AGES[SET_AGES.length - 1];
  return GEAR_SETS[`${classId}_${a.age}`];
}

export const GEAR_SET_LIST: GearSetDef[] = Object.values(GEAR_SETS);

const ITEM_TO_SET = new Map<GearId, GearSetDef>();
for (const setDef of GEAR_SET_LIST) {
  for (const itemId of setDef.itemIds) {
    if (!ITEM_TO_SET.has(itemId)) {
      ITEM_TO_SET.set(itemId, setDef);
    }
  }
}

export function getGearSetForItem(gearId: GearId | null | undefined): GearSetDef | null {
  if (!gearId) return null;
  return ITEM_TO_SET.get(gearId) ?? null;
}

export function getEquippedGearIds(brute: Pick<Brute, 'equippedGear'>): GearId[] {
  const eq = brute.equippedGear;
  if (!eq) return [];
  const list: GearId[] = [];
  for (const id of [eq.helm, eq.shoulders, eq.armor, eq.gloves, eq.amulet, eq.shield]) {
    if (id) list.push(id);
  }
  return list;
}

/**
 * Returns progress for every Armor Set where the brute has at least 1 equipped piece,
 * sorted by equipped count descending.
 */
export function computeActiveGearSets(
  brute: Pick<Brute, 'equippedGear' | 'ownedGear'>
): ActiveGearSetProgress[] {
  const equipped = getEquippedGearIds(brute);
  if (equipped.length === 0) return [];
  const ownedSet = new Set<GearId>([...(brute.ownedGear ?? []), ...equipped]);

  const counts = new Map<GearSetId, GearId[]>();
  for (const id of equipped) {
    const set = getGearSetForItem(id);
    if (!set) continue;
    const arr = counts.get(set.id) ?? [];
    arr.push(id);
    counts.set(set.id, arr);
  }

  const results: ActiveGearSetProgress[] = [];
  for (const [setId, eqIds] of counts.entries()) {
    const set = GEAR_SETS[setId];
    const activeTiers = set.bonuses.filter((b) => eqIds.length >= b.requiredPieces);
    const nextTier = set.bonuses.find((b) => eqIds.length < b.requiredPieces) ?? null;
    const ownedIds = set.itemIds.filter((id) => ownedSet.has(id));
    results.push({
      set,
      equippedIds: eqIds,
      equippedCount: eqIds.length,
      ownedIds,
      activeTiers,
      nextTier,
    });
  }

  return results.sort((a, b) => {
    if (b.activeTiers.length !== a.activeTiers.length) {
      return b.activeTiers.length - a.activeTiers.length;
    }
    return b.equippedCount - a.equippedCount;
  });
}

/**
 * Aggregates all active 2/4/6-piece Panoply bonuses into a single clean struct
 * consumed by computeEffectiveStats, computeGearBonuses, computePowerRating, and CombatSession.
 */
export function computeAggregatedSetBonuses(
  brute: Pick<Brute, 'equippedGear' | 'ownedGear'>
): AggregatedSetBonuses {
  const agg: AggregatedSetBonuses = {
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
    spellResist: 0,
    postureBonus: 0,
    startingRage: 0,
    rangedDmgBonus: 0,
    guardBreakBonus: 0,
    lowHpDmgBonus: 0,
    startingClassCharges: 0,
    startingGuard: false,
    startingManaShieldRatio: 0,
    startingVenomTurns: 0,
    startingHunterMarks: 0,
    rageGainBonus: 0,
    resourceRegen: 0,
    props: {},
    activeSetCount: 0,
    highestTierUnlocked: 0,
    auraColor: null,
    primarySetName: null,
    activePassives: [],
  };

  const sets = computeActiveGearSets(brute);
  for (const progress of sets) {
    if (progress.activeTiers.length === 0) continue;
    agg.activeSetCount++;

    for (const tier of progress.activeTiers) {
      if (tier.requiredPieces > agg.highestTierUnlocked) {
        agg.highestTierUnlocked = tier.requiredPieces;
        agg.auraColor = progress.set.glowColor;
        agg.primarySetName = progress.set.name;
      } else if (!agg.auraColor) {
        agg.auraColor = progress.set.glowColor;
        agg.primarySetName = progress.set.name;
      }

      if (tier.passiveTitle) {
        agg.activePassives.push(`${tier.passiveTitle} (${progress.set.shortName})`);
      }
      if (tier.statBonuses) {
        agg.statBonuses.hp += tier.statBonuses.hp ?? 0;
        agg.statBonuses.strength += tier.statBonuses.strength ?? 0;
        agg.statBonuses.agility += tier.statBonuses.agility ?? 0;
        agg.statBonuses.speed += tier.statBonuses.speed ?? 0;
        agg.statBonuses.intelligence += tier.statBonuses.intelligence ?? 0;
      }
      agg.damageReduction += tier.damageReduction ?? 0;
      agg.reflectRatio += tier.reflectRatio ?? 0;
      agg.lifestealRatio += tier.lifestealRatio ?? 0;
      agg.critBonus += tier.critBonus ?? 0;
      agg.critDamageBonus += tier.critDamageBonus ?? 0;
      agg.dodgeBonus += tier.dodgeBonus ?? 0;
      agg.counterBonus += tier.counterBonus ?? 0;
      agg.blockBonus += tier.blockBonus ?? 0;
      agg.spellBoost += tier.spellBoost ?? 0;
      agg.spellResist += tier.spellResist ?? 0;
      agg.postureBonus += tier.postureBonus ?? 0;
      agg.startingRage += tier.startingRage ?? 0;
      agg.rangedDmgBonus += tier.rangedDmgBonus ?? 0;
      agg.guardBreakBonus += tier.guardBreakBonus ?? 0;
      agg.lowHpDmgBonus += tier.lowHpDmgBonus ?? 0;
      agg.startingClassCharges += tier.startingClassCharges ?? 0;
      agg.rageGainBonus += tier.rageGainBonus ?? 0;
      agg.resourceRegen += tier.resourceRegen ?? 0;
      addProperties(agg.props, tier.props);
      if (tier.startingGuard) agg.startingGuard = true;
      agg.startingManaShieldRatio = Math.max(
        agg.startingManaShieldRatio,
        tier.startingManaShieldRatio ?? 0
      );
      agg.startingVenomTurns = Math.max(agg.startingVenomTurns, tier.startingVenomTurns ?? 0);
      agg.startingHunterMarks = Math.max(agg.startingHunterMarks, tier.startingHunterMarks ?? 0);
    }
  }

  return agg;
}
