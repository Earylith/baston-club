// Vérifie ?niveau=70 sur une partie neuve, puis lance un combat. node niveau70.mjs <dossier>
import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page, sleep } from './bench.mjs';
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:5180';
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const { proc, wsUrl } = await launchChrome({ port: 9342, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-ink') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1440, height: 900, dpr: 1, mobile: false });
  await page.goto(BASE + '/');
  await page.eval('localStorage.clear()');
  await page.goto(BASE + '/?niveau=70&autostart=1', 2500);
  const info = await page.eval(`(() => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes('save')))); const p = s.player; return JSON.stringify({ url: location.href, level: p.level, gold: p.gold, shards: p.shards, stats: p.stats, weapons: p.weapons.length, skills: p.skills.length, pets: p.pets, ownedGear: (p.ownedGear||[]).length, equipped: p.equippedGear }); })()`);
  console.log(info);
  await page.screenshot(path.join(OUT, '0-cellule.png'));
  await page.goto(BASE + '/?autostart=1', 2000);
  const lvl = await page.eval(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes('save')))).player.level`);
  console.log('après rechargement, niveau =', lvl);
  await page.click({ selector: 'nav button', text: 'Arène', exact: true }, { waitMs: 900 });
  await page.screenshot(path.join(OUT, '1-arene.png'));
  await page.click({ selector: 'button[aria-label^="Défier "]' }, { waitMs: 600 });
  await sleep(1500);
  await page.click({ selector: '[data-testid="toggle-combat-mode"]' }, { waitMs: 300 });
  for (let i = 2; i <= 7; i++) {
    await sleep(500);
    await page.screenshot(path.join(OUT, `${i}-combat.png`));
  }
  console.log('erreurs :', page.errors.length, page.errors.slice(0, 6).join('\n'));
} catch (e) {
  console.log('ERREUR', e.stack, '\nerreurs page :', page.errors.slice(0, 6).join('\n'));
} finally {
  await page.close();
  proc.kill();
}
