// Arcaniste joueur type : moyenne contre les 5 classes de rivaux et contre le tableau, pour un réglage du socle.
// node … arca-balayage.ts hp=3 pts=0 until=30
import { LEVEL_UP_TUNING, applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateArenaOpponents, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';
const arg = (k: string) => process.argv.find((a) => a.startsWith(k + '='))?.slice(k.length + 1);
if (arg('hp') !== undefined) LEVEL_UP_TUNING.classHp = { arcaniste: +arg('hp')! };


const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const cls: BuildClassId = (arg('cls') as BuildClassId) ?? 'arcaniste';
function build(level: number, seed: number): Brute {
  const ref = generateRivalBrute('Ref', level, seed, cls);
  let b = createStarterBrute('Valkor', seed, cls);
  while (b.level < level) { b = { ...b, xp: getXpForNextLevel(b.level) }; b = applyLevelUpChoice(b, autoPickLevelUp(b, generateLevelUpChoices(b))); }
  return { ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: { ...(b.weapons[0] ? { [b.weapons[0]]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}) }, weaponMastery: ref.weaponMastery };
}
const levels = (arg('niv') ?? '6,10,15,20,30,50').split(',').map(Number);
const out: string[] = [];
for (const lvl of levels) {
  const players = Array.from({ length: 6 }, (_, s) => build(lvl, 700 + s));
  const per: string[] = []; let tw = 0, tn = 0;
  for (const opp of CLASSES) {
    let w = 0, n = 0;
    players.forEach((p, s) => { for (let r = 0; r < 8; r++) { const rv = generateRivalBrute('R', lvl, 9000 + s * 13 + r, opp); for (const swap of [false, true]) { const S = new CombatSession(swap ? rv : p, swap ? p : rv, 'colosseum', lvl * 1e5 + s * 100 + r * 2 + (swap ? 1 : 0)); S.runToCompletion(); if ((S.winner === 'left') !== swap) w++; n++; } } });
    tw += w; tn += n; per.push(`${opp.slice(0, 3)} ${(100 * w / n).toFixed(0)}`);
  }
  let bw = 0, bn = 0;
  players.slice(0, 4).forEach((p, s) => { for (let nonce = 0; nonce < 10; nonce++) for (const [k, r] of generateArenaOpponents(lvl, nonce).entries()) { const S = new CombatSession(p, r, 'colosseum', lvl * 1e5 + s * 1e4 + nonce * 10 + k); S.runToCompletion(); if (S.winner === 'left') bw++; bn++; } });
  out.push(`Niv ${String(lvl).padStart(2)} : classes ${(100 * tw / tn).toFixed(0)} (${per.join(' ')}) · tableau ${(100 * bw / bn).toFixed(0)} · pv ${players[0].stats.hp}`);
}
console.log(`[${cls} hp+${JSON.stringify(LEVEL_UP_TUNING.classHp)}]\n  ` + out.join('\n  '));
