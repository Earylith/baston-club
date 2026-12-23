// D'où vient la force d'un personnage : on lui retire un élément à la fois et on regarde ce qu'il perd.
//   SORTIE=.sim/optimum npx tsx tools/equilibrage/optimum.ts 30:assassin      (trouve et garde un personnage)
//   npx tsx tools/equilibrage/demonter.ts .sim/optimum/30-assassin.json [combats]
import { readFileSync } from 'node:fs';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { BUILDS, getClassBuilds } from '../../src/game/builds';
import { getBruteCombatClass } from '../../src/game/balance';
import { WEAPONS } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import { getSpentPoints, statsWithPoints, suggestPoints, sumPoints } from '../../src/game/respec';
import type { Brute, BuildClassId } from '../../src/game/types';

const b = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Brute;
const N = Number(process.argv[3] ?? 700);
const cls = getBruteCombatClass(b).id;
const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const juges = Array.from({ length: 150 }, (_, k) => generateRivalBrute(`Juge${k}`, b.level, 41000 + k, CLASSES[k % 5]));
const arme = WEAPONS[b.favoriteWeapon!] as (typeof WEAPONS)[string] & { build?: string };
const voie = arme?.build ?? getClassBuilds(cls)[0].id;
const ordinaire = generateRivalBrute('Ordinaire', b.level, 5207, cls, voie);

function taux(x: Brute): number {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const r = juges[(k * 7 + 3) % juges.length];
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : x, inverse ? x : r, 'colosseum', 500000 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}
const plein = taux(b);
const total = sumPoints(getSpentPoints(b));
const essais: [string, Brute][] = [
  ['points répartis comme sa voie le conseille', { ...b, stats: statsWithPoints(b, suggestPoints(b, voie, total)) }],
  ['sans gemmes', { ...b, gearGems: {} }],
  ['sans runes', { ...b, gearEnchants: {} }],
  ['sans familier', { ...b, pets: [], activePet: undefined } as unknown as Brute],
  ['pièces d’un rival ordinaire de sa voie', { ...b, equippedGear: ordinaire.equippedGear, ownedGear: ordinaire.ownedGear, gearUpgrades: ordinaire.gearUpgrades, gearGems: {}, gearEnchants: {} }],
  ['talents d’un rival ordinaire', { ...b, talents: ordinaire.talents, selectedTalents: undefined }],
  ['techniques d’un rival ordinaire', { ...b, skills: ordinaire.skills } as Brute],
  ['sans maîtrise', { ...b, masteryXp: 0 }],
  ['rival ordinaire de sa voie', ordinaire],
];
console.log(`${process.argv[2]} : ${BUILDS[voie].name}, ${arme?.name}, ${plein.toFixed(0)} % de victoires`);
for (const [nom, x] of essais) console.log(`   ${nom.padEnd(44)} ${taux(x).toFixed(0)} %`);
