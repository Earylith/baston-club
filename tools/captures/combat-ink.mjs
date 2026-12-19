// Captures d'un vrai combat avec le nouveau dessin. node combat-ink.mjs <dossier>
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const { proc, wsUrl } = await launchChrome({ port: 9341, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-ink') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1440, height: 900, dpr: 1, mobile: false });
  await page.goto(BASE + '/');
  await page.eval('localStorage.clear()');
  await page.goto(BASE + '/?autostart=1', 2200);
  await page.screenshot(path.join(OUT, '0-cellule.png'));
  await page.click({ selector: 'nav button', text: 'Arène', exact: true }, { waitMs: 900 });
  await page.click({ selector: 'button[aria-label^="Défier "]' }, { waitMs: 600 });
  await sleep(1500);
  await page.click({ selector: '[data-testid="toggle-combat-mode"]' }, { waitMs: 300 });
  for (let i = 1; i <= 8; i++) {
    await sleep(420);
    await page.screenshot(path.join(OUT, `${i}-combat.png`));
  }
  console.log('erreurs :', page.errors.length, page.errors.slice(0, 5).join('\n'));
} catch (e) {
  console.log('ERREUR', e.stack, '\nerreurs page :', page.errors.slice(0, 5).join('\n'));
} finally {
  await page.close();
  proc.kill();
}
