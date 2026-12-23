// Les gants. Chaque pièce se compose d'une manchette (repère de l'avant-bras : coude en haut, poignet à y = 35),
// d'une main (repère du poing, -10…11 × -3…19) et d'une vignette : le gant ouvert, doigts vers le haut.
// De face (Cellule), le dos de la main regarde le spectateur ; de profil (combat), le poing se serre et le pouce passe devant.
import type { DC } from '../dc';
import { aile, cadreDe, chaine, clou, corne, Etabli, etoile, feuille, flamme, gemme, immobile, n1, ov, Over, ovl, Pal, peindre, plume, poly, Pt, rond, runes } from '../forge';
import { S } from './casque-formes';
import { palDe, propre, themeDe } from './commun';
import { garde } from './porte';
import { cordon, sigle, Sigle, ton } from './sigles';

type G = (e: Etabli, f: boolean) => void;
type Doigts = 'plates' | 'cuir' | 'coupes' | 'serres' | 'bandes' | 'ceste' | 'bloc' | 'nus';
type Ph = 'pointes' | 'clous' | 'crocs' | 'cristaux' | 'flammes' | 'lames';
export interface Gant {
  d: Doigts;
  /** matière de la main (M) et des phalanges, des griffes ou du bloc (T) */
  m?: string;
  t?: string;
  /** longueur des griffes */
  l?: number;
  man: G;
  /** ornement du dos de la main */
  dos?: Sigle | ((e: Etabli) => void);
  dm?: [string, string];
  /** ce qui arme les phalanges */
  ph?: [Ph, string];
  /** l'autre main, quand la paire est dépareillée */
  g2?: Omit<Gant, 'g2' | 'pal'>;
  pal?: Pal;
}

/* ================= Manchettes ================= */
const evasee = (e: Etabli, m: string, w = 13, y = 8, over: Over[] = []) =>
  S(e, `M${-w} ${y} C${-w * 0.5} ${y - 3} ${w * 0.5} ${y - 3} ${w} ${y} C${n1(w * 0.88)} ${y + 9} 9.8 27 8.8 35 L-8.8 35 C-9.8 27 ${n1(-w * 0.88)} ${y + 9} ${-w} ${y} Z`, m, { d: 3.6, rim: 1.5, lw: 2.1, over });
const ourlet = (e: Etabli, m: string, w = 13, y = 8, h = 5) =>
  S(e, `M${-w - 1} ${y - 2} C${-w * 0.5} ${y - 5} ${w * 0.5} ${y - 5} ${w + 1} ${y - 2} L${w} ${y + h - 2} C${w * 0.5} ${y + h - 5} ${-w * 0.5} ${y + h - 5} ${-w} ${y + h - 2} Z`, m, { d: 1.5 });
const poignet = (e: Etabli, m: string) => S(e, 'M-10.4 29 C-4 31.4 4 31.4 10.4 29 L10 35.6 C4 37.6 -4 37.6 -10 35.6 Z', m, { d: 1.4 });
const droite = (e: Etabli, m: string) => evasee(e, m, 10.6, 9);
/** Plates qui se recouvrent vers le poignet. */
const lamesM = (e: Etabli, m: string, n = 3, w = 13, t?: string) => {
  const h = 27 / n;
  for (let i = 0; i < n; i++) {
    const [y, a, b] = [8 + i * h, w - (i * (w - 9.8)) / n, w - ((i + 1) * (w - 9.8)) / n];
    S(e, `M${n1(-a)} ${n1(y)} C${n1(-a / 2)} ${n1(y - 3)} ${n1(a / 2)} ${n1(y - 3)} ${n1(a)} ${n1(y)} L${n1(b)} ${n1(y + h + 1.6)} C${n1(b / 2)} ${n1(y + h - 1)} ${n1(-b / 2)} ${n1(y + h - 1)} ${n1(-b)} ${n1(y + h + 1.6)} Z`, t && i % 2 ? t : m, { d: 2.2, rim: 1.3 });
  }
};
/** Bord remonté en pointe vers le coude. */
const pointeM = (e: Etabli, m: string, h = 10, over: Over[] = []) =>
  S(e, `M-12.6 12 C-7 9 -3 ${n1(8 - h * 0.5)} 0 ${n1(6 - h)} C3 ${n1(8 - h * 0.5)} 7 9 12.6 12 C11 20 9.8 28 8.8 35 L-8.8 35 C-9.8 28 -11 20 -12.6 12 Z`, m, { d: 3.6, rim: 1.5, lw: 2.1, over });
/** Bord déchiqueté. */
const dents = (e: Etabli, m: string, h = 8, w = 13) =>
  S(e, `M${-w} 12 L${-w - 2} ${n1(8 - h)} L${-w * 0.54} 6 L${-w * 0.3} ${n1(6 - h * 1.1)} L0 5 L${w * 0.36} ${n1(4 - h)} L${w * 0.58} 6 L${w + 2.4} ${n1(8 - h * 0.8)} L${w} 12 C${n1(w * 0.88)} 20 9.8 28 8.8 35 L-8.8 35 C-9.8 28 ${n1(-w * 0.88)} 20 ${-w} 12 Z`, m, { d: 3.6, rim: 1.5, lw: 2.1 });
/** Large crispin de duelliste, au bord creusé. */
const crispin = (e: Etabli, m: string, w = 17, over: Over[] = []) =>
  S(e, `M${-w} 2 C${-w * 0.5} 9 ${w * 0.5} 9 ${w} 2 C${n1(w * 0.8)} 15 10 26 8.8 35 L-8.8 35 C-10 26 ${n1(-w * 0.8)} 15 ${-w} 2 Z`, m, { d: 3.8, rim: 1.6, lw: 2.1, over });
const crispinBord = (e: Etabli, m: string, w = 17) => S(e, `M${-w - 0.8} 0 C${-w * 0.5} 7.4 ${w * 0.5} 7.4 ${w + 0.8} 0 L${n1(w * 0.93)} 6 C${w * 0.5} 13 ${-w * 0.5} 13 ${n1(-w * 0.93)} 6 Z`, m, { d: 1.5 });
const fourrureM = (e: Etabli, m: string, y = 7, w = 14) =>
  S(e, `M${-w} ${y + 2} L${-w + 3} ${y - 5} L-7 ${y} L-3 ${y - 6} L1 ${y - 0.6} L5 ${y - 6} L8.6 ${y} L${w - 2} ${y - 5} L${w + 1} ${y + 3} L${w - 1.6} ${y + 6} L${w - 1} ${y + 12} L8.6 ${y + 9} L5 ${y + 14} L1 ${y + 9.6} L-3 ${y + 14.4} L-7 ${y + 9.4} L${-w + 2} ${y + 13} L${-w + 2} ${y + 7} L${-w - 1} ${y + 8} Z`, m, { d: 2.6, rim: 1.3, lw: 1.9 })
    .l(`M-8 ${y + 2} L-7.4 ${y + 7} M-2 ${y - 1} L-2 ${y + 5} M4 ${y} L3.6 ${y + 6} M9.6 ${y + 1} L9 ${y + 6}`, 1.1);
const sanglesM = (e: Etabli, m: string, b: string, ys: number[], w = 12) => ys.forEach((y) => {
  const a = w - (y - 8) * 0.09;
  S(e, `M${n1(-a)} ${y} C${n1(-a / 2)} ${y + 2} ${n1(a / 2)} ${y + 2} ${n1(a)} ${y} L${n1(a - 0.3)} ${y + 5} C${n1(a / 2)} ${y + 7} ${n1(-a / 2)} ${y + 7} ${n1(-a + 0.3)} ${y + 5} Z`, m, { d: 1.3, lw: 1.7 });
  e.s(`M1 ${y + 0.4} L7.4 ${y} L7.4 ${y + 6.4} L1 ${y + 7} Z M2.8 ${y + 2.2} L2.8 ${y + 5} L5.6 ${y + 4.8} L5.6 ${y + 2} Z`, b, { d: 0.8, rim: 0.8, lw: 1.3, wo: 0.4, rule: 'evenodd' });
});
const lacets = (e: Etabli, c: string) => {
  const d = 'M-6 9 L6 15 M6 9 L-6 15 M-5.6 17 L5.6 23 M5.6 17 L-5.6 23 M-5 25 L5 31 M5 25 L-5 31';
  e.l(d, 3.2, 'ink').l(d, 1.5, c + '.b');
};
const bandesM = (e: Etabli, m: string, tache?: string) => {
  for (let i = 0; i < 5; i++) S(e, `M${-11 + i * 0.4} ${10 + i * 5.4} L${11 - i * 0.4} ${6.4 + i * 5.4} L${10.8 - i * 0.4} ${12.6 + i * 5.4} L${-11 + i * 0.4} ${16.4 + i * 5.4} Z`, i % 2 ? ton(m, 0.86) : m, { d: 1.2, lw: 1.6 });
  if (tache) e.l('M-3 17 L2 16.4 M3 23 L6 22.4', 3, tache + '.b');
  S(e, 'M9 12 L15 9 L13.4 15 L17 18 L9.6 17 Z', m, { d: 1, lw: 1.5 });
};
const anneauxM = (e: Etabli, m: string, ys: number[], w = 11, l = 4) => ys.forEach((y) => cordon(e, `M${n1(-w + (y - 10) * 0.08)} ${y} C${-w * 0.5} ${y + 4.4} ${w * 0.5} ${y + 4.4} ${n1(w - (y - 10) * 0.08)} ${y}`, l, m));
const racinesM = (e: Etabli, m: string, m2: string) => {
  cordon(e, 'M-11 6 C-14 14 8 14 9 22 C10 29 -6 29 -7 35', 4.6, m);
  cordon(e, 'M10 5 C14 14 -10 14 -10 22 C-10 30 6 28 7 35', 4.6, m2);
  cordon(e, 'M-1 3 C-5 12 5 18 1 25 C-1 29 1 32 0 35', 4, m);
};
const epines = (e: Etabli, m: string, s = 1) => { for (const [y, l] of [[10, 12], [18, 10], [26, 8]]) S(e, `M-9.6 ${y} L${n1(-10 - l * s)} ${n1(y - 5 * s)} L-9 ${y + 7} Z`, m, { d: 1.2, lw: 1.7 }); };
const ailerons = (e: Etabli, m: string) => { for (const [y, l] of [[8, 14], [16, 11], [24, 8]]) S(e, `M-8.6 ${y + 8} C${-10 - l * 0.6} ${y + 6} ${-10 - l} ${y - 2} ${-10 - l} ${y - 9} C${-8 - l * 0.5} ${y - 4} -12 ${y} -8.6 ${y} Z`, m, { d: 1.3, lw: 1.7 }); };
const aileG = (e: Etabli, m: string, s = 0.72) => aile(e, -7, 26, -16, s, m, -1);
const cristauxM = (e: Etabli, m: string, h = 17) => { for (const [x, r, k] of [[-10, -26, 0.7], [10, 26, 0.7], [-5, -12, 0.86], [5, 12, 0.86], [0, 0, 1.1]]) e.at(x, 12, r, 1, 1, (g) => cristal(g, 3.6, h * k, m)); };
const cristal = (e: Etabli, w: number, h: number, m: string) => S(e, poly([[-w, 2], [-w, -h * 0.66], [0, -h], [w, -h * 0.6], [w, 2]]), m, { d: w * 0.6, rim: 1, lw: 1.7, over: [ov(poly([[-w, 2], [-w, -h * 0.66], [0, -h], [-w * 0.1, 2]]), 'l', 0.6)] });
const flammesM = (e: Etabli, a: string, b: string) => { for (const [x, y, s] of [[-9, 12, 0.36], [9, 12, 0.36], [0, 11, 0.5]]) flamme(e, x, y, s, a, b); };
const rayonsM = (e: Etabli, m: string) => { for (const [x, r, h] of [[-12, -34, 12], [12, 34, 12], [-7, -18, 15], [7, 18, 15], [0, 0, 18]]) e.at(x, 11, r, 1, 1, (g) => S(g, `M-3.4 2 L0 ${-h} L3.4 2 Z`, m, { d: 1.2, lw: 1.7 })); };
const petalesM = (e: Etabli, m: string, m2: string) => { for (const [x, r, k] of [[-10, -44, 0.86], [10, 44, 0.86], [-6, -22, 1], [6, 22, 1], [0, 0, 1.12]]) e.at(x, 14, r, k, k, (g) => S(g, 'M0 3 C-6.4 -2 -5.6 -10 0 -16 C5.6 -10 6.4 -2 0 3 Z', r ? m : m2, { d: 1.5, lw: 1.7, over: [ov('M0 3 C-2.6 -2 -2 -10 0 -15 C1 -10 1 -2 0 3 Z', 'l', 0.5)] })); };
const plumesM = (e: Etabli, m: string, m2: string) => { for (const [x, r, l, i] of [[-9, -40, 24, 0], [9, 40, 24, 0], [-5, -20, 27, 1], [5, 20, 27, 1], [0, 0, 29, 0]]) plume(e, x, 14, r, l, i ? m2 : m); };
const ECAILLES = 'M-12 13 C-10 18 -6.6 18 -4.4 13.4 C-2 18 2 18 4.4 13.4 C6.6 18 10 18 12 13 M-10.6 20 C-9 24.6 -3 24.6 0 20 C3 24.6 9 24.6 10.6 20 M-9.8 27 C-8 31 -6 31 -4 27 C-2 31 2 31 4 27 C6 31 8 31 9.8 27';
const ecaillesM = (e: Etabli, m: string, w = 13) => evasee(e, m, w, 8, [ovl(ECAILLES, 1.8, 's', 0.9), ovl(ECAILLES, 0.7, 'l', 0.6)]);
const rivetsM = (e: Etabli, m: string, P: Pt[], r = 1.7) => P.forEach(([x, y]) => clou(e, x, y, r, m));
const HAUT: Pt[] = [[-9.6, 8.6], [-3.4, 7.2], [3.4, 7.2], [9.6, 8.6]];
const semisM = (e: Etabli, m: string, P: [number, number, number][]) => P.forEach(([x, y, r]) => etoile(e, x, y, r, m));

/* ================= Mains ================= */
const MAIN = 'M-9.4 0 C-9.4 -3.6 9.4 -3.6 10.4 0 L11.4 12.4 C11.4 19.4 -9.4 19.4 -10.4 12.4 Z';
const POUCE = 'M4.4 1.2 C12 0 14.4 7.8 9.6 11.2 C6.8 12.4 4 10 4.2 7 Z';
/** Poing ganté : dos de la main de face, doigts repliés de profil. */
function poing(e: Etabli, s: Omit<Gant, 'g2' | 'pal'>, f: boolean) {
  const [m, t] = [s.m ?? 'M', s.t ?? 'T'];
  const sillons = f ? 'M-4.8 10.6 L-5 17 M0.6 10.8 L0.6 17.8 M6 10.6 L6.2 17' : 'M-3.6 8 L-3.8 16.6 M1.6 8 L1.8 17.4 M6.6 11.6 L7 16.4';
  if (s.d === 'nus') return;
  if (s.d === 'bandes') {
    for (const [y, k] of [[0, 1], [5, 0.86], [10, 1]] as const) S(e, `M-9.8 ${y + 1.6} L10.2 ${y - 1.4} L10.8 ${y + 3.6} L-10 ${y + 6.4} Z`, k === 1 ? m : ton(m, k), { d: 1, lw: 1.5 });
    if (f) e.l('M-4.8 12 L-5 16 M0.6 11.4 L0.7 15.4 M5.8 10.8 L6.1 14.6', 1.2);
    else {
      e.l('M-6 12.4 L-6.4 16.2 M-1.4 12 L-1.6 16', 1.2);
      S(e, POUCE, ton(m, 1.05), { d: 1.6, lw: 1.7 }).l('M6 1.4 L11.6 6.4 M4.8 5.4 L9 10', 1.1);
    }
    return;
  }
  if (s.d === 'coupes') {
    S(e, 'M-9.4 0 C-9.4 -3.6 9.4 -3.6 10.4 0 L11 9 C6 11.4 -5 11.4 -10 9 Z', m, { d: 2.6, rim: 1.2 });
    e.l(f ? 'M-4 1 L-4.6 6 M1 0.6 L1 6.4 M6 1 L6.6 6' : 'M-6 3 C-2 4.4 3 4.4 7 3', 1.1);
    cordon(e, 'M-10 9 C-5 11.4 6 11.4 11 9', 1.9, t);
  } else if (s.d === 'ceste' || s.d === 'bloc') {
    const b = s.d === 'bloc';
    S(e, MAIN, m, { d: 3, rim: 1.3 });
    if (!f) {
      // de côté : la barre se montre par la tranche, et le pouce la serre
      if (b) {
        S(e, 'M-12.4 2 L9.6 -1.4 C14.8 2.4 15.6 9 13.8 14.6 C9 21 -7 21.8 -13.2 15.8 Z', t, { d: 4, rim: 1.7, lw: 2.1, over: [ov('M-12.4 2 L9.6 -1.4 L12.4 3.4 L-12.8 7.4 Z', 'l', 0.5)] });
        e.l('M-12.8 7.6 L4 5 M-6 7.4 L-6.6 19 M-0.4 6.6 L-0.4 20', 1.4);
        S(e, 'M2.6 2 C12.4 -1.4 17.4 8 11.8 13 C7.8 15 3 12 3 8 Z', ton(t, 1.12), { d: 2.2, lw: 1.9 });
      } else {
        S(e, 'M-13 8 C-9.6 6.6 -6 7.8 -5.4 10.4 L-5 18.4 C-6.4 21.4 -12.4 19.6 -13.4 14.8 Z', ton(t, 0.84), { d: 1.4, lw: 1.8 });
        S(e, 'M-6.4 9 C-1 11 7 11 13 8.4 L13.6 14 C11 20.4 1 21.2 -5.6 19.2 Z', t, { d: 2.8, rim: 1.4, lw: 2 });
        e.l('M-0.6 10.6 L-0.4 19.4', 1.4);
        S(e, POUCE, ton(m, 1.08), { d: 1.7, lw: 1.7 });
      }
    } else if (b) S(e, 'M-12.6 1 L13 1 L14.6 14.4 C12 21.4 -11 21.4 -13.6 14.4 Z', t, { d: 4, rim: 1.7, lw: 2.1 });
    else S(e, 'M-12.4 7.6 C-5 9.6 6 9.6 13 7.6 L13.6 14 C12 20.8 -10 20.8 -12.8 14 Z', t, { d: 3.2, rim: 1.5, lw: 2 });
    if (f) e.l(b ? 'M-12.8 8 C-5 10 6 10 13.6 8 M-4.6 9 L-4.8 18 M4.6 9 L4.8 18' : 'M-5 9.6 L-5.2 17.6 M0.6 10 L0.6 18.4 M6.2 9.6 L6.6 17.6', 1.4);
  } else {
    S(e, MAIN, m, { d: 3, rim: 1.4 });
    if (s.d === 'plates') {
      S(e, 'M-10.2 8.6 C-4 10.8 5 10.8 11.2 8.6 L11.4 12.6 C11.4 19.4 -9.4 19.4 -10.4 12.6 Z', t === 'T' ? ton(m, 1.12) : t, { d: 2, rim: 1.1, lw: 1.7 });
      if (f) e.l('M-8.8 4 C-3 6 5 6 10 4', 1.2);
    } else if (f) e.l('M-4 1 L-4.6 8 M1 0.6 L1 8.4 M6 1 L6.6 8', 1);
    e.l(sillons, 1.4);
    if (s.d === 'serres') {
      const L = s.l ?? 15;
      for (const x of [-7.4, -2.4, 2.8, 8]) S(e, `M${n1(x - 2.2)} 13.6 C${n1(x - 2.8)} 19 ${n1(x + 0.2)} ${n1(14 + L * 0.66)} ${n1(x + 3.6)} ${14 + L} C${n1(x + 4.4)} ${n1(14 + L * 0.5)} ${n1(x + 3.4)} 18 ${n1(x + 2.2)} 13.6 Z`, t, { d: 1.1, rim: 0.9, lw: 1.5, wo: 0.5 });
    }
  }
  if (!f && s.d !== 'ceste' && s.d !== 'bloc') S(e, POUCE, s.d === 'plates' ? ton(m, 1.06) : m, { d: 1.6, lw: 1.6 });
  phalanges(e, s, false);
  if (s.dos) e.at(f ? 0.5 : -2.4, s.d === 'ceste' ? 2 : 4, 0, f ? 0.52 : 0.4, f ? 0.52 : 0.5, (g) => orne(g, s));
}
const orne = (g: Etabli, s: Omit<Gant, 'g2' | 'pal'>) => (typeof s.dos === 'function' ? s.dos(g) : sigle(g, s.dos!, 0, 0, 1, s.dm?.[0] ?? 'T', s.dm?.[1] ?? 'A'));
/** Pointes, crocs, cristaux ou flammes sur les phalanges (vignette : à la base des doigts). */
function phalanges(e: Etabli, s: Omit<Gant, 'g2' | 'pal'>, ic: boolean) {
  if (!s.ph) return;
  const [k, m] = s.ph;
  const P: [number, number][] = ic ? [[-9.4, -26], [-3.1, -29], [3.1, -29], [9.4, -26]] : [[-7, 15], [-2, 16.4], [3.2, 16.4], [8.2, 15]];
  P.forEach(([x, y], i) => e.at(x, y, ic ? (i - 1.5) * 9 : 180 - (i - 1.5) * 9, 1, 1, (g) => {
    if (k === 'clous') clou(g, 0, ic ? -1 : 2.4, 2.3, m);
    else if (k === 'pointes') S(g, 'M-3 2 L0 -12 L3 2 Z', m, { d: 1.1, lw: 1.6 });
    else if (k === 'crocs') S(g, 'M-2.8 2 C-3.4 -5 -1 -9 3 -13 C3.4 -8 3.4 -3 2.8 2 Z', m, { d: 1.1, lw: 1.6 });
    else if (k === 'cristaux') cristal(g, 2.9, 14, m);
    else if (k === 'lames') { if (i === 1 || i === 2) S(g, 'M-2.4 3 L-2 -17 L1.6 -22 L2.4 3 Z', m, { d: 1, lw: 1.6, over: [ov('M-2.4 3 L-2 -17 L1.6 -22 L0 3 Z', 'l', 0.5)] }); }
    else if (i === 0 || i === 3 || i === 1) flamme(g, i === 1 ? 3 : 0, 2, i === 1 ? 0.42 : 0.3, m, 'gemY');
  }));
}

/* ================= La vignette : main ouverte, doigts vers le haut ================= */
const PEAU = '#5A4C4C';
const DOIGTS: [number, number, number][] = [[-9.4, 19, -9], [-3.2, 26, -3], [3.2, 28, 3], [9.4, 23.4, 9]];
function mainOuverte(e: Etabli, s: Omit<Gant, 'g2' | 'pal'>) {
  const [m, t] = [s.m ?? 'M', s.t ?? 'T'];
  const nu = s.d === 'nus' || s.d === 'bandes' || s.d === 'coupes' || s.d === 'ceste';
  const doigt = (g: Etabli, L: number) => {
    const tube = `M-3.3 3 L-3.1 ${n1(-L + 3.4)} C-3.1 ${n1(-L - 1)} 3.1 ${n1(-L - 1)} 3.1 ${n1(-L + 3.4)} L3.3 3 Z`;
    if (s.d === 'serres') S(g, `M-2.8 ${-L + 5} C-3.6 ${-L - 4} 0 ${-L - (s.l ?? 15) * 0.7} 4.6 ${n1(-L - (s.l ?? 15))} C4.4 ${-L - 7} 3.6 ${-L - 1} 2.8 ${-L + 5} Z`, t, { d: 1.2, lw: 1.6 });
    S(g, tube, nu ? PEAU : m, { d: 1.6, rim: 0.9, lw: 1.8 });
    if (s.d === 'plates' || s.d === 'bloc') {
      S(g, `M-3.6 2 L-3.4 ${n1(-L * 0.42)} C-1 ${n1(-L * 0.42 - 2.4)} 1 ${n1(-L * 0.42 - 2.4)} 3.4 ${n1(-L * 0.42)} L3.6 2 Z`, ton(m, 1.12), { d: 1.4, rim: 0.9, lw: 1.6 });
      g.l(`M-3 ${n1(-L * 0.7)} C-1 ${n1(-L * 0.7 - 1.6)} 1 ${n1(-L * 0.7 - 1.6)} 3 ${n1(-L * 0.7)}`, 1.3);
    } else if (s.d === 'coupes' || s.d === 'ceste') {
      S(g, `M-3.7 3 L-3.6 ${n1(-L * 0.4)} L3.6 ${n1(-L * 0.4)} L3.7 3 Z`, m, { d: 1.3, rim: 0.9, lw: 1.6 });
      cordon(g, `M-3.6 ${n1(-L * 0.4)} L3.6 ${n1(-L * 0.4)}`, 1.5, t);
    } else if (s.d === 'bandes') g.l(`M-3.2 ${n1(-L * 0.24)} L3.2 ${n1(-L * 0.36)} M-3.2 ${n1(-L * 0.46)} L3.2 ${n1(-L * 0.58)}`, 4.4, 'ink').l(`M-3.2 ${n1(-L * 0.24)} L3.2 ${n1(-L * 0.36)} M-3.2 ${n1(-L * 0.46)} L3.2 ${n1(-L * 0.58)}`, 2.6, m + '.b');
    else if (s.d !== 'nus') g.l(`M-1.4 ${n1(-L * 0.5)} L1.6 ${n1(-L * 0.5)}`, 1);
  };
  e.at(11, -9, 46, 1.1, 1.1, (g) => doigt(g, 19));
  DOIGTS.forEach(([x, L, r]) => e.at(x, -27, r, 1, 1, (g) => doigt(g, L)));
  const paume = 'M-12.6 3 L-13.8 -10 C-14.4 -18 -13.8 -25 -12.6 -29.4 C-6 -32.6 6 -32.6 12.8 -29.4 C14.2 -24 14.4 -16 13.6 -9 L12.2 3 Z';
  if (s.d === 'nus' || s.d === 'bandes') S(e, paume, PEAU, { d: 3, rim: 1.4, lw: 2.1 });
  else S(e, paume, m, { d: 3.4, rim: 1.6, lw: 2.1 });
  if (s.d === 'bandes') for (const [y, k] of [[-28, 1], [-20.6, 0.86], [-13, 1], [-5.6, 0.86]] as const) S(e, `M-14.6 ${y + 6} L14.4 ${y} L14 ${y + 7.4} L-14 ${y + 13} Z`, k === 1 ? m : ton(m, k), { d: 1.3, lw: 1.7 });
  if (s.d === 'cuir' || s.d === 'serres') e.l('M-6.4 -28 L-5.4 -19 M0 -29.4 L0 -20 M6.4 -28 L5.4 -19', 1.2);
  if (s.d === 'plates') for (const [x, y] of [[-9.4, -27], [-3.2, -29.6], [3.2, -29.6], [9.4, -27]]) S(e, rond(x, y, 3.5, 3.2), t, { d: 1.2, lw: 1.5 });
  if (s.d === 'ceste') S(e, 'M-16 -34 C-6 -39.6 6 -39.6 16 -34 L16.4 -23.6 C6 -29 -6 -29 -16.4 -23.6 Z', t, { d: 3, rim: 1.5, lw: 2.1 }).l('M-8 -36 L-8 -27.6 M0 -37.4 L0 -28.6 M8 -36 L8 -27.6', 1.4);
  if (s.d === 'bloc') S(e, 'M-17 -37 C-6 -41 6 -41 17 -37 L18 -10 C8 -6.6 -8 -6.6 -18 -10 Z', t, { d: 4, rim: 1.8, lw: 2.2 }).l('M-17.6 -24 C-6 -27.6 6 -27.6 17.6 -24', 1.5);
  phalanges(e, s.d === 'ceste' || s.d === 'bloc' ? { ...s, ph: s.ph } : s, true);
  if (s.dos) e.at(0, s.d === 'bloc' ? -17 : -12.4, 0, 0.86, 0.86, (g) => orne(g, s));
}

/* ================= Les pièces ================= */
const eclipse = (e: Etabli) => { S(e, poly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const r = i % 2 ? 9.8 : 13.4; return [Math.cos(a) * r, Math.sin(a) * r] as Pt; })), 'T', { d: 1.6 }); e.s(rond(1.4, -0.8, 8), 'C', { d: 1.2, lw: 1.4, wo: 0.3 }); };
const pierreG = (m: string, bord = 'T') => (e: Etabli) => { S(e, rond(0, 0, 9.6, 11), bord, { d: 1.5 }); gemme(e, 0, 0, 6.4, 8.2, m); };

export const GANTS: Record<string, Gant> = {
  /* ---------- gladiateur ---------- */
  glad_gloves_v1_com: { d: 'plates', man: (e) => { evasee(e, 'M'); ourlet(e, 'M*0.84'); rivetsM(e, 'T', HAUT); }, ph: ['clous', 'T'] },
  gantelets_gladiateur: { d: 'ceste', pal: propre('leather', 'bronze', 'plume', 'darkLeather', 'cloth'), man: (e) => { droite(e, 'C'); sanglesM(e, 'M', 'T', [9, 18, 27]); } },
  glad_gloves_t2: { d: 'ceste', m: 'C', dos: 'trident', dm: ['T', 'A'], man: (e) => { evasee(e, 'C'); const d = 'M-12 10 L-3 34 M-6 8 L5 34 M1 8 L-7 34 M8 8 L-1 34 M12 10 L6 30 M-12 18 L8 34'; e.l(d, 2.8, 'ink').l(d, 1.4, 'F.b'); ourlet(e, 'M'); poignet(e, 'M'); } },
  glad_gloves_v2_unc: { d: 'plates', dos: 'croix', dm: ['A', 'T'], man: (e) => { lamesM(e, 'M', 3, 13.4); ourlet(e, 'A', 13.4, 8, 4); } },
  gantelets_acier: { d: 'plates', t: '#7D93AA', pal: propre('#9DB2C6', 'steel', 'cobalt', 'darkLeather', 'cloth'), man: (e) => { droite(e, 'C'); pointeM(e, 'M', 12); e.l('M0 -4 L0 28', 1.7).l('M1.4 -1 L1.4 27', 1, 'M.l'); poignet(e, 'T'); rivetsM(e, 'T', [[-9, 14], [9, 14]]); } },
  glad_gloves_v3_rar: { d: 'plates', dos: pierreG('A'), man: (e) => { ailerons(e, 'T'); evasee(e, 'M'); ourlet(e, 'T', 13, 8, 4); e.l('M-7 14 C-5 22 -5 28 -6 33 M7 14 C5 22 5 28 6 33', 1.4, 'M.l'); } },
  gantelets_imperiaux: { d: 'plates', dos: 'aigle', pal: propre('bronze', 'gold', 'gemR', '#7A2E6E', 'white'), man: (e) => { for (const x of [-9, -3, 3, 9]) S(e, `M${x - 3} 6 L${x + 3} 6 L${x + 2.6} -6 L${x} -9 L${x - 2.6} -6 Z`, 'C', { d: 1.1, lw: 1.6 }); evasee(e, 'M'); ourlet(e, 'T'); poignet(e, 'T'); gemme(e, 0, 20, 3.6, 5, 'A'); } },
  glad_gloves_t5: { d: 'ceste', m: 'A', t: 'M', dos: 'laurier', dm: ['T', 'A'], man: (e) => { evasee(e, 'A'); sanglesM(e, 'M', 'T', [14, 25]); ourlet(e, 'T', 13, 8, 4); } },
  glad_gloves_v4_epi: { d: 'plates', dos: pierreG('A'), man: (e) => { aileG(e, 'F', 0.82); evasee(e, 'M', 12); ourlet(e, 'T', 12); poignet(e, 'T'); } },
  glad_gloves_v4b_epi: { d: 'plates', t: 'T', dos: 'croix', dm: ['T', 'A'], man: (e) => { crispin(e, 'M', 16); crispinBord(e, 'T', 16); S(e, 'M-2 12 L2 12 L2 34 L-2 34 Z', 'T', { d: 0.8, lw: 1.5 }); } },
  glad_gloves_t6: { d: 'ceste', m: 'C', t: 'M', dos: 'lion', dm: ['M', 'A'], man: (e) => { evasee(e, 'C'); for (const i of [0, 1, 2, 3]) for (const s of [-1, 1]) feuille(e, s * (2.4 + i * 0.4), 32 - i * 5.4, s * 46, 0.62, 'M'); ourlet(e, 'M'); gemme(e, 0, 8, 3, 3.8, 'A'); } },
  glad_gloves_v5_leg: { d: 'plates', t: 'T', dos: 'soleil', dm: ['M', 'A'], man: (e) => { rayonsM(e, 'M'); evasee(e, 'M', 12.6, 10); ourlet(e, 'T', 12.6, 10); poignet(e, 'T'); } },
  gantelets_celestes: { d: 'plates', t: 'T', dos: 'etoile', pal: propre('silver', 'gold', 'gemB', '#2E5FB8', 'plumeW'), man: (e) => { aileG(e, 'F', 0.98); evasee(e, 'C', 12); lamesM(e, 'M', 2, 12.4); ourlet(e, 'T', 12.4, 8, 4); } },
  gantelets_olympe: { d: 'plates', t: 'T', dos: 'enclume', dm: ['darkiron', 'T'], ph: ['clous', 'A'], pal: propre('gold', 'bronze', 'fire', '#6E1F14', 'white'), man: (e) => { flammesM(e, 'A', 'gemY'); evasee(e, 'M', 13.4, 10); ourlet(e, 'T', 13.4, 10); const d = 'M-6 17 L-2 22 L-6 28 M6 17 L3 23 L6 30'; e.l(d, 3.4, 'ink').l(d, 1.6, 'A.l'); } },

  /* ---------- berserker ---------- */
  bers_gloves_v1_com: { d: 'ceste', m: 'C', t: 'M', man: (e) => { droite(e, 'C'); fourrureM(e, 'F'); poignet(e, 'M'); } },
  gantelets_fureur: { d: 'plates', ph: ['pointes', 'T'], pal: propre('iron', 'darkiron', 'plume', 'darkLeather', 'fur'), man: (e) => { epines(e, 'T'); evasee(e, 'C', 12); sanglesM(e, 'M', 'T', [9, 20]); poignet(e, 'M'); } },
  bers_gloves_t2: { d: 'cuir', ph: ['crocs', 'T'], dos: 'sanglier', dm: ['A', 'gemY'], man: (e) => { evasee(e, 'M'); fourrureM(e, 'F'); S(e, 'M-10 22 C-3 24 3 24 10 22 L9.6 27 C3 29 -3 29 -9.6 27 Z', 'C', { d: 1.2 }); } },
  bers_gloves_v2_unc: { d: 'serres', t: 'T', l: 12, dos: 'loup', dm: ['M', 'A'], m: 'C', man: (e) => { lamesM(e, 'M', 2, 12.6); fourrureM(e, 'F', 5, 15); } },
  bers_gloves_t3: { d: 'serres', t: 'T', l: 17, man: (e) => { evasee(e, 'M'); fourrureM(e, 'M', 17, 12); fourrureM(e, 'M*1.14', 5, 15); }, dos: (e) => { S(e, rond(0, 3, 6.4, 5.4), 'M*0.6', { d: 0, lw: 1.4 }); for (const [x, y] of [[-7, -5], [-2.4, -8], [2.4, -8], [7, -5]]) e.s(rond(x, y, 2.4), 'M*0.6', { d: 0, lw: 1.2, wo: 0 }); } },
  bers_gloves_v3_rar: { d: 'bloc', t: 'T', dos: 'enclume', dm: ['darkiron', 'M'], man: (e) => { lamesM(e, 'M', 3); ourlet(e, 'T', 13, 8, 4); rivetsM(e, 'T', [[-9, 18], [9, 18], [-8.6, 27], [8.6, 27]]); } },
  gantelets_sang: { d: 'plates', ph: ['pointes', 'T'], pal: propre('#9A2C24', 'darkiron', 'gemR', '#3A1414', 'furDark'), dos: (e) => { e.s('M0 -13 C6 -4 8 1 7 5 C5 11 -5 11 -7 5 C-8 1 -6 -4 0 -13 Z', 'A', { d: 2, rim: 1.2, lw: 1.8, wo: 0.6 }); }, man: (e) => { epines(e, 'T', 1.1); dents(e, 'M', 10); S(e, 'M-10.8 18 C-3 20 3 20 10.8 18 L10.4 23.4 C3 25.4 -3 25.4 -10.4 23.4 Z', 'T', { d: 1.3 }); } },
  bers_gloves_t5: { d: 'ceste', m: 'C', t: 'M', ph: ['cristaux', 'A'], man: (e) => { evasee(e, 'C'); fourrureM(e, 'F'); runes(e, 0, 26, 26, 1, 0.9, 'A.l', 2); }, dos: (e) => runes(e, 0, 0, 0, 1, 1.9, 'A.l', 1) },
  bers_gloves_v4_epi: { d: 'serres', t: 'T', l: 17, dos: 'dragon', dm: ['M*1.2', 'A'], man: (e) => { ecaillesM(e, 'M'); ourlet(e, 'T'); poignet(e, 'T'); } },
  bers_gloves_v4b_epi: { d: 'ceste', t: 'T', ph: ['flammes', 'A'], man: (e) => { dents(e, 'M', 9); const d = 'M-6 12 L-2 18 L-7 25 L-3 33 M-2 18 L5 20 L8 28 M5 20 L4 11'; e.l(d, 3.6, 'ink').l(d, 1.8, 'A.b'); } },
  gantelets_dragon: { d: 'serres', t: 'T', l: 19, dos: 'oeil', dm: ['T', 'A'], pal: propre('dragon', 'gold', 'gemY', '#5C1814', 'bone'), man: (e) => { epines(e, 'T', 1.3); ecaillesM(e, 'M', 14); ourlet(e, 'T', 14); } },
  bers_gloves_v5_leg: { d: 'plates', t: 'T', ph: ['flammes', 'A'], dos: pierreG('A'), man: (e) => { flammesM(e, 'A', 'F'); evasee(e, 'M', 13, 10); ourlet(e, 'T', 13, 10); poignet(e, 'T'); } },
  bers_gloves_t7: { d: 'plates', ph: ['cristaux', 'A'], dos: 'crane', dm: ['bone', 'A'], man: (e) => { cristauxM(e, 'A', 16); dents(e, 'M', 6); S(e, 'M-10.8 19 C-3 21 3 21 10.8 19 L10.4 24 C3 26 -3 26 -10.4 24 Z', 'T', { d: 1.3 }); } },

  /* ---------- rôdeur ---------- */
  rod_gloves_v1_com: { d: 'coupes', man: (e) => { droite(e, 'M'); ourlet(e, 'C', 10.8, 10, 4); sanglesM(e, 'C', 'T', [21]); } },
  gants_archer: { d: 'coupes', pal: propre('#9A6A3E', 'darkLeather', 'brass', '#6E4A2E', 'cloth'), man: (e) => { evasee(e, 'M', 12, 3); S(e, 'M-5 4 C-2 5 2 5 5 4 L4.4 34 L-4.4 34 Z', 'C', { d: 1.3 }); lacets(e, 'F'); } },
  rod_gloves_t2: { d: 'cuir', dos: 'chene', dm: ['T', 'A'], man: (e) => { evasee(e, 'M'); fourrureM(e, 'F'); sanglesM(e, 'C', 'brass', [24]); } },
  rod_gloves_v2_unc: { d: 'cuir', m: 'C', man: (e) => { droite(e, 'C'); pointeM(e, 'M', 14); cordon(e, 'M-12 13 C-6 10 -3 4 0 -3 C3 4 6 10 12 13', 1.8, 'T'); gemme(e, 0, 13, 4.4, 6.4, 'A'); poignet(e, 'T'); }, ph: ['clous', 'T'] },
  rod_gloves_t3: { d: 'coupes', man: (e) => { droite(e, 'M'); S(e, 'M-8 12 L3 10 L5 21 L-7 23 Z', 'A', { d: 1.3 }); e.l('M-9 14 L-6 13 M-8.6 19 L-5.6 18.4 M2 13 L5 12.4 M3 18 L6 17.4', 1.5, 'cloth.b'); for (const y of [27, 31]) cordon(e, `M-9.6 ${y} C-4 ${y + 2} 4 ${y + 2} 9.6 ${y}`, 2, 'rope'); } },
  rod_gloves_v3_rar: { d: 'cuir', dos: 'flocon', dm: ['A', 'A'], man: (e) => { evasee(e, 'M'); fourrureM(e, 'F', 5, 16); cordon(e, 'M-9.8 28 C-4 30 4 30 9.8 28', 2, 'T'); } },
  gants_lynx: { d: 'serres', t: 'bone', l: 11, dos: 'oeil', dm: ['C', 'A'], pal: propre('#C79A58', 'darkLeather', 'gemY', '#8A5E33', '#E8D3A8'), man: (e) => { evasee(e, 'M'); e.l('M-6 22 L-5 23.4 M2 20 L3.4 21 M6 27 L7 28 M-3 29 L-2 30 M-8 28 L-7.4 29', 3, 'T.b'); fourrureM(e, 'F', 5, 14); } },
  rod_gloves_t5: { d: 'coupes', dos: 'griffures', dm: ['A', 'A'], man: (e) => { droite(e, 'M'); fourrureM(e, 'F', 5, 14); sanglesM(e, 'T', 'iron', [23]); } },
  rod_gloves_v4_epi: { d: 'serres', t: 'T', l: 13, m: 'M', dos: 'loup', dm: ['F', 'A'], man: (e) => { lamesM(e, 'M', 2, 12); fourrureM(e, 'F', 4, 15); } },
  rod_gloves_v4b_epi: { d: 'serres', t: 'A', l: 16, dos: 'aigle', dm: ['T', 'A'], m: 'C', man: (e) => { plumesM(e, 'F', '#8A5A3A'); evasee(e, 'M', 11.4, 12); ourlet(e, 'T', 11.4, 12, 4); } },
  rod_gloves_t6: { d: 'cuir', dos: 'cerf', dm: ['M*1.4', 'A'], man: (e) => { const d = 'M-8 14 C-14 8 -18 4 -18 -6 M-13.6 7 C-18 7 -21 4 -23 0 M8 14 C14 8 18 4 18 -6 M13.6 7 C18 7 21 4 23 0'; cordon(e, d, 3.2, 'bone'); evasee(e, 'M'); ourlet(e, 'T', 13, 8, 4); lacets(e, 'T'); } },
  rod_gloves_v5_leg: { d: 'plates', t: 'T', dos: 'etoile', dm: ['T', 'A'], man: (e) => { cristauxM(e, 'A', 18); pointeM(e, 'M', 5); cordon(e, 'M-12 13 C-6 10 -3 6 0 3 C3 6 6 10 12 13', 1.8, 'T'); poignet(e, 'T'); } },
  rod_gloves_t7: { d: 'cuir', dos: 'lune', dm: ['T', 'A'], man: (e) => { evasee(e, 'M', 12); S(e, 'M-3 12 C-13 9 -17 1 -15 -9 C-11 -1 -6 3 0 4 C6 3 11 -1 15 -9 C17 1 13 9 3 12 Z', 'T', { d: 1.8 }); gemme(e, 0, 8, 3, 4, 'A'); poignet(e, 'T'); } },

  /* ---------- arcaniste ---------- */
  arca_gloves_v1_com: { d: 'coupes', man: (e) => { droite(e, 'M'); ourlet(e, 'T', 10.6, 9, 4); e.s('M-5 18 C-2 15 3 16 4 19 C7 21 4 25 1 24 C-2 27 -6 24 -5 18 Z M6 27 C8 26 9 28 7.6 29.4 Z', 'A', { d: 0, lw: 0, wo: 0, rim: 0 }); } },
  gants_arcanes: { d: 'coupes', pal: propre('#3F4E8C', 'silver', 'gemB', '#28335F', 'cloth'), man: (e) => { evasee(e, 'M', 12); ourlet(e, 'T', 12, 8, 4); runes(e, 0, 17, 28, 2, 0.9, 'A.l', 0); }, dos: (e) => runes(e, 0, 0, 0, 1, 2, 'A.l', 3) },
  arca_gloves_t2: { d: 'coupes', dos: pierreG('A'), man: (e) => { crispin(e, 'M', 15); crispinBord(e, 'C', 15); for (const [x, i] of [[-6, 0], [0, 1], [6, 2]]) runes(e, x, 19, 19, 1, 0.74, 'T.l', i); poignet(e, 'T'); } },
  arca_gloves_v2_unc: { d: 'cuir', dos: pierreG('A'), man: (e) => { petalesM(e, 'M', 'M*1.16'); evasee(e, 'M', 11, 14); ourlet(e, 'T', 11, 14, 4); } },
  arca_gloves_t3: { d: 'coupes', dos: 'etoile', dm: ['T', 'A'], man: (e) => { evasee(e, 'M'); ourlet(e, 'T', 13, 8, 3.6); semisM(e, 'T', [[-5, 17, 2.8], [5, 20, 3.2], [-3, 27, 2.4], [6, 29, 2]]); } },
  arca_gloves_v3_rar: { d: 'cuir', dos: pierreG('A'), man: (e) => { cristauxM(e, 'M', 20); evasee(e, 'C', 11.6, 12); ourlet(e, 'T', 11.6, 12, 4); } },
  gants_nebuleuse: { d: 'cuir', dos: 'vague', dm: ['A', 'A'], pal: propre('#5A3684', 'silver', 'gemP', '#2A1A44', 'white'), man: (e) => { evasee(e, 'C', 13, 2); evasee(e, 'M', 11.6, 10); const d = 'M-8 14 C-2 10 6 14 4 20 C2 24 -4 22 -3 18'; e.l(d, 3.4, 'ink').l(d, 1.7, 'A.l'); semisM(e, 'T', [[-9, 5, 2.4], [7, 4, 2], [6, 28, 2.4], [-5, 29, 2]]); } },
  arca_gloves_t5: { d: 'coupes', dos: 'zodiaque', dm: ['T', 'A'], man: (e) => { crispin(e, 'M', 16); crispinBord(e, 'T', 16); for (const x of [-7, 0, 7]) gemme(e, x, 17, 2.2, 3, 'A'); poignet(e, 'T'); } },
  arca_gloves_v4_epi: { d: 'cuir', dos: 'orbite', dm: ['T', 'A'], man: (e) => { evasee(e, 'M', 13, 4); cordon(e, 'M-13 5 C-6 2 6 2 13 5', 2, 'T'); const d = 'M-7 12 L-1 16 L6 13 L4 24 L-4 28'; e.l(d, 1, 'T.l'); semisM(e, 'T', [[-7, 12, 2.4], [-1, 16, 2], [6, 13, 2.8], [4, 24, 2], [-4, 28, 2.4]]); } },
  arca_gloves_v4b_epi: { d: 'cuir', dos: 'oeil', dm: ['T', 'A'], man: (e) => { pointeM(e, 'M', 14); cordon(e, 'M-12.4 13 C-6 10 -3 2 0 -6 C3 2 6 10 12.4 13', 2, 'T'); gemme(e, 0, 10, 3.6, 5.4, 'A'); e.l('M0 18 L0 32', 1.4, 'T.l'); } },
  arca_gloves_t6: { d: 'coupes', dos: 'lune', dm: ['T', 'A'], man: (e) => { evasee(e, 'C', 14, 2); evasee(e, 'M', 12, 11); ourlet(e, 'T', 12, 11, 3.6); semisM(e, 'T', [[-8, 5, 2.4], [0, 4.6, 2], [8, 5, 2.4], [-4, 21, 2.6], [5, 26, 2.2]]); } },
  arca_gloves_v5_leg: { d: 'cuir', dos: 'soleil', dm: ['M', 'A'], m: 'T', man: (e) => { plumesM(e, 'A', 'A*1.2'); evasee(e, 'M', 11.4, 12); ourlet(e, 'T', 11.4, 12, 4); poignet(e, 'M'); } },
  arca_gloves_t7: { d: 'coupes', dos: 'infini', dm: ['T', 'A'], man: (e) => { crispin(e, 'C', 18); crispin(e, 'M', 14); crispinBord(e, 'T', 14); gemme(e, 0, 19, 3.4, 5, 'A'); poignet(e, 'T'); } },

  /* ---------- assassin ---------- */
  assa_gloves_v1_com: { d: 'cuir', ph: ['lames', 'T'], man: (e) => { droite(e, 'M'); sanglesM(e, 'C', 'T', [11, 22]); } },
  gants_vipere: { d: 'cuir', ph: ['crocs', 'F'], dos: 'serpent', dm: ['M*1.3', 'A'], pal: propre('#4F7A3A', 'darkLeather', 'gemR', '#2E4A22', 'bone'), man: (e) => { ecaillesM(e, 'M', 12); ourlet(e, 'T', 12, 8, 4); } },
  assa_gloves_t2: { d: 'serres', dos: 'lune', dm: ['T', 'A'], man: (e) => { pointeM(e, 'M', 8); e.l('M-7 14 C-3 12 -1 8 0 4 C1 8 3 12 7 14', 1.5, 'T.b'); sanglesM(e, 'C', 'T', [24], 11); } },
  assa_gloves_v2_unc: { d: 'serres', m: 'C', t: 'M', l: 17, man: (e) => { ecaillesM(e, 'M', 12); ourlet(e, 'T', 12, 8, 4); }, dos: pierreG('A') },
  assa_gloves_t3: { d: 'serres', t: 'T', dos: 'scorpion', dm: ['A', 'gemR'], man: (e) => { epines(e, 'M*1.3', 0.8); lamesM(e, 'M', 4, 13); } },
  assa_gloves_v3_rar: { d: 'serres', l: 17, dos: 'oni', dm: ['M*1.2', 'A'], m: 'C', man: (e) => { lamesM(e, 'M', 3); cordon(e, 'M-12.4 9 C-6 6 6 6 12.4 9', 2.2, 'T'); } },
  gants_nuit: { d: 'serres', l: 18, dos: 'etoile', dm: ['T', 'A'], pal: propre('#2E3350', 'silver', 'gemB', '#1B1E33', 'white'), man: (e) => { dents(e, 'M', 11, 12); semisM(e, 'T', [[-4, 14, 2.4], [5, 19, 2], [-2, 25, 2.2]]); poignet(e, 'T'); } },
  assa_gloves_t5: { d: 'serres', dos: (e) => { e.s(rond(0, 0, 10), 'C', { d: 1.4, lw: 1.7, wo: 0.6, over: [ov('M0 -12 L14 -12 L14 12 L0 12 Z', 'b', 1, 'T')] }); }, man: (e) => { evasee(e, 'C', 13, 8, [ov('M0 0 L16 0 L16 40 L0 40 Z', 'b', 1, 'T')]); e.l('M0 6 L0 35', 1.5); } },
  assa_gloves_v4_epi: { d: 'serres', dos: 'mon', dm: ['T', 'A'], man: (e) => { lamesM(e, 'M', 4, 13.4, 'M*1.3'); for (const x of [-6, 0, 6]) e.l(`M${x} 12 L${x} 16 M${x} 19 L${x} 23 M${x} 26 L${x} 30`, 1.9, 'A.b'); cordon(e, 'M-13 9 C-6 6 6 6 13 9', 2.2, 'T'); } },
  assa_gloves_v4b_epi: { d: 'serres', dos: 'lotus', dm: ['M*1.2', 'A'], m: 'C', man: (e) => { petalesM(e, 'M', 'M*1.2'); evasee(e, 'C', 11, 14); ourlet(e, 'T', 11, 14, 4); } },
  assa_gloves_t6: { d: 'serres', l: 18, dos: eclipse, man: (e) => { evasee(e, 'C', 14, 4); evasee(e, 'M', 12, 11); ourlet(e, 'T', 12, 11, 4); gemme(e, 0, 25, 2.8, 3.8, 'A'); } },
  assa_gloves_v5_leg: { d: 'serres', t: 'A', l: 21, dos: 'oni', dm: ['T', 'A'], man: (e) => { for (const s of [-1, 1]) corne(e, s * 8, 13, s * 12, 0.62, 'T', s as 1 | -1); lamesM(e, 'M', 3); cordon(e, 'M-12.4 9 C-6 6 6 6 12.4 9', 2.2, 'T'); } },
  assa_gloves_t7: { d: 'serres', t: 'A', l: 19, dos: 'oeil', dm: ['T', 'A'], man: (e) => { cristauxM(e, 'A', 20); dents(e, 'M', 4); const d = 'M-5 14 L-1 20 L-5 26 M-1 20 L6 23 L4 31'; e.l(d, 3.2, 'ink').l(d, 1.5, 'A.l'); } },

  /* ---------- toutes classes ---------- */
  gants_fosse: { d: 'bandes', pal: propre('cloth', 'rope', '#A9281F', 'leather', 'cloth'), man: (e) => bandesM(e, 'M', 'A') },
  u_poigne_lutteur: { d: 'coupes', dos: 'taureau', dm: ['T', 'A'], pal: propre('#8A5636', 'bronze', 'gemR', 'darkLeather', 'cloth'), man: (e) => { S(e, 'M-15 5 C-6 2 6 2 15 5 L13 34 C5 37 -5 37 -13 34 Z', 'M', { d: 4, rim: 1.7, lw: 2.2 }); sanglesM(e, 'C', 'T', [9, 18, 27], 14.6); } },
  u_gants_prestidigitateur: { d: 'cuir', pal: propre('#F1ECDF', 'amethyst', 'gemP', '#3A2A4E', 'white'), man: (e) => { e.at(5, 10, 14, 1, 1, (g) => { S(g, 'M-7 -18 L7 -18 L7 4 L-7 4 Z', 'white', { d: 1 }); g.s('M0 -14 L4 -8 L0 -2 L-4 -8 Z', 'gemR', { d: 0.6, lw: 1.2, wo: 0 }); }); e.at(-3, 11, -10, 1, 1, (g) => { S(g, 'M-7 -18 L7 -18 L7 4 L-7 4 Z', 'white', { d: 1 }); g.s('M0 -15 C5 -10 6 -6 3 -5 L1.4 -5 L2 -2 L-2 -2 L-1.4 -5 L-3 -5 C-6 -6 -5 -10 0 -15 Z', '#2A1E2E', { d: 0, lw: 1, wo: 0 }); }); evasee(e, 'C', 12, 9); ourlet(e, 'M', 12, 9); for (const y of [18, 24, 30]) clou(e, 0, y, 2, 'T'); }, dos: (e) => e.l('M-7 -10 L-6 9 M0 -11 L0 10 M7 -10 L6 9', 2.4, 'T.b') },
  u_fers_rompus: { d: 'bandes', m: 'F', pal: propre('iron', 'darkiron', 'gemR', '#3A2A26', 'cloth'), man: (e) => {
    // bracelets de forçat : la chaîne pend encore, son dernier maillon ouvert
    chaine(e, [[-11, 15], [-18.6, 21], [-19.4, 30], [-23, 39]], 3.2, 'T'); chaine(e, [[11, 15], [18.4, 20], [18.6, 29]], 3.2, 'T');
    e.l('M-22 41 C-27 41 -28 47 -24 49.4 M17 31.6 C14.6 35.6 18 39.6 21.6 37.6', 4.6, 'ink').l('M-22 41 C-27 41 -28 47 -24 49.4 M17 31.6 C14.6 35.6 18 39.6 21.6 37.6', 2.4, 'T.b');
    for (const [y, k] of [[24, 0.86], [28.6, 1]] as const) S(e, `M-10 ${y + 1.6} L10 ${y - 1} L9.6 ${y + 4.6} L-9.6 ${y + 7} Z`, k === 1 ? 'F' : 'F*0.86', { d: 1, lw: 1.5 });
    S(e, 'M-14 5.6 C-5 2.6 5 2.6 14 5.6 L13.4 23 C5 26 -5 26 -13.4 23 Z', 'M', { d: 4.2, rim: 1.8, lw: 2.2 });
    S(e, 'M-14.8 3.6 C-5 0.6 5 0.6 14.8 3.6 L14.4 8.4 C5 5.4 -5 5.4 -14.4 8.4 Z', 'T', { d: 1.4 });
    S(e, 'M-13.6 19.4 C-5 22.4 5 22.4 13.6 19.4 L13.2 24 C5 27 -5 27 -13.2 24 Z', 'T', { d: 1.4 });
    S(e, 'M-5.4 6.6 L5.4 6.6 L5.4 18.6 L0 22 L-5.4 18.6 Z', 'M*1.16', { d: 1.6, lw: 1.8 });
    e.s('M0 9.4 C2.6 9.4 2.8 12.6 1.3 13.6 L2 18 L-2 18 L-1.3 13.6 C-2.8 12.6 -2.6 9.4 0 9.4 Z', '#140B0D', { d: 0, lw: 0.8, wo: 0 });
    const d = 'M12 7.6 L8.6 11 L11.4 14.4 L8 18.6 L10 22.6'; e.l(d, 3, 'ink').l(d, 1, 'A.l');
    for (const s of [-1, 1]) clou(e, s * 10.4, 14, 2, 'T');
  } },
  u_griffes_vampire: { d: 'serres', l: 24, dos: pierreG('A'), pal: propre('#5A2030', 'silver', 'gemR', '#22101A', 'bone'), man: (e) => { for (const s of [-1, 1]) S(e, `M${s * 6} 24 C${s * 14} 18 ${s * 20} 8 ${s * 22} -8 C${s * 17} -4 ${s * 15} 0 ${s * 15} 4 C${s * 11} 0 ${s * 8} 2 ${s * 7} 7 C${s * 4} 4 ${s * 2} 6 0 10 L0 26 Z`, 'C', { d: 2, rim: 1.2, lw: 1.9 }).l(`M${s * 6} 22 C${s * 12} 14 ${s * 17} 5 ${s * 21} -6 M${s * 4} 20 L${s * 14} 5 M${s * 2} 18 L${s * 7} 8`, 1.2); evasee(e, 'M', 10.6, 17); ourlet(e, 'T', 10.6, 17, 4); } },
};

/* ================= Ensembles à thème ================= */
const fioleG = (e: Etabli, x: number, y: number, m: string) => { S(e, `M${x - 2.4} ${y - 6} L${x + 2.4} ${y - 6} L${x + 2.4} ${y - 3} C${x + 5} ${y - 1} ${x + 5} ${y + 6} ${x} ${y + 6.6} C${x - 5} ${y + 6} ${x - 5} ${y - 1} ${x - 2.4} ${y - 3} Z`, m, { d: 1.2, lw: 1.6 }); clou(e, x, y - 7, 1.9, 'wood'); };
export const THEMES_GANTS: Record<string, (age: number) => Gant> = {
  bourreau: (a) => ({ d: 'cuir', m: a === 1 ? 'M' : 'M*1.1', ph: a >= 3 ? ['pointes', 'T'] : a === 2 ? ['clous', 'T'] : undefined, dos: a >= 2 ? 'croix' : undefined, dm: ['A', 'A'], man: (e) => { evasee(e, 'M', 13.6, 1); e.l('M-6 6 C-5 14 -5 22 -6 32 M5 5 C5 14 4 24 6 32', 1.2); sanglesM(e, a === 4 ? 'T' : 'C', a === 1 ? 'iron' : 'T', a === 1 ? [24] : a === 2 ? [8, 24] : [6, 15, 25], 13.4); if (a === 4) epines(e, 'T', 0.9); } }),
  titan: (a) => ({ d: 'bloc', m: 'C', t: a === 1 ? 'M' : 'M*1.1', ph: ['clous', 'T'], dos: a >= 3 ? 'enclume' : undefined, dm: ['T', 'A'], man: (e) => { S(e, 'M-15.6 6 C-6 3 6 3 15.6 6 L14.6 20 C5 23 -5 23 -14.6 20 Z', 'M', { d: 3.8, rim: 1.7, lw: 2.2 }); S(e, 'M-13.6 20 C-5 23 5 23 13.6 20 L12.4 34.6 C4 37.4 -4 37.4 -12.4 34.6 Z', 'M*0.9', { d: 3.2, rim: 1.4, lw: 2.1 }); rivetsM(e, 'T', [[-11, 10], [11, 10], [-10.4, 26], [10.4, 26]], 2.2); if (a === 4) { const d = 'M-5 6 L-2 13 L-6 19 M-2 13 L5 16 M3 24 L-2 30'; e.l(d, 3.4, 'ink').l(d, 1.7, 'A.l'); } if (a >= 2) cordon(e, 'M-14.4 20.4 C-5 23.4 5 23.4 14.4 20.4', 2, 'T'); } }),
  danse_lame: (a) => ({ d: 'cuir', m: a === 4 ? 'C*1.3' : 'M', dos: a >= 2 ? 'glaives' : undefined, dm: ['steel', 'T'], man: (e) => { if (a >= 2) S(e, 'M-18.6 0 L-14 -5 L-10 1 L-5 -3 L0 3.4 L5 -3 L10 1 L14 -5 L18.6 0 C14 9 -14 9 -18.6 0 Z', 'F', { d: 1.4 }); crispin(e, 'M', 16.4); crispinBord(e, a === 1 ? 'C' : 'T', 16.4); if (a >= 3) for (const x of [-6, 0, 6]) clou(e, x, 17, 1.8, 'T'); if (a === 4) gemme(e, 0, 23, 3, 4.4, 'A'); poignet(e, a === 1 ? 'C' : 'T'); } }),
  tempete: (a) => ({ d: 'nus', man: (e, f) => { if (a >= 3) ailerons(e, a === 4 ? 'F' : 'F'); if (a >= 2) droite(e, 'C'); anneauxM(e, 'T', [10, 19, 28], 12, a === 1 ? 4 : 5.2); for (const y of [11.6, 20.6, 29.6]) {
    if (f) e.at(0, y + 1, 0, 0.32, 0.36, (g) => sigle(g, 'eclair', 0, 0, 1, 'A'));
    else { e.l(`M8 ${y - 2.6} L8.6 ${y + 3}`, 3, 'ink'); for (const [x, u] of [[5.4, 1.4], [11, -0.4]]) S(e, rond(x, y + u, 1.8, 3.4), 'T*1.12', { d: 0.9, lw: 1.4 }); }
  } if (a === 4) gemme(e, 0, 5, 3.4, 5, 'A'); } }),
  fleau: (a) => ({ d: 'cuir', m: 'M', dos: a >= 3 ? 'crane' : undefined, dm: ['F', 'A'], man: (e) => { if (a === 4) for (const [x, r, l] of [[-11, -34, 24], [11, 34, 24], [-6, -14, 28], [6, 14, 28]] as const) plume(e, x, 12, r, l, '#2B2A33'); evasee(e, 'C', 13, 4); e.l('M-10 8 C-9 16 -8 24 -8 33', 2.4, 'M.l'); sanglesM(e, 'T', 'brass', [26], 11.6); const X = a === 1 ? [0] : a === 2 ? [-5, 5] : [-8, 0, 8]; X.forEach((x, i) => fioleG(e, x, 16, a >= 3 && i === 1 ? 'gemP' : 'A')); }, ph: a === 4 ? ['pointes', 'T'] : a >= 2 ? ['clous', 'A'] : undefined }),
  lame_sort: (a) => ({
    d: 'plates', m: 'steel', t: a === 4 ? 'T' : 'T', dos: a >= 2 ? 'glaives' : undefined, dm: ['steel*1.2', 'T'],
    man: (e) => { lamesM(e, 'steel', 3, 13); ourlet(e, 'T', 13, 8, 4); if (a >= 3) epines(e, 'steel', 0.8); },
    g2: { d: 'coupes', m: 'M', dos: a >= 2 ? pierreG('A') : undefined, man: (e) => { crispin(e, 'M', 15); crispinBord(e, 'T', 15); for (const [x, i] of [[-6, 0], [0, 1], [6, 2]]) runes(e, x, 19, 19, 1, 0.74, 'A.l', i + a); if (a === 4) cristauxM(e, 'A', 14); } },
  }),
  immortel: (a) => ({ d: 'coupes', m: a === 1 ? 'C' : 'M*0.8', t: a === 1 ? 'rope' : 'T', dos: a >= 2 ? 'chene' : undefined, dm: [a === 4 ? 'T' : 'A', 'A'], man: (e) => { if (a >= 3) evasee(e, 'T', 11.4, 8); racinesM(e, a === 1 ? 'M' : 'wood', a === 1 ? 'M*1.2' : a === 4 ? 'M*1.3' : 'wood*0.8'); if (a >= 2) for (const [x, y, r] of [[-12, 12, -70], [12, 16, 70], [-9, 25, -110]].slice(0, a) as [number, number, number][]) feuille(e, x, y, r, 0.72, a === 2 ? 'T' : 'A'); if (a === 4) gemme(e, 0, 19, 4, 5.6, 'A'); } }),
  dompteur: (a) => ({ d: 'coupes', m: 'C', t: 'T', dos: a === 4 ? 'lion' : a >= 2 ? 'griffures' : undefined, dm: [a === 4 ? 'T' : 'A', 'A'], ph: a >= 3 ? ['clous', 'T'] : undefined, man: (e) => { lamesM(e, 'M', 3, 15); e.l('M-7 13 L-5 14 M-3 14.4 L-1 15 M-7.6 17.4 L-5.4 17 M5 24 L7 23.4 M2 26 L4 25.4', 2, 'ink'); if (a >= 2) fourrureM(e, 'F', 3, 16); if (a >= 3) rivetsM(e, 'T', [[-9, 22], [0, 23.4], [9, 22]], 2); } }),
};

/* ================= Port ================= */
const SPECS = new Map<string, Gant>();
export function gantDe(id: string): Gant {
  let s = SPECS.get(id);
  if (!s) {
    const th = themeDe(id);
    s = GANTS[id] ?? (th ? THEMES_GANTS[th.theme]?.(th.age) : undefined) ?? GANTS.gants_fosse;
    SPECS.set(id, s);
  }
  return s;
}
/** Ces gants ont-ils leur propre dessin ? */
export const gantDessine = (id: string) => id in GANTS || !!THEMES_GANTS[themeDe(id)?.theme ?? ''];
export const palGant = (id: string): Pal => gantDe(id).pal ?? palDe(id);
type Vue = 'face' | 'profil';
const cote = (id: string, gauche: boolean) => { const s = gantDe(id); return gauche && s.g2 ? { ...s.g2 } : s; };
/** Manchette, sur l'avant-bras. */
export function manchetteGant(dc: DC, id: string, vue: Vue, gauche: boolean, far = false) {
  const autre = gauche && !!gantDe(id).g2;
  peindre(dc, garde(`gm|${id}|${autre ? 2 : 1}|${vue}`, (e) => cote(id, gauche).man(e, vue === 'face')), palGant(id), far);
}
/** Main gantée, sur le poing. */
export function mainGant(dc: DC, id: string, vue: Vue, gauche: boolean, far = false) {
  peindre(dc, mains(id, vue, gauche), palGant(id), far);
}
const mains = (id: string, vue: Vue, gauche: boolean) => garde(`gp|${id}|${gauche && gantDe(id).g2 ? 2 : 1}|${vue}`, (e) => poing(e, cote(id, gauche), vue === 'face'));
export const cadreMain = (id: string, vue: Vue, gauche: boolean) => cadreDe(mains(id, vue, gauche));
export const mainFigee = (id: string, vue: Vue, gauche: boolean) => immobile(mains(id, vue, gauche));
/** Vignette : le gant ouvert, dos de la main vers nous. */
export function vignetteGant(dc: DC, id: string) {
  const s = gantDe(id);
  peindre(dc, garde(`gv|${id}`, (e) => {
    const un = (g: Etabli, q: Omit<Gant, 'g2' | 'pal'>) => {
      if (q.d === 'nus' || q.d === 'bandes') S(g, 'M-10 2 L-11.4 34 C-5 37 5 37 11.4 34 L10 2 Z', PEAU, { d: 3, rim: 1.2, lw: 2.1 });
      else g.s(rond(0, 35, 13, 4), '#2E2224', { d: 0, lw: 2, wo: 0 });
      g.at(0, 45.8, 180, 1.26, 1.26, (h) => q.man(h, true));
      mainOuverte(g, q);
    };
    if (s.g2) {
      e.at(18, 3, 12, 0.86, 0.86, (g) => un(g, s.g2!));
      e.at(-16, 0, -10, 0.92, 0.92, (g) => un(g, s));
    } else e.at(0, 0, 10, 1, 1, (g) => un(g, s));
  }), palGant(id));
}
