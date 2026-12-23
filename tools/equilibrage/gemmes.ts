// Ce que vaut chaque gemme et chaque rune, posée sur toutes les pièces, pour une voie : si la même gagne partout, les autres ne servent à rien.
//   npx tsx tools/equilibrage/gemmes.ts <niveau:voie> [combats par ligne] [json]
//   node tools/equilibrage/regler-gemmes.mjs 300      (les vingt voies aux niveaux 30 et 60, et le bilan par gemme)
// Lecture : « Saphir +9 » = 9 victoires de plus sur 100 que sans aucune gemme.
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { BUILDS } from '../../src/game/builds';
import { CombatSession } from '../../src/game/combatEngine';
import { ENCHANT_LIST, GEM_LIST } from '../../src/game/crafting';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [niv, voie] = (process.argv[2] ?? '30:gladiateur_rempart').split(':');
const N = Number(process.argv[3] ?? 300);
const niveau = Number(niv);
const cls = BUILDS[voie].classId;
const juges = Array.from({ length: 100 }, (_, k) => generateRivalBrute(`Juge${k}`, niveau, 41000 + k, CLASSES[k % 5]));
const miens = Array.from({ length: 12 }, (_, k) => generateRivalBrute(`Moi${k}`, niveau, 5200 + k, cls, voie));

function taux(change: (b: Brute) => Brute): number {
  const l = miens.map(change);
  let w = 0;
  for (let k = 0; k < N; k++) {
    const b = l[k % l.length];
    const r = juges[(k * 7 + 3) % juges.length];
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : b, inverse ? b : r, 'colosseum', 300000 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}
const pieces = (b: Brute) => Object.values(b.equippedGear ?? {}).filter(Boolean) as string[];
const partout = (b: Brute, id?: string) => (id ? Object.fromEntries(pieces(b).map((p) => [p, id])) : {});
const avecGemme = (id?: string) => taux((b) => ({ ...b, gearGems: partout(b, id), gearEnchants: {} }) as Brute);
const avecRune = (id?: string) => taux((b) => ({ ...b, gearGems: {}, gearEnchants: partout(b, id) }) as Brute);
const base = avecGemme();
const gemmes = Object.fromEntries(GEM_LIST.map((g) => [g.id, avecGemme(g.id) - base]));
const runes = Object.fromEntries(ENCHANT_LIST.map((g) => [g.id, avecRune(g.id) - base]));
if (process.argv[4] === 'json') console.log(JSON.stringify({ niveau, voie, base, gemmes, runes }));
else {
  const nom = Object.fromEntries([...GEM_LIST, ...ENCHANT_LIST].map((g) => [g.id, g.shortName]));
  const ecrit = (l: Record<string, number>) =>
    Object.entries(l).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${nom[id]} ${v >= 0 ? '+' : ''}${v.toFixed(0)}`).join(', ');
  console.log(`niv ${niveau} ${voie.padEnd(24)} sans rien ${base.toFixed(0)} %\n   gemmes : ${ecrit(gemmes)}\n   runes  : ${ecrit(runes)}`);
}
