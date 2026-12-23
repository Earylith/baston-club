import { computePowerRating } from './balance';
import { Brute, RematchWinLock } from './types';

/** Nombre maximum de victoires autorisées contre le même adversaire avant double évolution (anti-farm). */
export const MAX_WINS_PER_OPPONENT = 2;

export function getOpponentLockKey(
  opponent: Pick<Brute, 'id' | 'name' | 'isRealPlayer' | 'bossId'>
): string {
  if (opponent.isRealPlayer) return `p_${opponent.id}`;
  // chaque bot a son propre identifiant : un homonyme tiré plus tard est un autre combattant
  return `b_${opponent.id}`;
}

export interface RematchLockStatus {
  locked: boolean;
  wins: number;
  remaining: number;
  reason?: string;
}

/**
 * Vérifie si le joueur peut encore affronter cet adversaire (bot ou vrai joueur).
 * Après 2 victoires, impossible de relancer tant que le joueur ET l'adversaire n'ont pas évolué.
 */
export function getRematchLockStatus(player: Brute, opponent: Brute): RematchLockStatus {
  if (opponent.bossId) {
    return { locked: false, wins: 0, remaining: MAX_WINS_PER_OPPONENT };
  }
  const key = getOpponentLockKey(opponent);
  const lock = player.rematchWinLocks?.[key];
  if (!lock) {
    return { locked: false, wins: 0, remaining: MAX_WINS_PER_OPPONENT };
  }

  const oppPower = computePowerRating(opponent);
  const playerEvolved = player.level > lock.playerLevel;
  const opponentEvolved =
    opponent.level > lock.opponentLevel || oppPower > lock.opponentPower;

  if (playerEvolved && opponentEvolved) {
    return { locked: false, wins: 0, remaining: MAX_WINS_PER_OPPONENT };
  }

  if (lock.wins >= MAX_WINS_PER_OPPONENT) {
    const reason =
      !playerEvolved && !opponentEvolved
        ? '2 victoires max · évoluez tous les deux'
        : !playerEvolved
        ? '2 victoires max · montez de niveau'
        : '2 victoires max · adversaire inchangé';
    return { locked: true, wins: lock.wins, remaining: 0, reason };
  }

  return {
    locked: false,
    wins: lock.wins,
    remaining: Math.max(0, MAX_WINS_PER_OPPONENT - lock.wins),
  };
}

export function canFightOpponent(player: Brute, opponent: Brute): boolean {
  return !getRematchLockStatus(player, opponent).locked;
}

/**
 * Enregistre une victoire contre un adversaire (bot ou vrai joueur) pour le verrou anti-farm.
 * Les défaites n'incrémentent pas le compteur : on peut toujours retenter sa chance !
 */
export function recordOpponentWin(player: Brute, opponent: Brute): Brute {
  if (opponent.bossId) return player;
  const key = getOpponentLockKey(opponent);
  const prev = player.rematchWinLocks?.[key];
  const oppPower = computePowerRating(opponent);

  const bothEvolved =
    prev != null &&
    player.level > prev.playerLevel &&
    (opponent.level > prev.opponentLevel || oppPower > prev.opponentPower);

  const nextLock: RematchWinLock = bothEvolved
    ? {
        wins: 1,
        playerLevel: player.level,
        opponentLevel: opponent.level,
        opponentPower: oppPower,
        updatedAt: Date.now(),
      }
    : {
        wins: (prev?.wins ?? 0) + 1,
        playerLevel: Math.max(prev?.playerLevel ?? 0, player.level),
        opponentLevel: Math.max(prev?.opponentLevel ?? 0, opponent.level),
        opponentPower: Math.max(prev?.opponentPower ?? 0, oppPower),
        updatedAt: Date.now(),
      };

  const existing = { ...(player.rematchWinLocks ?? {}), [key]: nextLock };
  const keys = Object.keys(existing);
  if (keys.length > 100) {
    keys
      .sort((a, b) => (existing[a].updatedAt ?? 0) - (existing[b].updatedAt ?? 0))
      .slice(0, keys.length - 100)
      .forEach((oldKey) => {
        delete existing[oldKey];
      });
  }

  return {
    ...player,
    rematchWinLocks: existing,
  };
}
