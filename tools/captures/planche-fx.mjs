// Planche de tous les effets encrés, dessinés par le vrai code du jeu. node planche-fx.mjs <fichier.png>
import { launchChrome, Page, sleep } from './bench.mjs';
import path from 'node:path';
const OUT = process.argv[2];
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9345, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-ink') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1500, height: 900, dpr: 1, mobile: false });
  await page.goto('http://127.0.0.1:5180/', 1500);
  const r = await page.eval(`(async () => {
    const fx = await import('/src/game/ink/fx.ts');
    document.body.innerHTML = '';
    const c = document.createElement('canvas'); c.width = 1500; c.height = 900; document.body.appendChild(c);
    document.body.style.margin = '0';
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E9C98F'; ctx.fillRect(0, 0, 1500, 900);
    ctx.font = '700 15px sans-serif'; ctx.fillStyle = '#2A1810';
    const cell = (i, label, fn) => { const x = (i % 5) * 300, y = Math.floor(i / 5) * 300; ctx.save(); ctx.strokeStyle = 'rgba(42,24,16,.25)'; ctx.strokeRect(x + 4, y + 4, 292, 292); ctx.fillStyle = '#2A1810'; ctx.fillText(label, x + 14, y + 26); ctx.restore(); ctx.save(); fn(x + 150, y + 160, y + 250); ctx.restore(); };
    let i = 0;
    cell(i++, 'Coup (balayage)', (x, y) => fx.drawSlashArc(ctx, x - 30, y, 1, 90, 0.35, '#E6A229', false, 'sweep'));
    cell(i++, 'Coup critique (taille)', (x, y) => fx.drawSlashArc(ctx, x - 30, y + 20, 1, 95, 0.4, '#E6A229', true, 'overhead'));
    cell(i++, 'Estoc + double lame', (x, y) => { fx.drawSlashArc(ctx, x - 110, y - 50, 1, 70, 0.3, '#56D4F0', false, 'thrust'); fx.drawSlashArc(ctx, x, y + 50, 1, 60, 0.3, '#D23B2C', false, 'x_cross'); });
    cell(i++, 'Éclair : le nuage se forme', (x, y, g) => { ctx.translate(0, -40); fx.drawLightningBolt(ctx, x, g + 200, 0.25, 0.4); });
    cell(i++, 'Éclair : la foudre tombe', (x, y, g) => { ctx.save(); ctx.translate(x, g); ctx.scale(0.62, 0.62); ctx.translate(-x, -g); fx.drawLightningBolt(ctx, x, g, 0.5, 0.4); ctx.restore(); });
    cell(i++, 'Boule de feu + explosion', (x, y) => { fx.drawFireball(ctx, x - 60, y - 40, 22, 1); fx.drawInkBoom(ctx, x + 50, y + 40, 46, 0.3); });
    cell(i++, 'Orbe de givre + pics', (x, y, g) => { fx.drawFrostOrb(ctx, x - 70, y - 60, 20); fx.drawFrostSpikes(ctx, x + 20, g, 0.45); });
    cell(i++, 'Météore arcanique', (x, y) => fx.drawArcaneMeteor(ctx, x, y, 24));
    cell(i++, 'Flèche, chakram, lame', (x, y) => { fx.drawArrow(ctx, x - 40, y - 70, 1); fx.drawChakram(ctx, x - 60, y + 30, 0.4); fx.drawFallingBlade(ctx, x + 70, y + 20, 0.15); });
    cell(i++, 'Choc + parade parfaite', (x, y) => { fx.drawImpactStarburst(ctx, x - 60, y - 20, 60, '#FFD54A', 0.2); fx.drawClashFlare(ctx, x + 70, y + 40, '#FFD54A', 0.25, true); });
    cell(i++, 'Charge au bouclier', (x, y) => fx.drawShieldWave(ctx, x - 40, y, 1, 0.3));
    cell(i++, 'Tourbillon sanglant', (x, y, g) => fx.drawBloodWhirlwind(ctx, x, g, 0.4));
    cell(i++, 'Cercle de runes + éclat', (x, y, g) => { fx.drawCastRune(ctx, x, g, 70, '#A46BE6', 0.45); fx.drawGlintStar(ctx, x, y - 60, 26, '#FFD54A', 0.5); });
    cell(i++, 'Traces au sol', (x, y) => { fx.drawGroundDecal(ctx, x - 70, y - 50, 'crack', 1); fx.drawGroundDecal(ctx, x + 60, y, 'scorch', 1); fx.drawGroundDecal(ctx, x - 40, y + 60, 'frost', 1); });
    cell(i++, 'Poussière, étincelles, texte', (x, y) => { ctx.save(); ctx.translate(x - 80, y - 40); fx.drawInkPuff(ctx, 14, '#C9A875'); ctx.restore(); ctx.save(); ctx.translate(x + 40, y - 50); ctx.rotate(-0.5); fx.drawInkSpark(ctx, 14, 4, '#FFC145'); ctx.restore(); ctx.save(); ctx.translate(x, y + 40); fx.drawInkText(ctx, '-385', '#FFD23F', 34); ctx.restore(); });
    return 'ok';
  })()`);
  console.log(r);
  await sleep(300);
  await page.screenshot(OUT);
  console.log('erreurs :', page.errors.filter((e) => !e.includes('404')).slice(0, 5).join('\n'));
} catch (e) { console.log('ERREUR', e.stack); } finally { await page.close(); proc.kill(); }
