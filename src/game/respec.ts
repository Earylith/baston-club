import { STARTER_ORIGINS } from './catalog';
import { getBruteCombatClass } from './balance';
import { LEGACY_HP_PER_POINT, LEVEL_UP_TUNING, TrainStat } from './bruteGenerator';
import { buildOf } from './builds';
import { Brute, BruteStats, BuildClassId } from './types';

/**
 * Redistribution des points : le joueur reprend tout ce que ses niveaux et ses séances lui ont donné et
 * le replace comme il veut. Personne ne gagne ni ne perd de points à l'opération.
 */
export type StatPoints = Record<TrainStat, number>;
export const RESPEC_STATS: TrainStat[] = ['hp', 'strength', 'agility', 'speed', 'intelligence'];

/** Ce qu'un combattant de cette classe possède à ce niveau sans aucun point placé. */
export function getStatFloor(classId: BuildClassId, level: number): BruteStats {
  const s = (STARTER_ORIGINS.find((o) => o.id === classId) ?? STARTER_ORIGINS[0]).stats;
  const perLevel = LEVEL_UP_TUNING.baseHp + (LEVEL_UP_TUNING.classHp[classId] ?? 0);
  return { ...s, hp: s.hp + Math.max(0, level - 1) * perLevel };
}

/**
 * Les PV gagnés avant la mise à jour valaient 9 PV par point au lieu de 4. Ces anciens points gardent leur
 * valeur tant qu'ils restent en PV : déplacer un point de Force ne fait donc jamais baisser les PV.
 */
export function splitHpPoints(brute: Brute): { old: number; fresh: number; restOld: number; rest: number } {
  const extra = Math.max(0, brute.stats.hp - getStatFloor(getBruteCombatClass(brute).id, brute.level).hp);
  const oldHp = Math.min(extra, brute.legacyHp ?? 0);
  const old = Math.floor(oldHp / LEGACY_HP_PER_POINT + 1e-6);
  const fresh = Math.floor((extra - oldHp) / LEVEL_UP_TUNING.trainHpPerPoint + 1e-6);
  return {
    old,
    fresh,
    restOld: oldHp - old * LEGACY_HP_PER_POINT,
    rest: extra - oldHp - fresh * LEVEL_UP_TUNING.trainHpPerPoint,
  };
}

/** Points déjà placés, caractéristique par caractéristique. */
export function getSpentPoints(brute: Brute): StatPoints {
  const floor = getStatFloor(getBruteCombatClass(brute).id, brute.level);
  const hp = splitHpPoints(brute);
  return {
    hp: hp.old + hp.fresh,
    strength: Math.max(0, brute.stats.strength - floor.strength),
    agility: Math.max(0, brute.stats.agility - floor.agility),
    speed: Math.max(0, brute.stats.speed - floor.speed),
    intelligence: Math.max(0, (brute.stats.intelligence ?? 0) - floor.intelligence),
  };
}

export const sumPoints = (p: StatPoints): number => RESPEC_STATS.reduce((n, k) => n + p[k], 0);

/** La première redistribution est gratuite, les suivantes coûtent de l'or. */
export function getRespecCost(brute: Brute): number {
  return (brute.respecs ?? 0) === 0 ? 0 : 120 + brute.level * 10;
}

/** Caractéristiques obtenues avec cette répartition. */
export function statsWithPoints(brute: Brute, points: StatPoints): BruteStats {
  const floor = getStatFloor(getBruteCombatClass(brute).id, brute.level);
  const h = splitHpPoints(brute);
  const kept = Math.min(points.hp, h.old);
  return {
    hp: floor.hp + h.restOld + h.rest + kept * LEGACY_HP_PER_POINT + (points.hp - kept) * LEVEL_UP_TUNING.trainHpPerPoint,
    strength: floor.strength + points.strength,
    agility: floor.agility + points.agility,
    speed: floor.speed + points.speed,
    intelligence: floor.intelligence + points.intelligence,
  };
}

/** Répartition conseillée pour une voie : sa part de PV, puis ses caractéristiques selon leurs poids. */
export function suggestPoints(brute: Brute, build: string | undefined, total: number): StatPoints {
  const cls = getBruteCombatClass(brute).id;
  const voie = buildOf(cls, build);
  const floor = getStatFloor(cls, brute.level);
  // Une partie des points vient d'office à chaque niveau, hors PV : la part de PV porte sur le reste.
  const out: StatPoints = { hp: Math.round(total * voie.hpShare * 0.62), strength: 0, agility: 0, speed: 0, intelligence: 0 };
  for (let left = total - out.hp; left > 0; left--) {
    const k = (['strength', 'agility', 'speed', 'intelligence'] as const)
      .slice()
      .sort((a, b) => (floor[a] + out[a]) / voie.weights[a] - (floor[b] + out[b]) / voie.weights[b])[0];
    out[k]++;
  }
  return out;
}

/** Applique la répartition : refusée si elle dépasse les points du combattant ou si l'or manque. */
export function applyRespec(brute: Brute, points: StatPoints): Brute | null {
  const total = sumPoints(getSpentPoints(brute));
  const cost = getRespecCost(brute);
  if (RESPEC_STATS.some((k) => !Number.isInteger(points[k]) || points[k] < 0)) return null;
  if (sumPoints(points) !== total || brute.gold < cost) return null;
  return {
    ...brute,
    gold: brute.gold - cost,
    stats: statsWithPoints(brute, points),
    legacyHp: brute.legacyHp ? Math.min(points.hp, splitHpPoints(brute).old) * LEGACY_HP_PER_POINT + splitHpPoints(brute).restOld || undefined : undefined,
    respecs: (brute.respecs ?? 0) + 1,
  };
}
