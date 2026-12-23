// Les épaulières : une silhouette par pièce. Pivot à l'épaule ; -x part vers l'extérieur du corps
// (et vers l'arrière de profil), +x vers le cou (vers l'avant de profil).
import type { MatRaw } from '../core';
import type { DC } from '../dc';
import { type Cadre, reunir } from '../etendue';
import {
  aile, bague, cadreDe, chaine, clou, corne, crane, croc, deplace, eclair, Etabli, etoile, etoileD, feuille, Fini, flamme, flocon, gemme, lion, luneD, matiere, n1, ov, ovl, Over, Pal, peindre, plume, poly, Pt, rond, runes, serpent, soleil, tete,
} from '../forge';
import { fissures, galon, pointe, rivets } from './buste';
import { palDe, propre, themeDe } from './commun';
import { garde } from './porte';
import { cordon, sigle, ton } from './sigles';

export interface Epaule {
  g: (e: Etabli) => void;
  /** l'épaule gauche, quand la paire est dépareillée */
  g2?: (e: Etabli) => void;
  pal?: Pal;
  /** étoffe ou peau : pas de coque creuse en vignette */
  mou?: boolean;
  /** pièce qui apporte sa cape : étoffe, bord */
  cape?: [string, string | null];
}

/* ================= Formes de base ================= */
const S = (e: Etabli, d: string, m: string, o: Fini = {}) => e.s(d, m, { d: 2.4, rim: 1.2, lw: 1.9, wo: 0.9, ...o });
const DOME = 'M-17 3 C-19 -12 -9 -22 2.4 -22 C14 -22 21.4 -13 20.4 1 C20 5 18.8 8 16.8 10.6 C8 14 -6 14.2 -14.2 11.4 C-16 8.8 -16.8 6 -17 3 Z';
/** Calotte ronde. */
const calotte = (e: Etabli, m: string, over: Over[] = []) =>
  e.s(DOME, m, { d: 4.6, rim: 1.8, lw: 2.2, over: [ov('M-10 -9 C-8 -16 0 -19.6 9 -17.6 C3 -15.6 -3 -12 -6 -5 C-8.6 -5 -10.4 -6.6 -10 -9 Z', 'l', 0.5), ...over] });
const rebord = (e: Etabli, m: string) => e.s('M-14.2 11.4 C-6 14.2 8 14 16.8 10.6 L19.8 3.8 C9 8 -7 8.2 -16.8 4.6 Z', m, { d: 1.4, rim: 1, lw: 1.8, wo: 0.8 });
/** Lames articulées qui descendent sur le bras. */
function lames(e: Etabli, m: string, n: number, t?: string, k0 = 0) {
  for (let k = n; k >= 1; k--) {
    const y = 6 + k0 + k * 6.6;
    const w = 16.6 - k * 0.7;
    e.s(`M${n1(-w)} ${n1(y - 7)} C${n1(-w * 0.4)} ${n1(y - 3.4)} ${n1(w * 0.6)} ${n1(y - 3.6)} ${n1(w + 2.4)} ${n1(y - 7.8)} L${n1(w + 1.6)} ${n1(y + 1.2)} C${n1(w * 0.6)} ${n1(y + 5.2)} ${n1(-w * 0.4)} ${n1(y + 5.6)} ${n1(-w + 0.8)} ${n1(y + 2)} Z`, m, { d: 2.2, rim: 1.3, lw: 1.9, wo: 0.8 });
    if (t) galon(e, `M${n1(-w + 1.6)} ${n1(y + 0.8)} C${n1(-w * 0.4)} ${n1(y + 3.8)} ${n1(w * 0.6)} ${n1(y + 3.4)} ${n1(w + 0.6)} ${n1(y)}`, t, 1.2);
  }
}
/** Lames en pointe de feuille, balayées vers l'extérieur. */
function pointues(e: Etabli, m: string, n: number, t?: string) {
  for (let k = n - 1; k >= 0; k--) {
    const y = k * 9 - 4;
    const x = -k * 1.4;
    S(e, `M${x + 19} ${y - 9} C${x + 21} ${y} ${x + 17} ${y + 7} ${x + 9} ${y + 10} C${x - 2} ${y + 12} ${x - 14} ${y + 11} ${x - 27} ${y + 14} C${x - 22} ${y + 6} ${x - 17} ${y - 4} ${x - 8} ${y - 11} C${x + 2} ${y - 18} ${x + 14} ${y - 17} ${x + 19} ${y - 9} Z`, m, { d: 3, rim: 1.5, lw: 2 });
    if (t) galon(e, `M${x + 17.4} ${y - 1} C${x + 14} ${y + 6} ${x + 4} ${y + 8.6} ${x - 6} ${y + 8.8} C${x - 13} ${y + 9} ${x - 18} ${y + 10} ${x - 23} ${y + 11.6}`, t, 1.3);
  }
}
/** Bandes de la lorica, reliées par une lanière. */
function bandes(e: Etabli, m: string, lien: string, t: string) {
  for (let i = 3; i >= 0; i--) {
    const y = -13 + i * 8.6;
    const w = 17.4 - Math.abs(i - 1) * 0.8;
    e.s(`M${n1(-w)} ${n1(y + 7)} C${n1(-w + 3)} ${n1(y - 7)} ${n1(w - 1)} ${n1(y - 9)} ${n1(w + 3)} ${n1(y + 4.6)} L${n1(w + 2.4)} ${n1(y + 13)} C${n1(w - 4)} ${n1(y + 5)} ${n1(-w + 6)} ${n1(y + 6)} ${n1(-w + 0.4)} ${n1(y + 14.6)} Z`, m, { d: 2.6, rim: 1.5, lw: 1.9, wo: 0.9 });
  }
  S(e, 'M-1.6 -21 L5.6 -21.6 L6.6 19 L-1.4 19.6 Z', lien, { d: 1.6, lw: 1.7 });
  rivets(e, [[2, -17.4], [2.2, -8.6], [2.4, 0], [2.6, 8.6], [2.8, 16]], 1.7, t);
  rivets(e, [[-12, -5], [15.6, -6.6], [-12.4, 4], [16.4, 2.6], [-12, 13], [15.8, 11.4]], 1.3, t);
}
/** Plaque dressée qui protège le cou, évasée vers l'extérieur. */
function galerus(e: Etabli, m: string, t: string) {
  e.s('M16 12 C21 1 20 -9 13 -17 C4 -24 -9 -36 -25 -38 C-21 -27 -23 -12 -19 0 C-17 8 -12 13 -4 14.8 C4 16 12 15 16 12 Z', m, { d: 5, rim: 1.9, lw: 2.3, over: [ov('M-20 -32 C-10 -28 0 -19 8 -13 C2 -13 -8 -18 -16 -20 C-18 -24 -19 -28 -20 -32 Z', 'l', 0.45)] });
  galon(e, 'M13.6 10.6 C17.6 1 17 -7 11 -14.4 C3 -21.6 -8 -32 -21 -35 C-18.6 -25 -20 -12 -16.6 -1 C-14.8 6 -10.6 10.8 -3.6 12.4', t, 1.7);
}
/** Coquille cannelée, au bord festonné. */
function coquille(e: Etabli, m: string, t: string) {
  e.s('M-3 14 L-16 9 C-23 4 -22 -5 -16.6 -7.4 C-19.6 -14.6 -12 -21.6 -6 -19 C-3 -26 7.6 -26 10 -19.4 C17 -22 23.6 -14 20 -7.6 C25.6 -4 25 5 19.4 8.6 L8.4 13.6 Z', m, { d: 4.6, rim: 1.9, lw: 2.3, over: [ov('M1 11 L-5 -17 C-2 -23 6 -23 8 -17 L4 11 Z M-1 11 L-20 0 C-20 -5 -17 -6 -14 -5 Z', 'l', 0.4)] });
  e.l('M0 9 L-15 5 M0.6 8 L-15 -6.6 M1.6 7.4 L-5.6 -17.4 M3.6 7.4 L9.6 -17.8 M4.6 8 L18.6 -6.6 M5 9 L18.8 5', 1.4);
  S(e, 'M-7 15.4 L-5 7 C-1 4 6 4 10 6.6 L12.6 14.6 C6 17.6 -1 18 -7 15.4 Z', t, { d: 1.8 });
}
/** Bloc d'acier riveté. */
const bloc = (e: Etabli, m: string, over: Over[] = []) => e.s('M-21 -12 L-10 -23 L13 -23 L22.6 -12 L22.6 6 L15 14.6 L-13 14.6 L-21.6 6 Z', m, { d: 5, rim: 2, lw: 2.4, over: [ov('M-21 -12 L-10 -23 L13 -23 L22.6 -12 L14 -9 L-12 -9 Z', 'l', 0.45), ...over] });

type Ourlet = 'droit' | 'dents' | 'festons' | 'loques' | 'pointe';
/** Bas d'un mantelet, de droite à gauche. */
function ourlet(t: Ourlet, x1: number, y1: number, x0: number, y0: number, n: number): string {
  let d = `L${x1} ${y1} `;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    const [xa, xb] = [x1 + (x0 - x1) * a, x1 + (x0 - x1) * b];
    const arc = (k: number) => Math.sin(k * Math.PI) * 5;
    const [ya, yb] = [y1 + (y0 - y1) * a + arc(a), y1 + (y0 - y1) * b + arc(b)];
    const [xm, ym] = [(xa + xb) / 2, (ya + yb) / 2];
    if (t === 'dents') d += `L${n1(xm)} ${n1(ym + 7.4)} L${n1(xb)} ${n1(yb)} `;
    else if (t === 'festons') d += `C${n1(xa + (xb - xa) * 0.06)} ${n1(ya + 7)} ${n1(xb - (xb - xa) * 0.06)} ${n1(yb + 7)} ${n1(xb)} ${n1(yb)} `;
    else if (t === 'loques') d += `L${n1(xa + (xb - xa) * 0.3)} ${n1(ya + (i % 2 ? 9 : 5))} L${n1(xa + (xb - xa) * 0.62)} ${n1(yb + (i % 2 ? 3 : 10))} L${n1(xb)} ${n1(yb + (i % 2 ? 1 : -2))} `;
    else d += `C${n1(xa)} ${n1(ya + 1.4)} ${n1(xb)} ${n1(yb + 1.4)} ${n1(xb)} ${n1(yb)} `;
  }
  if (t === 'pointe') d = `L${x1} ${y1} C10 20 -6 22 -16 27 L-33 34 L${x0} ${y0} `;
  return d;
}
/** Petite cape d'épaule. */
function mantelet(e: Etabli, m: string, t: Ourlet, o: { n?: number; bord?: string; k?: number; dy?: number; sombre?: string } = {}) {
  const k = o.k ?? 1;
  const y = o.dy ?? 0;
  const bas = ourlet(t, n1(22 * k), 13 + y, n1(-23 * k), 17 + y, o.n ?? 5);
  const d = `M-4 -23 C8 -25.6 19 -18 ${n1(21 * k)} -4 ${bas}C${n1(-22 * k)} 2 -17 -19 -4 -23 Z`;
  e.s(d, m, { d: 5, rim: 1.8, lw: 2.2, over: [
    ov('M-6 -10 C-10 2 -13 14 -14 30 L-6 30 C-6 14 -4 2 -6 -10 Z M10 -12 C13 0 14 12 14 28 L20 26 C20 10 17 -4 10 -12 Z', 's', 0.55),
    ...(o.bord ? [ovl(`M${n1(22 * k)} ${13 + y} ${bas}`, 6.4, 'b' as const, 1, o.bord), ovl(`M${n1(22 * k)} ${13 + y} ${bas}`, 6.4, 's' as const, 0.25, o.bord)] : []),
  ] });
  e.l(`M-5 -14 C-9 0 -12 10 -13 ${16 + y} M9 -15 C13 -2 14 8 14 ${13 + y} M2 -6 C2 3 1 10 1 ${15 + y}`, 1.2);
}
/** Grand panneau de lamelles lacées. */
function sode(e: Etabli, m: string, lacet: string, t: string, n = 4, y0 = -11) {
  const h = 9;
  for (let i = n - 1; i >= 0; i--) {
    const y = y0 + 4 + i * (h - 0.6);
    const w = 16.4 + i * 0.5;
    e.s(`M${-w} ${y} L${w + 1.6} ${y - 1.4} L${w + 2.4} ${y + h - 1.4} L${-w - 0.8} ${y + h} Z`, m, { d: 2.6, rim: 1.4, lw: 1.9, wo: 0.9 });
    let d = '';
    for (let x = -12; x <= 14; x += 6.4) d += `M${n1(x)} ${n1(y + 2.4)} L${n1(x)} ${n1(y + h - 2)} `;
    e.l(d, 3, 'ink').l(d, 1.7, lacet + '.b');
  }
  S(e, `M-17 ${y0 - 3} C-6 ${y0 - 6} 8 ${y0 - 6.6} 18.4 ${y0 - 4.4} L18.8 ${y0 + 5} L-17.2 ${y0 + 6.4} Z`, t, { d: 2 });
}
/** Calotte d'étoffe sous un panneau. */
const coussin = (e: Etabli, m: string) => S(e, 'M-13 -4 C-14 -18 -5 -24 4 -23.4 C14 -23 19 -15 18 -4 Z', m, { d: 3, rim: 1.3 });
/** Peau de bête. */
function pelage(e: Etabli, m: string, grand = true) {
  e.s(grand
    ? 'M-17 -7 C-19 -22 -5 -27 6 -25 C18 -23 25 -12 22.6 1 L27 11 L20 9.6 L19 20 L12 13 L7.6 25 L1 14.6 L-5.6 25.6 L-9.6 13 L-19 20.6 L-17.6 8.6 L-26 8.6 L-20.6 -0.6 Z'
    : 'M-17 -4 C-18 -18 -6 -24 5 -23 C16 -22 22.6 -12 21 1 L23 9 L17 8 L14.6 16 L8 10.6 L3 18 L-2.6 11 L-9 17.4 L-11.6 9 L-20 12 L-18.6 3 Z', m, { d: 4.4, rim: 1.8, lw: 2.2 });
  e.l('M-11 -14 L-14 -5 M-4 -18 L-6 -8 M4 -19 L4 -9 M12 -16 L14 -7 M-12 0 L-13.6 8 M-3 -2 L-4 9 M7 -3 L7.6 9 M16 -2 L18 7', 1.4);
}
/** Frange de poils dressés. */
const crins = (e: Etabli, m: string) => e.s('M-19 -2 L-27 -9 L-19 -12 L-23 -22 L-13 -20 L-13 -31 L-5 -24 L-1 -33 L4 -24 L12 -29 L12 -17 Z', m, { d: 2.6, rim: 1.3, lw: 1.9 });
/** Cristaux plantés dans l'épaule, du plus loin au plus proche. */
function cristaux(e: Etabli, m: string, L: [number, number, number, number, number][]) {
  for (const [x, y, rot, w, h] of L) e.at(x, y, rot, 1, 1, (g) => {
    g.s(poly([[-w, 0], [-w, -h * 0.72], [-w * 0.1, -h], [w, -h * 0.64], [w, 0]]), m, {
      d: w * 0.5, rim: 1, lw: 1.8, wo: 0.8, over: [ov(poly([[-w, 0], [-w, -h * 0.72], [-w * 0.1, -h], [-w * 0.2, -h * 0.6], [-w * 0.2, 0]]), 'l', 0.6)],
    });
  });
}
/** Rangs de plumes tombantes, de l'extérieur vers le cou. */
function plumage(e: Etabli, L: [string, number, number, number][]) {
  for (const [m, y, len, n] of L) for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    plume(e, -14 + k * 29, y - Math.sin(k * Math.PI) * 7, 214 - k * 62, len, m);
  }
}
/** Écailles sur la calotte. */
function calotteEcailles(e: Etabli, m: string, pas = 7) {
  let d = '';
  for (let y = -20, r = 0; y < 13; y += pas * 0.8, r++) for (let x = -24 + (r % 2 ? pas / 2 : 0); x < 26; x += pas) d += `M${n1(x - pas / 2)} ${n1(y)} C${n1(x - pas / 2)} ${n1(y + pas)} ${n1(x + pas / 2)} ${n1(y + pas)} ${n1(x + pas / 2)} ${n1(y)} `;
  e.s(DOME, m, { d: 4.6, rim: 1.8, lw: 2.2, over: [ovl(d, 2.8, 's', 0.9), ovl(d, 1.1, 'b', 0.9, '#2A1810'), ov('M-10 -9 C-8 -16 0 -19.6 9 -17.6 C3 -15.6 -3 -12 -6 -5 Z', 'l', 0.35)] });
}
/** Lanière bouclée par-dessus la calotte. */
function laniere(e: Etabli, m: string, b: string, x = 2) {
  S(e, `M${x - 4} -22 L${x + 4} -22 L${x + 5} 13 L${x - 4} 13.6 Z`, m, { d: 1.6, lw: 1.7 });
  e.s(`M${x - 6} -7.6 L${x + 6.4} -7.6 L${x + 6.4} 3 L${x - 6} 3 Z M${x - 2.8} -4.4 L${x - 2.8} -0.2 L${x + 3.2} -0.2 L${x + 3.2} -4.4 Z`, b, { d: 1.2, rim: 1, lw: 1.6, wo: 0.6, rule: 'evenodd' });
}
/** Coutures le long du bord. */
const coutures = (e: Etabli, c: string) => e.l('M-13.6 6 L-10.4 7.2 M-7 8 L-3.4 8.6 M0.4 8.8 L4 8.7 M7.6 8.2 L11 7.4 M14 6.2 L17 4.8 M-13 -9 L-11 -12.6 M-8.4 -15.4 L-5 -17.6 M-1 -18.8 L3 -19.2 M7 -18.6 L10.6 -17 M13.6 -14.8 L16 -11.6', 1.4, c + '.b');
/** Franges d'épaulette. */
function franges(e: Etabli, m: string, y = 8, len = 13) {
  let d = '';
  for (let i = 0; i <= 9; i++) {
    const x = -15 + i * 3.6;
    d += `M${n1(x)} ${n1(y + Math.sin((i / 9) * Math.PI) * 2.6)} L${n1(x - 0.8 + i * 0.12)} ${n1(y + len + Math.sin((i / 9) * Math.PI) * 3)} `;
  }
  e.l(d, 5, 'ink').l(d, 3, m + '.s').l(d, 1.5, m + '.b').l(d, 0.6, m + '.l');
}
/** Bois de cerf, vers l'extérieur. */
const ramure = (e: Etabli, m: string, x: number, y: number, s: number) => e.at(x, y, 0, s, s, (g) => cordon(g, 'M0 0 C-7 -6 -13 -10 -16 -19 C-17 -24 -16 -29 -13 -34 M-8 -6.6 C-14 -8 -19 -7 -24 -11 M-14.6 -14 C-20 -16 -23 -20 -24 -26 M-16.6 -22 C-20 -27 -21 -31 -20 -36', 3.4, m));
/** Masque de démon qui mord le bras. */
function demon(e: Etabli, m: string, corneM: string, oeil: string, x = 1, y = -5, s = 1.3) {
  e.at(x, y, 0, s, s, (g) => {
    g.duo((h) => h.s('M5 -9 C10 -12 13 -17 11 -25 C19 -18 18 -7 11 -3 Z', corneM, { d: 1.8, rim: 1, lw: 1.7, wo: 0.7 }));
    g.s('M-12 -6 C-10 -12.6 10 -12.6 12 -6 C14 2 10 9 6 11 L-6 11 C-10 9 -14 2 -12 -6 Z', m, { d: 3, rim: 1.2, lw: 1.9 });
    g.l('M-10.6 -6 L-2.4 -1.6 M10.6 -6 L2.4 -1.6', 2.4, 'ink').l('M-7 -1.2 L-4.6 -0.4 M7 -1.2 L4.6 -0.4', 2.4, oeil + '.b');
    g.s('M-7.6 4 C-3 2 3 2 7.6 4 L6 11 L-6 11 Z', '#230C12', { d: 0, lw: 1.3, wo: 0 });
    croc(g, -4.6, 4, 0, 3.4, 6.4, 'bone');
    croc(g, 4.6, 4, 0, 3.4, 6.4, 'bone');
    g.l('M-2 10 L-1.4 7.6 L-0.4 10 M0.8 10 L1.6 7.6 L2.4 10', 1.2, 'bone.b');
  });
}

/** Éclats de lames restés plantés dans la plaque. */
const eclats = (e: Etabli, L: [number, number, number, number][]) => L.forEach(([x, y, r, h]) => e.at(x, y, r, 1, 1, (g) => {
  g.s(`M-3.8 4 L-3.6 ${5 - h} L-1 ${9 - h} L1.2 ${-h} L3.8 ${7 - h} L3.8 4 Z`, 'steel', { d: 1.8, rim: 1.1, lw: 1.9, over: [ov(`M-3.8 4 L-3.6 ${5 - h} L-1 ${9 - h} L0 4 Z`, 'l', 0.6)] });
}));
/** Le compte des coups reçus : quatre traits, et le cinquième en travers. */
const encoches = (e: Etabli, L: [number, number, number][]) => L.forEach(([x, y, n]) => {
  let d = '';
  for (let i = 0; i < Math.min(4, n); i++) d += `M${n1(x + i * 3)} ${n1(y - 6 + (i % 2) * 0.8)} L${n1(x + i * 3 - 0.4)} ${n1(y + 5 + (i % 3) * 0.6)} `;
  if (n > 4) d += `M${n1(x - 2)} ${n1(y + 3.6)} L${n1(x + 11)} ${n1(y - 4)}`;
  e.l(d, 2.4, 'ink').l(deplace(d, (a, b) => [a + 0.9, b + 0.3]), 0.8, 'M.l');
});
const socle = (e: Etabli) => { S(e, 'M-21.6 1.6 L22.6 1.6 L22.6 6.4 L15 14.6 L-13 14.6 L-21.6 6.4 Z', 'T', { d: 1.8 }); rivets(e, [[-16, 5.4], [-5, 8.6], [6.6, 8.6], [17.6, 5.4]], 1.7, 'M'); };

/* ================= Une silhouette par pièce ================= */
export const EPAULES: Record<string, Epaule> = {
  /* ---------- toutes classes ---------- */
  epaulieres_cuir: {
    pal: propre('leather', 'iron', '#A9281F', 'darkLeather', 'rope'),
    g: (e) => { lames(e, 'C', 1); calotte(e, 'M'); coutures(e, 'F'); laniere(e, 'C', 'T'); },
  },
  u_cape_contretemps: {
    pal: propre('#3B3A5C', 'silver', 'gemB', '#24233A', 'white'), cape: ['M', 'T'],
    g: (e) => {
      mantelet(e, 'C', 'pointe', { bord: 'T', k: 1.1, dy: 5 }); mantelet(e, 'M', 'droit', { bord: 'T', dy: -5 });
      e.at(0, -5, 0, 1, 1, (g) => {
        g.s(rond(0, 0, 11.6), 'T', { d: 2.4, rim: 1.3, lw: 2 }); g.s(rond(0, 0, 8.4), 'F', { d: 1, lw: 1.2, wo: 0 });
        g.l(Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${n1(Math.cos(a) * 6.4)} ${n1(Math.sin(a) * 6.4)} L${n1(Math.cos(a) * 7.6)} ${n1(Math.sin(a) * 7.6)}`; }).join(' '), 1, 'ink');
        g.l('M0 0 L-3.6 -4.8 M0 0 L4.4 -1.4', 1.6, 'ink'); clou(g, 0, 0, 1.5, 'A');
      });
    },
  },
  u_ailes_fer: {
    pal: propre('steel', 'gold', 'gemR', 'darkiron', 'iron'),
    g: (e) => {
      for (const [x, y, r, k, m] of [[-8, -6, -118, 0.74, 'C'], [-8, -8, -98, 0.96, 'M'], [-7, -10, -78, 1.08, 'C'], [-6, -12, -60, 1.12, 'M'], [-3, -13, -42, 1, 'C'], [0, -13, -24, 0.8, 'M']] as const) e.at(x, y, r, k, k, (g) => {
        g.s('M-4.6 4 C-7 -10 -5 -26 2.6 -40 C7 -28 7.4 -10 4.6 4 Z', m, { d: 2.4, rim: 1.4, lw: 1.9, over: [ov('M-4.6 4 C-7 -10 -5 -26 2.6 -40 C1 -26 0 -10 0 4 Z', 'l', 0.5)] }); g.l('M0 2 C0 -10 0.6 -22 2.2 -33', 1);
      });
      lames(e, 'M', 1, 'T'); calotte(e, 'M'); rebord(e, 'T'); gemme(e, 2, -7, 5.4, 7.4, 'A'); rivets(e, [[-11, -4], [15, -4]], 1.6, 'T');
    },
  },
  u_epaules_rancune: {
    pal: propre('iron', 'crimsonSteel', 'gemR', 'darkLeather', 'rope'),
    g: (e) => { eclats(e, [[-16, -5, -74, 20], [-11, -14, -46, 26], [1, -21, -14, 18]]); lames(e, 'C', 1, 'T'); bloc(e, 'M'); socle(e); encoches(e, [[-15.4, -6.6, 5], [-1.6, -7.6, 5], [12.4, -6.6, 4]]); },
    // la seconde épaule : il vient de commencer
    g2: (e) => { eclats(e, [[-12, -13, -50, 21]]); lames(e, 'C', 1, 'T'); bloc(e, 'M'); socle(e); encoches(e, [[-13, -7, 2]]); },
  },
  /* ---------- gladiateur ---------- */
  epaulieres_centurion: {
    pal: propre('bronze', 'gold', 'plume', 'darkLeather', 'white'),
    g: (e) => {
      for (let i = 0; i < 8; i++) plume(e, -14 + i * 3, -13 - Math.sin((i / 7) * 2.4) * 6, -74 + i * 11, 21, i % 2 ? 'A' : ton('A', 0.82));
      lames(e, 'M', 1, 'T'); calotte(e, 'M'); S(e, 'M-15.6 -10 C-9 -22 12 -26 20 -9 L16.4 -6.6 C9 -19 -6 -16.6 -12.4 -6.6 Z', 'T', { d: 1.4 }); rebord(e, 'T');
      e.s(rond(2, -3.4, 7), 'T', { d: 1.8, rim: 1.1, lw: 1.7 }); gemme(e, 2, -3.4, 3.4, 4.4, 'A'); rivets(e, [[-11, -2], [15, -3]], 1.6, 'T');
    },
  },
  epaulieres_legion: { pal: propre('iron', 'brass', '#A9281F', 'leather', 'cloth'), g: (e) => bandes(e, 'M', 'C', 'T') },
  glad_shoulders_v1_com: {
    g: (e) => {
      lames(e, 'C', 1); calotte(e, 'M'); e.l('M-11 -3 C-8 -5 -5 -4 -4 -1 M12 -12 C14 -13 16 -11 16 -9 M-3 -15 C-1 -16.4 1 -16 2 -14', 1.6).l('M-10 -1.8 C-8 -3 -6 -2.6 -5 -0.4', 0.8, 'M.l');
      e.at(6, -4, -12, 1, 1, (g) => { S(g, 'M-7.6 -6 L7.6 -7 L8 6 L-7 6.4 Z', 'T', { d: 1.8 }); rivets(g, [[-4.8, -3.4], [5, -4], [-4.4, 3.6], [5, 3.2]], 1.3, 'M'); });
      rivets(e, [[-11, 8], [0, 10], [13, 8]], 1.5, 'T');
    },
  },
  glad_shoulders_t2: {
    g: (e) => { lames(e, 'C', 1); galerus(e, 'M', 'T'); e.at(-3.6, -9, -30, 1, 1, (g) => sigle(g, 'trident', 0, 0, 0.9, 'T')); rivets(e, [[-14.6, -26], [10, 7], [-10, 6]], 1.5, 'T'); },
    g2: (e) => {
      calotte(e, 'C'); let d = '';
      // filet jeté sur l'épaule : des losanges qui s'élargissent vers le bas
      const p = (i: number, j: number): string => `${n1(2 + (j - 2.5 + (i % 2) / 2) * (4 + i * 1.5))} ${n1(-21 + i * 8 + Math.abs(j - 2.5) * 1.4)}`;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const k = i % 2 ? j + 1 : j - 1; d += `M${p(i, j)} L${p(i + 1, j)} `; if (k >= 0 && k < 6) d += `M${p(i, j)} L${p(i + 1, k)} `; }
      e.l(d, 3.4, 'ink').l(d, 1.7, 'rope.b'); rivets(e, [0, 1, 2, 3, 4, 5].map((j) => p(5, j).split(' ').map(Number) as Pt), 1.9, 'T');
    },
  },
  epaulieres_bronze: { pal: propre('silver', '#8FA3BC', 'gemB', '#3E5C86', 'white'), g: (e) => { lames(e, 'M', 1); coquille(e, 'M', 'T'); gemme(e, 2.6, 11, 3, 4, 'A'); } },
  glad_shoulders_v2_unc: {
    g: (e) => {
      lames(e, 'M', 2); e.s('M-3 -20 C-12 -26 -22 -28 -27 -24 C-25 -16 -20 -9 -13 -6 Z', 'M', { d: 2.6, rim: 1.5, lw: 2 }); calotte(e, 'A'); rebord(e, 'M');
      S(e, 'M-14 -13 C-8 -21 10 -24 18 -11 L14.6 -8.6 C8 -18 -5 -17 -11 -9.6 Z', 'M', { d: 1.4 }); sigle(e, 'croix', 2, -2, 0.66, 'F'); rivets(e, [[-12, 8.4], [15, 7.4]], 1.4, 'T');
    },
  },
  glad_shoulders_v3_rar: { g: (e) => { pointues(e, 'M', 3, 'T'); e.l('M10 -14 C2 -10 -6 -4 -12 4 M8 -5 C0 -1 -8 5 -15 12', 1.1); gemme(e, 9, -11, 4, 6, 'A'); } },
  glad_shoulders_t5: {
    g: (e) => {
      for (const [x, a] of [[-12, 12], [-4, 5], [4, 0], [12, -6]] as const) e.at(x, 7, a, 1, 1, (g) => { S(g, 'M-4 -4 L4 -4 L4.4 16 C3 20 -3 20 -4.4 16 Z', 'F', { d: 1.8 }); clou(g, 0, 13, 1.8, 'T'); });
      calotte(e, 'M'); rebord(e, 'T'); sigle(e, 'aigle', 2, -6, 0.94, 'T'); S(e, 'M-13 -13 C-8 -23 12 -27 17 -13 C10 -20 -5 -20 -13 -13 Z', 'A', { d: 1.4 });
    },
  },
  glad_shoulders_v4_epi: { g: (e) => { aile(e, -5, -5, 6, 1.02, 'F', -1); aile(e, -5, 2, -22, 0.76, 'F', -1); lames(e, 'M', 2, 'T'); calotte(e, 'M'); rebord(e, 'T'); gemme(e, 2, -7, 5, 7, 'A'); galon(e, 'M-9 -6 C-6 -14 8 -17 14 -7', 'T', 1.4); } },
  glad_shoulders_v4b_epi: {
    g: (e) => {
      S(e, 'M-7 8 L11 7 L12 28 L2.6 33 L-7 29 Z', 'F', { d: 3 }); galon(e, 'M-4.6 10 L-4.6 27.4 L2.6 30.4 L9.6 26.6 L9 10', 'T', 1.4);
      lames(e, 'M', 1, 'T'); calotte(e, 'M'); rebord(e, 'T'); e.at(1.6, -5, 0, 1, 1, (g) => { g.s(etoileD(8, 14, 8.4), 'T', { d: 2, rim: 1.2, lw: 1.8 }); sigle(g, 'croix', 0, 0, 0.62, 'M'); }); e.s('M-19 -10 C-17 -20 -8 -29 -20 -33 C-26 -26 -26 -16 -19 -10 Z', 'T', { d: 1.8, rim: 1.1, lw: 1.8 });
    },
  },
  glad_shoulders_t6: { g: (e) => { lames(e, 'M', 2, 'T'); calotte(e, 'C'); lion(e, 1.6, -6, 1.5, 'M'); gemme(e, 1.6, -21, 3, 4.4, 'A'); for (const [x, y, r] of [[-17, 4, -70], [-19, -4, -40], [-17, -12, -14], [20, 4, 70], [22, -4, 40], [20, -12, 14]] as const) feuille(e, x, y, r, 0.62, 'M'); } },
  glad_shoulders_v5_leg: { g: (e) => { lames(e, 'T', 2, 'M'); calotte(e, 'C'); e.at(-2.4, -4, 0, 0.9, 0.9, (g) => { g.s(etoileD(14, 23, 13.4), 'M', { d: 2.4, rim: 1.3, lw: 2 }); g.s(rond(0, 0, 11.4), 'T', { d: 1.8, rim: 1, lw: 1.7 }); g.s(rond(0, 0, 8), 'M', { d: 2, rim: 1.1, lw: 1.5 }); gemme(g, 0, 0, 3.6, 5, 'A'); }); } },
  epaulieres_olympe: {
    pal: propre('sunGold', 'white', 'gemB', '#2E5FB8', 'plumeW'),
    g: (e) => { aile(e, -4, -6, -8, 1.24, 'M', -1); aile(e, -5, 1, -30, 1, 'F', -1); aile(e, -4, 7, -54, 0.76, 'M', -1); calotte(e, 'T'); rebord(e, 'M'); eclair(e, 2, -5, 8, 0.72, 'M'); S(e, 'M-13 -13 C-7 -24 12 -27 18 -12 L14 -10 C8 -19 -4 -18 -10 -9.6 Z', 'M', { d: 1.4 }); },
  },
  epaulieres_immortel: {
    pal: propre('gold', '#EDE6D8', 'gemR', '#7A2020', 'fire'),
    g: (e) => {
      for (const [r, k] of [[-86, 0.9], [-62, 1.08], [-38, 1.02], [-16, 0.8]] as const) plume(e, -6, -8, r, 32 * k, 'M');
      lames(e, 'T', 2, 'M'); calotte(e, 'M'); rebord(e, 'T');
      for (let i = 0; i < 4; i++) { feuille(e, -10 + i * 1.6, 3 - i * 5.4, -58 + i * 18, 0.6, 'T'); feuille(e, 14 - i * 1.6, 3 - i * 5.4, 58 - i * 18, 0.6, 'T'); }
      gemme(e, 2, -3, 4.8, 7, 'A');
    },
  },
  /* ---------- berserker ---------- */
  epaulieres_crane: {
    pal: propre('darkLeather', 'bone', '#8E2A22', 'leather', 'fur'),
    g: (e) => {
      calotte(e, 'M'); coutures(e, 'rope'); S(e, 'M-19 1 C-8 7 10 7 22 0 L21 8 C10 14 -8 14.4 -18 9 Z', 'A', { d: 1.8 });
      for (const [x, y, r, h] of [[-13, 9, 10, 11], [-5, 11.4, 4, 14], [4, 11.6, 0, 15], [12.6, 9.4, -6, 11]] as const) croc(e, x, y, r, 6, h, 'T'); rivets(e, [[-14, 4.6], [-5, 7], [5, 7], [15.6, 3.8]], 1.4, 'iron'); crane(e, 2, -9, 0.72, 'T');
    },
  },
  epaulieres_warlord: {
    pal: propre('darkiron', 'crimsonSteel', 'gemR', 'darkLeather', 'furDark'),
    g: (e) => {
      crins(e, 'F'); for (const [x, y, r, h] of [[-15, -2, -80, 18], [-12, -11, -54, 24], [-4, -18, -26, 25]] as const) pointe(e, x, y, r, 9, h, 'steel');
      lames(e, 'T', 2); calotte(e, 'M'); rebord(e, 'T'); S(e, 'M-3 -22 L7 -22 L8 6 L2 12 L-4 6 Z', 'T', { d: 2 }); gemme(e, 2, -5, 3.8, 5.6, 'A'); rivets(e, [[-11, -3], [14.6, -4], [-12, 8], [15, 7]], 1.7, 'steel');
    },
  },
  epaulieres_titan: {
    pal: propre('darkiron', 'gold', 'gemR', '#8F2119', 'bone'),
    g: (e) => {
      corne(e, -10, -9, -52, 1.06, 'F', -1); corne(e, -4, -15, -18, 0.84, 'F', -1); lames(e, 'M', 2, 'T', 3); bloc(e, 'M'); S(e, 'M-21.6 2 L22.6 2 L22.6 8 L15 14.6 L-13 14.6 L-21.6 8 Z', 'C', { d: 1.8 });
      tete(e, 1.4, -5, 1.12, 'T', 'taureau', 'A'); rivets(e, [[-16.6, -10], [18, -10], [-15, 7], [17, 7]], 1.9, 'T');
    },
  },
  bers_shoulders_v1_com: { g: (e) => { corne(e, -8, -11, -40, 0.8, 'T', -1); pelage(e, 'F'); e.s(rond(2, -5, 12), 'M', { d: 3.4, rim: 1.6, lw: 2.1 }); e.s(rond(2, -5, 5), 'M', { d: 2.4, rim: 1.2, lw: 1.7 }); rivets(e, [0, 1, 2, 3, 4, 5].map((i): Pt => [2 + Math.cos((i * Math.PI) / 3) * 8.6, -5 + Math.sin((i * Math.PI) / 3) * 8.6]), 1.3, 'T'); } },
  bers_shoulders_t2: { g: (e) => { crins(e, 'F'); lames(e, 'C', 1); calotte(e, 'M'); coutures(e, 'T'); sigle(e, 'sanglier', 2, -3, 1.2, 'A', 'T'); } },
  bers_shoulders_v2_unc: { g: (e) => { lames(e, 'M', 2); pelage(e, 'F', false); tete(e, 2, -7, 1.22, '#8D949C', 'loup', 'A'); } },
  bers_shoulders_t3: {
    g: (e) => {
      lames(e, 'T', 1); pelage(e, 'M', false);
      e.s('M-15 1 C-17 -13 -7 -21 3 -20 C14 -19 20 -10 18 3 C15 8 9 6 8 3 C6 8 0 8 -1 4 C-4 8 -9 7 -9 4 C-11 6 -14 5 -15 1 Z', ton('M', 0.72), { d: 3.6, rim: 1.6, lw: 2 });
      for (const [x, y, r] of [[-11, 5, 10], [-4, 6.4, 5], [4, 6.4, 0], [12, 5.4, -6]] as const) croc(e, x, y, r, 5.8, 15, 'bone'); e.l('M-8 -9 C-3 -13 6 -13 12 -8', 1.3);
    },
  },
  bers_shoulders_v3_rar: { g: (e) => { chaine(e, [[-15, 6], [-20, 18], [-12, 27]], 2.8, 'T'); lames(e, 'C', 1); bloc(e, 'M'); e.l('M-21 -2 L22.6 -2', 1.4); sigle(e, 'enclume', 1, -5, 0.98, 'T', 'T'); rivets(e, [[-16, -10], [18, -10], [-16, 8], [18, 8]], 1.8, 'T'); fissures(e, 'M-19 3 L-12 6 L-10 12 M21 1 L15 5 L14 12', 'A', 1.5); } },
  bers_shoulders_t5: { g: (e) => { cristaux(e, 'A', [[-10, -8, -64, 4, 24], [-6, -12, -38, 5, 31], [1, -15, -14, 4.4, 24], [-13, -2, -92, 3.4, 18]]); pelage(e, 'F', false); e.s('M-13 6 L-15 -9 L-4 -19 L11 -18 L19 -7 L17 7 L2 12 Z', 'M', { d: 3.8, rim: 1.7, lw: 2.1 }); runes(e, 2, -5, -5, 1, 2, 'A.l', 1); rivets(e, [[-10, -6], [14, -6], [-8, 5], [12, 5]], 1.5, 'T'); } },
  bers_shoulders_v4_epi: { g: (e) => { for (const [x, y, r, h] of [[-15, 0, -80, 15], [-13, -9, -56, 19], [-7, -16, -34, 20], [1, -19, -12, 17]] as const) pointe(e, x, y, r, 9, h, 'T'); lames(e, 'M', 2, 'T'); calotteEcailles(e, 'M', 7.4); sigle(e, 'dragon', 2, -3, 1.14, 'F', 'A'); } },
  bers_shoulders_v4b_epi: {
    g: (e) => {
      flamme(e, 0, -19, 0.52, 'A', 'gemY');
      e.s('M-22 13 L-18 1 L-20 -5 L-11 -14 L-9 -23 L-3 -20 L2 -23 L7 -20 L11 -22 L13 -13 L20 -6 L19 1 L23 11 C10 17 -10 18 -22 13 Z', 'M', { d: 5, rim: 1.9, lw: 2.3, over: [ov('M-18 1 L-20 -5 L-11 -14 L-9 -23 L-3 -20 L-6 -8 L-12 -2 Z M7 -20 L4 -8 L10 -3 L13 -13 Z', 'l', 0.35)] });
      fissures(e, 'M-3 -20 L0 -11 L-6 -4 L-4 4 L-11 12 M0 -11 L7 -5 L5 3 L12 11 M-6 -4 L-14 0', 'A', 2.3);
    },
  },
  bers_shoulders_v5_leg: {
    g: (e) => {
      for (const [x, y, r, k] of [[-10, 2, -84, 0.72], [-8, -7, -56, 0.96], [-2, -13, -28, 0.96]] as const) e.at(x, y, r, k, k, (g) => { g.s('M-7 4 C-13 -8 -8 -18 -9 -30 C-3 -26 -1 -22 0 -18 C3 -24 3 -30 1 -37 C10 -28 12 -10 7 4 Z', 'M', { d: 2.8, rim: 1.5, lw: 2 }); g.s('M-3 2 C-6 -6 -4 -12 -4 -18 C0 -15 1 -11 2 -8 C4 -11 4 -15 3.4 -19 C7 -12 7 -4 4 2 Z', 'T', { d: 1.4, rim: 0.9, lw: 1.4, wo: 0.5 }); });
      lames(e, 'M', 2, 'T'); calotte(e, 'M'); rebord(e, 'T'); flamme(e, 2, 6, 0.62, 'A', 'F');
    },
  },
  bers_shoulders_t7: {
    g: (e) => {
      for (const [x, y, r, h] of [[-13, -4, -74, 28], [-9, -13, -48, 32], [-2, -17, -22, 25]] as const) e.at(x, y, r, 1, 1, (g) => g.s(`M-4.6 3 L-4 ${-h * 0.6} L1 ${-h} L4.6 ${-h * 0.5} L4.6 3 Z`, 'M', { d: 2, rim: 1.4, lw: 1.9, over: [ov(`M-4.6 3 L-4 ${-h * 0.6} L1 ${-h} L0 3 Z`, 'l', 0.4)] }));
      lames(e, 'M', 2, 'T'); calotte(e, 'C');
      e.at(2, -6, 0, 1.28, 1.28, (g) => { g.s('M-10 -13 L-5 -8 L5 -8 L10 -13 L10.6 -3 C10 2 6 4 4.6 9 L3 14 L-3 14 L-4.6 9 C-6 4 -10 2 -10.6 -3 Z', 'bone', { d: 2.8, rim: 1.1, lw: 1.8 }); g.s('M-7.6 -3.6 L-2.4 -1.4 L-3.6 2 L-7 1 Z M7.6 -3.6 L2.4 -1.4 L3.6 2 L7 1 Z', '#1C0E12', { d: 0, lw: 0.8, wo: 0 }); g.l('M-5 -0.6 L-4.9 -0.5 M5 -0.6 L4.9 -0.5', 2.6, 'A.b'); g.l('M-1.4 8 L-0.6 6 L0.6 6 L1.4 8 Z M-2.6 11 L-2.4 13 M0 11 L0 13.4 M2.6 11 L2.4 13', 1.2, 'ink'); });
      chaine(e, [[-15, 9], [2, 16], [18, 8]], 2.7, 'T');
    },
  },
  /* ---------- archère ---------- */
  epaulieres_feuillage: {
    pal: propre('#6E7F3A', 'leather', '#C9A23A', 'darkLeather', 'hood'),
    g: (e) => {
      mantelet(e, 'M', 'dents', { n: 5, dy: 1 }); for (const [d, m] of [['M-15 2 C-12 -4 -5 -3 -4 3 C-7 8 -14 8 -15 2 Z', 'F'], ['M4 7 C8 2 15 4 14 9 C11 14 5 13 4 7 Z', 'C'], ['M5 -9 C9 -13 16 -10 15 -5 C11 -2 6 -4 5 -9 Z', 'F'], ['M-9 11 C-6 8 -1 10 -2 14 C-5 17 -9 16 -9 11 Z', 'C']] as const) e.s(d, m, { d: 0, rim: 0, lw: 0.9, wo: 0 });
      S(e, 'M-10 -18 C-5 -25 9 -26 15 -19 C11 -12 -4 -11 -10 -18 Z', 'T', { d: 1.8 }); clou(e, 3, -14, 3.2, 'A'); feuille(e, 4, -13, -74, 0.92, 'F');
    },
  },
  epaulieres_faucon: {
    pal: propre('#8A6542', 'leather', '#C8A060', 'darkLeather', 'plumeW'),
    g: (e) => {
      for (const [r, l, m] of [[-108, 25, 'M'], [-88, 32, 'F'], [-68, 36, 'M'], [-48, 35, 'F'], [-28, 28, 'M']] as const) plume(e, -4, -7, r, l, m);
      plumage(e, [['M', 7, 19, 5]]); calotte(e, 'T'); rebord(e, 'C'); coutures(e, 'rope'); sigle(e, 'plume', 2, -6, 0.62, 'A'); for (const x of [-7, 11]) { e.l(`M${x} 10 L${x} 15`, 1.6, 'ink'); clou(e, x, 17, 3, 'brass'); }
    },
  },
  rod_shoulders_v1_com: { g: (e) => { for (const [y, k] of [[15, 0.92], [7, 1]] as const) S(e, `M${-17 * k} ${y - 9} C-6 ${y - 13} 8 ${y - 13} ${20 * k} ${y - 9} L${17 * k} ${y + 3} L${9 * k} ${y + 1} L2 ${y + 6} L${-6 * k} ${y + 1} L${-15 * k} ${y + 4} Z`, y > 10 ? 'C' : 'M'); S(e, 'M-16 0 C-18 -14 -8 -22 3 -22 C14 -22 21 -13 20 0 L12 4 L2 1 L-8 5 Z', 'M', { d: 3.6, rim: 1.6 }); e.l('M-9 -9 L-5 -3 M-5 -10 L-9 -3 M-2 -11 L2 -4 M2 -11 L-2 -4 M5 -11 L9 -4 M9 -11 L5 -4', 1.6, 'A.b'); rivets(e, [[-13, -2], [15.6, -3]], 1.7, 'T'); } },
  rod_shoulders_t2: { g: (e) => { mantelet(e, 'M', 'droit', { dy: 1 }); for (let i = 0; i < 7; i++) feuille(e, -19 + i * 6.6, 15 - Math.abs(i - 3) * 0.8, 180 + 16 - i * 5, 0.86, i % 2 ? 'T' : ton('T', 1.18)); for (let i = 0; i < 6; i++) feuille(e, -16 + i * 6.6, 5 + (i % 2), 194 - i * 5, 0.76, i % 2 ? ton('T', 0.82) : 'T'); S(e, 'M-14 -9 L-17 -17 L-9 -18 L-6 -26 L1 -21 L7 -27 L11 -20 L19 -20 L17 -10 L12 -13 L6 -7 L1 -13 L-5 -7 L-8 -13 Z', 'F'); clou(e, 3, -4, 3.4, 'A'); } },
  rod_shoulders_v2_unc: { g: (e) => { lames(e, 'M', 1, 'T'); calotteEcailles(e, 'M', 8.4); rebord(e, 'T'); S(e, 'M-9 -18 C-4 -24 9 -24.6 14 -18 L9 -9 L2.6 -13 L-4 -8.6 Z', 'T', { d: 1.8 }); gemme(e, 2.6, -16, 3.6, 4.8, 'A'); } },
  rod_shoulders_t3: {
    g: (e) => {
      mantelet(e, 'M', 'loques', { n: 6, dy: 2 }); e.at(-6, 3, 10, 1, 1, (g) => { S(g, 'M-7 -6 L6 -7 L7 6 L-6 7 Z', 'T', { d: 1.6 }); g.l('M-9 -3 L-5 -3.4 M-9 2 L-5 2 M9 -3 L5 -3 M9 3 L5 3 M-3 -9 L-3 -5 M3 -9 L3 -5 M-3 9 L-3 5 M3 9 L3 5', 1.3, 'rope.b'); });
      cordon(e, 'M-12 -15 C-2 -9 8 -9 18 -13', 2.6, 'rope'); cordon(e, 'M12 -11 L13 -1', 1.6, 'rope');
      e.s('M9 -2 C8 6 9 13 12 17 C15 19 19 17 18 12 C17 6 17 2 17 -2 Z', 'furWhite', { d: 2, rim: 1.2, lw: 1.7 }); S(e, 'M8.6 -4 L17.6 -4 L17.6 0.6 L8.6 0.6 Z', 'A', { d: 1 });
    },
  },
  rod_shoulders_v3_rar: { g: (e) => { cristaux(e, 'A', [[-9, -10, -52, 3.6, 21], [-4, -14, -26, 4.4, 25]]); pelage(e, 'F'); calotte(e, 'M'); e.l('M-12 -8 L10 9 M-4 -18 L17 -2 M14 -14 L-10 7 M18 -4 L4 10', 1, 'M.s'); flocon(e, 2, -5, 0.94, 'T.l'); S(e, 'M-15 12 L-17 5 L-9 7 L-5 3 L1 8 L7 3 L11 7 L19 3 L17 11 L11 16 L6 12 L1 18 L-5 12 L-10 17 Z', 'F'); } },
  rod_shoulders_t5: { g: (e) => { for (const [x, r, l] of [[-15, 24, 1], [-5, 10, 1.14], [6, -2, 1.1], [15, -14, 0.94]] as const) e.at(x, 6, r, l, l, (g) => { g.s('M-4 -4 C-7 6 -6 16 0 25 C6 16 7 6 4 -4 Z', 'F', { d: 2.4, rim: 1.4, lw: 1.9 }); g.s('M-3 17 C-2 20 -1 23 0 25 C1 23 2 20 3 17 Z', 'furWhite', { d: 0.8, lw: 1, wo: 0 }); }); mantelet(e, 'M', 'dents', { n: 6, dy: -7 }); sigle(e, 'griffures', 2, -7, 0.86, 'A'); cordon(e, 'M-11 -17 C-3 -12 8 -12 17 -16', 1.8, 'T'); for (const [x, y] of [[-7, -15], [2, -13], [11, -14.6]] as const) croc(e, x, y, 0, 3.6, 7, 'bone'); } },
  rod_shoulders_v4_epi: { g: (e) => { lames(e, 'M', 2, 'T'); pelage(e, 'F', false); tete(e, 2, -6, 1.3, 'white', 'loup', 'A'); e.s('M-13 -20 C-20 -22 -27 -29 -26 -37 C-18 -36 -9 -30 -6 -23 Z', 'T', { d: 1.8, rim: 1.2, lw: 1.8 }); } },
  rod_shoulders_v4b_epi: { g: (e) => { plumage(e, [['F', 9, 25, 6], ['M', 2, 21, 5]]); plume(e, -8, -12, -62, 26, 'F'); plume(e, -5, -14, -40, 28, 'M'); calotte(e, 'T'); rebord(e, 'M'); sigle(e, 'aigle', 2, -6, 0.96, 'M'); gemme(e, 2, 8, 3, 3.6, 'A'); } },
  rod_shoulders_t6: { g: (e) => { ramure(e, 'bone', -2, -13, 0.98); mantelet(e, 'M', 'loques', { n: 6, dy: 3 }); S(e, 'M-16 -4 L-20 -13 L-11 -14 L-8 -23 L0 -19 L6 -26 L11 -18 L20 -18 L18 -6 L12 -10 L6 -2 L1 -9 L-5 -1 L-8 -9 Z', 'F'); e.at(3, 5, 0, 0.72, 0.72, (g) => sigle(g, 'cerf', 0, 4, 1, 'T', 'A')); } },
  rod_shoulders_v5_leg: {
    g: (e) => {
      for (const [d, m] of [['M-6 -10 C-18 -18 -24 -12 -36 -22 C-34 -10 -26 -4 -10 2 Z', 'gemP'], ['M-8 -2 C-18 -8 -26 0 -36 -7 C-32 4 -24 8 -9 9 Z', 'gemG'], ['M-9 5 C-18 4 -22 12 -32 9 C-27 18 -18 19 -7 14 Z', 'A']] as const) S(e, d, m, { d: 2, over: [ov(d, 'l', 0.2)] });
      lames(e, 'M', 1, 'T'); calotte(e, 'M'); rebord(e, 'T'); e.at(2, -6, 0, 1, 1, (g) => { g.at(0, 0, 45, 1, 1, (h) => h.s(etoileD(4, 9, 3), 'T', { d: 1, rim: 0.8, lw: 1.4, wo: 0.5 })); g.s(etoileD(4, 17, 4.4), 'T', { d: 1.6, rim: 1.1, lw: 1.7 }); gemme(g, 0, 0, 3, 4, 'A'); });
    },
  },
  rod_shoulders_t7: { g: (e) => { e.at(-9, -16, 140, 1, 1, (g) => g.s(luneD(20, 0.42, 0.86), 'T', { d: 3, rim: 1.5, lw: 2.1 })); mantelet(e, 'M', 'pointe', { bord: 'T', dy: -1 }); S(e, 'M-11 -14 C-6 -23 10 -26 17 -14 C11 -9 -3 -8 -11 -14 Z', 'C', { d: 2 }); e.at(3, 2, 0, 0.7, 0.7, (g) => sigle(g, 'lune', 0, 0, 1, 'T', 'A')); } },
  /* ---------- arcaniste ---------- */
  epaulieres_runes: {
    pal: propre('#3F4E8C', 'silver', 'gemB', '#28335F', 'cloth'),
    g: (e) => {
      for (const [x, y, r, i] of [[-13, 7, 12, 0], [1, 10, 2, 2], [15, 6, -8, 5]] as const) e.at(x, y, r, 1, 1, (g) => { S(g, 'M-6 -6 L6 -6 L6.4 10 L0 15 L-6.4 10 Z', '#8A8FA0', { d: 2.2 }); runes(g, 0, 3, 3, 1, 1, 'A.l', i); });
      S(e, 'M-19 4 C-21 -12 -9 -22 3 -22 C16 -22 23 -11 21.6 3 C10 9 -8 10 -19 4 Z', 'M', { d: 4, rim: 1.7, lw: 2.1 }); galon(e, 'M-17 2.4 C-8 7 9 6.4 19.6 1.6', 'T', 1.6); gemme(e, 2, -9, 4.6, 6, 'A');
    },
  },
  epaulieres_archimage: {
    pal: propre('#6B3FA0', 'gold', 'gemP', '#432870', 'white'),
    g: (e) => {
      mantelet(e, 'C', 'dents', { n: 6, bord: 'T', dy: 6, k: 1.04 }); mantelet(e, 'M', 'festons', { n: 4, bord: 'T', dy: -5 }); sigle(e, 'etoile', 2, -7, 0.94, 'T', 'A');
      for (const [x, y] of [[-16, 18], [16, 15]] as const) { cordon(e, `M${x} ${y - 8} L${x} ${y}`, 1.6, 'T'); S(e, `M${x - 3} ${y} L${x + 3} ${y} L${x + 4} ${y + 10} L${x - 4} ${y + 10} Z`, 'T', { d: 1.4, lw: 1.6 }); }
    },
  },
  arca_shoulders_v1_com: { g: (e) => { mantelet(e, 'M', 'droit', { bord: 'A', dy: 2 }); e.l('M-11 -2 L0 -4 M4 -4.6 L14 -4 M-12 4 L-5 3 M-2 2.6 L13 2 M-13 10 L4 8', 1.3, 'A.b'); plume(e, 13, -14, -38, 28, 'white'); S(e, 'M-9 -20 C-5 -25 9 -26 14 -20 C12 -13 -5 -12 -9 -20 Z', 'T', { d: 1.8 }); } },
  arca_shoulders_t2: { g: (e) => { mantelet(e, 'M', 'dents', { n: 5, bord: 'T' }); for (const [x, y, i] of [[-13, 4, 1], [-4.4, 5, 2], [5, 4.6, 4], [14, 2, 0]] as const) runes(e, x, y, y, 1, 0.92, 'A.l', i); S(e, 'M-12 -15 C-6 -24 11 -26 17 -14 C11 -8 -4 -7 -12 -15 Z', 'C', { d: 2 }); gemme(e, 3, -15, 4.4, 5.6, 'A'); } },
  arca_shoulders_v2_unc: { g: (e) => { mantelet(e, 'C', 'festons', { n: 5, dy: 5, bord: 'T' }); mantelet(e, 'M', 'festons', { n: 5, dy: -4, k: 0.98, bord: 'T' }); for (const x of [-15, -5.6, 4, 13]) gemme(e, x, 13 - Math.abs(x) * 0.1, 2.4, 3.6, 'A'); S(e, 'M-11 -12 C-6 -23 10 -26 17 -12 C12 -4 7 -8 3 -3 C-1 -8 -6 -4 -11 -12 Z', 'M', { d: 2.4 }); clou(e, 3, -13, 3.2, 'T'); } },
  arca_shoulders_t3: { g: (e) => { for (const [x, y] of [[-17, 19], [-5, 24], [7, 23], [17, 17]] as const) { chaine(e, [[x, y - 9], [x, y]], 1.6, 'T'); etoile(e, x, y + 4, 5.4, 'T', 5, 0.46); } mantelet(e, 'M', 'dents', { n: 4, bord: 'T', dy: -3 }); for (const [x, y, r] of [[-9, -3, 3], [1, 2, 2.4], [11, -4, 3.4], [-2, -11, 2.4]] as const) etoile(e, x, y, r + 1, 'A', 4, 0.36); S(e, 'M-10 -18 C-4 -25 10 -26 16 -18 C11 -12 -4 -11 -10 -18 Z', 'T', { d: 1.8 }); } },
  arca_shoulders_v3_rar: { g: (e) => { cristaux(e, 'A', [[-9, -4, -78, 4, 22], [-8, -9, -52, 5, 29], [-3, -13, -28, 5.4, 32], [4, -15, -6, 4.4, 22]]); mantelet(e, 'M', 'dents', { n: 5, bord: 'T' }); cristaux(e, 'A', [[-9, -6, -34, 3.6, 13], [9, -7, 24, 3.4, 12], [1, -5, -4, 4.6, 17]]); } },
  arca_shoulders_t5: { g: (e) => { mantelet(e, 'M', 'pointe', { bord: 'T', dy: 2 }); mantelet(e, 'C', 'droit', { bord: 'T', dy: -8 }); e.at(1, -7, 0, 1.12, 1.12, (g) => sigle(g, 'zodiaque', 0, 0, 1, 'T', 'A')); } },
  arca_shoulders_v4_epi: { g: (e) => { mantelet(e, 'M', 'loques', { n: 5, bord: 'T', dy: 2 }); for (const [x, y, r] of [[-14, 6, 2.4], [-4, 11, 3], [9, 9, 2.2], [15, 0, 2.8]] as const) etoile(e, x, y, r + 0.8, 'F', 4, 0.36); e.at(-5, -15, 0, 1, 1, (g) => { g.s(rond(0, 0, 12), 'A', { d: 3.2, rim: 1.6, lw: 2, over: [ovl('M-12 -4 C-4 0 4 0 12 -4 M-12 3 C-4 7 4 7 12 3', 2.4, 's', 0.7)] }); g.at(0, 0, -24, 1, 1, (h) => cordon(h, 'M-11.4 -3 C-20 0 -22 4 -17 5.6 C-9 8 9 8 17 5.6 C22 4 20 0 11.4 -3', 2.8, 'T')); }); } },
  arca_shoulders_v4b_epi: {
    g: (e) => {
      for (const [x, y, r, k] of [[-14, 8, 56, 0.9], [-4, 12, 22, 1], [8, 12, -8, 0.96], [17, 6, -38, 0.8]] as const) e.at(x, y - 8, r, k, k, (g) => { g.s('M-5 -4 C-11 8 -9 20 0 27 C9 20 11 8 5 -4 Z', 'M', { d: 2.6, rim: 1.4, lw: 1.9 }); g.at(0, 15, 0, 0.42, 0.42, (h) => sigle(h, 'oeil', 0, 0, 1, 'T', 'A')); });
      S(e, 'M-17 0 C-18 -14 -8 -23 3 -23 C15 -23 21.6 -13 20.6 0 C12 6 -8 7 -17 0 Z', 'C', { d: 3.4, rim: 1.6 }); e.at(2, -8, 0, 0.92, 0.92, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'A'));
    },
  },
  arca_shoulders_t6: {
    g: (e) => {
      mantelet(e, 'C', 'dents', { n: 5, bord: 'T', dy: 3 });
      e.s('M20 4 C22 -10 14 -20 4 -22 C-6 -24 -16 -26 -30 -37 C-28 -20 -26 -6 -17 6 C-6 11 11 10 20 4 Z', 'M', { d: 4.6, rim: 1.8, lw: 2.3 }); galon(e, 'M18 2.6 C8 7.6 -5 8.6 -15.6 4 C-23.6 -7 -25.6 -18 -27 -31', 'T', 1.8);
      e.l('M-20 -20 L-12 -11 L-3 -14 L5 -5 L13 -8 M-12 -11 L-9 -1', 1, 'F.l'); for (const [x, y, r] of [[-20, -20, 2.6], [-12, -11, 3.4], [-3, -14, 2.6], [5, -5, 3.8], [13, -8, 2.6], [-9, -1, 2.4]] as const) etoile(e, x, y, r + 0.6, 'A', 4, 0.4);
    },
  },
  arca_shoulders_v5_leg: { g: (e) => { for (const [r, l, m] of [[-96, 27, 'F'], [-74, 33, 'A'], [-52, 36, 'F'], [-30, 32, 'A'], [-10, 25, 'F']] as const) plume(e, -4, -7, r, l, m); mantelet(e, 'M', 'festons', { n: 5, bord: 'T', dy: 1 }); soleil(e, 2, -6, 10.6, 'T', 'A', 12); } },
  arca_shoulders_t7: {
    g: (e) => {
      S(e, 'M-10 6 L-3 7 L-8 34 L-14 27 L-20 32 Z', 'C', { d: 2 }); mantelet(e, 'C', 'droit', { bord: 'T', dy: 2 });
      e.s('M20 0 C21 -12 14 -21 4 -22 C-7 -23 -17 -24 -32 -32 C-28 -18 -26 -8 -18 1 C-7 6 11 6 20 0 Z', 'M', { d: 4.4, rim: 1.8, lw: 2.2 }); galon(e, 'M18 -1.4 C9 3.4 -5 3.8 -16.6 -0.6 C-23 -8 -26 -16 -28.6 -27', 'T', 1.8);
      e.at(1, -9, 0, 0.94, 0.94, (g) => sigle(g, 'infini', 0, 0, 1, 'T')); gemme(e, 1, -9, 2.8, 3.8, 'A');
    },
  },
  /* ---------- assassin ---------- */
  epaulieres_ombre: {
    pal: propre('#5E6076', '#A9AEC6', 'ice', '#34314A', 'white'),
    g: (e) => {
      for (const [d, m] of [['M16 12 C4 20 -10 14 -22 20 C-32 24 -36 14 -29 11 C-24 9 -21 14 -25 16 C-18 12 -14 4 -6 0 Z', 'C'], ['M18 4 C8 11 -8 5 -19 8 C-31 11 -36 0 -28 -3 C-23 -5 -20 0 -24 2.6 C-17 1 -14 -6 -6 -9 Z', 'M'], ['M20 -4 C12 5 -6 -1 -14 -4 C-25 -7 -28 -18 -20 -20 C-15 -21 -13 -16 -17 -13.6 C-11 -12 -6 -23 5 -23 C16 -23 22 -14 20 -4 Z', 'C']] as const) S(e, d, m, { d: 3, rim: 1.5, lw: 2 });
      e.l('M14 -8 C6 -4 -2 -6 -8 -9 M12 3 C4 6 -4 3 -11 3', 1.2); gemme(e, 8, -13, 3.2, 4.6, 'A');
    },
  },
  epaulieres_fantome: {
    pal: propre('#2B2A36', 'bone', 'gemR', '#17161F', 'silver'),
    g: (e) => {
      e.s('M-6 -12 C-14 -24 -28 -30 -41 -20 C-30 -21 -21 -16 -14 -4 Z', 'F', { d: 2.6, rim: 1.6, lw: 2 }); mantelet(e, 'C', 'loques', { n: 6, dy: 3 }); lames(e, 'M', 1); calotte(e, 'M');
      e.at(2, -5, 0, 1.18, 1.18, (g) => crane(g, 0, 0, 1, 'T', 'A.b')); S(e, 'M-17 0 C-14 5 -10 7 -8 8 L-10 14 C-15 12 -17 7 -17 0 Z M20.6 -1 C18 4 15 6 12.6 8 L14 13.6 C19 11 21 6 20.6 -1 Z', 'T', { d: 1.4 });
    },
  },
  assa_shoulders_v1_com: { g: (e) => { lames(e, 'C', 1); calotte(e, 'M'); for (const [x, r] of [[-9, 8], [-1, 2], [7, -4]] as const) e.at(x, -2, r, 1, 1, (g) => { g.s('M-2.2 -4 L2.2 -4 L2 14 L0 19 L-2 14 Z', 'T', { d: 1, rim: 0.8, lw: 1.5, wo: 0.5 }); g.s('M-1.8 -11 L1.8 -11 L1.8 -3.4 L-1.8 -3.4 Z', 'A', { d: 0.8, lw: 1.5, wo: 0.4 }); }); S(e, 'M-17 -1 C-6 3 8 3 20.4 -2 L20 5 C8 9.6 -6 9.8 -16.6 6 Z', 'C', { d: 1.8 }); rivets(e, [[-13, 3], [-4.6, 5], [4, 5], [14.6, 2.4]], 1.4, 'T'); } },
  assa_shoulders_t2: { g: (e) => { for (const [y, m, k] of [[16, 'C', 1.08], [7, 'M', 1], [-2, 'C', 0.92]] as const) { S(e, `M19 ${y - 14} C21 ${y - 4} 17 ${y + 2} 8 ${y + 5} C-6 ${y + 9} -18 ${y + 6} ${n1(-31 * k)} ${y + 13} C-26 ${y + 1} -20 ${y - 10} -8 ${y - 16} C4 ${y - 21} 14 ${y - 20} 19 ${y - 14} Z`, m, { d: 3, rim: 1.5 }); e.l(`M14 ${y - 6} C6 ${y} -8 ${y} -20 ${y + 5}`, 1.2); } e.at(6, -10, -30, 1, 1, (g) => g.s(luneD(8.4, 0.5), 'T', { d: 1.4, rim: 1, lw: 1.6 })); gemme(e, 9, -9, 2.4, 3.4, 'A'); } },
  assa_shoulders_v2_unc: { g: (e) => { coussin(e, 'C'); sode(e, 'M', 'T', 'T', 4, -8); serpent(e, 'M-13 12 C-20 4 -14 -4 -4 -4 C7 -4 14 -10 8 -16 C4 -20 -4 -19 -7 -15', 6, 'A', [-9, -13, 236], 'gemR'); } },
  assa_shoulders_t3: {
    g: (e) => {
      e.l('M-6 -14 C-16 -20 -25 -24 -26 -34', 11.6, 'ink'); for (const [x, y, r, w] of [[-10, -16.4, -58, 6.4], [-16.6, -20.4, -48, 5.6], [-22.4, -25.6, -30, 5]] as const) e.at(x, y, r, 1, 1, (g) => S(g, `M${-w} 4 C${-w - 1} -3 ${w + 1} -3 ${w} 4 L${w - 1} -6 L${-w + 1} -6 Z`, 'M', { d: 1.8 }));
      S(e, 'M-30.6 -31 C-31 -39 -23 -43 -14 -39 C-19 -37 -21 -34 -21.4 -29.6 Z', 'A', { d: 1.6 });
      for (const [y, k] of [[13, 0.9], [5, 1], [-4, 1]] as const) S(e, `M${-18 * k} ${y - 5} C-8 ${y - 15} 12 ${y - 16} ${21 * k} ${y - 6} L${19 * k} ${y + 5} C10 ${y + 1} 6 ${y + 8} 1 ${y + 7} C-4 ${y + 8} -8 ${y + 1} ${-16.6 * k} ${y + 6} Z`, 'M', { d: 3, rim: 1.6, lw: 2 }); rivets(e, [[-12, -5], [15, -6], [-11, 4], [14, 3]], 1.5, 'T');
    },
  },
  assa_shoulders_v3_rar: { g: (e) => { sode(e, 'M', 'C', 'T', 4, -4); calotte(e, 'C'); demon(e, 'M', 'T', 'A', 2, -8, 1.02); } },
  assa_shoulders_t5: { g: (e) => { lames(e, 'M', 2); e.s(DOME, 'M', { d: 4.6, rim: 1.8, lw: 2.2, over: [ov('M6 -24 L-2 -8 L6 0 L0 16 L24 16 L24 -24 Z', 'b', 1, 'A'), ov('M12 -24 L22 -10 L20 14 L14 14 Z', 'l', 0.4, 'A')] }); galon(e, 'M5 -21.6 L-2 -8 L6 0 L1 13', 'T', 1.7); e.at(-14, -12, 148, 1, 1, (g) => g.s(luneD(15, 0.46, 0.94), 'T', { d: 2.2, rim: 1.4, lw: 1.9 })); } },
  assa_shoulders_v4_epi: { g: (e) => { coussin(e, 'A'); sode(e, 'M', 'A', 'T', 4, -9); e.at(1, -11, 0, 0.86, 0.86, (g) => sigle(g, 'mon', 0, 0, 1, 'T')); for (const x of [-14.6, 17]) { cordon(e, `M${x} -9 C${x + 2} -3 ${x - 2} 2 ${x} 7`, 2.2, 'A'); S(e, `M${x - 2.6} 6 L${x + 2.6} 6 L${x + 3.4} 17 L${x - 3.4} 17 Z`, 'A', { d: 1.4, lw: 1.6 }); } } },
  assa_shoulders_v4b_epi: {
    g: (e) => {
      lames(e, 'C', 2, 'T');
      for (const [r, k, m] of [[-112, 0.94, 'M'], [-84, 1.1, 'M'], [-56, 1.14, 'M'], [-28, 1.04, 'M'], [-96, 0.7, 'A'], [-66, 0.82, 'A'], [-38, 0.74, 'A']] as const) e.at(2, 2, r + 6, k, k, (g) => { g.s('M0 2 C-9 -6 -10 -20 0 -33 C10 -20 9 -6 0 2 Z', m, { d: 2.8, rim: 1.5, lw: 1.9, over: [ov('M0 0 C-4 -8 -4 -20 0 -29 C3 -20 3 -8 0 0 Z', 'l', 0.4)] }); });
      S(e, 'M-8 12 C-12 0 -4 -13 6 -14 C17 -14 21 -5 19.6 4 C18 10 6 14 -8 12 Z', 'C', { d: 3, rim: 1.4 }); e.at(6, 1, 0, 0.62, 0.62, (g) => sigle(g, 'lotus', 0, 0, 1, 'A', 'gemY'));
    },
  },
  assa_shoulders_t6: { g: (e) => { mantelet(e, 'M', 'loques', { n: 5, dy: 1, bord: 'C' }); e.at(1, -8, 0, 1, 1, (g) => { g.s(etoileD(16, 20, 13), 'T', { d: 2, rim: 1.2, lw: 1.9 }); g.s(rond(0, 0, 12.6), '#0E0B14', { d: 0, rim: 1.4, lw: 1.6, wo: 0 }); g.l('M-10 -6 C-6 -12 4 -13.4 9.6 -7.4', 1.7, 'T.l'); g.l('M7 8 L7.1 8', 4, 'A.l'); }); } },
  assa_shoulders_v5_leg: { g: (e) => { sode(e, 'M', 'A', 'T', 4, -2); corne(e, -10, -11, -44, 0.78, 'F', -1); corne(e, 2, -17, -30, 0.54, 'F', -1); demon(e, 'M', 'T', 'A', -0.4, -4, 1.18); } },
  assa_shoulders_t7: {
    g: (e) => {
      e.s(DOME, '#0C0912', { d: 0, lw: 2.2 }); e.l('M-4 -22 L-1 -6 L-18 2 M-1 -6 L8 4 L20 -4 M8 4 L4 14 M-1 -6 L12 -20', 3.6, 'A.b');
      const E: [number, number, number, string][] = [[-9, -12, -8, poly([[-7, 9], [-9, -4], [0, -11], [5, -10], [7, 5]])], [-24, -20, -22, poly([[-6, 6], [-3, -9], [8, -6], [5, 7]])], [-27, -4, 8, poly([[-7, 1], [3, -7], [8, 1], [2, 6]])], [3, -16, 6, poly([[-4, 5], [-4, -7], [5, -6], [6, 0]])], [14, -8, 4, poly([[-8, 3], [0, -9], [6, 0], [4, 4]])], [-8, 7, -4, poly([[-9, -3], [8, -8], [11, 5], [-5, 7]])], [13, 5, -6, poly([[-7, 2], [6, -6], [5, 5], [-4, 9]])]];
      for (const [x, y, r, d] of E) e.at(x, y, r, 1, 1, (g) => g.s(d, 'T', { d: 2.4, rim: 1.4, lw: 1.8 })); lames(e, 'M', 1, 'A', 3); gemme(e, 0, -5, 3.4, 5, 'A');
    },
  },
};

/* ================= Ensembles à thème ================= */
export const THEMES_EPAULES: Record<string, (a: number) => Epaule> = {
  bourreau: (a) => ({
    g: (e) => {
      if (a > 3) e.s('M-2 -18 C-8 -22 -11 -26 -12 -33 C-20 -31 -29 -25 -33 -14 C-24 -14 -16 -10 -11 -2 Z', 'T', { d: 3, rim: 1.7, lw: 2.1, over: [ovl('M-13 -30 C-21 -28 -27 -22 -30 -15', 2, 'l', 1)] });
      else if (a > 1) for (const [x, y, r, h] of [[-13, -6, -66, 14 + a * 2], [-7, -15, -36, 15 + a * 2]] as const) pointe(e, x, y, r, 8.4, h, 'T');
      if (a > 2) chaine(e, [[-13, 8], [-9, 22], [4, 25], [15, 8]], 2.6, 'T');
      lames(e, 'C', a > 1 ? 2 : 1); calotte(e, 'M'); rebord(e, 'T'); rivets(e, [[-11, 8.6], [-3, 10.4], [6, 10.2], [14, 8]], 1.4, 'C');
      if (a === 1) coutures(e, 'F'); if (a === 2) sigle(e, 'faux', 2, -6, 0.7, 'A', 'C'); if (a > 2) crane(e, 2, -5, 0.84, a > 3 ? 'gold' : 'bone', 'A.b');
    },
  }),
  titan: (a) => ({
    g: (e) => {
      if (a > 3) for (const [x, r] of [[-15, -40], [-7, -20]] as const) e.at(x, -14, r, 1, 1, (g) => { flamme(g, 0, -15, 0.4, 'A', 'gemY'); S(g, 'M-4.6 2 L-4 -15 L4 -15 L4.6 2 Z', 'M', { d: 2 }); bague(g, -14, 4, 5, 'T'); });
      lames(e, a > 1 ? 'M' : 'C', a > 2 ? 2 : 1, undefined, 3); bloc(e, 'M');
      if (a === 1) { e.l('M-17 -6 L-8 -3 L-10 6 M8 -20 L11 -12 L18 -10', 1.4); cordon(e, 'M-20 1 C-8 5 10 5 22 0', 3, 'F'); }
      if (a >= 2) { S(e, 'M-3 -23 L6 -23 L6.6 14.6 L-3 14.6 Z', 'T', { d: 1.6 }); S(e, 'M-21.4 -4 L22.6 -4 L22.6 3 L-21.6 3 Z', 'T', { d: 1.6 }); }
      if (a >= 3) { e.s(rond(1.6, -1, 10.4), 'M', { d: 2.4, rim: 1.4, lw: 1.9 }); sigle(e, 'enclume', 1.6, -1, 0.56, 'T', 'F'); }
      rivets(e, [[-14, -12], [16, -12], [-14.6, 9], [16.6, 9]], 2.1, a > 1 ? 'T' : 'A'); if (a > 3) fissures(e, 'M-19 -9 L-12 -6 M21 -8 L14 -7 M-17 10 L-10 12', 'A', 1.7);
    },
  }),
  danse_lame: (a) => ({
    mou: true,
    g2: (e) => {
      if (a > 2) plume(e, -7, -13, -58, 27, 'A');
      if (a > 1) franges(e, 'T', 7, 11 + a); else lames(e, 'C', 1);
      e.s('M-17 6 C-20 -6 -12 -14 2 -14 C16 -14 23 -6 20.6 5 C10 11 -8 12 -17 6 Z', 'M', { d: 3.4, rim: 1.6, lw: 2.1 }); galon(e, 'M-15 4.4 C-6 9 9 8.6 18.6 3.6 M-15.6 -1.6 C-10 -10 12 -11 19 -1.6', 'T', 1.6);
      S(e, 'M-6 -20 C0 -24 12 -23 16 -17 L12 -8 L-2 -8 Z', a > 1 ? 'F' : 'C', { d: 2 }); if (a > 2) sigle(e, 'glaives', 2, -2, 0.52, 'F', 'T'); else clou(e, 2, -2, 3, 'T');
    },
    g: (e) => {
      if (a > 2) plume(e, -4, -15, -64, 30, 'A');
      mantelet(e, 'C', a > 1 ? 'pointe' : 'droit', { bord: 'T', k: 1.1, dy: 8 }); mantelet(e, 'M', 'droit', { bord: a > 1 ? 'T' : undefined, k: 1.02, dy: a > 2 ? -4 : 1 });
      S(e, 'M-11 -14 C-5 -24 10 -26 17 -14 C11 -7 -4 -6 -11 -14 Z', a > 1 ? 'F' : 'C', { d: 2 }); if (a > 2) sigle(e, 'glaives', 2, -4, 0.62, 'F', 'T'); else clou(e, 3, -12, 3.6, 'T');
      if (a > 1) cordon(e, 'M4 -11 C10 -4 16 -6 19 -13', 1.6, 'T');
    },
  }),
  tempete: (a) => ({
    g: (e) => {
      const n = a + 2; for (let i = 0; i < n; i++) e.at(-6, -8, -104 + (i * 84) / (n - 1), 1, 1, (g) => { const l = 21 + a * 2.6 + Math.sin((i / (n - 1)) * Math.PI) * 9; g.s(`M-4 3 C-6 ${-l * 0.4} -4 ${-l * 0.8} 1.6 ${-l} C5.6 ${-l * 0.7} 6 ${-l * 0.3} 4 3 Z`, i % 2 ? 'F' : 'M', { d: 2.2, rim: 1.4, lw: 1.9 }); g.l(`M0 0 C0 ${-l * 0.4} 0.6 ${-l * 0.6} 1.4 ${-l * 0.8}`, 1); });
      lames(e, 'M', a > 2 ? 2 : 1, a > 1 ? 'T' : undefined); calotte(e, 'M'); rebord(e, 'T');
      if (a === 1) e.l('M-8 -6 C-2 -13 8 -9 6 -3 C4 0 0 -1 1 -4', 3.4, 'ink').l('M-8 -6 C-2 -13 8 -9 6 -3 C4 0 0 -1 1 -4', 1.6, 'A.l'); else eclair(e, 2, -5, 10, 0.72, 'A'); if (a > 2) galon(e, 'M-12 -4 C-10 -14 -2 -18 6 -17.4', 'T', 1.4);
    },
  }),
  fleau: (a) => ({
    mou: true,
    g: (e) => {
      if (a > 2) for (const [r, l] of [[-96, 23], [-72, 29], [-48, 31], [-26, 26]] as const) plume(e, -5, -10, r, l * (a > 3 ? 1.1 : 0.94), '#23252C');
      mantelet(e, 'C', a > 2 ? 'loques' : 'droit', { dy: 8, k: 1.06, n: 6 }); mantelet(e, 'M', 'droit', { dy: -3, bord: a > 1 ? 'T' : undefined });
      for (let i = 0; i < Math.min(3, a); i++) e.at(-9 + i * 10.6, 13 + (i % 2) * 2, 4 - i * 4, 1, 1, (g) => { g.s('M-3.6 -3 L3.6 -3 L3.6 7 C3 10 -3 10 -3.6 7 Z', 'A', { d: 1.4, rim: 1, lw: 1.6, wo: 0.6 }); g.s('M-2.4 -7 L2.4 -7 L2.4 -3 L-2.4 -3 Z', 'wood', { d: 0.6, lw: 1.4, wo: 0.4 }); });
      if (a > 3) crane(e, 2, -8, 0.82, 'bone', 'A.b'); else { S(e, 'M-9 -19 C-4 -25 9 -26 14 -19 C10 -13 -4 -12 -9 -19 Z', 'C', { d: 1.8 }); clou(e, 3, -9, 2.8, 'T'); }
    },
  }),
  lame_sort: (a) => ({
    mou: true,
    g: (e) => {
      if (a > 2) e.s('M-4 -18 C-12 -24 -20 -27 -29 -26 C-26 -17 -21 -9 -13 -5 Z', 'F', { d: 2.6, rim: 1.5, lw: 2 });
      mantelet(e, 'M', a > 2 ? 'pointe' : 'droit', { bord: a > 1 ? 'T' : 'C', k: 1.02, dy: 8 }); lames(e, 'F', 1, a > 2 ? 'T' : undefined); calotte(e, 'F'); rebord(e, a > 1 ? 'T' : 'M');
      if (a > 3) sigle(e, 'etoile', 2, -6, 0.86, 'T', 'A'); else { S(e, 'M-5 -17 L9 -17 L11 -3 L2 6 L-7 -3 Z', 'M', { d: 2 }); runes(e, 2, -7, -7, 1, 1.24, 'A.l', a); }
    },
    g2: (e) => {
      mantelet(e, 'C', 'pointe', { bord: a > 1 ? 'T' : undefined, dy: 4 }); mantelet(e, 'M', a > 2 ? 'festons' : 'droit', { bord: a > 1 ? 'T' : undefined, dy: -5 });
      if (a > 1) gemme(e, 2, -12, 4, 5.4, 'A'); else clou(e, 2, -13, 3, 'T'); for (const [x, i] of [[-11, 1], [2, 3], [13, 5]] as const) runes(e, x, 1, 1, 1, 0.8, 'A.l', i);
    },
  }),
  immortel: (a) => ({
    g: (e) => {
      if (a === 2) { cordon(e, 'M-9 -13 C-15 -19 -18 -24 -19 -32 M-15 -20 C-21 -21 -24 -24 -27 -28', 3.6, 'M'); for (const [x, y, r] of [[-19, -31, -14], [-27, -27, -60], [-22, -23, -96]] as const) feuille(e, x, y, r, 0.7, 'T'); }
      if (a > 2) cristaux(e, a > 3 ? 'A' : 'T', a > 3 ? [[-11, -6, -72, 4, 22], [-8, -12, -44, 5, 29], [-1, -16, -18, 4.4, 24]] : [[-9, -12, -50, 4, 20], [-3, -15, -24, 4.4, 22]]);
      lames(e, ton('M', 0.8), a > 1 ? 2 : 1);
      e.s(a === 2 ? 'M-18 9 L-20 -3 L-15 -8 L-15 -16 L-7 -17 L-3 -24 L5 -20 L12 -23 L15 -14 L21 -9 L19 1 L22 9 C10 14 -8 15 -18 9 Z' : 'M-19 9 L-21 -4 L-12 -16 L-3 -23 L10 -22 L20 -11 L22 2 L18 10 C8 14 -8 14 -19 9 Z', 'M', { d: 5, rim: 1.9, lw: 2.3 });
      e.l(a === 2 ? 'M-13 -6 C-10 0 -11 5 -12 9 M-6 -15 C-4 -6 -5 2 -5 10 M3 -17 C5 -8 3 2 4 11 M11 -15 C13 -6 11 2 13 9' : 'M-12 -16 L-6 -6 L-14 2 M-6 -6 L6 -9 L10 -22 M6 -9 L12 2 L8 12 M12 2 L22 2', 1.5);
      e.s('M-19 9 C-10 14 8 14 20 9 L15 5 L10 8 L4 5 L-2 9 L-8 5 L-14 8 Z', a > 2 ? 'F' : 'A', { d: 1.6, rim: 1, lw: 1.7, wo: 0.7 });
      if (a > 2) gemme(e, 2, -4, 4, 5.6, 'A'); if (a > 3) fissures(e, 'M-12 -15 L-6 -7 L-13 1 M9 -20 L6 -10 L12 1', 'A', 1.5);
    },
  }),
  dompteur: (a) => ({
    mou: true,
    g: (e) => {
      if (a > 3) { e.at(2, -4, 0, 1, 1, (g) => g.s(etoileD(13, 25, 17.4), 'F', { d: 3, rim: 1.5, lw: 2 })); lion(e, 2, -4, 1.26, 'T'); lames(e, 'M', 1, 'T', 9); return; }
      lames(e, 'M', 1); pelage(e, 'F', a > 1);
      if (a === 1) laniere(e, 'M', 'T');
      if (a === 2) { cordon(e, 'M-15 -4 C-6 2 10 2 20 -5', 2.6, 'C'); for (const [x, y, r] of [[-9, -1, 8], [1.6, 0.6, 0], [12, -1, -8]] as const) croc(e, x, y, r, 5.6, 14, 'T'); }
      if (a === 3) tete(e, 2, -7, 1.26, '#7E766C', 'loup', 'A');
    },
  }),
};

/* ================= Affichage ================= */
const CALOTTE: Epaule = { g: (e) => { lames(e, 'M', 1); calotte(e, 'M'); rebord(e, 'T'); } };
const SPECS = new Map<string, Epaule>();
export function epauleDe(id: string): Epaule {
  let s = SPECS.get(id);
  if (!s) {
    const th = themeDe(id);
    SPECS.set(id, (s = EPAULES[id] ?? (th ? THEMES_EPAULES[th.theme]?.(th.age) : undefined) ?? CALOTTE));
  }
  return s;
}
export const epauleDessinee = (id: string) => epauleDe(id) !== CALOTTE;
export const palEpaule = (id: string): Pal => epauleDe(id).pal ?? palDe(id);
const MOUS = new Set([
  'u_cape_contretemps', 'bers_shoulders_v1_com', 'bers_shoulders_v2_unc', 'bers_shoulders_t3', 'epaulieres_feuillage', 'rod_shoulders_v1_com', 'rod_shoulders_t2', 'rod_shoulders_t3', 'rod_shoulders_t5', 'rod_shoulders_t6', 'rod_shoulders_t7',
  'epaulieres_ombre', 'epaulieres_fantome', 'assa_shoulders_t2', 'assa_shoulders_v2_unc', 'assa_shoulders_v3_rar', 'assa_shoulders_v4_epi', 'assa_shoulders_v5_leg', 'assa_shoulders_t6', 'glad_shoulders_v3_rar',
]);
/** Vignette : une coque montre son intérieur et sa sangle ; une étoffe pend. */
/** Cape portée par l'épaule, quand l'armure n'en a pas : étoffe et bord. */
export function capeEpaule(id: string | null | undefined): { raw: MatRaw; bord: MatRaw | null } | null {
  const c = id ? epauleDe(id).cape : undefined;
  return c ? { raw: matiere(c[0], palEpaule(id!)), bord: c[1] ? matiere(c[1], palEpaule(id!)) : null } : null;
}
export function vignetteEpaule(dc: DC, id: string) {
  const s = epauleDe(id);
  if (!s.mou && !MOUS.has(id) && !id.startsWith('arca_') && id !== 'epaulieres_archimage' && id !== 'epaulieres_runes') {
    dc.ctx.rotate(-0.24);
    peindre(dc, garde('ep|creux', (e) => {
      S(e, 'M15 16 C23 20 27 27 24.6 35 L17.6 34 C19 28.6 16 25 10 22 Z', 'leather', { d: 1.8 }); e.s('M15.4 30.6 L27 32 L26 39.6 L14.4 38.2 Z M18 33.4 L17.4 36 L23.6 36.8 L24 34.2 Z', 'brass', { d: 1, rim: 0.9, lw: 1.6, wo: 0.6, rule: 'evenodd' });
      e.s('M-13.6 10 C-15 24 4 31.6 17 24 C28 17 30 -2 19 -12 Z', '#3B2A28', { d: 0, rim: 0, lw: 2.3 }); e.l('M-9 20 C0 27 11 26 18 20 C24 14 26 4 22 -5', 1.6, '#6A4C40.b');
    }), palEpaule(id));
  }
  dessineEpaule(dc, id, 'vignette', false);
}
/** De face, l'épaule fuit vers l'extérieur : le bas s'écarte, la calotte se resserre vers le cou. */
const deFace = (x: number, y: number): Pt => [x * 0.93 - Math.max(-16, Math.min(24, y)) * 0.16 - 3, y * 0.98];
/** Épaulière, pivot à l'épaule. `gauche` : l'épaule du côté du bouclier. */
export function dessineEpaule(dc: DC, id: string, vue: 'face' | 'profil' | 'vignette', gauche: boolean, far = false) {
  peindre(dc, formes(id, vue, gauche), palEpaule(id), far);
}
function formes(id: string, vue: 'face' | 'profil' | 'vignette', gauche: boolean) {
  const s = epauleDe(id);
  const autre = gauche && !!s.g2;
  return garde(`ep|${id}|${autre ? 2 : 1}|${vue === 'face' ? 'f' : 'p'}`, autre ? s.g2! : s.g, vue === 'face' ? deFace : null);
}
export const cadreEpaule = (id: string, vue: 'face' | 'profil'): Cadre | null => reunir(cadreDe(formes(id, vue, false)), cadreDe(formes(id, vue, true)));
