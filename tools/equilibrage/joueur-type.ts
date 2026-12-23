// Ce que pèse chaque habitude de jeu face au tableau de l'Arène : npx tsx tools/equilibrage/joueur-type.ts <niveau>
const bg = await import('../../src/game/bruteGenerator.ts');
const { applyLevelUpChoice, autoPickLevelUp, createStarterBrute, generateArenaOpponents, generateLevelUpChoices, generateRivalBrute, getXpForNextLevel, trainBruteStat, getExpectedCraft } = bg as any;
const { CombatSession } = await import('../../src/game/combatEngine.ts');
const { getRivalPetLevel } = await import('../../src/game/pets.ts');
const { getClassBuilds } = await import('../../src/game/builds.ts') as any;
const CL = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'] as const;
const L = +(process.argv[2] ?? 50); const SEEDS = 5, BOARDS = 12;
type V = { nom: string; f: (b: any, ref: any, cls: string) => any };
const base = (b: any, ref: any) => ({ ...b, equippedGear: ref.equippedGear, ownedGear: ref.ownedGear, gearUpgrades: ref.gearUpgrades, weaponUpgrades: b.favoriteWeapon ? { [b.favoriteWeapon]: Object.values(ref.weaponUpgrades)[0] ?? 0 } : {}, petLevels: Object.fromEntries(b.pets.map((p: string) => [p, getRivalPetLevel(L)])) });
const avec = (...k: string[]) => (b: any, ref: any, cls: string) => {
  let r = base(b, ref);
  if (k.includes('maitrise')) r = { ...r, masteryXp: ref.masteryXp };
  if (k.includes('gemmes')) r = { ...r, gearGems: ref.gearGems };
  if (k.includes('runes')) r = { ...r, gearEnchants: ref.gearEnchants };
  if (k.includes('arme')) r = { ...r, weapons: ref.weapons, favoriteWeapon: ref.favoriteWeapon, weaponUpgrades: ref.weaponUpgrades, weaponQuality: ref.weaponQuality };
  if (k.includes('voie')) r = { ...r, build: ref.build };
  if (k.includes('sorts')) r = { ...r, skills: ref.skills, equippedSpells: ref.equippedSpells };
  if (k.includes('camp')) { const main = { gladiateur: 'strength', berserker: 'strength', archer: 'agility', arcaniste: 'intelligence', assassin: 'agility' }[cls]!; r = { ...r, gold: 1e9 }; for (let i = 0; i < L; i++) r = trainBruteStat(r, i % 2 ? 'hp' : main) ?? r; }
  if (k.includes('tout')) r = { ...ref, id: 'j', stats: b.stats };
  return r;
};
const VARS: V[] = [
  { nom: 'outil actuel', f: avec() },
  { nom: '+ maîtrise', f: avec('maitrise') },
  { nom: '+ maîtrise, gemmes', f: avec('maitrise', 'gemmes') },
  { nom: '+ maîtrise, gemmes, runes', f: avec('maitrise', 'gemmes', 'runes') },
  { nom: '… + arme de voie', f: avec('maitrise', 'gemmes', 'runes', 'arme', 'voie') },
  { nom: '… + sorts', f: avec('maitrise', 'gemmes', 'runes', 'arme', 'voie', 'sorts') },
  { nom: 'maîtrise + arme, sans gemmes ni runes', f: avec('maitrise', 'arme', 'voie') },
  { nom: '… + 1 séance de camp par niveau', f: avec('maitrise', 'gemmes', 'runes', 'arme', 'voie', 'camp') },
];
const joueurs: Record<string, { b: any; ref: any }[]> = {};
for (const c of CL) joueurs[c] = Array.from({ length: SEEDS }, (_, s) => {
  const ref = generateRivalBrute('Ref', L, 500 + s, c); let b = { ...createStarterBrute('Valkor', 500 + s, c), build: ref.build };
  while (b.level < L) { b = { ...b, xp: getXpForNextLevel(b.level) }; b = applyLevelUpChoice(b, autoPickLevelUp(b, generateLevelUpChoices(b))); }
  return { b, ref };
});
const boards = Array.from({ length: BOARDS }, (_, n) => generateArenaOpponents(L, n));
for (const v of VARS) {
  const parts: string[] = []; let W = 0, N = 0;
  for (const c of CL) { let w = 0, n = 0; joueurs[c].forEach(({ b, ref }, s) => { const p = v.f(b, ref, c); boards.forEach((bd, no) => bd.forEach((r: any, k: number) => { const S = new CombatSession(p, r, 'colosseum', L * 1e5 + s * 1e4 + no * 10 + k); S.runToCompletion(); if (S.winner === 'left') w++; n++; })); }); W += w; N += n; parts.push(`${c.slice(0, 5)} ${Math.round(100 * w / n)}`); }
  console.log(`niv ${L} ${v.nom.padEnd(40)} ${String(Math.round(100 * W / N)).padStart(3)} %   ${parts.join('  ')}`);
}
