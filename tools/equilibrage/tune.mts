// Réglage automatique de CLASS_POWER_CURVE : tsx tune.mts [iterations] [combats par paire]
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'C:/Users/valen/Downloads/brutus';
const imp = (p: string) => import(pathToFileURL(path.join(ROOT, 'src/game', p)).href);
const { CombatSession } = await imp('combatEngine.ts');
const { generateRivalBrute } = await imp('bruteGenerator.ts');
const bal = await imp('balance.ts');

const ITER = Number(process.argv[2] ?? 8);
const T0 = Date.now();
const FPP = Number(process.argv[3] ?? 600);
type Cls = 'gladiateur' | 'berserker' | 'archer' | 'arcaniste' | 'assassin';
const CLASSES: Cls[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const LEVELS: number[] = bal.CLASS_POWER_LEVELS;
const POOL = Number(process.argv[4] ?? 120);
let PREFIX = "Tune";

const pools = new Map<string, any[]>();
function pool(cls: Cls, level: number): any[] {
  const key = `${PREFIX}_${cls}_${level}`;
  if (pools.has(key)) return pools.get(key)!;
  const out: any[] = [];
  for (let salt = 0; out.length < POOL; salt++) out.push(generateRivalBrute(`${PREFIX}${salt}`, level, salt + (PREFIX === "Tune" ? 0 : 50000), cls));
  pools.set(key, out);
  return out;
}

function measure(level: number, seedBase: number, fpp: number) {
  const by: Record<string, { w: number; g: number }> = {};
  for (const c of CLASSES) by[c] = { w: 0, g: 0 };
  let turns = 0, n = 0;
  for (let i = 0; i < CLASSES.length; i++) {
    for (let j = i + 1; j < CLASSES.length; j++) {
      const A = pool(CLASSES[i], level), B = pool(CLASSES[j], level);
      for (let k = 0; k < fpp; k++) {
        const a = A[(k + seedBase) % A.length], b = B[(k * 7 + 3 + seedBase) % B.length];
        const swap = k % 2 === 1;
        const s = new CombatSession(swap ? b : a, swap ? a : b, 'colosseum', seedBase * 7777 + level * 1000003 + i * 7919 + j * 104729 + k);
        s.runToCompletion();
        turns += s.turn; n++;
        const aWon = (s.winner === 'left') !== swap;
        by[CLASSES[i]].g++; by[CLASSES[j]].g++;
        by[aWon ? CLASSES[i] : CLASSES[j]].w++;
      }
    }
  }
  return { rates: CLASSES.map((c) => (100 * by[c].w) / by[c].g), turns: turns / n };
}

const fmt = (r: number[]) => r.map((x) => x.toFixed(1).padStart(6)).join('');
for (let it = 1; it <= ITER; it++) {
  const gain = it <= 3 ? 0.7 : it <= 6 ? 0.5 : 0.35;
  let worst = 0;
  const lines: string[] = [];
  LEVELS.forEach((level, li) => {
    const { rates, turns } = measure(level, it * 13, FPP);
    worst = Math.max(worst, ...rates.map((r) => Math.abs(r - 50)));
    lines.push(`  niv ${String(level).padStart(2)} (${turns.toFixed(1)} tours) ${fmt(rates)}`);
    CLASSES.forEach((c, ci) => {
      const cur = bal.CLASS_POWER_CURVE[c][li];
      bal.CLASS_POWER_CURVE[c][li] = Math.max(0.6, Math.min(1.6, cur * (1 + (gain * (50 - rates[ci])) / 100)));
    });
    // Moyenne géométrique ramenée à 1 : on ne change que l'écart entre classes, pas la durée des combats.
    const gm = Math.exp(CLASSES.reduce((x, c) => x + Math.log(bal.CLASS_POWER_CURVE[c][li]), 0) / CLASSES.length);
    for (const c of CLASSES) bal.CLASS_POWER_CURVE[c][li] /= gm;
  });
  // Lissage léger entre points voisins (espace logarithmique) : la grille est dense, le bruit de mesure ne doit pas faire de dents de scie.
  for (const c of CLASSES) {
    const v = bal.CLASS_POWER_CURVE[c].map((x: number) => Math.log(x));
    // Pas de lissage avant le niveau 12 : chaque niveau y débloque des objets différents selon la classe.
    const out = v.map((x: number, i: number) => (i === 0 || i === v.length - 1 || LEVELS[i] < 12 ? x : 0.2 * v[i - 1] + 0.6 * x + 0.2 * v[i + 1]));
    out.forEach((x: number, i: number) => (bal.CLASS_POWER_CURVE[c][i] = Math.exp(x)));
  }
  console.log(`itération ${it} (pire écart mesuré avant correction : ${worst.toFixed(1)})`);
  console.log(lines.join('\n'));
}

console.log('\nCourbe obtenue :');
for (const c of CLASSES) {
  console.log(`  ${c}: [${bal.CLASS_POWER_CURVE[c].map((x: number) => x.toFixed(3)).join(', ')}],`);
}

// Validation sur d'autres graines et des niveaux intermédiaires jamais réglés
console.log('\nValidation (graines neuves, niveaux intermédiaires) :       ' + CLASSES.map((c) => c.slice(0, 5).padStart(6)).join(''));
let worstV = 0;
PREFIX = "Val";
for (const level of [13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 65, 67, 69, 71, 73, 74]) {
  const { rates, turns } = measure(level, 991, FPP);
  worstV = Math.max(worstV, ...rates.map((r) => Math.abs(r - 50)));
  console.log(`  niv ${String(level).padStart(2)} (${turns.toFixed(1)} tours)${' '.repeat(28)}${fmt(rates)}`);
}
console.log(`pire écart à 50 % en validation : ${worstV.toFixed(1)} (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
