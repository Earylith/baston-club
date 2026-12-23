/**
 * Quelle partie afficher quand un joueur se connecte ?
 *
 * Règle : la partie d'un compte ne contient que SES personnages. Avant, l'appareil gardait une seule
 * partie sans propriétaire : en changeant de compte Google, les personnages du premier compte restaient
 * affichés, puis étaient enregistrés par-dessus ceux du second.
 *
 * Tout ce fichier est du calcul pur (testé dans accountSave.test.ts) ; les échanges avec le serveur
 * sont dans cloudSave.ts et l'enchaînement dans useAccountSync.ts.
 */
import { CharacterSlot, MAX_ROSTER_SLOTS, SaveData, syncActiveSlot } from './storage';

/** Réponse du compte en ligne. « error » (réseau) n'est jamais pris pour un compte vide. */
export type CloudSaveResult =
  | { status: 'found'; save: SaveData; updatedAt: number }
  | { status: 'absent' }
  | { status: 'error' };

export type AccountOpening =
  | {
      status: 'ready';
      save: SaveData;
      /** version du compte en ligne dont on part (0 : rien en ligne) */
      cloudRev: number;
      /**
       * Ce que devient la partie jouée sans compte sur cet appareil :
       * « keep » on n'y touche pas, « clear » elle est passée dans le compte,
       * sinon ce qu'il en reste (les personnages d'un autre compte n'entrent pas dans celui-ci).
       */
      guest: 'keep' | 'clear' | SaveData;
    }
  | { status: 'empty' }
  | { status: 'unreachable'; save: SaveData | null };

const fightsOf = (slot: CharacterSlot) => (slot.brute.wins ?? 0) + (slot.brute.losses ?? 0);
const lastTouch = (save: SaveData) => Math.max(0, ...Object.values(save.touchedAt ?? {}));

/** Deux copies du même personnage : on garde celle qui a le plus joué, puis la plus haute, puis la plus récente. */
function pickSlot(a: CharacterSlot, touchedA: number, b: CharacterSlot, touchedB: number): CharacterSlot {
  const fights = fightsOf(a) - fightsOf(b);
  if (fights !== 0) return fights > 0 ? a : b;
  if (a.brute.level !== b.brute.level) return a.brute.level > b.brute.level ? a : b;
  return touchedA > touchedB ? a : b;
}

/** Remet une liste de personnages dans une partie (personnage actif compris). */
export function withRoster(base: SaveData, roster: CharacterSlot[], activeId?: string): SaveData {
  const active = roster.find((s) => s.id === activeId) ?? roster.find((s) => s.id === base.activeCharacterId) ?? roster[0];
  return {
    ...base,
    roster,
    activeCharacterId: active.id,
    player: active.brute,
    history: active.history,
    questProgress: active.questProgress,
    dailyChest: active.dailyChest,
    minigameStats: active.minigameStats,
    fureur: active.fureur,
  };
}

/**
 * Rassemble deux copies de la MÊME partie : cet appareil et le compte en ligne.
 * Un personnage présent d'un seul côté est gardé, sauf si le joueur l'a supprimé.
 */
export function mergeSaves(device: SaveData, cloud: SaveData): SaveData {
  const a = syncActiveSlot(device);
  const b = syncActiveSlot(cloud);
  const deleted = new Set([...(a.deletedIds ?? []), ...(b.deletedIds ?? [])]);
  const newest = lastTouch(a) > lastTouch(b) ? a : b;
  const older = newest === a ? b : a;
  const touched = (save: SaveData, id: string) => save.touchedAt?.[id] ?? 0;

  const kept: CharacterSlot[] = [];
  for (const slot of [...newest.roster, ...older.roster]) {
    if (deleted.has(slot.id) || kept.some((k) => k.id === slot.id)) continue;
    const inA = a.roster.find((s) => s.id === slot.id);
    const inB = b.roster.find((s) => s.id === slot.id);
    kept.push(inA && inB ? pickSlot(inA, touched(a, slot.id), inB, touched(b, slot.id)) : slot);
  }
  // Jamais vide : si tout est marqué supprimé, la copie la plus récente fait foi.
  const roster = (kept.length > 0 ? kept : newest.roster)
    .slice()
    .sort((x, y) => fightsOf(y) - fightsOf(x))
    .slice(0, MAX_ROSTER_SLOTS)
    .sort((x, y) => kept.indexOf(x) - kept.indexOf(y));

  const merged = withRoster(newest, roster, newest.activeCharacterId);
  const ids = new Set(roster.map((s) => s.id));
  const touchedAt: Record<string, number> = {};
  for (const id of ids) {
    const at = Math.max(touched(a, id), touched(b, id));
    if (at > 0) touchedAt[id] = at;
  }
  return {
    ...merged,
    // les réglages de cet appareil restent ceux de l'appareil
    muted: a.muted,
    musicMuted: a.musicMuted,
    combatMode: a.combatMode,
    speedMultiplier: a.speedMultiplier,
    selectedArena: a.selectedArena,
    touchedAt,
    deletedIds: [...deleted].filter((id) => !ids.has(id)).slice(-40),
  };
}

/** Vrai si les deux parties ont un personnage en commun : c'est alors la même partie. */
export function sharesCharacter(loose: SaveData, account: SaveData): boolean {
  const known = new Set([...account.roster.map((s) => s.id), ...(account.deletedIds ?? [])]);
  return loose.roster.some((s) => known.has(s.id));
}

/** Vrai si les deux copies racontent la même progression (rien à renvoyer en ligne). */
export function sameProgress(a: SaveData, b: SaveData): boolean {
  if (a.roster.length !== b.roster.length || a.activeCharacterId !== b.activeCharacterId) return false;
  return a.roster.every((slot) => {
    const other = b.roster.find((s) => s.id === slot.id);
    return (
      !!other &&
      fightsOf(slot) === fightsOf(other) &&
      slot.brute.level === other.brute.level &&
      slot.brute.xp === other.brute.xp &&
      slot.brute.gold === other.brute.gold &&
      (slot.brute.shards ?? 0) === (other.brute.shards ?? 0) &&
      (a.touchedAt?.[slot.id] ?? 0) === (b.touchedAt?.[slot.id] ?? 0)
    );
  });
}

/**
 * Décide de la partie à afficher pour le compte `uid`.
 * - `device` : la copie de CE compte gardée sur l'appareil ;
 * - `loose` : la partie de l'appareil qui n'appartient à aucun compte (jouée sans compte, ou enregistrée
 *   avant que les parties aient un propriétaire) ;
 * - `owners` : à quel compte appartient chaque personnage de `loose` d'après le classement en ligne
 *   (null : le serveur n'a pas répondu).
 */
export function openAccount(input: {
  uid: string;
  device: SaveData | null;
  loose: SaveData | null;
  cloud: CloudSaveResult;
  owners: ReadonlyMap<string, string> | null;
}): AccountOpening {
  const { uid, device, loose, cloud, owners } = input;
  const own = (save: SaveData): SaveData => ({ ...save, ownerUid: uid, onboarded: true });
  /** Sépare la partie sans compte : ce qui revient à ce compte, et ce qui reste de côté. */
  const split = (save: SaveData, mine: (slot: CharacterSlot) => boolean) => {
    const synced = syncActiveSlot(save);
    const taken = synced.roster.filter(mine);
    const left = synced.roster.filter((s) => !taken.includes(s));
    const guest: 'keep' | 'clear' | SaveData =
      taken.length === 0 ? 'keep' : left.length === 0 ? 'clear' : withRoster(synced, left);
    return { taken: taken.length > 0 ? withRoster(synced, taken) : null, guest };
  };
  const freeOrMine = (slot: CharacterSlot) => {
    const owner = owners?.get(slot.id);
    return owners !== null && (!owner || owner === uid);
  };

  if (cloud.status === 'error') return { status: 'unreachable', save: device ? own(device) : null };

  if (cloud.status === 'found') {
    let save = device ? mergeSaves(device, cloud.save) : cloud.save;
    // Une partie d'avant les propriétaires : si elle partage un personnage avec ce compte, c'est la sienne.
    if (loose && sharesCharacter(loose, save)) {
      const known = new Set([...save.roster.map((s) => s.id), ...(save.deletedIds ?? [])]);
      const { taken, guest } = split(loose, (s) => known.has(s.id) || freeOrMine(s));
      if (taken) save = mergeSaves(taken, save);
      return { status: 'ready', save: own(save), cloudRev: cloud.updatedAt, guest };
    }
    return { status: 'ready', save: own(save), cloudRev: cloud.updatedAt, guest: 'keep' };
  }

  // Rien en ligne : la copie de l'appareil, sinon le combattant joué sans compte rejoint ce nouveau compte.
  if (device) return { status: 'ready', save: own(device), cloudRev: 0, guest: 'keep' };
  if (loose) {
    if (!owners) return { status: 'unreachable', save: null };
    const { taken, guest } = split(loose, freeOrMine);
    if (taken) return { status: 'ready', save: own(taken), cloudRev: 0, guest };
  }
  return { status: 'empty' };
}
