// Force des champions (powerMult, src/game/champions.ts) : un combattant du même niveau, des cinq classes, en
// combat automatique, doit gagner TARGET % des combats.
//   npx tsx tools/equilibrage/champions.ts verifier                     les taux actuels
//   npx tsx tools/equilibrage/champions.ts regler [boss_id]             cherche le bon powerMult
//   node tools/equilibrage/paralleles.mjs champions.ts verifier:boss_gorgon,verifier:boss_sylla,…
import { createBossBrute, generateRivalBrute } from '../../src/game/bruteGenerator';
import { BOSSES } from '../../src/game/catalog';
import { getChampionProfile } from '../../src/game/champions';
import { CombatSession } from '../../src/game/combatEngine';
import type { BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
/** Gorgon accueille les débutants. Les huit autres gardent la difficulté voulue le 21/12/2026. */
const TARGET: Record<string, number> = {
  boss_gorgon: 0.55, boss_sylla: 0.07, boss_pyrrhos: 0.18, boss_kurokage: 0.14, boss_valkyrie: 0.04,
  boss_maximus: 0.14, boss_boreas: 0.03, boss_drakonis: 0.04, boss_kronos: 0.1,
};
function rate(bossIdx: number, m: number | undefined, N: number, seedBase: number) {
  const boss = BOSSES[bossIdx];
  const bb = createBossBrute(boss, m);
  const parClasse = [0, 0, 0, 0, 0];
  let w = 0;
  for (let k = 0; k < N; k++) {
    const p = generateRivalBrute('Joueur' + (k % 12), boss.level, 3000 + k, CLASSES[k % 5]);
    const s = new CombatSession(p, bb, boss.arenaId, seedBase + k);
    s.runToCompletion();
    if (s.winner === 'left') { w++; parClasse[k % 5]++; }
  }
  return { taux: w / N, parClasse: parClasse.map((x) => Math.round((500 * x) / N)) };
}
const [mode = 'verifier', un] = (process.argv[2] ?? 'verifier').split(':').concat(process.argv[3] ?? []);
for (let i = 0; i < BOSSES.length; i++) {
  const b = BOSSES[i];
  if (un && b.id !== un) continue;
  const ligne = (m: number | undefined, titre: string) => {
    const r = rate(i, m, 1500, 9e6);
    console.log(`${b.name.padEnd(24)} niv ${String(b.level).padStart(2)}  ${titre}  ${(100 * r.taux).toFixed(1).padStart(5)} % (visé ${(TARGET[b.id] * 100).toFixed(0)})   glad/bers/arch/arca/ass ${r.parClasse.join(' ')}`);
  };
  if (mode !== 'regler') { ligne(undefined, `×${getChampionProfile(b.id)?.powerMult}`); continue; }
  let lo = 0.4, hi = 2.4;
  for (let it = 0; it < 9; it++) {
    const mid = (lo + hi) / 2;
    if (rate(i, mid, 700, 1e6 + it * 1e4).taux > TARGET[b.id]) lo = mid; else hi = mid;
  }
  const m = Math.round(((lo + hi) / 2) * 100) / 100;
  ligne(m, `powerMult: ${m}`);
}
