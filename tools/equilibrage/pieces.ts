// Quelle pièce fait la force d'un personnage optimisé : on remplace un emplacement à la fois par celui d'un rival ordinaire.
//   npx tsx tools/equilibrage/pieces.ts .sim/optimum/60-assassin.json [combats]
import { readFileSync } from 'node:fs';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { GEAR, WEAPONS } from '../../src/game/catalog';
import { computeFullCombatStats } from '../../src/game/combatStats';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';
const b = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Brute;
const N = Number(process.argv[3] ?? 500);
const cls = (b as any).build.split('_')[0] as BuildClassId;
const CL: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const juges = Array.from({ length: 150 }, (_, k) => generateRivalBrute(`Juge${k}`, b.level, 41000 + k, CL[k % 5]));
const taux = (x: Brute) => { let w = 0; for (let k = 0; k < N; k++) { const g = k % 2 === 0; const j = juges[k % 150]; const s = new CombatSession(g ? x : j, g ? j : x, 'colosseum', 8100 + k); s.runToCompletion(); if (s.winner === (g ? 'left' : 'right')) w++; } return Math.round((100 * w) / N); };
const f = computeFullCombatStats(b) as any;
console.log(process.argv[2].split('/').pop(), WEAPONS[b.favoriteWeapon!].name, `| tout ${taux(b)} % | PV ${Math.round(f.maxHp ?? 0)} esq ${(f.dodgeChance * 100).toFixed(0)} red ${(f.damageReduction * 100).toFixed(0)} vol ${(f.lifestealRatio * 100).toFixed(0)} | ${b.equippedSpells.join(',')}`);
const o = generateRivalBrute('Ordinaire', b.level, 5207, cls, (b as any).build);
for (const slot of Object.keys(b.equippedGear)) {
  const id = (b.equippedGear as any)[slot];
  const c = JSON.parse(JSON.stringify(b)) as any;
  delete c.equippedGear[slot];
  const d = JSON.parse(JSON.stringify(b)) as any;
  const oid = (o.equippedGear as any)[slot];
  if (oid) { d.equippedGear[slot] = oid; d.gearUpgrades = { ...(o.gearUpgrades ?? {}), ...d.gearUpgrades }; d.gearGems = { ...(o as any).gearGems, ...d.gearGems }; }
  console.log(`   ${slot.padEnd(10)} ${(GEAR as any)[id].name.padEnd(34)} sans ${taux(c)} %   ordinaire (${oid ? (GEAR as any)[oid].name : '-'}) ${taux(d)} %   ${JSON.stringify((GEAR as any)[id].statBonus ?? (GEAR as any)[id].stats ?? {})} ${JSON.stringify((GEAR as any)[id].props ?? {})}`);
}
const e = JSON.parse(JSON.stringify(b)) as any; e.weaponUpgrades = {}; console.log('   arme sans forge', taux(e), '%');
const g = JSON.parse(JSON.stringify(b)) as any; g.favoriteWeapon = o.favoriteWeapon; g.weapons = o.weapons; g.weaponUpgrades = { ...o.weaponUpgrades }; for (const w of o.weapons) g.weaponUpgrades[w] = 3; console.log('   arme ordinaire +3', WEAPONS[o.favoriteWeapon!].name, taux(g), '%');
