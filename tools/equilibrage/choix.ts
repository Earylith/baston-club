// Ce que pèse chaque choix du joueur : un combattant bien construit affronte des rivaux ordinaires de son niveau, puis on
// lui retire ou on lui gâche UN choix à la fois. L'écart dit ce que ce choix lui rapportait, en victoires sur 100.
//   npx tsx tools/equilibrage/choix.ts <niveau> [combats]
//   node tools/equilibrage/paralleles.mjs choix.ts 15,30,60 1500
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
import { GEAR, SKILLS, WEAPONS } from '../../src/game/catalog';
import { getItemMinLevel } from '../../src/game/balance';
import type { Brute, BruteStats, BuildClassId, SkillId, WeaponId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const niveau = Number(process.argv[2] ?? 30), N = Number(process.argv[3] ?? 1500);
const champ = Array.from({ length: 150 }, (_, k) => generateRivalBrute(`Rival${k}`, niveau, 9000 + k, CLASSES[k % 5], undefined, 1));
const moi = Array.from({ length: 60 }, (_, k) => generateRivalBrute(`Moi${k}`, niveau, 4000 + k, CLASSES[k % 5], undefined, 2));

function taux(change: (b: Brute, k: number) => Brute): number {
  let w = 0;
  const equipe = moi.map((b, k) => change({ ...b, stats: { ...b.stats } }, k));
  for (let k = 0; k < N; k++) {
    const p = equipe[k % 60], r = champ[(k * 7 + 3) % 150], inverse = k % 2 === 1;
    const s = new CombatSession(inverse ? r : p, inverse ? p : r, 'colosseum', 31000 + niveau * 977 + k);
    s.runToCompletion();
    if ((s.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}

const CARAC = ['strength', 'agility', 'speed', 'intelligence'] as const;
/** les quatre caractéristiques mélangées : la meilleure prend la valeur de la plus faible, et ainsi de suite */
const inverser = (s: BruteStats): BruteStats => {
  const ordre = [...CARAC].sort((a, b) => s[a] - s[b]);
  const out = { ...s };
  ordre.forEach((c, i) => (out[c] = s[ordre[3 - i]]));
  return out;
};
/** la plus ancienne arme de sa classe à la place de la sienne */
const vieille = (b: Brute): WeaponId[] => {
  const l = Object.values(WEAPONS).filter((w) => w.allowedClasses?.includes(b.originId as BuildClassId) && getItemMinLevel(w) <= Math.max(1, niveau * 0.5));
  l.sort((x, y) => getItemMinLevel(y) - getItemMinLevel(x));
  return l.slice(0, Math.max(1, b.weapons.length)).map((w) => w.id as WeaponId);
};
const passifs = (b: Brute): SkillId[] => b.skills.filter((s) => SKILLS[s]?.kind !== 'active');
const essais: [string, (b: Brute, k: number) => Brute][] = [
  ['caractéristiques réparties à l’envers', (b) => ({ ...b, stats: inverser(b.stats) })],
  ['armes deux fois trop anciennes', (b) => { const w = vieille(b); return { ...b, weapons: w, favoriteWeapon: w[0] ?? null, weaponUpgrades: {}, weaponQuality: {} }; }],
  ['aucune forge', (b) => ({ ...b, weaponUpgrades: {}, gearUpgrades: {} })],
  ['aucune pièce d’équipement', (b) => ({ ...b, equippedGear: {}, gearGems: {}, gearEnchants: {} })],
  ['pièces sans propriété ni ensemble', (b) => {
    const eq = { ...(b.equippedGear ?? {}) } as Record<string, string | undefined>;
    for (const [slot, id] of Object.entries(eq)) {
      const g = id ? GEAR[id as keyof typeof GEAR] : null;
      if (!g || !(g as { props?: unknown; theme?: string }).props) continue;
      const autre = Object.values(GEAR).filter((x) => x.slot === g.slot && x.allowedClasses?.includes(b.originId as BuildClassId) && !(x as { props?: unknown }).props && getItemMinLevel(x) <= getItemMinLevel(g) + 2)
        .sort((x, y) => getItemMinLevel(y) - getItemMinLevel(x))[0];
      eq[slot] = autre?.id;
    }
    return { ...b, equippedGear: eq as Brute['equippedGear'] };
  }],
  ['ni gemmes ni runes', (b) => ({ ...b, gearGems: {}, gearEnchants: {} })],
  ['aucun talent', (b) => ({ ...b, talents: undefined })],
  ['aucune technique', (b) => ({ ...b, skills: passifs(b), equippedSpells: [] })],
  ['aucun passif', (b) => ({ ...b, skills: b.skills.filter((s) => SKILLS[s]?.kind === 'active') })],
  ['aucun familier', (b) => ({ ...b, pets: [] })],
];
const plein = taux((b) => b);
console.log(`\nniveau ${niveau} : bien construit, il gagne ${plein.toFixed(0)} % contre des rivaux ordinaires`);
for (const [nom, f] of essais) console.log(`  ${nom.padEnd(40)} ${(taux(f) - plein).toFixed(0).padStart(4)}`);
