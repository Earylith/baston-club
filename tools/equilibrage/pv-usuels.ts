// Les PV d'un combattant ordinaire de chaque classe, équipement compris : le repère de la résistance et des états.
//   npx tsx tools/equilibrage/pv-usuels.ts [ecrire]      (met à jour USUAL_HP_CURVE dans balance.ts)
import { readFileSync, writeFileSync } from 'node:fs';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CLASS_TOUGHNESS_LEVELS } from '../../src/game/balance';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const N = 200;
const lignes = CLASSES.map((c) => {
  const pv = CLASS_TOUGHNESS_LEVELS.map((n) => {
    let total = 0;
    for (let k = 0; k < N; k += 2) {
      const s = new CombatSession(generateRivalBrute(`Pv${k}`, n, 500 + k, c, undefined, 1), generateRivalBrute(`Pv${k + 1}`, n, 501 + k, c, undefined, 1), 'colosseum', k);
      total += s.left.maxHp + s.right.maxHp;
    }
    return Math.round(total / N);
  });
  return `  ${c}: [${pv.join(', ')}],`;
});
console.log(lignes.join('\n'));
if (process.argv[2] === 'ecrire') {
  const F = 'src/game/balance.ts';
  const src = readFileSync(F, 'utf8');
  const debut = src.indexOf('{', src.indexOf('export const USUAL_HP_CURVE')) + 1, fin = src.indexOf('\n};', debut);
  if (debut < 1 || fin < 0) throw new Error('USUAL_HP_CURVE introuvable');
  writeFileSync(F, `${src.slice(0, debut)}\n${lignes.join('\n')}${src.slice(fin)}`);
  console.log('balance.ts mis à jour');
}
