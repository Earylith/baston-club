// Ce que vaut chaque posture gardée tout le combat, face au même adversaire en Équilibrée puis face à l'IA qui en change.
//   npx tsx tools/equilibrage/postures.ts <niveau> [combats]
//   node tools/equilibrage/paralleles.mjs postures.ts 5,15,30,45,60,72 1500
// Lecture : victoires pour 100 combats du camp mesuré ; 50 = la posture ne change rien.
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId, CombatStance } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const niveau = Number(process.argv[2] ?? 30);
const N = Number(process.argv[3] ?? 1500);

type Conduite = CombatStance | 'ia';
/** Chaque affiche est jouée deux fois, en échangeant les côtés : le côté et le tirage des combattants ne comptent pas. */
function victoires(mesure: Conduite, autre: Conduite, classe: BuildClassId): number {
  let v = 0;
  const n = Math.floor(N / 2);
  for (let k = 0; k < n; k++) {
    const a = generateRivalBrute(`A${k}`, niveau, 100 + k, classe, undefined, 1);
    const b = generateRivalBrute(`B${k}`, niveau, 700 + k, CLASSES[k % 5], undefined, 1);
    for (const aGauche of [true, false]) {
      const s = new CombatSession(aGauche ? a : b, aGauche ? b : a, 'colosseum', 9000 + k);
      s.setConduct('left', aGauche ? mesure : autre);
      s.setConduct('right', aGauche ? autre : mesure);
      for (let i = 0; i < 400 && !s.finished; i++) s.stepTurn();
      if (s.winner === (aGauche ? 'left' : 'right')) v++;
    }
  }
  return (100 * v) / (2 * n);
}
const f = (x: number) => x.toFixed(0).padStart(4);
for (const [titre, mesure, autre] of [
  ['Équilibrée contre Équilibrée', 'balanced', 'balanced'],
  ['Offensive  contre Équilibrée', 'aggressive', 'balanced'],
  ['Défensive  contre Équilibrée', 'defensive', 'balanced'],
  ['Offensive  contre Défensive ', 'aggressive', 'defensive'],
  ['IA         contre Équilibrée', 'ia', 'balanced'],
  ['IA         contre Offensive ', 'ia', 'aggressive'],
  ['IA         contre Défensive ', 'ia', 'defensive'],
] as const) {
  if (process.argv[4] && !titre.startsWith(process.argv[4])) continue;
  const par = CLASSES.map((c) => victoires(mesure, autre, c));
  console.log(`niv ${String(niveau).padEnd(3)} ${titre} ${f(par.reduce((x, y) => x + y) / 5)}   ${CLASSES.map((c, i) => `${c} ${f(par[i])}`).join('  ')}`);
}
