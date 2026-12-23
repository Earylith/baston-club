import { scalingList } from './attributes';
import type { BuildDef } from './builds';
import type { BruteStats, GearDef, WeaponDef } from './types';

/**
 * Cet objet va-t-il à cette voie ? Sert au filtre « Pour ma voie » et aux repères de la Boutique et de
 * l'Atelier. C'est un conseil, jamais une interdiction.
 */
export function weaponFitsBuild(w: WeaponDef, voie: BuildDef): boolean {
  if (w.build) return w.build === voie.id;
  return voie.standard || voie.main.includes(scalingList(w)[0]?.stat);
}

const CORE: (keyof BruteStats)[] = ['strength', 'agility', 'speed', 'intelligence'];

export function gearFitsBuild(g: GearDef, voie: BuildDef): boolean {
  if (g.theme) return voie.sets.includes(g.theme);
  if (g.unique) return Object.keys(g.props ?? {}).some((p) => (voie.props as string[]).includes(p));
  if (voie.standard) return true;
  const best = CORE.slice().sort((a, b) => (g.statBonuses[b] ?? 0) - (g.statBonuses[a] ?? 0))[0];
  return voie.main.includes(best);
}
