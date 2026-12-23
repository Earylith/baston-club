// node tools/equilibrage/ecrire-voies.cjs <journal de regler-voies>
const fs = require('fs');
const lignes = fs.readFileSync(process.argv[2], 'utf8').split('\n').map((l) => l.match(/^\s*(\w+): \[([\d., ]+)\]/)).filter(Boolean);
if (lignes.length !== 15) throw new Error(`${lignes.length} voies dans le journal`);
let s = fs.readFileSync('src/game/builds.ts', 'utf8'); let n = 0;
for (const [, k, v] of lignes) {
  const propre = v.split(',').map((x) => String(Number(x))).join(', ');
  s = s.replace(new RegExp(`(\\n  ${k}: )\\[[\\d., ]+\\](,)`), (_, a, b) => (n++, `${a}[${propre}]${b}`));
}
if (n !== 15) throw new Error(`${n} réglages trouvés`);
fs.writeFileSync('src/game/builds.ts', s); console.log('15 réglages écrits');
