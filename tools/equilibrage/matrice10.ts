// Joueur type (ligne) contre rivaux de chaque classe (colonne), même niveau. node … matrice10.ts [niveau] [décalage]
import { applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import { getRivalPetLevel } from '../../src/game/pets';
import type { Brute, BuildClassId } from '../../src/game/types';
const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const lvl = +(process.argv[2] ?? 10); const off = +(process.argv[3] ?? 0);
function build(cls: BuildClassId, level: number, seed: number): Brute {
  const ref = generateRivalBrute('Ref', level, seed, cls);
  let b = createStarterBrute('Valkor', seed, cls);
  while (b.level < level) { b = { ...b, xp: getXpForNextLevel(b.level) }; b = applyLevelUpChoice(b, autoPickLevelUp(b, generateLevelUpChoices(b))); }
  return { ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: { ...(b.weapons[0] ? { [b.weapons[0]]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}) }, masteryXp: ref.masteryXp, petLevels: Object.fromEntries(b.pets.map((p) => [p, getRivalPetLevel(level)])) };
}
console.log(`Niv ${lvl}, rivaux niv ${lvl + off}      ` + CLASSES.map((c) => c.slice(0, 5).padStart(6)).join(''));
for (const cls of CLASSES) {
  const cells: string[] = []; let tw = 0, tn = 0;
  const players = Array.from({ length: 6 }, (_, s) => build(cls, lvl, 700 + s));
  for (const opp of CLASSES) {
    let w = 0, n = 0;
    players.forEach((p, s) => { for (let r = 0; r < 8; r++) { const rv = generateRivalBrute('R', lvl + off, 9000 + s * 13 + r, opp); for (const swap of [false, true]) { const S = new CombatSession(swap ? rv : p, swap ? p : rv, 'colosseum', lvl * 1e5 + s * 100 + r * 2 + (swap ? 1 : 0)); S.runToCompletion(); if ((S.winner === 'left') !== swap) w++; n++; } } });
    tw += w; tn += n; cells.push(`${(100 * w / n).toFixed(0)}`.padStart(6));
  }
  console.log(`joueur ${cls.padEnd(11)}       ${cells.join('')}   moy ${(100 * tw / tn).toFixed(0)}`);
}
