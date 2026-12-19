import { launchChrome, Page, sleep } from './bench.mjs';
import path from 'node:path';
const OUT = process.argv[2];
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9346, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-ink') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1500, height: 1500, dpr: 1, mobile: false });
  await page.goto('http://127.0.0.1:5180/', 1500);
  const r = await page.eval(`(async () => {
    const ic = await import('/src/game/ink/icons.ts');
    const cat = await import('/src/game/catalog.ts');
    const gen = await import('/src/game/bruteGenerator.ts');
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#2A1D16;font:12px sans-serif;color:#FAF1E2;padding:10px';
    const row = (title) => { const h = document.createElement('div'); h.textContent = title; h.style.margin = '8px 0 4px'; document.body.appendChild(h); const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px'; document.body.appendChild(d); return d; };
    const add = (d, url, s, bg) => { const i = document.createElement('img'); i.src = url; i.width = s; i.height = s; i.style.background = bg || '#FAF1E2'; i.style.borderRadius = '6px'; d.appendChild(i); };
    let d = row('Portraits');
    const bosses = Object.values(cat.BOSSES || {}).slice(0, 6);
    for (let i = 0; i < 8; i++) add(d, ic.portraitUrl(gen.randomAppearance(i * 977 + 3), undefined, 64), 64, '#E8D2AC');
    const helms = cat.GEAR_LIST.filter((g) => g.slot === 'helm').slice(0, 10);
    for (const h of helms) add(d, ic.portraitUrl(gen.randomAppearance(55), { helm: h.id }, 64), 64, '#E8D2AC');
    d = row('Armes');
    for (const w of cat.WEAPON_LIST) add(d, ic.weaponIconUrl(w.id, 44), 44);
    for (const slot of ['helm','shoulders','armor','gloves','amulet','shield']) { d = row(slot); for (const g of cat.GEAR_LIST.filter((g) => g.slot === slot)) add(d, ic.gearIconUrl(slot, g.id, 40), 40); }
    d = row('Animaux'); for (const p of ['chien','loup','ours']) add(d, ic.petIconUrl(p, 48), 48);
    await new Promise((r) => setTimeout(r, 400));
    return document.body.scrollHeight;
  })()`);
  console.log('hauteur', r);
  await page.screenshot(OUT);
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
