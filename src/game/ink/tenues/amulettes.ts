// Les amulettes : un pendentif par pièce (centre en 0, attache en (0, -14), rayon 13 à 16) et son collier.
// De face (Cellule), le pendentif repose au milieu de la poitrine ; de profil (combat), il glisse vers l'avant
// du buste, se voit de trois quarts et se balance avec les mouvements.
import type { DC } from '../dc';
import {
  aile, chaine, clou, corne, crane, croc, eclair, eclairD, Etabli, etoile, etoileD, feuille, flamme, flocon, gemme, laurier, lion, luneD, n1, ov, Over, ovl, Pal, peindre, plume, poly, Pt, rond, runes, serpent, soleil, tete,
} from '../forge';
import { S } from './casque-formes';
import { palDe, propre, themeDe } from './commun';
import { garde } from './porte';
import { cordon, sigle } from './sigles';

type Lien = 'chaine' | 'maillons' | 'cuir' | 'soie' | 'perles' | 'crocs' | 'plaques' | 'ruban';
export interface Amulette {
  /** collier : sorte, matière, seconde matière */
  col: [Lien, string, string?];
  g: (e: Etabli) => void;
  pal?: Pal;
  /** taille portée */
  s?: number;
}

/* ================= Colliers ================= */
const cub = ([a, b, c, d]: Pt[], n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [t, u] = [i / n, 1 - i / n];
    const q = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    return [n1(q(0)), n1(q(1))];
  });
type Vue = 'vignette' | 'face' | 'profil';
const miroir = (P: Pt[]): [Pt[], Pt[]] => [P, P.map(([x, y]) => [-x, y])];
/** Où pend le pendentif, sur le buste. En combat il glisse vers l'avant : le bras de garde ne le cache pas. */
const ATTACHE = { face: [0, -47], profil: [21, -52.4] } as const;
/** Les deux brins du collier, de la nuque à l'attache. */
const TOUR: Record<Vue, [Pt[], Pt[]]> = {
  vignette: miroir(cub([[0, -47], [-21, -47], [-21, -27], [-1, -16]], 14)),
  face: miroir(cub([[-13.6, -65], [-12, -56], [-7, -50.6], [0, -47]], 14)),
  profil: [cub([[-3.6, -65.4], [0, -58], [9, -53], [21, -52.4]], 14), cub([[18.4, -66.2], [21.6, -62], [22.6, -57], [21, -52.4]], 14)],
};
/** Un ruban : ses deux brins, et le galon au milieu de chacun. */
const RUBANS: Record<Vue, [string, string][]> = {
  vignette: [['M-13.6 -47 L-3.6 -47 L4 -15 L-4 -15 Z', 'M-10 -47 L-7 -47 L1.4 -15 L-1.4 -15 Z'], ['M13.6 -47 L3.6 -47 L-4 -15 L4 -15 Z', 'M10 -47 L7 -47 L-1.4 -15 L1.4 -15 Z']],
  face: [['M-17 -64.6 L-9 -66 L3.4 -46 L-3.4 -46 Z', 'M-14.4 -65 L-11.6 -65.6 L1.2 -46 L-1.2 -46 Z'], ['M17 -64.6 L9 -66 L-3.4 -46 L3.4 -46 Z', 'M14.4 -65 L11.6 -65.6 L-1.2 -46 L1.2 -46 Z']],
  profil: [['M-6.4 -64.4 L1 -66.4 L24 -52 L18 -51 Z', 'M-4 -65 L-1.4 -65.8 L22 -51.8 L20 -51.4 Z'], ['M14.6 -66.8 L22.4 -65.6 L24 -51 L18 -51 Z', 'M17.2 -66.4 L20 -66 L22 -51 L20 -51 Z']],
};
function collier(e: Etabli, [k, m, m2 = m]: [Lien, string, string?], v: Vue) {
  const gros = v === 'vignette';
  if (k === 'ruban') {
    for (const [d, galon] of RUBANS[v]) S(e, d, m, { d: 1.6, rim: 0.9, lw: gros ? 1.8 : 1.6, over: [ov(galon, 'b', 1, m2)] });
    return;
  }
  TOUR[v].forEach((Q) => {
    const d = poly(Q, false);
    if (k === 'chaine') gros ? chaine(e, Q, 2.1, m) : e.l(d, 3.2, 'ink').l(d, 1.5, m + '.b').l(d, 0.6, m + '.l');
    else if (k === 'maillons') chaine(e, Q, gros ? 3.3 : 2, m);
    else if (k === 'soie') cordon(e, d, gros ? 2.8 : 2, m).l(poly(Q.filter((_, i) => i % 2 === 0), false), gros ? 1 : 0.8, m2 + '.l');
    else cordon(e, d, gros ? 2.2 : 1.6, m);
    if (k === 'perles') Q.forEach(([x, y], i) => i % 2 === 1 && clou(e, x, y, gros ? (i % 4 === 1 ? 2.7 : 2.1) : 1.5, i % 4 === 1 ? m2 : m));
    if (k === 'crocs') for (const i of [7, 10]) croc(e, Q[i][0], Q[i][1], Q[i][0] * -0.6, gros ? 4 : 3, gros ? 9 : 6, m2);
    if (k === 'plaques') Q.forEach(([x, y], i) => {
      if (i % 2 === 0) return;
      const [a, b] = [Q[i - 1], Q[Math.min(Q.length - 1, i + 1)]];
      const r = gros ? 1 : 0.62;
      e.at(x, y, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, r, r, (g) => S(g, 'M-2.4 -3.4 L2.4 -3.4 L2.4 3.4 L-2.4 3.4 Z', i % 4 === 1 ? m : m2, { d: 1, lw: gros ? 1.5 : 2 }));
    });
  });
}

/* ================= Formes de pendentif ================= */
const bel = (e: Etabli, m = 'T') => S(e, `${rond(0, -14.4, 3.2)} ${rond(0, -14.4, 1.3)}`, m, { d: 0.8, lw: 1.5, wo: 0.3, rule: 'evenodd' });
const disque = (e: Etabli, m: string, bord?: string, r = 13, over: Over[] = []) => {
  S(e, rond(0, 0, r), bord ?? m, { d: 2.4, over: bord ? [] : over });
  if (bord) S(e, rond(0, 0, r - 3), m, { d: 1.6, lw: 1.5, wo: 0.4, over });
};
const grenetis = (e: Etabli, m: string, r: number, n: number, k = 1.4) => {
  for (let i = 0; i < n; i++) clou(e, Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r, k, m);
};
const ECU = 'M-11.6 -12.6 C-6 -10.6 6 -10.6 11.6 -12.6 C12.6 -2 9 9 0 15 C-9 9 -12.6 -2 -11.6 -12.6 Z';
const LOSANGE = 'M0 -15 L12.6 0 L0 15 L-12.6 0 Z';
const GOUTTE = 'M0 -15 C4 -8 11.4 -2 11.4 4.6 C11.4 11 6.4 15.4 0 15.4 C-6.4 15.4 -11.4 11 -11.4 4.6 C-11.4 -2 -4 -8 0 -15 Z';
const CIRE = 'M-3 -13 C3 -15 6 -11 9.6 -10.4 C14 -9 12 -4 13.6 0 C15 5 10.6 7 9.4 10.4 C7 14.6 2 12.4 -1.4 14 C-6 15.4 -8 11 -11 8.4 C-15 5 -12.4 1 -13.4 -3 C-14 -8 -9 -8.4 -7.6 -11 C-6.4 -13 -5 -12.6 -3 -13 Z';
const COEUR = 'M0 15 C-9 8 -15 1 -14.4 -5.6 C-13.8 -12.4 -4.4 -14.4 0 -6.6 C4.4 -14.4 13.8 -12.4 14.4 -5.6 C15 1 9 8 0 15 Z';
const COEUR_L = 'M-11.4 -5 C-11 -9.6 -6.4 -10.6 -3.6 -7.4 C-7.6 -6 -9.6 -2 -8.6 2.6 C-10.6 0 -11.6 -2.4 -11.4 -5 Z';
/** Croc : large en haut, légèrement recourbé. */
const CROC = 'M-6.6 -8 C-7.4 2 -3.4 11 4.6 18 C7.6 9 8.6 1 6.6 -8 C3 -9.6 -3 -9.6 -6.6 -8 Z';
const crocP = (e: Etabli, m: string, over: Over[] = []) => S(e, CROC, m, { d: 2.4, over: [ov('M-4.6 -7 C-5 1 -2 8 3 14 C-0.4 7 -1.2 0 -1 -7.6 Z', 'l', 0.7), ...over] });
/** Griffe : plus arquée, cannelée. */
const GRIFFE = 'M-5.6 -8 C-11 2 -8 13 4.6 19 C0.4 11 2.6 2 7.4 -6 C3.4 -9.4 -2.6 -10 -5.6 -8 Z';
const griffeP = (e: Etabli, m: string, over: Over[] = []) => S(e, GRIFFE, m, { d: 2.4, over: [ov('M-4 -7.4 C-8.6 2 -6.4 10 0.6 15.4 C-4 8 -3 0 0.4 -7.4 Z', 'l', 0.6), ...over] });
const coiffe = (e: Etabli, m: string, w = 8) => S(e, `M${-w} -9.6 C${-w} -14.6 ${w} -14.6 ${w} -9.6 L${w - 0.6} -4.6 C${w * 0.4} -2.4 ${-w * 0.4} -2.4 ${-w + 0.6} -4.6 Z`, m, { d: 1.5, lw: 1.8 });
/** Cristal taillé. */
const cris = (e: Etabli, x: number, y: number, w: number, h: number, m: string, rot = 0) =>
  e.at(x, y, rot, 1, 1, (g) => S(g, poly([[0, -h], [w, -h * 0.56], [w, h * 0.5], [0, h], [-w, h * 0.5], [-w, -h * 0.56]]), m, {
    d: w * 0.4, rim: 1, lw: 1.8,
    over: [ov(poly([[0, -h], [-w, -h * 0.56], [-w, h * 0.5], [-w * 0.3, h * 0.76], [-w * 0.3, -h * 0.4]]), 'l', 0.6), ovl(`M${n1(-w)} ${n1(-h * 0.56)} L${n1(-w * 0.3)} ${n1(-h * 0.38)} L${n1(w * 0.4)} ${n1(-h * 0.46)} L${n1(w)} ${n1(-h * 0.56)} M${n1(w * 0.4)} ${n1(-h * 0.46)} L${n1(w * 0.4)} ${n1(h * 0.76)}`, 0.9, 'l', 0.8)],
  }));
const pampille = (e: Etabli, x: number, y: number, h: number, m: string) => cris(e, x, y + h, 2.6, h, m);
const gland = (e: Etabli, x: number, y: number, m: string, m2 = 'gold') => {
  S(e, `M${x - 3} ${y + 3} L${x + 3} ${y + 3} L${x + 4.4} ${y + 14} L${x - 4.4} ${y + 14} Z`, m, { d: 1.4, lw: 1.6 }).l(`M${x - 1.4} ${y + 6} L${x - 1.8} ${y + 13} M${x + 1.4} ${y + 6} L${x + 1.8} ${y + 13}`, 0.9);
  clou(e, x, y + 1.6, 3, m2);
};
const touffe = (e: Etabli, m: string, y = -8, w = 9) => S(e, `M${-w} ${y - 3} L${-w - 2} ${y + 4} L${-w + 3} ${y + 2.6} L${-w + 3} ${y + 7.6} L-2 ${y + 3.6} L0 ${y + 8.6} L2.6 ${y + 3.6} L${w - 3} ${y + 7.6} L${w - 3} ${y + 2.6} L${w + 2} ${y + 4} L${w} ${y - 3} C3 ${y - 6} -3 ${y - 6} ${-w} ${y - 3} Z`, m, { d: 1.6, lw: 1.7 });
/** Poteau sculpté : un visage par étage. */
const totem = (e: Etabli, m: string, trait: string, oeil: string, n = 1) => {
  S(e, 'M-8 -12 C-3 -14 3 -14 8 -12 L9 15 C3 17.4 -3 17.4 -9 15 Z', m, { d: 3, lw: 2.1 });
  const h = 26 / n;
  for (let i = 0; i < n; i++) {
    const y = -10 + i * h;
    e.l(`M-6.4 ${n1(y + h * 0.18)} L-1.4 ${n1(y + h * 0.3)} M6.4 ${n1(y + h * 0.18)} L1.4 ${n1(y + h * 0.3)}`, 1.8, 'ink');
    e.l(`M-4 ${n1(y + h * 0.38)} L-3.4 ${n1(y + h * 0.4)} M4 ${n1(y + h * 0.38)} L3.4 ${n1(y + h * 0.4)}`, 2.6, oeil + '.b');
    S(e, `M-5 ${n1(y + h * 0.62)} L5 ${n1(y + h * 0.62)} L4 ${n1(y + h * 0.84)} L-4 ${n1(y + h * 0.84)} Z`, '#2A1210', { d: 0, lw: 1.3, wo: 0 });
    e.l(`M-2.4 ${n1(y + h * 0.63)} L-2.4 ${n1(y + h * 0.8)} M0 ${n1(y + h * 0.63)} L0 ${n1(y + h * 0.8)} M2.4 ${n1(y + h * 0.63)} L2.4 ${n1(y + h * 0.8)}`, 1.1, trait + '.l');
    if (i) e.l(`M-8.4 ${n1(y - 0.6)} L8.4 ${n1(y - 0.6)}`, 1.6, 'ink');
  }
};
const lame = (e: Etabli, rot: number, m: string, m2: string, L = 17) => e.at(0, 0, rot, 1, 1, (g) => {
  S(g, `M-2.4 6 L-2.4 ${-L + 5} L0 ${-L} L2.4 ${-L + 5} L2.4 6 Z`, m, { d: 1.2, lw: 1.7, over: [ov(`M-2.4 6 L-2.4 ${-L + 5} L0 ${-L} L0 6 Z`, 'l', 0.6)] });
  S(g, 'M-6 5 L6 5 L6 8 L-6 8 Z M-1.7 8 L1.7 8 L1.7 14 L-1.7 14 Z', m2, { d: 0.9, lw: 1.5 });
});
const hache = (e: Etabli, m: string, manche: string, double = false) => {
  S(e, 'M-1.8 -14 L1.8 -14 L1.8 17 L-1.8 17 Z', manche, { d: 1, lw: 1.7 });
  const F = 'M1.6 -11 C7 -10 11 -13 13 -16 C16.6 -8 16.6 0 13 7 C11 4 7 1 1.6 0 Z';
  for (const s of double ? [-1, 1] : [1]) e.at(0, 0, 0, s, 1, (g) => S(g, F, m, { d: 2, rim: 1.2, lw: 1.9, over: [ovl('M12 -13 C14.4 -7 14.4 -1 12 4.6', 1.6, 'l', 0.9)] }));
  if (!double) S(e, 'M-1.6 -9.6 L-6.4 -8 L-6.4 -2.6 L-1.6 -1 Z', m, { d: 1.2, lw: 1.6 });
};
const spirale = (r: number, tours = 1.7, sens = 1): string => {
  const P: Pt[] = Array.from({ length: 34 }, (_, i) => { const t = i / 33; const a = sens * t * tours * 6.283; return [n1(Math.cos(a) * r * t), n1(Math.sin(a) * r * t)]; });
  return poly(P, false);
};
const eclipseP = (e: Etabli, r = 12) => {
  S(e, etoileD(14, r + 2.6, r - 0.6), 'T', { d: 1.6 });
  S(e, rond(0, 0, r - 2.6), 'C', { d: 1.6, lw: 1.5, wo: 0.3 });
};

/* ================= Les pièces ================= */
export const AMULETTES: Record<string, Amulette> = {
  /* ---------- gladiateur : sceaux et médailles ---------- */
  sceau_duelliste: { col: ['cuir', 'C'], pal: propre('#B23A2E', 'steel', 'brass', 'leather', 'cloth'), g: (e) => { S(e, CIRE, 'M', { d: 2.8 }); e.at(0, 0.4, 0, 0.92, 0.92, (g) => { lame(g, 38, 'T', 'A', 15); lame(g, -38, 'T', 'A', 15); }); bel(e, 'A'); } },
  glad_amulet_v1_com: { col: ['ruban', 'A', 'C'], g: (e) => { S(e, 'M-9 -10.6 L-1 -13 L8 -11 L13 -3 L11.4 7 L4 13.4 L-6 12 L-13 4 L-12.4 -5 Z', 'M', { d: 2.8 }); e.l('M-10 -1 L-7 0.6 M9 0 L10.6 3 M-2 -10 L1 -8.6 M-1 10 L2 11', 1.4); S(e, rond(0, 0.4, 5.6), 'M*0.84', { d: 2, lw: 1.7 }); clou(e, 0, 0.4, 2.4, 'T'); for (const [x, y] of [[-7.6, -6], [7, -6.4], [-7, 7.4], [6.6, 7.4]]) clou(e, x, y, 1.6, 'T'); bel(e); } },
  glad_amulet_t2: { col: ['cuir', 'F'], g: (e) => { e.l('M-9 9 L-10 17 M0 12 L0 19 M9 9 L10 17', 2.6, 'ink').l('M-9 9 L-10 17 M0 12 L0 19 M9 9 L10 17', 1.2, 'F.b'); for (const [x, y] of [[-10, 18], [0, 20.4], [10, 18]]) clou(e, x, y, 2.5, 'iron'); disque(e, 'A', 'M'); sigle(e, 'trident', 0, 1.4, 0.72, 'T'); bel(e); } },
  glad_amulet_v2_unc: { col: ['ruban', 'A', 'T'], g: (e) => { S(e, ECU, 'T', { d: 2.4 }); e.at(0, 0.4, 0, 0.78, 0.78, (g) => S(g, ECU, 'A', { d: 1.6, lw: 1.6, wo: 0.4 })); sigle(e, 'croix', 0, -0.6, 0.62, 'T'); bel(e); } },
  sceau_bastion: { col: ['maillons', 'iron'], pal: propre('#9AA3AD', 'brass', 'gemB', 'darkiron', 'cloth'), g: (e) => { S(e, 'M-12 -11 L-7.6 -11 L-7.6 -7.6 L-2.4 -7.6 L-2.4 -11 L2.4 -11 L2.4 -7.6 L7.6 -7.6 L7.6 -11 L12 -11 L12 -2 L10 0 L10 14 L-10 14 L-10 0 L-12 -2 Z', 'M', { d: 3, lw: 2.1 }); e.l('M-10 -1.6 L10 -1.6 M-6 2 L-6 5 M7 6 L7 9 M-8 9 L-5 9 M4 1.6 L8 1.6', 1.2); S(e, 'M-4.4 14 L-4.4 6.4 C-4.4 1.6 4.4 1.6 4.4 6.4 L4.4 14 Z', '#241A1C', { d: 0, lw: 1.5, wo: 0 }); e.l('M-2 5 L-2 14 M2 5 L2 14 M-4.4 9 L4.4 9', 1.1, 'T.b'); bel(e); } },
  glad_amulet_v3_rar: { col: ['ruban', '#5FA8CF', 'white'], g: (e) => { S(e, etoileD(8, 15, 8.4), 'M', { d: 2.2 }); S(e, rond(0, 0, 7.6), 'T', { d: 1.4, lw: 1.6 }); gemme(e, 0, 0, 5, 6, 'A'); bel(e); } },
  glad_amulet_t4: { col: ['plaques', 'M', 'T'], g: (e) => { disque(e, 'C', 'T', 13.6); S(e, 'M-11 -3 C-11 -14 11 -14 11 -3 L8 -3 C7 -8.6 -7 -8.6 -8 -3 Z', 'A', { d: 1.6, lw: 1.6 }).l('M-7.6 -9 L-6 -5.4 M-3 -11 L-2.4 -7 M3 -11 L2.4 -7 M7.6 -9 L6 -5.4', 1.1); S(e, 'M-6 1 L6 1 L5.4 8 L0 11 L-5.4 8 Z', '#1E1414', { d: 0, lw: 1.2, wo: 0 }); S(e, 'M-7.4 2.4 C-8.4 -7.6 8.4 -7.6 7.4 2.4 L3 1 L0 2.6 L-3 1 Z', 'T', { d: 1.6, lw: 1.6 }); for (const s of [-1, 1]) S(e, `M${s * 7.4} 1.6 L${s * 7} 7.4 L${s * 2.4} 11 L${s * 2.2} 6 L${s * 4.4} 2.6 Z`, 'T', { d: 1, lw: 1.5 }); e.l('M-3.4 4.4 L-2 4.8 M3.4 4.4 L2 4.8', 1.5, 'white.b'); bel(e); } },
  glad_amulet_t5: { col: ['soie', 'A', 'T'], g: (e) => { laurier(e, 0, 1, 13.6, 'T', 6); disque(e, 'A', 'M', 10.4); sigle(e, 'aigle', 0, 0.6, 0.56, 'T'); bel(e); } },
  glad_amulet_v4_epi: { col: ['chaine', 'T'], s: 0.74, g: (e) => { for (const s of [-1, 1]) aile(e, s * 3, 6, s * 8, 0.62, 'F', s as 1 | -1); S(e, GOUTTE, 'M', { d: 2 }); e.at(0, 2.4, 0, 1, 1, (g) => gemme(g, 0, 0, 6.2, 8.4, 'A')); bel(e); } },
  glad_amulet_v4b_epi: { col: ['ruban', 'M', 'T'], g: (e) => { S(e, etoileD(16, 14.6, 11), 'T', { d: 1.8 }); S(e, rond(0, 0, 9.4), 'M', { d: 1.6, lw: 1.6 }); sigle(e, 'croix', 0, 0, 0.86, 'T'); gemme(e, 0, 0, 2.6, 3.2, 'A'); bel(e); } },
  glad_amulet_t6: { col: ['plaques', 'M', 'T'], s: 0.74, g: (e) => { laurier(e, 0, 1.4, 15, 'M', 7); lion(e, 0, 0, 0.98, 'M'); gemme(e, 0, 14.6, 3.4, 4.2, 'A'); bel(e, 'M'); } },
  glad_amulet_v5_leg: { col: ['plaques', 'M', 'T'], s: 0.76, g: (e) => { soleil(e, 0, 0, 16.4, 'M', 'A', 14); grenetis(e, 'T', 6.6, 8, 1.1); bel(e); } },
  medaillon_olympe: { col: ['plaques', 'M', 'T'], s: 0.76, pal: propre('gold', 'white', 'gemB', '#3F7FC4', 'white'), g: (e) => { laurier(e, 0, 1.4, 15.4, 'M', 7); disque(e, 'C', 'M', 11.4); S(e, 'M-8 3 C-9 -1 -5 -3 -3.4 -1.6 C-2.6 -5 3 -5 3.6 -2 C6.6 -3 9 0 7.6 3 Z', 'white', { d: 1.4, lw: 1.5 }); eclair(e, 0.6, 3, 8, 0.62, 'gemY'); bel(e, 'M'); } },

  /* ---------- berserker : griffes, totems et cœurs ---------- */
  medaillon_sang: { col: ['maillons', 'iron'], pal: propre('darkiron', 'iron', 'gemR', '#4A1414', 'bone'), g: (e) => { S(e, etoileD(8, 14.6, 10.6), 'M', { d: 2 }); S(e, rond(0, 0, 9), 'C', { d: 1.4, lw: 1.5, wo: 0.3 }); S(e, 'M0 -9.6 C3 -4 6.4 -0.6 6.4 3 C6.4 7 3.4 9 0 9 C-3.4 9 -6.4 7 -6.4 3 C-6.4 -0.6 -3 -4 0 -9.6 Z', 'A', { d: 1.8, lw: 1.6, over: [ov('M-3.4 1 C-3.4 -2 -1 -4.6 0 -6.4 C-0.4 -3 -1.4 0 -1.6 4 C-2.8 3.6 -3.4 2.4 -3.4 1 Z', 'l', 0.9)] }); for (const [x, y, r] of [[-5, 15.6, 2], [0, 19, 2.6], [5, 15.6, 2]]) S(e, `M${x} ${y - r * 2} C${x + r} ${y - r * 0.4} ${x + r} ${y + r} ${x} ${y + r} C${x - r} ${y + r} ${x - r} ${y - r * 0.4} ${x} ${y - r * 2} Z`, 'A', { d: 0.8, lw: 1.4 }); bel(e); } },
  bers_amulet_t1: { col: ['cuir', 'darkLeather'], pal: propre('leather', 'bone', 'gemY', 'darkLeather', 'fur'), g: (e) => { for (const s of [-1, 1]) plume(e, s * 6, 10, s * 150, 15, '#8E2A22'); totem(e, 'M', 'T', 'A', 1); touffe(e, 'F', -11, 8); bel(e, 'brass'); } },
  bers_amulet_v1_com: { col: ['cuir', 'C'], g: (e) => { griffeP(e, 'T'); touffe(e, 'F', -5, 8); coiffe(e, 'M'); bel(e, 'M'); } },
  bers_amulet_v2_unc: { col: ['crocs', 'C', 'bone'], g: (e) => { for (const [x, r] of [[-7, 16], [7, -16], [0, 0]]) e.at(x, 2, r, 0.72, 0.86, (g) => griffeP(g, 'T')); touffe(e, 'F', -6, 10); tete(e, 0, -5, 0.62, 'M', 'loup', 'A'); bel(e); } },
  totem_rage: { col: ['perles', 'darkLeather', '#B4232C'], s: 0.74, pal: propre('#A9281F', 'bone', 'gemY', 'darkLeather', 'fur'), g: (e) => { for (const s of [-1, 1]) corne(e, s * 6, -7, s * 34, 0.42, 'T', s as 1 | -1); totem(e, 'M', 'T', 'A', 2); S(e, 'M-8.6 -12 C-3 -15 3 -15 8.6 -12 L8.4 -8.6 C3 -11 -3 -11 -8.4 -8.6 Z', 'brass', { d: 1, lw: 1.6 }); bel(e, 'brass'); } },
  coeur_furie: { col: ['maillons', 'darkiron'], s: 0.74, pal: propre('#C22A2A', 'darkiron', 'fire', '#5C1414', 'bone'), g: (e) => { flamme(e, 0, -5, 0.4, 'fire', 'gemY'); S(e, COEUR, 'M', { d: 3, over: [ov(COEUR_L, 'l', 0.9)] }); cordon(e, 'M-13.6 0 C-5 5 5 -4 13.6 1', 2, 'T'); for (const [x, y, r] of [[-8, 2.4, 200], [-1, 0.4, 20], [6, -1.6, 190]]) e.at(x, y, r, 1, 1, (g) => S(g, 'M-1.6 1 L0 -5 L1.6 1 Z', 'T', { d: 0.4, lw: 1.3 })); bel(e); } },
  bers_amulet_v3_rar: { col: ['maillons', 'iron'], g: (e) => { griffeP(e, 'M', [ov('M-8 6 C-6 12 -1 16 4.6 19 C1.6 13 1.4 8 2.4 4 Z', 'b', 1, 'A')]); S(e, 'M-12 -13 L12 -13 L13 -5 L-13 -5 Z', 'T', { d: 2.2, lw: 2 }); e.l('M-7 -13 L-7.4 -5 M7 -13 L7.4 -5', 1.3); clou(e, 0, -9, 2, 'M'); bel(e); } },
  bers_amulet_v4_epi: { col: ['chaine', 'T'], s: 0.74, g: (e) => { griffeP(e, 'M', [ovl('M-8 -2 C-5 0 -1 0 2 -3 M-8.6 4 C-5 6 -1 6 1.6 2.6 M-7.4 10 C-4 11.6 -1 11 1.4 8', 1.4, 's', 0.9)]); coiffe(e, 'T', 9); for (const s of [-1, 1]) S(e, `M${s * 5} -10 C${s * 9} -11 ${s * 12} -15 ${s * 11} -20 C${s * 16} -15 ${s * 15} -7 ${s * 8} -5 Z`, 'bone', { d: 1.2, lw: 1.6 }); sigle(e, 'oeil', 0, -8, 0.44, 'T', 'A'); bel(e); } },
  coeur_titan: { col: ['maillons', 'iron'], s: 0.8, pal: propre('#8D98A6', 'copper', 'fire', 'darkiron', 'bone'), g: (e) => { S(e, COEUR, 'M', { d: 3.2, lw: 2.2, over: [ov('M0 -7 L14.6 -14 L16 16 L0 16 Z', 's', 0.5)] }); e.l('M0 -6.6 L-1 0 L1 6 L0 15 M-14 -3 L-1 0 M1 6 L10.4 6', 1.5, 'ink'); e.ll('M-6 -11 L-3 -5 L-6.4 -1 L-3 4', 1.6, 'A.l'); for (const [x, y] of [[-10.6, -7], [10.6, -7], [-8, 3], [8, 1], [4, 9]]) clou(e, x, y, 1.5, 'T'); S(e, 'M4 -11 L9 -14 L11 -10 L6.4 -7 Z', 'T', { d: 1, lw: 1.5 }); bel(e); } },
  bers_amulet_v4b_epi: { col: ['maillons', 'darkiron'], s: 0.74, g: (e) => { griffeP(e, 'M', [ov('M-6 11 C-3 15 1 17.6 4.6 19 C2 15 1.4 12 1.4 9 Z', 'b', 1, 'A')]); e.ll('M-3 -4 L-5 1 L-2 4 L-5 9 M-2 4 L2 1', 1.4, 'A.b'); S(e, 'M-9 -5 L-11 -11 L-5 -9.4 L-3 -15 L1 -10 L6 -14 L6.6 -9 L11 -9 L8.6 -4 C3 -2 -3 -2 -9 -5 Z', 'T', { d: 1.6, lw: 1.8 }); bel(e, 'iron'); } },
  bers_amulet_t6: { col: ['crocs', 'darkLeather', 'bone'], s: 0.8, g: (e) => { hache(e, 'T', 'wood', true); crane(e, 0, 1, 0.94, 'bone', 'gemR.b'); bel(e, 'T'); } },
  bers_amulet_v5_leg: { col: ['chaine', 'T'], s: 0.8, g: (e) => { flamme(e, -7, 10, 0.5, 'A', 'F'); flamme(e, 8, 9, 0.46, 'A', 'F'); griffeP(e, 'M', [ov('M-8 6 C-6 12 -1 16 4.6 19 C1.6 13 1.4 8 2.4 4 Z', 'b', 1, 'A')]); coiffe(e, 'T', 9); gemme(e, 0, -8.4, 3, 3.8, 'A'); bel(e); } },
  bers_amulet_t7: { col: ['maillons', 'darkiron'], s: 0.82, g: (e) => { for (const [x, y, r] of [[-11, 4, -28], [11, 4, 28], [-6, 11, -14], [6, 11, 14]]) cris(e, x, y, 2.8, 9, 'A', r + 180); tete(e, 0, -2, 1.08, 'M', 'loup', 'A'); runes(e, 0, -7, -7, 1, 0.56, 'A.l', 2); bel(e); } },

  /* ---------- rôdeur : plumes et talismans ---------- */
  pendentif_jade: { col: ['soie', '#B4232C', 'gold'], pal: propre('jade', 'gold', 'gemG', '#B4232C', 'white'), g: (e) => { gland(e, 0, 11, 'C', 'T'); S(e, `${rond(0, 0, 12.6)} ${rond(0, 0, 4.6)}`, 'M', { d: 2.6, rule: 'evenodd', over: [ovl('M-8 -5 C-6 -8 -2 -10 2 -9.6', 2, 'l', 0.8)] }); e.l('M-8.6 3 C-6 7 -2 9 2 8.6 M6 -6 C8 -4 9 -1 8.6 2', 1.2); S(e, 'M-3 -15 L3 -15 L2.4 -5 L-2.4 -5 Z', 'C', { d: 1, lw: 1.6 }); } },
  rod_amulet_v1_com: { col: ['perles', 'C', 'wood'], g: (e) => { for (const s of [-1, 1]) plume(e, s * 5, 9, s * 162, 15, s < 0 ? '#7A6A52' : 'A'); disque(e, 'wood', 'M', 11.4); sigle(e, 'oeil', 0, 0, 0.6, 'T', 'A'); bel(e); } },
  rod_amulet_t2: { col: ['cuir', 'C'], g: (e) => { plume(e, -5, -8, 194, 27, 'M'); feuille(e, 5, -8, 160, 1.06, 'A'); S(e, 'M-4 2 C-4 9 4 9 4 2 Z', '#C9964E', { d: 1.4, lw: 1.6 }); S(e, 'M-5.4 2.6 C-5.4 -2.6 5.4 -2.6 5.4 2.6 C2 4 -2 4 -5.4 2.6 Z', 'C', { d: 1, lw: 1.6 }); coiffe(e, 'brass', 5.6); bel(e, 'brass'); } },
  rod_amulet_v2_unc: { col: ['chaine', 'T'], g: (e) => { for (const s of [-1, 1]) feuille(e, s * 3, 12, s * 34, 1.5, 'M'); gemme(e, 0, 0, 7.4, 11, 'A'); coiffe(e, 'T', 5.4); bel(e); } },
  plume_vent: { col: ['chaine', 'silver'], s: 0.74, pal: propre('plumeW', 'silver', 'gemB', '#8FC4DE', 'white'), g: (e) => { e.at(0, -9, 186, 1.5, 1, (g) => plume(g, 0, 0, 0, 31, 'M')); const d = 'M-13 4 C-6 -2 4 8 11 1 C14 -3 9 -7 7 -3 M-11 11 C-5 7 2 14 8 10'; e.ll(d, 1.8, 'C.b'); coiffe(e, 'T', 5); gemme(e, 0, -8.4, 2.4, 3.2, 'A'); bel(e); } },
  rod_amulet_v3_rar: { col: ['chaine', 'T'], g: (e) => { touffe(e, 'F', -9, 11); S(e, poly(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return [Math.sin(a) * 13, -Math.cos(a) * 13] as Pt; })), 'T', { d: 2 }); S(e, poly(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return [Math.sin(a) * 10, -Math.cos(a) * 10] as Pt; })), '#5FA8CF', { d: 1.4, lw: 1.5, wo: 0.3 }); flocon(e, 0, 0, 0.92, 'white.l'); bel(e); } },
  rod_amulet_t4: { col: ['cuir', 'C'], s: 0.74, g: (e) => { for (const [x, r, m] of [[-4, 200, 'M'], [4, 160, 'F']] as const) { plume(e, x, -8, r, 27, m); e.at(x, -8, r, 0.75, 0.75, (g) => g.l('M-5 -12 L4 -10 M-6 -19 L4 -17 M-5.4 -26 L2.6 -24', 2, m === 'M' ? 'C.b' : 'M.b')); } croc(e, 0, -4, 0, 6, 15, 'T'); coiffe(e, 'T', 7); clou(e, 0, -8.4, 2, 'A'); bel(e); } },
  rod_amulet_t5: { col: ['crocs', 'C', 'bone'], s: 0.74, g: (e) => { plume(e, 6, -7, 156, 25, 'A'); plume(e, -6, -7, 204, 25, 'M'); crocP(e, 'bone'); touffe(e, 'F', -6, 9); clou(e, -4, -11, 2, 'jade'); clou(e, 4, -11, 2, 'jade'); clou(e, 0, -11.6, 2.4, 'A'); bel(e, 'iron'); } },
  rod_amulet_v4_epi: { col: ['chaine', 'T'], s: 0.76, g: (e) => { e.at(0, 0, 90, 1, 1, (g) => S(g, luneD(15, 0.42), 'T', { d: 2 })); tete(e, 0, -1, 0.94, 'F', 'loup', 'A'); gemme(e, 0, 15, 2.8, 3.6, 'gemG'); bel(e); } },
  rod_amulet_v4b_epi: { col: ['chaine', 'M'], s: 0.8, g: (e) => { e.at(0, -1, 0, 1.24, 1.24, (g) => sigle(g, 'aigle', 0, 0, 1, 'M')); gemme(e, 0, 0, 4, 5.4, 'A'); bel(e, 'T'); } },
  rod_amulet_t6: { col: ['cuir', 'C'], s: 0.8, g: (e) => { plume(e, -5, 6, 200, 17, 'plumeW'); plume(e, 5, 6, 160, 17, 'plumeW'); sigle(e, 'cerf', 0, 1, 0.98, 'M*1.5', 'A'); gemme(e, 0, -1, 2.2, 3, 'A'); bel(e); } },
  rod_amulet_v5_leg: { col: ['chaine', 'T'], s: 0.8, g: (e) => { for (const [d, c] of [['M-9 6 C-14 12 -8 16 -11 22', 'gemG'], ['M0 8 C-4 14 4 18 0 24', 'gemB'], ['M9 6 C14 12 8 16 11 22', 'gemP']]) cordon(e, d, 3, c); S(e, etoileD(4, 16, 5), 'T', { d: 2 }); e.at(0, 0, 45, 1, 1, (g) => S(g, etoileD(4, 11.4, 4.6), 'M', { d: 1.6 })); gemme(e, 0, 0, 4, 5, 'A'); bel(e); } },
  rod_amulet_t7: { col: ['perles', 'T', 'white'], s: 0.8, g: (e) => { e.at(0, -2, 90, 1, 1, (g) => S(g, luneD(15, 0.5), 'T', { d: 2.2 })); e.l('M-13 -5 L13 -5', 2.4, 'ink').l('M-13 -5 L13 -5', 0.9, 'white.b'); plume(e, 0, -10, 180, 29, 'plumeW'); S(e, 'M0 25 L-4 15 L0 17 L4 15 Z', 'silver', { d: 0.9, lw: 1.5 }); gemme(e, 0, -7.6, 3, 4, 'A'); bel(e); } },

  /* ---------- arcaniste : prismes et cristaux ---------- */
  oeil_phoenix: { col: ['chaine', 'gold'], s: 0.76, pal: propre('gold', '#E86A2A', 'fire', '#8E1F1A', 'gemY'), g: (e) => { for (const [x, r, m] of [[-9, -52, 'T'], [9, 52, 'T'], [-5, -24, 'gemY'], [5, 24, 'gemY'], [0, 0, 'T']] as const) plume(e, x, -1, r, 19, m); for (const [x, r] of [[-6, 200], [0, 180], [6, 160]]) plume(e, x, 5, r, 15, 'C*1.3'); e.at(0, 1, 0, 0.9, 0.9, (g) => sigle(g, 'oeil', 0, 0, 1, 'M', 'A')); } },
  prisme_boreal: { col: ['chaine', 'silver'], pal: propre('frostCrystal', 'silver', 'ice', '#5FA8CF', 'white'), g: (e) => { cris(e, 0, 2, 8, 16, 'M'); for (const s of [-1, 1]) S(e, `M${s * 2} -12 L${s * 9} -9 C${s * 12} -3 ${s * 11} 3 ${s * 7} 7 C${s * 8} 1 ${s * 7} -4 ${s * 3} -7 Z`, 'T', { d: 1.2, lw: 1.7 }); S(e, 'M-5 -14 L5 -14 L4 -8 L-4 -8 Z', 'T', { d: 1, lw: 1.6 }); bel(e); } },
  arca_amulet_t1: { col: ['cuir', 'C'], g: (e) => { S(e, 'M-1 -12 L6 -9 L8 0 L5 10 L-1 15 L-7 8 L-8 -4 Z', '#7FB2D4', { d: 2.4, over: [ov('M-1 -12 L-8 -4 L-7 8 L-3 3 L-2 -5 Z', 'l', 0.7), ovl('M-2 -5 L6 -9 M-3 3 L5 10 M-2 -5 L-3 3', 0.9, 'l', 0.9)] }); const d = 'M-8 -5 L7 -1 M8 -6 L-7 1 M-7 5 L7 3'; e.l(d, 3.4, 'ink').l(d, 1.6, 'C.b'); bel(e, 'C'); } },
  arca_amulet_v1_com: { col: ['cuir', 'C'], g: (e) => { plume(e, 5, -2, 26, 26, 'F'); S(e, 'M-5 -8 L5 -8 L5 -4.6 C13 -3 13 14 9 14.6 L-9 14.6 C-13 14 -13 -3 -5 -4.6 Z', '#B9D3DE', { d: 2.6, over: [ov('M-14 3 C-6 1 6 5 14 2 L14 18 L-14 18 Z', 'b', 1, 'A'), ov('M-8.6 -1 C-9.6 3 -9.4 8 -8 11 C-7 8 -6.6 2 -6 -2 Z', 'l', 0.7)] }); S(e, 'M-6.4 -11.6 L6.4 -11.6 L6.4 -7.6 L-6.4 -7.6 Z', 'T', { d: 1, lw: 1.7 }); bel(e); } },
  arca_amulet_v2_unc: { col: ['chaine', 'T'], g: (e) => { S(e, LOSANGE, 'A', { d: 2, over: [ov('M0 -15 L-12.6 0 L-3 -2 Z', 'l', 0.8), ov('M0 15 L12.6 0 L4 -2 Z', 's', 0.7), ovl('M-12.6 0 L-3 -2 L4 -2 L12.6 0 M-3 -2 L0 -15 L4 -2 L0 15 Z', 0.9, 'l', 0.9)] }); for (const [x, y, r] of [[-12, 0, 0], [12, 0, 180], [0, 14.6, -90]]) e.at(x, y, r, 1, 1, (g) => S(g, 'M-3 -3.6 L4.4 0 L-3 3.6 Z', 'T', { d: 0.8, lw: 1.5 })); S(e, 'M-5.4 -12 L0 -17 L5.4 -12 L0 -7 Z', 'T', { d: 1, lw: 1.6 }); } },
  cristal_mana: { col: ['chaine', 'silver'], s: 0.76, pal: propre('#4FA8E8', 'silver', 'gemB', '#1F3E73', 'white'), g: (e) => { S(e, 'M0 16 L-13 2 L-14 -6 L-8 -12 L0 -7 L8 -12 L14 -6 L13 2 Z', 'M', { d: 2.8, over: [ov('M-14 -6 L-8 -12 L0 -7 L-5 0 L-13 2 Z', 'l', 0.8), ov('M0 16 L-5 0 L5 0 Z', 'l', 0.4), ovl('M-13 2 L-5 0 L0 -7 L5 0 L13 2 M-5 0 L5 0 M-5 0 L0 16 L5 0', 1, 'l', 1)] }); cris(e, -16, 11, 2.2, 5, 'M', 24); cris(e, 16, 11, 2.2, 5, 'M', -24); cris(e, 0, 23, 2.2, 5, 'M'); bel(e); } },
  arca_amulet_v3_rar: { col: ['chaine', 'T'], g: (e) => { cris(e, -7, 3, 4, 10, 'M', 26); cris(e, 7, 3, 4, 10, 'M', -26); cris(e, 0, 5, 5.4, 14, 'M*1.14'); S(e, 'M-11 -9 C-6 -14 6 -14 11 -9 L8 -4 L4 -6.4 L0 -3 L-4 -6.4 L-8 -4 Z', 'T', { d: 1.6, lw: 1.8 }); bel(e); } },
  arca_amulet_t4: { col: ['soie', 'C', 'T'], s: 0.74, g: (e) => { S(e, etoileD(4, 17, 6.4), 'T', { d: 2 }); e.at(0, 0, 45, 1, 1, (g) => S(g, etoileD(4, 12.4, 6), 'T*0.86', { d: 1.6 })); S(e, rond(0, 0, 8), 'C', { d: 1.4, lw: 1.6 }); cris(e, 0, 0, 4.4, 7.4, 'A'); } },
  arca_amulet_t5: { col: ['chaine', 'T'], s: 0.76, g: (e) => { S(e, rond(0, 0, 14.4), 'M', { d: 2 }); sigle(e, 'zodiaque', 0, 0, 1.06, 'T', 'A'); for (const [x, y] of [[-8, 14.6], [0, 17.4], [8, 14.6]]) pampille(e, x, y - 2, 3.4, 'A'); bel(e); } },
  arca_amulet_v4_epi: { col: ['chaine', 'T'], s: 0.78, g: (e) => { S(e, 'M0 -15 C10 -13 15 -5 14 4 C12 12 5 16 -2 15 C-12 13 -16 4 -13 -5 C-11 -11 -6 -15 0 -15 Z', 'C*1.2', { d: 2 }); sigle(e, 'orbite', 0, 1, 0.92, 'T', 'A'); for (const [x, y, r] of [[-7, -8, 1.8], [8, 9, 1.6], [6, -9, 1.3]]) etoile(e, x, y, r * 1.5, 'T'); bel(e); } },
  arca_amulet_v4b_epi: { col: ['chaine', 'T'], s: 0.78, g: (e) => { S(e, 'M0 -16 L15.4 11 L-15.4 11 Z', 'M', { d: 2.2, lw: 2.1 }); e.l('M0 -11 L11 8.4 L-11 8.4 Z', 1.3, 'T.l'); sigle(e, 'oeil', 0, 3, 0.62, 'T', 'A'); for (const x of [-9, 0, 9]) pampille(e, x, 10, x ? 3.4 : 4.6, 'A'); } },
  orbe_abysses: { col: ['maillons', 'darkiron'], s: 0.8, pal: propre('#1C2E4A', '#3E6A6E', 'gemB', '#0E1626', '#6FD0C4'), g: (e) => { S(e, rond(0, 2, 11.4), 'M', { d: 3, over: [ov('M-7 -3 C-5 -7 -1 -8.6 3 -8 C-1 -6 -4 -3 -5.4 1 C-7 0.6 -7.4 -1 -7 -3 Z', 'l', 0.9)] }); e.l('M-4 6 C0 9 6 7 7 2', 1.4, 'F.b').l('M1 1 L1.4 1.2 M-3 -1 L-2.8 -0.8 M5 -3 L5.2 -2.8', 2, 'F.l'); for (const [d, w] of [['M-2 -14 C-13 -12 -16 -2 -12 6 C-9 11 -4 9 -5 5', 4], ['M2 -14 C13 -12 16 -2 12 7 C9 13 3 13 2 8', 4], ['M0 -13 C-6 -8 5 -4 1 2', 3]] as const) cordon(e, d, w, 'T'); for (const [x, y] of [[-13.4, -3], [-12.4, 4], [13.4, -3], [12.4, 4]]) clou(e, x, y, 1.1, 'F'); bel(e, 'T'); } },
  arca_amulet_v5_leg: { col: ['plaques', 'M', 'T'], s: 0.8, g: (e) => { S(e, etoileD(12, 16, 10.4), 'M', { d: 2 }); S(e, rond(0, 0, 9), 'T', { d: 1.6, lw: 1.6 }); cris(e, 0, 1.4, 5.4, 11, 'A'); pampille(e, -8, 12, 4, 'A'); pampille(e, 8, 12, 4, 'A'); pampille(e, 0, 14, 5, 'A'); bel(e, 'M'); } },
  arca_amulet_t7: { col: ['perles', 'T', 'white'], s: 0.82, g: (e) => { cris(e, 0, 3, 5.6, 18, 'A'); e.at(0, 3, 0, 1.12, 1.12, (g) => sigle(g, 'infini', 0, 0, 1, 'T')); S(e, 'M-6 -15 C-3 -18 3 -18 6 -15 L4.6 -9 L0 -11 L-4.6 -9 Z', 'M', { d: 1.2, lw: 1.7 }); } },

  /* ---------- assassin : crocs et sceaux ---------- */
  talisman_vent: { col: ['soie', '#B4232C', 'gold'], s: 0.74, pal: propre('#EFE4C8', '#B4232C', 'gemB', '#2E3350', 'white'), g: (e) => { gland(e, 0, 13, 'T'); S(e, 'M-8.6 -13 L8.6 -13 L8.6 15 L-8.6 15 Z', 'M', { d: 2, lw: 2 }); S(e, 'M-8.6 -13 L8.6 -13 L8.6 -9.4 L-8.6 -9.4 Z', 'T', { d: 0.8, lw: 1.5 }); e.l('M-5 -4 C-1 -8 5 -5 4 -1 C3 2 -1 1 0 -2 M-6 3 C-2 1 2 6 6 3 M-5 9 C-1 7 1 11 5 9', 2, 'C.b'); bel(e, 'gold'); } },
  assa_amulet_t1: { col: ['cuir', 'C'], g: (e) => { S(e, 'M-3 -8 L4 -10 L8 8 L4 12 L6 15 L0 19 Z', 'iron', { d: 1.6, lw: 1.8, over: [ov('M4 -10 L8 8 L4 12 L3 0 Z', 'l', 0.6)] }); e.at(-3, 0, 10, 0.86, 0.86, (g) => crocP(g, 'F')); S(e, 'M-9 -11 L6 -13 L7 -6 L-8 -4 Z', 'M', { d: 1.3, lw: 1.7 }).l('M-6 -10.6 L-5 -5 M-1 -11.4 L0 -5.6 M4 -12 L4.6 -6.4', 1.1); bel(e, 'iron'); } },
  assa_amulet_v1_com: { col: ['cuir', 'C'], g: (e) => { S(e, `M-11.4 -9 L-9 -11.4 L9 -11.4 L11.4 -9 L11.4 9 L9 11.4 L-9 11.4 L-11.4 9 Z`, 'T', { d: 2.4 }); S(e, `${rond(0, -4, 4.6)} ${rond(0, -4, 1.8)}`, 'brass', { d: 1, lw: 1.6, rule: 'evenodd' }); S(e, 'M-1.5 0.4 L1.5 0.4 L1.5 9.4 L-1.5 9.4 Z M1.5 4 L5 4 L5 6 L1.5 6 Z M1.5 7.4 L4 7.4 L4 9.4 L1.5 9.4 Z', 'brass', { d: 0.6, lw: 1.4 }); bel(e); } },
  assa_amulet_t2: { col: ['chaine', 'T'], g: (e) => { e.at(0, 0, 200, 1, 1, (g) => S(g, luneD(14.4, 0.36), 'T', { d: 2 })); e.at(1, 0, 0, 0.94, 0.94, (g) => crocP(g, 'M*1.2')); coiffe(e, 'T', 7.4); clou(e, 0, -8.6, 2, 'A'); bel(e); } },
  assa_amulet_v2_unc: { col: ['soie', '#B4232C', 'gold'], g: (e) => { S(e, 'M-10 2 L10 2 L11.4 5 L11.4 15 L-11.4 15 L-11.4 5 Z', 'M', { d: 2.4, lw: 2 }); e.l('M-7 7 L-7 12 M-7 7 L-2 7 M-2 7 L-2 12 M2 7 L2 12 L7 12 M4.6 9.4 L7 9.4 L7 7', 1.5, 'M.l'); serpent(e, 'M-8 0 C-9 -7 0 -3 2 -7 C4 -11 -4 -13 -5 -9', 4.4, 'M*1.2', [7, -1.4, 110], 'gemR'); } },
  croc_ombre: { col: ['chaine', 'silver'], s: 0.74, pal: propre('#2E3350', 'silver', 'gemB', '#14162A', 'white'), g: (e) => { e.at(0, 0, 0, 1.12, 1.06, (g) => crocP(g, 'M')); etoile(e, 0, -0.6, 3, 'T'); etoile(e, 3, 7, 2.2, 'T'); S(e, 'M-9 -8 C-9 -15 9 -15 9 -8 L6 -4 L3 -7 L0 -3 L-3 -7 L-6 -4 Z', 'T', { d: 1.4, lw: 1.8 }); gemme(e, 0, -9.6, 2.4, 2.8, 'A'); bel(e); } },
  assa_amulet_v3_rar: { col: ['soie', 'A*0.7', 'C'], g: (e) => { sigle(e, 'oni', 0, 1, 1.12, 'M', 'A'); bel(e); } },
  assa_amulet_t4: { col: ['maillons', 'darkiron'], s: 0.74, g: (e) => { S(e, 'M3 -14 C-9 -16 -17 -6 -14 8 C-10 -2 -4 -7 6 -7 Z', 'T', { d: 2, lw: 2, over: [ovl('M-12.6 3 C-10 -5 -4 -10 3 -11', 1.4, 'l', 1)] }); cordon(e, 'M5 -14 C6 -2 6 8 3 18', 3, 'C*1.4'); crane(e, 1, 2, 0.74, 'bone', 'A.b'); bel(e); } },
  assa_amulet_t5: { col: ['chaine', 'T'], s: 0.76, g: (e) => { e.at(-5, 0, 12, 0.88, 0.96, (g) => crocP(g, 'C')); e.at(5, 0, -12, -0.88, 0.96, (g) => crocP(g, 'F')); disque(e, 'F', 'T', 8.4, [ov('M0 -10 L10 -10 L10 10 L0 10 Z', 'b', 1, 'C')]); clou(e, -2.4, 0, 1.5, 'C'); clou(e, 2.4, 0, 1.5, 'F'); bel(e); } },
  assa_amulet_v4_epi: { col: ['soie', 'A', 'T'], s: 0.76, g: (e) => { gland(e, -9, 5, 'A', 'T'); gland(e, 9, 5, 'A', 'T'); S(e, LOSANGE, 'M', { d: 2.2, lw: 2.1 }); e.l('M0 -11.6 L9.6 0 L0 11.6 L-9.6 0 Z', 1.2, 'T.b'); sigle(e, 'mon', 0, 0, 0.62, 'T'); bel(e); } },
  assa_amulet_v4b_epi: { col: ['perles', 'C', 'T'], s: 0.78, g: (e) => { e.at(0, -1, 0, 1.06, 1.06, (g) => sigle(g, 'lotus', 0, 0, 1, 'M', 'A')); S(e, 'M-9 8 C-3 11 3 11 9 8 C7 14 -7 14 -9 8 Z', 'C*1.4', { d: 1.2, lw: 1.6 }); pampille(e, 0, 12, 4.4, 'A'); bel(e); } },
  assa_amulet_t6: { col: ['chaine', 'T'], s: 0.8, g: (e) => { for (const s of [-1, 1]) e.at(s * 6.4, 6, s * -10, s * 0.62, 0.74, (g) => crocP(g, 'T')); eclipseP(e); S(e, 'M-5 -6 C1 -8 7 -4 7.4 2 C5 -2 0 -5 -5 -6 Z', 'A', { d: 0.6, lw: 1, wo: 0 }); bel(e); } },
  assa_amulet_v5_leg: { col: ['maillons', 'T'], s: 0.82, g: (e) => { for (const [x, y, s] of [[-10, 6, 0.4], [10, 6, 0.4], [0, -4, 0.42]]) flamme(e, x, y, s, 'gemP', '#E9C8FF'); sigle(e, 'oni', 0, 1.6, 1.16, 'M*1.24', 'A'); for (const s of [-1, 1]) S(e, `M${s * 5} -8 C${s * 10} -10 ${s * 12} -15 ${s * 10} -23 C${s * 18} -16 ${s * 17} -6 ${s * 10.6} -2.6 Z`, 'T', { d: 1.6, lw: 1.8 }); bel(e); } },
  assa_amulet_t7: { col: ['maillons', 'T'], s: 0.82, g: (e) => { for (const [x, y, r] of [[-13, -4, -70], [13, -4, 70], [-10, 8, -130], [10, 8, 130], [0, 13, 180]]) cris(e, x, y, 2.8, 7.4, 'A', r); S(e, rond(0, 0, 9.4, 11), 'C', { d: 2 }); S(e, 'M0 -9 C4.6 -3 4.6 3 0 9 C-4.6 3 -4.6 -3 0 -9 Z', 'A', { d: 1, lw: 1.4, wo: 0.3 }); S(e, 'M0 -6 C1.6 -2 1.6 2 0 6 C-1.6 2 -1.6 -2 0 -6 Z', '#0B0810', { d: 0, lw: 0.8, wo: 0 }); bel(e); } },

  /* ---------- toutes classes ---------- */
  croc_loup: { col: ['perles', 'leather', 'wood'], pal: propre('bone', 'leather', 'copper', 'darkLeather', 'fur'), g: (e) => { crocP(e, 'M'); S(e, 'M-7.6 -11 L7.6 -11 L7.4 -4.6 L-7.4 -4.6 Z', 'T', { d: 1.3, lw: 1.7 }).l('M-7 -9 L7 -7.6 M-7 -6.6 L7 -5.4', 1.1); bel(e, 'A'); } },
  u_coeur_colosse: { col: ['maillons', 'copper'], s: 0.84, pal: propre('copper', 'brass', 'fire', '#5A2A1A', 'iron'), g: (e) => { for (const [d, w] of [['M-6 -9 C-7 -15 -13 -14 -14 -19', 4.6], ['M5 -9 C6 -16 12 -14 12 -20', 4.6]] as const) cordon(e, d, w, 'T'); S(e, COEUR, 'M', { d: 3.2, lw: 2.2, over: [ov(COEUR_L, 'l', 0.7)] }); S(e, rond(0, 1, 6.6), 'T', { d: 1.4, lw: 1.7 }); S(e, rond(0, 1, 4.4), 'A', { d: 1, lw: 1.3, wo: 0.3 }); e.l('M-4.4 1 L4.4 1 M0 -3.4 L0 5.4', 1.4, 'ink'); for (const [x, y] of [[-10.4, -5], [10.4, -5], [-7, 6.4], [7, 6.4]]) clou(e, x, y, 1.5, 'F'); bel(e); } },
  u_sablier_fendu: { col: ['chaine', 'brass'], s: 0.8, pal: propre('brass', 'sunGold', 'ice', 'wood', 'white'), g: (e) => { S(e, 'M-8 -11 L8 -11 C8 -4 2 -2 2 1 C2 4 8 6 8 13 L-8 13 C-8 6 -2 4 -2 1 C-2 -2 -8 -4 -8 -11 Z', '#CFE4EC', { d: 1.6, over: [ov('M-6.4 -6 L6.4 -6 C5 -2 1 -1 1 1 L-1 1 C-1 -1 -5 -2 -6.4 -6 Z M-8 13 C-5 5 5 5 8 13 Z', 'b', 1, 'T')] }); e.l('M8 -7 L3 -4 L5 -1 L1 3 L4 6 L1 10', 1.5, 'ink'); for (const [x, y, r] of [[10, 7, 1.4], [12.4, 11, 1.2], [10.6, 15, 1.6], [13.6, 18, 1.2]]) clou(e, x, y, r, 'T'); S(e, 'M-11 -14.4 L11 -14.4 L11 -10 L-11 -10 Z M-11 12 L11 12 L11 16.4 L-11 16.4 Z', 'M', { d: 1.3, lw: 1.8 }); cordon(e, 'M-9.4 -10 L-9.4 12', 1.8, 'M'); bel(e, 'M'); } },
  u_cloche_felee: { col: ['maillons', 'brass'], s: 0.84, pal: propre('bronze', 'brass', 'fire', '#3A2018', 'iron'), g: (e) => {
    cordon(e, 'M0 8 L0.6 15', 2.2, 'F'); S(e, rond(0.8, 17.2, 3.8), 'F', { d: 1.3, lw: 1.8 });
    S(e, 'M-3.8 -11.4 C-10.4 -9.6 -9.2 0 -11.2 5.4 C-12.2 8.4 -14.6 9.8 -15.6 12.6 L15.6 12.6 C14.6 9.8 12.2 8.4 11.2 5.4 C9.2 0 10.4 -9.6 3.8 -11.4 Z', 'M', { d: 3.4, rim: 1.5, lw: 2.2, over: [ov('M-5 -8.6 C-8 -3 -7 3 -9.8 8.6 L-5.6 8.6 C-4.4 2 -5 -4 -2.4 -9.6 Z', 'l', 0.75)] });
    S(e, 'M-15.8 9.8 C-6 12 6 12 15.8 9.8 L16.8 13.6 C6 16.2 -6 16.2 -16.8 13.6 Z', 'T', { d: 1.4, lw: 1.8 });
    cordon(e, 'M-9.2 -2.4 C-4 -0.6 4 -0.6 9.2 -2.4', 1.5, 'T');
    const f = 'M6.6 15 L3.4 8.6 L7.4 4.4 L3 -0.6 L5.6 -6';
    e.l(f, 4, 'ink').l(f, 1.7, 'A.b').l(f, 0.6, 'A.l'); e.l('M3.4 8.6 L-0.6 6.6 M7.4 4.4 L10 3.4', 1.5, 'ink');
    bel(e);
  } },
  u_fiole_eternelle: { col: ['chaine', 'silver'], s: 0.84, pal: propre('jade', 'silver', '#9CE06A', '#1E4A3A', 'white'), g: (e) => { S(e, 'M-4 -9 L4 -9 L4 -5 C13 -2 13 15 0 16.4 C-13 15 -13 -2 -4 -5 Z', '#BFE3DA', { d: 2.4, over: [ov('M-14 3 C-6 0 4 6 14 2 L14 20 L-14 20 Z', 'b', 1, 'M'), ov('M-8 1 C-9 6 -7 11 -4 13 C-5.4 8 -5.4 3 -4.6 -1 Z', 'l', 0.8)] }); e.l('M3 8 L3.2 8.2 M-2 11 L-1.8 11.2 M5 5 L5.2 5.2', 2, 'A.l'); cordon(e, 'M-10.6 8 C-14 0 -9 -6 -4 -7 M10.6 8 C14 0 9 -6 4 -7', 1.8, 'T'); S(e, 'M-5.6 -12.6 L5.6 -12.6 L5 -7.6 L-5 -7.6 Z', 'T', { d: 1, lw: 1.7 }); feuille(e, -3, -13, -58, 0.62, 'A'); feuille(e, 3, -13, 58, 0.62, 'A'); clou(e, 0, 17.4, 2.2, 'T'); bel(e); } },
  u_oeil_cyclone: { col: ['chaine', 'silver'], s: 0.84, pal: propre('cobalt', 'silver', 'gemY', '#1F3458', 'white'), g: (e) => { S(e, poly(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; const r = i % 2 ? 11 : 16; return [Math.cos(a - 0.5) * r, Math.sin(a - 0.5) * r] as Pt; })), 'T', { d: 2 }); S(e, rond(0, 0, 10.4), 'C', { d: 1.6, lw: 1.7 }); e.ll(spirale(9.6, 1.6), 2.2, 'M.l').ll(spirale(9.6, 1.6, 1).replace(/-?\d+(?:\.\d+)?/g, (v) => String(-Number(v))), 2.2, 'white.b'); S(e, rond(0, 0, 3.2), 'A', { d: 0.9, lw: 1.4, wo: 0.3 }); bel(e); } },
};

/* ================= Ensembles à thème ================= */
export const THEMES_AMULETTES: Record<string, (age: number) => Amulette> = {
  bourreau: (a) => ({ col: ['maillons', a === 1 ? 'iron' : 'T'], s: 0.62 + a * 0.05, g: (e) => { hache(e, a === 1 ? 'iron' : a === 4 ? 'T' : 'silver', 'wood', a >= 3); if (a === 2) cordon(e, 'M-3 4 L3 7 M-3 8 L3 11', 1.6, 'A'); if (a >= 3) S(e, 'M-3.4 -5.4 L3.4 -5.4 L3.4 -1 L-3.4 -1 Z', a === 4 ? 'gold' : 'A', { d: 1, lw: 1.5 }); if (a === 4) crane(e, 0, -3, 0.62, 'bone', 'gemR.b'); bel(e, a === 1 ? 'iron' : 'T'); } }),
  titan: (a) => ({ col: ['maillons', a === 1 ? '#8A7F70' : 'M'], s: 0.64 + a * 0.05, g: (e) => { const m = a === 1 ? '#8A7F70' : a === 4 ? 'M*1.14' : 'M'; S(e, `${rond(0, 0, 12.4, 15)} ${rond(0, 0, 5.8, 8.4)}`, m, { d: 3, lw: 2.2, rule: 'evenodd' }); S(e, 'M4 -1.4 L8 1 L10 -2 L15 0.6 L14 4 L10 2 L8 5 L4 2.4 Z', '#1E1618', { d: 0, lw: 0.8, wo: 0 }); S(e, 'M-3.4 7 C-3.4 4.6 3.4 4.6 3.4 7 L3.4 21 L1 18.4 L-0.8 22.6 L-3.4 19 Z', m, { d: 1.8, lw: 1.9 }); e.l('M-11 -4 L-8 -4 M-11 4 L-8 5 M-7 -11 L-5 -9 M7 12 L5.6 9.6', 1.3); if (a === 2) for (const [x, y] of [[-10, -7], [-9.6, 8]]) clou(e, x, y, 1.7, 'T'); if (a >= 3) gemme(e, 0, 0.6, a === 4 ? 4.6 : 3.6, a === 4 ? 6 : 4.8, 'A'); if (a === 4) e.ll('M-10 -8 L-8 -2 L-11 3 M7 -11 L9.6 -6', 1.4, 'A.b'); } }),
  danse_lame: (a) => ({ col: a === 1 ? ['cuir', 'C'] : ['chaine', 'T'], s: 0.62 + a * 0.05, g: (e) => { if (a === 4) for (const s of [-1, 1]) aile(e, s * 3, 3, s * 10, 0.5, 'white', s as 1 | -1); if (a >= 2) S(e, `${rond(0, 0, 12.6)} ${rond(0, 0, 9)}`, 'T', { d: 1.2, lw: 1.7, rule: 'evenodd' }); if (a === 3) plume(e, 0, 7, 180, 17, 'A'); lame(e, 42, 'steel', a === 1 ? 'brass' : 'T'); lame(e, -42, 'steel', a === 1 ? 'brass' : 'T'); if (a >= 2) gemme(e, 0, 1, 3.2, 4.2, a === 4 ? 'A' : 'gemB'); bel(e, a === 1 ? 'brass' : 'T'); } }),
  tempete: (a) => ({ col: ['chaine', a === 1 ? 'iron' : 'T'], s: 0.62 + a * 0.05, g: (e) => { const m = a === 1 ? 'iron' : 'T'; if (a === 4) for (const s of [-1, 1]) aile(e, s * 2, -3, s * -4, 0.5, 'white', s as 1 | -1); cordon(e, 'M0 -12 L0 17', 2.6, m); if (a >= 2) cordon(e, 'M-9 11 L9 11', 2, m); S(e, 'M-15 -5 L-9 -8 L-9 -4 L7 -4 L7 -8.6 L16 -2 L7 4.6 L7 0 L-9 0 L-9 4 L-15 1 Z', a === 1 ? 'M' : a === 4 ? 'T' : 'M*1.2', { d: 1.8, lw: 2 }); if (a >= 2) e.at(0, 7, 0, 0.6, 0.6, (g) => S(g, eclairD, 'A', { d: 1.2, lw: 2.2 })); if (a >= 3) for (const [x, y] of [[-9, 11], [9, 11]]) clou(e, x, y, 2.2, 'A'); if (a === 4) gemme(e, 0, -2, 3.2, 4, 'A'); clou(e, 0, 17, 2.4, m); bel(e, m); } }),
  fleau: (a) => ({ col: ['chaine', a === 1 ? 'iron' : 'T'], s: 0.62 + a * 0.05, g: (e) => { const m = a === 1 ? '#9A6A4A' : a === 2 ? 'brass' : 'T'; const f = 'M-5 -8 C-10 -12 -4 -16 -8 -21 M4 -8 C9 -12 3 -15 7 -20'; e.l(f, 4.2, 'ink').l(f, 2.4, 'A.b'); if (a === 2) for (const s of [-1, 1]) cordon(e, `M${s * 10} 0 C${s * 18} -3 ${s * 18} 9 ${s * 8} 8.4`, 2, m); S(e, 'M-10.6 2 C-10.6 13 10.6 13 10.6 2 Z', m, { d: 2.4, lw: 2 }); S(e, 'M-11.6 -1 L11.6 -1 L11 3 L-11 3 Z', m, { d: 1.2, lw: 1.7 }); S(e, 'M-9 -1 C-8 -9 8 -9 9 -1 Z', m, { d: 1.8, lw: 1.9 }); e.l('M-4 -5 L-4 -3 M0 -6 L0 -3 M4 -5 L4 -3', 2, a >= 3 ? 'A.l' : 'ink'); if (a === 2) for (const x of [-5.4, 0, 5.4]) clou(e, x, 7 - Math.abs(x) * 0.12, 1.7, 'A'); S(e, 'M-5 11 L5 11 L7 15 L-7 15 Z', m, { d: 1, lw: 1.6 }); if (a >= 3) crane(e, 0, 5.4, 0.42, 'bone', 'A.b'); if (a === 4) for (const s of [-1, 1]) gemme(e, s * 11.4, 1, 2, 2.6, 'A'); bel(e, m); } }),
  lame_sort: (a) => ({ col: a === 1 ? ['cuir', 'C'] : ['chaine', a === 2 ? 'steel' : 'T'], s: 0.62 + a * 0.05, g: (e) => { if (a === 4) for (const [x, r] of [[-8, -30], [8, 30], [0, 0]]) cris(e, x, 13, 2.6, 8, 'A', r + 180); disque(e, 'M', a === 1 ? 'iron' : a === 2 ? 'steel' : 'T', 13.4, [ov('M0 -14 L-14 -14 L-14 14 L0 14 Z', 'b', 1, 'steel')]); e.l('M0 -10 L0 10', 1.6, 'ink'); S(e, 'M-6 7 L-6 -4 L-4 -8.4 L-2 -4 L-2 7 Z', 'steel*1.2', { d: 0.8, lw: 1.5 }); S(e, 'M-8 4 L0 4 L0 6 L-8 6 Z', a === 1 ? 'brass' : 'T', { d: 0.5, lw: 1.2 }); runes(e, 4.6, a >= 3 ? -3 : 0, 4, a >= 3 ? 2 : 1, a >= 3 ? 0.7 : 1, 'A.l', a); if (a >= 3) grenetis(e, 'A', 11.8, 8, 1.2); bel(e, a === 1 ? 'iron' : a === 2 ? 'steel' : 'T'); } }),
  immortel: (a) => ({ col: ['cuir', a === 1 ? 'rope' : 'wood'], s: 0.62 + a * 0.05, g: (e) => { const g0 = 'M0 -2 C8 -2 10 6 7 11 C4 16 -4 16 -7 11 C-10 6 -8 -2 0 -2 Z'; if (a >= 3) for (const [x, y, r] of [[-6, 0, -70], [6, 0, 70], [-5, -5, -36], [5, -5, 36]]) feuille(e, x, y, r, 0.94, a === 4 ? 'T' : 'A'); S(e, g0, a === 4 ? 'M' : a === 1 ? 'wood' : '#8A5E36', { d: 2.6, lw: 2.1 }).l('M-5 3 C-3 8 -3 11 -4 14 M4 3 C3 8 3 11 4 14', 1.2); cordon(e, 'M0 0 C-1 -5 1 -8 0 -14', 2.4, a === 1 ? 'A' : a === 2 ? 'T' : 'A*0.8'); if (a <= 2) feuille(e, 0, -6, 52, 0.8, a === 1 ? 'A' : 'T'); if (a === 2) feuille(e, 0, -7, -52, 0.8, 'T'); if (a >= 2) { const d = 'M-4 15 C-8 17 -6 21 -10 22 M0 15 L0 22 M4 15 C8 17 6 21 10 22'; cordon(e, d, 1.8, 'wood'); } if (a >= 3) gemme(e, 0, 7, a === 4 ? 4.4 : 3.2, a === 4 ? 5.6 : 4.2, 'gemG'); } }),
  dompteur: (a) => ({ col: a >= 3 ? ['crocs', 'C', 'bone'] : ['cuir', 'C'], s: 0.62 + a * 0.05, g: (e) => { const m = a === 1 ? 'wood' : 'T'; if (a >= 3) for (const s of [-1, 1]) croc(e, s * 6, 8, s * -14, 4.4, 12, 'bone'); S(e, 'M-15 -7 L4 -7 C14 -7 15 9 4 9.6 C-3 9.6 -6 5 -6 0 L-15 0 Z', m, { d: 2.4, lw: 2.1 }); S(e, 'M-9.6 -7.6 L-5.4 -7.6 L-6 -2.6 L-9 -2.6 Z', '#241614', { d: 0, lw: 1.3, wo: 0 }); if (a < 4) S(e, rond(4, 1.4, 3.4), a === 1 ? 'wood*0.7' : 'A', { d: 0.9, lw: 1.4, wo: 0.3 }); if (a >= 2) S(e, 'M-15.6 -8 L-12.4 -8 L-12.4 1 L-15.6 1 Z', a === 4 ? 'gemY' : 'A', { d: 0.8, lw: 1.5 }); if (a === 4) lion(e, 4.4, 1.4, 0.66, 'T'); if (a <= 2) plume(e, 5, 9, 172, 12, a === 1 ? 'F' : 'A'); bel(e, a === 1 ? 'copper' : 'T'); } }),
};

/* ================= Port ================= */
const SPECS = new Map<string, Amulette>();
export function amuletteDe(id: string): Amulette {
  let s = SPECS.get(id);
  if (!s) {
    const th = themeDe(id);
    s = AMULETTES[id] ?? (th ? THEMES_AMULETTES[th.theme]?.(th.age) : undefined) ?? AMULETTES.croc_loup;
    SPECS.set(id, s);
  }
  return s;
}
/** Cette amulette a-t-elle son propre dessin ? */
export const amuletteDessinee = (id: string) => id in AMULETTES || !!THEMES_AMULETTES[themeDe(id)?.theme ?? ''];
export const palAmulette = (id: string): Pal => amuletteDe(id).pal ?? palDe(id);

/** Sur le buste. `kx` : largeur du buste, pour que le pendentif ne s'élargisse pas avec lui. */
export function dessineAmulette(dc: DC, id: string, vue: 'face' | 'profil', kx = 1) {
  const a = amuletteDe(id);
  const pal = palAmulette(id);
  const c = dc.ctx;
  peindre(dc, garde(`mc|${id}|${vue}`, (e) => collier(e, a.col, vue)), pal);
  const s = (a.s ?? 0.68) * (vue === 'profil' ? 1.08 : 1);
  const [x, y] = ATTACHE[vue];
  c.save();
  c.translate(x, y);
  c.rotate(vue === 'profil' ? Math.max(-0.5, Math.min(0.5, dc.crest * 0.9)) : Math.sin(dc.t * 1.7) * 0.03);
  // de trois quarts : plus étroit, le bord proche un peu plus bas
  if (vue === 'profil') c.transform(0.8, 0.1, 0, 1, 0, 0);
  c.scale(s / kx, s);
  c.translate(0, 14);
  peindre(dc, garde(`mp|${id}`, a.g), pal);
  c.restore();
}
/** Vignette : le collier entier, le pendentif en avant. */
export function vignetteAmulette(dc: DC, id: string) {
  const a = amuletteDe(id);
  peindre(dc, garde(`mv|${id}`, (e) => {
    collier(e, a.col, 'vignette');
    e.at(0, 0, 0, 1.24, 1.24, a.g);
  }), palAmulette(id));
}

