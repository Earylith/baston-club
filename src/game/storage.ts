import { createStarterBrute, getClassStatWeights, getEquippedActiveSpells, LEVEL_UP_TUNING, RIVAL_STAT_POINTS_PER_LEVEL, SOCLE_REV } from './bruteGenerator';
import { createDefaultChestInventory, createDefaultDailyChestState, getLocalDateKey } from './dailyChest';
import { createDefaultFureurState, syncFureur } from './fureur';
import { canClassUseItem, getBruteCombatClass } from './balance';
import { GEAR, SKILLS, WEAPONS } from './catalog';
import { KIT_REV } from './classContent';
import { getMasteryXp } from './weaponMastery';
import { formatPseudo } from './pvpService';
import {
  ArenaId,
  Brute,
  BruteAppearance,
  BuildClassId,
  CombatMode,
  DailyChestState,
  EquippedGear,
  FightRecord,
  FureurState,
  GearId,
  MiniGameStats,
  QuestProgress,
  SkillId,
  WeaponId,
} from './types';

/** Part du prix rendue pour un objet qu'une classe ne peut plus porter. */
const KIT_REFUND = 0.6;

// v4: Multi-character roster + 6 WoW gear slots + 5-color chest inventory + Mini-games
const STORAGE_KEY = 'la_brute_arene_save_v4';
export const BASE_ROSTER_SLOTS = 2;
export const THIRD_SLOT_UNLOCK_LEVEL = 25;
export const MAX_ROSTER_SLOTS = 3;
export const MAX_PSEUDO_LENGTH = 12;

export function getUnlockedRosterSlots(roster: readonly CharacterSlot[]): number {
  const hasLv25 = roster.some((s) => s.brute.level >= THIRD_SLOT_UNLOCK_LEVEL);
  return hasLv25 ? MAX_ROSTER_SLOTS : BASE_ROSTER_SLOTS;
}

export interface CharacterSlot {
  id: string;
  brute: Brute;
  history: FightRecord[];
  questProgress: QuestProgress;
  dailyChest: DailyChestState;
  minigameStats: MiniGameStats;
  fureur: FureurState;
}

export interface SaveData {
  roster: CharacterSlot[];
  activeCharacterId: string;
  // Mirrors of the active CharacterSlot for seamless access across components
  player: Brute;
  history: FightRecord[];
  questProgress: QuestProgress;
  dailyChest: DailyChestState;
  minigameStats: MiniGameStats;
  fureur: FureurState;
  selectedArena: ArenaId;
  combatMode: CombatMode;
  muted: boolean;
  musicMuted: boolean;
  speedMultiplier: 1 | 2 | 3;
  /** Faux tant que le joueur n'a pas encore créé son premier combattant. */
  onboarded?: boolean;
}

const DEFAULT_QUEST_PROGRESS: QuestProgress = {
  manualWins: 0,
  totalCrits: 0,
  perfectParries: 0,
  postureBreaks: 0,
  claimedQuestIds: [],
};

export function createDefaultMiniGameStats(): MiniGameStats {
  return {
    lastPlayDate: getLocalDateKey(),
    playsToday: 0,
    totalWins: 0,
    bestAnvilScore: 0,
    bestTargetScore: 0,
    bestDiceScore: 0,
  };
}

export function createCharacterSlot(
  originId: BuildClassId = 'gladiateur',
  name = 'Valkor',
  seedOverride?: number
): CharacterSlot {
  const formattedName = formatPseudo(name) || 'Valkor';
  const brute = createStarterBrute(formattedName, seedOverride, originId);
  return {
    id: brute.id,
    brute,
    history: [],
    questProgress: { ...DEFAULT_QUEST_PROGRESS },
    dailyChest: createDefaultDailyChestState(),
    minigameStats: createDefaultMiniGameStats(),
    fureur: createDefaultFureurState(),
  };
}

export function createDefaultSave(
  originId: BuildClassId = 'gladiateur',
  name = 'Valkor',
  onboarded = false
): SaveData {
  const slot = createCharacterSlot(originId, name);
  return {
    roster: [slot],
    activeCharacterId: slot.id,
    player: slot.brute,
    history: slot.history,
    questProgress: slot.questProgress,
    dailyChest: slot.dailyChest,
    minigameStats: slot.minigameStats,
    fureur: slot.fureur,
    selectedArena: 'colosseum',
    combatMode: 'manual',
    muted: false,
    musicMuted: false,
    speedMultiplier: 1,
    onboarded,
  };
}

export function createCustomizedSave(
  name: string,
  originId: BuildClassId,
  appearance: BruteAppearance,
  prevPrefs?: Pick<SaveData, 'muted' | 'musicMuted' | 'combatMode' | 'speedMultiplier'>
): SaveData {
  const cleanedName = formatPseudo(name) || 'Kaelen';
  const uniqueSeed =
    ((Date.now() % 2147483647) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 || 1337;
  const slot = createCharacterSlot(originId, cleanedName, uniqueSeed);
  const customizedBrute: Brute = {
    ...slot.brute,
    name: cleanedName,
    appearance: { ...appearance },
  };
  const fresh: SaveData = {
    roster: [{ ...slot, brute: customizedBrute }],
    activeCharacterId: slot.id,
    player: customizedBrute,
    history: slot.history,
    questProgress: slot.questProgress,
    dailyChest: slot.dailyChest,
    minigameStats: slot.minigameStats,
    fureur: slot.fureur,
    selectedArena: 'colosseum',
    combatMode: 'manual',
    muted: false,
    musicMuted: false,
    speedMultiplier: 1,
    onboarded: true,
  };
  if (prevPrefs) {
    fresh.muted = prevPrefs.muted;
    fresh.musicMuted = prevPrefs.musicMuted;
    fresh.combatMode = prevPrefs.combatMode;
    fresh.speedMultiplier = prevPrefs.speedMultiplier;
  }
  saveGameData(fresh);
  return fresh;
}

/**
 * Keeps the active CharacterSlot inside `roster` synced with top-level `player`, `history`, etc.
 */
export function syncActiveSlot(data: SaveData): SaveData {
  const activeId = data.activeCharacterId || data.player.id;
  const idx = data.roster.findIndex((s) => s.id === activeId);
  const updatedSlot: CharacterSlot = {
    id: data.player.id,
    brute: data.player,
    history: data.history,
    questProgress: data.questProgress,
    dailyChest: data.dailyChest,
    minigameStats: data.minigameStats,
    fureur: data.fureur,
  };
  const nextRoster =
    idx >= 0
      ? data.roster.map((s, i) => (i === idx ? updatedSlot : s))
      : [...data.roster, updatedSlot];
  return {
    ...data,
    roster: nextRoster,
    activeCharacterId: updatedSlot.id,
  };
}

export function switchActiveCharacter(data: SaveData, targetId: string): SaveData {
  const synced = syncActiveSlot(data);
  const target = synced.roster.find((s) => s.id === targetId);
  if (!target) return synced;
  return {
    ...synced,
    activeCharacterId: target.id,
    player: target.brute,
    history: target.history,
    questProgress: target.questProgress,
    dailyChest: target.dailyChest,
    minigameStats: target.minigameStats,
    fureur: syncFureur(target.fureur ?? createDefaultFureurState()),
  };
}

export function createCharacterInRoster(
  data: SaveData,
  name: string,
  originId: BuildClassId
): SaveData | null {
  const synced = syncActiveSlot(data);
  if (synced.roster.length >= getUnlockedRosterSlots(synced.roster)) return null;
  const uniqueSeed = Math.floor(Date.now() % 2147483647) ^ (synced.roster.length * 9973);
  const newSlot = createCharacterSlot(originId, name, uniqueSeed);
  return {
    ...synced,
    roster: [...synced.roster, newSlot],
    activeCharacterId: newSlot.id,
    player: newSlot.brute,
    history: newSlot.history,
    questProgress: newSlot.questProgress,
    dailyChest: newSlot.dailyChest,
    minigameStats: newSlot.minigameStats,
    fureur: newSlot.fureur,
  };
}

export function deleteCharacterFromRoster(data: SaveData, targetId: string): SaveData {
  const synced = syncActiveSlot(data);
  if (synced.roster.length <= 1) return synced;
  const remaining = synced.roster.filter((s) => s.id !== targetId);
  if (remaining.length === 0) return synced;
  const nextActive =
    synced.activeCharacterId === targetId
      ? remaining[0]
      : remaining.find((s) => s.id === synced.activeCharacterId) ?? remaining[0];
  return {
    ...synced,
    roster: remaining,
    activeCharacterId: nextActive.id,
    player: nextActive.brute,
    history: nextActive.history,
    questProgress: nextActive.questProgress,
    dailyChest: nextActive.dailyChest,
    minigameStats: nextActive.minigameStats,
    fureur: syncFureur(nextActive.fureur ?? createDefaultFureurState()),
  };
}

function migrateBrute(raw: Partial<Brute>): Brute {
  const resolvedClass = getBruteCombatClass({
    originId: raw.originId,
    archetype: raw.archetype,
  });
  const base = createStarterBrute(raw.name || 'Valkor', undefined, resolvedClass.id);
  const merged: Brute = {
    ...base,
    ...raw,
    originId: raw.originId ?? resolvedClass.id,
    archetype: raw.archetype || resolvedClass.name,
    elo: typeof raw.elo === 'number' ? raw.elo : 1000,
    gold: typeof raw.gold === 'number' ? raw.gold : base.gold,
    defeatedBosses: Array.isArray(raw.defeatedBosses) ? raw.defeatedBosses : [],
    defeatedHeroicBosses: Array.isArray(raw.defeatedHeroicBosses) ? raw.defeatedHeroicBosses : [],
    favoriteWeapon: raw.favoriteWeapon ?? raw.weapons?.[0] ?? base.weapons[0],
    weapons: Array.isArray(raw.weapons) && raw.weapons.length > 0 ? raw.weapons : base.weapons,
    weaponUpgrades: raw.weaponUpgrades && typeof raw.weaponUpgrades === 'object' ? raw.weaponUpgrades : {},
    masteryXp: getMasteryXp(raw as Brute),
    weaponQuality: raw.weaponQuality && typeof raw.weaponQuality === 'object' ? raw.weaponQuality : {},
    ownedGear: Array.isArray(raw.ownedGear) ? raw.ownedGear : base.ownedGear,
    equippedGear: raw.equippedGear && typeof raw.equippedGear === 'object' ? raw.equippedGear : base.equippedGear,
    gearUpgrades: raw.gearUpgrades && typeof raw.gearUpgrades === 'object' ? raw.gearUpgrades : {},
    consumables: raw.consumables && typeof raw.consumables === 'object' ? raw.consumables : { potion_soin: 1 },
    trainingUsed: typeof raw.trainingUsed === 'number' ? raw.trainingUsed : 0,
    skills: Array.isArray(raw.skills) && raw.skills.length > 0 ? raw.skills : base.skills,
    equippedSpells: Array.isArray(raw.equippedSpells) ? raw.equippedSpells : undefined,
    pets: Array.isArray(raw.pets) ? raw.pets : [],
    stats: raw.stats ?? base.stats,
    appearance: raw.appearance ?? base.appearance,
  };
  if (typeof merged.stats.intelligence !== 'number') {
    const w = getClassStatWeights(resolvedClass.id);
    const share = w.intelligence / (w.strength + w.agility + w.speed + w.intelligence);
    merged.stats = {
      ...merged.stats,
      intelligence: base.stats.intelligence + Math.round((merged.level - 1) * RIVAL_STAT_POINTS_PER_LEVEL * share),
    };
  }
  // PV de classe par niveau (arcaniste) : un combattant monté avant les reçoit pour ses niveaux déjà passés.
  if ((raw.socleRev ?? 0) < SOCLE_REV) {
    const extra = (LEVEL_UP_TUNING.classHp[resolvedClass.id] ?? 0) * Math.max(0, merged.level - 1);
    if (extra > 0) merged.stats = { ...merged.stats, hp: merged.stats.hp + extra };
    merged.socleRev = SOCLE_REV;
  }
  delete merged.weaponMastery;
  const fitted = raw.kitRev === KIT_REV ? merged : fitToClassKit(merged, base);
  fitted.equippedSpells = getEquippedActiveSpells(fitted);
  return fitted;
}

/**
 * Chaque classe a désormais ses armes, ses techniques et ses pièces. Un combattant enregistré
 * avant garde ce que sa classe peut encore porter ; le reste est repris contre de l'or.
 */
export function fitToClassKit(brute: Brute, base: Brute): Brute {
  const cls = getBruteCombatClass(brute).id;
  let refund = 0;
  let removed = 0;
  const give = (price: number | undefined) => {
    refund += Math.round((price ?? 0) * KIT_REFUND);
    removed++;
  };

  const weapons: WeaponId[] = [];
  for (const id of brute.weapons) {
    const def = WEAPONS[id];
    if (def && canClassUseItem(def, cls)) {
      if (!weapons.includes(id)) weapons.push(id);
    } else if (def) give(def.price);
  }
  for (const id of base.weapons) if (weapons.length < 2 && !weapons.includes(id)) weapons.push(id);

  const skills: SkillId[] = [];
  for (const id of brute.skills) {
    const def = SKILLS[id];
    if (def && canClassUseItem(def, cls)) {
      if (!skills.includes(id)) skills.push(id);
    } else if (def) give(def.price);
  }
  for (const id of base.skills) if (!skills.includes(id)) skills.push(id);

  const fits = (id: GearId | null | undefined): id is GearId => !!id && !!GEAR[id] && canClassUseItem(GEAR[id], cls);
  const ownedGear: GearId[] = [];
  for (const id of brute.ownedGear ?? []) {
    if (fits(id)) {
      if (!ownedGear.includes(id)) ownedGear.push(id);
    } else if (GEAR[id]) give(GEAR[id].price);
  }
  const equippedGear: EquippedGear = {};
  for (const slot of ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'] as const) {
    const id = brute.equippedGear?.[slot];
    if (fits(id) && GEAR[id].slot === slot) {
      equippedGear[slot] = id;
      if (!ownedGear.includes(id)) ownedGear.push(id);
    } else {
      equippedGear[slot] = null;
    }
  }
  for (const id of base.ownedGear ?? []) if (!ownedGear.includes(id)) ownedGear.push(id);
  for (const slot of ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'] as const) {
    if (equippedGear[slot]) continue;
    const spare = ownedGear.find((id) => GEAR[id].slot === slot);
    if (spare) equippedGear[slot] = spare;
  }

  const keep = <T,>(map: Partial<Record<string, T>> | undefined, ok: (id: string) => boolean) =>
    Object.fromEntries(Object.entries(map ?? {}).filter(([id]) => ok(id))) as Partial<Record<string, T>>;
  const hasGear = (id: string) => ownedGear.includes(id);
  const hasWeapon = (id: string) => weapons.includes(id);

  const favorite = brute.favoriteWeapon && weapons.includes(brute.favoriteWeapon) ? brute.favoriteWeapon : weapons[0];
  const next: Brute = {
    ...brute,
    weapons,
    favoriteWeapon: favorite,
    weaponUpgrades: keep(brute.weaponUpgrades, hasWeapon),
    weaponQuality: keep(brute.weaponQuality, hasWeapon),
    skills,
    ownedGear,
    equippedGear,
    gearUpgrades: keep(brute.gearUpgrades, hasGear),
    gearGems: keep(brute.gearGems, hasGear),
    gearEnchants: keep(brute.gearEnchants, hasGear),
    gold: brute.gold + refund,
    kitRev: KIT_REV,
  };
  if (removed > 0) {
    next.notice =
      `Mise à jour : chaque classe a maintenant ses propres armes, techniques et pièces. ${removed} objet${removed > 1 ? 's' : ''} d’une autre classe ${removed > 1 ? 'ont été repris' : 'a été repris'} contre ${refund} or.`;
  }
  return next;
}

function migrateDailyChest(raw?: Partial<DailyChestState>): DailyChestState {
  const def = createDefaultDailyChestState();
  if (!raw || typeof raw !== 'object') return def;
  const invDef = createDefaultChestInventory();
  const invRaw = raw.chestInventory;
  return {
    lastClaimDate: typeof raw.lastClaimDate === 'string' ? raw.lastClaimDate : null,
    streak: typeof raw.streak === 'number' ? raw.streak : 0,
    totalOpened: typeof raw.totalOpened === 'number' ? raw.totalOpened : 0,
    victoryWinsProgress: typeof raw.victoryWinsProgress === 'number' ? raw.victoryWinsProgress : 0,
    victoryChestsReady: typeof raw.victoryChestsReady === 'number' ? raw.victoryChestsReady : 0,
    chestInventory:
      invRaw && typeof invRaw === 'object'
        ? {
            commun: typeof invRaw.commun === 'number' ? invRaw.commun : 0,
            peu_commun: typeof invRaw.peu_commun === 'number' ? invRaw.peu_commun : 0,
            rare: typeof invRaw.rare === 'number' ? invRaw.rare : 0,
            epique: typeof invRaw.epique === 'number' ? invRaw.epique : 0,
            legendaire: typeof invRaw.legendaire === 'number' ? invRaw.legendaire : 0,
          }
        : invDef,
  };
}

function migrateQuestProgress(rawQp?: Partial<QuestProgress>): QuestProgress {
  return {
    manualWins: typeof rawQp?.manualWins === 'number' ? rawQp.manualWins : 0,
    totalCrits: typeof rawQp?.totalCrits === 'number' ? rawQp.totalCrits : 0,
    perfectParries: typeof rawQp?.perfectParries === 'number' ? rawQp.perfectParries : 0,
    postureBreaks: typeof rawQp?.postureBreaks === 'number' ? rawQp.postureBreaks : 0,
    claimedQuestIds: Array.isArray(rawQp?.claimedQuestIds) ? rawQp.claimedQuestIds : [],
  };
}

function migrateMiniGameStats(raw?: Partial<MiniGameStats>): MiniGameStats {
  const def = createDefaultMiniGameStats();
  if (!raw || typeof raw !== 'object') return def;
  const today = getLocalDateKey();
  const sameDay = raw.lastPlayDate === today;
  return {
    lastPlayDate: today,
    playsToday: sameDay && typeof raw.playsToday === 'number' ? raw.playsToday : 0,
    totalWins: typeof raw.totalWins === 'number' ? raw.totalWins : 0,
    bestAnvilScore: typeof raw.bestAnvilScore === 'number' ? raw.bestAnvilScore : 0,
    bestTargetScore: typeof raw.bestTargetScore === 'number' ? raw.bestTargetScore : 0,
    bestDiceScore: typeof raw.bestDiceScore === 'number' ? raw.bestDiceScore : 0,
  };
}

function migrateFureur(raw?: Partial<FureurState>): FureurState {
  if (!raw || typeof raw !== 'object' || typeof raw.current !== 'number') {
    return createDefaultFureurState();
  }
  return syncFureur({
    current: raw.current,
    max: typeof raw.max === 'number' && raw.max > 0 ? raw.max : createDefaultFureurState().max,
    lastRechargeAt: typeof raw.lastRechargeAt === 'number' ? raw.lastRechargeAt : Date.now(),
  });
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;

    let roster: CharacterSlot[] = [];
    if (Array.isArray(parsed.roster) && parsed.roster.length > 0) {
      roster = parsed.roster
        .filter((s) => s && s.brute && s.brute.name && s.brute.stats)
        .slice(0, MAX_ROSTER_SLOTS)
        .map((s) => {
          const brute = migrateBrute(s.brute);
          return {
            id: brute.id,
            brute,
            history: Array.isArray(s.history) ? s.history.slice(0, 30) : [],
            questProgress: migrateQuestProgress(s.questProgress),
            dailyChest: migrateDailyChest(s.dailyChest),
            minigameStats: migrateMiniGameStats(s.minigameStats),
            fureur: migrateFureur(s.fureur),
          };
        });
    } else if (parsed.player && parsed.player.name && parsed.player.stats) {
      const brute = migrateBrute(parsed.player);
      roster = [
        {
          id: brute.id,
          brute,
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [],
          questProgress: migrateQuestProgress(parsed.questProgress),
          dailyChest: migrateDailyChest(parsed.dailyChest),
          minigameStats: migrateMiniGameStats(parsed.minigameStats),
          fureur: migrateFureur(parsed.fureur),
        },
      ];
    }

    if (roster.length === 0) return createDefaultSave();

    const active =
      roster.find((s) => s.id === parsed.activeCharacterId) ?? roster[0];

    return {
      roster,
      activeCharacterId: active.id,
      player: active.brute,
      history: active.history,
      questProgress: active.questProgress,
      dailyChest: active.dailyChest,
      minigameStats: active.minigameStats,
      fureur: active.fureur,
      selectedArena: parsed.selectedArena ?? 'colosseum',
      combatMode: parsed.combatMode === 'auto' ? 'auto' : 'manual',
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      speedMultiplier: parsed.speedMultiplier === 3 ? 3 : parsed.speedMultiplier === 2 ? 2 : 1,
      onboarded: parsed.onboarded ?? true,
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveGameData(data: SaveData): void {
  try {
    const synced = syncActiveSlot(data);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
  } catch {
    // Ignore private-mode / quota errors
  }
}

export function resetSaveData(
  originId: BuildClassId = 'gladiateur',
  name = 'Valkor',
  prevPrefs?: Pick<SaveData, 'muted' | 'musicMuted' | 'combatMode' | 'speedMultiplier'>
): SaveData {
  const fresh = createDefaultSave(originId, name, true);
  if (prevPrefs) {
    fresh.muted = prevPrefs.muted;
    fresh.musicMuted = prevPrefs.musicMuted;
    fresh.combatMode = prevPrefs.combatMode;
    fresh.speedMultiplier = prevPrefs.speedMultiplier;
  }
  try {
    window.localStorage.removeItem('la_brute_arene_save_v1');
    window.localStorage.removeItem('la_brute_arene_save_v2');
    window.localStorage.removeItem('la_brute_arene_save_v3');
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage errors
  }
  return fresh;
}
