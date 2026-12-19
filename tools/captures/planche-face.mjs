// Capture de la planche de face : node planche-face.mjs <fichier.png>
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9377, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-planche-face') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1080, height: 920, dpr: 1, mobile: false });
  await page.goto('http://127.0.0.1:5180/planche-face.html?v=' + Date.now(), 3000);
  await sleep(800);
  console.log('ok =', await page.eval('window.__ok === true'));
  await page.screenshot(OUT);
  const errs = [...new Set(page.errors)].filter((e) => !e.includes('404'));
  console.log(errs.length ? 'ERREURS:\n' + errs.slice(0, 5).join('\n') : 'aucune erreur console');
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
