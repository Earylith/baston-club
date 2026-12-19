import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  Firestore,
} from 'firebase/firestore';
import { getSharedFirebaseApp } from './authService';
import { getBruteCombatClass } from './balance';
import { DEFAULT_ELO } from './pvpService';
import { Brute, BruteAppearance, BuildClassId, EquippedGear, Rarity } from './types';

export interface PadawanRecord {
  padawanId: string;
  padawanName: string;
  padawanClassId: BuildClassId;
  padawanLevel: number;
  padawanElo: number;
  padawanWins: number;
  padawanAppearance?: BruteAppearance;
  padawanEquippedGear?: EquippedGear;
  joinedAt: number;
  updatedAt: number;
}

export interface DojoMilestone {
  id: 'recrutement' | 'initie' | 'disciple' | 'champion';
  label: string;
  minLevel: number;
  gold: number;
  shards: number;
  fureur: number;
  chestRarity?: Rarity;
}

export const PADAWAN_WELCOME_BONUS = {
  gold: 120,
  fureur: 3,
  chestRarity: 'rare' as Rarity,
};

/** Limite de padawans donnant des récompenses (anti-farm infini tout en restant très généreux). */
export const MAX_REWARDED_PADAWANS = 15;
/** Niveau max pour rejoindre un Maître après la création. */
export const MAX_LEVEL_TO_JOIN_MASTER = 5;

export const DOJO_MILESTONES: readonly DojoMilestone[] = [
  {
    id: 'recrutement',
    label: 'Recrue',
    minLevel: 1,
    gold: 60,
    shards: 0,
    fureur: 2,
  },
  {
    id: 'initie',
    label: 'Initié',
    minLevel: 5,
    gold: 120,
    shards: 10,
    fureur: 0,
    chestRarity: 'peu_commun',
  },
  {
    id: 'disciple',
    label: 'Disciple',
    minLevel: 12,
    gold: 220,
    shards: 20,
    fureur: 0,
    chestRarity: 'rare',
  },
  {
    id: 'champion',
    label: 'Champion',
    minLevel: 25,
    gold: 400,
    shards: 35,
    fureur: 0,
    chestRarity: 'epique',
  },
];

export interface DojoRank {
  id: string;
  label: string;
  minPadawans: number;
  color: string;
}

export const DOJO_RANKS: readonly DojoRank[] = [
  { id: 'naissant', label: 'Dojo Naissant', minPadawans: 0, color: '#9A8670' },
  { id: 'fer', label: 'École de Fer', minPadawans: 1, color: '#D97706' },
  { id: 'acier', label: 'Académie d’Acier', minPadawans: 3, color: '#38BDF8' },
  { id: 'ordre', label: 'Ordre des Maîtres', minPadawans: 6, color: '#C084FC' },
  { id: 'sanctuaire', label: 'Sanctuaire Légendaire', minPadawans: 10, color: '#FACC15' },
];

export function getDojoRank(padawanCount: number): DojoRank {
  let current = DOJO_RANKS[0];
  for (const r of DOJO_RANKS) {
    if (padawanCount >= r.minPadawans) current = r;
  }
  return current;
}

export function buildReferralUrl(masterId: string): string {
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://baston-club.vercel.app';
  return `${base}/?parrain=${encodeURIComponent(masterId)}`;
}

/** Extrait l'ID du Maître depuis un lien complet (`?parrain=...`) ou un code brut collé. */
export function parseMasterIdFromInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.includes('parrain=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://baston-club.vercel.app/${trimmed.replace(/^\/+/, '')}`);
      const p = url.searchParams.get('parrain')?.trim();
      return p && p.length >= 3 && p.length <= 80 ? p : null;
    }
  } catch {
    // fallback raw
  }
  const clean = trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
  return clean.length >= 3 && clean.length <= 80 ? clean : null;
}

export function getMilestoneClaimKey(padawanId: string, milestoneId: DojoMilestone['id']): string {
  return `${padawanId}:${milestoneId}`;
}

export function countClaimableDojoRewards(
  padawans: readonly PadawanRecord[],
  claimedKeys: readonly string[] = []
): number {
  const claimedSet = new Set(claimedKeys);
  const eligible = padawans.slice(0, MAX_REWARDED_PADAWANS);
  let count = 0;
  for (const p of eligible) {
    for (const m of DOJO_MILESTONES) {
      if (p.padawanLevel >= m.minLevel && !claimedSet.has(getMilestoneClaimKey(p.padawanId, m.id))) {
        count++;
      }
    }
  }
  return count;
}

const LOCAL_PADAWANS_KEY = 'baston_club_dojo_padawans_v1';
let cachedDb: Firestore | null = null;

function getDb(): Firestore | null {
  const app = getSharedFirebaseApp();
  if (!app) return null;
  try {
    if (!cachedDb) cachedDb = getFirestore(app);
    return cachedDb;
  } catch {
    return null;
  }
}

function readLocalPadawans(masterId: string): PadawanRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_PADAWANS_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, PadawanRecord[]>;
    return Array.isArray(map[masterId]) ? map[masterId] : [];
  } catch {
    return [];
  }
}

function writeLocalPadawan(masterId: string, record: PadawanRecord): void {
  try {
    const raw = window.localStorage.getItem(LOCAL_PADAWANS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, PadawanRecord[]>) : {};
    const list = Array.isArray(map[masterId]) ? map[masterId] : [];
    const idx = list.findIndex((p) => p.padawanId === record.padawanId);
    const next = idx >= 0 ? list.map((p, i) => (i === idx ? record : p)) : [record, ...list];
    map[masterId] = next.slice(0, 50);
    window.localStorage.setItem(LOCAL_PADAWANS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

/**
 * Inscrit un nouveau Padawan dans le Dojo de son Maître ou met à jour son niveau / ELO.
 */
export async function registerOrSyncPadawan(
  masterId: string,
  padawan: Brute,
  joinedAt?: number
): Promise<boolean> {
  if (!masterId || !padawan.id || masterId === padawan.id) return false;
  const now = Date.now();
  const existingLocal = readLocalPadawans(masterId).find((p) => p.padawanId === padawan.id);
  const record: PadawanRecord = {
    padawanId: padawan.id,
    padawanName: padawan.name.slice(0, 24),
    padawanClassId: getBruteCombatClass(padawan).id,
    padawanLevel: Math.max(1, Math.min(75, Math.round(padawan.level))),
    padawanElo: padawan.elo ?? DEFAULT_ELO,
    padawanWins: padawan.wins ?? 0,
    padawanAppearance: padawan.appearance,
    padawanEquippedGear: padawan.equippedGear,
    joinedAt: joinedAt ?? existingLocal?.joinedAt ?? now,
    updatedAt: now,
  };

  writeLocalPadawan(masterId, record);

  const db = getDb();
  if (!db) return false;
  try {
    const clean = JSON.parse(JSON.stringify(record));
    await setDoc(doc(db, 'fighters', masterId, 'padawans', padawan.id), clean, { merge: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * Récupère tous les Padawans du Dojo d'un Maître (Firestore + cache local).
 */
export async function fetchPadawans(masterId: string): Promise<PadawanRecord[]> {
  if (!masterId) return [];
  const byId = new Map<string, PadawanRecord>();

  const db = getDb();
  if (db) {
    try {
      const q = query(
        collection(db, 'fighters', masterId, 'padawans'),
        orderBy('joinedAt', 'asc'),
        limit(40)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as PadawanRecord;
        if (data && data.padawanName) {
          byId.set(data.padawanId || d.id, { ...data, padawanId: data.padawanId || d.id });
        }
      });
    } catch {
      // fallback local ci-dessous
    }
  }

  for (const local of readLocalPadawans(masterId)) {
    const prev = byId.get(local.padawanId);
    if (!prev || local.padawanLevel > prev.padawanLevel) {
      byId.set(local.padawanId, local);
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.joinedAt - b.joinedAt);
}
