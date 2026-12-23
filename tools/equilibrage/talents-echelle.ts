// Réglage de TALENT_LIST_SCALE : le joueur « type » (talents compris) doit gagner ~50 % contre le tableau.
import { LEVEL_UP_TUNING, applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateArenaOpponents, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import { getRivalPetLevel } from '../../src/game/pets';
const TALENT_LIST_SCALE: Record<string, number> = {};
import type { Brute, BuildClassId } from '../../src/game/types';
const VOIE1 = process.argv.includes('voie1');
const NOTAL = process.argv.includes('sanstalent');
const tp = process.argv.find((a) => a.startsWith('step='));
if (tp) (LEVEL_UP_TUNING as any).trainStep = +tp.slice(5);
const bp = process.argv.find((a) => a.startsWith('base='));
if (bp) LEVEL_UP_TUNING.basePoints = +bp.slice(5);
const bh = process.argv.find((a) => a.startsWith('hp='));
if (bh) LEVEL_UP_TUNING.baseHp = +bh.slice(3);
const tr = process.argv.find((a) => a.startsWith('train='));
if (tr) (LEVEL_UP_TUNING as any).trainPoints = +tr.slice(6);
const eb = process.argv.find((a) => a.startsWith('early='));
if (eb) (LEVEL_UP_TUNING as any).earlyBonus = +eb.slice(6);
const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const cache = new Map<string, Brute>();
function build(cls: BuildClassId, level: number, seed: number): Brute {
  const key = `${cls}_${level}_${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const ref = generateRivalBrute('Ref', level, seed, cls);
  let b = createStarterBrute('Valkor', seed, cls);
  while (b.level < level) { b = { ...b, xp: getXpForNextLevel(b.level) }; const ch = generateLevelUpChoices(b); let c = autoPickLevelUp(b, VOIE1 ? [...ch].reverse() : ch); if (NOTAL && c.kind === 'talent') c = autoPickLevelUp(b, ch.filter((x) => x.kind !== 'talent')); b = applyLevelUpChoice(b, c); }
  const r = { ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: { ...(b.favoriteWeapon ? { [b.favoriteWeapon]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}) }, masteryXp: ref.masteryXp, petLevels: Object.fromEntries(b.pets.map((p) => [p, getRivalPetLevel(level)])) };
  cache.set(key, r); return r;
}
function rate(cls: BuildClassId, levels: number[], seeds = 4, boards = 8) {
  let w = 0, n = 0;
  for (const lvl of levels) for (let s = 0; s < seeds; s++) {
    const p = build(cls, lvl, 500 + s);
    for (let nonce = 0; nonce < boards; nonce++) for (const [k, r] of generateArenaOpponents(lvl, nonce).entries()) {
      const S = new CombatSession(p, r, 'colosseum', lvl * 1e5 + s * 1e4 + nonce * 10 + k); S.runToCompletion(); if (S.winner === 'left') w++; n++;
    }
  }
  return w / n;
}
const mode = process.argv[2] ?? 'regler';
if (mode === 'regler') {
  for (const cls of CLASSES) {
    let lo = 0, hi = 3;
    for (let it = 0; it < 8; it++) { const mid = (lo + hi) / 2; TALENT_LIST_SCALE[cls] = mid; if (rate(cls, [30, 50, 70]) < 0.5) lo = mid; else hi = mid; }
    TALENT_LIST_SCALE[cls] = Math.round(((lo + hi) / 2) * 100) / 100;
    console.log(cls, TALENT_LIST_SCALE[cls]);
  }
}
// second mot : les niveaux à mesurer (par exemple : verifier 10,30)
const NIVEAUX = /^\d/.test(process.argv[3] ?? '') ? process.argv[3].split(',').map(Number) : [10, 20, 30, 50, 70];
for (const lvl of NIVEAUX) console.log(`Niv ${lvl} : ` + CLASSES.map((c) => `${c.slice(0, 5)} ${(100 * rate(c, [lvl], 6, 20)).toFixed(0)}`).join(' '));
console.log(JSON.stringify(TALENT_LIST_SCALE));
