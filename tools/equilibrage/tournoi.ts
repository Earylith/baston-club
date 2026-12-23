// Les builds optimisés les uns contre les autres : c'est ce que vivront les meilleurs joueurs.
//   SORTIE=.sim/optimum npx tsx tools/equilibrage/optimum.ts 60:assassin   (une fois par classe, d'abord)
//   npx tsx tools/equilibrage/tournoi.ts <niveau> <dossier> [combats par duel]
// Lecture : la ligne bat la colonne tant de fois sur 100. Personne ne doit battre tout le monde.
import { existsSync, readFileSync } from 'node:fs';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const niveau = Number(process.argv[2] ?? 60);
const dossier = process.argv[3] ?? '.sim/optimum';
const N = Number(process.argv[4] ?? 400);
const joueurs = CLASSES.map((c) => `${dossier}/${niveau}-${c}.json`).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')) as Brute);

function duel(a: Brute, b: Brute): number {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? b : a, inverse ? a : b, 'colosseum', 310000 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}
const grille = joueurs.map((a, i) => joueurs.map((b, j) => (i === j ? NaN : i < j ? duel(a, b) : 0)));
joueurs.forEach((_, i) => joueurs.forEach((__, j) => { if (i > j) grille[i][j] = 100 - grille[j][i]; }));
console.log(`niveau ${niveau}`.padEnd(14) + joueurs.map((b) => b.archetype.slice(0, 6).padStart(8)).join('') + '   moyenne');
joueurs.forEach((a, i) => {
  const l = grille[i].filter((x) => !Number.isNaN(x));
  console.log(a.archetype.padEnd(14) + grille[i].map((x) => (Number.isNaN(x) ? '·' : x.toFixed(0)).padStart(8)).join('') + (l.reduce((t, x) => t + x, 0) / l.length).toFixed(0).padStart(10));
});
