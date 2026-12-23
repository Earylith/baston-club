// Ce que vaut chaque effet secondaire d'une pièce (critique, esquive, vol de vie…), au même prix de fabrication :
// on ajoute au combattant l'équivalent de trois effets principaux et on compte les victoires gagnées.
//   node tools/equilibrage/objets-tableau.mjs 30,70 600 x effets.ts
// Repère : les effets doivent rapporter à peu près autant les uns que les autres à la classe qui les cherche.
import { generateRivalBrute, LEVEL_UP_TUNING } from '../../src/game/bruteGenerator';
import { getClassBuilds } from '../../src/game/builds';
import { GEAR } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import { applyEffect, GearEffect } from '../../src/game/gearRecipes';
import type { Brute, BuildClassId, GearDef } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [niv, cl] = (process.argv[2] ?? '30:gladiateur').split(':');
const niveau = Number(niv);
const cls = cl as BuildClassId;
const N = Number(process.argv[3] ?? 600);
/** trois effets principaux du rang de ce niveau */
const SEC = 3 * (niveau < 18 ? 0.1 : niveau < 40 ? 0.14 : niveau < 56 ? 0.17 : 0.2);
const champ = Array.from({ length: 80 }, (_, k) => generateRivalBrute(`Champ${k}`, niveau, 7000 + k, CLASSES[k % 5]));
const miens = getClassBuilds(cls).flatMap((v, i) => Array.from({ length: i === 0 ? 8 : 4 }, (_, s) => generateRivalBrute(`Obj${s}`, niveau, 5200 + s, cls, v.id)));

let numero = 0;
function avec(b: Brute, ajout: (g: GearDef) => void): Brute {
  // un objet d'essai porté dans l'emplacement main gauche s'il est libre, sinon à la place de l'amulette, avec ses bonus d'origine
  const slot = 'amulet';
  const old = b.equippedGear?.[slot];
  const base: GearDef = old ? { ...GEAR[old], props: { ...GEAR[old].props } } : ({ id: 'x', name: 'x', slot, rarity: 'rare', price: 0, description: '', accentColor: '#fff', statBonuses: {} } as GearDef);
  const plus = { statBonuses: {} } as GearDef;
  ajout(plus);
  const id = `essai_${numero++}`;
  const g = { ...base, id, statBonuses: { ...base.statBonuses } } as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(plus)) if (typeof v === 'number') g[k] = ((g[k] as number) ?? 0) + v;
  for (const [k, v] of Object.entries(plus.statBonuses)) (g.statBonuses as Record<string, number>)[k] = ((g.statBonuses as Record<string, number>)[k] ?? 0) + (v as number);
  GEAR[id] = g as unknown as GearDef;
  const suit = <T,>(m: Record<string, T> | undefined) => (old && m?.[old] !== undefined ? { ...m, [id]: m[old] } : m);
  return { ...b, equippedGear: { ...b.equippedGear, [slot]: id }, ownedGear: [...(b.ownedGear ?? []), id], gearGems: suit(b.gearGems), gearEnchants: suit(b.gearEnchants) };
}
function taux(l: Brute[]): number {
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
// même amulette copiée, sans ajout : la copie sort de son ensemble, la référence aussi
const base = taux(miens.map((b) => avec(b, () => {})));
console.log(`base|base|${cls}|${base.toFixed(1)}`);
const EFFETS: GearEffect[] = ['dr', 'block', 'counter', 'crit', 'critDmg', 'dodge', 'lifesteal', 'spell', 'rageGain', 'posture', 'startRage', 'regen'];
for (const e of EFFETS) console.log(`effet|${e}|${cls}|${(taux(miens.map((b) => avec(b, (g) => applyEffect(g, e, SEC)))) - base).toFixed(1)}`);
const P = Math.round((niveau < 18 ? 7 : niveau < 40 ? 10.5 : niveau < 56 ? 16 : 22) * 1.5);
const HP = Math.round((niveau < 18 ? 38 : niveau < 40 ? 54 : niveau < 56 ? 78 : 100) * 0.8);
console.log(`effet|points (${'1,5 pièce'})|${cls}|${(taux(miens.map((b) => { const s = b.stats; const k = (['strength', 'agility', 'speed', 'intelligence'] as const).slice().sort((x, y) => s[y] - s[x])[0]; return avec(b, (g) => { g.statBonuses[k] = P; }); })) - base).toFixed(1)}`);
console.log(`effet|PV (une pièce)|${cls}|${(taux(miens.map((b) => avec(b, (g) => { g.statBonuses.hp = HP; }))) - base).toFixed(1)}`);
void LEVEL_UP_TUNING;
