import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { AuthUserState, getSharedFirebaseApp, getSharedFirebaseAuth } from './authService';
import { getBruteCombatClass } from './balance';
import { awardColoredChest } from './dailyChest';
import { grantFureur } from './fureur';
import { DEFAULT_ELO, OnlineFighterRecord, releasePseudo } from './pvpService';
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

/** Charge l'instantané complet du Centre de contrôle (comptes, combattants, combats, config). */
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
    getDocs(query(collection(ctx.db, 'users'), limit(300))),
    getDocs(query(collection(ctx.db, 'fighters'), limit(300))),
    getDocs(query(collection(ctx.db, 'battles'), orderBy('timestamp', 'desc'), limit(150))),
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
      fighters.push({ ...data, id: data.id || d.id });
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
      patch.elo !== undefined ? Math.max(600, Math.min(4500, Math.round(patch.elo))) : cur.elo;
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

/** Mode Dieu : offre des ressources (Or, Éclats, Fureur, Coffre) directement dans la sauvegarde Cloud d'un compte. */
export async function adminGrantToAccount(
  uid: string,
  grant: {
    gold?: number;
    shards?: number;
    fureur?: number;
    chestRarity?: Rarity;
  }
): Promise<boolean> {
  try {
    const ctx = await getAdminDb();
    if (!ctx) return false;
    const ref = doc(ctx.db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return false;
    const raw = snap.data() as { save?: SaveData };
    if (!raw?.save?.player) return false;

    const now = Date.now();
    const curSave = syncActiveSlot(raw.save);
    const nextPlayer: Brute = {
      ...curSave.player,
      gold: Math.max(0, curSave.player.gold + (grant.gold ?? 0)),
      shards: Math.max(0, (curSave.player.shards ?? 0) + (grant.shards ?? 0)),
    };
    const nextFureur = grant.fureur
      ? grantFureur(curSave.fureur, grant.fureur, now)
      : curSave.fureur;
    const nextDailyChest = grant.chestRarity
      ? awardColoredChest(curSave.dailyChest, grant.chestRarity, 1)
      : curSave.dailyChest;

    const updatedSave = syncActiveSlot({
      ...curSave,
      player: nextPlayer,
      fureur: nextFureur,
      dailyChest: nextDailyChest,
    });
    await setDoc(
      ref,
      {
        save: JSON.parse(JSON.stringify(updatedSave)),
        updatedAt: now,
        activeName: updatedSave.player.name,
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}
