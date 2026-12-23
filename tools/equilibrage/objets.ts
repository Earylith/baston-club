// Ce que vaut chaque gemme, rune, ensemble à thème et pièce unique : les mêmes combattants, qui ne changent que ça.
//   npx tsx tools/equilibrage/objets.ts <niveau:classe> [combats par objet]
//   node tools/equilibrage/objets-tableau.mjs 30,70 320     (toutes les classes en parallèle, tableau trié)
// Sortie : « famille|objet|classe|écart de victoires » par rapport à l'équipement habituel du combattant.
import { canClassUseItem, getItemMinLevel } from '../../src/game/balance';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { getClassBuilds } from '../../src/game/builds';
import { GEAR } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import { ENCHANTS, GEMS } from '../../src/game/crafting';
import type { Brute, BuildClassId, EnchantId, GearSlot, GemId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [niv, cl] = (process.argv[2] ?? '30:gladiateur').split(':');
const niveau = Number(niv);
// « 30:gladiateur » : toute la classe ; « 30:gladiateur_colosse » : une seule voie
const cls = cl.split('_')[0] as BuildClassId;
const voie = cl.includes('_') ? cl : undefined;
const N = Number(process.argv[3] ?? 320);
const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet'];
const champ = Array.from({ length: 80 }, (_, k) => generateRivalBrute(`Champ${k}`, niveau, 7000 + k, CLASSES[k % 5]));
const miens = getClassBuilds(cls).filter((v) => !voie || v.id === voie).flatMap((v, i) => Array.from({ length: voie ? 16 : i === 0 ? 8 : 4 }, (_, s) => generateRivalBrute(`Obj${s}`, niveau, 5200 + s, cls, v.id)));

function taux(change: (b: Brute) => Brute): number {
  const l = miens.map(change);
  let w = 0;
  for (let k = 0; k < N; k++) {
    const b = l[k % l.length];
    const r = champ[(k * 7 + 3) % champ.length];
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : b, inverse ? b : r, 'colosseum', 90000 + niveau * 131 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / N;
}
function porter(b: Brute, slot: GearSlot, id: string): Brute {
  const old = b.equippedGear?.[slot];
  const tier = old ? b.gearUpgrades?.[old] ?? 0 : 0;
  const gem = old ? b.gearGems?.[old] : undefined;
  const rune = old ? b.gearEnchants?.[old] : undefined;
  return {
    ...b,
    equippedGear: { ...b.equippedGear, [slot]: id },
    ownedGear: [...(b.ownedGear ?? []), id],
    gearUpgrades: { ...b.gearUpgrades, [id]: tier },
    gearGems: gem ? { ...b.gearGems, [id]: gem } : b.gearGems,
    gearEnchants: rune ? { ...b.gearEnchants, [id]: rune } : b.gearEnchants,
  };
}
const base = taux((b) => b);
const dire = (famille: string, id: string, t: number) => console.log(`${famille}|${id}|${cl}|${(t - base).toFixed(1)}`);
console.log(`base|base|${cl}|${base.toFixed(1)}`);
const quoi = (process.argv[4] ?? 'gemme,rune,ensemble,unique').split(',');
if (quoi.includes('gemme'))
  for (const g of Object.keys(GEMS) as GemId[]) dire('gemme', g, taux((b) => ({ ...b, gearGems: Object.fromEntries(Object.keys(b.gearGems ?? {}).map((k) => [k, g])) })));
if (quoi.includes('rune'))
  for (const e of Object.keys(ENCHANTS) as EnchantId[]) dire('rune', e, taux((b) => ({ ...b, gearEnchants: Object.fromEntries(Object.keys(b.gearEnchants ?? {}).map((k) => [k, e])) })));
const portables = Object.values(GEAR).filter((g) => canClassUseItem(g, cls) && getItemMinLevel(g) <= niveau);
if (quoi.includes('ensemble'))
  for (const t of [...new Set(portables.map((g) => g.theme).filter(Boolean))] as string[]) {
    const set = SLOTS.map((s) => portables.filter((g) => g.theme === t && g.slot === s).sort((a, b) => getItemMinLevel(b) - getItemMinLevel(a))[0]);
    dire('ensemble', t, taux((b) => set.reduce((x, g, i) => (g && i < 5 ? porter(x, g.slot, g.id) : x), b)));
  }
if (quoi.includes('unique'))
  for (const g of portables.filter((x) => x.unique)) dire('unique', g.id, taux((b) => porter(b, g.slot, g.id)));
