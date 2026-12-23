/**
 * Écrit les fichiers du logo dans `public/`, à partir des tracés de `src/components/logoArt.ts`.
 *
 *   npx tsx tools/logo.ts
 *
 * Les SVG suffisent aux navigateurs récents. Les PNG (téléphones, anciens navigateurs) sont peints par Chrome,
 * s'il est installé ; sinon ceux qui existent déjà restent en place.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ASTON,
  CLUB,
  CLUB_TRANSFORM,
  HELMET,
  HELMET_OUTLINE,
  HELMET_TINY,
  LOGO_BOX,
  LOGO_COLORS as C,
  LogoShape,
  PLATE,
  PLATE_SHADE,
} from '../src/components/logoArt';

const OUT = path.resolve(import.meta.dirname, '../public');
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const paint = (shapes: LogoShape[]) => shapes.map(({ d, fill }) => `<path fill="${fill}" d="${d}"/>`).join('');
const outline = (width: number, inner: string) =>
  `<g fill="${C.ink}" stroke="${C.ink}" stroke-width="${width}" stroke-linejoin="round">${inner}</g>`;
const helmetOutline = HELMET_OUTLINE.map((d) => `<path d="${d}"/>`).join('');

const logo = (() => {
  const block = `${helmetOutline}${ASTON.map(({ x, d }) => `<path transform="translate(${x} 0)" fill-rule="evenodd" d="${d}"/>`).join('')}<path d="${PLATE}"/>`;
  const letters = ASTON.map(
    ({ x, d, shade }) =>
      `<g transform="translate(${x} 0)"><path fill="${C.cream}" fill-rule="evenodd" d="${d}"/><path fill="${C.creamShade}" d="${shade}"/></g>`,
  ).join('');
  const club = CLUB.map(({ x, d }) => `<path transform="translate(${x} 0)" d="${d}"/>`).join('');
  return `<svg ${NS} viewBox="${LOGO_BOX.x} ${LOGO_BOX.y} ${LOGO_BOX.w} ${LOGO_BOX.h}">${outline(13, `<g transform="translate(0 5)">${block}</g>${block}`)}${paint(HELMET)}${letters}<path fill="${C.red}" d="${PLATE}"/><path fill="${C.redShade}" d="${PLATE_SHADE}"/><g transform="${CLUB_TRANSFORM}" fill="${C.cream}" fill-rule="evenodd">${club}</g></svg>`;
})();

/** Un carré centré sur le casque, qui en occupe la part `fit` ; `ground` le remplit d'une couleur. */
function square(shapes: LogoShape[], width: number, fit: number, ground?: string): string {
  const side = (131 + width) / fit;
  const [x, y] = [25.5 - side / 2, 34.5 - side / 2];
  const back = ground ? `<path fill="${ground}" d="M${x} ${y}h${side}v${side}h${-side}Z"/>` : '';
  return `<svg ${NS} viewBox="${x} ${y} ${side} ${side}">${back}${outline(width, helmetOutline)}${paint(shapes)}</svg>`;
}
const GOLD = '#E8B54A';
const favicon = square(HELMET_TINY, 14, 1);
const icon = square(HELMET, 12, 0.76, GOLD);
// Android rogne les bords de cette version selon la forme choisie par le téléphone.
const maskable = square(HELMET, 12, 0.62, GOLD);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'logo.svg'), logo);
fs.writeFileSync(path.join(OUT, 'favicon.svg'), favicon);

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && fs.existsSync(p));

function png(name: string, svg: string, size: number): void {
  if (!chrome) return console.log(`${name} : Chrome introuvable, fichier inchangé`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-'));
  const page = path.join(dir, 'page.html');
  fs.writeFileSync(page, `<!doctype html><style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  spawnSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      `--user-data-dir=${path.join(dir, 'profil')}`,
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      `--window-size=${size},${size}`,
      `--screenshot=${path.join(OUT, name)}`,
      `file:///${page.replace(/\\/g, '/')}`,
    ],
    { timeout: 40_000 },
  );
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(`${name} : ${fs.statSync(path.join(OUT, name)).size} octets`);
}
png('favicon-48.png', favicon, 48);
png('icone-180.png', icon, 180);
png('icone-192.png', icon, 192);
png('icone-512.png', icon, 512);
png('icone-ronde-512.png', maskable, 512);
