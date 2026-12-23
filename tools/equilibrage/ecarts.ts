// Ce que vaut un écart de niveau et de soin entre deux combattants.   npx tsx tools/equilibrage/ecarts.ts <niveau> [combats]
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';
const CL: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const n = Number(process.argv[2] ?? 30), N = Number(process.argv[3] ?? 500);
const taux = (dn: number, sa: number, sb: number) => {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const a = generateRivalBrute(`Ea${k}`, n, 100 + k, CL[k % 5], undefined, sa as 0), b = generateRivalBrute(`Eb${k}`, Math.max(1, Math.min(75, n + dn)), 5000 + k, CL[Math.floor(k / 5) % 5], undefined, sb as 0);
    const inv = k % 2 === 1; const s = new CombatSession(inv ? b : a, inv ? a : b, 'colosseum', 17 * k + dn * 7919 + 3); s.runToCompletion(); if ((s.winner === 'left') !== inv) w++;
  }
  return Math.round((100 * w) / N);
};
console.log(`niv ${String(n).padEnd(3)} contre un rival  ${[-5, -3, -2, -1, 0, 1, 2, 3, 5].map((d) => `${d > 0 ? '+' : ''}${d} : ${String(taux(d, 1, 1)).padStart(2)} %`).join('   ')}   | soin 1 contre 0 : ${taux(0, 1, 0)} %   contre 2 : ${taux(0, 1, 2)} %   2 contre 0 : ${taux(0, 2, 0)} %`);
