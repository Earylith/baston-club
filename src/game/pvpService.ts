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
  where,
  Firestore,
} from 'firebase/firestore';
import { getFirebaseConfigFromEnv, getSharedFirebaseApp, getSharedFirebaseAuth } from './authService';
import { exportPvpSnapshot, getBruteCombatClass } from './balance';
import { generateArenaOpponents, generateRivalBrute } from './bruteGenerator';
import { Brute, BuildClassId, PvpBruteSnapshot } from './types';

export const DEFAULT_ELO = 1000;
export const MIN_ELO = 600;
export const MAX_ELO = 4500;

export interface LadderTier {
  id: string;
  label: string;
  minElo: number;
  color: string;
}

export const LADDER_TIERS: readonly LadderTier[] = [
  { id: 'fer', label: 'Fer', minElo: 0, color: '#9CA3AF' },
  { id: 'bronze', label: 'Bronze', minElo: 950, color: '#D97706' },
  { id: 'argent', label: 'Argent', minElo: 1100, color: '#CBD5E1' },
  { id: 'or', label: 'Or', minElo: 1300, color: '#FACC15' },
  { id: 'platine', label: 'Platine', minElo: 1550, color: '#2DD4BF' },
  { id: 'diamant', label: 'Diamant', minElo: 1800, color: '#38BDF8' },
  { id: 'legende', label: 'Légende', minElo: 2100, color: '#F43F5E' },
];

export function getLadderTier(elo = DEFAULT_ELO): LadderTier {
  let current = LADDER_TIERS[0];
  for (const t of LADDER_TIERS) {
    if (elo >= t.minElo) current = t;
  }
  return current;
}

/**
 * Calcul ELO compétitif (K = 28, plancher 600, victoire garantie >= +6, défaite >= -36).
 */
export function computeEloDelta(playerElo: number, opponentElo: number, won: boolean): number {
  const k = 28;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const raw = Math.round(k * ((won ? 1 : 0) - expected));
  if (won) return Math.max(6, Math.min(45, raw));
  return Math.min(-4, Math.max(-36, raw));
}

export function applyEloDelta(currentElo: number, delta: number): number {
  return Math.max(MIN_ELO, Math.min(MAX_ELO, Math.round(currentElo + delta)));
}

export interface OnlineFighterRecord {
  id: string;
  ownerUid: string;
  name: string;
  originId: BuildClassId;
  level: number;
  powerRating: number;
  elo: number;
  wins: number;
  losses: number;
  streak: number;
  isRealPlayer: boolean;
  updatedAt: number;
  snapshot: PvpBruteSnapshot;
}

export interface MatchmakingResult {
  opponents: Brute[];
  realPlayerCount: number;
  online: boolean;
}

export interface LeaderboardResult {
  entries: OnlineFighterRecord[];
  playerRank: number | null;
  online: boolean;
}

export interface DefenseLogEntry {
  id: string;
  targetId: string;
  attackerId: string;
  attackerName: string;
  attackerLevel: number;
  attackerClassId: BuildClassId;
  attackerElo: number;
  defenderWon: boolean;
  eloDeltaDefender: number;
  damageDealtByAttacker: number;
  timestamp: number;
  attackerRecord?: OnlineFighterRecord;
}

const LOCAL_DEFENSES_KEY = 'baston_club_defenses_v1';

export function buildChallengeUrl(fighterId: string): string {
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://baston-club.vercel.app';
  return `${base}/?defi=${encodeURIComponent(fighterId)}`;
}

/** Extrait l'ID d'un combattant depuis un lien complet (`?defi=...`) ou un identifiant `brute_...`. */
export function parseChallengeIdFromInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.includes('defi=')) {
      const normalized = trimmed.startsWith('http')
        ? trimmed
        : `https://baston-club.vercel.app/${trimmed.replace(/^\/+/, '')}`;
      const url = new URL(normalized);
      const id = url.searchParams.get('defi')?.trim();
      return id && id.length >= 3 && id.length <= 80 ? id : null;
    }
  } catch {
    // fallback direct ID check below
  }
  if (/^brute_[a-zA-Z0-9_-]{3,70}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export const MAX_PSEUDO_LENGTH = 12;

/**
 * Formate un pseudo en direct pendant la saisie : pas de TOUT EN MAJUSCULES,
 * uniquement la première lettre en majuscule et le reste en minuscule.
 */
export function formatPseudoLive(raw: string): string {
  const noLead = raw.replace(/^\s+/, '').replace(/\s{2,}/g, ' ').slice(0, MAX_PSEUDO_LENGTH);
  if (!noLead) return '';
  const chars = Array.from(noLead);
  return chars[0].toLocaleUpperCase('fr-FR') + chars.slice(1).join('').toLocaleLowerCase('fr-FR');
}

/**
 * Formate définitivement un pseudo : trim, max 12 caractères,
 * première lettre en majuscule et tout le reste en minuscule.
 * Ex: "BRUTUS" -> "Brutus", "kAeLeN" -> "Kaelen".
 */
export function formatPseudo(raw: string): string {
  return formatPseudoLive(raw).trim();
}

/**
 * Normalise un pseudo en clé unique insensible à la casse, aux accents et aux espaces superflus.
 * Ex: "Éarylith " -> "earylith".
 */
export function normalizePseudoKey(raw: string): string {
  return raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

let cachedFighterNameIndex: { at: number; map: Map<string, string> } | null = null;

async function getExistingFighterNameMap(db: Firestore): Promise<Map<string, string>> {
  const now = Date.now();
  if (cachedFighterNameIndex && now - cachedFighterNameIndex.at < 30000) {
    return cachedFighterNameIndex.map;
  }
  const map = new Map<string, string>();
  try {
    const snap = await getDocs(query(collection(db, 'fighters'), limit(350)));
    snap.forEach((d) => {
      const data = d.data() as { id?: string; name?: string; isRealPlayer?: boolean };
      if (!data?.name || data.isRealPlayer === false) return;
      const key = normalizePseudoKey(data.name);
      if (key) map.set(key, data.id || d.id);
    });
  } catch {
    // ignore transient network errors
  }
  cachedFighterNameIndex = { at: now, map };
  return map;
}

/**
 * Vérifie en temps réel si un pseudo est disponible (unicité insensible à la casse/accents
 * dans le camp local, dans `usernames/{key}` et parmi les combattants existants dans `fighters`).
 */
export async function checkPseudoAvailability(
  rawName: string,
  options?: { excludeFighterId?: string; localRoster?: { id: string; name: string }[] }
): Promise<{ available: boolean; reason?: string }> {
  const trimmed = rawName.trim();
  if (trimmed.length < 2) {
    return { available: false, reason: 'Minimum 2 caractères.' };
  }
  if (trimmed.length > 12) {
    return { available: false, reason: 'Maximum 12 caractères.' };
  }
  const key = normalizePseudoKey(trimmed);
  if (key.length < 2) {
    return { available: false, reason: 'Utilisez au moins 2 lettres ou chiffres.' };
  }

  // 1. Vérification dans le camp local du joueur
  if (options?.localRoster) {
    const clash = options.localRoster.find(
      (c) => c.id !== options.excludeFighterId && normalizePseudoKey(c.name) === key
    );
    if (clash) {
      return { available: false, reason: 'Vous avez déjà un combattant avec ce pseudo.' };
    }
  }

  // 2. Vérification en ligne Firestore (collection `usernames` + fallback `fighters` historiques)
  const fb = await ensureFirestore();
  if (fb) {
    try {
      const uSnap = await getDoc(doc(fb.db, 'usernames', key));
      if (uSnap.exists()) {
        const data = uSnap.data() as { fighterId?: string };
        if (!options?.excludeFighterId || data.fighterId !== options.excludeFighterId) {
          return { available: false, reason: 'Ce pseudo est déjà pris par un autre joueur.' };
        }
      }
      const existing = await getExistingFighterNameMap(fb.db);
      const ownerFighterId = existing.get(key);
      if (ownerFighterId && ownerFighterId !== options?.excludeFighterId) {
        return { available: false, reason: 'Ce pseudo est déjà pris par un autre joueur.' };
      }
    } catch {
      // Si hors-ligne, on vérifie au moins le pool local ci-dessous
    }
  }

  // 3. Fallback hors-ligne (pool local)
  const localClash = readLocalPool().find(
    (r) =>
      r.isRealPlayer &&
      r.id !== options?.excludeFighterId &&
      normalizePseudoKey(r.name) === key
  );
  if (localClash) {
    return { available: false, reason: 'Ce pseudo est déjà utilisé.' };
  }

  return { available: true };
}

/** Réserve un pseudo dans `usernames/{key}` pour empêcher qu'un autre joueur ne le prenne. */
export async function reservePseudo(rawName: string, fighterId: string): Promise<boolean> {
  const key = normalizePseudoKey(rawName);
  const displayName = rawName.trim().slice(0, 12);
  if (key.length < 2 || !fighterId) return false;
  const fb = await ensureFirestore();
  if (!fb) return false;
  try {
    const ref = doc(fb.db, 'usernames', key);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as { fighterId?: string; ownerUid?: string };
      if (existing.fighterId !== fighterId) return false;
      // Si c'était réservé en invité et que le joueur est maintenant connecté, on rattache son UID
      if (existing.ownerUid === 'guest' && fb.uid) {
        await setDoc(ref, { ownerUid: fb.uid, displayName }, { merge: true });
      }
      return true;
    }
    await setDoc(ref, {
      fighterId,
      ownerUid: fb.uid ?? 'guest',
      displayName,
      createdAt: Date.now(),
    });
    if (cachedFighterNameIndex) {
      cachedFighterNameIndex.map.set(key, fighterId);
    }
    return true;
  } catch {
    return false;
  }
}

/** Libère un pseudo dans `usernames/{key}` lors de la suppression d'un combattant. */
export async function releasePseudo(rawName: string, fighterId: string): Promise<boolean> {
  const key = normalizePseudoKey(rawName);
  if (key.length < 2) return false;
  const fb = await ensureFirestore();
  if (!fb) return false;
  try {
    const ref = doc(fb.db, 'usernames', key);
    const snap = await getDoc(ref);
    if (!snap.exists()) return true;
    const data = snap.data() as { fighterId?: string };
    if (data.fighterId && data.fighterId !== fighterId) return false;
    await deleteDoc(ref);
    cachedFighterNameIndex?.map.delete(key);
    return true;
  } catch {
    return false;
  }
}

/* ============================================================================
 * Configuration Firebase (active automatiquement dès que VITE_FIREBASE_* est défini)
 * ========================================================================== */

export function isFirebaseConfigured(): boolean {
  return getFirebaseConfigFromEnv() !== null;
}

let cachedDb: Firestore | null = null;

/**
 * Retourne Firestore (toujours accessible en lecture pour que les invités Niv. 1-5 puissent
 * affronter de vrais joueurs) + l'UID du joueur s'il est connecté (pour publier son snapshot).
 */
async function ensureFirestore(): Promise<{ db: Firestore; uid: string | null } | null> {
  const app = getSharedFirebaseApp();
  if (!app) return null;
  try {
    if (!cachedDb) cachedDb = getFirestore(app);
    const auth = getSharedFirebaseAuth();
    if (auth && typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    const uid = auth?.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser.uid : null;
    return { db: cachedDb, uid };
  } catch {
    return null;
  }
}

/* ============================================================================
 * Conversion Snapshot <-> Brute jouable dans le moteur de combat
 * ========================================================================== */

export function snapshotToBrute(record: OnlineFighterRecord): Brute {
  const s = record.snapshot;
  const cls = getBruteCombatClass({ originId: s.originId });
  return {
    id: record.id,
    name: s.name,
    originId: s.originId ?? cls.id,
    archetype: cls.name,
    level: s.level,
    xp: 0,
    gold: 0,
    wins: record.wins,
    losses: record.losses,
    streak: record.streak,
    bestStreak: record.streak,
    stats: { ...s.stats },
    weapons: [...s.weapons],
    weaponUpgrades: { ...(s.weaponUpgrades ?? {}) },
    weaponMastery: { ...(s.weaponMastery ?? {}) },
    masteryXp: s.masteryXp,
    weaponQuality: { ...(s.weaponQuality ?? {}) },
    favoriteWeapon: s.favoriteWeapon ?? s.weapons[0] ?? null,
    ownedGear: Object.values(s.equippedGear ?? {}).filter((v): v is string => Boolean(v)),
    equippedGear: { ...(s.equippedGear ?? {}) },
    gearUpgrades: { ...(s.gearUpgrades ?? {}) },
    gearGems: { ...(s.gearGems ?? {}) },
    gearEnchants: { ...(s.gearEnchants ?? {}) },
    selectedTalents: { ...(s.selectedTalents ?? {}) },
    talents: s.talents ? [...s.talents] : undefined,
    skills: [...s.skills],
    equippedSpells: s.equippedSpells ? [...s.equippedSpells] : undefined,
    pets: [...s.pets],
    petLevels: s.petLevels ? { ...s.petLevels } : undefined,
    defeatedBosses: [],
    appearance: { ...s.appearance },
    seed: Math.abs(record.id.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 17)),
    elo: record.elo,
    isRealPlayer: record.isRealPlayer,
    onlineElo: record.elo,
  };
}

export function bruteToOnlineRecord(
  brute: Brute,
  ownerUid: string,
  isRealPlayer = true
): OnlineFighterRecord {
  const snapshot = exportPvpSnapshot(brute);
  const cls = getBruteCombatClass(brute);
  return {
    id: brute.id,
    ownerUid,
    name: brute.name,
    originId: cls.id,
    level: brute.level,
    powerRating: snapshot.powerRating,
    elo: brute.elo ?? DEFAULT_ELO,
    wins: brute.wins,
    losses: brute.losses,
    streak: brute.streak,
    isRealPlayer,
    updatedAt: Date.now(),
    snapshot,
  };
}

/* ============================================================================
 * Fallback local (fonctionne hors-ligne / avant configuration Firebase)
 * ========================================================================== */

const LOCAL_POOL_KEY = 'la_brute_pvp_local_pool_v1';

function readLocalPool(): OnlineFighterRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_POOL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPool(records: OnlineFighterRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_POOL_KEY, JSON.stringify(records.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

function upsertLocalPool(record: OnlineFighterRecord): void {
  const pool = readLocalPool().filter((r) => r.id !== record.id);
  pool.unshift(record);
  writeLocalPool(pool);
}

/** Bots saisonniers déterministes pour peupler le Ladder tant que la base joueurs démarre. */
const SEASON_LADDER_BOTS: { name: string; level: number; elo: number; classId: BuildClassId }[] = [
  { name: 'Aurelius', level: 68, elo: 2240, classId: 'gladiateur' },
  { name: 'Vexia', level: 62, elo: 2060, classId: 'arcaniste' },
  { name: 'Kragor', level: 55, elo: 1890, classId: 'berserker' },
  { name: 'Sylphide', level: 48, elo: 1740, classId: 'archer' },
  { name: 'Nyx', level: 42, elo: 1620, classId: 'assassin' },
  { name: 'Drusus', level: 34, elo: 1470, classId: 'gladiateur' },
  { name: 'Pyra', level: 28, elo: 1350, classId: 'arcaniste' },
  { name: 'Torvald', level: 22, elo: 1240, classId: 'berserker' },
  { name: 'Lyralei', level: 16, elo: 1140, classId: 'archer' },
  { name: 'Ombrelame', level: 11, elo: 1060, classId: 'assassin' },
  { name: 'Crixus', level: 7, elo: 990, classId: 'gladiateur' },
  { name: 'Bram', level: 3, elo: 940, classId: 'berserker' },
];

function buildSeasonalBotRecords(): OnlineFighterRecord[] {
  return SEASON_LADDER_BOTS.map((b, i) => {
    const brute = generateRivalBrute(b.name, b.level, 900 + i * 31, b.classId);
    brute.elo = b.elo;
    return bruteToOnlineRecord(brute, `bot_season_${i}`, false);
  });
}

/* ============================================================================
 * API Publique Online : Publication, Matchmaking (Joueurs > Bots), Classement
 * ========================================================================== */

/**
 * Publie le snapshot à jour du combattant sur Firestore (et dans le cache local).
 * Nettoie tous les champs `undefined` (Firestore rejette `undefined`).
 */
export async function publishBruteSnapshot(brute: Brute): Promise<boolean> {
  const localRec = JSON.parse(JSON.stringify(bruteToOnlineRecord(brute, 'local', true))) as OnlineFighterRecord;
  upsertLocalPool(localRec);

  const fb = await ensureFirestore();
  if (!fb || !fb.uid) return false;
  try {
    const clean = JSON.parse(JSON.stringify(bruteToOnlineRecord(brute, fb.uid, true))) as OnlineFighterRecord;
    await setDoc(doc(fb.db, 'fighters', clean.id), clean, { merge: true });
    void reservePseudo(clean.name, clean.id);
    return true;
  } catch {
    return false;
  }
}

/**
 * Recherche uniquement parmi les VRAIS joueurs enregistrés dans Firestore (aucun bot généré).
 * Recherche insensible à la casse (correspondance exacte d'abord, puis partielle).
 */
export async function searchRealFightersByName(
  rawQuery: string,
  excludeFighterId?: string
): Promise<{ results: OnlineFighterRecord[]; online: boolean }> {
  const trimmed = rawQuery.trim();
  const needle = trimmed.toLowerCase();
  if (needle.length < 2) return { results: [], online: false };

  // Si l'utilisateur colle un lien ?defi=... ou un ID brute_..., recherche directe par ID !
  const directId = parseChallengeIdFromInput(trimmed);
  if (directId) {
    const directRec = await fetchFighterById(directId);
    if (directRec) {
      return {
        results: excludeFighterId && directRec.id === excludeFighterId ? [] : [directRec],
        online: true,
      };
    }
  }

  const byId = new Map<string, OnlineFighterRecord>();
  let online = false;

  const fb = await ensureFirestore();
  if (fb) {
    online = true;
    try {
      const q = query(collection(fb.db, 'fighters'), orderBy('updatedAt', 'desc'), limit(250));
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as OnlineFighterRecord;
        if (!data || !data.snapshot || data.isRealPlayer === false) return;
        const id = data.id || d.id;
        if (excludeFighterId && id === excludeFighterId) return;
        if (data.name.toLowerCase().includes(needle)) {
          byId.set(id, { ...data, id, isRealPlayer: true });
        }
      });
    } catch {
      online = false;
    }
  }

  // Fallback local uniquement si hors-ligne (vrais joueurs seulement)
  if (!online) {
    for (const rec of readLocalPool()) {
      if (!rec.isRealPlayer) continue;
      if (excludeFighterId && rec.id === excludeFighterId) continue;
      if (rec.name.toLowerCase().includes(needle)) {
        byId.set(rec.id, rec);
      }
    }
  }

  const results = Array.from(byId.values()).sort((a, b) => {
    const aExact = a.name.toLowerCase() === needle ? 1 : 0;
    const bExact = b.name.toLowerCase() === needle ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    const aStart = a.name.toLowerCase().startsWith(needle) ? 1 : 0;
    const bStart = b.name.toLowerCase().startsWith(needle) ? 1 : 0;
    if (aStart !== bStart) return bStart - aStart;
    return b.elo - a.elo;
  });

  return { results: results.slice(0, 20), online };
}

/**
 * Matchmaking asynchrone :
 * - Cherche en priorité de vrais joueurs dans [niveau - 2 .. niveau + 3] (hors compte courant).
 * - S'il n'y a pas encore 6 vrais joueurs dans la tranche, complète proprement avec des bots.
 * - Dès qu'il y a assez de vrais joueurs, le tableau est 100 % composé de vrais joueurs.
 */
export async function fetchMatchmakingOpponents(
  player: Brute,
  refreshNonce = 0
): Promise<MatchmakingResult> {
  const targetCount = 6;
  const minLvl = Math.max(1, player.level - 2);
  const maxLvl = Math.min(75, player.level + 3);
  const playerElo = player.elo ?? DEFAULT_ELO;

  let realCandidates: OnlineFighterRecord[] = [];
  let online = false;

  const fb = await ensureFirestore();
  if (fb) {
    online = true;
    try {
      const q = query(
        collection(fb.db, 'fighters'),
        where('level', '>=', minLvl),
        where('level', '<=', maxLvl),
        limit(30)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as OnlineFighterRecord;
        if (!data || !data.snapshot || data.id === player.id) return;
        if (fb.uid && data.ownerUid === fb.uid) return;
        realCandidates.push({ ...data, isRealPlayer: true });
      });
    } catch {
      online = false;
    }
  }

  // Tri par proximité d'ELO et de niveau (avec légère rotation selon refreshNonce)
  realCandidates.sort((a, b) => {
    const distA = Math.abs(a.elo - playerElo) + Math.abs(a.level - player.level) * 65;
    const distB = Math.abs(b.elo - playerElo) + Math.abs(b.level - player.level) * 65;
    return distA - distB;
  });

  if (realCandidates.length > targetCount) {
    const offset = (refreshNonce * 3) % realCandidates.length;
    realCandidates = [
      ...realCandidates.slice(offset),
      ...realCandidates.slice(0, offset),
    ];
  }

  const chosenReal = realCandidates.slice(0, targetCount).map(snapshotToBrute);

  // Complète avec des bots si moins de 6 vrais joueurs disponibles dans cette tranche
  const neededBots = Math.max(0, targetCount - chosenReal.length);
  const bots =
    neededBots > 0
      ? generateArenaOpponents(player.level, refreshNonce)
          .slice(0, neededBots)
          .map((bot) => {
            const botElo = Math.max(
              850,
              Math.round(playerElo + (bot.level - player.level) * 35 + ((bot.seed % 60) - 30))
            );
            return { ...bot, elo: botElo, onlineElo: botElo, isRealPlayer: false };
          })
      : [];

  return {
    opponents: [...chosenReal, ...bots],
    realPlayerCount: chosenReal.length,
    online,
  };
}

/**
 * Classement général (Ladder) trié par ELO décroissant (Top 50).
 * Affiche uniquement les vrais joueurs (aucun bot dans le classement).
 */
export async function fetchLeaderboard(
  player: Brute,
  limitCount = 50
): Promise<LeaderboardResult> {
  let online = false;
  const byId = new Map<string, OnlineFighterRecord>();

  const fb = await ensureFirestore();
  if (fb) {
    online = true;
    try {
      const q = query(
        collection(fb.db, 'fighters'),
        orderBy('elo', 'desc'),
        limit(limitCount)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as OnlineFighterRecord;
        if (data && data.snapshot && data.isRealPlayer !== false) {
          byId.set(data.id, { ...data, isRealPlayer: true });
        }
      });
    } catch {
      online = false;
    }
  }

  // Inclure les profils joueurs locaux si hors-ligne (sans bots)
  if (!online) {
    for (const rec of readLocalPool()) {
      if (rec.isRealPlayer) byId.set(rec.id, rec);
    }
  }

  // S'assurer que le joueur actif apparaît avec ses chiffres à jour
  const selfRec = bruteToOnlineRecord(player, fb?.uid ?? 'local', true);
  byId.set(player.id, selfRec);

  const entries = Array.from(byId.values())
    .filter((e) => e.isRealPlayer)
    .sort((a, b) => b.elo - a.elo || b.powerRating - a.powerRating)
    .slice(0, limitCount);

  const idx = entries.findIndex((e) => e.id === player.id);
  return {
    entries,
    playerRank: idx >= 0 ? idx + 1 : null,
    online,
  };
}

/**
 * Récupère un combattant précis par son ID (pour les liens de défi direct ?defi=... et les revanches).
 */
export async function fetchFighterById(fighterId: string): Promise<OnlineFighterRecord | null> {
  if (!fighterId) return null;
  const fb = await ensureFirestore();
  if (fb) {
    try {
      const snap = await getDoc(doc(fb.db, 'fighters', fighterId));
      if (snap.exists()) {
        const data = snap.data() as OnlineFighterRecord;
        if (data && data.snapshot) {
          return { ...data, id: data.id || snap.id, isRealPlayer: true };
        }
      }
    } catch {
      // fallback local ci-dessous
    }
  }
  const local = readLocalPool().find((r) => r.id === fighterId);
  return local ?? null;
}

function readLocalDefenses(targetId: string): DefenseLogEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DEFENSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DefenseLogEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((d) => d.targetId === targetId);
  } catch {
    return [];
  }
}

function saveLocalDefense(entry: DefenseLogEntry): void {
  try {
    const raw = window.localStorage.getItem(LOCAL_DEFENSES_KEY);
    const parsed = raw ? (JSON.parse(raw) as DefenseLogEntry[]) : [];
    const next = [entry, ...(Array.isArray(parsed) ? parsed : [])].slice(0, 60);
    window.localStorage.setItem(LOCAL_DEFENSES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

/**
 * Enregistre une attaque PvP dans le journal de défenses du défenseur (Firestore + cache local).
 */
export async function recordPvpDefense(params: {
  defender: Brute;
  attacker: Brute;
  attackerWon: boolean;
  attackerEloDelta: number;
  damageDealtByAttacker: number;
}): Promise<boolean> {
  const { defender, attacker, attackerWon, attackerEloDelta, damageDealtByAttacker } = params;
  if (!defender.id || !attacker.id || defender.id === attacker.id) return false;

  const fb = await ensureFirestore();
  const attackerRecord = bruteToOnlineRecord(attacker, fb?.uid ?? 'guest', true);
  const payload: Omit<DefenseLogEntry, 'id'> = {
    targetId: defender.id,
    attackerId: attacker.id,
    attackerName: attacker.name.slice(0, 24),
    attackerLevel: Math.max(1, Math.min(75, Math.round(attacker.level))),
    attackerClassId: getBruteCombatClass(attacker).id,
    attackerElo: attacker.elo ?? DEFAULT_ELO,
    defenderWon: !attackerWon,
    eloDeltaDefender: -attackerEloDelta,
    damageDealtByAttacker: Math.max(0, Math.round(damageDealtByAttacker)),
    timestamp: Date.now(),
    attackerRecord,
  };

  saveLocalDefense({ ...payload, id: `local_${payload.timestamp}_${attacker.id}` });

  if (!fb || !defender.isRealPlayer) return false;
  try {
    const clean = JSON.parse(JSON.stringify(payload));
    await addDoc(collection(fb.db, 'fighters', defender.id, 'defenses'), clean);
    return true;
  } catch {
    return false;
  }
}

/**
 * Récupère l'historique des défenses d'un combattant (attaques subies pendant son absence).
 */
export async function fetchDefenseLog(
  fighterId: string,
  maxCount = 20
): Promise<DefenseLogEntry[]> {
  if (!fighterId) return [];
  const byKey = new Map<string, DefenseLogEntry>();

  const fb = await ensureFirestore();
  if (fb) {
    try {
      const q = query(
        collection(fb.db, 'fighters', fighterId, 'defenses'),
        orderBy('timestamp', 'desc'),
        limit(maxCount)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as Omit<DefenseLogEntry, 'id'>;
        if (data && data.attackerName) {
          byKey.set(d.id, { ...data, id: d.id, targetId: fighterId });
        }
      });
    } catch {
      // fallback local ci-dessous
    }
  }

  for (const local of readLocalDefenses(fighterId)) {
    const dup = Array.from(byKey.values()).some(
      (x) => x.attackerId === local.attackerId && Math.abs(x.timestamp - local.timestamp) < 4000
    );
    if (!dup) byKey.set(local.id, local);
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, maxCount);
}
