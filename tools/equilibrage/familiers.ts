// Effet d’un familier sur les victoires : combats en miroir (même combattant des deux côtés, un seul a le familier).
// npx tsx tools/equilibrage/familiers.ts 10,30,60 [combats par ligne]
import { CombatSession } from '../../src/game/combatEngine';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { getMaxPetLevelForBrute } from '../../src/game/pets';
import { PetId } from '../../src/game/types';
const only = process.argv[2].split(',').map(Number);
const N = Number(process.argv[3] ?? 300);
const CL = ['gladiateur', 'berserker', 'assassin', 'archer', 'arcaniste'] as const;
const rows: any[] = [];
for (const lvl of only) for (const [pet, mode] of [['chien', 'niv.1'], ['chien', 'max'], ['loup', 'niv.1'], ['loup', 'max'], ['ours', 'niv.1'], ['ours', 'max']] as [PetId, string][]) {
  const pl = mode === 'max' ? getMaxPetLevelForBrute(lvl) : 1;
  let atk = 0, part = 0, zero = 0, wins = 0, dead = 0, f = 0;
  for (let n = 0; n < N; n++) {
    const base = { ...generateRivalBrute('M' + n, lvl, n, CL[n % 5]), pets: [] as PetId[], petLevels: undefined };
    const withPet = { ...base, id: 'avec', pets: [pet], petLevels: { [pet]: pl } };
    const left = n % 2 === 0;
    const s = new CombatSession(left ? withPet : { ...base, id: 'sans' }, left ? { ...base, id: 'sans' } : withPet, 'colosseum', 9000 + n);
    let g = 0; while (!s.finished && g++ < 400) s.advanceOrStep(false);
    const me = left ? s.left : s.right; const foe = left ? s.right : s.left;
    const ev = s.events.filter((e) => e.type === 'pet_attack');
    atk += ev.length; if (!ev.length) zero++;
    part += ev.reduce((t, e) => t + e.damage, 0) / foe.maxHp;
    if (me.hp > 0) wins++; if (me.petHp <= 0) dead++; f++;
  }
  rows.push({ niv: lvl, pet, entrain: `${mode} (${pl})`, attaques: (atk / f).toFixed(1), jamais: Math.round((100 * zero) / f) + ' %', partPV: ((100 * part) / f).toFixed(1) + ' %', mort: Math.round((100 * dead) / f) + ' %', victoires: Math.round((100 * wins) / f) + ' %' });
}
console.table(rows);
