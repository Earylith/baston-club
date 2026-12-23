// Règle tout l'équilibre, dans l'ordre : résistance et rythme, PV habituels, classes, voies, puis de nouveau les classes.
// Finit par le taux de victoire des 20 voies. Écrit dans balance.ts et builds.ts. Environ 5 minutes.
//   node tools/equilibrage/regler-tout.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ici = dirname(fileURLToPath(import.meta.url)), racine = join(ici, '../..');
const tsx = join(racine, 'node_modules/tsx/dist/cli.mjs');
const lance = (nom, args) => {
  const t = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${nom} : ${r.stderr || r.stdout}`);
  console.log(`${nom} : ${Math.round((Date.now() - t) / 1000)} s`);
  return r.stdout;
};
const outil = (f) => join(ici, f);
const voies = [...readFileSync(join(racine, 'src/game/builds.ts'), 'utf8').split('BUILD_POWER')[1].matchAll(/\n  (\w+): \[/g)].map((m) => m[1]).slice(0, 15).join(',');
lance('résistance et rythme', [outil('regler-tenue.mjs'), '6', '100', 'ecrire']);
lance('PV habituels', [tsx, outil('pv-usuels.ts'), 'ecrire']);
lance('classes', [outil('regler-classes.mjs'), '2', '120', 'ecrire', '1']);
const journal = join(tmpdir(), 'regler-voies.txt');
writeFileSync(journal, lance('voies', [outil('paralleles.mjs'), 'regler-voies.ts', voies, '600', '5']));
lance('voies écrites', [outil('ecrire-voies.cjs'), journal]);
lance('classes, second passage', [outil('regler-classes.mjs'), '2', '140', 'ecrire', '1']);
console.log(lance('mesure des voies', [outil('paralleles.mjs'), 'voies.ts', '13,18,27,34,45,53,63,71', '600']));
