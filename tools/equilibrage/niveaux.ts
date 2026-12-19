// Joueur construit par la nouvelle montée de niveau (choix « type ») contre le tableau de rivaux.
import { LEVEL_UP_TUNING, applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateArenaOpponents, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel, makeTrainingChoice } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';
const [bh, bp, tp, th, pol, eb] = process.argv.slice(2);
if (eb) (LEVEL_UP_TUNING as any).earlyBonus = +eb;
if (bh) LEVEL_UP_TUNING.baseHp = +bh; if (bp) LEVEL_UP_TUNING.basePoints = +bp; if (tp) LEVEL_UP_TUNING.trainPoints = +tp; if (th) LEVEL_UP_TUNING.trainHpPerPoint = +th;
const policy = pol ?? 'type';
const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
function build(cls: BuildClassId, level: number, seed: number): Brute {
  // Le joueur garde l'équipement d'un rival de son niveau : on ne mesure que la montée de niveau.
  const ref = generateRivalBrute('Ref', level, seed, cls);
  let b = createStarterBrute('Valkor', seed, cls);
  while (b.level < level) {
    b = { ...b, xp: getXpForNextLevel(b.level) };
    const ch = generateLevelUpChoices(b);
    let pick = autoPickLevelUp(b, ch);
    if (policy === 'stats') pick = ch.find((c) => c.weapon && b.weapons.length < 2) ?? makeTrainingChoice(b.level + 1, 'strength');
    if (policy === 'talents') pick = ch.find((c) => c.kind === 'talent') ?? pick;
    if (policy === 'sanstalent' && pick.kind === 'talent') pick = autoPickLevelUp(b, ch.filter((c) => c.kind !== 'talent'));
    b = applyLevelUpChoice(b, pick);
  }
  return { ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: { ...(b.weapons[0] ? { [b.weapons[0]]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}) }, weaponMastery: ref.weaponMastery };
}
const out: string[] = [];
for (const lvl of [10, 30, 50, 70]) {
  const row: string[] = []; let tw = 0, tn = 0;
  for (const cls of CLASSES) {
    let w = 0, n = 0;
    for (let s = 0; s < 4; s++) {
      const p = build(cls, lvl, 500 + s);
      if (cls === 'arcaniste' && s === 0 && lvl === 70) out.push(`exemple arcaniste 70 : stats ${JSON.stringify(p.stats)} talents ${p.talents?.length} armes ${p.weapons.length} sorts ${p.skills.length}`);
      for (let nonce = 0; nonce < 10; nonce++) for (const [k, r] of generateArenaOpponents(lvl, nonce).entries()) {
        const S = new CombatSession(p, r, 'colosseum', lvl * 1e5 + s * 1e4 + nonce * 10 + k); S.runToCompletion();
        if (S.winner === 'left') w++; n++;
      }
    }
    tw += w; tn += n; row.push(`${cls.slice(0, 5)} ${(100 * w / n).toFixed(0)}`);
  }
  console.log(`[${policy} ${JSON.stringify(LEVEL_UP_TUNING)}] Niv ${lvl} : ${row.join(' ')} · moyenne ${(100 * tw / tn).toFixed(0)}`);
}
console.log(out.join('\n'));
