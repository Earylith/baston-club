// Cherche le réglage de puissance de chaque classe (CLASS_POWER_CURVE) à quelques niveaux, chacun à part :
// les niveaux ne dépendent pas les uns des autres, on les répartit donc entre processus.
//   node tools/equilibrage/regler-classes.mjs [itérations] [combats par paire] [écrire]
// Une ligne JSON par niveau : { level, mults, rates } ; regler-classes.mjs lisse et écrit balance.ts.
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CLASS_POWER_CURVE, CLASS_POWER_LEVELS } from '../../src/game/balance';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const niveaux = (process.argv[2] ?? '10').split('+').map(Number);
const ITER = Number(process.argv[3] ?? 6);
const FPP = Number(process.argv[4] ?? 120);
const POOL = 60;

for (const level of niveaux) {
  const li = CLASS_POWER_LEVELS.indexOf(level);
  const pools = Object.fromEntries(
    CLASSES.map((c) => [c, Array.from({ length: POOL }, (_, s) => generateRivalBrute(`Regle${s}`, level, 300 + s, c))])
  ) as Record<BuildClassId, Brute[]>;
  const mesure = (graine: number, fpp: number) => {
    const w: Record<string, number> = {}, g: Record<string, number> = {};
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = 0; k < fpp; k++) {
      const a = pools[CLASSES[i]][(k + graine) % POOL], b = pools[CLASSES[j]][(k * 7 + 3 + graine) % POOL];
      const inverse = k % 2 === 1;
      const S = new CombatSession(inverse ? b : a, inverse ? a : b, 'colosseum', graine * 7777 + level * 1000003 + i * 7919 + j * 104729 + k);
      S.runToCompletion();
      const v = (S.winner === 'left') !== inverse ? CLASSES[i] : CLASSES[j];
      w[v] = (w[v] ?? 0) + 1;
      g[CLASSES[i]] = (g[CLASSES[i]] ?? 0) + 1;
      g[CLASSES[j]] = (g[CLASSES[j]] ?? 0) + 1;
    }
    return CLASSES.map((c) => (100 * (w[c] ?? 0)) / g[c]);
  };
  let rates: number[] = [];
  // moyenne des dernières valeurs : le bruit d'une seule mesure ne décide pas
  const suivi: number[][] = [];
  for (let it = 0; it < ITER; it++) {
    rates = mesure(it * 13 + 1, FPP);
    const gain = it < 2 ? 1.15 : it < 4 ? 0.8 : 0.45;
    CLASSES.forEach((c, i) => {
      CLASS_POWER_CURVE[c][li] = Math.max(0.5, Math.min(2, CLASS_POWER_CURVE[c][li] * (1 + (gain * (50 - rates[i])) / 100)));
    });
    const gm = Math.exp(CLASSES.reduce((x, c) => x + Math.log(CLASS_POWER_CURVE[c][li]), 0) / 5);
    CLASSES.forEach((c) => (CLASS_POWER_CURVE[c][li] /= gm));
    if (it >= ITER - 3) suivi.push(CLASSES.map((c) => CLASS_POWER_CURVE[c][li]));
  }
  const mults = CLASSES.map((_, i) => suivi.reduce((x, m) => x + m[i], 0) / suivi.length);
  console.log(JSON.stringify({ level, mults: mults.map((m) => +m.toFixed(3)), rates: rates.map((r) => +r.toFixed(0)) }));
}
