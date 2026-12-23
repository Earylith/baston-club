import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  startAt,
  where,
  Firestore,
  Query,
} from 'firebase/firestore';
import { getFirebaseConfigFromEnv, getSharedFirebaseApp, getSharedFirebaseAuth } from './authService';
import { exportPvpSnapshot, getBruteCombatClass } from './balance';
import { createRng, generateArenaOpponents, getBoardSeed, hashString, shuffle } from './bruteGenerator';
import { DEFAULT_ELO, ELO_REV, readOnlineElo } from './elo';
import { keepRead } from './readCache';
import { Brute, BuildClassId, PvpBruteSnapshot } from './types';

export {
  applyEloDelta,
  computeEloDelta,
  DEFAULT_ELO,
  getLadderTier,
  LADDER_TIERS,
  MAX_ELO,
  MIN_ELO,
} from './elo';
export type { LadderTier } from './elo';

export interface OnlineFighterRecord {
  id: string;
  ownerUid: string;
  name: string;
  originId: BuildClassId;
  level: number;
  powerRating: number;
  elo: number;
  /** version du calcul de classement avec laquelle ces points ont été gagnés */
  eloRev?: number;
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

const MINUTE = 60_000;
/** Durée de garde la plus longue de chaque lecture (voir readCache). Un clic sur « Nouveaux rivaux » n'accepte que des fiches de moins de vingt secondes. */
const KEEP = { rivals: 5 * MINUTE, ladder: 10 * MINUTE, defenses: 3 * MINUTE, refreshed: MINUTE / 3 };

interface FighterDoc {
  id: string;
  data: OnlineFighterRecord;
}
const readFighters = async (q: Query): Promise<FighterDoc[]> =>
  (await getDocs(q)).docs.map((d) => ({ id: d.id, data: d.data() as OnlineFighterRecord }));

/** Les 120 premiers aux points : le classement, et la recherche d'un nom par son milieu. */
const readLadder = (db: Firestore, maxAgeMs: number): Promise<FighterDoc[]> =>
  keepRead('ladder', maxAgeMs, () => readFighters(query(collection(db, 'fighters'), orderBy('elo', 'desc'), limit(120))));

/**
 * Le combattant qui porte déjà ce nom sans l'avoir réservé (publié avant la réservation des pseudos).
 * Deux fiches lues au plus : la création de personnage ne parcourt jamais toute la liste.
 */
async function unreservedOwner(db: Firestore, name: string, exceptId?: string): Promise<string | null> {
  const found = await readFighters(query(collection(db, 'fighters'), where('name', '==', formatPseudo(name)), limit(2)));
  const other = found.find(({ id, data }) => data.isRealPlayer !== false && (data.id || id) !== exceptId);
  return other ? other.data.id || other.id : null;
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

  // 2. Vérification en ligne : les pseudos réservés, puis les anciens combattants qui n'ont rien réservé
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
      if (await unreservedOwner(fb.db, trimmed, options?.excludeFighterId)) {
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

/** Pseudos déjà réservés depuis l'ouverture de la page : rien à revérifier à chaque publication. */
const reserved = new Set<string>();

/** Réserve un pseudo dans `usernames/{key}` pour empêcher qu'un autre joueur ne le prenne. */
export async function reservePseudo(rawName: string, fighterId: string): Promise<boolean> {
  const key = normalizePseudoKey(rawName);
  const displayName = rawName.trim().slice(0, 12);
  if (key.length < 2 || !fighterId) return false;
  const fb = await ensureFirestore();
  if (!fb) return false;
  const mine = `${key}|${fighterId}|${fb.uid ?? 'guest'}`;
  if (reserved.has(mine)) return true;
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
      reserved.add(mine);
      return true;
    }
    await setDoc(ref, {
      fighterId,
      ownerUid: fb.uid ?? 'guest',
      displayName,
      createdAt: Date.now(),
    });
    reserved.add(mine);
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
  for (const mark of reserved) if (mark.startsWith(`${key}|`)) reserved.delete(mark);
  try {
    const ref = doc(fb.db, 'usernames', key);
    const snap = await getDoc(ref);
    if (!snap.exists()) return true;
    const data = snap.data() as { fighterId?: string };
    if (data.fighterId && data.fighterId !== fighterId) return false;
    await deleteDoc(ref);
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

/** Copie en ligne prête à l'emploi : identifiant sûr, points au calcul actuel. */
export function readFighterRecord(data: OnlineFighterRecord, docId: string): OnlineFighterRecord {
  return {
    ...data,
    id: data.id || docId,
    isRealPlayer: data.isRealPlayer !== false,
    elo: readOnlineElo(data),
    eloRev: ELO_REV,
  };
}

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
    build: s.build,
    defeatedBosses: [],
    appearance: { ...s.appearance },
    seed: Math.abs(record.id.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 17)),
    elo: readOnlineElo(record),
    eloRev: ELO_REV,
    isRealPlayer: record.isRealPlayer,
    onlineElo: readOnlineElo(record),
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
    eloRev: brute.eloRev ?? 1,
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

/* ============================================================================
 * API Publique Online : Publication, Matchmaking (Joueurs > Bots), Classement
 * ========================================================================== */

/** Dernière copie envoyée de chaque combattant depuis l'ouverture de la page. */
const sent = new Map<string, string>();

/**
 * Publie le snapshot à jour du combattant sur Firestore (et dans le cache local).
 * Rien ne part si la copie en ligne serait la même : l'or ou un objet rangé n'y figurent pas.
 * Nettoie tous les champs `undefined` (Firestore rejette `undefined`).
 */
export async function publishBruteSnapshot(brute: Brute): Promise<boolean> {
  const localRec = JSON.parse(JSON.stringify(bruteToOnlineRecord(brute, 'local', true))) as OnlineFighterRecord;
  upsertLocalPool(localRec);

  const fb = await ensureFirestore();
  if (!fb || !fb.uid) return false;
  try {
    const clean = JSON.parse(JSON.stringify(bruteToOnlineRecord(brute, fb.uid, true))) as OnlineFighterRecord;
    const copy = JSON.stringify({ ...clean, updatedAt: 0 });
    if (sent.get(clean.id) === copy) return true;
    await setDoc(doc(fb.db, 'fighters', clean.id), clean, { merge: true });
    sent.set(clean.id, copy);
    void reservePseudo(clean.name, clean.id);
    return true;
  } catch {
    return false;
  }
}

/**
 * Recherche uniquement parmi les VRAIS joueurs enregistrés dans Firestore (aucun bot généré).
 * Le pseudo exact (sans tenir compte des majuscules ni des accents) et ceux qui commencent pareil ;
 * s'il n'y en a pas, ceux qui contiennent ces lettres parmi les premiers du classement.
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
      const key = normalizePseudoKey(trimmed);
      const start = formatPseudo(trimmed);
      const [owner, docs] = await Promise.all([
        key ? getDoc(doc(fb.db, 'usernames', key)) : null,
        readFighters(query(collection(fb.db, 'fighters'), where('name', '>=', start), where('name', '<=', `${start}\uf8ff`), limit(20))),
      ]);
      const add = ({ id: docId, data }: FighterDoc) => {
        const id = data.id || docId;
        if (!data.snapshot || data.isRealPlayer === false || id === excludeFighterId) return;
        byId.set(id, readFighterRecord(data, id));
      };
      docs.forEach(add);
      const exact = owner?.exists() ? (owner.data() as { fighterId?: string }).fighterId : undefined;
      if (exact && exact !== excludeFighterId && !byId.has(exact)) {
        const rec = await fetchFighterById(exact);
        if (rec) byId.set(exact, rec);
      }
      if (byId.size === 0) {
        (await readLadder(fb.db, KEEP.ladder)).filter(({ data }) => data.name.toLowerCase().includes(needle)).forEach(add);
      }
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
        byId.set(rec.id, readFighterRecord(rec, rec.id));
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
 * Jusqu'à 30 joueurs autour du niveau : à son niveau et au-dessus d'un côté, à son niveau et en dessous de l'autre.
 * On part d'un endroit au hasard parmi ceux du même niveau, pour ne pas proposer les mêmes à tout le monde.
 */
async function readRivals(db: Firestore, level: number, minLvl: number, maxLvl: number): Promise<FighterDoc[]> {
  const fighters = collection(db, 'fighters');
  const somewhere = `brute_${Math.floor(Math.random() * 0xffffffff).toString(16)}`;
  try {
    const [up, down] = await Promise.all([
      readFighters(query(fighters, where('level', '<=', maxLvl), orderBy('level'), orderBy(documentId()), startAt(level, somewhere), limit(18))),
      readFighters(query(fighters, where('level', '>=', minLvl), orderBy('level', 'desc'), orderBy(documentId(), 'desc'), startAt(level, somewhere), limit(12))),
    ]);
    return [...up, ...down];
  } catch {
    return readFighters(query(fighters, where('level', '>=', minLvl), where('level', '<=', maxLvl), limit(30)));
  }
}

/** Nombre d'adversaires proposés d'un coup. */
const BOARD_SIZE = 6;
/** On évite de reproposer les vrais joueurs affrontés dans les derniers combats. */
const RECENT_FIGHTS = 12;

/**
 * Les vrais joueurs à proposer : proches par les points et le niveau, mais pas toujours les mêmes.
 * Ceux qu'il vient d'affronter reculent (le dernier plus que les autres), puis on en tire six parmi les douze plus
 * proches. Le tirage change après chaque combat ; « Nouveaux rivaux » passe aux six suivants. S'ils sont six ou moins,
 * ils y sont tous.
 */
export function pickRealRivals(
  candidates: readonly OnlineFighterRecord[],
  player: Brute,
  refreshNonce = 0,
  recent: readonly string[] = []
): OnlineFighterRecord[] {
  const elo = player.elo ?? DEFAULT_ELO;
  const fought = new Map<string, number>();
  recent.slice(0, RECENT_FIGHTS).forEach((name, i) => {
    const key = name.toLowerCase();
    if (!fought.has(key)) fought.set(key, (RECENT_FIGHTS - i) * 60);
  });
  const distance = (r: OnlineFighterRecord) =>
    Math.abs(r.elo - elo) + Math.abs(r.level - player.level) * 65 + (fought.get(r.name.toLowerCase()) ?? 0);
  const sorted = [...candidates].sort((a, b) => distance(a) - distance(b));
  if (sorted.length <= BOARD_SIZE) return sorted;
  const offset = (refreshNonce * BOARD_SIZE) % sorted.length;
  const near = [...sorted.slice(offset), ...sorted.slice(0, offset)].slice(0, BOARD_SIZE * 2);
  const rng = createRng(hashString(`rivals_${getBoardSeed(player)}_${refreshNonce}`));
  const drawn = new Set(shuffle(rng, near).slice(0, BOARD_SIZE));
  return near.filter((r) => drawn.has(r));
}

/**
 * Matchmaking asynchrone :
 * - Cherche en priorité de vrais joueurs dans [niveau - 2 .. niveau + 3] (hors compte courant).
 * - S'il n'y a pas encore 6 vrais joueurs dans la tranche, complète proprement avec des bots.
 * - Dès qu'il y a assez de vrais joueurs, le tableau est 100 % composé de vrais joueurs.
 * `recent` : noms des derniers adversaires, du plus récent au plus ancien. `reread` : « Nouveaux rivaux » a été cliqué.
 */
export async function fetchMatchmakingOpponents(
  player: Brute,
  refreshNonce = 0,
  { recent = [], reread = false }: { recent?: readonly string[]; reread?: boolean } = {}
): Promise<MatchmakingResult> {
  const minLvl = Math.max(1, player.level - 2);
  const maxLvl = Math.min(75, player.level + 3);

  const realCandidates: OnlineFighterRecord[] = [];
  let online = false;

  const fb = await ensureFirestore();
  if (fb) {
    online = true;
    try {
      const docs = await keepRead(`rivals|${player.level}`, reread ? KEEP.refreshed : KEEP.rivals, () =>
        readRivals(fb.db, player.level, minLvl, maxLvl)
      );
      for (const { id, data } of docs) {
        if (!data.snapshot || (data.id || id) === player.id) continue;
        if (fb.uid && data.ownerUid === fb.uid) continue;
        realCandidates.push(readFighterRecord({ ...data, isRealPlayer: true }, id));
      }
    } catch {
      online = false;
    }
  }

  const chosenReal = pickRealRivals(realCandidates, player, refreshNonce, recent).map(snapshotToBrute);

  // Complète avec des bots si moins de 6 vrais joueurs disponibles dans cette tranche
  const neededBots = Math.max(0, BOARD_SIZE - chosenReal.length);
  const bots =
    neededBots > 0
      ? generateArenaOpponents(player.level, refreshNonce, getBoardSeed(player), recent)
          .slice(0, neededBots)
          .map((bot) => ({ ...bot, onlineElo: bot.elo, isRealPlayer: false }))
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
 * On lit plus large que le top 50 : une copie publiée avant ELO_REV porte encore ses anciens points,
 * ils sont recalculés ici avant le tri.
 */
export async function fetchLeaderboard(
  player: Brute,
  limitCount = 50,
  refreshNonce = 0
): Promise<LeaderboardResult> {
  let online = false;
  const byId = new Map<string, OnlineFighterRecord>();

  const fb = await ensureFirestore();
  if (fb) {
    online = true;
    try {
      const docs = await readLadder(fb.db, refreshNonce ? KEEP.refreshed : KEEP.ladder);
      for (const { id, data } of docs) {
        if (!data.snapshot || data.isRealPlayer === false) continue;
        const rec = readFighterRecord(data, id);
        byId.set(rec.id, rec);
      }
    } catch {
      online = false;
    }
  }

  // Inclure les profils joueurs locaux si hors-ligne (sans bots)
  if (!online) {
    for (const rec of readLocalPool()) {
      if (rec.isRealPlayer) byId.set(rec.id, readFighterRecord(rec, rec.id));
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
          return { ...readFighterRecord(data, snap.id), isRealPlayer: true };
        }
      }
    } catch {
      // fallback local ci-dessous
    }
  }
  const local = readLocalPool().find((r) => r.id === fighterId);
  return local ? readFighterRecord(local, local.id) : null;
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
  damageDealtByAttacker: number;
}): Promise<boolean> {
  const { defender, attacker, attackerWon, damageDealtByAttacker } = params;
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
  maxCount = 20,
  refreshNonce = 0
): Promise<DefenseLogEntry[]> {
  if (!fighterId) return [];
  const byKey = new Map<string, DefenseLogEntry>();

  const fb = await ensureFirestore();
  if (fb) {
    try {
      const docs = await keepRead(`defenses|${fighterId}`, refreshNonce ? KEEP.refreshed : KEEP.defenses, async () => {
        const q = query(collection(fb.db, 'fighters', fighterId, 'defenses'), orderBy('timestamp', 'desc'), limit(maxCount));
        return (await getDocs(q)).docs.map((d) => ({ id: d.id, data: d.data() as Omit<DefenseLogEntry, 'id'> }));
      });
      for (const { id, data } of docs) {
        if (data.attackerName) byKey.set(id, { ...data, id, targetId: fighterId });
      }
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
