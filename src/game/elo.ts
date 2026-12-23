/**
 * Classement ELO de l'arène (voir EQUILIBRAGE.md, partie « Classement »).
 *
 * Principe : un adversaire vaut un nombre de points fixé par SON niveau (et, pour un vrai joueur, par
 * son bilan), jamais par les points de celui qui l'attaque. Avant, les doublures suivaient les points
 * du joueur : chaque victoire rapportait autant à 1 000 qu'à 1 700, et on touchait Diamant en 80 combats.
 */

export const DEFAULT_ELO = 1000;
export const MIN_ELO = 600;
export const MAX_ELO = 4500;

/**
 * Version du calcul. Un classement gagné avant cette version est recalculé une fois
 * (sauvegarde au chargement, copies en ligne à la lecture).
 */
export const ELO_REV = 2;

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

/** Points d'un combattant moyen (une victoire sur deux) à chaque niveau. Entre deux repères : en ligne droite. */
const LEVEL_ELO: readonly (readonly [level: number, elo: number])[] = [
  [1, 950],
  [5, 980],
  [10, 1040],
  [15, 1115],
  [20, 1195],
  [25, 1280],
  [30, 1370],
  [35, 1460],
  [40, 1550],
  [45, 1640],
  [50, 1730],
  [55, 1820],
  [60, 1905],
  [65, 1985],
  [70, 2060],
  [75, 2130],
];

export const ELO_TUNING = {
  /** points en jeu à chaque combat : moins on est haut, plus on bouge */
  kLow: 24,
  kMid: 20,
  kHigh: 16,
  midFrom: 1550,
  highFrom: 1800,
  /** l'attaquant choisit son adversaire et joue la main : il part un peu favori */
  attackerEdge: 60,
  /** un adversaire ne compte jamais pour beaucoup moins, ni beaucoup plus, que son niveau */
  formMin: -150,
  formMax: 250,
  /** écart au hasard des doublures autour des points de leur niveau */
  botSpread: 40,
  /** écart d'une doublure peu soigneuse, ordinaire, appliquée */
  careElo: [-125, 50, 105] as readonly number[],
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Points attendus d'un combattant moyen de ce niveau. */
export function getExpectedEloForLevel(level: number): number {
  const lv = clamp(Number.isFinite(level) ? level : 1, 1, 75);
  for (let i = 1; i < LEVEL_ELO.length; i++) {
    const [hiLv, hiElo] = LEVEL_ELO[i];
    if (lv > hiLv) continue;
    const [loLv, loElo] = LEVEL_ELO[i - 1];
    return Math.round(loElo + ((hiElo - loElo) * (lv - loLv)) / (hiLv - loLv));
  }
  return LEVEL_ELO[LEVEL_ELO.length - 1][1];
}

/**
 * Le soin qu'un adversaire de l'Arène met à s'équiper, comme dans une vraie population de joueurs (bruteGenerator.ts).
 * 0 : il porte ce qu'il trouve, ni gemme ni rune, la forge en retard d'un cran, pas d'ensemble.
 * 1 : un joueur ordinaire, la moitié des gemmes et des runes.
 * 2 : un joueur appliqué, tout ce que son niveau permet (aussi le soin des champions et des outils de mesure).
 */
export type Care = 0 | 1 | 2;

/**
 * Ce que vaut ce soin, en points, mesuré en combat (tools/equilibrage/soin.ts). La moyenne d'un tableau
 * de l'Arène reste celle du niveau. Au début, tout le monde porte à peu près la même chose : l'écart
 * s'ouvre du niveau 5 au niveau 25.
 */
export function getCareElo(level: number, care: Care): number {
  const [careless, ordinary, careful] = ELO_TUNING.careElo;
  return Math.round([careless, ordinary, careful][care] * clamp((level - 5) / 20, 0, 1));
}

/** Points d'une doublure : ceux de son niveau et de son soin, à quelques dizaines près (toujours les mêmes pour elle). */
export function getBotElo(level: number, seed = 0, care?: Care): number {
  const spread = ELO_TUNING.botSpread;
  return (
    getExpectedEloForLevel(level) +
    (care === undefined ? 0 : getCareElo(level, care)) +
    ((Math.abs(Math.trunc(seed)) % (spread * 2 + 1)) - spread)
  );
}

/** Ce qu'un adversaire vaut dans le calcul : ses points, ramenés autour de ceux de son niveau. */
export function getRatedOpponentElo(opponentElo: number, opponentLevel?: number): number {
  if (opponentLevel === undefined) return opponentElo;
  const base = getExpectedEloForLevel(opponentLevel);
  return clamp(opponentElo, base + ELO_TUNING.formMin, base + ELO_TUNING.formMax);
}

/** Points gagnés ou perdus par celui qui attaque. */
export function computeEloDelta(
  playerElo: number,
  opponentElo: number,
  won: boolean,
  opponentLevel?: number
): number {
  const k =
    playerElo >= ELO_TUNING.highFrom
      ? ELO_TUNING.kHigh
      : playerElo >= ELO_TUNING.midFrom
      ? ELO_TUNING.kMid
      : ELO_TUNING.kLow;
  const rated = getRatedOpponentElo(opponentElo, opponentLevel);
  const expected = 1 / (1 + Math.pow(10, (rated - playerElo - ELO_TUNING.attackerEdge) / 400));
  const raw = Math.round(k * ((won ? 1 : 0) - expected));
  return won ? Math.max(1, raw) : Math.min(-1, raw);
}

export function applyEloDelta(currentElo: number, delta: number): number {
  return Math.max(MIN_ELO, Math.min(MAX_ELO, Math.round(currentElo + delta)));
}

/**
 * Classement refait à partir du niveau et du bilan, pour des points gagnés avec l'ancien calcul.
 * Personne n'en gagne au passage : on garde le plus petit des deux.
 */
export function recalibrateElo(f: { elo?: number; level: number; wins: number; losses: number }): number {
  const old = typeof f.elo === 'number' && Number.isFinite(f.elo) ? f.elo : DEFAULT_ELO;
  const wins = Math.max(0, f.wins || 0);
  const losses = Math.max(0, f.losses || 0);
  const trust = Math.min(1, (wins + losses) / 40);
  const form = clamp(
    400 * Math.log10((wins + 5) / (losses + 5)) - ELO_TUNING.attackerEdge * trust,
    ELO_TUNING.formMin,
    ELO_TUNING.formMax
  );
  const fair = Math.max(DEFAULT_ELO, getExpectedEloForLevel(f.level)) + form * trust;
  return applyEloDelta(Math.min(old, Math.round(fair)), 0);
}

/** Points d'une copie en ligne : recalculés si elle a été publiée avant ELO_REV. */
export function readOnlineElo(rec: {
  elo?: number;
  eloRev?: number;
  level: number;
  wins: number;
  losses: number;
}): number {
  if ((rec.eloRev ?? 1) >= ELO_REV) return typeof rec.elo === 'number' ? rec.elo : DEFAULT_ELO;
  return recalibrateElo(rec);
}
