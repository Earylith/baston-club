import { createStarterBrute, getClassStatWeights, getEquippedActiveSpells, LEVEL_UP_TUNING, RIVAL_STAT_POINTS_PER_LEVEL, SOCLE_REV, STAT_REV } from './bruteGenerator';
import { getStatFloor } from './respec';
import { createDefaultChestInventory, createDefaultDailyChestState, getLocalDateKey } from './dailyChest';
import { createDefaultFureurState, syncFureur } from './fureur';
import { canClassUseItem, getBruteCombatClass } from './balance';
import { GEAR, SKILLS, WEAPONS } from './catalog';
import { KIT_REV } from './classContent';
import { getMasteryXp } from './weaponMastery';
import { formatPseudo } from './pvpService';
import { DEFAULT_ELO, ELO_REV, getLadderTier, recalibrateElo } from './elo';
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
/** Partie jouée sans compte. Chaque compte a SA partie, sous sa propre clé (voir storageKeyFor). */
const STORAGE_KEY = 'la_brute_arene_save_v4';
/** Dernier compte utilisé sur cet appareil : sa partie s'affiche tout de suite, avant la réponse du serveur. */
const LAST_ACCOUNT_KEY = 'la_brute_arene_last_uid';
/** Copies mises de côté quand une partie en remplace une autre (jamais affichées, pour dépanner). */
const BACKUP_KEY = 'la_brute_arene_save_backups';
const MAX_BACKUPS = 3;
const MAX_DELETED_IDS = 40;

function storageKeyFor(ownerUid?: string | null): string {
  return ownerUid ? `${STORAGE_KEY}::${ownerUid}` : STORAGE_KEY;
}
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
  /** Compte auquel appartient cette partie (absent : partie jouée sans compte). */
  ownerUid?: string;
  /** Dernière fois que le joueur a fait évoluer chaque personnage (la recharge de Fureur ne compte pas). */
  touchedAt?: Record<string, number>;
  /** Personnages supprimés par le joueur : une autre copie de la partie ne doit pas les faire revenir. */
  deletedIds?: string[];
}

const DEFAULT_QUEST_PROGRESS: QuestProgress = {
  manualWins: 0,
  totalCrits: 0,
  perfectParries: 0,
  postureBreaks: 0,
  totalDamage: 0,
  totalDodges: 0,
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

function rememberDeleted(data: SaveData, id: string): string[] {
  return [...(data.deletedIds ?? []).filter((d) => d !== id), id].slice(-MAX_DELETED_IDS);
}

/** Remet le personnage actif à zéro : un nouveau prend sa place, les autres personnages ne bougent pas. */
export function resetActiveCharacter(data: SaveData, originId: BuildClassId, name: string): SaveData {
  const synced = syncActiveSlot(data);
  const oldId = synced.activeCharacterId;
  const seed = ((Date.now() % 2147483647) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 || 1337;
  const fresh = createCharacterSlot(originId, name, seed);
  return {
    ...synced,
    roster: synced.roster.map((s) => (s.id === oldId ? fresh : s)),
    activeCharacterId: fresh.id,
    player: fresh.brute,
    history: fresh.history,
    questProgress: fresh.questProgress,
    dailyChest: fresh.dailyChest,
    minigameStats: fresh.minigameStats,
    fureur: fresh.fureur,
    onboarded: true,
    deletedIds: rememberDeleted(synced, oldId),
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
    deletedIds: rememberDeleted(synced, targetId),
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
    elo: typeof raw.elo === 'number' ? raw.elo : DEFAULT_ELO,
    eloRev: ELO_REV,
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
    const w = getClassStatWeights(resolvedClass.id, merged.build);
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
  // Un point d'entraînement en PV en vaut 5 désormais (9 avant) : les PV déjà gagnés restent, on retient
  // seulement combien datent de l'ancien barème, pour une redistribution juste.
  let statNotice: string | undefined;
  if ((raw.statRev ?? 0) < STAT_REV) {
    const old = merged.stats.hp - getStatFloor(resolvedClass.id, merged.level).hp;
    if (old > 0) merged.legacyHp = old;
    merged.statRev = STAT_REV;
    if (merged.level >= 3) {
      statNotice =
        'Chaque caractéristique sert maintenant à toutes les classes, et chaque classe a quatre voies. Atelier, onglet Entraînement : choisissez la vôtre et replacez vos points, la première fois est gratuite.';
    }
  }
  delete merged.weaponMastery;
  // Le calcul du classement a changé : les points gagnés avec l'ancien sont refaits une seule fois.
  let eloNotice: string | undefined;
  if ((raw.eloRev ?? 1) < ELO_REV && typeof raw.elo === 'number') {
    const before = raw.elo;
    merged.elo = recalibrateElo({
      elo: before,
      level: merged.level,
      wins: merged.wins ?? 0,
      losses: merged.losses ?? 0,
    });
    if (before - merged.elo >= 25) {
      eloNotice = `Nouveau classement : les points montaient trop vite. Tout le monde a été recalculé sur son niveau et son bilan. Vous passez de ${before} à ${merged.elo} (${getLadderTier(merged.elo).label}).`;
    }
  }
  const fitted = raw.kitRev === KIT_REV ? merged : fitToClassKit(merged, base);
  const notices = [fitted.notice, eloNotice, statNotice].filter(Boolean);
  if (notices.length > 0) fitted.notice = notices.join(' ');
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
    totalDamage: typeof rawQp?.totalDamage === 'number' ? rawQp.totalDamage : 0,
    totalDodges: typeof rawQp?.totalDodges === 'number' ? rawQp.totalDodges : 0,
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

/** Personnage remis au format actuel (sauvegarde ancienne, copie en ligne, combattant retrouvé). */
export function hydrateSlot(raw: Partial<CharacterSlot> & { brute: Partial<Brute> }): CharacterSlot {
  const brute = migrateBrute(raw.brute);
  return {
    id: brute.id,
    brute,
    history: Array.isArray(raw.history) ? raw.history.slice(0, 30) : [],
    questProgress: migrateQuestProgress(raw.questProgress),
    dailyChest: migrateDailyChest(raw.dailyChest),
    minigameStats: migrateMiniGameStats(raw.minigameStats),
    fureur: migrateFureur(raw.fureur),
  };
}

/** Met à niveau une partie lue sur l'appareil ou dans le compte en ligne. Null si elle ne contient aucun personnage. */
export function hydrateSaveData(parsed: Partial<SaveData> | null | undefined): SaveData | null {
  if (!parsed || typeof parsed !== 'object') return null;
  let roster: CharacterSlot[] = [];
  if (Array.isArray(parsed.roster) && parsed.roster.length > 0) {
    roster = parsed.roster
      .filter((s) => s && s.brute && s.brute.name && s.brute.stats)
      .slice(0, MAX_ROSTER_SLOTS)
      .map(hydrateSlot);
  } else if (parsed.player && parsed.player.name && parsed.player.stats) {
    roster = [
      hydrateSlot({
        brute: parsed.player,
        history: parsed.history,
        questProgress: parsed.questProgress,
        dailyChest: parsed.dailyChest,
        minigameStats: parsed.minigameStats,
        fureur: parsed.fureur,
      }),
    ];
  }
  if (roster.length === 0) return null;

  const active = roster.find((s) => s.id === parsed.activeCharacterId) ?? roster[0];
  const data: SaveData = {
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
  if (typeof parsed.ownerUid === 'string' && parsed.ownerUid) data.ownerUid = parsed.ownerUid;
  if (parsed.touchedAt && typeof parsed.touchedAt === 'object') {
    data.touchedAt = Object.fromEntries(
      Object.entries(parsed.touchedAt).filter(([id, at]) => typeof at === 'number' && roster.some((s) => s.id === id))
    );
  }
  if (Array.isArray(parsed.deletedIds)) {
    data.deletedIds = parsed.deletedIds.filter((id) => typeof id === 'string').slice(-MAX_DELETED_IDS);
  }
  return data;
}

/** Partie enregistrée sur cet appareil pour ce compte (ou sans compte si `ownerUid` est vide). */
export function readStoredSave(ownerUid?: string | null): SaveData | null {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(ownerUid));
    if (!raw) return null;
    const save = hydrateSaveData(JSON.parse(raw) as Partial<SaveData>);
    if (!save) return null;
    if (ownerUid) return { ...save, ownerUid };
    const { ownerUid: _none, ...loose } = save;
    return loose;
  } catch {
    return null;
  }
}

export function clearStoredSave(ownerUid?: string | null): void {
  try {
    window.localStorage.removeItem(storageKeyFor(ownerUid));
  } catch {
    // stockage indisponible (navigation privée)
  }
}

export function rememberLastAccount(uid: string | null): void {
  try {
    if (uid) window.localStorage.setItem(LAST_ACCOUNT_KEY, uid);
    else window.localStorage.removeItem(LAST_ACCOUNT_KEY);
  } catch {
    // stockage indisponible (navigation privée)
  }
}

/** Met une copie de côté avant de la remplacer. Rien ne l'affiche : elle sert à dépanner un joueur. */
export function backupSave(data: SaveData, reason: string): void {
  try {
    const raw = window.localStorage.getItem(BACKUP_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = [{ at: Date.now(), reason, save: syncActiveSlot(data) }, ...(Array.isArray(list) ? list : [])];
    window.localStorage.setItem(BACKUP_KEY, JSON.stringify(next.slice(0, MAX_BACKUPS)));
  } catch {
    // stockage plein ou indisponible : la copie en ligne reste la référence
  }
}

/** Partie à afficher à l'ouverture : celle du dernier compte connecté, sinon celle jouée sans compte. */
export function loadSaveData(): SaveData {
  let lastUid: string | null = null;
  try {
    lastUid = window.localStorage.getItem(LAST_ACCOUNT_KEY);
  } catch {
    // stockage indisponible
  }
  return (lastUid ? readStoredSave(lastUid) : null) ?? readStoredSave(null) ?? createDefaultSave();
}

export function saveGameData(data: SaveData): void {
  try {
    const synced = syncActiveSlot(data);
    window.localStorage.setItem(storageKeyFor(data.ownerUid), JSON.stringify(synced));
  } catch {
    // Ignore private-mode / quota errors
  }
}

/** Date les changements faits par le joueur, pour départager deux copies d'une même partie. */
export function stampChange(prev: SaveData, next: SaveData, now: number): SaveData {
  if (next === prev) return prev;
  const played =
    prev.player !== next.player ||
    prev.history !== next.history ||
    prev.questProgress !== next.questProgress ||
    prev.dailyChest !== next.dailyChest ||
    prev.minigameStats !== next.minigameStats;
  if (!played) return next;
  return { ...next, touchedAt: { ...(next.touchedAt ?? {}), [next.player.id]: now } };
}
