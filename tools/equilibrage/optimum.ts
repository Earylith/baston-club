// Cherche le combattant le plus fort possible d'une classe à un niveau : points, arme, pièces, gemmes et runes
// changent au hasard, on garde ce qui gagne davantage. Sert à repérer les combinaisons abusives.
//   npx tsx tools/equilibrage/optimum.ts <niveau:classe> [essais] [combats par essai]
//   node tools/equilibrage/paralleles.mjs optimum.ts 30:gladiateur,30:berserker,… 90 110
// Repère : un personnage optimisé doit rester sous 75 à 80 % de victoires contre des rivaux ordinaires.
import { writeFileSync } from 'node:fs';
import { canClassUseItem, getItemMinLevel } from '../../src/game/balance';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { getClassBuilds } from '../../src/game/builds';
import { GEAR, WEAPONS } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import { computeFullCombatStats } from '../../src/game/combatStats';
import { ENCHANTS, GEMS } from '../../src/game/crafting';
import { getSpentPoints, RESPEC_STATS, StatPoints, statsWithPoints, sumPoints } from '../../src/game/respec';
import type { Brute, BuildClassId, EnchantId, GearSlot, GemId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [niv, cl] = (process.argv[2] ?? '30:gladiateur').split(':');
const niveau = Number(niv);
const cls = cl as BuildClassId;
const ESSAIS = Number(process.argv[3] ?? 90);
const N = Number(process.argv[4] ?? 110);
let graine = niveau * 97 + CLASSES.indexOf(cls) * 13 + Number(process.argv[5] ?? 1);
const alea = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
const un = <T,>(l: T[]): T => l[Math.floor(alea() * l.length)];

const champ = Array.from({ length: 60 }, (_, k) => generateRivalBrute(`Champ${k}`, niveau, 7000 + k, CLASSES[k % 5]));
const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
const pieces = Object.fromEntries(SLOTS.map((s) => [s, Object.values(GEAR).filter((g) => g.slot === s && canClassUseItem(g, cls) && getItemMinLevel(g) <= niveau && getItemMinLevel(g) > niveau - 26)])) as Record<GearSlot, (typeof GEAR)[string][]>;
const armes = Object.values(WEAPONS).filter((w) => canClassUseItem(w, cls) && getItemMinLevel(w) <= niveau && getItemMinLevel(w) > niveau - 30);
const themes = [...new Set(Object.values(pieces).flat().map((g) => g.theme).filter(Boolean))] as string[];
const gemmes = Object.keys(GEMS) as GemId[];
const runes = Object.keys(ENCHANTS) as EnchantId[];

/** Adversaires jamais vus pendant la recherche : eux seuls jugent le résultat. */
const juges = Array.from({ length: 150 }, (_, k) => generateRivalBrute(`Juge${k}`, niveau, 41000 + k, CLASSES[k % 5]));

function taux(b: Brute, n: number, decal: number, face = champ): number {
  let w = 0;
  for (let k = 0; k < n; k++) {
    const r = face[(k * 7 + 3) % face.length];
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : b, inverse ? b : r, 'colosseum', decal + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / n;
}
/** met une pièce à la place d'une autre : même forge, même gemme et même rune (jamais une de plus que les rivaux) */
function porter(b: Brute, slot: GearSlot, id: string): Brute {
  const old = b.equippedGear?.[slot];
  const tier = old ? b.gearUpgrades?.[old] ?? 0 : Math.max(0, ...Object.values(b.gearUpgrades ?? {}));
  const gem = old && b.gearGems?.[old];
  const rune = old && b.gearEnchants?.[old];
  return {
    ...b,
    equippedGear: { ...b.equippedGear, [slot]: id },
    ownedGear: [...(b.ownedGear ?? []), id],
    gearUpgrades: { ...b.gearUpgrades, [id]: tier },
    gearGems: gem ? { ...b.gearGems, [id]: gem } : b.gearGems,
    gearEnchants: rune ? { ...b.gearEnchants, [id]: rune } : b.gearEnchants,
  };
}
function muter(b: Brute): Brute {
  const x = alea();
  if (x < 0.3) {
    const p: StatPoints = { ...getSpentPoints(b) };
    const de = un(RESPEC_STATS.filter((k) => p[k] > 0));
    const vers = un(RESPEC_STATS.filter((k) => k !== de));
    const q = Math.max(1, Math.round(Math.min(p[de], sumPoints(p) * (0.1 + alea() * 0.25))));
    p[de] -= q; p[vers] += q;
    return { ...b, stats: statsWithPoints(b, p) };
  }
  if (x < 0.45) {
    const w = un(armes);
    const tier = Math.max(0, ...Object.values(b.weaponUpgrades ?? {}));
    return { ...b, favoriteWeapon: w.id, weapons: [w.id, ...b.weapons.filter((i) => i !== w.id)].slice(0, 5), weaponUpgrades: { ...b.weaponUpgrades, [w.id]: tier } };
  }
  if (x < 0.65) { const s = un(SLOTS); return pieces[s].length ? porter(b, s, un(pieces[s]).id) : b; }
  if (x < 0.82) {
    // deux ou quatre pièces du même ensemble
    const t = un(themes); let r = b; let reste = alea() < 0.5 ? 2 : 4;
    for (const s of SLOTS.slice(0, 5).sort(() => alea() - 0.5)) {
      const g = pieces[s].filter((i) => i.theme === t).sort((a, c) => getItemMinLevel(c) - getItemMinLevel(a))[0];
      if (g && reste > 0) { r = porter(r, s, g.id); reste--; }
    }
    return r;
  }
  if (x < 0.91) { const g = un(gemmes); return { ...b, gearGems: Object.fromEntries(Object.keys(b.gearGems ?? {}).map((k) => [k, alea() < 0.75 ? g : b.gearGems![k]])) }; }
  const e = un(runes);
  return { ...b, gearEnchants: Object.fromEntries(Object.keys(b.gearEnchants ?? {}).map((k) => [k, alea() < 0.75 ? e : b.gearEnchants![k]])) };
}

// Départ : la meilleure des quatre voies
let meilleur = generateRivalBrute('Type0', niveau, 5200, cls, getClassBuilds(cls)[0].id);
let score = -1;
for (const v of getClassBuilds(cls)) for (let s = 0; s < 3; s++) {
  // armes de qualité normale : on mesure les choix du joueur, pas sa chance au tirage
  const b: Brute = { ...generateRivalBrute(`Type${s}`, niveau, 5200 + s, cls, v.id), weaponQuality: {} };
  const t = taux(b, N, 90000);
  if (t > score) { score = t; meilleur = b; }
}
const depart = taux(meilleur, 600, 200000, juges);
for (let i = 0; i < ESSAIS; i++) {
  const b = muter(meilleur);
  const t = taux(b, N, 90000);
  if (t > score) { score = t; meilleur = b; }
}
const fin = taux(meilleur, 900, 200000, juges);
// SORTIE=dossier : garde le personnage trouvé, pour l'étudier (tools/equilibrage/demonter.ts)
if (process.env.SORTIE) writeFileSync(`${process.env.SORTIE}/${niveau}-${cls}.json`, JSON.stringify(meilleur));
const p = getSpentPoints(meilleur);
const f = computeFullCombatStats(meilleur);
const eq = meilleur.equippedGear ?? {};
const compte = (l: string[]) => Object.entries(l.reduce<Record<string, number>>((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})).map(([k, n]) => `${k} ×${n}`).join(', ');
console.log(`niv ${niveau} ${cls.padEnd(11)} départ ${depart.toFixed(0)} % → optimisé ${fin.toFixed(0)} %  | points PV ${p.hp} F ${p.strength} A ${p.agility} R ${p.speed} I ${p.intelligence} | ${WEAPONS[meilleur.favoriteWeapon!]?.name}
     pièces : ${SLOTS.map((s) => (eq[s] ? GEAR[eq[s]!]?.name : '-')).join(' · ')}
     gemmes ${compte(SLOTS.map((s) => eq[s] && meilleur.gearGems?.[eq[s]!]).filter(Boolean) as string[])} | runes ${compte(SLOTS.map((s) => eq[s] && meilleur.gearEnchants?.[eq[s]!]).filter(Boolean) as string[])}
     crit ${(100 * f.critChance).toFixed(0)} esq ${(100 * f.dodgeChance).toFixed(0)} par ${(100 * f.blockChance).toFixed(0)} ctr ${(100 * f.counterChance).toFixed(0)} red ${(100 * f.damageReduction).toFixed(0)} vol ${(100 * f.lifestealRatio).toFixed(0)} | ${f.properties.map((x) => `${x.id} ${(x.value * 100).toFixed(1)}${x.capped ? ' (max)' : ''}`).join(', ')}`);
