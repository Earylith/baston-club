// Le suspense des combats, à niveau égal et en automatique : sont-ils serrés, se retournent-ils, finissent-ils sur le fil ?
//   npx tsx tools/equilibrage/suspense.ts <niveau> [combats]
//   node tools/equilibrage/paralleles.mjs suspense.ts 5,15,30,45,60,72 1500
// Lecture : « mené puis vainqueur » = le vainqueur a eu, à un moment, au moins 20 points de PV (en %) de retard.
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
/** les soins d'un tableau d'adversaires (BOARD_CARE, src/game/bruteGenerator.ts) */
const BOARD_CARE = [0, 0, 1, 1, 1, 2] as const;
const niveau = Number(process.argv[2] ?? 30);
const N = Number(process.argv[3] ?? 1500);
const t = { fil: 0, serre: 0, ecrase: 0, retourne: 0, changements: 0, miracle: 0, reste: [] as number[], actions: 0, dernier: 0 };
for (let k = 0; k < N; k++) {
  const a = generateRivalBrute(`A${k}`, niveau, 100 + k, CLASSES[k % 5], undefined, BOARD_CARE[k % BOARD_CARE.length]);
  const b = generateRivalBrute(`B${k}`, niveau, 700 + k, CLASSES[(k * 3 + 1) % 5], undefined, BOARD_CARE[(k * 5 + 2) % BOARD_CARE.length]);
  const s = new CombatSession(a, b, 'colosseum', 9000 + k);
  let tete = 0, changements = 0, retardG = 0, retardD = 0, basG = 1, basD = 1;
  for (let i = 0; i < 400 && !s.finished; i++) {
    s.stepTurn();
    const g = s.left.hp / s.left.maxHp, d = s.right.hp / s.right.maxHp;
    retardG = Math.max(retardG, d - g); retardD = Math.max(retardD, g - d);
    if (g > 0) basG = Math.min(basG, g);
    if (d > 0) basD = Math.min(basD, d);
    const m = g - d > 0.03 ? 1 : d - g > 0.03 ? -1 : tete;
    if (tete && m !== tete) changements++;
    tete = m;
  }
  const gauche = s.winner === 'left';
  const v = gauche ? s.left : s.right;
  const reste = v.hp / v.maxHp;
  t.reste.push(reste);
  if (reste < 0.15) t.fil++;
  if (reste < 0.35) t.serre++;
  if (reste > 0.7) t.ecrase++;
  if ((gauche ? retardG : retardD) >= 0.2) t.retourne++;
  if ((gauche ? basG : basD) < 0.2) t.miracle++;
  t.changements += changements;
  t.actions += s.turn / 2;
}
const p = (x: number) => `${((100 * x) / N).toFixed(0)} %`.padStart(5);
t.reste.sort((x, y) => x - y);
console.log(`niv ${String(niveau).padEnd(3)} PV du vainqueur ${(100 * t.reste[N >> 1]).toFixed(0)} % (médiane)  sur le fil (< 15 %) ${p(t.fil)}  serré (< 35 %) ${p(t.serre)}  écrasant (> 70 %) ${p(t.ecrase)}  mené puis vainqueur ${p(t.retourne)}  passé sous 20 % ${p(t.miracle)}  changements de tête ${(t.changements / N).toFixed(1)}  tours par camp ${(t.actions / N).toFixed(1)}`);
