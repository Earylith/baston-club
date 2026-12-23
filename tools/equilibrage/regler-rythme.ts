// Règle la table DAMAGE_PACE de src/game/balance.ts : la part des dégâts infligée qui donne la durée visée.
//   npx tsx tools/equilibrage/regler-rythme.ts [combats par mesure]      affiche la ligne à recopier
import { DAMAGE_PACE, DAMAGE_PACE_LEVELS } from '../../src/game/balance.ts';
import { generateRivalBrute } from '../../src/game/bruteGenerator.ts';
import { CombatSession } from '../../src/game/combatEngine.ts';

const N = Number(process.argv[2] ?? 220);
/** actions par camp visées à chaque niveau d'appui */
const VISE = [4.6, 5.4, 6.4, 6.9, 7.1, 7.1, 7.1, 7.1, 7.1];
const CL = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'] as const;

function mesure(niv: number): { actions: number; court: number } {
  let actions = 0, court = 0;
  for (let k = 0; k < N; k++) {
    const a = generateRivalBrute(`Dur${k % 40}`, niv, 100 + (k % 40), CL[k % 5]);
    const b = generateRivalBrute(`Ree${k % 40}`, niv, 300 + (k % 40), CL[(k * 3 + 1) % 5]);
    const S = new CombatSession(a, b, 'colosseum', 900 + k);
    S.runToCompletion();
    let act = 0;
    for (const e of S.events) {
      if (!e.actorIsPet && !['dot_tick', 'buff', 'ko', 'pet_attack', 'intro', 'counter'].includes(e.type) && !((e.comboIndex ?? 0) > 1)) act++;
    }
    actions += act / 2 / N;
    if (act <= 6) court++;
  }
  return { actions, court: court / N };
}

DAMAGE_PACE_LEVELS.forEach((niv, i) => {
  let m = mesure(niv);
  for (let tour = 0; tour < 5; tour++) {
    DAMAGE_PACE[i] = Math.max(0.12, Math.min(1.2, DAMAGE_PACE[i] * (m.actions / VISE[i]) ** 1.15));
    m = mesure(niv);
  }
  console.log(`niv ${String(niv).padEnd(3)} ×${DAMAGE_PACE[i].toFixed(3)}  actions ${m.actions.toFixed(1)} (visé ${VISE[i]})  courts ${(m.court * 100).toFixed(0)} %`);
});
console.log(`export const DAMAGE_PACE = [${DAMAGE_PACE.map((x) => x.toFixed(3)).join(', ')}];`);
