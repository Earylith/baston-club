// Tournoi entre classes (rivaux du générateur) autour du niveau 10 : node … rr10.ts [niveaux]
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';
const ids: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const levels = (process.argv[2] ?? '6,8,10,12,15,20,30,40').split(',').map(Number);
const POOL = 24, FIGHTS = 200;
for (const level of levels) {
  const pools = Object.fromEntries(ids.map((id) => [id, Array.from({ length: POOL }, (_, s) => generateRivalBrute(`Eq${s}`, level, 81000 + s, id))]));
  const wins: Record<string, number> = {}, games: Record<string, number> = {};
  const vsArc: Record<string, number> = {};
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = 0; k < FIGHTS; k++) {
    const a = pools[ids[i]][k % POOL], b = pools[ids[j]][(k * 7 + 3) % POOL];
    const swap = k % 2 === 1;
    const s = new CombatSession(swap ? b : a, swap ? a : b, 'colosseum', 20000 + level * 977 + i * 1000 + j * 100 + k);
    s.runToCompletion();
    games[ids[i]] = (games[ids[i]] ?? 0) + 1; games[ids[j]] = (games[ids[j]] ?? 0) + 1;
    const iWon = (s.winner === 'left') !== swap;
    const w = iWon ? ids[i] : ids[j]; wins[w] = (wins[w] ?? 0) + 1;
    if (ids[j] === 'arcaniste') vsArc[ids[i]] = (vsArc[ids[i]] ?? 0) + (iWon ? 0 : 1);
    if (ids[i] === 'arcaniste') vsArc[ids[j]] = (vsArc[ids[j]] ?? 0) + (iWon ? 1 : 0);
  }
  const wr = ids.map((id) => `${id.slice(0, 5)} ${(100 * (wins[id] ?? 0) / games[id]).toFixed(0)}`).join(' ');
  const va = Object.entries(vsArc).map(([k, v]) => `${k.slice(0, 5)} ${(100 * v / FIGHTS).toFixed(0)}`).join(' ');
  console.log(`Niv ${level} : ${wr}   | arcaniste contre : ${va}`);
}
