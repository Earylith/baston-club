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

/** Progression croissante sur 7 jours consécutifs (toutes les 24h) : Commun -> Légendaire ! */
export const DAILY_STREAK_RARITIES: readonly Rarity[] = [
  'commun',
  'peu_commun',
  'peu_commun',
  'rare',
  'rare',
  'epique',
  'legendaire',
];

export function getDailyChestRarityForDay(dayInCycle: number): Rarity {
  const idx = Math.max(0, Math.min(6, (((dayInCycle - 1) % 7) + 7) % 7));
  return DAILY_STREAK_RARITIES[idx];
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
    subtitle: 'Or, stats & stuff de classe (Gris → Vert)',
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
    subtitle: 'Stuff Inhabituel garanti + chance Rare',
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
    subtitle: 'Équipement Rare / Sort + chance Épique',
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
    subtitle: '4 cartes · Épique garanti + chance Légendaire',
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
    subtitle: '4 cartes · Butin Légendaire de classe garanti',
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
  targetRarity: Rarity,
  allowHighTierBonus: boolean,
  maxJackpotGold?: number
): { updatedBrute: Brute; reward: ChestReward } {
  const cls = getBruteCombatClass(brute);
  const rarityBoostLvl =
    targetRarity === 'legendaire'
      ? 14
      : targetRarity === 'epique'
      ? 10
      : targetRarity === 'rare'
      ? 6
      : 4;
  const maxAllowedLevel = Math.max(
    brute.level + (allowHighTierBonus ? 6 : 3),
    rarityBoostLvl
  );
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

  // Prefer matching target rarity & class-exclusive items first!
  const pickWeighted = <T extends { rarity: Rarity; allowedClasses?: string[] }>(pool: T[]): T | null => {
    if (pool.length === 0) return null;
    const exact = pool.filter((x) => x.rarity === targetRarity);
    const sub = exact.length > 0 ? exact : pool;
    const classExclusive = sub.filter((x) => x.allowedClasses && x.allowedClasses.length > 0);
    const chosenPool = classExclusive.length > 0 && rng() < 0.72 ? classExclusive : sub;
    return chosenPool[Math.floor(rng() * chosenPool.length)];
  };

  const pickedGear = pickWeighted(unownedGear);
  const pickedWeapon = pickWeighted(unownedWeapons);
  const pickedSkill = pickWeighted(unownedSkills);

  const rollType = rng();

  if (pickedSkill && rollType < 0.22) {
    return {
      updatedBrute: {
        ...brute,
        skills: [...ownedSkills, pickedSkill.id],
      },
      reward: {
        id: `chest_skill_${pickedSkill.id}_${Math.floor(rng() * 9999)}`,
        kind: 'skill',
        title: `Sort : ${pickedSkill.name}`,
        subtitle: pickedSkill.description,
        rarity: pickedSkill.rarity,
        accentColor: pickedSkill.accentColor,
        skillId: pickedSkill.id,
      },
    };
  }

  if (pickedGear && (rollType < 0.68 || !pickedWeapon)) {
    const slotEmpty = !brute.equippedGear?.[pickedGear.slot];
    const nextEquipped = slotEmpty
      ? { ...(brute.equippedGear ?? {}), [pickedGear.slot]: pickedGear.id }
      : brute.equippedGear ?? {};
    return {
      updatedBrute: {
        ...brute,
        ownedGear: [...ownedGear, pickedGear.id],
        equippedGear: nextEquipped,
      },
      reward: {
        id: `chest_gear_${pickedGear.id}_${Math.floor(rng() * 9999)}`,
        kind: 'gear',
        title: pickedGear.name,
        subtitle: slotEmpty
          ? 'Nouveau Stuff · Équipé automatiquement !'
          : 'Nouveau Stuff ajouté à votre Équipement',
        rarity: pickedGear.rarity,
        accentColor: pickedGear.accentColor,
        gearId: pickedGear.id,
      },
    };
  }

  if (pickedWeapon) {
    return {
      updatedBrute: {
        ...brute,
        weapons: [...ownedWeapons, pickedWeapon.id],
      },
      reward: {
        id: `chest_weapon_${pickedWeapon.id}_${Math.floor(rng() * 9999)}`,
        kind: 'weapon',
        title: pickedWeapon.name,
        subtitle: 'Nouvelle Arme ajoutée à votre Arsenal !',
        rarity: pickedWeapon.rarity,
        accentColor: pickedWeapon.accentColor,
        weaponId: pickedWeapon.id,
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
        title: `Renfort ${def.name} +${nextTier}`,
        subtitle: '+10 % dégâts permanents sur votre arme !',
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
        title: `Renfort ${def.name} +${nextTier}`,
        subtitle: '+20 % caractéristiques sur cet équipement !',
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
      title: `Trésor du Champion (+${jackpotGold} Or)`,
      subtitle: 'Collection complète — converti en bourse d’Or !',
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
  const didUpgrade = chestRarity !== 'legendaire' && (pityTriggered || rng() < 0.16);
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
      title: `+${goldGain} Or & +${shardGain} Éclats`,
      subtitle: `${tierDef.name} · Matériaux de forge`,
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
      title: `+${goldGain} Or & +${statAmount} ${statInfo.label}`,
      subtitle: `${tierDef.name} · Bonus permanent`,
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

  // Card 3 (for Epic / Legendary): Bonus second Loot or Upgrade!
  if (tierDef.cards >= 4) {
    const secondRarity: Rarity =
      finalRarity === 'legendaire' ? (rng() < 0.5 ? 'legendaire' : 'epique') : 'rare';
    const loot2 = rollLootCard(workingBrute, rng, secondRarity, true, maxShopJackpot);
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
      title: `Sacoche pleine (+${refundGold} Or)`,
      subtitle: 'Potions converties en Or',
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
} | null {
  if (!canClaimDailyChest(state, todayKey)) return null;

  const nextStreak = getNextDailyStreak(state, todayKey);
  const cycleDay = ((nextStreak - 1) % 7) + 1;
  const isMythicDay = cycleDay === 7;
  const seed =
    seedOverride ?? hashString(`${brute.id}_daily_${todayKey}_${state.totalOpened}`);

  // Coffre de plus en plus fort chaque jour consécutif (J1 Fer -> J2-3 Vert -> J4-5 Bleu -> J6 Épique -> J7 Légendaire)
  const guaranteedRarity = getDailyChestRarityForDay(cycleDay);
  const res = openColoredChest(brute, state, guaranteedRarity, {
    consumeFromInventory: false,
    seedOverride: seed,
  });
  if (!res) return null;

  return {
    brute: res.brute,
    state: {
      ...res.state,
      lastClaimDate: todayKey,
      streak: nextStreak,
    },
    rewards: res.rewards,
    isMythicDay,
    chestRarity: res.chestRarity,
    upgradedFrom: res.upgradedFrom,
    pityTriggered: res.pityTriggered,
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
