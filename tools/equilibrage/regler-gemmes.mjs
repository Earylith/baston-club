// Bilan des gemmes et des runes sur les vingt voies : chacune doit être le bon choix de quelqu'un, et aucune celui de tout le monde.
//   node tools/equilibrage/regler-gemmes.mjs [combats par ligne] [niveaux]      environ 40 secondes
// Lit gemmes.ts pour chaque voie. Les valeurs se changent dans src/game/crafting.ts, les conseils par voie dans BUILD_CRAFT (src/game/builds.ts).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const N = process.argv[2] ?? '300';
const niveaux = (process.argv[3] ?? '30,60').split(',');
const src = fs.readFileSync(join(ici, '../../src/game/builds.ts'), 'utf8');
const voies = [...src.matchAll(/^ {2}B\('([a-z]+)', '([a-z_]+)', '([^']+)'/gm)].map((m) => ({ id: `${m[1]}_${m[2]}`, nom: m[3] }));
const conseils = Object.fromEntries([...src.matchAll(/^ {2}([a-z_]+): \{ gems: \['([a-z_]+)', '([a-z_]+)'\], runes: \['([a-z_]+)', '([a-z_]+)'\] \}/gm)].map((m) => [m[1], { gemmes: [m[2], m[3]], runes: [m[4], m[5]] }]));
const variantes = niveaux.flatMap((n) => voies.map((v) => `${n}:${v.id}`)).join(',');
const sortie = execFileSync(process.execPath, [join(ici, 'paralleles.mjs'), 'gemmes.ts', variantes, N, 'json'], { encoding: 'utf8', maxBuffer: 1e8 });
const mesures = sortie.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
const signe = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}`;
const moyenne = (l) => l.reduce((t, x) => t + x, 0) / Math.max(1, l.length);

for (const sorte of ['gemmes', 'runes']) {
  const ids = Object.keys(mesures[0][sorte]);
  const parVoie = Object.fromEntries(voies.map((v) => [v.id, Object.fromEntries(ids.map((id) => [id, moyenne(mesures.filter((m) => m.voie === v.id).map((m) => m[sorte][id]))]))]));
  console.log(`\n${sorte.toUpperCase()} (gain moyen, niveaux ${niveaux.join(' et ')})`);
  console.log('                     toutes voies   voies conseillées   meilleur choix de');
  for (const id of ids.sort((a, b) => moyenne(voies.map((v) => parVoie[v.id][b])) - moyenne(voies.map((v) => parVoie[v.id][a])))) {
    const siennes = voies.filter((v) => conseils[v.id][sorte].includes(id));
    const premier = voies.filter((v) => Object.entries(parVoie[v.id]).sort((a, b) => b[1] - a[1])[0][0] === id).map((v) => v.nom);
    console.log(
      `${id.padEnd(20)} ${signe(moyenne(voies.map((v) => parVoie[v.id][id]))).padStart(6)} ${(siennes.length ? signe(moyenne(siennes.map((v) => parVoie[v.id][id]))) : '-').padStart(16)}            ${premier.join(', ') || '-'}`
    );
  }
  console.log('Retard du choix conseillé sur le meilleur :');
  console.log('  ' + voies.map((v) => {
    const max = Math.max(...Object.values(parVoie[v.id]));
    return `${v.nom} ${signe(Math.max(...conseils[v.id][sorte].map((id) => parVoie[v.id][id])) - max)}`;
  }).join(', '));
}
