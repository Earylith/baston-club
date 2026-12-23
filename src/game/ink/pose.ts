// Poses transmises par les écrans et le moteur de combat au dessin.
import type { BuildClassId, EnchantId, GearId, GemId } from '../types';

export interface GearCraftVisuals {
  gems?: Partial<Record<GearId, GemId>>;
  enchants?: Partial<Record<GearId, EnchantId>>;
}

export type FighterExpression = 'idle' | 'fierce' | 'hurt' | 'dodge' | 'victory' | 'ko';

export interface FighterPose {
  x: number;
  y: number;
  facing: 1 | -1;
  scaleX: number;
  scaleY: number;
  bodyLean: number;
  walkCycle: number;
  armSwing: number;
  offArmAngle: number;
  breath: number;
  expression: FighterExpression;
  hitFlash: number;
  furieAura: number;
  netted: boolean;
  guardActive?: boolean;
  burning?: boolean;
  bleeding?: boolean;
  poisoned?: boolean;
  frozen?: boolean;
  venomCoated?: boolean;
  stunned?: boolean;
  classId?: BuildClassId;
  classCharges?: number;
  hunterMarks?: number;
  manaShieldHp?: number;
  koAngle: number;
  capeWave: number;
  /** action en cours (type d'événement de combat) et sa progression 0..1 */
  act?: string;
  actP?: number;
  /** rang du coup dans un enchaînement (varie le geste) */
  actVar?: number;
  /** varie le geste d'un tour à l'autre, et l'amplifie sur un coup critique */
  actSeed?: number;
  actBig?: boolean;
  /** réaction au dernier coup reçu, et l'instant (horloge du souffle) où elle a commencé */
  react?: 'hit' | 'block' | 'dodge';
  reactAt?: number;
  /** violence du coup reçu (0 à 1) et tirage de la réaction */
  reactK?: number;
  reactSeed?: number;
  /** roussi par le feu ou la foudre depuis cet instant (horloge du souffle) */
  sootAt?: number;
  /** laisse une image fantôme de cette couleur au prochain dessin */
  ghost?: string | null;
}

export interface PetPose {
  x: number;
  y: number;
  facing: 1 | -1;
  scaleX: number;
  scaleY: number;
  runCycle: number;
  biteOpen: number;
  hitFlash: number;
  /** présence : 1 = debout, 0 = hors de combat depuis longtemps */
  koAlpha: number;
  /** horloge de l'animation, en secondes (à défaut, l'heure réelle) */
  t?: number;
  /** chute au sol, de 0 (debout) à 1 (couché) */
  ko?: number;
  /** attaque en cours : progression 0..1 (approche, bond, morsure, retour) */
  act?: number;
  /** niveau d'évolution, de 0 à 3 : l'animal grandit et s'équipe */
  stage?: number;
  /** gémissement après un coup reçu, de 1 à 0 */
  hurt?: number;
  /** hurlement de victoire */
  howl?: boolean;
  /** laisse une image fantôme de cette couleur au prochain dessin */
  ghost?: string | null;
}
