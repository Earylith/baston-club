import path from 'node:path';
import fs from 'node:fs';
import { launchChrome, Page } from './bench.mjs';
const [DIR, OUTF, COLS, FROM, TO, CROP] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], process.argv[7] || ''];
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.png')).sort().slice(FROM, TO);
const imgs = files.map((f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(DIR, f)).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
const [cy, ch] = CROP ? CROP.split(',').map(Number) : [0, 0];
const html = `<style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(${COLS},1fr);gap:4px}figure{margin:0;overflow:hidden;${ch ? `height:${ch}px` : ''}}img{width:100%;display:block;${ch ? `margin-top:-${cy}px` : ''}}figcaption{color:#fff;font:11px sans-serif}</style>${imgs}`;
const tmp = path.join(path.dirname(OUTF), 'montage-tmp.html');
fs.writeFileSync(tmp, html);
const SCRATCH = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const { proc, wsUrl } = await launchChrome({ port: 9349, profileDir: path.join(SCRATCH, '.profils-chrome', 'chrome-profile-montage') });
const page = await Page.open(wsUrl);
try {
  await page.viewport({ width: 1600, height: 900, dpr: 1, mobile: false });
  await page.goto('file:///' + tmp.replace(/\\/g, '/'), 800);
  const h = await page.eval('document.body.scrollHeight');
  await page.viewport({ width: 1600, height: h, dpr: 1, mobile: false });
  await page.screenshot(OUTF);
} finally { await page.close(); proc.kill(); }
