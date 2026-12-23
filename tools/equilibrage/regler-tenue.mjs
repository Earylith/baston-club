// Règle la résistance des classes (CLASS_TOUGHNESS_CURVE), le rythme (DAMAGE_PACE) et dégrossit leur puissance (CLASS_POWER_CURVE),
// tous les niveaux d'appui en parallèle. À faire suivre de regler-classes.mjs, qui affine la puissance niveau par niveau.
//   node tools/equilibrage/regler-tenue.mjs [itérations = 7] [combats par paire = 80] [ecrire]
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ici = dirname(fileURLToPath(import.meta.url));
const [iter = '7', fpp = '80', ecrire = ''] = process.argv.slice(2);
const F = join(ici, '../../src/game/balance.ts');
let src = readFileSync(F, 'utf8');
const liste = (nom) => JSON.parse(src.match(new RegExp(`${nom} = (\\[[^\\]]*\\])`))[1]);
const NIV = liste('CLASS_TOUGHNESS_LEVELS'), PUIS = liste('CLASS_POWER_LEVELS'), RYTHME = liste('DAMAGE_PACE');
const CLASSES = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const t0 = Date.now();
const lignes = (await Promise.all(NIV.map((n) => new Promise((fin) => {
  const p = spawn(process.execPath, [join(ici, '../../node_modules/tsx/dist/cli.mjs'), join(ici, 'regler-tenue.ts'), String(n), iter, fpp]);
  let o = ''; p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => fin(o));
})))).map((o) => { const l = o.split('\n').find((x) => x.startsWith('{')); if (!l) throw new Error(o); return JSON.parse(l); });
const f = (v, n = 6) => v.map((x) => String(x).padStart(n)).join('');
for (const l of lignes) console.log(`niv ${String(l.level).padEnd(3)} rythme ×${l.rythme.toFixed(2)}  victoires ${f(l.taux, 4)}  durée ${f(l.duree)}  résistance ${f(l.tenue)}  puissance ${f(l.puissance)}`);
if (ecrire === 'ecrire') {
  const entre = (n, valeurs) => { let i = NIV.findIndex((x) => x >= n); if (i <= 0) return valeurs[0]; const t = (n - NIV[i - 1]) / (NIV[i] - NIV[i - 1]); return valeurs[i - 1] * (1 - t) + valeurs[i] * t; };
  const [tete, suite] = src.split('export const CLASS_TOUGHNESS_CURVE');
  let haut = tete, bas = suite;
  CLASSES.forEach((c, i) => {
    haut = haut.replace(new RegExp(`(\\n  ${c}: )(\\[[^\\]]*\\])(,)`), (_, a, v, z) => `${a}[${JSON.parse(v).map((x, k) => (x * entre(PUIS[k], lignes.map((l) => l.ratio[i]))).toFixed(3)).join(', ')}]${z}`);
    bas = bas.replace(new RegExp(`(\\n  ${c}: )\\[[^\\]]*\\](,)`), (_, a, z) => `${a}[${lignes.map((l) => l.tenue[i].toFixed(3)).join(', ')}]${z}`);
  });
  bas = bas.replace(/(DAMAGE_PACE = )\[[^\]]*\]/, (_, a) => `${a}[${RYTHME.map((x, i) => +(x * lignes[i].rythme).toFixed(3)).join(', ')}]`);
  writeFileSync(F, `${haut}export const CLASS_TOUGHNESS_CURVE${bas}`);
  console.log('balance.ts mis à jour');
}
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
