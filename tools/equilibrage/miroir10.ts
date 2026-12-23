// Joueur type contre rival de sa classe et de son niveau (même équipement) : où le joueur décroche-t-il ?
import { applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel, computeEffectiveStats } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import { getRivalPetLevel } from '../../src/game/pets';
import type { Brute, BuildClassId } from '../../src/game/types';
const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
function build(cls: BuildClassId, level: number, seed: number): Brute {
  const ref = generateRivalBrute('Ref', level, seed, cls);
  let b = createStarterBrute('Valkor', seed, cls);
  while (b.level < level) { b = { ...b, xp: getXpForNextLevel(b.level) }; b = applyLevelUpChoice(b, autoPickLevelUp(b, generateLevelUpChoices(b))); }
  return { ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: { ...(b.weapons[0] ? { [b.weapons[0]]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}) }, masteryXp: ref.masteryXp, petLevels: Object.fromEntries(b.pets.map((p) => [p, getRivalPetLevel(level)])) };
}
for (const lvl of (process.argv[2] ?? '10,20').split(',').map(Number)) {
  const row: string[] = [];
  for (const cls of CLASSES) {
    let w = 0, n = 0; const ps: any[] = [], rs: any[] = [];
    for (let s = 0; s < 6; s++) {
      const p = build(cls, lvl, 700 + s);
      ps.push(computeEffectiveStats(p));
      for (let r = 0; r < 8; r++) {
        const rv = generateRivalBrute('R', lvl, 9000 + s * 13 + r, cls); if (s === 0) rs.push(computeEffectiveStats(rv));
        for (const swap of [false, true]) { const S = new CombatSession(swap ? rv : p, swap ? p : rv, 'colosseum', lvl * 1e5 + s * 100 + r * 2 + (swap ? 1 : 0)); S.runToCompletion(); if ((S.winner === 'left') !== swap) w++; n++; }
      }
    }
    const avg = (a: any[], k: string) => Math.round(a.reduce((x, v) => x + (v[k] ?? 0), 0) / a.length);
    row.push(`${cls.slice(0, 5)} ${(100 * w / n).toFixed(0)}% [J pv${avg(ps, 'hp')} f${avg(ps, 'strength')} a${avg(ps, 'agility')} r${avg(ps, 'speed')} i${avg(ps, 'intelligence')} | R pv${avg(rs, 'hp')} f${avg(rs, 'strength')} a${avg(rs, 'agility')} r${avg(rs, 'speed')} i${avg(rs, 'intelligence')}]`);
  }
  console.log(`Niv ${lvl} :\n  ` + row.join('\n  '));
}
