// Tableau de la valeur des objets, toutes classes confondues (voir objets.ts).
//   node tools/equilibrage/objets-tableau.mjs <niveaux> [combats] [familles] [outil : objets.ts ou effets.ts]
import { spawn } from 'node:child_process';
const [niveaux = '30,70', combats = '320', familles = 'gemme,rune,ensemble,unique', outil = 'objets.ts'] = process.argv.slice(2);
const CL = (process.argv[6] ?? 'gladiateur,berserker,archer,arcaniste,assassin').split(',');
const taches = niveaux.split(',').flatMap((n) => CL.map((c) => `${n}:${c}`));
const res = {};
let i = 0;
const un = () => new Promise((fin) => {
  if (i >= taches.length) return fin();
  const t = taches[i++];
  const p = spawn(process.execPath, ['--import', 'tsx', `tools/equilibrage/${outil}`, t, combats, familles], { stdio: ['ignore', 'pipe', 'inherit'] });
  let s = '';
  p.stdout.on('data', (d) => (s += d));
  p.on('close', () => {
    for (const l of s.trim().split('\n')) { const [f, id, c, v] = l.trim().split('|'); if (f) ((res[f] ??= {})[id] ??= {})[`${t.split(':')[0]}${c.includes('_') ? c.split('_')[1].slice(0, 5) : c.slice(0, 3)}`] = Number(v); }
    un().then(fin);
  });
});
await Promise.all(Array.from({ length: 10 }, un));
for (const [f, o] of Object.entries(res)) {
  console.log(`\n${f}`);
  const l = Object.entries(o).map(([id, m]) => ({ id, m, moy: Object.values(m).reduce((a, b) => a + b, 0) / Object.values(m).length }));
  for (const x of l.sort((a, b) => b.moy - a.moy)) console.log(`  ${x.id.padEnd(24)} moy ${x.moy.toFixed(1).padStart(6)}   ${Object.entries(x.m).map(([k, v]) => `${k} ${v.toFixed(0)}`).join('  ')}`);
}
