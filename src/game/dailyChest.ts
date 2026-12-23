import {
  CONSUMABLES,
  CONSUMABLE_LIST,
  GEAR,
  GEAR_LIST,
  SKILL_LIST,
  SKILLS,
  WEAPONS,
  WEAPON_LIST,
} from './catalog';
import {
  canClassUseItem,
  COMBAT_CAPS,
  getBruteCombatClass,
  getItemMinLevel,
  getWeaponQualityInfo,
  MAX_WEAPON_QUALITY,
  MIN_WEAPON_QUALITY,
} from './balance';
import { createRng, hashString } from './bruteGenerator';
import {
  Brute,
  BruteStats,
  ChestInventory,
  ChestReward,
  ConsumableId,
  DailyChestState,
  GearDef,
  Rarity,
  SkillDef,
  WeaponDef,
} from './types';

export const VICTORY_CHEST_WINS_TARGET = 5;

/** Tous les 10 coffres ouverts, le suivant bénéficie d'une Amélioration de rareté garantie (ou bonus d'Éclats si déjà Légendaire). */
export const MYTHIC_PITY_EVERY = 10;

export function getChestPityProgress(state: DailyChestState): {
  current: number;
  target: number;
  nextIsGuaranteed: boolean;
} {
  const current = state.totalOpened % MYTHIC_PITY_EVERY;
  return {
    current,
    target: MYTHIC_PITY_EVERY,
    nextIsGuaranteed: current === MYTHIC_PITY_EVERY - 1,
  };
}

export interface DailyStreakDayPlan {
  day: number;
  rarity: Rarity;
  bonusShards: number;
  bonusFureur: number;
  tagline: string;
}

/**
 * Feuille de route de la Série Quotidienne sur 7 jours consécutifs (toutes les 24h) :
 * Chaque jour débloque un coffre plus puissant + des bonus d'Éclats et de Fureur,
 * jusqu'au Coffre Solaire LÉGENDAIRE du Jour 7 !
 */
export const DAILY_STREAK_PLAN: readonly DailyStreakDayPlan[] = [
  { day: 1, rarity: 'commun', bonusShards: 0, bonusFureur: 0, tagline: 'Coffre de Fer' },
  { day: 2, rarity: 'peu_commun', bonusShards: 6, bonusFureur: 0, tagline: 'Vert + 6 Éclats' },
  { day: 3, rarity: 'peu_commun', bonusShards: 12, bonusFureur: 2, tagline: 'Vert + 2 Fureur' },
  { day: 4, rarity: 'rare', bonusShards: 16, bonusFureur: 0, tagline: 'Bleu + 16 Éclats' },
  { day: 5, rarity: 'rare', bonusShards: 22, bonusFureur: 3, tagline: 'Bleu + 3 Fureur' },
  { day: 6, rarity: 'epique', bonusShards: 34, bonusFureur: 3, tagline: 'Épique + 3 Fureur' },
  { day: 7, rarity: 'legendaire', bonusShards: 50, bonusFureur: 5, tagline: 'SOLAIRE + 5 Fureur' },
];

/** Progression croissante sur 7 jours consécutifs (toutes les 24h) : Commun -> Légendaire ! */
export const DAILY_STREAK_RARITIES: readonly Rarity[] = DAILY_STREAK_PLAN.map((p) => p.rarity);

export function getDailyStreakDayPlan(dayInCycle: number): DailyStreakDayPlan {
  const idx = Math.max(0, Math.min(6, (((dayInCycle - 1) % 7) + 7) % 7));
  return DAILY_STREAK_PLAN[idx];
}

export function getDailyChestRarityForDay(dayInCycle: number): Rarity {
  return getDailyStreakDayPlan(dayInCycle).rarity;
}

export interface ChestTierDef {
  rarity: Rarity;
  name: string;
  shortName: string;
  price: number;
  cards: number;
  hex: string;
  glowHex: string;
  woodDark: string;
  woodLight: string;
  metalHex: string;
  subtitle: string;
}

export const CHEST_TIER_ORDER: Rarity[] = [
  'commun',
  'peu_commun',
  'rare',
  'epique',
  'legendaire',
];

/**
 * Tables de taux de drop RNG (%) par couleur de coffre (somme = 100 %).
 * Chaque carte de butin tire sa propre rareté de manière indépendante :
 * même un Coffre de Fer peut créer un coup de chance Épique ou Légendaire !
 */
export const CHEST_DROP_RATES: Record<Rarity, Record<Rarity, number>> = {
  commun: { commun: 56, peu_commun: 30, rare: 11, epique: 2.5, legendaire: 0.5 },
  peu_commun: { commun: 12, peu_commun: 54, rare: 25, epique: 7.5, legendaire: 1.5 },
  rare: { commun: 0, peu_commun: 14, rare: 56, epique: 25, legendaire: 5 },
  epique: { commun: 0, peu_commun: 0, rare: 18, epique: 66, legendaire: 16 },
  legendaire: { commun: 0, peu_commun: 0, rare: 0, epique: 28, legendaire: 72 },
};

/**
 * Poids de qualité d'arme (-2 Rouillée, -1 Émoussée, 0 Normale, 1 Supérieure, 2 Exceptionnelle, 3 Mythique, 4 Divine)
 * selon la rareté tirée : les petits coffres peuvent sortir une arme rouillée ou un miracle Divin !
 */
export const DROP_QUALITY_IDS = [-2, -1, 0, 1, 2, 3, 4] as const;
export const DROP_QUALITY_WEIGHTS: Record<Rarity, readonly [number, number, number, number, number, number, number]> = {
  commun: [16, 20, 38, 17, 6.5, 2, 0.5],
  peu_commun: [8, 15, 38, 25, 10, 3, 1],
  rare: [3, 8, 33, 30, 18, 6, 2],
  epique: [0, 3, 22, 33, 25, 12, 5],
  legendaire: [0, 0, 12, 30, 30, 19, 9],
};

/** Table de la deuxième pièce des coffres à quatre cartes : un rang au-dessous. */
export const secondLootTable = (chest: Rarity): Rarity => (chest === 'legendaire' ? 'epique' : 'rare');
/** Une chance sur six que le coffre monte d'un rang à l'ouverture. */
export const CHEST_UPGRADE_CHANCE = 0.16;

/** Tire la rareté d'une carte selon la table pondérée du coffre. */
export function rollCardRarity(chestRarity: Rarity, rng: () => number): Rarity {
  const table = CHEST_DROP_RATES[chestRarity];
  const roll = rng() * 100;
  let acc = 0;
  for (const r of CHEST_TIER_ORDER) {
    acc += table[r];
    if (roll < acc) return r;
  }
  return chestRarity;
}

/** Tire la qualité aléatoire d'une arme droppée (-2 Rouillée -> 4 Divine). */
export function rollWeaponQualityForDrop(rng: () => number, rarity: Rarity, bonusStep = 0): number {
  const weights = DROP_QUALITY_WEIGHTS[rarity];
  const total = weights.reduce((a, b) => a + b, 0);
  const roll = rng() * total;
  let acc = 0;
  let q = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (roll < acc) {
      q = DROP_QUALITY_IDS[i];
      break;
    }
  }
  return Math.max(MIN_WEAPON_QUALITY, Math.min(MAX_WEAPON_QUALITY, q + bonusStep));
}

const RARITY_RANK: Record<Rarity, number> = {
  commun: 0,
  peu_commun: 1,
  rare: 2,
  epique: 3,
  legendaire: 4,
};

export const CHEST_TIERS: Record<Rarity, ChestTierDef> = {
  commun: {
    rarity: 'commun',
    name: 'Coffre de Fer',
    shortName: 'Commun',
    price: 140,
    cards: 3,
    hex: '#A8A29E',
    glowHex: '#D6D3D1',
    woodDark: '#44352B',
    woodLight: '#6E5544',
    metalHex: '#A8A29E',
    subtitle: 'Une pièce, commune ou inhabituelle le plus souvent.',
  },
  peu_commun: {
    rarity: 'peu_commun',
    name: 'Coffre d’Émeraude',
    shortName: 'Vert',
    price: 260,
    cards: 3,
    hex: '#22C55E',
    glowHex: '#4ADE80',
    woodDark: '#173A26',
    woodLight: '#245E3B',
    metalHex: '#4ADE80',
    subtitle: 'Une pièce, inhabituelle le plus souvent, rare une fois sur quatre.',
  },
  rare: {
    rarity: 'rare',
    name: 'Coffre d’Azur',
    shortName: 'Bleu',
    price: 440,
    cards: 3,
    hex: '#38BDF8',
    glowHex: '#7DD3FC',
    woodDark: '#142C47',
    woodLight: '#1E4670',
    metalHex: '#38BDF8',
    subtitle: 'Une pièce, rare le plus souvent, épique une fois sur quatre.',
  },
  epique: {
    rarity: 'epique',
    name: 'Coffre d’Améthyste',
    shortName: 'Violet',
    price: 740,
    cards: 4,
    hex: '#C084FC',
    glowHex: '#E879F9',
    woodDark: '#33174D',
    woodLight: '#54267D',
    metalHex: '#C084FC',
    subtitle: 'Deux pièces, dont une épique deux fois sur trois.',
  },
  legendaire: {
    rarity: 'legendaire',
    name: 'Coffre Solaire',
    shortName: 'Légendaire',
    price: 1200,
    cards: 4,
    hex: '#FACC15',
    glowHex: '#FEF08A',
    woodDark: '#4E310A',
    woodLight: '#855312',
    metalHex: '#FACC15',
    subtitle: 'Deux pièces, dont une légendaire sept fois sur dix.',
  },
};

/** Prix d'un coffre en boutique, indexé sur le niveau pour rester cohérent du Niv. 1 au Niv. 75. */
export function getChestShopPrice(rarity: Rarity, level: number): number {
  const base = CHEST_TIERS[rarity]?.price ?? 90;
  const lv = Math.max(1, level);
  return Math.round((base * (1 + (lv - 1) * 0.035)) / 5) * 5;
}

export function createDefaultChestInventory(): ChestInventory {
  return {
    commun: 1,
    peu_commun: 1,
    rare: 0,
    epique: 0,
    legendaire: 0,
  };
}

export function createDefaultDailyChestState(): DailyChestState {
  return {
    lastClaimDate: null,
    streak: 0,
    totalOpened: 0,
    victoryWinsProgress: 0,
    victoryChestsReady: 0,
    chestInventory: createDefaultChestInventory(),
  };
}

export function getChestInventory(state: DailyChestState): ChestInventory {
  return {
    commun: state.chestInventory?.commun ?? 0,
    peu_commun: state.chestInventory?.peu_commun ?? 0,
    rare: state.chestInventory?.rare ?? 0,
    epique: state.chestInventory?.epique ?? 0,
    legendaire: state.chestInventory?.legendaire ?? 0,
  };
}

export function getTotalStoredChests(state: DailyChestState): number {
  const inv = getChestInventory(state);
  return inv.commun + inv.peu_commun + inv.rare + inv.epique + inv.legendaire;
}

export function awardColoredChest(
  state: DailyChestState,
  rarity: Rarity,
  count = 1
): DailyChestState {
  const inv = getChestInventory(state);
  return {
    ...state,
    chestInventory: {
      ...inv,
      [rarity]: Math.max(0, inv[rarity] + count),
    },
  };
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function canClaimDailyChest(
  state: DailyChestState,
  todayKey = getLocalDateKey()
): boolean {
  return state.lastClaimDate !== todayKey;
}

export function getNextDailyStreak(
  state: DailyChestState,
  todayKey = getLocalDateKey()
): number {
  if (!state.lastClaimDate) return 1;
  if (state.lastClaimDate === todayKey) return Math.max(1, state.streak);
  const yesterday = getPreviousDateKey(todayKey);
  if (state.lastClaimDate === yesterday) {
    return state.streak + 1;
  }
  return 1;
}

export function getNextRarityTier(rarity: Rarity): Rarity {
  const idx = CHEST_TIER_ORDER.indexOf(rarity);
  if (idx < 0 || idx >= CHEST_TIER_ORDER.length - 1) return 'legendaire';
  return CHEST_TIER_ORDER[idx + 1];
}

function rollChestRarity(
  rng: () => number,
  streakDay: number,
  playerLevel: number,
  isVictoryChest: boolean
): Rarity {
  const cycleDay = ((streakDay - 1) % 7) + 1;
  const r = rng();

  if (!isVictoryChest && cycleDay === 7) {
    return r < 0.45 || playerLevel >= 12 ? 'legendaire' : 'epique';
  }

  const legChance = isVictoryChest
    ? playerLevel >= 12
      ? 0.1
      : 0.03
    : Math.min(0.2, (playerLevel >= 10 ? 0.07 : 0.025) + cycleDay * 0.018);
  const epicChance = isVictoryChest
    ? playerLevel >= 6
      ? 0.22
      : 0.1
    : Math.min(0.3, 0.09 + cycleDay * 0.03 + (playerLevel >= 8 ? 0.05 : 0));
  const rareChance = 0.26;
  const uncommonChance = 0.28;

  if (r < legChance) return 'legendaire';
  if (r < legChance + epicChance) return 'epique';
  if (r < legChance + epicChance + rareChance) return 'rare';
  if (r < legChance + epicChance + rareChance + uncommonChance) return 'peu_commun';
  return 'commun';
}

const STAT_META: Record<keyof BruteStats, { label: string; amount: number; color: string }> = {
  hp: { label: 'PV max', amount: 8, color: '#EF4444' },
  strength: { label: 'Force', amount: 1, color: '#F59E0B' },
  agility: { label: 'Agilité', amount: 1, color: '#22C55E' },
  speed: { label: 'Rapidité', amount: 1, color: '#38BDF8' },
  intelligence: { label: 'Intelligence', amount: 1, color: '#A855F7' },
};

function rollLootCard(
  brute: Brute,
  rng: () => number,
  chestRarity: Rarity,
  allowHighTierBonus: boolean,
  maxJackpotGold?: number
): { updatedBrute: Brute; reward: ChestReward } {
  const cls = getBruteCombatClass(brute);
  // Véritable tirage RNG pondéré par couleur de coffre !
  const rolledRarity = rollCardRarity(chestRarity, rng);
  const isLuckyRoll = RARITY_RANK[rolledRarity] > RARITY_RANK[chestRarity];
  // Fenêtre de niveau respectueuse de la progression (pas de Légendaire Niv. 60 au Niv. 18 !)
  const maxAllowedLevel = brute.level + (isLuckyRoll ? 6 : allowHighTierBonus ? 4 : 3);
  const minPreferredLevel = Math.max(1, brute.level - 12);

  const ownedGear = brute.ownedGear ?? [];
  const ownedWeapons = brute.weapons;
  const ownedSkills = brute.skills;

  const unownedGear: GearDef[] = GEAR_LIST.filter(
    (g) =>
      !ownedGear.includes(g.id) &&
      canClassUseItem(g, cls.id) &&
      getItemMinLevel(g) <= maxAllowedLevel
  );
  const unownedWeapons: WeaponDef[] = WEAPON_LIST.filter(
    (w) =>
      !ownedWeapons.includes(w.id) &&
      canClassUseItem(w, cls.id) &&
      getItemMinLevel(w) <= maxAllowedLevel
  );
  const unownedSkills: SkillDef[] = SKILL_LIST.filter(
    (s) =>
      !ownedSkills.includes(s.id) &&
      canClassUseItem(s, cls.id) &&
      getItemMinLevel(s) <= maxAllowedLevel
  );

  // Cherche d'abord la rareté tirée au RNG, sinon redescend palier par palier (pour un joueur bas niveau qui tire Légendaire)
  // puis privilégie les objets proches du niveau du combattant et exclusifs à sa classe.
  const pickWeighted = <T extends { rarity: Rarity; minLevel?: number; allowedClasses?: string[] }>(
    pool: T[]
  ): { item: T; steppedDown: boolean } | null => {
    if (pool.length === 0) return null;
    const startIdx = RARITY_RANK[rolledRarity];
    let matched: T[] = [];
    let steppedDown = false;
    for (let idx = startIdx; idx >= 0; idx--) {
      const r = CHEST_TIER_ORDER[idx];
      const exact = pool.filter((x) => x.rarity === r);
      if (exact.length > 0) {
        matched = exact;
        steppedDown = idx < startIdx;
        break;
      }
    }
    if (matched.length === 0) {
      // Si aucune pièce <= rolledRarity n'est dispo, prend la plus proche au-dessus
      matched = pool;
    }
    const nearLevel = matched.filter((x) => getItemMinLevel(x) >= minPreferredLevel);
    const levelPool = nearLevel.length > 0 && rng() < 0.78 ? nearLevel : matched;
    const classExclusive = levelPool.filter((x) => x.allowedClasses && x.allowedClasses.length > 0);
    const chosenPool = classExclusive.length > 0 && rng() < 0.78 ? classExclusive : levelPool;
    return {
      item: chosenPool[Math.floor(rng() * chosenPool.length)],
      steppedDown,
    };
  };

  const pickedGear = pickWeighted(unownedGear);
  const pickedWeapon = pickWeighted(unownedWeapons);
  const pickedSkill = pickWeighted(unownedSkills);

  const rollType = rng();

  if (pickedSkill && rollType < 0.16) {
    const s = pickedSkill.item;
    const luckyShards = pickedSkill.steppedDown && rolledRarity === 'legendaire' ? 20 : 0;
    return {
      updatedBrute: {
        ...brute,
        shards: (brute.shards ?? 0) + luckyShards,
        skills: [...ownedSkills, s.id],
      },
      reward: {
        id: `chest_skill_${s.id}_${Math.floor(rng() * 9999)}`,
        kind: 'skill',
        title: `Sort : ${s.name}`,
        subtitle: luckyShards > 0 ? `${s.description} (+${luckyShards} Éclats en plus)` : s.description,
        rarity: s.rarity,
        accentColor: s.accentColor,
        skillId: s.id,
        isLuckyRoll,
      },
    };
  }

  if (pickedGear && (rollType < 0.62 || !pickedWeapon)) {
    const g = pickedGear.item;
    const luckyShards = pickedGear.steppedDown && RARITY_RANK[rolledRarity] >= 3 ? 20 : 0;
    const slotEmpty = !brute.equippedGear?.[g.slot];
    const nextEquipped = slotEmpty
      ? { ...(brute.equippedGear ?? {}), [g.slot]: g.id }
      : brute.equippedGear ?? {};
    const luckyNote = luckyShards > 0 ? `, et ${luckyShards} Éclats en plus` : '';
    return {
      updatedBrute: {
        ...brute,
        shards: (brute.shards ?? 0) + luckyShards,
        ownedGear: [...ownedGear, g.id],
        equippedGear: nextEquipped,
      },
      reward: {
        id: `chest_gear_${g.id}_${Math.floor(rng() * 9999)}`,
        kind: 'gear',
        title: g.name,
        subtitle:
          (slotEmpty ? 'Nouvelle pièce, déjà sur vous' : 'Nouvelle pièce, rangée à l’Atelier') +
          luckyNote,
        rarity: g.rarity,
        accentColor: g.accentColor,
        gearId: g.id,
        isLuckyRoll,
      },
    };
  }

  if (pickedWeapon) {
    const w = pickedWeapon.item;
    const bonusQuality = pickedWeapon.steppedDown && RARITY_RANK[rolledRarity] >= 3 ? 1 : 0;
    const quality = rollWeaponQualityForDrop(rng, w.rarity, bonusQuality);
    const qInfo = getWeaponQualityInfo(quality);
    const pct = Math.round((qInfo.mult - 1) * 100);
    const qualityLabel =
      pct > 0
        ? `. ${qInfo.label} : +${pct} % de dégâts`
        : pct < 0
        ? `. ${qInfo.label} : −${-pct} % de dégâts`
        : '';
    return {
      updatedBrute: {
        ...brute,
        weapons: [...ownedWeapons, w.id],
        weaponQuality: { ...(brute.weaponQuality ?? {}), [w.id]: quality },
      },
      reward: {
        id: `chest_weapon_${w.id}_${Math.floor(rng() * 9999)}`,
        kind: 'weapon',
        title: w.name,
        subtitle: `Nouvelle arme, rangée à l’Atelier${qualityLabel}`,
        rarity: w.rarity,
        accentColor: w.accentColor,
        weaponId: w.id,
        weaponQuality: quality,
        isLuckyRoll: isLuckyRoll || quality >= 2,
      },
    };
  }

  // Duplicate Protection: Auto-upgrade an owned weapon or gear below +3!
  const upgradableWeapon = brute.weapons.find(
    (wId) => (brute.weaponUpgrades?.[wId] ?? 0) < COMBAT_CAPS.maxUpgradeTier
  );
  if (upgradableWeapon) {
    const nextTier = (brute.weaponUpgrades?.[upgradableWeapon] ?? 0) + 1;
    const def = WEAPONS[upgradableWeapon];
    return {
      updatedBrute: {
        ...brute,
        weaponUpgrades: { ...(brute.weaponUpgrades ?? {}), [upgradableWeapon]: nextTier },
      },
      reward: {
        id: `chest_upg_w_${upgradableWeapon}_${nextTier}`,
        kind: 'upgrade_token',
        title: `${def.name} : forge +${nextTier}`,
        subtitle: 'Vous aviez déjà tout : une de vos armes gagne 10 % de dégâts.',
        rarity: 'epique',
        accentColor: '#F59E0B',
        weaponId: upgradableWeapon,
      },
    };
  }

  const upgradableGear = ownedGear.find(
    (gId) => (brute.gearUpgrades?.[gId] ?? 0) < COMBAT_CAPS.maxUpgradeTier
  );
  if (upgradableGear) {
    const nextTier = (brute.gearUpgrades?.[upgradableGear] ?? 0) + 1;
    const def = GEAR[upgradableGear];
    return {
      updatedBrute: {
        ...brute,
        gearUpgrades: { ...(brute.gearUpgrades ?? {}), [upgradableGear]: nextTier },
      },
      reward: {
        id: `chest_upg_g_${upgradableGear}_${nextTier}`,
        kind: 'upgrade_token',
        title: `${def.name} : forge +${nextTier}`,
        subtitle: 'Vous aviez déjà tout : une de vos pièces gagne 20 % de caractéristiques.',
        rarity: 'epique',
        accentColor: '#FACC15',
        gearId: upgradableGear,
      },
    };
  }

  const rawJackpot = 60 + brute.level * 3;
  const jackpotGold = maxJackpotGold !== undefined ? Math.min(rawJackpot, maxJackpotGold) : rawJackpot;
  return {
    updatedBrute: {
      ...brute,
      gold: brute.gold + jackpotGold,
    },
    reward: {
      id: `chest_jackpot_${jackpotGold}`,
      kind: 'gold_stat',
      title: `+${jackpotGold} or`,
      subtitle: 'Vous avez déjà tout : la pièce devient une bourse d’or.',
      rarity: 'legendaire',
      accentColor: '#FACC15',
      goldAmount: jackpotGold,
    },
  };
}

/**
 * Opens one of the 5 colored chests from the player's inventory (or bought directly).
 * Includes a thrilling 16% Surprise Rarity Upgrade roll (e.g. Bleu -> Violet)!
 */
export function openColoredChest(
  brute: Brute,
  state: DailyChestState,
  chestRarity: Rarity,
  options?: { consumeFromInventory?: boolean; seedOverride?: number; isShopPurchase?: boolean }
): {
  brute: Brute;
  state: DailyChestState;
  rewards: ChestReward[];
  chestRarity: Rarity;
  upgradedFrom?: Rarity;
  pityTriggered?: boolean;
} | null {
  const consume = options?.consumeFromInventory ?? true;
  const isShop = options?.isShopPurchase ?? false;
  const inv = getChestInventory(state);
  if (consume && inv[chestRarity] <= 0) return null;

  const seed =
    options?.seedOverride ??
    hashString(`${brute.id}_color_chest_${chestRarity}_${state.totalOpened}_${brute.gold}`);
  const rng = createRng(seed);

  // Jauge de Chance : chaque 10e coffre ouvert garantit une amélioration de rareté !
  const pityTriggered = (state.totalOpened + 1) % MYTHIC_PITY_EVERY === 0;
  // 16% chance de surprise normale (ou 100% sur le 10e coffre)
  const didUpgrade = chestRarity !== 'legendaire' && (pityTriggered || rng() < CHEST_UPGRADE_CHANCE);
  const finalRarity = didUpgrade ? getNextRarityTier(chestRarity) : chestRarity;
  const tierDef = CHEST_TIERS[finalRarity];
  const shopPrice = getChestShopPrice(chestRarity, brute.level);

  let workingBrute: Brute = {
    ...brute,
    stats: { ...brute.stats },
    consumables: { ...(brute.consumables ?? {}) },
  };
  const rewards: ChestReward[] = [];

  // Bonus garanti si le 10e coffre était déjà Légendaire : +15 Éclats d'Acier bonus
  if (pityTriggered && chestRarity === 'legendaire') {
    workingBrute.shards = (workingBrute.shards ?? 0) + 15;
  }

  // Card 1:
  // - Coffres gagnés (journalier, victoire, butin) : Or + bonus de stat permanent.
  // - Coffres achetés en boutique : petite remise en Or + Éclats d'Acier (jamais rentable en or ni stats infinies hors quota).
  if (isShop) {
    const goldGain = Math.max(15, Math.round(shopPrice * 0.2));
    const shardByRarity: Record<Rarity, number> = {
      commun: 8,
      peu_commun: 14,
      rare: 22,
      epique: 34,
      legendaire: 50,
    };
    const shardGain = shardByRarity[finalRarity];
    workingBrute.gold += goldGain;
    workingBrute.shards = (workingBrute.shards ?? 0) + shardGain;
    rewards.push({
      id: `col_gold_${seed}`,
      kind: 'gold_stat',
      title: `+${goldGain} or, +${shardGain} Éclats`,
      subtitle: 'De quoi forger',
      rarity: finalRarity,
      accentColor: '#38BDF8',
      goldAmount: goldGain,
    });
  } else {
    const rarityMult =
      finalRarity === 'legendaire'
        ? 1.85
        : finalRarity === 'epique'
        ? 1.45
        : finalRarity === 'rare'
        ? 1.2
        : finalRarity === 'peu_commun'
        ? 1.0
        : 0.8;
    const goldGain = Math.round((20 + brute.level * 1.9) * rarityMult);
    const statKeys: (keyof BruteStats)[] = ['hp', 'strength', 'agility', 'speed', 'intelligence'];
    const statKey = statKeys[Math.floor(rng() * statKeys.length)];
    const statInfo = STAT_META[statKey];
    const statAmount =
      finalRarity === 'legendaire'
        ? statKey === 'hp'
          ? 16
          : 2
        : finalRarity === 'epique'
        ? statKey === 'hp'
          ? 12
          : 2
        : statInfo.amount;

    workingBrute.gold += goldGain;
    workingBrute.stats[statKey] += statAmount;
    rewards.push({
      id: `col_gold_${seed}`,
      kind: 'gold_stat',
      title: `+${goldGain} or, +${statAmount} ${statInfo.label}`,
      subtitle: 'La caractéristique est gagnée pour toujours',
      rarity: finalRarity,
      accentColor: statInfo.color,
      goldAmount: goldGain,
      statKey,
      statAmount,
    });
  }

  const maxShopJackpot = isShop ? Math.max(20, Math.round(shopPrice * 0.25)) : undefined;

  // Card 2: Primary Class-Matched Loot Drop
  const loot1 = rollLootCard(
    workingBrute,
    rng,
    finalRarity,
    finalRarity === 'epique' || finalRarity === 'legendaire',
    maxShopJackpot
  );
  workingBrute = loot1.updatedBrute;
  rewards.push(loot1.reward);

  // Card 3 (for Epic / Legendary): Bonus second independent RNG Loot or Upgrade!
  if (tierDef.cards >= 4) {
    const loot2 = rollLootCard(workingBrute, rng, secondLootTable(finalRarity), true, maxShopJackpot);
    workingBrute = loot2.updatedBrute;
    rewards.push(loot2.reward);
  }

  // Final Card: Tactical Consumable
  const consDef = CONSUMABLE_LIST[Math.floor(rng() * CONSUMABLE_LIST.length)];
  const addQty = finalRarity === 'legendaire' || finalRarity === 'epique' ? 2 : 1;
  const currentQty = workingBrute.consumables?.[consDef.id] ?? 0;
  const nextQty = Math.min(5, currentQty + addQty);
  const actualAdded = nextQty - currentQty;
  if (actualAdded > 0) {
    workingBrute.consumables = {
      ...(workingBrute.consumables ?? {}),
      [consDef.id]: nextQty,
    };
    rewards.push({
      id: `col_cons_${consDef.id}_${seed}`,
      kind: 'consumable',
      title: `${CONSUMABLES[consDef.id].name} ×${actualAdded}`,
      subtitle: 'Action libre en combat manuel',
      rarity: finalRarity === 'commun' ? 'peu_commun' : 'rare',
      accentColor: consDef.accentColor,
      consumableId: consDef.id,
      consumableQty: actualAdded,
    });
  } else {
    const refundGold = Math.round(consDef.price * addQty * (isShop ? 0.3 : 0.6));
    workingBrute.gold += refundGold;
    rewards.push({
      id: `col_cons_refund_${seed}`,
      kind: 'gold_stat',
      title: `+${refundGold} or`,
      subtitle: 'Sacoche pleine : la potion est revendue',
      rarity: 'commun',
      accentColor: '#FACC15',
      goldAmount: refundGold,
    });
  }

  const nextInv = consume
    ? { ...inv, [chestRarity]: Math.max(0, inv[chestRarity] - 1) }
    : inv;

  return {
    brute: workingBrute,
    state: {
      ...state,
      totalOpened: state.totalOpened + 1,
      chestInventory: nextInv,
    },
    rewards,
    chestRarity: finalRarity,
    upgradedFrom: didUpgrade ? chestRarity : undefined,
    pityTriggered,
  };
}

/**
 * Opens the Daily Chest (3–4 reward cards with color theme & streak progression).
 */
export function openDailyChest(
  brute: Brute,
  state: DailyChestState,
  seedOverride?: number,
  todayKey = getLocalDateKey()
): {
  brute: Brute;
  state: DailyChestState;
  rewards: ChestReward[];
  isMythicDay: boolean;
  chestRarity: Rarity;
  upgradedFrom?: Rarity;
  pityTriggered?: boolean;
  bonusFureur: number;
  bonusShards: number;
} | null {
  if (!canClaimDailyChest(state, todayKey)) return null;

  const nextStreak = getNextDailyStreak(state, todayKey);
  const cycleDay = ((nextStreak - 1) % 7) + 1;
  const isMythicDay = cycleDay === 7;
  const dayPlan = getDailyStreakDayPlan(cycleDay);
  const seed =
    seedOverride ?? hashString(`${brute.id}_daily_${todayKey}_${state.totalOpened}`);

  // Coffre de plus en plus fort chaque jour consécutif (J1 Fer -> J2-3 Vert -> J4-5 Bleu -> J6 Épique -> J7 Légendaire)
  const guaranteedRarity = dayPlan.rarity;
  const res = openColoredChest(brute, state, guaranteedRarity, {
    consumeFromInventory: false,
    seedOverride: seed,
  });
  if (!res) return null;

  const nextBrute: Brute = {
    ...res.brute,
    shards: (res.brute.shards ?? 0) + dayPlan.bonusShards,
  };
  const nextRewards = [...res.rewards];
  if (dayPlan.bonusShards > 0 || dayPlan.bonusFureur > 0) {
    const parts: string[] = [];
    if (dayPlan.bonusShards > 0) parts.push(`+${dayPlan.bonusShards} Éclats`);
    if (dayPlan.bonusFureur > 0) parts.push(`+${dayPlan.bonusFureur} Fureur`);
    nextRewards.push({
      id: `daily_streak_bonus_${cycleDay}_${seed}`,
      kind: 'gold_stat',
      title: parts.join(', '),
      subtitle: isMythicDay ? 'Le bonus des sept jours de suite' : `Le bonus du jour ${cycleDay}`,
      rarity: isMythicDay ? 'legendaire' : cycleDay >= 5 ? 'epique' : 'rare',
      accentColor: isMythicDay ? '#FACC15' : '#38BDF8',
      isLuckyRoll: isMythicDay,
    });
  }

  return {
    brute: nextBrute,
    state: {
      ...res.state,
      lastClaimDate: todayKey,
      streak: nextStreak,
    },
    rewards: nextRewards,
    isMythicDay,
    chestRarity: res.chestRarity,
    upgradedFrom: res.upgradedFrom,
    pityTriggered: res.pityTriggered,
    bonusFureur: dayPlan.bonusFureur,
    bonusShards: dayPlan.bonusShards,
  };
}

/**
 * Opens a Gladiator Victory Chest earned every 5 Arena wins.
 */
export function openVictoryChest(
  brute: Brute,
  state: DailyChestState,
  seedOverride?: number
): {
  brute: Brute;
  state: DailyChestState;
  rewards: ChestReward[];
  chestRarity: Rarity;
  upgradedFrom?: Rarity;
  pityTriggered?: boolean;
} | null {
  if (state.victoryChestsReady <= 0) return null;

  const seed =
    seedOverride ?? hashString(`${brute.id}_victory_chest_${state.totalOpened}_${brute.wins}`);
  const rng = createRng(seed);
  const rarity = rollChestRarity(rng, 3, brute.level, true);
  const res = openColoredChest(brute, state, rarity, {
    consumeFromInventory: false,
    seedOverride: seed,
  });
  if (!res) return null;

  return {
    brute: res.brute,
    state: {
      ...res.state,
      victoryChestsReady: Math.max(0, state.victoryChestsReady - 1),
    },
    rewards: res.rewards,
    chestRarity: res.chestRarity,
    upgradedFrom: res.upgradedFrom,
    pityTriggered: res.pityTriggered,
  };
}
