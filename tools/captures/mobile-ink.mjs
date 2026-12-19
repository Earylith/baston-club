import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const { proc, wsUrl } = await launchChrome({ port: 9347, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-mobile-ink') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 390, height: 844, dpr: 2, mobile: true });
  await page.goto(BASE + '/');
  await page.eval('localStorage.clear()');
  await page.goto(BASE + '/?niveau=70&autostart=1', 2500);
  await page.screenshot(path.join(OUT, '1-cellule.png'));
  for (const [i, name] of [['2', 'Atelier'], ['3', 'Boutique'], ['4', 'Arène']]) {
    await page.tap({ selector: 'nav button', text: name, exact: true }, { waitMs: 1200 });
    await page.screenshot(path.join(OUT, `${i}-${name}.png`));
  }
  await page.viewport({ width: 390, height: 844, dpr: 1, mobile: true });
  await page.tap({ selector: 'button[aria-label^="Défier "]' }, { waitMs: 600 });
  await sleep(1500);
  await page.tap({ selector: '[data-testid="toggle-combat-mode"]' }, { waitMs: 300 });
  for (let k = 0; k < 4; k++) { await sleep(900); await page.screenshot(path.join(OUT, `5-combat-${k}.png`)); }
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
