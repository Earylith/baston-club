// Taille de la scène de l'Atelier selon la largeur et l'onglet : node mesure-atelier.mjs
import path from 'node:path';
import { launchChrome, Page, sleep } from './bench.mjs';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9374, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-mesure-atelier') });
const page = await Page.open(wsUrl);
try {
  for (const w of [1280, 1440, 1920]) {
    await page.viewport({ width: w, height: 900, dpr: 1, mobile: false });
    await page.goto('http://127.0.0.1:5180/');
    await page.eval('localStorage.clear()');
    await page.goto('http://127.0.0.1:5180/?niveau=30&autostart=1', 2500);
    await page.goto('http://127.0.0.1:5180/?autostart=1', 2500);
    await page.click({ selector: 'nav button', text: 'Atelier' }, { waitMs: 1200 });
    for (const tab of ['Équipement', 'Forge', 'Apparence']) {
      await page.click({ selector: 'button', text: tab, exact: true }, { waitMs: 700 });
      const r = await page.eval(`(() => { const c = document.querySelector('[data-testid=forge-canvas]'); if (!c) return 'absente'; const s = c.parentElement; const b = s.getBoundingClientRect(); const cs = getComputedStyle(s); return cs.display + ' ' + Math.round(b.width) + '×' + Math.round(b.height) + ' main ' + Math.round(document.querySelector('[data-testid=forge-studio]').getBoundingClientRect().width); })()`);
      console.log(w, tab, r);
    }
  }
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
