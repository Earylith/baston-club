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
  /** réaction au dernier coup reçu, et l'instant (horloge du souffle) où elle a commencé */
  react?: 'hit' | 'block' | 'dodge';
  reactAt?: number;
  /** roussi par le feu ou la foudre depuis cet instant (horloge du souffle) */
  sootAt?: number;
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
  koAlpha: number;
}
