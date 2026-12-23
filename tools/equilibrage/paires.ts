// Durée et suspense pour chacune des 25 paires de classes.   npx tsx tools/equilibrage/paires.ts <niveau> [combats par paire]
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';
const CL: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'], C = ['glad', 'bers', 'rôd', 'arca', 'assa'];
const niveau = Number(process.argv[2] ?? 60), N = Number(process.argv[3] ?? 70), soins = [0, 0, 1, 1, 1, 2];
const m = (f: number) => CL.map(() => CL.map(() => f));
const court = m(0), ecr = m(0), tours = m(0), serre = m(0), g = m(0); let tc = 0, te = 0, tt = 0, ts = 0, tr = 0; const total = 25 * N; const lon: number[] = [];
CL.forEach((ca, i) => CL.forEach((cb, j) => {
  for (let k = 0; k < N; k++) {
    const q = i * 5 + j;
    const a = generateRivalBrute(`A${k}-${q}`, niveau, 100 + k * 25 + q, ca, undefined, soins[k % 6] as 0);
    const b = generateRivalBrute(`B${k}-${q}`, niveau, 70000 + k * 25 + q, cb, undefined, soins[(k * 5 + 2) % 6] as 0);
    const s = new CombatSession(a, b, 'colosseum', 9000 + k * 25 + q);
    let rg = 0, rd = 0;
    for (let t = 0; t < 400 && !s.finished; t++) { s.stepTurn(); const x = s.left.hp / s.left.maxHp, y = s.right.hp / s.right.maxHp; rg = Math.max(rg, y - x); rd = Math.max(rd, x - y); }
    const v = s.winner === 'left' ? s.left : s.right, reste = v.hp / v.maxHp, t = s.turn / 2;
    lon.push(t); tours[i][j] += t; tt += t;
    if (t <= 4) { court[i][j]++; tc++; }
    if (reste > 0.7) { ecr[i][j]++; te++; }
    if (reste < 0.35) { serre[i][j]++; ts++; }
    if ((s.winner === 'left' ? rg : rd) >= 0.2) tr++;
    if (s.winner === 'left') g[i][j]++;
  }
}));
lon.sort((x, y) => x - y);
const pc = (x: number, n = N) => `${Math.round((100 * x) / n)}`.padStart(3);
console.log(`\nniveau ${niveau} : 4 tours par camp ou moins ${pc(tc, total)} % · écrasant ${pc(te, total)} % · serré ${pc(ts, total)} % · mené puis vainqueur ${pc(tr, total)} % · tours par camp ${(tt / total).toFixed(1)} (10e ${lon[total * 0.1 | 0]}, médiane ${lon[total >> 1]}, 90e ${lon[total * 0.9 | 0]})`);
console.log('           ' + ['tours', 'courts %', 'écrasants %', 'gagne à gauche %'].map((t) => t.padEnd(26)).join(''));
CL.forEach((_, i) => console.log(`  ${C[i].padEnd(6)} ` + [tours[i].map((x) => (x / N).toFixed(0).padStart(3)), court[i].map((x) => pc(x)), ecr[i].map((x) => pc(x)), g[i].map((x) => pc(x))].map((l) => l.join(' ').padEnd(26)).join('')));
