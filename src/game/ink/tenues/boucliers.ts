// Ce que tient la main gauche : boucliers, grimoires, carquois, trophées et dagues de parade.
// De face (Cellule), chaque pièce se voit à plat ; de profil (combat), le bouclier et le livre se voient de trois quarts,
// avec leur épaisseur, et la bosse du bouclier ressort vers l'adversaire.
import type { DC } from '../dc';
import {
  cadreDe,
  aile,
  chaine,
  clou,
  corne,
  crane,
  croc,
  deplace,
  eclair,
  Etabli,
  etoile,
  etoileD,
  feuille,
  flamme,
  flocon,
  gemme,
  laurier,
  n1,
  ov,
  Over,
  ovl,
  Pal,
  peindre,
  plume,
  Pt,
  rond,
  runes,
  serpent,
  soleil,
  tete,
} from '../forge';
import { garde as gardeE, lame, poignee, pommeau } from '../weaponParts';
import { S } from './casque-formes';
import { palDe, propre } from './commun';
import { garde } from './porte';
import { cordon, sigle, ton } from './sigles';

export type Sorte = 'bouclier' | 'livre' | 'carquois' | 'trophee' | 'dague';
type G = (e: Etabli, f: boolean) => void;
interface Piece {
  k: Sorte;
  g: G;
  pal?: Pal;
}

/* ================= Boucliers ================= */
const ECU = 'M0 -40 C10 -40 20 -39 28 -36.6 C30.4 -10 24 19 0 43 C-24 19 -30.4 -10 -28 -36.6 C-20 -39 -10 -40 0 -40 Z';
const AMANDE = 'M0 -42 C16 -42 27 -35 27 -22 C27 4 14 26 0 46 C-14 26 -27 4 -27 -22 C-27 -35 -16 -42 0 -42 Z';
const SCUTUM = 'M-25 -40 C-14 -44 14 -44 25 -40 C27.4 -14 27.4 14 25 40 C14 44 -14 44 -25 40 C-27.4 14 -27.4 -14 -25 -40 Z';
const TOUR = 'M-28 -43 L-10 -48 L10 -48 L28 -43 L28 31 C20 41 8 46 0 49 C-8 46 -20 41 -28 31 Z';
/** Bord rapporté : le contour, évidé. */
const bord = (e: Etabli, c: string, m: string, kx = 0.85, ky = 0.88) => S(e, `${c} ${deplace(c, (x, y) => [x * kx, y * ky])}`, m, { d: 1.8, rim: 1.3, lw: 1.9, rule: 'evenodd' });
const rivetsR = (e: Etabli, m: string, r: number, n: number, k = 1.9, a0 = 0) => { for (let i = 0; i < n; i++) clou(e, Math.cos(a0 + (i / n) * 6.2832) * r, Math.sin(a0 + (i / n) * 6.2832) * r, k, m); };
const pts = (e: Etabli, m: string, P: Pt[], r = 2) => P.forEach(([x, y]) => clou(e, x, y, r, m));
/** Bosse centrale : ronde de face, en saillie de profil. */
const umbo = (e: Etabli, f: boolean, m: string, r = 10, pique = 0, y = 0) => {
  S(e, rond(0, y, r + 3.4), ton(m, 0.8), { d: 2, rim: 1.2, lw: 2 });
  if (f) {
    S(e, rond(0, y, r), m, { d: 3.2, rim: 1.6, lw: 1.8 });
    if (pique) S(e, etoileD(4, r * 0.86, r * 0.3), ton(m, 1.16), { d: 1.2, lw: 1.5 });
  } else {
    S(e, `M-1 ${y - r} C${n1(r * 1.5)} ${n1(y - r * 0.9)} ${n1(r * 1.5)} ${n1(y + r * 0.9)} -1 ${y + r} C${n1(r * 0.3)} ${n1(y + r * 0.4)} ${n1(r * 0.3)} ${n1(y - r * 0.4)} -1 ${y - r} Z`, m, { d: 3, rim: 1.6, lw: 1.9 });
    if (pique) S(e, `M${n1(r * 0.7)} ${y - 4.4} L${n1(r + pique)} ${y} L${n1(r * 0.7)} ${y + 4.4} Z`, ton(m, 1.16), { d: 1.4, lw: 1.8 });
  }
};
/** Un bouclier : contour, matière, décor, ce qui dépasse derrière. `k` : largeur restante de profil. */
const bouclier = (c: string, m: string, g: G, pal?: Pal, o: { k?: number; dos?: G; over?: Over[] } = {}): Piece => ({
  k: 'bouclier', pal,
  g: (e, f) => {
    const kx = f ? 1 : (o.k ?? 0.7);
    if (!f) e.at(-6, 0.6, 0, kx, 1, (h) => { o.dos?.(h, f); S(h, c, ton(m, 0.56), { d: 0, rim: 0, lw: 2.4 }); });
    e.at(0, 0, 0, kx, 1, (h) => {
      if (f) o.dos?.(h, f);
      S(h, c, m, { d: 5.4, rim: 2, lw: 2.5, over: o.over });
      g(h, f);
    });
  },
});
const ECAILLES = [-30, -20, -10, 0, 10, 20, 30].map((y, i) => Array.from({ length: 7 }, (_, j) => { const x = -30 + j * 10 + (i % 2 ? 5 : 0); return `M${x - 5} ${y} C${x - 4} ${y + 7} ${x + 4} ${y + 7} ${x + 5} ${y}`; }).join(' ')).join(' ');

/* ================= Grimoires ================= */
const PLAT = 'M-16 -20 L15 -20 C16.4 -20 17 -19.2 17 -18 L17 18 C17 19.4 16.4 20 15 20 L-16 20 Z';
interface Reliure { m?: string; t?: string; coins?: boolean; nerfs?: number; fermoir?: string; signet?: string; over?: Over[]; dos?: G }
/** Un livre : tranche des pages, plat, dos à nerfs, coins, fermoir, signet. */
const livre = (r: Reliure, g: G, pal?: Pal): Piece => ({
  k: 'livre', pal,
  g: (e, f) => {
    const [m, t, ep] = [r.m ?? 'M', r.t ?? 'T', f ? 3.4 : 9];
    e.at(0, 0, 0, f ? 1 : 0.84, 1, (h) => {
      r.dos?.(h, f);
      if (r.signet) S(h, 'M4 16 L9 16 L9.6 30 L6.6 27 L4 30.6 Z', r.signet, { d: 1, lw: 1.6 });
      S(h, `M-12 -17 L${17 + ep} ${f ? -16 : -15} L${17 + ep} ${f ? 21.6 : 20} L-12 22.4 Z`, '#EADFC2', { d: 1.8, rim: 0.8, lw: 2 });
      h.l(f ? 'M-8 21.2 L18.6 20.6 M18.8 -13 L18.8 18' : `M${20} -14 L${20} 18 M${22.6} -14 L${22.6} 18 M-8 21.2 L22 19.8`, 0.9);
      S(h, PLAT, m, { d: 3.4, rim: 1.6, lw: 2.2, over: r.over });
      S(h, 'M-18 -20 L-11.4 -20 L-11.4 20 L-18 20 C-20 10 -20 -10 -18 -20 Z', ton(m, 0.78), { d: 1.6, rim: 1, lw: 1.9 });
      for (let i = 0; i < (r.nerfs ?? 3); i++) { const y = -12 + (i * 24) / Math.max(1, (r.nerfs ?? 3) - 1); S(h, `M-19.8 ${n1(y - 1.7)} L-11.4 ${n1(y - 1.7)} L-11.4 ${n1(y + 1.7)} L-19.8 ${n1(y + 1.7)} Z`, t, { d: 0.6, rim: 0.6, lw: 1.3, wo: 0.3 }); }
      if (r.coins !== false) S(h, 'M7.4 -20.4 L17.4 -20.4 L17.4 -10.4 Z M7.4 20.4 L17.4 20.4 L17.4 10.4 Z', t, { d: 1, rim: 0.9, lw: 1.6 });
      if (r.fermoir) S(h, `M10 -4 L${17 + ep * 0.8} -4 L${17 + ep * 0.8} 4 L10 4 L7.6 0 Z`, r.fermoir, { d: 1.2, rim: 0.9, lw: 1.6 });
      h.at(2.4, 0, 0, 1, 1, (q) => g(q, f));
    });
  },
});

/* ================= Carquois ================= */
const TUBE = 'M-8.4 -27 C-8.4 -30 8.4 -30 8.4 -27 L7.2 24 C7 28.6 -7 28.6 -7.2 24 Z';
type Empenne = (e: Etabli, m: string) => void;
const penne: Empenne = (e, m) => { S(e, 'M0 3 C-4.6 0 -4.8 -10 -1.4 -14 L0 -11 L1.4 -14 C4.8 -10 4.6 0 0 3 Z', m, { d: 1.1, lw: 1.5 }); e.l('M0 3 L0 -10 M-3.4 -3 L0 0 M3.4 -3 L0 0 M-3.6 -7.4 L0 -4.4 M3.6 -7.4 L0 -4.4', 0.9); };
const pennePlume: Empenne = (e, m) => plume(e, 0, 3, 0, 18, m);
const penneCristal: Empenne = (e, m) => { S(e, 'M0 4 L-3.4 -4 L0 -14 L3.4 -4 Z', m, { d: 1.2, lw: 1.5, over: [ov('M0 4 L-3.4 -4 L0 -14 Z', 'l', 0.7)] }); };
const penneLune: Empenne = (e, m) => { S(e, 'M0 2 C-7 0 -7 -9 -2 -13 C-4 -7 -2 -4 0 -4 C2 -4 4 -7 2 -13 C7 -9 7 0 0 2 Z', m, { d: 1.1, lw: 1.5 }); };
/** Flèches dans le carquois : [x, longueur, inclinaison], matières des empennes. */
const fleches = (e: Etabli, ms: string[], p: Empenne = penne, hampe = 'wood') => {
  const F: [number, number, number][] = [[-5.6, 12, -12], [5.8, 11, 13], [-1.8, 15.6, -4], [2.4, 17, 5]];
  F.forEach(([x, l, a], i) => e.at(x, -27, a, 1, 1, (g) => { g.l(`M0 4 L0 ${-l}`, 3.6, 'ink').l(`M0 4 L0 ${-l}`, 1.7, hampe + '.b'); g.at(0, -l, 0, 0.92, 0.92, (h) => p(h, ms[i % ms.length])); }));
};
const bague = (e: Etabli, m: string, y: number, h = 6, w = 8.8) => { const k = 1 - (y + 27) * 0.0028; S(e, `M${n1(-w * k)} ${y} L${n1(w * k)} ${y} L${n1(w * k - 0.2)} ${y + h} L${n1(-w * k + 0.2)} ${y + h} Z`, m, { d: 1.2, rim: 0.9, lw: 1.7 }); };
const carquois = (fl: [string[], Empenne?, string?], g: G, o: { c?: string; m?: string; over?: Over[]; dos?: G } = {}, pal?: Pal): Piece => ({
  k: 'carquois', pal,
  g: (e, f) => {
    o.dos?.(e, f);
    fleches(e, fl[0], fl[1], fl[2]);
    S(e, o.c ?? TUBE, o.m ?? 'M', { d: 4, rim: 1.6, lw: 2.2, over: o.over });
    g(e, f);
  },
});
const toison = (e: Etabli, m: string, y: number, w = 11, h = 9) => S(e, `M${-w} ${y} L${-w + 3} ${y - 3} L-3 ${y - 1} L0 ${y - 4} L3 ${y - 1} L${w - 3} ${y - 3} L${w} ${y} L${w - 1} ${y + h * 0.6} L${w - 3} ${y + h * 0.5} L${w - 4.6} ${y + h} L3.4 ${y + h * 0.7} L0.6 ${y + h + 2} L-2.6 ${y + h * 0.7} L${-w + 4.6} ${y + h} L${-w + 3} ${y + h * 0.5} L${-w + 1} ${y + h * 0.6} Z`, m, { d: 2, rim: 1.1, lw: 1.8 });

/* ================= Trophées ================= */
/** Pend à la ceinture depuis (0, -4). */
const trophee = (g: G, pal?: Pal): Piece => ({ k: 'trophee', pal, g: (e, f) => { S(e, `${rond(0, -4, 3.4)} ${rond(0, -4, 1.5)}`, 'T', { d: 0.8, lw: 1.5, wo: 0.3, rule: 'evenodd' }); e.at(0, 0, 0, f ? 0.94 : 1, 1, (h) => g(h, f)); } });
const lienT = (e: Etabli, m: string, y = 6) => cordon(e, `M0 -2 L0 ${y}`, 2.4, m);

/* ================= Dagues de main gauche ================= */
const dague = (g: (e: Etabli) => void, pal?: Pal): Piece => ({ k: 'dague', pal, g: (e) => g(e) });

/* ================= Les pièces ================= */
export const MAIN_GAUCHE: Record<string, Piece> = {
  /* ---------- boucliers ---------- */
  rondache_bois: bouclier(rond(0, 0, 36), 'M', (e, f) => {
    e.l('M-22 -27 L-22 27 M-11 -33 L-11 33 M0 -35 L0 35 M11 -33 L11 33 M22 -27 L22 27', 1.6).l('M-16.6 -14 L-16 -4 M5 9 L6 19 M-5.6 -24 L-5 -17 M16 5 L17 13 M-6 16 L-5.4 24', 1);
    S(e, 'M-35 -5 L35 -5 L35 5 L-35 5 Z', 'T', { d: 1.8, lw: 1.9, clip: rond(0, 0, 36) });
    bord(e, rond(0, 0, 36), 'T', 0.86, 0.86);
    rivetsR(e, 'T*1.2', 33.4, 12, 1.8, 0.26);
    umbo(e, f, 'T', 9);
  }, propre('wood', 'iron', '#A9281F', 'leather')),
  targe_fer: bouclier(rond(0, 0, 31), 'M', (e, f) => {
    bord(e, rond(0, 0, 31), 'M*0.76', 0.86, 0.86);
    e.l(rond(0, 0, 19), 1.3);
    rivetsR(e, 'T', 22.6, 12, 2.1);
    for (let i = 0; i < 4; i++) e.at(0, 0, 45 + i * 90, 1, 1, (g) => S(g, 'M-3 -25 L3 -25 L4.6 -13 L-4.6 -13 Z', 'M*0.86', { d: 1.2, lw: 1.6 }));
    umbo(e, f, 'T', 8, 12);
  }, propre('iron', 'brass', '#A9281F', 'darkiron')),
  ecu_chasseur: bouclier(AMANDE, 'M', (e, f) => {
    e.l('M0 -40 L0 42', 1.4).l('M-19 -30 C-14 -10 -10 10 -4 30 M19 -30 C14 -10 10 10 4 30', 1);
    bord(e, AMANDE, 'T');
    e.l('M-22 -31 L-19 -28 M-24.6 -22 L-21 -21 M-24 -10 L-20.4 -10.6 M-20.6 4 L-17.2 2.4 M-14.6 17 L-11.8 14.8 M22 -31 L19 -28 M24.6 -22 L21 -21 M24 -10 L20.4 -10.6 M20.6 4 L17.2 2.4 M14.6 17 L11.8 14.8', 1.5, 'F.l');
    e.at(0, -7, 0, f ? 1.14 : 1.2, 1.14, (g) => sigle(g, 'cerf', 0, 0, 1, 'T*1.4', 'A'));
  }, propre('#4E7A3A', 'leather', 'gemY', 'darkLeather', 'cloth')),
  bouclier_spartiate: bouclier(rond(0, 0, 39), 'M', (e) => {
    bord(e, rond(0, 0, 39), 'T', 0.83, 0.83);
    rivetsR(e, 'M*0.7', 35.6, 20, 1.6);
    e.l(rond(0, 0, 28), 1.3);
    S(e, 'M-4 -26 L4 -26 L19 22 L10 24 L0 -10 L-10 24 L-19 22 Z', 'A', { d: 2, rim: 1.2, lw: 2 });
  }, propre('bronzeD', 'bronze', 'plume', 'darkLeather')),
  pavois_runique: bouclier(TOUR, 'M', (e) => {
    e.l('M-20 -30 L-14 -22 L-17 -12 M20 12 L14 18 L17 28 M-22 20 L-16 24', 1.3);
    S(e, 'M-9.6 -40 L9.6 -40 L9.6 36 L0 41 L-9.6 36 Z', 'M*0.78', { d: 2.4, lw: 1.8 });
    runes(e, 0, -27, 25, 4, 1.7, 'A.l', 1);
    for (const [x, y, sx, sy] of [[-28, -43, 1, 1], [28, -43, -1, 1]] as const) e.at(x, y, 0, sx, sy, (g) => S(g, 'M-1 -1 L12 -4.4 L12 2 L6 4 L5 14 L-1 14 Z', 'T', { d: 1.6, lw: 1.9 }));
    S(e, 'M-28.6 22 L-18 22 L-14 33 L0 39 L14 33 L18 22 L28.6 22 L28.6 31.4 C20 42 8 47 0 50 C-8 47 -20 42 -28.6 31.4 Z', 'T', { d: 2, lw: 2 });
    pts(e, 'T*1.3', [[-24, -39], [24, -39], [-23, 28], [23, 28], [0, 44]], 2);
  }, propre('#7B828E', 'darkiron', 'gemB', 'darkLeather')),
  glad_shield_v1_com: bouclier(ECU, 'M', (e) => {
    S(e, 'M0 -40 C10 -40 20 -39 28 -36.6 C30.4 -10 24 19 0 43 Z', 'M*0.82', { d: 3, lw: 1.9 });
    S(e, 'M-22 -12 L-6 -16 L-4 0 L-19 4 Z', 'M*1.16', { d: 1.6, lw: 1.8 });
    pts(e, 'T', [[-19, -9.6], [-8.6, -12], [-7, -2.4], [-17, 0.6]], 1.5);
    pts(e, 'T', [[0, -34], [0, -22], [0, -8], [0, 6], [0, 20], [0, 33]], 2.3);
    pts(e, 'T', [[-23.6, -31], [23.6, -31], [25, -14], [22, 2], [14, 17], [-22.6, 10], [-13, 22]], 2);
    e.l('M8 -26 L17 -20 M10 -8 L20 -12 M6 10 L12 6 M-14 14 L-8 18', 1.5);
  }),
  glad_shield_v2_unc: bouclier(ECU, 'A', (e) => {
    S(e, 'M0 -40 C10 -40 20 -39 28 -36.6 C29 -22 28.4 -10 26 0 L0 0 Z M0 0 L-26 0 C-21 17 -13 30 0 43 Z', 'T', { d: 2.4, lw: 1.8 });
    bord(e, ECU, 'M');
    S(e, rond(0, -1, 14), 'M', { d: 2, lw: 1.9 });
    sigle(e, 'croix', 0, -1, 0.92, 'A');
    pts(e, 'T', [[-24.6, -33], [24.6, -33], [0, 38]], 1.9);
  }),
  egide_solaire: bouclier(rond(0, 0, 34), 'M', (e, f) => {
    bord(e, rond(0, 0, 34), 'T', 0.86, 0.86);
    rivetsR(e, 'M', 31.4, 16, 1.6);
    for (let i = 0; i < 12; i++) e.at(0, 0, i * 30, 1, 1, (g) => S(g, i % 2 ? 'M-2.6 -13 L0 -24 L2.6 -13 Z' : 'M-3.4 -13 C-5 -18 3 -21 0 -28 C6 -22 6 -17 3.4 -13 Z', 'T', { d: 1, lw: 1.5 }));
    umbo(e, f, 'M', 10.6);
    if (f) { e.l('M-5.4 -2.4 L-2 -1.4 M5.4 -2.4 L2 -1.4 M-3.4 4.4 C-1 6 1 6 3.4 4.4 M0 -1 L0 2.4', 1.6, 'ink'); } else gemme(e, 8, 0, 4, 5, 'A');
  }, propre('gold', 'sunGold', 'fire', '#B5702E'), { dos: (e) => S(e, etoileD(16, 45, 33), 'T', { d: 2.4, lw: 2.1 }) }),
  glad_shield_v3_rar: bouclier('M0 -43 L13 -36.6 L28 -40 C29.4 -8 23 20 0 45 C-23 20 -29.4 -8 -28 -40 L-13 -36.6 Z', 'M', (e) => {
    const c = 'M0 -43 L13 -36.6 L28 -40 C29.4 -8 23 20 0 45 C-23 20 -29.4 -8 -28 -40 L-13 -36.6 Z';
    bord(e, c, 'T', 0.84, 0.87);
    S(e, 'M0 -33 L5 -12 L18 -6 L5 0 L0 32 L-5 0 L-18 -6 L-5 -12 Z', 'C', { d: 2, lw: 1.9 });
    S(e, rond(0, -6, 10.6), 'T', { d: 1.8, lw: 1.8 });
    gemme(e, 0, -6, 7, 8.6, 'A');
    e.l('M-17 -28 C-13 -24 -10 -20 -8 -15 M17 -28 C13 -24 10 -20 8 -15 M-15 8 C-11 12 -8 17 -5 24 M15 8 C11 12 8 17 5 24', 1.3, 'M.l');
  }),
  pavois_centurion: bouclier(SCUTUM, 'M', (e, f) => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) e.at(s * 3, t * 13, 0, s, t, (g) => aile(g, 0, 0, -18, 0.62, 'T'));
    eclair(e, -14, 0, 60, 0.74, 'T');
    eclair(e, 14, 0, 60, 0.74, 'T');
    bord(e, SCUTUM, 'T', 0.86, 0.92);
    umbo(e, f, 'T', 9);
    sigle(e, 'aigle', 0, -29, 0.6, 'T');
    pts(e, 'T*1.2', [[-22.6, -38], [22.6, -38], [-22.6, 38], [22.6, 38]], 2);
  }, propre('#A9281F', 'brass', 'gemR', 'darkLeather')),
  bouclier_valkyrie: bouclier(AMANDE, 'M', (e) => {
    S(e, 'M-27 -20 L0 -6 L27 -20 L27 -7 L0 8 L-27 -7 Z', 'A', { d: 2, lw: 1.8, clip: AMANDE });
    bord(e, AMANDE, 'T');
    for (const s of [-1, 1]) aile(e, s * 3, 6, s * -6, 0.6, 'F', s as 1 | -1);
    gemme(e, 0, 2, 5.4, 7.4, 'gemB');
    e.l('M0 14 L0 36 M-5 18 L0 23 L5 18 M-4 26 L0 30 L4 26', 1.4, 'T.b');
  }, propre('silver', 'gold', '#2E5FB8', '#2E5FB8', 'plumeW'), { dos: (e) => { for (const s of [-1, 1]) aile(e, s * 18, -20, s * -38, 0.8, 'F', s as 1 | -1); } }),
  glad_shield_v4_epi: bouclier('M0 -34 C7 -45 29 -43 29 -24 C29 4 14 27 0 45 C-14 27 -29 4 -29 -24 C-29 -43 -7 -45 0 -34 Z', 'M', (e) => {
    const c = 'M0 -34 C7 -45 29 -43 29 -24 C29 4 14 27 0 45 C-14 27 -29 4 -29 -24 C-29 -43 -7 -45 0 -34 Z';
    bord(e, c, 'T', 0.86, 0.87);
    S(e, 'M0 -23 C4 -31 20 -29 20 -19 C20 -3 10 15 0 28 C-10 15 -20 -3 -20 -19 C-20 -29 -4 -31 0 -23 Z', 'C', { d: 2, lw: 1.8 });
    for (const s of [-1, 1]) for (const [a, l] of [[-18, 21], [-48, 19], [-80, 15]]) plume(e, s * 3, 2, s * -a, l, 'F');
    gemme(e, 0, -1, 6, 8, 'A');
  }, undefined, { dos: (e) => { for (const [x, r] of [[-9, 200], [0, 180], [9, 160]]) plume(e, x, 32, r, 24, 'F'); } }),
  egide_dragon: bouclier('M0 -47 L9 -39 L26 -46 L27 -22 L37 -14 L26 -3 C22 18 12 33 0 48 C-12 33 -22 18 -26 -3 L-37 -14 L-27 -22 L-26 -46 L-9 -39 Z', 'M', (e) => {
    const c = 'M0 -47 L9 -39 L26 -46 L27 -22 L37 -14 L26 -3 C22 18 12 33 0 48 C-12 33 -22 18 -26 -3 L-37 -14 L-27 -22 L-26 -46 L-9 -39 Z';
    bord(e, c, 'T', 0.84, 0.88);
    e.at(0, 0, 0, 1, 1, (g) => g.s(rond(0, -4, 20), 'C', { d: 2, lw: 1.9 }));
    e.at(0, -3, 0, 1.36, 1.36, (g) => sigle(g, 'dragon', 0, 0, 1, 'T', 'A'));
    for (const [x, y, r] of [[-7, 24, 0], [0, 28, 0], [7, 24, 0]]) croc(e, x, y, r, 5, 10, 'bone');
  }, propre('#B8322A', 'gold', 'gemY', '#5C1814', 'bone'), { over: [ovl(ECAILLES, 1.6, 's', 0.9)] }),
  glad_shield_v4b_epi: bouclier(ECU, 'M', (e) => {
    S(e, 'M-5.4 -40 L5.4 -40 L5.4 40 L0 45 L-5.4 40 Z M-30 -16 L30 -16 L28 -5 L-28 -5 Z', 'T', { d: 2, lw: 1.8, clip: ECU });
    bord(e, ECU, 'T');
    S(e, etoileD(12, 15, 11.6), 'T', { d: 2, lw: 1.8 });
    S(e, rond(0, 0, 8.6), 'C', { d: 1.4, lw: 1.6 });
    gemme(e, 0, 0, 5, 6.4, 'A');
    for (const [x, y] of [[-15, -27], [15, -27], [-13, 10], [13, 10]]) sigle(e, 'croix', x, y, 0.36, 'T');
  }),
  glad_shield_v5_leg: bouclier(ECU, 'M', (e) => {
    for (const a of [-75, -50, -25, 0, 25, 50, 75]) e.at(0, 14, a, 1, 1, (g) => S(g, Math.abs(a) % 50 ? 'M-3 -14 L0 -38 L3 -14 Z' : 'M-4 -14 L0 -47 L4 -14 Z', 'C', { d: 1.4, lw: 1.6 }));
    bord(e, ECU, 'T');
    S(e, 'M-19 14 C-19 -9 19 -9 19 14 C13 26 7 34 0 40 C-7 34 -13 26 -19 14 Z', 'M', { d: 3, lw: 2 });
    gemme(e, 0, 13, 6.4, 8.6, 'A');
    e.l('M-12 13 C-11 4 -6 0 0 0 M12 13 C11 4 6 0 0 0', 1.4, 'M.l');
  }, undefined, { dos: (e) => { for (const [x, r, h] of [[-22, -22, 13], [-11, -10, 17], [0, 0, 21], [11, 10, 17], [22, 22, 13]]) e.at(x, -36, r, 1, 1, (g) => S(g, `M-4 4 L0 ${-h} L4 4 Z`, 'M', { d: 1.4, lw: 1.9 })); } }),
  rempart_olympe: bouclier(TOUR, 'M', (e) => {
    S(e, 'M-20 -24 L20 -24 L20 27 L0 36 L-20 27 Z', 'A', { d: 2.4, lw: 1.9 });
    S(e, 'M-25 -26 L0 -43 L25 -26 L25 -21 L-25 -21 Z', 'T', { d: 2, lw: 2 });
    for (const x of [-16, 16]) { S(e, `M${x - 3.6} -21 L${x + 3.6} -21 L${x + 3} 24 L${x - 3} 24 Z`, 'T', { d: 1.6, lw: 1.8 }).l(`M${x - 1} -18 L${x - 1} 22 M${x + 1.4} -18 L${x + 1.4} 22`, 0.9); S(e, `M${x - 5} 22 L${x + 5} 22 L${x + 5} 26.6 L${x - 5} 26.6 Z`, 'T', { d: 1, lw: 1.6 }); }
    laurier(e, 0, 3, 10.4, 'M', 6);
    eclair(e, 0, 1, 6, 0.94, 'gemY');
    gemme(e, 0, -30, 3.4, 4.4, 'gemB');
  }, propre('gold', 'white', '#2E5FB8', '#2E5FB8')),

  /* ---------- grimoires et focus ---------- */
  arca_shield_t1: livre({ coins: false, nerfs: 2, dos: (e) => S(e, 'M4 -23 L15 -24 L16 -14 L5 -14 Z', '#EADFC2', { d: 1, lw: 1.6 }) }, (e) => { S(e, 'M4 6 L13 5 L13.6 14 L5 15 Z', 'T', { d: 1.2, lw: 1.6 }).l('M3 8 L6 8 M3.4 12 L6.4 12 M9 4 L9 7', 1.3, 'F.l'); e.l('M-7 -11 L6 -11 M-7 -7 L2 -7', 1.6); const d = 'M-14 -1 L15 2 M-1 -20 L1 20'; e.l(d, 4, 'ink').l(d, 2, 'C.b'); S(e, rond(0, 0.6, 3), 'C', { d: 1, lw: 1.5 }); }),
  arca_shield_v1_com: livre({ fermoir: 'T', signet: 'A' }, (e) => { e.s('M-9 6 C-6 2 0 3 1 7 C5 9 2 15 -3 14 C-7 17 -12 11 -9 6 Z M4 14 C6 13 7 15 5.6 16.4 Z', 'A', { d: 0, lw: 0, wo: 0, rim: 0 }); e.l('M-8 -12 L6 -12 M-8 -8 L6 -8 M-8 -4 L2 -4', 1.6); plume(e, 0, 8, 30, 25, 'F'); }),
  arca_shield_t2: livre({ fermoir: 'T' }, (e) => { e.l(rond(-1, 0, 11.4), 3, 'ink').l(rond(-1, 0, 11.4), 1.5, 'T.b'); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; runes(e, -1 + Math.cos(a) * 11.4, Math.sin(a) * 11.4, Math.sin(a) * 11.4, 1, 0.5, 'A.l', i); } gemme(e, -1, 0, 4.4, 5.6, 'A'); }),
  focus_astral: { k: 'livre', pal: propre('gemB', 'gold', 'white', '#1B2246'), g: (e, f) => e.at(0, 0, 0, f ? 1 : 0.82, 1, (h) => {
    S(h, 'M-3 8 L3 8 L4 24 L0 29 L-4 24 Z', 'T', { d: 1.4, lw: 1.9 }).l('M-3.4 14 L3.4 14 M-3.6 19 L3.6 19', 1.2);
    for (const s of [-1, 1]) S(h, `M${s * 2} 10 C${s * 14} 9 ${s * 18} -3 ${s * 12} -14 C${s * 12} -5 ${s * 9} 1 0 3 Z`, 'T', { d: 1.8, lw: 1.9 });
    S(h, etoileD(4, 21, 7.4), 'M', { d: 2.4, lw: 2.1, over: [ov('M0 -21 L-5.2 -5.2 L-21 0 L0 0 Z', 'l', 0.8), ov('M0 21 L5.2 5.2 L21 0 L0 0 Z', 's', 0.5)] });
    h.at(0, 0, 45, 1, 1, (q) => S(q, etoileD(4, 12.4, 5.4), 'M*1.2', { d: 1.4, lw: 1.6 }));
    gemme(h, 0, 0, 4, 5, 'A');
  }) },
  arca_shield_v2_unc: livre({ nerfs: 4 }, (e) => { S(e, 'M-10 -16 L11 -16 L11 16 L-10 16 Z M-6 -12 L-6 12 L7 12 L7 -12 Z', 'T', { d: 1.2, lw: 1.6, rule: 'evenodd' }); S(e, 'M0.5 -11 L7 0 L0.5 11 L-6 0 Z', 'T', { d: 1.2, lw: 1.6 }); gemme(e, 0.5, 0, 4.2, 6.4, 'A'); }),
  arca_shield_v3_rar: livre({ fermoir: 'T', dos: (e) => { for (const [x, y, r, h] of [[14, -20, 24, 13], [7, -21, 4, 16], [0, -20, -12, 11], [18, 12, 104, 11], [18, 4, 84, 13]]) e.at(x, y, r, 1, 1, (g) => S(g, `M-3.6 3 L-3.6 ${-h * 0.6} L0 ${-h} L3.6 ${-h * 0.6} L3.6 3 Z`, 'M*1.24', { d: 1.4, lw: 1.8, over: [ov(`M-3.6 3 L-3.6 ${-h * 0.6} L0 ${-h} L-0.6 3 Z`, 'l', 0.7)] })); } }, (e) => { S(e, etoileD(6, 13, 6.6), 'T', { d: 1.6, lw: 1.7 }); gemme(e, 0, 0, 5, 6.6, 'A'); }),
  arca_shield_t4: livre({ fermoir: 'T', signet: 'C' }, (e) => { S(e, etoileD(4, 15.6, 5), 'T', { d: 1.6, lw: 1.7 }); e.at(0, 0, 45, 1, 1, (g) => S(g, etoileD(4, 11, 4.8), 'T*0.84', { d: 1.2, lw: 1.5 })); S(e, rond(0, 0, 5.4), 'C', { d: 1, lw: 1.4 }); gemme(e, 0, 0, 3.4, 4.2, 'A'); }),
  arca_shield_t5: livre({ signet: '#B4232C' }, (e) => { sigle(e, 'zodiaque', 0, 0, 1, 'T', 'A'); for (const [x, y] of [[-9, -16], [9, 16], [-9, 16]]) etoile(e, x, y, 2.4, 'T'); }),
  arca_shield_v4_epi: livre({ fermoir: 'T' }, (e) => { sigle(e, 'orbite', -0.6, 1, 0.92, 'T', 'A'); for (const [x, y, r] of [[-8, -14, 2.6], [6, -13, 1.9], [-9, 14, 1.9], [2, 16, 2.6]]) etoile(e, x, y, r, 'T'); }),
  arca_shield_v4b_epi: livre({ nerfs: 3 }, (e) => { S(e, 'M-13 0 C-8 -13 8 -13 13 0 C8 13 -8 13 -13 0 Z', 'C', { d: 1.6, lw: 1.8 }); e.at(0, 0, 0, 0.8, 0.94, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'A')); for (const a of [-34, -12, 12, 34]) e.at(0, 0, a, 1, 1, (g) => S(g, 'M-1.6 -10 L0 -17 L1.6 -10 Z', 'T', { d: 0.5, lw: 1.3 })); gemme(e, 0, 14.6, 2, 3, 'A'); }),
  tome_celeste: livre({ fermoir: 'T', dos: (e) => { aile(e, 14, -4, -26, 0.72, 'F', 1); aile(e, -14, -4, 26, 0.72, 'F', -1); } }, (e) => { S(e, 'M-9 -13 C-3 -11.4 3 -11.4 9 -13 C10 -2 7 8 0 14 C-7 8 -10 -2 -9 -13 Z', 'T', { d: 2, lw: 1.8 }); sigle(e, 'etoile', 0, -1.4, 0.62, 'white', 'A'); }, propre('#2B3566', 'gold', 'gemB', '#1B2246', 'plumeW')),
  arca_shield_v5_leg: livre({ m: 'T', t: 'M', signet: 'C', dos: (e) => { for (const [x, r] of [[14, 38], [6, 12], [-3, -10]]) e.at(x, -19, r, 1, 1, (g) => S(g, 'M-3 3 L-3 -8 L0 -14 L3 -8 L3 3 Z', 'A', { d: 1.2, lw: 1.7 })); } }, (e) => { soleil(e, 0, 0, 14, 'M', 'A', 12); }),
  arca_shield_t7: livre({ signet: 'T' }, (e) => { const c: Pt[] = [[-13, -14], [0, -10], [14, -14]]; chaine(e, c, 2, 'T'); chaine(e, c.map(([x, y]) => [x, -y] as Pt), 2, 'T'); e.at(0, 0, 0, 0.94, 0.94, (g) => sigle(g, 'infini', 0, 0, 1, 'T')); gemme(e, 0, 0, 3, 4, 'A'); }),

  /* ---------- carquois ---------- */
  rod_shield_t1: carquois([['#8A5A2E', 'F']], (e) => { bague(e, 'C', -25); bague(e, 'T', 14); e.l('M-3 -14 L-3 8 M2 -14 L2 8', 1.1); e.l('M-5 -10 L5 -5 M5 -10 L-5 -5 M-5 -1 L5 4 M5 -1 L-5 4', 2.8, 'ink').l('M-5 -10 L5 -5 M5 -10 L-5 -5 M-5 -1 L5 4 M5 -1 L-5 4', 1.3, 'A.b'); }),
  rod_shield_v1_com: carquois([['A', 'cloth']], (e) => { bague(e, 'T', -26); bague(e, 'T', 19); S(e, 'M-6 -13 L6 -13 L5.4 8 L-5.4 8 Z', 'C', { d: 1.4, lw: 1.7 }); sigle(e, 'fleche', 0, -2.4, 0.5, 'T', 'F'); }),
  rod_shield_t2: carquois([['A', '#8A5A2E'], pennePlume], (e) => { toison(e, 'F', -25); e.l('M-6 -8 C-4 -2 -7 4 -5 12 M1 -10 C3 -4 0 4 2 14 M5 -6 C6 0 4 6 5 12', 1.2); feuille(e, -2, 9, -30, 0.94, 'A'); feuille(e, 1, 11, 26, 0.94, 'A'); bague(e, 'C', 15); }, { c: 'M-9 -27 C-9 -30.6 9 -30.6 9 -27 L7.6 -10 L8.8 2 L7 24 C7 28.6 -7 28.6 -7.4 24 L-8.8 6 L-7.6 -8 Z' }),
  rod_shield_v2_unc: carquois([['A', 'T']], (e) => { bague(e, 'T', -27, 5); bague(e, 'T', 20, 5); S(e, 'M0 -18 C6 -10 6 4 0 14 C-6 4 -6 -10 0 -18 Z', 'T', { d: 1.4, lw: 1.7 }); gemme(e, 0, -2, 3.6, 7, 'A'); }),
  rod_shield_t3: carquois([['A', 'C', '#D8C49A']], (e) => { bague(e, 'T', -26); S(e, 'M-8 -14 L4 -16 L5 -4 L-7.4 -2 Z', 'A', { d: 1.3, lw: 1.7 }).l('M-6 -16.4 L-5.6 -12.6 M0 -17 L0.4 -13.4 M3 -11 L6.4 -11.4 M-4 -4.6 L-3.6 -0.8 M2 -5 L2.4 -1.6', 1.5, 'cloth.l'); S(e, 'M-3 4 L7 3 L6.6 13 L-2 14 Z', 'C', { d: 1.2, lw: 1.6 }); for (const y of [18, 22]) cordon(e, `M-7 ${y} C-3 ${y + 1.4} 3 ${y + 1.4} 7 ${y}`, 1.8, 'rope'); }),
  rod_shield_v3_rar: carquois([['A', 'white'], penneCristal, 'silver'], (e) => { toison(e, 'F', -25, 12); flocon(e, 0, -1, 0.76, 'T.l'); bague(e, 'T', 16); for (const [x, h] of [[-4, 8], [1, 11], [5, 7]]) S(e, `M${x - 2} 26 L${x} ${26 + h} L${x + 2} 26 Z`, 'A', { d: 0.8, lw: 1.5 }); }),
  rod_shield_t4: carquois([['M', 'F', '#C8A060'], pennePlume], (e) => { bague(e, 'T', -26); for (const [y, m] of [[12, 'F'], [2, 'M*1.24'], [-8, 'F']] as const) for (const x of [-4.4, 0, 4.4]) S(e, `M${x - 3} ${y - 8} L${x + 3} ${y - 8} L${x + 2.6} ${y} L${x} ${y + 4} L${x - 2.6} ${y} Z`, m, { d: 0.9, lw: 1.4 }); bague(e, 'T', 19, 5); }),
  rod_shield_t5: carquois([['A', 'F']], (e) => { toison(e, 'F', -25, 12, 11); sigle(e, 'griffures', 0, 0, 0.56, 'A'); bague(e, 'T', 13, 5); for (const x of [-5, 0, 5]) croc(e, x, 17, 0, 4, 9, 'bone'); }),
  rod_shield_v4_epi: carquois([['F', 'T'], pennePlume, 'silver'], (e) => { toison(e, 'F', -26, 13, 12); bague(e, 'T', 18); tete(e, 0, 3, 0.74, 'F', 'loup', 'A'); }),
  rod_shield_v4b_epi: carquois([['F', 'A'], pennePlume, 'gold'], (e) => { bague(e, 'T', -27, 5); e.at(0, -3, 0, 0.94, 0.94, (g) => sigle(g, 'aigle', 0, 0, 1, 'T')); gemme(e, 0, -3, 2.4, 3.2, 'A'); bague(e, 'T', 16, 5); }, { dos: (e) => { for (const s of [-1, 1]) aile(e, s * 5, -10, s * -46, 0.56, 'F', s as 1 | -1); } }),
  rod_shield_t6: carquois([['T', 'A'], pennePlume, 'silver'], (e) => { toison(e, 'F', -25, 11, 8); e.at(0, 2, 0, 0.8, 0.8, (g) => sigle(g, 'cerf', 0, 0, 1, 'T', 'A')); bague(e, 'T', 17); clou(e, 0, 20, 1.8, 'A'); }, { dos: (e) => { for (const s of [-1, 1]) cordon(e, `M${s * 6} -22 C${s * 14} -26 ${s * 13} -36 ${s * 18} -44 M${s * 12} -30 C${s * 18} -31 ${s * 21} -34 ${s * 23} -38`, 2.8, 'bone'); } }),
  rod_shield_v5_leg: carquois([['A', 'T'], penneCristal, 'gold'], (e) => { bague(e, 'T', -27, 5); S(e, etoileD(4, 13, 4), 'T', { d: 1.4, lw: 1.7 }); gemme(e, 0, 0, 3, 3.8, 'A'); bague(e, 'T', 17, 5); }, { over: [ovl('M-9 12 C-2 6 2 18 9 10', 3, 'b', 1, 'gemG'), ovl('M-9 -14 C-2 -20 2 -8 9 -16', 3, 'b', 1, 'gemP')] }),
  rod_shield_t7: carquois([['F', 'T'], penneLune, 'gold'], (e) => { bague(e, 'T', -27, 5); sigle(e, 'lune', 0.6, -4, 0.62, 'T', 'A'); for (const [x, y] of [[-3, 9], [3, 12]]) etoile(e, x, y, 2.2, 'T'); bague(e, 'T', 18, 5); S(e, 'M-3.6 27 L3.6 27 L0 34 Z', 'T', { d: 1, lw: 1.6 }); }),

  /* ---------- trophées ---------- */
  bers_shield_t1: trophee((e) => { lienT(e, 'C', 8); S(e, 'M-9 12 C-14 20 -13 30 0 30 C13 30 14 20 9 12 C4 9 -4 9 -9 12 Z', 'M', { d: 3, lw: 2.1 }).l('M-6 14 C-7 18 -8 21 -8 24 M6 14 C7 18 8 21 8 24', 1.2); cordon(e, 'M-8.6 12 C-3 14.6 3 14.6 8.6 12', 2, 'rope'); for (const [x, y] of [[-3, 24.4], [4, 26]]) S(e, rond(x, y, 3.4), 'gold', { d: 1, lw: 1.4 }); crane(e, 9, 9, 0.56, 'bone'); }),
  bers_shield_v1_com: trophee((e) => { lienT(e, 'C'); for (const s of [-1, 1]) corne(e, s * 6, 10, s * 26, 0.46, 'T', s as 1 | -1); e.at(0, 15, 0, 1.06, 1.06, (g) => crane(g, 0, 0, 1, 'bone')); }),
  bers_shield_t2: trophee((e) => { lienT(e, 'C'); e.at(0, 16, 0, 1.12, 1.12, (g) => sigle(g, 'sanglier', 0, 0, 1, 'F', 'gemY')); S(e, 'M-10 2 L-6 7 L0 4 L6 7 L10 2 L7 10 L-7 10 Z', 'F*0.8', { d: 1.4, lw: 1.7 }); }),
  bers_shield_v2_unc: trophee((e) => { lienT(e, 'C'); S(e, 'M-3 16 C-12 22 -10 34 -3 41 C0 36 6 32 4 18 Z', 'F', { d: 2.2, lw: 1.9 }).l('M-6 24 L-5 32 M-1 24 L-1 33', 1.1); tete(e, 0, 12, 1.02, 'M', 'loup', 'A'); }),
  bers_shield_t3: trophee((e) => { lienT(e, 'C'); S(e, 'M-9 6 C-12 14 -12 20 -9 24 C-4 28 5 28 9 24 C12 19 11 12 8 6 C3 3 -4 3 -9 6 Z', 'M', { d: 3, lw: 2.1 }); S(e, 'M0 12.6 C5.6 12.6 6.6 18.6 3 19.4 C1 19.8 -1 19.8 -3 19.4 C-6.6 18.6 -5.6 12.6 0 12.6 Z', 'M*0.55', { d: 0, lw: 1.4 }); for (const [x, y] of [[-7, 20], [-2.6, 22.6], [2.6, 22.6], [7, 20]]) S(e, rond(x, y, 1.9), 'M*0.55', { d: 0, lw: 1.1, wo: 0 }); for (const [x, y] of [[-7, 24], [-2.4, 26.4], [2.4, 26.4], [7, 24]]) croc(e, x, y, x * -1.4, 4.4, 11, 'T'); S(e, 'M-9 4 L9 4 L8.6 9 L-8.6 9 Z', 'C', { d: 1.2, lw: 1.7 }); clou(e, 0, 6.5, 1.7, 'A'); }),
  bers_shield_v3_rar: trophee((e) => { chaine(e, [[0, -1], [0, 7]], 2, 'iron'); e.at(0, 18, 0, 1.06, 1.06, (g) => sigle(g, 'enclume', 0, 0, 1, 'darkiron', 'T')); e.l('M-8 30 L-8 31 M0 32 L0 33 M7 30 L7 31', 2.4, 'A.l'); }),
  bers_shield_t4: trophee((e) => { chaine(e, [[0, -1], [-7, 9]], 2, 'T'); chaine(e, [[0, -1], [7, 12]], 2, 'T'); crane(e, -8, 18, 0.8, 'bone', 'gemR.b'); S(e, 'M-1 22 C-2 8 18 8 17 22 L17 29 L12 30 L11 23 L5 23 L4 30 L-1 29 Z', 'T', { d: 2.4, lw: 2 }); S(e, 'M7 9 C5 2 9 -2 15 -2 C12 3 12 6 11 10 Z', 'A', { d: 1.2, lw: 1.7 }); e.l('M2 14 L6 19 L3 21', 1.4, 'ink'); }),
  bers_shield_t5: trophee((e) => { chaine(e, [[0, -1], [0, 7]], 2, 'T'); S(e, 'M-3 5 L9 7 L14 17 L10 30 L-2 35 L-12 27 L-13 14 Z', 'A', { d: 3, lw: 2.1, over: [ov('M-3 5 L-13 14 L-12 27 L-5 20 L-4 11 Z', 'l', 0.7), ovl('M-4 11 L9 7 M-4 11 L-5 20 L10 30 M-5 20 L-2 35', 1, 'l', 0.9)] }); e.at(1, 19, 0, 0.72, 0.72, (g) => crane(g, 0, 0, 1, 'bone', 'gemB.l')); for (const [x, h] of [[-8, 7], [-2, 10], [5, 7]]) S(e, `M${x - 2} 31 L${x} ${32 + h} L${x + 2} 31 Z`, 'A', { d: 0.8, lw: 1.5 }); }),
  bers_shield_v4_epi: trophee((e) => { chaine(e, [[0, -1], [0, 5]], 2, 'T'); e.at(0, 17, 0, 1.12, 1.12, (g) => sigle(g, 'dragon', 0, 0, 1, 'M', 'A')); S(e, 'M-5 3 L5 3 L6 8 L-6 8 Z', 'T', { d: 1.2, lw: 1.7 }); for (const s of [-1, 1]) croc(e, s * 4, 28, s * -10, 4, 9, 'bone'); }),
  bers_shield_v4b_epi: trophee((e) => { chaine(e, [[0, -1], [0, 5]], 2, 'T'); for (const s of [-1, 1]) corne(e, s * 6, 9, s * 30, 0.44, 'T', s as 1 | -1); e.at(0, 15, 0, 1.12, 1.12, (g) => crane(g, 0, 0, 1, 'M*1.3', 'A.l')); e.ll('M-2 3 L0 8 L-3 11 M7 10 L4 6 M-7 20 L-3 23 L-3 27', 1.4, 'A.l'); }),
  bers_shield_t6: trophee((e) => { chaine(e, [[-11, 8], [0, 0], [11, 8]], 2.2, 'T'); chaine(e, [[0, 0], [0, 14]], 2.2, 'T'); crane(e, -11, 15, 0.72, 'bone', 'A.b'); crane(e, 11, 15, 0.72, 'bone', 'A.b'); crane(e, 0, 23, 0.94, 'T', 'A.b'); for (const [x, y] of [[-11, 24], [1, 36], [11, 25]]) S(e, `M${x} ${y - 4} C${x + 2.4} ${y} ${x + 2} ${y + 2.6} ${x} ${y + 2.6} C${x - 2} ${y + 2.6} ${x - 2.4} ${y} ${x} ${y - 4} Z`, '#B4232C', { d: 0.7, lw: 1.3 }); }),
  bers_shield_v5_leg: trophee((e) => { flamme(e, -7, 12, 0.52, 'A', 'F'); flamme(e, 8, 12, 0.5, 'A', 'F'); flamme(e, 0, 8, 0.6, 'A', 'F'); for (const s of [-1, 1]) corne(e, s * 6, 12, s * 30, 0.5, 'T', s as 1 | -1); e.at(0, 18, 0, 1.14, 1.14, (g) => crane(g, 0, 0, 1, 'M', 'F.l')); gemme(e, 0, 7.6, 2.4, 3.2, 'A'); }),
  bers_shield_t7: trophee((e) => { chaine(e, [[0, -1], [0, 4]], 2.2, 'T'); for (const [x, y, r] of [[-13, 18, -40], [13, 18, 40], [-9, 28, -20], [9, 28, 20]]) e.at(x, y, r + 180, 1, 1, (g) => S(g, 'M-2.8 4 L-2.8 -6 L0 -11 L2.8 -6 L2.8 4 Z', 'A', { d: 1, lw: 1.6 })); tete(e, 0, 13, 1.2, 'M*1.2', 'loup', 'A'); S(e, rond(0, 30, 5.4), 'gemY', { d: 1.6, lw: 1.7 }); for (const s of [-1, 1]) croc(e, s * 4.4, 23, s * -6, 3.6, 9, 'bone'); }),

  /* ---------- dagues de main gauche ---------- */
  assa_shield_t1: dague((e) => { lame(e, [[-10, 4.4], [-30, 4.8], [-38, 5]], 'iron', { arete: 0.2 }); S(e, 'M-5 -37 L-2.4 -44 L0 -39 L2.6 -47 L5 -37 Z', 'iron', { d: 1.2, lw: 1.8 }); gardeE(e, 'barre', -8, 9, 'T'); poignee(e, -6, 11, 3.6, 'tissu', 'F'); pommeau(e, 13, 'ecrou', 'iron'); }),
  assa_shield_v1_com: dague((e) => { lame(e, [[-10, 4], [-34, 4.4, 0.6], [-46, 2.4, 1.8], [-52, 0, 3]], 'T', { arete: -0.3 }); gardeE(e, 'barre', -8, 8, 'T'); poignee(e, -6, 11, 3.8, 'cuir', 'M', 'rope'); S(e, 'M7 -9 C15 -5 15 9 4 14 L3 11 C10 7 10 -3 5 -6 Z', 'T', { d: 1.3, lw: 1.8 }); pommeau(e, 13, 'rond', 'T'); }),
  assa_shield_t2: dague((e) => { lame(e, [[-10, 2.6], [-44, 1.8], [-60, 0]], 'T', { arete: 0 }); gardeE(e, 'lune', -8, 13, 'T', 'A'); poignee(e, -6, 11, 3, 'fil', 'M', 'T'); pommeau(e, 13, 'gemme', 'T', 'A'); }),
  assa_shield_v2_unc: dague((e) => { lame(e, [[-10, 3], [-24, 6], [-38, 5], [-54, 0]], 'M', { lisse: true, arete: 0 }); serpent(e, 'M-8 -6 C-12 -12 0 -14 4 -20 C7 -26 -4 -28 -3 -33', 3.6, 'brass', [-2.4, -35, 10], 'gemR'); gardeE(e, 'volutes', -8, 11, 'T', 'A'); poignee(e, -6, 11, 3.4, 'ecailles', 'C'); pommeau(e, 13, 'anneau', 'T'); }),
  assa_shield_t3: dague((e) => { lame(e, [[-9, 4], [-24, 4.6, 3], [-38, 3.6, 2], [-52, 0, -7]], 'A*0.86', { lisse: true, arete: 0.2 }); for (const [y, w] of [[-7, 7.4], [-12, 6.4]]) S(e, `M${-w} ${y} C${-w} ${y - 5} ${w} ${y - 5} ${w} ${y} C${w * 0.5} ${y + 2.6} ${-w * 0.5} ${y + 2.6} ${-w} ${y} Z`, 'M', { d: 1.4, lw: 1.8 }); for (const s of [-1, 1]) S(e, `M${s * 6} -8 C${s * 14} -8 ${s * 15} -16 ${s * 11} -21 C${s * 11} -15 ${s * 9} -13 ${s * 6} -12 Z`, 'M', { d: 1.3, lw: 1.7 }); poignee(e, -5, 11, 3.6, 'os', 'M*1.2'); pommeau(e, 13, 'pointe', 'T'); }),
  assa_shield_v3_rar: dague((e) => { lame(e, [[-10, 2.6], [-46, 2.2], [-56, 0]], 'steel', { arete: 0 }); S(e, 'M-3 -6 L3 -6 L3 -9 C10 -9 9 -15 10 -27 L13 -29 C15 -14 15 -4 4 -3 L-4 -3 C-15 -4 -15 -14 -13 -29 L-10 -27 C-9 -15 -10 -9 -3 -9 Z', 'M', { d: 1.8, lw: 1.9 }); gemme(e, 0, -6, 2.4, 3, 'A'); poignee(e, -3, 12, 3.4, 'croise', 'C', 'M'); pommeau(e, 14, 'rond', 'T'); }),
  assa_shield_t4: dague((e) => { S(e, 'M-3.4 -9 L3.4 -9 L3.8 -34 C-4 -34 -15 -30 -21 -17 C-24 -34 -8 -47 6 -45 C9 -42 8.6 -36 3.8 -30 Z', 'T', { d: 2, lw: 2, over: [ovl('M-19.6 -23 C-15 -35 -4 -40 4 -39', 1.6, 'l', 1)] }); crane(e, 0, -10, 0.62, 'bone', 'A.b'); poignee(e, -4, 13, 3.4, 'cuir', 'C', 'T'); pommeau(e, 15, 'pointe', 'T'); }),
  assa_shield_t5: dague((e) => { lame(e, [[-10, 5], [-34, 4.6], [-54, 0]], 'F', { arete: 0, bord: '#1F2731', fil: false }); gardeE(e, 'disque', -8, 8.6, 'T', 'A'); poignee(e, -6, 11, 3.6, 'croise', 'C', 'F'); pommeau(e, 13, 'rond', 'T'); }),
  assa_shield_v4_epi: dague((e) => { lame(e, [[-10, 4.2], [-40, 4.2, 0.6], [-50, 3.4, 1.4], [-56, 0, 4]], 'steel', { arete: -0.4 }); S(e, 'M-3.6 -12 L3.6 -12 L3.6 -17 L-3.6 -17 Z', 'T', { d: 0.9, lw: 1.5 }); gardeE(e, 'carree', -8, 9, 'T', 'A'); poignee(e, -6, 12, 3.8, 'croise', 'A', 'T'); pommeau(e, 14, 'ecrou', 'T'); cordon(e, 'M2 15 C8 16 6 22 10 25', 1.8, 'A'); S(e, 'M8 24 L13 24 L14 34 L7 34 Z', 'A', { d: 1, lw: 1.6 }); }),
  assa_shield_v4b_epi: dague((e) => { lame(e, [[-12, 3], [-26, 5.4], [-40, 4], [-56, 0]], 'M*1.2', { lisse: true, arete: 0, bord: 'A' }); for (const [r, k] of [[-74, 0.9], [74, 0.9], [-42, 1], [42, 1]]) e.at(0, -7, r, k, k, (g) => S(g, 'M0 2 C-5 -3 -4.4 -11 0 -16 C4.4 -11 5 -3 0 2 Z', 'C*1.5', { d: 1.2, lw: 1.6 })); clou(e, 0, -7, 2.8, 'A'); poignee(e, -4, 11, 3.2, 'fil', 'C', 'T'); pommeau(e, 13, 'fleur', 'T', 'A'); }),
  assa_shield_t6: dague((e) => e.at(0, -12, 0, 1, 1, (q) => { lame(q, [[-8, 4], [-28, 4.4], [-48, 0]], 'C*1.3', { arete: 0, bord: 'T' }); S(q, etoileD(12, 11, 7.4), 'T', { d: 1.6, lw: 1.8 }); S(q, rond(0, 0, 6), 'C', { d: 1.2, lw: 1.5 }); S(q, 'M-3.4 -3.4 C1 -5.6 5 -2 4.6 2 C3 -1 0 -3 -3.4 -3.4 Z', 'A', { d: 0, lw: 0.9, wo: 0 }); poignee(q, 7, 22, 3.2, 'croise', 'M', 'A'); pommeau(q, 24, 'lune', 'T'); })),
  assa_shield_v5_leg: dague((e) => e.at(0, -7, 0, 1, 1, (q) => { lame(q, [[-10, 3.4], [-34, 4], [-54, 0]], 'A', { arete: 0, flamme: [1.2, 4] }); for (const s of [-1, 1]) S(q, `M${s * 5} -8 C${s * 14} -8 ${s * 14} -20 ${s * 10} -31 C${s * 20} -22 ${s * 21} -4 ${s * 6} -2 Z`, 'T', { d: 1.6, lw: 1.9 }); q.at(0, -5, 0, 0.66, 0.66, (g) => sigle(g, 'oni', 0, 0, 1, 'M*1.24', 'A')); poignee(q, 3, 17, 3.4, 'croise', 'M', 'T'); pommeau(q, 19, 'griffe', 'T', 'A'); })),
  assa_shield_t7: dague((o) => o.at(0, -7, 0, 1, 1, (e) => { for (const [x, y, r, h] of [[0, -46, 4, 15], [-2.4, -31, -8, 13], [2.6, -20, 9, 12]]) e.at(x, y, r, 1, 1, (g) => S(g, `M-5 6 L-4 -4 L0 ${-h} L4.6 -3 L3.4 7 L-1 4 Z`, 'A', { d: 1.6, lw: 1.8, over: [ov(`M-5 6 L-4 -4 L0 ${-h} L-1 4 Z`, 'l', 0.7)] })); for (const s of [-1, 1]) S(e, `M${s * 3} -4 L${s * 15} -13 L${s * 10} -4 L${s * 13} 2 L${s * 3} 1 Z`, 'M*1.3', { d: 1.4, lw: 1.8 }); e.at(0, -3, 90, 0.44, 0.44, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'A')); poignee(e, 3, 17, 3.2, 'nu', 'C*1.6'); pommeau(e, 19, 'gemme', 'T', 'A'); })),
};

/* ================= Port ================= */
const DEFAUT: Record<string, string> = { shield: 'rondache_bois', focus: 'arca_shield_t1', quiver: 'rod_shield_t1', trophy: 'bers_shield_v1_com', blade: 'assa_shield_v1_com' };
/** La pièce, ou celle de base de sa famille. */
const pieceDe = (id: string, famille = 'shield'): Piece => MAIN_GAUCHE[id] ?? MAIN_GAUCHE[DEFAUT[famille] ?? 'rondache_bois'];
/** Cette pièce a-t-elle son propre dessin ? */
export const mainGaucheDessinee = (id: string) => id in MAIN_GAUCHE;
/** Pièce de main gauche, posée à l'origine du repère courant. */
export function dessineMainGauche(dc: DC, id: string, vue: 'face' | 'profil', famille?: string, far = false) {
  peindre(dc, formes(id, vue, famille), pieceDe(id, famille).pal ?? palDe(id), far);
}
const formes = (id: string, vue: 'face' | 'profil', famille?: string) => garde(`mg|${id}|${vue}`, (e) => pieceDe(id, famille).g(e, vue === 'face'));
export const cadreMainGauche = (id: string, vue: 'face' | 'profil', famille?: string) => cadreDe(formes(id, vue, famille));
