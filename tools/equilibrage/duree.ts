// Durée des combats : actions par camp, dégâts par action, part de chaque source.  arg : chemin du dossier src
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const base = pathToFileURL(resolve(process.argv[2] ?? 'src') + '/').href;
const { generateRivalBrute, computeEffectiveStats } = await import(base + 'game/bruteGenerator.ts');
const { CombatSession } = await import(base + 'game/combatEngine.ts');
const CL = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
for (const niv of (process.argv[3] ?? '1,10,30,50,70').split(',').map(Number)) {
  let actions = 0, dmg = 0, n = 0, hp = 0, court = 0, furie = 0;
  const N = 400;
  for (let k = 0; k < N; k++) {
    const a = generateRivalBrute(`Dur${k % 40}`, niv, 100 + (k % 40), CL[k % 5]);
    const b = generateRivalBrute(`Ree${k % 40}`, niv, 300 + (k % 40), CL[(k * 3 + 1) % 5]);
    const S = new CombatSession(a, b, 'colosseum', 900 + k);
    hp += (S.left.maxHp + S.right.maxHp) / 2 / N;
    S.runToCompletion();
    let act = 0;
    for (const e of S.events) {
      if (e.damage > 0 && e.type !== 'dot_tick' && !e.actorIsPet) { dmg += e.damage; n++; }
      if (!e.actorIsPet && !['dot_tick', 'buff', 'ko', 'pet_attack', 'intro', 'counter'].includes(e.type) && !(e.comboIndex > 1)) act++;
      if (e.type === 'furie') furie += e.damage / N;
    }
    actions += act / 2 / N;
    if (act <= 6) court++;
  }
  console.log(`niv ${String(niv).padEnd(3)} PV ${hp.toFixed(0).padEnd(5)} actions par camp ${actions.toFixed(1)}  dégâts par coup ${(dmg / n).toFixed(0)} (${(100 * dmg / n / hp).toFixed(0)} % des PV)  combats de 3 actions ou moins : ${(100 * court / N).toFixed(0)} %`);
}
