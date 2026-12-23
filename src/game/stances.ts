import type { CombatStance } from './types';

/**
 * Postures de combat, avec la même règle pour tous : en Offensive on donne et on reçoit 20 % de dégâts en plus,
 * en Défensive 20 % de moins. Gardée tout le combat, aucune ne vaut mieux qu'une autre : c'est le moment qui compte.
 * Une posture tient d'un de ses tours au suivant ; on ne frappe pas en Offensive pour encaisser en Défensive.
 */
export const STANCES: Record<CombatStance, { dealt: number; taken: number; postureRegen: number }> = {
  balanced: { dealt: 1, taken: 1, postureRegen: 8 },
  aggressive: { dealt: 1.2, taken: 1.2, postureRegen: 8 },
  defensive: { dealt: 0.8, taken: 0.8, postureRegen: 14 },
};

/** Ce qui décide de la posture d'un camp : un choix du joueur, ou le combattant lui-même (« ia »). */
export type Conduct = CombatStance | 'ia';

/**
 * Ce que pèse une action, en coups d'arme ordinaires : le combattant qui décide seul compare ce qu'il s'apprête
 * à donner à ce qu'il risque de recevoir.
 */
export const ACTION_WEIGHT = {
  strike: 1,
  heavy: 1.3,
  spell: 1.35,
  special: 1.8,
  furie: 2.6,
  /** garde, soin, bouclier, feinte : rien à donner ce tour-ci */
  none: 0,
} as const;
/** Il ne sort de l'Équilibrée que si l'écart en vaut la peine. */
export const STANCE_MARGIN = 1.25;
