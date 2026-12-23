import type { CombatStance } from './types';

/**
 * Habitudes des combattants qui décident seuls : les adversaires, et le joueur en mode Auto. Mêmes réglages des deux
 * côtés. Sans posture imposée, un combattant suit « balanced » ; une posture imposée par le joueur change aussi la conduite.
 */
export interface Habits {
  /** lancer le spécial de classe dès qu'il est chargé */
  special: number;
  /** ce que pèse à ses yeux ce qu'une action prend à l'adversaire, puis ce qu'elle lui épargne à lui */
  give: number;
  save: number;
  /** ce que pèsent, en plus, le coup lourd et la garde */
  heavy: number;
  guard: number;
}

export const HABITS: Record<CombatStance, Habits> = {
  balanced: { special: 0.9, give: 1, save: 1, heavy: 1, guard: 1 },
  aggressive: { special: 0.95, give: 1.3, save: 0.6, heavy: 1.2, guard: 0.3 },
  defensive: { special: 0.9, give: 1, save: 1.15, heavy: 0.8, guard: 1.5 },
};

/**
 * Jugement des combattants qui décident seuls. Un combat est une course : chaque action possible est comptée en coups
 * d'avance, qu'elle les prenne à l'adversaire (dégâts, états) ou les lui fasse perdre (tour volé, soin, bouclier).
 * L'action est ensuite tirée au sort selon sa valeur : la meilleure sort le plus souvent, pas toujours.
 */
export const JUDGEMENT = {
  /** plus il est grand, plus la meilleure action l'emporte */
  focus: 8,
  /** ce que coûte, en coups d'arme, de vider toute sa réserve de mana ou d'énergie */
  reserve: 0.25,
  /** ce que vaut de coucher l'adversaire sur ce coup */
  finish: 3,
  /** ce que valent de plus les soins et les protections quand le prochain coup reçu peut être le dernier */
  danger: 1.4,
  /** ce que vaut un tour ordinaire, jauges et effets compris, par rapport aux seuls dégâts */
  turn: 1.3,
  /** valeur d'une charge de classe et d'une jauge de Furie pleine */
  charge: 0.15,
  furie: 1.6,
} as const;
