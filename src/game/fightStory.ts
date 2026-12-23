import type { CombatEvent } from './types';

/** Un instant du combat : les PV restants de chaque camp, en % de leur maximum. */
export interface FightPoint {
  left: number;
  right: number;
}

/** À partir de quand un combat mérite d'être raconté. */
export const STORY = {
  /** le vainqueur finit sous ce reste de PV : gagné de justesse */
  narrow: 15,
  /** il en garde au moins autant : écrasant */
  crushing: 70,
  /** il a eu au moins ce retard, en points de PV, avant de gagner : retournement */
  comeback: 30,
  /** sous ce reste de PV, un combattant ne tient plus qu'à un fil */
  brink: 20,
} as const;

export const hpPct = (hp: number, max: number) => Math.max(0, Math.min(100, Math.round((hp / Math.max(1, max)) * 100)));

/** Le film du combat : un point à chaque fois que les PV de l'un ou de l'autre changent. */
export function fightFilm(
  events: readonly Pick<CombatEvent, 'leftHpAfter' | 'rightHpAfter'>[],
  leftMax: number,
  rightMax: number
): FightPoint[] {
  const film: FightPoint[] = [{ left: 100, right: 100 }];
  for (const e of events) {
    const point = { left: hpPct(e.leftHpAfter, leftMax), right: hpPct(e.rightHpAfter, rightMax) };
    const last = film[film.length - 1];
    if (point.left !== last.left || point.right !== last.right) film.push(point);
  }
  return film;
}

/** Le moment où un camp avait le plus de retard. */
function worstMoment(film: readonly FightPoint[], side: 'left' | 'right'): { behind: number; at: FightPoint } {
  const other = side === 'left' ? 'right' : 'left';
  let worst = { behind: 0, at: film[0] ?? { left: 100, right: 100 } };
  for (const p of film) if (p[other] - p[side] > worst.behind) worst = { behind: p[other] - p[side], at: p };
  return worst;
}

export type FightMood = 'narrow' | 'comeback' | 'crushing' | 'plain';
export interface FightTale {
  mood: FightMood;
  title: string;
  line: string;
}

/** Raconte le combat au joueur, à gauche : un titre, et le chiffre qui le résume. */
export function tellFight(film: readonly FightPoint[], won: boolean, foe: string, turns: number): FightTale {
  const winner = won ? 'left' : 'right';
  const end = film[film.length - 1] ?? { left: 0, right: 0 };
  const kept = Math.max(1, end[winner]);
  const { behind, at } = worstMoment(film, winner);
  const mood: FightMood =
    behind >= STORY.comeback ? 'comeback' : kept < STORY.narrow ? 'narrow' : kept > STORY.crushing ? 'crushing' : 'plain';
  const inTurns = `en ${turns} tour${turns > 1 ? 's' : ''}`;
  if (won) {
    if (mood === 'comeback')
      return { mood, title: 'Victoire renversante !', line: `Vous étiez à ${at.left} % de vos PV, ${foe} à ${at.right} %.` };
    if (mood === 'narrow') return { mood, title: 'Victoire arrachée !', line: `Il ne vous restait que ${kept} % de vos PV.` };
    if (mood === 'crushing') return { mood, title: 'Victoire écrasante !', line: `${foe} tombe ${inTurns}. Il vous reste ${kept} % de vos PV.` };
    return { mood, title: 'Victoire !', line: `${foe} tombe ${inTurns}. Il vous reste ${kept} % de vos PV.` };
  }
  if (mood === 'comeback')
    return { mood, title: 'La victoire vous échappe', line: `${foe} était à ${at.right} % de ses PV, vous à ${at.left} %.` };
  if (mood === 'narrow') return { mood, title: 'Si près du but !', line: `Il ne restait que ${kept} % de ses PV à ${foe}.` };
  if (mood === 'crushing') return { mood, title: 'Défaite nette', line: `${foe} l’emporte ${inTurns} et garde ${kept} % de ses PV.` };
  return { mood, title: 'Défaite', line: `${foe} l’emporte ${inTurns} et garde ${kept} % de ses PV.` };
}
