// Réglage de BOSS_POWER : un combattant du même niveau (cinq classes, à gauche comme en jeu)
// doit gagner TARGET % contre chaque champion.
import { createBossBrute, generateRivalBrute } from '../../src/game/bruteGenerator';
import { BOSSES } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const TARGET: Record<string, number> = {
  boss_gorgon: 0.7, boss_sylla: 0.64, boss_pyrrhos: 0.58, boss_kurokage: 0.52, boss_valkyrie: 0.47,
  boss_maximus: 0.43, boss_boreas: 0.4, boss_drakonis: 0.36, boss_kronos: 0.33,
};
function rate(bossIdx: number, m: number, N: number, seedBase: number) {
  const boss = BOSSES[bossIdx];
  const bb = createBossBrute(boss, m);
  let w = 0;
  for (let k = 0; k < N; k++) {
    const cls = CLASSES[k % 5];
    const p = generateRivalBrute('Joueur' + (k % 12), boss.level, 3000 + k, cls);
    const s = new CombatSession(p, bb, boss.arenaId, seedBase + k);
    s.runToCompletion();
    if (s.winner === 'left') w++;
  }
  return w / N;
}
const verify = process.argv[2] === 'verifier';
const out: string[] = [];
for (let i = 0; i < BOSSES.length; i++) {
  const b = BOSSES[i];
  if (verify) {
    console.log(`${b.name.padEnd(22)} niv ${String(b.level).padStart(2)} : ${(100 * rate(i, undefined as any, 1000, 9e6)).toFixed(1)} % (visé ${TARGET[b.id] * 100})`);
    continue;
  }
  let lo = 0.5, hi = 2.6;
  for (let it = 0; it < 9; it++) {
    const mid = (lo + hi) / 2;
    if (rate(i, mid, 400, 1e6 + it * 1e4) > TARGET[b.id]) lo = mid; else hi = mid;
  }
  const m = Math.round(((lo + hi) / 2) * 100) / 100;
  out.push(`  ${b.id}: ${m},`);
  console.log(`${b.name.padEnd(22)} niv ${String(b.level).padStart(2)} → ×${m}  (contrôle ${(100 * rate(i, m, 1000, 7e6)).toFixed(1)} %, visé ${TARGET[b.id] * 100} %)`);
}
if (!verify) console.log(out.join('\n'));
