// Équipement porté : armures, épaulières, gants, amulettes, boucliers.
// Chaque pièce du catalogue a sa matière et son détail ; les pièces inconnues prennent leur famille.
import { GEAR } from '../catalog';
import type { EquippedGear, GearId, OffhandKind } from '../types';

/** Ce que tient la main gauche (bouclier, grimoire, carquois, dague, trophée). */
export function offhandOf(id: GearId | null | undefined): OffhandKind | null {
  if (!id) return null;
  return GEAR[id]?.offhand ?? 'shield';
}
/** L’équipement tel qu’il se dessine : modèles résolus ; l’emplacement « bouclier » ne garde que bouclier et grimoire. */
export function drawnGear(g: EquippedGear | undefined): { gear: EquippedGear; offhand: OffhandKind | null; offhandId: GearId | null } {
  const src = g ?? {};
  const off = offhandOf(src.shield);
  const shield = off === 'shield' || off === 'focus' ? src.shield ?? null : null;
  return {
    gear: { helm: src.helm ?? null, shoulders: src.shoulders ?? null, armor: src.armor ?? null, gloves: src.gloves ?? null, amulet: src.amulet ?? null, shield },
    offhand: off,
    offhandId: src.shield ?? null,
  };
}