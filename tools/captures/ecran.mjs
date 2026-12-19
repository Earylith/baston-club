// Capture d'un écran : node ecran.mjs <dossier> <pc|mob> <niveau> <Onglet nav> [script d'actions JSON]
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const [OUT, TAG = 'pc', LVL = '30', NAV = 'Boutique', ACTS = '[]'] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const mob = TAG === 'mob';
const PCW = +(TAG.match(/^pc(\d+)/)?.[1] || 1440);
const { proc, wsUrl } = await launchChrome({ port: mob ? 9371 : 9372, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-ecran-' + TAG) });
const page = await Page.open(wsUrl);
const press = (t, o) => (mob ? page.tap(t, o) : page.click(t, o));
try {
  await page.viewport(mob ? { width: 390, height: 844, dpr: 2, mobile: true } : { width: PCW, height: PCW < 1300 ? 700 : 900, dpr: 1, mobile: false });
  await page.goto(BASE + '/');
  await page.eval('localStorage.clear()');
  await page.goto(BASE + `/?niveau=${LVL}&autostart=1`, 2500);
  await page.goto(BASE + '/?autostart=1', 2500);
  if (NAV !== 'Cellule') {
    if (mob && (NAV === 'Taverne' || NAV === 'Journal')) await press({ selector: 'nav button', text: 'Plus', exact: true }, { waitMs: 400 });
    await press({ selector: 'nav button', text: NAV }, { waitMs: 1200 });
  }
  let i = 0;
  await page.screenshot(path.join(OUT, `${TAG}-0.png`));
  for (const a of JSON.parse(ACTS)) {
    i++;
    try {
      if (a.sel) await press({ selector: a.sel, text: a.text, exact: a.exact }, { waitMs: a.wait ?? 900 });
      if (a.eval) { await page.eval(a.eval); await sleep(a.wait ?? 600); }
    } catch (e) { console.log('action', i, e.message); }
    await page.screenshot(path.join(OUT, `${TAG}-${i}.png`), { fullPage: !!a.full });
  }
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
