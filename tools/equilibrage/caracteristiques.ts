// Ce que rapporte chaque caractéristique à chaque classe : les mêmes combats, avec puis sans points en plus.
//   npx tsx tools/equilibrage/caracteristiques.ts [niveau | niveau:classe] [combats par mesure]
//   node tools/equilibrage/paralleles.mjs caracteristiques.ts 10:gladiateur,10:berserker,… 600   (tout en parallèle)
// Lecture : « Force +6 » = la même classe gagne 6 combats de plus sur 100 quand on lui donne le paquet de points en Force.
import { generateRivalBrute, LEVEL_UP_TUNING } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BruteStats, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const STATS: (keyof BruteStats)[] = ['hp', 'strength', 'agility', 'speed', 'intelligence'];
const NOM: Record<keyof BruteStats, string> = { hp: 'PV', strength: 'Force', agility: 'Agilité', speed: 'Rapidité', intelligence: 'Intel.' };
const [niv, une] = (process.argv[2] ?? '30').split(':');
const niveau = Number(niv);
const N = Number(process.argv[3] ?? 800);
/** paquet de points donné : 20 % de ce que la classe a reçu en tout (un point vaut trainHpPerPoint PV) */
const PART = 0.2;

function taux(cls: BuildClassId, stat: keyof BruteStats | null): number {
  let w = 0;
  const pool: Brute[] = [];
  for (let s = 0; s < 20; s++) {
    const b = generateRivalBrute(`Mes${s}`, niveau, 4100 + s, cls);
    if (stat) {
      const pts = Math.max(2, Math.round((b.stats.strength + b.stats.agility + b.stats.speed + b.stats.intelligence) * PART));
      b.stats = { ...b.stats, [stat]: b.stats[stat] + (stat === 'hp' ? pts * LEVEL_UP_TUNING.trainHpPerPoint : pts) };
    }
    pool.push(b);
  }
  for (let k = 0; k < N; k++) {
    const p = pool[k % pool.length];
    const r = generateRivalBrute(`Adv${k % 60}`, niveau, 7000 + (k % 60), CLASSES[k % 5]);
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : p, inverse ? p : r, 'colosseum', 31000 + niveau * 131 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}
for (const cls of une ? [une as BuildClassId] : CLASSES) {
  const base = taux(cls, null);
  const gains = STATS.map((s) => {
    const g = taux(cls, s) - base;
    return `${NOM[s]} ${(g >= 0 ? '+' : '') + g.toFixed(1)}`.padEnd(15);
  });
  console.log(`niv ${String(niveau).padEnd(3)} ${cls.padEnd(11)} sans : ${base.toFixed(0)} %  |  ${gains.join(' ')}`);
}
