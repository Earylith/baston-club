// Règle CLASS_POWER_CURVE (src/game/balance.ts) : tous les niveaux d'appui en parallèle, puis lissage.
//   node tools/equilibrage/regler-classes.mjs [itérations = 6] [combats par paire = 100] [ecrire] [un niveau sur N = 1]
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ici = dirname(fileURLToPath(import.meta.url));
const [iter = '6', fpp = '100', ecrire = '', pas = '1'] = process.argv.slice(2);
const F = join(ici, '../../src/game/balance.ts');
let src = readFileSync(F, 'utf8');
const NIV = JSON.parse(src.match(/CLASS_POWER_LEVELS = (\[[^\]]*\])/)[1]);
const CLASSES = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const vises = NIV.filter((_, i) => i % Number(pas) === 0 || i === NIV.length - 1);
const places = Math.max(2, Math.min(10, cpus().length - 4));
const lots = Array.from({ length: places }, (_, p) => vises.filter((_, i) => i % places === p)).filter((l) => l.length);
const t0 = Date.now();
const lignes = (await Promise.all(lots.map((l) => new Promise((fin) => {
  const p = spawn(process.execPath, [join(ici, '../../node_modules/tsx/dist/cli.mjs'), join(ici, 'regler-classes.ts'), l.join('+'), iter, fpp]);
  let o = ''; p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => fin(o));
})))).join('\n').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)).sort((a, b) => a.level - b.level);
if (lignes.length !== vises.length) { console.error('des niveaux manquent :', lignes.length, '/', vises.length); process.exit(1); }
// niveaux non mesurés : interpolés ; puis lissage léger (rien avant le niveau 12, où chaque niveau ouvre des objets différents)
const courbe = CLASSES.map((_, c) => NIV.map((n) => {
  const i = lignes.findIndex((l) => l.level >= n);
  const b = lignes[i], a = lignes[Math.max(0, i - 1)];
  if (b.level === n || a.level === b.level) return b.mults[c];
  return a.mults[c] + ((b.mults[c] - a.mults[c]) * (n - a.level)) / (b.level - a.level);
}).map(Math.log));
const lisse = courbe.map((v) => v.map((x, i) => (i === 0 || i === v.length - 1 || NIV[i] < 12 ? x : 0.22 * v[i - 1] + 0.56 * x + 0.22 * v[i + 1])).map(Math.exp));
for (const l of lignes) console.log(`niv ${String(l.level).padEnd(3)} ${l.rates.map((r) => String(r).padStart(4)).join('')}   →  ${l.mults.map((m) => m.toFixed(2)).join('  ')}`);
if (ecrire === 'ecrire') {
  CLASSES.forEach((c, i) => {
    src = src.replace(new RegExp(`(\\n  ${c}: )\\[[^\\]]*\\](,)`), (_, a, b) => `${a}[${lisse[i].map((x) => x.toFixed(3)).join(', ')}]${b}`);
  });
  writeFileSync(F, src);
  console.log('balance.ts mis à jour');
}
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
