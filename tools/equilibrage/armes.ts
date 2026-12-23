// Chaque arme d'une classe dans les mains d'un même combattant ordinaire : aucune ne doit écraser les autres.
//   npx tsx tools/equilibrage/armes.ts <niveau:classe> [combats]
import { canClassUseItem } from '../../src/game/balance';
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { WEAPON_LIST } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const [n, c] = (process.argv[2] ?? '60:assassin').split(':');
const niveau = Number(n), classe = c as BuildClassId, N = Number(process.argv[3] ?? 240);
const juges = Array.from({ length: 150 }, (_, k) => generateRivalBrute(`Juge${k}`, niveau, 41000 + k, CLASSES[k % 5]));
const porteurs = Array.from({ length: 40 }, (_, k) => generateRivalBrute(`Arme${k}`, niveau, 700 + k, classe, undefined, 1));
const taux = (arme?: string) => {
  let g = 0;
  for (let k = 0; k < N; k++) {
    const b = structuredClone(porteurs[k % 40]) as Brute;
    if (arme) {
      const forge = Math.max(0, ...Object.values(b.weaponUpgrades ?? {}));
      const qualite = b.weaponQuality?.[b.favoriteWeapon!];
      b.weapons = [arme, ...b.weapons.filter((w) => w !== arme).slice(0, 4)] as Brute['weapons'];
      b.favoriteWeapon = arme as Brute['favoriteWeapon'];
      b.weaponUpgrades = { ...b.weaponUpgrades, [arme]: forge };
      if (qualite) b.weaponQuality = { ...b.weaponQuality, [arme]: qualite };
    }
    const gauche = k % 2 === 0, j = juges[k % 150];
    const s = new CombatSession(gauche ? b : j, gauche ? j : b, 'colosseum', 9100 + k);
    s.runToCompletion();
    if (s.winner === (gauche ? 'left' : 'right')) g++;
  }
  return Math.round((100 * g) / N);
};
const l = WEAPON_LIST.filter((w) => (w.minLevel ?? 1) <= niveau && (w.minLevel ?? 1) >= niveau - 18 && canClassUseItem(w, classe));
console.log(`${niveau} ${classe} : la sienne ${taux()} %`);
console.log(l.map((w) => ({ w, t: taux(w.id) })).sort((a, b) => b.t - a.t).map(({ w, t }) => `${w.name} (${w.minLevel}) ${t}`).join(' · '));
