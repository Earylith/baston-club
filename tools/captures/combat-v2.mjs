import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const [OUT, W, H, N, STEP, WAIT] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], +(process.argv[7] || 0)];
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const { proc, wsUrl } = await launchChrome({ port: 9348, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-combat-v2') });
const page = await Page.open(wsUrl);
try {
  const mobile = W < 700;
  await page.viewport({ width: W, height: H, dpr: 1, mobile });
  await page.goto(BASE + '/');
  await page.eval('localStorage.clear()');
  await page.goto(BASE + '/?niveau=70&autostart=1', 2500);
  if (mobile) await page.tap({ selector: 'nav button', text: 'Arène', exact: true }, { waitMs: 1200 });
  else await page.click({ selector: 'button', text: 'Entrer dans l’Arène' }, { waitMs: 1200 }).catch(()=>{});
  await page.tap({ selector: 'button[aria-label^="Défier "]' }, { waitMs: 600 });
  await sleep(1200);
  await page.tap({ selector: '[data-testid="toggle-combat-mode"]' }, { waitMs: 200 });
  const t0 = Date.now();
  if (WAIT) { const end = Date.now() + WAIT; while (Date.now() < end) { await sleep(150); const r = await page.eval(`Math.min(...[...document.querySelectorAll('span')].map(e => /^(\\d+)\\/(\\d+)/.exec(e.textContent.trim())).filter(Boolean).filter(m => +m[2] > 500).map(m => m[1] / m[2]))`); if (r < WAIT / 1e6) break; } }
  for (let k = 0; k < N; k++) {
    await sleep(STEP);
    await page.screenshot(path.join(OUT, `c-${String(k).padStart(2, '0')}.png`));
    const done = await page.eval(`!!document.querySelector('[role="dialog"]')`);
    if (done) { console.log('fin à', k, 'après', Math.round((Date.now() - t0) / 1000), 's'); break; }
  }
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
