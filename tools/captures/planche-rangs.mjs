// Capture de la planche des rangs : node planche-rangs.mjs <dossier> [vue...]
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const DIR = process.argv[2];
const VUES = process.argv.slice(3).length ? process.argv.slice(3) : ['corps', 'glad', 'bers', 'rod', 'arca', 'assa'];
fs.mkdirSync(DIR, { recursive: true });
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9379, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-planche-rangs') });
const page = await Page.open(wsUrl);
try {
  for (const v of VUES) {
    const corps = v === 'corps';
    await page.viewport({ width: corps ? 1430 : 820, height: corps ? 1540 : 700, dpr: 1, mobile: false });
    await page.goto(`http://127.0.0.1:5180/planche-rangs.html?vue=${v}&t=${Date.now()}`, 3000);
    await sleep(corps ? 900 : 1500);
    console.log(v, 'ok =', await page.eval('window.__ok === true'));
    await page.screenshot(path.join(DIR, `${v}.png`));
  }
  const errs = [...new Set(page.errors)].filter((e) => !e.includes('404'));
  console.log(errs.length ? 'ERREURS:\n' + errs.slice(0, 5).join('\n') : 'aucune erreur console');
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
