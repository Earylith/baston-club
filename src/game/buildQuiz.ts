import { BUILD_LIST, BuildDef } from './builds';
import type { BruteStats } from './types';

/**
 * « Dix points, où les mettez-vous ? » : le petit jeu de l'accueil. À une répartition de dix points entre les cinq
 * caractéristiques, on associe la voie qui lui ressemble le plus.
 */
export type StatKey = keyof BruteStats;
export type Spread = Record<StatKey, number>;

export const QUIZ_POINTS = 10;
export const QUIZ_KEYS: readonly StatKey[] = ['hp', 'strength', 'agility', 'speed', 'intelligence'];

/** Voies qui misent presque tout sur une seule caractéristique. */
const SINGLE = new Set(['arcaniste_elementaliste', 'assassin_vent', 'gladiateur_colosse']);

/** Ce qu'une voie met dans chaque caractéristique, en parts de 1. Ses deux caractéristiques maîtresses pèsent plus lourd. */
function profileOf(b: BuildDef): number[] {
  const core = b.weights.strength + b.weights.agility + b.weights.speed + b.weights.intelligence;
  const raw = QUIZ_KEYS.map((k) => {
    const share = k === 'hp' ? b.hpShare : (b.weights[k as Exclude<StatKey, 'hp'>] / core) * (1 - b.hpShare);
    return share + (b.main[0] === k ? 0.42 : b.main[1] === k ? (SINGLE.has(b.id) ? 0.06 : 0.2) : 0);
  });
  const sum = raw.reduce((a, x) => a + x, 0);
  return raw.map((x) => x / sum);
}

const PROFILES = BUILD_LIST.map((b) => ({ b, p: profileOf(b) }));
/** Une répartition se lit par ses écarts à la moyenne des voies : c'est ce qui la distingue qui compte. */
const MEAN = QUIZ_KEYS.map((_, i) => PROFILES.reduce((a, x) => a + x.p[i], 0) / PROFILES.length);
const toward = (v: number[]): number[] => {
  const d = v.map((x, i) => x - MEAN[i]);
  const n = Math.hypot(...d) || 1;
  return d.map((x) => x / n);
};
const MODELS = PROFILES.map(({ b, p }) => ({ b, d: toward(p) }));

/** La voie qui ressemble le plus à cette répartition. */
export function buildFor(s: Spread): BuildDef {
  const sum = QUIZ_KEYS.reduce((a, k) => a + s[k], 0) || 1;
  const d = toward(QUIZ_KEYS.map((k) => s[k] / sum));
  let best = MODELS[0];
  let top = -Infinity;
  for (const m of MODELS) {
    const fit = m.d.reduce((a, x, i) => a + x * d[i], 0);
    if (fit > top + 1e-9) {
      top = fit;
      best = m;
    }
  }
  return best.b;
}

/** Les voies les plus proches : pour chacune, la répartition qui y mène en déplaçant un point, sinon deux, sinon trois. */
export function neighbours(s: Spread, count = 3): { build: BuildDef; spread: Spread }[] {
  const found = new Map<string, { build: BuildDef; spread: Spread }>();
  const own = buildFor(s).id;
  let front = [s];
  for (let moves = 0; moves < 3 && found.size < count; moves++) {
    const next: Spread[] = [];
    for (const at of front) {
      for (const from of QUIZ_KEYS) {
        if (!at[from]) continue;
        for (const to of QUIZ_KEYS) {
          if (to === from) continue;
          const spread = { ...at, [from]: at[from] - 1, [to]: at[to] + 1 };
          next.push(spread);
          const build = buildFor(spread);
          if (build.id !== own && !found.has(build.id)) found.set(build.id, { build, spread });
        }
      }
    }
    front = next;
  }
  return [...found.values()].slice(0, count);
}
