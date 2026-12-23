// Cherche le réglage fin (BUILD_POWER, src/game/builds.ts) d'une voie : par combien multiplier l'affinité de
// chacune de ses quatre armes pour qu'elle vaille la voie classique de sa classe (et 50 %) sur toute sa période.
//   npx tsx tools/equilibrage/regler-voies.ts <voie> [combats par essai] [essais]
//   node tools/equilibrage/paralleles.mjs regler-voies.ts gladiateur_duelliste,gladiateur_paladin,… 600 5
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { BUILDS, BUILD_POWER, standardBuild } from '../../src/game/builds';
import { WEAPONS } from '../../src/game/catalog';
import { CombatSession } from '../../src/game/combatEngine';
import type { WeaponScaling } from '../../src/game/attributes';
import type { Brute, BuildClassId } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
/** niveaux où l'on mesure chaque arme : au premier et au dernier tiers de sa période */
const NIVEAUX = [[13, 18], [27, 34], [45, 53], [63, 71]];
/** points de victoire gagnés quand le réglage est multiplié par 2,7 : l'ordre de grandeur de départ */
const PENTE = 35;
const voie = BUILDS[process.argv[2]];
const N = Number(process.argv[3] ?? 600);
const ESSAIS = Number(process.argv[4] ?? 5);
const armes = Object.values(WEAPONS).filter((w) => w.build === voie.id).sort((a, b) => a.minLevel! - b.minLevel!);
const mults: number[] = [...(BUILD_POWER[voie.id] ?? [1, 1, 1, 1])];
const poser = () =>
  armes.forEach((w, i) => {
    w.scaling = Object.fromEntries(Object.entries(voie.scaling!).map(([k, v]) => [k, v * mults[i]])) as WeaponScaling;
  });

function taux(moi: Brute[], champ: Brute[], niveau: number): number {
  let w = 0;
  const n = Math.round(N / 2);
  for (let k = 0; k < n; k++) {
    const p = moi[k % moi.length];
    const r = champ[(k * 7 + 3) % champ.length];
    const inverse = k % 2 === 1;
    const S = new CombatSession(inverse ? r : p, inverse ? p : r, 'colosseum', 61000 + niveau * 131 + k);
    S.runToCompletion();
    if ((S.winner === 'left') !== inverse) w++;
  }
  return (100 * w) / n;
}
const trace: string[] = [];
NIVEAUX.forEach((niveaux, rang) => {
  const champs = niveaux.map((n) => Array.from({ length: 100 }, (_, k) => generateRivalBrute(`Champ${k}`, n, 9000 + k, CLASSES[k % 5])));
  const groupe = (v: string, n: number) => Array.from({ length: 24 }, (_, s) => generateRivalBrute(`Voie${s}`, n, 5200 + s, voie.classId, v));
  const moyenne = (v: string) => niveaux.reduce((t, n, i) => t + taux(groupe(v, n), champs[i], n), 0) / niveaux.length;
  const cible = (moyenne(standardBuild(voie.classId).id) + 50) / 2;
  // Chaque essai donne un point (réglage, victoires). La droite qui passe au mieux par TOUS les points dit
  // quel réglage atteint la cible : un tirage chanceux ne décide de rien à lui seul.
  const points: { x: number; y: number }[] = [];
  const solution = () => {
    const mx = points.reduce((t, p) => t + p.x, 0) / points.length;
    const my = points.reduce((t, p) => t + p.y, 0) / points.length;
    const sxx = points.reduce((t, p) => t + (p.x - mx) ** 2, 0);
    const sxy = points.reduce((t, p) => t + (p.x - mx) * (p.y - my), 0);
    const pente = Math.max(10, (sxy + 0.02 * PENTE) / (sxx + 0.02));
    return Math.max(0.35, Math.min(2.6, Math.exp(mx + (cible - my) / pente)));
  };
  let essai = mults[rang];
  for (let i = 0; i < ESSAIS; i++) {
    mults[rang] = essai;
    // l'arme suivante n'est pas encore réglée : on la suppose comme celle-ci
    for (let j = rang + 1; j < 4; j++) mults[j] = essai;
    poser();
    points.push({ x: Math.log(essai), y: moyenne(voie.id) });
    // les essais encadrent la solution, pour que la droite soit bien tenue
    essai = solution() * [1.12, 0.88, 1.08, 0.92][i % 4];
  }
  mults[rang] = solution();
  for (let j = rang + 1; j < 4; j++) mults[j] = mults[rang];
  trace.push(`${mults[rang].toFixed(2)} (vise ${cible.toFixed(0)} ; essais ${points.map((p) => `${Math.exp(p.x).toFixed(2)}→${p.y.toFixed(0)}`).join(' ')})`);
});
console.log(`  ${voie.id}: [${mults.map((m) => m.toFixed(2)).join(', ')}], // ${trace.join(' ')}`);
