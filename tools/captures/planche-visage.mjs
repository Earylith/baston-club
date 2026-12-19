// Gros plans de la planche de face : node planche-visage.mjs <dossier> [cases 0-5, séparées par des virgules]
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const LIST = (process.argv[3] || '0').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9379, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-planche-visage') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1080, height: 920, dpr: 2, mobile: false });
  await page.goto('http://127.0.0.1:5180/planche-face.html?v=' + Date.now(), 3000);
  await sleep(800);
  for (const i of LIST) {
    const x = (i % 3) * 360, y = Math.floor(i / 3) * 460;
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: x + 143, y: y + 228, width: 74, height: 86, scale: 5 } });
    fs.writeFileSync(path.join(OUT, `visage${i}.png`), Buffer.from(data, 'base64'));
  }
  const errs = [...new Set(page.errors)].filter((e) => !e.includes('404'));
  console.log(errs.length ? 'ERREURS:\n' + errs.slice(0, 5).join('\n') : 'aucune erreur console');
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
