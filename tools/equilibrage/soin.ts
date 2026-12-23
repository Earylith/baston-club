// Ce que vaut le soin mis à s'équiper : chaque soin contre chaque soin, en victoires et en points de classement,
// et ce que l'étiquette de l'Arène (Favorable, Équilibré, Défi, Redoutable) annonce vraiment.  argument : le niveau
const { generateRivalBrute } = await import('../../src/game/bruteGenerator.ts') as any;
const { computePowerRating, getPowerMatchupLabel } = await import('../../src/game/balance.ts') as any;
const { CombatSession } = await import('../../src/game/combatEngine.ts');
const CL = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const L = +process.argv[2]; const N = 1500;
const ligne: string[] = [];
const par: Record<string, [number, number]> = {};
for (const moi of [0, 1, 2]) for (const lui of [0, 1, 2]) {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const a = generateRivalBrute(`Moi${k % 80}`, L, k % 80, CL[k % 5], undefined, moi), b = generateRivalBrute(`Lui${k % 97}`, L, 200 + (k % 97), CL[(k * 3 + 1) % 5], undefined, lui);
    const S = new CombatSession(a, b, 'colosseum', 7000 + k); S.runToCompletion(); const g = S.winner === 'left'; if (g) w++;
    const lab = getPowerMatchupLabel(computePowerRating(a), computePowerRating(b)).label; (par[lab] ??= [0, 0])[1]++; if (g) par[lab][0]++;
  }
  const p = w / N; ligne.push(`${moi}→${lui} ${Math.round(100 * p)} % (${Math.round(400 * Math.log10(p / (1 - p)))})`);
}
console.log(`niv ${L} : ${ligne.join('  ')}\n        ${Object.entries(par).map(([k, [w, n]]) => `${k} ${Math.round(100 * w / n)} % sur ${n}`).join('  ')}`);
