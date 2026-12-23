import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { AuthUserState, getSharedFirebaseApp, getSharedFirebaseAuth } from './authService';
import { getBruteCombatClass, MAX_LEVEL } from './balance';
import { awardColoredChest } from './dailyChest';
import { grantFureur } from './fureur';
import { ELO_REV, readOnlineElo } from './elo';
import { DEFAULT_ELO, OnlineFighterRecord, readFighterRecord, releasePseudo } from './pvpService';
import { SaveData, syncActiveSlot } from './storage';
import { ArenaId, Brute, BuildClassId, CombatMode, Rarity } from './types';

export const ADMIN_EMAIL = 'valentin.joanne33@gmail.com';

/** Vérifie strictement si l'utilisateur connecté est l'administrateur Mode Dieu. */
export function isAdminUser(user: AuthUserState | null): boolean {
  if (!user || user.isAnonymous || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL;
}

export interface GlobalBattleLog {
  id: string;
  attackerId: string;
  attackerUid: string | null;
  attackerName: string;
  attackerClassId: BuildClassId;
  attackerLevel: number;
  opponentId: string;
  opponentName: string;
  opponentClassId: BuildClassId;
  opponentLevel: number;
  isPvp: boolean;
  isBoss: boolean;
  mode: CombatMode;
  arenaId: ArenaId;
  won: boolean;
  damageDealt: number;
  eloDelta: number;
  timestamp: number;
}

export interface AdminAccountSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  provider: string | null;
  activeName: string;
  rosterCount: number;
  maxLevel: number;
  totalWins: number;
  gold: number;
  shards: number;
  updatedAt: number;
  save: SaveData | null;
}

export interface AdminGlobalConfig {
  announcement: string;
  announcementKind: 'info' | 'event' | 'warning';
  xpMult: 1 | 1.5 | 2 | 3;
  goldMult: 1 | 1.5 | 2;
  updatedAt: number;
}

export const DEFAULT_ADMIN_CONFIG: AdminGlobalConfig = {
  announcement: '',
  announcementKind: 'info',
  xpMult: 1,
  goldMult: 1,
  updatedAt: 0,
};

export interface AdminGiftPayload {
  gold?: number;
  shards?: number;
  fureur?: number;
  chestRarity?: Rarity;
  chestCount?: number;
  victoryChests?: number;
  xp?: number;
  levelDelta?: number;
  message?: string;
}

export interface AdminGiftRecord extends AdminGiftPayload {
  id: string;
  createdAt: number;
  claimed: boolean;
  claimedAt?: number;
}

export type LocalGodAction =
  | { type: 'gold'; amount: number }
  | { type: 'shards'; amount: number }
  | { type: 'fureur'; amount: number }
  | { type: 'chest'; rarity: Rarity; count?: number }
  | { type: 'open_chest_now'; rarity: Rarity }
  | { type: 'all_chests' }
  | { type: 'reset_daily_chest' }
  | { type: 'set_level'; level: number }
  | { type: 'set_elo'; elo: number }
  | { type: 'boost_stats'; hp?: number; statDelta?: number }
  | { type: 'max_mastery' }
  | { type: 'unlock_pets_alpha' }
  | { type: 'unlock_class_spells' }
  | { type: 'unlock_class_weapons' }
  | { type: 'fill_potions' }
  | { type: 'switch_class'; classId: BuildClassId }
  | { type: 'clear_antifarm' };

export interface AdminDashboardSnapshot {
  accounts: AdminAccountSummary[];
  fighters: OnlineFighterRecord[];
  battles: GlobalBattleLog[];
  config: AdminGlobalConfig;
  fetchedAt: number;
}

async function getAdminDb() {
  const app = getSharedFirebaseApp();
  if (!app) return null;
  const auth = getSharedFirebaseAuth();
  if (auth && typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  return { db: getFirestore(app), auth };
}

/** Applique un cadeau admin de manière pure sur un SaveData (utilisé en temps réel dès réception). */
export function applyAdminGiftToSave(
  prev: SaveData,
  gift: AdminGiftPayload,
  now = Date.now()
): { next: SaveData; summaryParts: string[] } {
  const parts: string[] = [];
  let nextPlayer: Brute = { ...prev.player };
  let nextFureur = prev.fureur;
  let nextChest = prev.dailyChest;

  if (gift.gold && gift.gold > 0) {
    nextPlayer = { ...nextPlayer, gold: nextPlayer.gold + Math.round(gift.gold) };
    parts.push(`+${Math.round(gift.gold).toLocaleString('fr-FR')} Or`);
  }
  if (gift.shards && gift.shards > 0) {
    nextPlayer = { ...nextPlayer, shards: (nextPlayer.shards ?? 0) + Math.round(gift.shards) };
    parts.push(`+${Math.round(gift.shards)} Éclats`);
  }
  if (gift.fureur && gift.fureur > 0) {
    nextFureur = grantFureur(nextFureur, Math.round(gift.fureur), now);
    parts.push(`+${Math.round(gift.fureur)} Fureur`);
  }
  if (gift.chestRarity) {
    const qty = Math.max(1, Math.min(20, Math.round(gift.chestCount ?? 1)));
    nextChest = awardColoredChest(nextChest, gift.chestRarity, qty);
    parts.push(`+${qty} Coffre ${gift.chestRarity}`);
  }
  if (gift.victoryChests && gift.victoryChests > 0) {
    const qty = Math.max(1, Math.min(20, Math.round(gift.victoryChests)));
    nextChest = {
      ...nextChest,
      victoryChestsReady: (nextChest.victoryChestsReady ?? 0) + qty,
    };
    parts.push(`+${qty} Coffre(s) de victoire`);
  }
  if (gift.xp && gift.xp > 0) {
    nextPlayer = { ...nextPlayer, xp: nextPlayer.xp + Math.round(gift.xp) };
    parts.push(`+${Math.round(gift.xp)} XP`);
  }
  if (gift.levelDelta && gift.levelDelta > 0) {
    const nextLv = Math.min(MAX_LEVEL, nextPlayer.level + Math.round(gift.levelDelta));
    nextPlayer = { ...nextPlayer, level: nextLv };
    parts.push(`Niveau ${nextLv}`);
  }

  return {
    next: syncActiveSlot({
      ...prev,
      player: nextPlayer,
      fureur: nextFureur,
      dailyChest: nextChest,
    }),
    summaryParts: parts,
  };
}

/**
 * Écoute en temps réel la boîte aux cadeaux (`users/{uid}/gifts`) du joueur connecté.
 * Chaque cadeau non réclamé est immédiatement transmis au callback puis marqué `claimed: true`.
 */
export function subscribePendingAdminGifts(
  uid: string,
  onReceiveGift: (gift: AdminGiftRecord) => void
): () => void {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return () => {};
  try {
    const db = getFirestore(app);
    const q = query(
      collection(db, 'users', uid, 'gifts'),
      where('claimed', '==', false)
    );
    const seen = new Set<string>();
    return onSnapshot(
      q,
      (snap) => {
        snap.forEach((docSnap) => {
          if (seen.has(docSnap.id)) return;
          seen.add(docSnap.id);
          const data = docSnap.data() as Omit<AdminGiftRecord, 'id'>;
          if (!data || data.claimed) return;
          const gift: AdminGiftRecord = { ...data, id: docSnap.id };
          onReceiveGift(gift);
          void setDoc(
            doc(db, 'users', uid, 'gifts', docSnap.id),
            { claimed: true, claimedAt: Date.now() },
            { merge: true }
          ).catch(() => {
            // ignore transient claim write error
          });
        });
      },
      () => {
        // ignore listener permission error on signout
      }
    );
  } catch {
    return () => {};
  }
}

/** Enregistre un combat terminé dans le flux global `battles` (visible uniquement par l'admin). */
export async function logGlobalBattle(params: {
  player: Brute;
  opponent: Brute;
  won: boolean;
  mode: CombatMode;
  arenaId: ArenaId;
  damageDealt: number;
  eloDelta?: number;
  uid?: string | null;
}): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    const payload: Omit<GlobalBattleLog, 'id'> = {
      attackerId: params.player.id,
      attackerUid: params.uid ?? ctx.auth?.currentUser?.uid ?? null,
      attackerName: params.player.name.slice(0, 24),
      attackerClassId: getBruteCombatClass(params.player).id,
      attackerLevel: Math.max(1, Math.min(75, Math.round(params.player.level))),
      opponentId: params.opponent.id,
      opponentName: params.opponent.name.slice(0, 32),
      opponentClassId: getBruteCombatClass(params.opponent).id,
      opponentLevel: Math.max(1, Math.min(85, Math.round(params.opponent.level))),
      isPvp: Boolean(params.opponent.isRealPlayer),
      isBoss: Boolean(params.opponent.bossId),
      mode: params.mode,
      arenaId: params.arenaId,
      won: params.won,
      damageDealt: Math.max(0, Math.round(params.damageDealt)),
      eloDelta: Math.round(params.eloDelta ?? 0),
      timestamp: Date.now(),
    };
    await addDoc(collection(ctx.db, 'battles'), payload);
    return true;
  } catch {
    return false;
  }
}

/** Charge la configuration globale en direct (annonces + multiplicateurs d'événement). */
export async function fetchAdminGlobalConfig(): Promise<AdminGlobalConfig> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return DEFAULT_ADMIN_CONFIG;
    const snap = await getDoc(doc(ctx.db, 'adminConfig', 'global'));
    if (!snap.exists()) return DEFAULT_ADMIN_CONFIG;
    const d = snap.data() as Partial<AdminGlobalConfig>;
    return {
      announcement: typeof d.announcement === 'string' ? d.announcement : '',
      announcementKind:
        d.announcementKind === 'event' || d.announcementKind === 'warning'
          ? d.announcementKind
          : 'info',
      xpMult: d.xpMult === 1.5 || d.xpMult === 2 || d.xpMult === 3 ? d.xpMult : 1,
      goldMult: d.goldMult === 1.5 || d.goldMult === 2 ? d.goldMult : 1,
      updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

/** Sauvegarde la configuration globale en direct (admin uniquement). */
export async function saveAdminGlobalConfig(config: Omit<AdminGlobalConfig, 'updatedAt'>): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    await setDoc(
      doc(ctx.db, 'adminConfig', 'global'),
      {
        ...config,
        announcement: config.announcement.trim().slice(0, 240),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

/** Les combats arrivés depuis `since`, et eux seuls : le suivi en direct ne relit ni les comptes ni les combattants. */
export async function fetchBattlesSince(since: number): Promise<GlobalBattleLog[]> {
  const ctx = await getAdminDb();
  if (!ctx) return [];
  const snap = await getDocs(
    query(collection(ctx.db, 'battles'), where('timestamp', '>', since), orderBy('timestamp', 'desc'), limit(40))
  );
  return snap.docs.map((d) => ({ ...(d.data() as Omit<GlobalBattleLog, 'id'>), id: d.id })).filter((b) => b.attackerName);
}

/** Charge l'instantané complet du Centre de contrôle (comptes, combattants, combats, config) : jusqu'à 950 fiches lues. */
export async function fetchAdminDashboardData(): Promise<AdminDashboardSnapshot> {
  const ctx = await getAdminDb();
  if (!ctx) {
    return {
      accounts: [],
      fighters: [],
      battles: [],
      config: DEFAULT_ADMIN_CONFIG,
      fetchedAt: Date.now(),
    };
  }

  const [usersSnap, fightersSnap, battlesSnap, config] = await Promise.all([
    getDocs(query(collection(ctx.db, 'users'), limit(350))),
    getDocs(query(collection(ctx.db, 'fighters'), limit(350))),
    getDocs(query(collection(ctx.db, 'battles'), orderBy('timestamp', 'desc'), limit(250))),
    fetchAdminGlobalConfig(),
  ]);

  const accounts: AdminAccountSummary[] = [];
  usersSnap.forEach((d) => {
    const raw = d.data() as {
      save?: SaveData;
      email?: string;
      displayName?: string;
      provider?: string;
      activeName?: string;
      rosterCount?: number;
      maxLevel?: number;
      totalWins?: number;
      updatedAt?: number;
    };
    const sv = raw.save ?? null;
    const roster = sv?.roster ?? [];
    const maxLv =
      raw.maxLevel ??
      roster.reduce((m, s) => Math.max(m, s.brute?.level ?? 1), sv?.player?.level ?? 1);
    const totalWins =
      raw.totalWins ??
      roster.reduce((sum, s) => sum + (s.brute?.wins ?? 0), 0);
    accounts.push({
      uid: d.id,
      email: raw.email ?? null,
      displayName: raw.displayName ?? null,
      provider: raw.provider ?? null,
      activeName: raw.activeName ?? sv?.player?.name ?? 'Inconnu',
      rosterCount: raw.rosterCount ?? roster.length,
      maxLevel: maxLv,
      totalWins,
      gold: sv?.player?.gold ?? 0,
      shards: sv?.player?.shards ?? 0,
      updatedAt: raw.updatedAt ?? 0,
      save: sv,
    });
  });
  accounts.sort((a, b) => b.updatedAt - a.updatedAt);

  const fighters: OnlineFighterRecord[] = [];
  fightersSnap.forEach((d) => {
    const data = d.data() as OnlineFighterRecord;
    if (data && data.snapshot) {
      fighters.push(readFighterRecord(data, d.id));
    }
  });
  fighters.sort((a, b) => (b.elo ?? DEFAULT_ELO) - (a.elo ?? DEFAULT_ELO));

  const battles: GlobalBattleLog[] = [];
  battlesSnap.forEach((d) => {
    const data = d.data() as Omit<GlobalBattleLog, 'id'>;
    if (data && data.attackerName) {
      battles.push({ ...data, id: d.id });
    }
  });

  return {
    accounts,
    fighters,
    battles,
    config,
    fetchedAt: Date.now(),
  };
}

/** Mode Dieu : édite directement un combattant public dans `fighters/{id}`. */
export async function adminUpdateFighter(
  fighterId: string,
  patch: {
    name?: string;
    level?: number;
    elo?: number;
    wins?: number;
    losses?: number;
  }
): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    const ref = doc(ctx.db, 'fighters', fighterId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return false;
    const cur = snap.data() as OnlineFighterRecord;
    const nextLevel =
      patch.level !== undefined ? Math.max(1, Math.min(75, Math.round(patch.level))) : cur.level;
    const nextElo =
      patch.elo !== undefined ? Math.max(600, Math.min(4500, Math.round(patch.elo))) : readOnlineElo(cur);
    const nextName =
      patch.name !== undefined && patch.name.trim().length > 0
        ? patch.name.trim().slice(0, 24)
        : cur.name;
    const nextWins =
      patch.wins !== undefined ? Math.max(0, Math.round(patch.wins)) : cur.wins;
    const nextLosses =
      patch.losses !== undefined ? Math.max(0, Math.round(patch.losses)) : cur.losses;

    const updated: OnlineFighterRecord = {
      ...cur,
      name: nextName,
      level: nextLevel,
      elo: nextElo,
      eloRev: ELO_REV,
      wins: nextWins,
      losses: nextLosses,
      updatedAt: Date.now(),
      snapshot: {
        ...cur.snapshot,
        name: nextName,
        level: nextLevel,
      },
    };
    await setDoc(ref, JSON.parse(JSON.stringify(updated)), { merge: true });
    return true;
  } catch {
    return false;
  }
}

/** Mode Dieu : supprime un combattant du Ladder / Firestore (et libère son pseudo). */
export async function adminDeleteFighter(fighterId: string): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    const ref = doc(ctx.db, 'fighters', fighterId);
    const snap = await getDoc(ref);
    const oldName = snap.exists() ? (snap.data() as { name?: string }).name : undefined;
    await deleteDoc(ref);
    if (oldName) {
      void releasePseudo(oldName, fighterId);
    }
    return true;
  } catch {
    return false;
  }
}

/** Mode Dieu : supprime une entrée du journal global des combats. */
export async function adminDeleteBattleLog(battleId: string): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    await deleteDoc(doc(ctx.db, 'battles', battleId));
    return true;
  } catch {
    return false;
  }
}

/**
 * Mode Dieu : envoie un cadeau temps réel dans `users/{uid}/gifts` !
 * Le joueur connecté le reçoit instantanément (sans écrasement par l'auto-save locale),
 * ou dès sa prochaine connexion s'il est hors-ligne.
 */
export async function adminGrantToAccount(
  uid: string,
  grant: AdminGiftPayload
): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx || !uid) return false;
    const payload: Record<string, unknown> = {
      claimed: false,
      createdAt: Date.now(),
    };
    if (grant.gold && grant.gold > 0) payload.gold = Math.round(grant.gold);
    if (grant.shards && grant.shards > 0) payload.shards = Math.round(grant.shards);
    if (grant.fureur && grant.fureur > 0) payload.fureur = Math.round(grant.fureur);
    if (grant.chestRarity) {
      payload.chestRarity = grant.chestRarity;
      payload.chestCount = Math.max(1, Math.min(20, Math.round(grant.chestCount ?? 1)));
    }
    if (grant.victoryChests && grant.victoryChests > 0) {
      payload.victoryChests = Math.max(1, Math.min(20, Math.round(grant.victoryChests)));
    }
    if (grant.xp && grant.xp > 0) payload.xp = Math.round(grant.xp);
    if (grant.levelDelta && grant.levelDelta > 0) {
      payload.levelDelta = Math.max(1, Math.min(74, Math.round(grant.levelDelta)));
    }
    if (grant.message?.trim()) {
      payload.message = grant.message.trim().slice(0, 160);
    }
    await addDoc(collection(ctx.db, 'users', uid, 'gifts'), payload);
    return true;
  } catch {
    return false;
  }
}

/** Mode Dieu : envoie un cadeau à TOUS les comptes inscrits en une seule opération. */
export async function adminGrantToAllAccounts(
  uids: string[],
  grant: AdminGiftPayload
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  const uniqueUids = Array.from(new Set(uids.filter(Boolean)));
  await Promise.all(
    uniqueUids.map(async (uid) => {
      const ok = await adminGrantToAccount(uid, grant);
      if (ok) sent++;
      else failed++;
    })
  );
  return { sent, failed };
}
