/** Échanges avec le compte en ligne : la partie complète du joueur, dans `users/{uid}`. */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { CloudSaveResult } from './accountSave';
import { AuthUserState, getSharedFirebaseApp } from './authService';
import { computeFightRewards } from './balance';
import { normalizePseudoKey, OnlineFighterRecord, readFighterRecord, snapshotToBrute } from './pvpService';
import { CharacterSlot, hydrateSaveData, hydrateSlot, SaveData, syncActiveSlot } from './storage';

export type CloudWriteResult =
  | { status: 'ok'; updatedAt: number }
  /** un autre appareil a enregistré entre-temps : à rassembler avant de renvoyer */
  | { status: 'conflict'; save: SaveData; updatedAt: number }
  | { status: 'error' };

interface UserDoc {
  save?: Partial<SaveData>;
  updatedAt?: number;
}

const readRev = (raw: UserDoc | undefined): number => (typeof raw?.updatedAt === 'number' ? raw.updatedAt : 0);

export async function loadCloudSave(uid: string): Promise<CloudSaveResult> {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return { status: 'error' };
  try {
    const snap = await getDoc(doc(getFirestore(app), 'users', uid));
    const raw = snap.exists() ? (snap.data() as UserDoc) : undefined;
    const save = hydrateSaveData(raw?.save);
    if (!save) return { status: 'absent' };
    return { status: 'found', save: { ...save, ownerUid: uid, onboarded: true }, updatedAt: readRev(raw) };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Enregistre la partie dans le compte, seulement si personne ne l'a fait depuis `baseRev`.
 * Le champ `save` est remplacé en entier : un enregistrement champ par champ gardait en ligne
 * ce que le joueur avait retiré (un message déjà lu revenait à chaque connexion).
 */
export async function writeCloudSave(
  uid: string,
  data: SaveData,
  meta: Pick<AuthUserState, 'email' | 'displayName' | 'provider'> | null,
  baseRev: number
): Promise<CloudWriteResult> {
  const app = getSharedFirebaseApp();
  if (!app || !uid || data.ownerUid !== uid) return { status: 'error' };
  try {
    const db = getFirestore(app);
    const ref = doc(db, 'users', uid);
    const clean = JSON.parse(JSON.stringify(syncActiveSlot(data))) as SaveData;
    return await runTransaction<CloudWriteResult>(db, async (tx) => {
      const snap = await tx.get(ref);
      const raw = snap.exists() ? (snap.data() as UserDoc) : undefined;
      const rev = readRev(raw);
      if (rev !== baseRev) {
        const other = hydrateSaveData(raw?.save);
        if (other) return { status: 'conflict', save: { ...other, ownerUid: uid, onboarded: true }, updatedAt: rev };
      }
      const updatedAt = Math.max(Date.now(), rev + 1);
      const payload: Record<string, unknown> = {
        save: clean,
        updatedAt,
        rosterCount: clean.roster.length,
        activeName: clean.player.name,
        maxLevel: clean.roster.reduce((m, s) => Math.max(m, s.brute.level), clean.player.level),
        totalWins: clean.roster.reduce((sum, s) => sum + s.brute.wins, 0),
      };
      if (meta?.email) payload.email = meta.email;
      if (meta?.displayName) payload.displayName = meta.displayName;
      if (meta?.provider) payload.provider = meta.provider;
      tx.set(ref, payload, { mergeFields: Object.keys(payload) });
      return { status: 'ok', updatedAt };
    });
  } catch {
    return { status: 'error' };
  }
}

/** À quel compte appartient chaque personnage d'après le classement en ligne. Null si le serveur ne répond pas. */
export async function fetchFighterOwners(ids: readonly string[]): Promise<Map<string, string> | null> {
  const app = getSharedFirebaseApp();
  if (!app) return null;
  try {
    const db = getFirestore(app);
    const owners = new Map<string, string>();
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'fighters', id))));
    snaps.forEach((snap, i) => {
      const owner = snap.exists() ? (snap.data() as { ownerUid?: string }).ownerUid : undefined;
      if (owner) owners.set(ids[i], owner);
    });
    return owners;
  } catch {
    return null;
  }
}

/**
 * Personnages publiés par ce compte et absents de sa partie : ceux que l'ancien mélange de comptes a
 * remplacés. Un personnage supprimé par le joueur a libéré son pseudo : il n'est pas proposé.
 */
export async function fetchLostFighters(uid: string, save: SaveData | null): Promise<OnlineFighterRecord[]> {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return [];
  try {
    const db = getFirestore(app);
    const known = new Set([...(save?.roster.map((s) => s.id) ?? []), ...(save?.deletedIds ?? [])]);
    const snap = await getDocs(query(collection(db, 'fighters'), where('ownerUid', '==', uid), limit(20)));
    const candidates: OnlineFighterRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as OnlineFighterRecord;
      if (data?.snapshot && !known.has(data.id || d.id)) candidates.push(readFighterRecord(data, d.id));
    });
    const lost: OnlineFighterRecord[] = [];
    for (const rec of candidates) {
      const name = await getDoc(doc(db, 'usernames', normalizePseudoKey(rec.name)));
      if (name.exists() && (name.data() as { fighterId?: string }).fighterId === rec.id) lost.push(rec);
    }
    return lost.sort((a, b) => b.level - a.level || b.wins - a.wins);
  } catch {
    return [];
  }
}

/** Or rendu avec un personnage retrouvé : sa copie en ligne ne garde ni son or, ni ses objets rangés. */
export function getRecoveryGold(level: number): number {
  return Math.round((computeFightRewards(level, level, true).gold * 15) / 10) * 10;
}

/** Refait un personnage jouable à partir de sa copie du classement. */
export function rebuildLostFighter(rec: OnlineFighterRecord): CharacterSlot {
  const brute = snapshotToBrute(rec);
  const { isRealPlayer: _real, onlineElo: _elo, ...own } = brute;
  const gold = getRecoveryGold(rec.level);
  return hydrateSlot({
    brute: {
      ...own,
      gold,
      shards: 10 + rec.level,
      consumables: { potion_soin: 2 },
      defeatedBosses: [],
      notice: `${rec.name} est de retour, avec son niveau, ses caractéristiques, ses armes, ses talents, l’équipement qu’il portait et son classement. Son or et ses objets rangés n’étaient pas gardés en ligne : il repart avec ${gold} or.`,
    },
  });
}
