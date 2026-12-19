import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const { proc, wsUrl } = await launchChrome({ port: 9351, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-levelup') });
const page = await Page.open(wsUrl);
const prep = (lvl) => `(() => { const k='la_brute_arene_save_v4'; const s=JSON.parse(localStorage.getItem(k)); const f=(o)=>{ if(o&&typeof o==='object'){ if('xp' in o&&'level' in o) o.xp=999999; Object.values(o).forEach(f);} }; f(s); localStorage.setItem(k, JSON.stringify(s)); return s.player.level; })()`;
try {
  for (const [w, h, dpr, mobile, tag] of [[1366, 900, 1, false, 'pc'], [390, 844, 2, true, 'mob']]) {
    for (const lvl of [9, 30]) {
      await page.viewport({ width: w, height: h, dpr, mobile });
      await page.goto(BASE + '/');
      await page.eval('localStorage.clear()');
      await page.goto(BASE + `/?niveau=${lvl}&autostart=1`, 2500);
      console.log('niveau', await page.eval(prep(lvl)));
      await page.goto(BASE + '/', 2500);
      await page.tap({ selector: 'button', text: 'Entrer dans l’Arène' }, { waitMs: 1500 }).catch(() => page.tap({ selector: 'button', text: "Entrer dans l'Arène" }, { waitMs: 1500 }));
      await page.screenshot(path.join(OUT, `${tag}-${lvl}-avant.png`));
      await page.tap({ selector: 'button', text: 'Montée de Niveau disponible' }, { waitMs: 900 });
      await page.screenshot(path.join(OUT, `${tag}-${lvl}.png`));
    }
  }
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
