// Les vingt voies face au même champ d'adversaires (rivaux des cinq classes, chacun dans sa voie).
//   npx tsx tools/equilibrage/voies.ts <niveau[:classe]> [combats par voie]
//   node tools/equilibrage/paralleles.mjs voies.ts 10:gladiateur,10:berserker,… 1000
// Lecture : victoires sur 100 de chaque voie ; la dernière colonne est la moyenne de la classe, telle qu'on la
// rencontre dans l'arène (40 % de voies classiques, 20 % de chaque autre).
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { getClassBuilds } from '../../src/game/builds';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [niv, une] = (process.argv[2] ?? '30').split(':');
const niveau = Number(niv);
const N = Number(process.argv[3] ?? 1000);
const champ: Brute[] = [];
for (let k = 0; k < 150; k++) champ.push(generateRivalBrute(`Champ${k}`, niveau, 7000 + k, CLASSES[k % 5]));

for (const cls of une ? [une as BuildClassId] : CLASSES) {
  const lignes: string[] = [];
  let moyenne = 0;
  getClassBuilds(cls).forEach((voie, v) => {
    const miens = Array.from({ length: 24 }, (_, s) => generateRivalBrute(`Voie${s}`, niveau, 5200 + s, cls, voie.id));
    let w = 0;
    for (let k = 0; k < N; k++) {
      const p = miens[k % miens.length];
      const r = champ[(k * 7 + 3) % champ.length];
      const inverse = k % 2 === 1;
      const S = new CombatSession(inverse ? r : p, inverse ? p : r, 'colosseum', 52000 + niveau * 131 + k);
      S.runToCompletion();
      if ((S.winner === 'left') !== inverse) w++;
    }
    const taux = (100 * w) / N;
    moyenne += taux * (v === 0 ? 0.4 : 0.2);
    lignes.push(`${voie.name} ${taux.toFixed(0)}`.padEnd(24));
  });
  console.log(`niv ${String(niveau).padEnd(3)} ${cls.padEnd(11)} ${lignes.join('')} | classe ${moyenne.toFixed(0)}`);
}
