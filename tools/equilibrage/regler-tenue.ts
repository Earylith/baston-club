// Règle ensemble, à un niveau, la puissance et la résistance de chaque classe : 50 % de victoires pour toutes, et des
// duels d'une durée voulue (DUREE, en tours par camp, pour un duel entre deux combattants de la même classe).
//   node tools/equilibrage/regler-tenue.mjs [itérations] [combats par paire] [ecrire]
// Une ligne JSON par niveau : { level, rythme, tenue, puissance, taux, duree } ; regler-tenue.mjs écrit balance.ts.
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CLASS_POWER_CURVE, CLASS_POWER_LEVELS, CLASS_TOUGHNESS_CURVE, CLASS_TOUGHNESS_LEVELS } from '../../src/game/balance';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
/** tours par camp visés quand une classe affronte la sienne : un Gladiateur tient plus longtemps qu'un Assassin, sans excès */
const DUREE = [12, 8, 7.5, 9, 6.5];
/** les premiers niveaux, plus simples, se jouent un peu plus vite */
const avance = (niveau: number) => (niveau < 5 ? 0.65 : niveau < 10 ? 0.85 : 1);

const level = Number(process.argv[2] ?? 30), ITER = Number(process.argv[3] ?? 7), FPP = Number(process.argv[4] ?? 80);
const POOL = 60;
const li = CLASS_POWER_LEVELS.indexOf(level), ti = CLASS_TOUGHNESS_LEVELS.indexOf(level);
const pools = CLASSES.map((c) => Array.from({ length: POOL }, (_, s) => generateRivalBrute(`Regle${s}`, level, 300 + s, c))) as Brute[][];
const avant = CLASSES.map((c) => CLASS_POWER_CURVE[c][li]);
const moyenneGeo = (v: number[]) => Math.exp(v.reduce((t, x) => t + Math.log(x), 0) / v.length);

function mesure(graine: number) {
  const w = [0, 0, 0, 0, 0], g = [0, 0, 0, 0, 0];
  const duree = CLASSES.map(() => [0, 0, 0, 0, 0]);
  for (let i = 0; i < 5; i++) for (let j = i; j < 5; j++) {
    let somme = 0;
    for (let k = 0; k < FPP; k++) {
      const a = pools[i][(k + graine) % POOL], b = pools[j][(k * 7 + 3 + graine) % POOL];
      const inverse = k % 2 === 1;
      const S = new CombatSession(inverse ? b : a, inverse ? a : b, 'colosseum', graine * 7777 + level * 1000003 + i * 7919 + j * 104729 + k);
      S.runToCompletion();
      somme += Math.log(Math.max(1, S.turn / 2));
      if (i === j) continue;
      const v = (S.winner === 'left') !== inverse ? i : j;
      w[v]++; g[i]++; g[j]++;
    }
    duree[i][j] = duree[j][i] = somme / FPP;
  }
  // durée d'un duel i contre j ≈ moyenne des durées propres à i et à j : on retrouve celle de chaque classe
  const lignes = duree.map((l) => l.reduce((t, x) => t + x, 0));
  const total = lignes.reduce((t, x) => t + x, 0) / 5;
  return { taux: w.map((x, i) => (100 * x) / g[i]), propre: lignes.map((x) => Math.exp((2 * x - total) / 5)) };
}

let m = mesure(1);
const suivi: { p: number[]; t: number[] }[] = [];
for (let it = 0; it < ITER; it++) {
  const gain = it < 2 ? 1.1 : it < 4 ? 0.8 : 0.45, pas = it < 3 ? 0.42 : 0.25;
  CLASSES.forEach((c, i) => {
    const plus = Math.exp(pas * Math.log((DUREE[i] * avance(level)) / m.propre[i]));
    CLASS_TOUGHNESS_CURVE[c][ti] *= plus;
    CLASS_POWER_CURVE[c][li] *= (1 + (gain * (50 - m.taux[i])) / 100) / plus;
  });
  if (it >= ITER - 3) suivi.push({ p: CLASSES.map((c) => CLASS_POWER_CURVE[c][li]), t: CLASSES.map((c) => CLASS_TOUGHNESS_CURVE[c][ti]) });
  m = mesure(it * 13 + 14);
}
const puissance = CLASSES.map((_, i) => moyenneGeo(suivi.map((s) => s.p[i]))), tenue = CLASSES.map((_, i) => moyenneGeo(suivi.map((s) => s.t[i])));
// la moyenne des deux part dans le rythme : à résistance moyenne, les dégâts affichés sont les dégâts réels
const gp = moyenneGeo(puissance), gt = moyenneGeo(tenue);
const net = (v: number[], d: number) => v.map((x) => +x.toFixed(d));
console.log(JSON.stringify({
  level, rythme: +(gp / gt).toFixed(4), tenue: net(tenue.map((x) => x / gt), 3), puissance: net(puissance.map((x) => x / gp), 3),
  ratio: net(puissance.map((x, i) => x / gp / avant[i]), 4), taux: net(m.taux, 0), duree: net(m.propre, 1),
}));
