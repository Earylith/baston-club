// Lance un outil de mesure en plusieurs morceaux indépendants, en même temps, et affiche tout dans l'ordre.
//   node tools/equilibrage/paralleles.mjs <outil.ts> <variantes séparées par des virgules> [arguments fixes…]
// La variante remplace {} dans les arguments fixes (sinon elle passe en premier).
//   node tools/equilibrage/paralleles.mjs caracteristiques.ts 10:gladiateur,10:berserker 500
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const [outil, liste, ...fixes] = process.argv.slice(2);
const variantes = liste.split(',');
const places = Math.max(2, Math.min(10, cpus().length - 4));
const sorties = new Array(variantes.length);
const tsx = join(ici, '../../node_modules/tsx/dist/cli.mjs');
let suivant = 0;
const lancer = () =>
  new Promise((fin) => {
    const i = suivant++;
    if (i >= variantes.length) return fin();
    const v = variantes[i];
    const args = fixes.some((a) => a.includes('{}')) ? fixes.map((a) => a.replaceAll('{}', v)) : [v, ...fixes];
    const p = spawn(process.execPath, [tsx, join(ici, outil), ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', () => {
      sorties[i] = out.trimEnd();
      lancer().then(fin);
    });
  });
await Promise.all(Array.from({ length: places }, lancer));
console.log(sorties.join('\n'));
