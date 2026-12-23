// Éléments de casque. Chacun sait se dessiner dans les deux vues :
//   de profil (combat)  : haut du cou en 0, visage vers +x, œil en (27.7, -43), sommet du crâne vers -78 ;
//   de face (Cellule)   : bas du menton en 0, yeux en (±13.6, -28), sommet du crâne vers -80.
import { ink, INK, solid } from '../core';
import { aile, cadreDe, clou, corne, croc, elargie, Etabli, etoileD, feuille, Fini, flamme, gemme, n1, ov, Over, peindre, plume, poly, Pt, rond } from '../forge';
import { cordon, sigle, Sigle, ton } from './sigles';

/** L'établi et la vue en cours (f : de face). */
export interface K {
  e: Etabli;
  f: boolean;
}
export const S = (e: Etabli, d: string, m: string, o: Fini = {}) => e.s(d, m, { d: 2.6, rim: 1.3, lw: 2, wo: 0.9, ...o });
const G = { d: 6, rim: 2.2, lw: 2.4 };
export const pts = (e: Etabli, P: Pt[], r: number, m: string) => P.forEach(([x, y]) => clou(e, x, y, r, m));

/** Un élément souple : il se balance autour de son attache. */
export function balance(k: K, px: number, py: number, amp: number, g: (h: K) => void) {
  const sub = new Etabli();
  g({ ...k, e: sub });
  k.e.f((dc, pal, far) => {
    const c = dc.ctx;
    c.save();
    c.translate(px, py);
    c.rotate(k.f ? Math.sin(dc.t * 2.2) * 0.04 * Math.sign(amp) : dc.crest * amp);
    c.translate(-px, -py);
    peindre(dc, sub.ops, pal, far);
    c.restore();
  }, elargie(cadreDe(sub.ops), 12));
}

/* ================= Regard ================= */
/** Ouverture du casque : fond sombre, et l'œil du combattant derrière (ou une lueur). */
export function regard(k: K, dP: string, dF: string, lueur?: string) {
  const p = k.e.trace(k.f ? dF : dP);
  const place = elargie(k.e.vu(), 1.5);
  k.e.f((dc) => {
    const c = dc.ctx;
    solid(c, p, '#1E120E');
    c.save();
    c.clip(p);
    const ferme = dc.face === 'hurt' || dc.face === 'ko' || dc.blink;
    if (lueur) {
      for (const [x, y, s] of k.f ? [[-13.6, -28, 1], [13.6, -28, -1]] : [[28, -43.4, 1]]) {
        const o = new Path2D(ferme ? `M${x - 6} ${y} L${x + 6} ${y}` : k.f ? `M${x - 7 * s} ${y - 3.6} L${x + 7 * s} ${y + 1.4} C${x + 3 * s} ${y + 4.4} ${x - 5 * s} ${y + 3.6} ${x - 7 * s} ${y - 3.6} Z` : `M${x - 8} ${y - 4} L${x + 6} ${y + 1} C${x + 2} ${y + 4.6} ${x - 6} ${y + 4} ${x - 8} ${y - 4} Z`);
        if (ferme) ink(c, o, 2, lueur);
        else {
          solid(c, o, lueur);
          c.globalAlpha = 0.85;
          solid(c, new Path2D(rond(x + (k.f ? 0 : 0.6), y + 0.8, 1.5)), '#FFFFFF');
          c.globalAlpha = 1;
        }
      }
    } else dc.yeux?.();
    c.restore();
    ink(c, p, 1.6, INK);
  }, place, true);
}

/* ================= Coques ================= */
const HAUT_F = 'M-38.6 -45 C-40.6 -70 -27 -92 0 -93 C27 -92 40.6 -70 38.6 -45 C20 -52 -20 -52 -38.6 -45 Z';
const HAUT_P = 'M-35 -48 C-37.6 -70 -20 -87 4 -88 C28 -88.6 43.6 -74 42.6 -57 L42 -53 C18 -60 -8 -60 -35 -48 Z';
const POINTU_F = 'M-38.6 -45 C-40 -66 -29 -82 -10 -90 L0 -110 L10 -90 C29 -82 40 -66 38.6 -45 C20 -52 -20 -52 -38.6 -45 Z';
const POINTU_P = 'M-35 -48 C-37 -66 -25 -81 -7 -87 L0 -106 L13 -88 C32 -84 43.6 -72 42.6 -57 L42 -53 C18 -60 -8 -60 -35 -48 Z';
export interface Bol {
  /** couvre-nuque, garde-joues, nasal, bord, arête : matière de chacun */
  nuque?: string;
  joues?: string;
  nasal?: string;
  bord?: string;
  arete?: string;
  rivets?: string;
  pointu?: boolean;
  over?: (f: boolean) => Over[];
}
/** Casque ouvert : il laisse voir le visage. */
export function bol(k: K, m: string, o: Bol = {}) {
  const { e } = k;
  if (k.f) {
    if (o.nuque) e.duo((g) => S(g, 'M-37 -44 L-47 -15 C-41 -8 -33 -6 -27 -8 L-27 -42 Z', o.nuque!, { d: 3 }));
    e.s(o.pointu ? POINTU_F : HAUT_F, m, { ...G, over: [ov('M-30 -58 C-30 -74 -20 -85 -6 -88 C-16 -80 -21 -70 -22 -57 C-25 -56 -28 -56 -30 -58 Z', 'l', 0.42), ...(o.over?.(true) ?? [])] });
    if (o.arete) S(e, 'M-3.6 -93 C-1 -95 1 -95 3.6 -93 L4.2 -51 L-4.2 -51 Z', o.arete, { d: 1.4, lw: 1.8 });
    if (o.joues) e.duo((g) => {
      S(g, 'M-39 -47 L-25 -49 C-25 -36 -22 -22 -16 -9 C-22 -2 -31 -4 -35.6 -14 C-39 -25 -39.6 -36 -39 -47 Z', o.joues!, { d: 2.8 });
      g.l('M-34 -42 C-34 -30 -31 -19 -25 -10', 1.1);
    });
    if (o.nasal) S(e, 'M-5 -53 L5 -53 L3.8 -22 L0 -16 L-3.8 -22 Z', o.nasal, { d: 1.6 });
    if (o.bord) S(e, 'M-40.6 -53 C-22 -59.6 22 -59.6 40.6 -53 L40.6 -44.6 C22 -51.2 -22 -51.2 -40.6 -44.6 Z', o.bord, { d: 2.2 });
    if (o.rivets) pts(e, [[-34, -50.6], [-20, -54], [-7, -55.2], [7, -55.2], [20, -54], [34, -50.6]], 1.7, o.rivets);
  } else {
    if (o.nuque) S(e, 'M-33 -52 C-41 -44 -47 -33 -53 -20 C-44 -13 -32 -11 -19 -14 L-17 -46 Z', o.nuque, { d: 3.2 });
    e.s(o.pointu ? POINTU_P : HAUT_P, m, { ...G, over: [ov('M-14 -76 C-4 -84 12 -86 24 -80 C12 -80 0 -76 -7 -67 C-12 -68 -15 -72 -14 -76 Z', 'l', 0.42), ...(o.over?.(false) ?? [])] });
    if (o.arete) S(e, 'M-32 -68 C-22 -89 6 -97 28 -88 L25.6 -82 C6 -89 -14 -83 -26 -64 Z', o.arete, { d: 1.6, lw: 1.8 });
    if (o.joues) {
      S(e, 'M-15 -54 L9 -57 C12.6 -46 14.6 -35 13.6 -24 C11.6 -14 4 -9 -4 -10 C-11 -19 -15 -36 -15 -54 Z', o.joues, { d: 2.8 });
      e.l('M3.6 -52 C7 -42 8.6 -32 6.6 -21', 1.1);
    }
    if (o.nasal) S(e, 'M31.6 -60 L43 -58.6 L47 -35 L41.4 -32.6 Z', o.nasal, { d: 1.6 });
    if (o.bord) S(e, 'M-37.4 -53.6 C-8 -66.8 18 -67.2 44.8 -60.8 L43.8 -52.4 C18 -59.4 -8 -59.4 -36 -45 Z', o.bord, { d: 2.2 });
    if (o.rivets) pts(e, [[-31, -52.6], [-18, -58], [-4, -61.4], [11, -62.6], [26, -61.6], [39, -58.6]], 1.7, o.rivets);
  }
}
export type Ferme = 'corinthe' | 'heaume' | 'bec' | 'barbute' | 'grille' | 'cloche';
const OEIL_P = 'M14.6 -45 C18 -53 31 -53.6 37.4 -45.4 C35 -36.6 23 -34.4 14.6 -45 Z';
const OEIL_F = 'M-25.4 -35.4 C-17 -39.8 -7.6 -38.8 -4.2 -35 L-4.8 -22 C-9.4 -18.6 -18 -18.6 -24.4 -22 Z M25.4 -35.4 C17 -39.8 7.6 -38.8 4.2 -35 L4.8 -22 C9.4 -18.6 18 -18.6 24.4 -22 Z';
/** Casque fermé : `t` la garniture, `lueur` la couleur du regard. */
export function ferme(k: K, forme: Ferme, m: string, t: string, lueur?: string) {
  const { e } = k;
  if (forme === 'corinthe') {
    if (k.f) {
      e.s('M-39 -36 C-41 -66 -27 -92 0 -93 C27 -92 41 -66 39 -36 L38 -2 C34 5 24 9 13 9 L7.4 -14 C4 -17 -4 -17 -7.4 -14 L-13 9 C-24 9 -34 5 -38 -2 Z', m, { ...G, over: [ov('M-31 -56 C-30 -74 -20 -85 -6 -88 C-16 -80 -21 -70 -22 -55 Z', 'l', 0.4)] });
      regard(k, '', OEIL_F, lueur);
      S(e, 'M-29.6 -42 C-16 -47 -5 -45 0 -40 C5 -45 16 -47 29.6 -42 L28.4 -36 C16 -41 5 -39 3 -34 L2.4 -19 L0 -15 L-2.4 -19 L-3 -34 C-5 -39 -16 -41 -28.4 -36 Z', t, { d: 1.6 });
    } else {
      e.s('M-37 -40 C-39 -64 -24 -86 2 -88 C28 -90 44 -74 44.4 -57 L48 -34 C47.6 -29.6 45 -28 41.4 -28.4 L36 -29 C31 -29 28.6 -26 28 -21 L27 -7 C26.6 -3 25 0 21.6 2 C12 0.6 2 -4 -6 -9 C-14 -14 -24 -14.4 -37 -11 C-43 -15 -45 -22 -41.6 -31 Z', m, { ...G, over: [ov('M-14 -76 C-4 -84 12 -86 24 -80 C12 -80 0 -76 -7 -67 Z', 'l', 0.4)] });
      regard(k, OEIL_P, '', lueur);
      S(e, 'M4 -52 C16 -60 32 -60 45 -53 L47 -36 L42.4 -34 L40 -48 C30 -55 18 -54 7 -47 Z', t, { d: 1.6 });
      e.l('M2 -34 C5 -24 10 -14 18 -6', 1.3);
    }
  } else if (forme === 'heaume') {
    if (k.f) {
      e.s('M-39 -8 L-41 -58 C-40 -78 -28 -88 -14 -90 L14 -90 C28 -88 40 -78 41 -58 L39 -8 C22 7 -22 7 -39 -8 Z', m, { ...G, over: [ov('M-32 -14 L-34 -58 C-33 -72 -26 -80 -16 -82 C-23 -72 -25 -58 -24 -12 Z', 'l', 0.36)] });
      regard(k, '', 'M-30 -35 L-3.4 -33 L-3.4 -24 L-30 -23 Z M30 -35 L3.4 -33 L3.4 -24 L30 -23 Z', lueur);
      S(e, 'M-3.8 -90 L3.8 -90 L3.8 3 L-3.8 3 Z', t, { d: 1.4 });
      S(e, 'M-41 -46 C-20 -50 20 -50 41 -46 L40.6 -38 C20 -42 -20 -42 -40.6 -38 Z', t, { d: 1.6 });
      pts(e, [[-33, -43], [-14, -45], [14, -45], [33, -43]], 1.6, m);
      e.duo((g) => g.l('M-12 -13 L-11.9 -13 M-20 -13 L-19.9 -13 M-28 -13.6 L-27.9 -13.6 M-12 -5 L-11.9 -5 M-20 -5 L-19.9 -5', 3.4, 'ink'));
    } else {
      e.s('M-36 -8 L-38 -58 C-37 -76 -24 -86 -8 -88 L20 -88 C34 -86 44 -76 46 -58 L49 -42 L43 -4 C26 6 -18 5 -36 -8 Z', m, { ...G, over: [ov('M0 -80 C12 -84 26 -82 34 -74 C24 -76 12 -74 6 -66 Z', 'l', 0.4)] });
      regard(k, 'M12 -48.6 L47.6 -48.6 L48 -38 L12 -38 Z', '', lueur);
      S(e, 'M-38 -60 C-10 -66 24 -66 46.4 -60 L47.8 -50 C24 -56 -10 -56 -38.4 -50 Z', t, { d: 1.8 });
      S(e, 'M29 -36.4 L37 -36.4 L34 2 L26.6 2.6 Z', t, { d: 1.4 });
      pts(e, [[-30, -56], [-10, -58.6], [10, -59.4], [30, -58]], 1.6, m);
      e.l('M8 -26 L8.1 -26 M16 -26 L16.1 -26 M8 -17 L8.1 -17 M16 -17 L16.1 -17 M8 -8 L8.1 -8 M16 -8 L16.1 -8', 3.4, 'ink');
    }
  } else if (forme === 'bec') {
    if (k.f) {
      e.s('M-39 -10 C-42 -40 -40 -66 -24 -84 L0 -104 L24 -84 C40 -66 42 -40 39 -10 C28 4 -28 4 -39 -10 Z', m, { ...G, over: [ov('M-31 -50 C-31 -68 -22 -80 -8 -88 C-15 -76 -20 -64 -21 -48 Z', 'l', 0.4)] });
      S(e, 'M-34 -46 C-20 -52 -8 -52 0 -56 C8 -52 20 -52 34 -46 L31 -18 C22 -8 12 2 0 12 C-12 2 -22 -8 -31 -18 Z', m, { d: 4, rim: 1.8 });
      regard(k, '', 'M-28 -36 C-20 -40 -10 -38 -3.6 -31 L-4.6 -24.6 C-12 -26 -20 -26 -27 -26.6 Z M28 -36 C20 -40 10 -38 3.6 -31 L4.6 -24.6 C12 -26 20 -26 27 -26.6 Z', lueur);
      e.l('M0 -54 L0 10', 1.7);
      e.duo((g) => g.l('M-8 -13 L-14 -14 M-7 -7 L-13 -8 M-6 -1 L-11 -2', 2, 'ink'));
      pts(e, [[-34, -32], [34, -32]], 3.4, t);
    } else {
      e.s('M-37 -12 C-42 -40 -36 -66 -18 -82 L2 -102 L18 -86 C34 -80 42 -68 42 -54 L36 -10 C20 0 -20 0 -37 -12 Z', m, { ...G, over: [ov('M-6 -78 C2 -84 14 -82 24 -75 C14 -74 4 -70 -2 -62 Z', 'l', 0.4)] });
      S(e, 'M2 -58 C16 -64 32 -62 42 -56 L64 -30 C60 -22 48 -12 34 -5 C22 -4 10 -8 4 -16 C-2 -28 -2 -44 2 -58 Z', m, { d: 4.4, rim: 1.8 });
      regard(k, 'M14 -47.6 C22 -52 34 -51 40.6 -46 L40 -38 C32 -39.6 22 -39.6 15 -38.6 Z', '', lueur);
      e.l('M44 -30 L48 -24 M37 -27 L42 -19 M30 -24 L35 -14', 2, 'ink');
      clou(e, 5, -38, 4, t);
    }
  } else if (forme === 'barbute') {
    if (k.f) {
      e.s('M-39 -6 C-42 -46 -34 -92 0 -94 C34 -92 42 -46 39 -6 C32 4 20 8 10 8 L6 -20 L25 -22 C28 -30 26 -38 20 -41 C12 -44 4 -42 0 -36 C-4 -42 -12 -44 -20 -41 C-26 -38 -28 -30 -25 -22 L-6 -20 L-10 8 C-20 8 -32 4 -39 -6 Z', m, G);
      regard(k, '', 'M-25 -22 C-28 -30 -26 -38 -20 -41 C-12 -44 -4 -42 0 -36 C4 -42 12 -44 20 -41 C26 -38 28 -30 25 -22 L6 -20 L-6 -20 Z', lueur);
      e.duo((g) => cordon(g, 'M-5 -20 L-25 -22 C-29 -31 -26 -40 -19 -42.6 C-11 -45 -3 -43 0 -37', 2.2, t));
    } else {
      e.s('M-37 -10 C-42 -40 -38 -86 4 -90 C30 -90 44 -74 44 -56 L42.6 -51 C32 -56 18 -54 13.6 -46 C13 -38 18 -33 26 -31.4 L38.4 -31.6 C38 -20 35 -8 29 3 C10 6 -18 1 -37 -10 Z', m, { ...G, over: [ov('M-14 -76 C-4 -84 12 -86 24 -80 C12 -80 0 -76 -7 -67 Z', 'l', 0.4)] });
      cordon(e, 'M43 -51.6 C32 -56.6 18 -54.6 13.6 -46 C13 -38 18 -33 26 -31.4 L38.4 -31.6 C38 -20 35 -8 29 3', 2.2, t);
    }
  } else if (forme === 'grille') {
    if (k.f) {
      e.s('M-40 -20 C-42 -66 -28 -92 0 -93 C28 -92 42 -66 40 -20 L34 2 C22 8 -22 8 -34 2 Z', m, G);
      regard(k, '', 'M-29 -40 C-14 -45 14 -45 29 -40 L26 -8 C14 -2 -14 -2 -26 -8 Z', lueur);
      for (const x of [-19, -9.4, 0, 9.4, 19]) S(e, `M${x - 2} -43 L${x + 2} -43 L${x * 0.94 + 2} -3 L${x * 0.94 - 2} -3 Z`, t, { d: 0.8, lw: 1.5, rim: 0.8 });
      S(e, 'M-41 -50 C-20 -56 20 -56 41 -50 L40 -40 C20 -46 -20 -46 -40 -40 Z', t, { d: 2 });
    } else {
      e.s('M-37 -12 C-42 -44 -36 -84 4 -88 C30 -89 45 -74 45 -56 L45 -14 L34 2 C14 6 -20 0 -37 -12 Z', m, G);
      regard(k, 'M10 -51 C22 -55 36 -55 45 -52 L45 -14 L34 -4 C24 -3 16 -5 11 -9 Z', '', lueur);
      for (const [x, b] of [[14, -6], [24, -3], [34.6, -4], [43.4, -13]] as const) S(e, `M${x - 2} -54 L${x + 2} -54 L${x + 2} ${b} L${x - 2} ${b} Z`, t, { d: 0.8, lw: 1.5, rim: 0.8 });
      S(e, 'M-38 -58 C-10 -66 24 -66 47 -59 L46.6 -50 C24 -57 -10 -57 -38.6 -48 Z', t, { d: 2 });
    }
  } else {
    // cloche : un seau d'acier fendu d'une croix
    if (k.f) {
      e.s('M-43 0 C-44 -30 -40 -62 -30 -80 C-20 -94 20 -94 30 -80 C40 -62 44 -30 43 0 C24 8 -24 8 -43 0 Z', m, { ...G, d: 7, over: [ov('M-35 -8 C-36 -36 -32 -62 -23 -77 C-18 -82 -12 -84 -8 -85 C-20 -64 -26 -40 -25 -4 Z', 'l', 0.36)] });
      regard(k, '', 'M-29 -34 L-4 -34 L-4 -52 L4 -52 L4 -34 L29 -34 L29 -23 L4 -23 L4 -2 L-4 -2 L-4 -23 L-29 -23 Z', lueur);
      cordon(e, 'M-41 -4 C-22 3 22 3 41 -4', 3, t);
    } else {
      e.s('M-40 -2 C-43 -32 -38 -64 -26 -80 C-14 -92 26 -92 36 -78 C45 -62 49 -30 48 -2 C28 7 -20 7 -40 -2 Z', m, { ...G, d: 7, over: [ov('M-4 -82 C8 -86 22 -84 28 -78 C18 -78 8 -72 2 -60 Z', 'l', 0.4)] });
      regard(k, 'M14 -50 L24 -50 L24 -63 L32 -63 L32 -50 L48 -50 L48.4 -37 L32 -37 L32 -4 L24 -4 L24 -37 L14 -37 Z', '', lueur);
      cordon(e, 'M-38.6 -6 C-18 2 26 2 46.6 -6', 3, t);
    }
  }
}

/* ================= Cimiers ================= */
/** Éventail de crins, au bord festonné. */
function eventail(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, icx: number, icy: number, irx: number, iry: number): [string, string] {
  const R = Math.PI / 180;
  const p = (a: number, q: number): Pt => [cx + Math.cos(a * R) * rx * q, cy + Math.sin(a * R) * ry * q];
  const i = (a: number): Pt => [icx + Math.cos(a * R) * irx, icy + Math.sin(a * R) * iry];
  const s = ([x, y]: Pt) => `${n1(x)} ${n1(y)}`;
  let d = `M${s(i(a0))} L${s(p(a0, 1))}`;
  let l = '';
  for (let j = 0; j < n; j++) {
    const [am, ae] = [a0 + ((a1 - a0) * (j + 0.5)) / n, a0 + ((a1 - a0) * (j + 1)) / n];
    d += ` Q${s(p(am, 1.1))} ${s(p(ae, 1))}`;
    if (j < n - 1) {
      const [A, B] = [i(ae), p(ae, 0.95)];
      l += `M${n1((A[0] + B[0]) / 2)} ${n1((A[1] + B[1]) / 2)} L${s(B)} `;
    }
  }
  for (let j = 0; j <= 12; j++) d += ` L${s(i(a1 + ((a0 - a1) * j) / 12))}`;
  return [d + ' Z', l];
}
export type Cimier = 'crin' | 'brosse' | 'transverse' | 'queue' | 'lame';
/** Cimier, posé derrière la coque. */
export function cimier(k: K, forme: Cimier, m: string, pied?: string) {
  balance(k, 2, -88, forme === 'queue' ? 1 : 0.7, ({ e, f }) => {
    const etroit = (h: number, w: number, cx = 0) => {
      e.s(`M${cx - w} -88 C${cx - w * 1.7} ${-88 - h * 0.45} ${cx - w} ${-88 - h * 0.85} ${cx} ${-88 - h} C${cx + w} ${-88 - h * 0.85} ${cx + w * 1.7} ${-88 - h * 0.45} ${cx + w} -88 Z`, m, { d: 3, rim: 1.5, lw: 2.2 });
      e.l(`M${cx} ${-88 - h * 0.86} L${cx} -92 M${cx - w * 0.6} ${-88 - h * 0.62} L${cx - w * 0.6} -92 M${cx + w * 0.6} ${-88 - h * 0.62} L${cx + w * 0.6} -92`, 1.2);
    };
    const large = (v: [string, string]) => e.s(v[0], m, { d: 4.6, rim: 1.8, lw: 2.4 }).l(v[1], 1.4);
    if (forme === 'crin') {
      if (f) etroit(45, 9.4);
      else large(eventail(-4, -72, 46, 48, -14, -206, 11, 0, -64, 26, 16));
    } else if (forme === 'brosse') {
      if (f) etroit(30, 8.6);
      else large(eventail(2, -74, 34, 31, -24, -190, 9, 3, -68, 24, 12));
    } else if (forme === 'transverse') {
      if (f) large(eventail(0, -80, 46, 40, -4, -176, 11, 0, -74, 28, 12));
      else etroit(34, 7.4, 1);
    } else if (forme === 'queue') {
      if (f) {
        e.s('M-5 -88 C-9 -106 9 -115 22 -106 C40 -97 50 -73 48 -46 C47 -31 44 -20 39 -11 C40 -33 37 -56 27 -72 C20 -82 12 -86 5 -87 Z', m, { d: 4, rim: 1.6, lw: 2.2 }).l('M10 -100 C26 -92 38 -72 41 -44 M18 -90 C28 -80 35 -64 38 -46', 1.2);
      } else e.s('M10 -88 C-4 -110 -42 -104 -56 -74 C-64 -54 -61 -30 -50 -8 C-50 -26 -47 -44 -39 -57 C-30 -70 -16 -76 2 -84 Z', m, { d: 4.4, rim: 1.7, lw: 2.3 }).l('M-4 -96 C-28 -96 -46 -78 -51 -50 M-14 -88 C-32 -82 -43 -66 -47 -46', 1.3);
    } else if (f) S(e, 'M-3.4 -88 C-3 -98 -1.4 -106 0 -112 C1.4 -106 3 -98 3.4 -88 Z', m, { d: 1.4 });
    else S(e, 'M-33 -60 C-34 -84 -12 -106 20 -101 C32 -98 39 -89 42 -78 C28 -88 -4 -88 -22 -60 Z', m, { d: 3, rim: 1.7 });
  });
  if (pied) k.f ? S(k.e, 'M-7 -92 C-6 -98 6 -98 7 -92 L6 -87 L-6 -87 Z', pied, { d: 1.4 }) : S(k.e, 'M-8 -88 C-6 -95 10 -95 12 -88 L10 -84 L-6 -84 Z', pied, { d: 1.6 });
}

/* ================= Cornes, ailes, bois ================= */
export type Cornes = 'taureau' | 'belier' | 'demon' | 'courtes' | 'dragon' | 'lune';
const CORNES: Record<Cornes, { p: string; pl: string; f: string; fl: string }> = {
  taureau: {
    p: 'M-8 -57 C-22 -59 -35 -69 -38 -86 C-39 -99 -33 -110 -22 -116 C-27 -106 -28 -97 -26 -88 C-23 -78 -13 -71 4 -69 Z', pl: 'M-17 -61 L-13 -71 M-28 -69 L-21 -77 M-36 -83 L-27 -84',
    f: 'M-31 -58 C-45 -56 -59 -64 -63 -88 C-65 -100 -60 -112 -51 -117 C-55 -106 -54 -97 -50 -88 C-46 -79 -39 -75 -29 -75 Z', fl: 'M-39 -58 L-37 -75 M-50 -64 L-44 -79 M-59 -76 L-51 -87',
  },
  courtes: {
    p: 'M-7 -62 C-18 -66 -24 -76 -23 -90 C-15 -84 -7 -78 6 -74 Z', pl: 'M-15 -66 L-9 -74 M-21 -75 L-15 -80',
    f: 'M-31 -62 C-43 -62 -51 -72 -52 -88 C-44 -81 -37 -77 -27 -75 Z', fl: 'M-38 -63 L-34 -76 M-46 -70 L-41 -79',
  },
  demon: {
    p: 'M0 -80 C-12 -92 -14 -112 -2 -128 C0 -114 6 -102 18 -90 Z', pl: 'M-6 -90 L8 -93 M-10 -101 L2 -104',
    f: 'M-20 -80 C-36 -90 -41 -110 -32 -128 C-28 -112 -20 -100 -6 -91 Z', fl: 'M-29 -88 L-16 -97 M-35 -99 L-25 -106',
  },
  dragon: {
    p: 'M-10 -78 C-28 -88 -48 -90 -66 -80 C-52 -96 -30 -103 -6 -93 Z', pl: 'M-22 -82 L-20 -96 M-35 -86 L-34 -96 M-48 -87 L-47 -91',
    f: 'M-28 -66 C-44 -72 -56 -88 -57 -110 C-47 -96 -36 -88 -20 -82 Z', fl: 'M-36 -70 L-28 -84 M-46 -79 L-39 -91',
  },
  belier: { p: '', pl: '', f: '', fl: '' },
  lune: { p: '', pl: '', f: '', fl: '' },
};
/**
 * Paire de cornes, à demander dans les deux couches (`loin` : couche arrière). De profil, la corne du fond
 * passe derrière la tête ; de face, les deux sortent de derrière la coque, ou du front (démon, bélier, lune).
 */
export function cornes(k: K, forme: Cornes, m: string, o: { loin?: boolean; s?: number } = {}) {
  const { e } = k;
  const s = o.s ?? 1;
  if (k.f && !o.loin !== (forme === 'demon' || forme === 'belier' || forme === 'lune')) return;
  if (forme === 'belier') {
    const d = 'M-2 -70 C-20 -84 -42 -72 -40 -48 C-38 -28 -14 -24 -9 -40 C-7 -50 -18 -56 -23 -48';
    const spire = (g: Etabli) => g.l(d, 17, 'ink').l(d, 13.4, m + '.s').l(d, 9.4, m + '.b').l(d, 3, m + '.l').l('M-16 -83 L-12 -70 M-32 -79 L-24 -68 M-46 -62 L-34 -58 M-47 -44 L-35 -46 M-38 -28 L-31 -38 M-20 -23 L-20 -35', 1.4, 'ink');
    if (k.f) e.duo((g) => g.at(-27, 8, 0, 0.8 * s, 0.86 * s, spire));
    else if (!o.loin) e.at(2, 6, 0, 0.94 * s, 0.94 * s, spire);
    return;
  }
  if (forme === 'lune') {
    // croissant doré de kabuto, dressé sur le front
    const d = 'M-4 -58 C-26 -66 -40 -88 -36 -120 C-28 -98 -16 -82 0 -78 C16 -82 28 -98 36 -120 C40 -88 26 -66 4 -58 Z';
    if (k.f) S(e, d, m, { d: 3, rim: 1.6 });
    else if (!o.loin) e.at(27, 0, 0, 0.62, 1, (g) => S(g, d, m, { d: 3, rim: 1.6 }));
    return;
  }
  const c = CORNES[forme];
  const une = (g: Etabli, d: string, l: string, mm: string) => {
    g.s(d, mm, { d: 3.6, rim: 1.6, lw: 2.3 });
    g.l(l, 1.3);
  };
  if (k.f) e.duo((g) => g.at(-30, -66, 0, s, s, (h) => h.at(30, 66, 0, 1, 1, (q) => une(q, c.f, c.fl, m))));
  else if (o.loin) e.at(20, -3, 8, 0.86 * s, 0.86 * s, (g) => une(g, c.p, c.pl, ton(m, 0.72)));
  else e.at(-6, -66, 0, s, s, (g) => g.at(6, 66, 0, 1, 1, (h) => une(h, c.p, c.pl, m)));
}
/** Deux ailes ; `loin` : l'aile du fond, de profil. */
export function ailes(k: K, m: string, o: { loin?: boolean; s?: number; rot?: number; y?: number } = {}) {
  const s = o.s ?? 1;
  const y = o.y ?? -56;
  const r = o.rot ?? 0;
  if (k.f) {
    if (!o.loin) k.e.duo((g) => aile(g, -33, y, r - 4, 1.06 * s, m, -1));
  }
  else if (o.loin) aile(k.e, 16, y - 10, r + 22, 0.9 * s, ton(m, 0.76), -1);
  else aile(k.e, -4, y - 2, r + 6, 1.24 * s, m, -1);
}
/** Ramure de cerf. */
export function bois(k: K, m: string, loin = false, s = 1) {
  const d = 'M0 0 C-4 -10 -14 -16 -17 -27 C-19 -36 -15 -43 -16 -52 M-3.6 -8 C3 -14 5 -20 4 -27 M-13.6 -18 C-22 -20 -28 -26 -29 -35 M-17.4 -32 C-11 -37 -8 -42 -8 -49 M-16 -44 C-22 -47 -25 -51 -26 -57';
  if (k.f) {
    if (loin) k.e.duo((g) => g.at(-15, -84, -6, s, s, (h) => cordon(h, d, 4.2, m)));
  }
  else if (loin) k.e.at(16, -82, 24, 0.86 * s, 0.86 * s, (g) => cordon(g, d, 4.2, ton(m, 0.74)));
  else k.e.at(-2, -83, 0, 1.02 * s, 1.02 * s, (g) => cordon(g, d, 4.4, m));
}

/* ================= Capuches et chapeaux ================= */
export interface Capuche {
  /** liseré du bord */
  bord?: string;
  /** pointe rejetée en arrière */
  pointe?: boolean;
  /** l'ouverture est dans l'ombre, sous un masque */
  masque?: string;
  fourrure?: string;
}
/** Le fond de la capuche, derrière la tête (vue de face). */
export const fondCapuche = (k: K, doublure: string) => {
  if (k.f) k.e.s('M-42 -10 C-46 -50 -36 -92 0 -96 C36 -92 46 -50 42 -10 L36 18 L-36 18 Z', doublure, { d: 0, lw: 2.2 });
};
export function capuche(k: K, m: string, doublure: string, o: Capuche = {}) {
  const { e } = k;
  if (k.f) {
    if (o.pointe) balance(k, 0, -94, 1, (h) => S(h.e, 'M-10 -93 C-6 -106 4 -116 18 -119 C16 -110 13 -100 11 -92 Z', m, { d: 2.4 }));
    if (o.masque) {
      e.s('M-34 -20 C-24 -25 -8.6 -24 0 -21 C8.6 -24 24 -25 34 -20 C34 -4 22 8 0 11 C-22 8 -34 -4 -34 -20 Z', o.masque, { d: 4.4, rim: 1.6, lw: 2.2 });
      e.l('M-20 -10 C-11 -6 11 -6 20 -10 M-13 -1 C-6.6 2 6.6 2 13 -1', 1.3);
    }
    e.s('M-45 -6 C-49 -50 -40 -97 0 -101 C40 -97 49 -50 45 -6 C44 9 37 17 27 19 L30 -22 C29 -44 17 -56 0 -56 C-17 -56 -29 -44 -30 -22 L-27 19 C-37 17 -44 9 -45 -6 Z', m, { ...G, over: [ov('M-38 -30 C-37 -60 -28 -82 -10 -91 C-22 -76 -29 -56 -31 -28 Z', 'l', 0.3)] });
    e.l('M-37 -10 C-37 -28 -36 -44 -30 -56 M37 -10 C37 -28 36 -44 30 -56 M-14 -92 C-20 -84 -24 -76 -26 -66 M14 -92 C20 -84 24 -76 26 -66', 1.3);
    if (o.bord) cordon(e, 'M-28 16 L-31 -22 C-30 -45 -17.6 -57 0 -57 C17.6 -57 30 -45 31 -22 L28 16', 3, o.bord);
    if (o.fourrure) bordFourrure(k, o.fourrure);
    void doublure;
  } else {
    if (o.pointe !== false) balance(k, -32, -78, 1.1, (h) => S(h.e, 'M-26 -87 C-42 -89 -60 -83 -72 -66 C-63 -64 -55 -63 -48 -65 C-42 -68 -36 -70 -28 -70 Z', m, { d: 3 }));
    if (o.masque) {
      e.s('M0 -35 C10 -36 24 -34 34 -38 C39 -37 43 -34 44 -31 C43 -28 40 -27.6 40 -24 C40 -14 36 -5 28 -1 C18 2 8 0 2 -6 Z', o.masque, { d: 4.4, rim: 1.6, lw: 2.2 });
      e.l('M34 -28 C31 -20 28 -13 24 -7 M6 -30 C14 -31 22 -30 28 -32', 1.2);
    }
    e.s('M44 -60 C42 -76 26 -89 4 -90 C-14 -91 -31 -86 -39 -75 C-45 -66 -45 -56 -43 -46 C-42 -32 -45 -16 -52 2 C-32 10 8 12 34 5 C36 1 34 -4 29 -6 C20 -4 10 -4 6 -11 C3 -25 2 -45 6 -59 C12 -66 28 -67 40 -64 Z', m, { ...G, over: [ov('M-12 -78 C0 -86 16 -84 28 -76 C16 -78 2 -74 -5 -64 Z', 'l', 0.3)] });
    e.s('M29 -6 C20 -4 10 -4 6 -11 C3 -25 2 -45 6 -59 C12 -66 28 -67 40 -64 L44 -60 L45 -65 C31 -73 10 -72 0 -62 C-5 -46 -4 -24 0 -8 C6 3 21 2 31 0 Z', o.bord ?? doublure, { d: o.bord ? 1.4 : 0, rim: o.bord ? 1 : 0, lw: 1.6, wo: 0 });
    e.l('M-22 -82 C-29 -67 -31 -50 -32 -34 M-9 -86 C-14 -75 -16 -66 -16 -58 M-37 -8 C-31 -2 -23 3 -14 4', 1.3);
    if (o.fourrure) bordFourrure(k, o.fourrure);
  }
}
/** Bourrelet de fourrure : autour de la capuche, ou à la base d'une coque (`bas`). */
export function bordFourrure(k: K, m: string, bas = false) {
  const { e } = k;
  if (bas) {
    if (k.f) e.s('M-42 -50 L-36 -60 L-28 -55 L-20 -62 L-11 -56 L0 -63 L11 -56 L20 -62 L28 -55 L36 -60 L42 -50 L43 -38 L35 -42 L29 -35 L21 -42 L13 -36 L5 -43 L-3 -36 L-11 -43 L-19 -36 L-27 -42 L-34 -35 L-43 -39 Z', m, { d: 3, rim: 1.5, lw: 2.1 }).l('M-32 -52 L-31 -44 M-16 -55 L-15 -46 M0 -56 L0 -46 M16 -55 L16 -46 M32 -52 L32 -44', 1.2);
    else e.s('M-39 -49 L-37 -60 L-27 -58 L-20 -66 L-9 -62 L2 -69 L13 -64 L25 -69 L34 -62 L45 -62 L47 -52 L38 -53 L33 -46 L24 -54 L16 -48 L7 -55 L-1 -47 L-10 -52 L-18 -42 L-25 -46 L-35 -36 L-37 -42 Z', m, { d: 3, rim: 1.5, lw: 2.1 }).l('M-28 -54 L-26 -46 M-11 -59 L-10 -52 M6 -63 L7 -54 M22 -64 L23 -54 M37 -60 L38 -53', 1.2);
    return;
  }
  if (k.f) e.s('M-26 20 L-36 10 L-32 0 L-41 -10 L-33 -18 L-41 -30 L-32 -36 L-36 -49 L-26 -50 L-24 -62 L-13 -58 L-6 -67 L0 -59 L6 -67 L13 -58 L24 -62 L26 -50 L36 -49 L32 -36 L41 -30 L33 -18 L41 -10 L32 0 L36 10 L26 20 L26 -18 C25 -38 15 -49 0 -49 C-15 -49 -25 -38 -26 -18 Z', m, { d: 3, rim: 1.5, lw: 2.1 });
  else e.s('M33 6 L20 9 L10 3 L-1 4 L-1 -8 L-9 -16 L-2 -25 L-9 -36 L-1 -43 L-6 -55 L4 -58 L6 -69 L17 -66 L25 -74 L33 -67 L45 -70 L47 -58 L36 -56 C26 -60 16 -58 13 -51 C10 -40 10 -24 13 -12 C17 -4 24 -3 32 -4 Z', m, { d: 3, rim: 1.5, lw: 2.1 });
}
export type Chapeau = 'pointu' | 'feutre' | 'beret' | 'plague' | 'mitre';
export function chapeau(k: K, forme: Chapeau, m: string, ruban: string, o: { doublure?: string; over?: Over[] } = {}) {
  const { e } = k;
  const F = k.f;
  if (forme === 'pointu') {
    if (F) {
      S(e, 'M-66 -46 C-46 -34 46 -34 66 -46 C52 -60 22 -64 0 -64 C-22 -64 -52 -60 -66 -46 Z', o.doublure ?? ton(m, 0.6), { d: 0 });
      balance(k, 0, -70, 0.7, (h) => { h.e.s('M-37 -51 C-34 -72 -22 -96 -9 -114 C-2 -124 12 -132 27 -126 C22 -122 18 -117 17 -110 C24 -92 34 -70 37 -51 C20 -45 -20 -45 -37 -51 Z', m, { ...G, over: [ov('M-28 -56 C-24 -76 -14 -96 -3 -112 C-6 -92 -12 -72 -14 -52 Z', 'l', 0.35), ...(o.over ?? [])] }); h.e.l('M8 -110 C12 -104 16 -98 18 -90 M-10 -100 C-4 -98 2 -98 7 -101 M20 -82 C14 -78 8 -77 2 -78', 1.4); });
      S(e, 'M-37.6 -57 C-20 -50.6 20 -50.6 37.6 -57 L38.6 -47 C20 -40 -20 -40 -38.6 -47 Z', ruban, { d: 1.8 });
      e.s('M-66 -46 C-44 -52 -40 -48 -38.6 -47 C-20 -40 20 -40 38.6 -47 C40 -48 44 -52 66 -46 C48 -33 22 -31 0 -31 C-22 -31 -48 -33 -66 -46 Z', m, { d: 3.4, rim: 1.8, lw: 2.3 });
    } else {
      e.s('M-58 -44 C-46 -58 -20 -66 8 -67 C34 -68 58 -64 66 -56 C52 -46 26 -46 2 -45 C-22 -44 -44 -38 -58 -44 Z', o.doublure ?? ton(m, 0.6), { d: 0, lw: 2.3 });
      balance(k, 0, -72, 0.9, (h) => { h.e.s('M-33 -56 C-36 -76 -40 -98 -52 -114 C-60 -124 -50 -130 -38 -126 C-14 -118 22 -92 38 -60 C16 -66 -12 -66 -33 -56 Z', m, { ...G, over: [ov('M-6 -100 C8 -92 22 -78 30 -64 C22 -66 14 -67 8 -67 C6 -78 0 -90 -6 -100 Z', 'l', 0.35), ...(o.over ?? [])] }); h.e.l('M-46 -114 C-38 -112 -32 -106 -28 -98 M-28 -84 C-20 -88 -12 -88 -4 -84 M-30 -70 C-24 -74 -18 -75 -12 -74', 1.4); });
      S(e, 'M-34.6 -61 C-12 -71 18 -71 40 -64 L42 -54.6 C18 -61 -12 -60 -35.4 -50 Z', ruban, { d: 1.8 });
      e.s('M-58 -44 C-50 -52 -42 -53 -35.4 -50 C-12 -60 18 -61 42 -54.6 C50 -58 58 -60 66 -56 C52 -42 30 -41 8 -43 C-14 -44 -38 -36 -58 -44 Z', m, { d: 3.4, rim: 1.8, lw: 2.3 });
    }
  } else if (forme === 'feutre' || forme === 'plague') {
    const plat = forme === 'plague';
    if (F) {
      e.s('M-70 -50 C-46 -36 46 -36 70 -50 C54 -62 22 -65 0 -65 C-22 -65 -54 -62 -70 -50 Z', o.doublure ?? ton(m, 0.6), { d: 0, lw: 2.3 });
      e.s(plat ? 'M-34 -52 L-31 -88 C-20 -96 20 -96 31 -88 L34 -52 C18 -46 -18 -46 -34 -52 Z' : 'M-35 -52 C-35 -72 -30 -90 -16 -95 C-8 -97 -4 -92 0 -92 C4 -92 8 -97 16 -95 C30 -90 35 -72 35 -52 C18 -46 -18 -46 -35 -52 Z', m, { ...G, over: [ov('M-27 -56 C-27 -72 -23 -84 -15 -89 C-18 -76 -18 -64 -17 -52 Z', 'l', 0.35)] });
      if (!plat) e.l('M0 -91 C-2 -84 -2 -78 0 -72', 1.5);
      S(e, 'M-35.4 -62 C-18 -56 18 -56 35.4 -62 L36 -50.6 C18 -44.6 -18 -44.6 -36 -50.6 Z', ruban, { d: 1.8 });
      e.s(plat ? 'M-70 -50 C-52 -54 -40 -52 -36 -50.6 C-18 -44.6 18 -44.6 36 -50.6 C40 -52 52 -54 70 -50 C50 -35 24 -33 0 -33 C-24 -33 -50 -35 -70 -50 Z' : 'M-72 -58 C-54 -54 -42 -52 -36 -50.6 C-18 -44.6 18 -44.6 36 -50.6 C44 -54 58 -62 74 -72 C68 -48 34 -33 0 -33 C-28 -33 -56 -40 -72 -58 Z', m, { d: 3.4, rim: 1.8, lw: 2.3 });
    } else {
      e.s('M-62 -46 C-46 -60 -18 -67 8 -68 C36 -69 60 -66 72 -58 C56 -48 26 -47 2 -46 C-22 -45 -46 -40 -62 -46 Z', o.doublure ?? ton(m, 0.6), { d: 0, lw: 2.3 });
      e.s(plat ? 'M-32 -56 L-33 -90 C-20 -100 18 -102 34 -94 L38 -62 C16 -68 -10 -67 -32 -56 Z' : 'M-33 -56 C-36 -76 -30 -95 -14 -99 C-6 -101 0 -95 8 -96 C16 -98 24 -101 31 -94 C38 -86 39 -72 38 -62 C16 -68 -10 -67 -33 -56 Z', m, { ...G, over: [ov('M-6 -90 C6 -94 20 -92 28 -84 C16 -86 4 -82 0 -72 C-5 -76 -8 -84 -6 -90 Z', 'l', 0.35)] });
      S(e, 'M-34 -65 C-12 -75 16 -76 38.6 -69 L40.6 -57.4 C16 -64 -12 -63 -34.6 -52 Z', ruban, { d: 1.8 });
      e.s(plat ? 'M-62 -46 C-50 -53 -42 -54 -34.6 -52 C-12 -63 16 -64 40.6 -57.4 C52 -61 62 -62 72 -58 C56 -44 32 -42 8 -44 C-14 -45 -40 -38 -62 -46 Z' : 'M-66 -58 C-54 -56 -44 -55 -34.6 -52 C-12 -63 16 -64 40.6 -57.4 C54 -61 66 -66 76 -74 C72 -52 40 -42 8 -44 C-18 -45 -50 -40 -66 -58 Z', m, { d: 3.4, rim: 1.8, lw: 2.3 });
    }
  } else if (forme === 'beret') {
    if (F) {
      balance(k, 0, -60, 0.6, (h) => { h.e.s('M-40 -50 C-52 -64 -44 -88 -16 -93 C14 -98 48 -92 56 -72 C60 -58 50 -48 38 -46 C16 -54 -18 -54 -40 -50 Z', m, { ...G, over: [ov('M-36 -62 C-36 -76 -24 -86 -8 -87 C-20 -80 -26 -70 -26 -58 Z', 'l', 0.35)] }); h.e.l('M-6 -88 C8 -82 30 -78 46 -66 M-22 -76 C0 -72 24 -68 42 -56', 1.3); clou(h.e, -6, -92, 3, ruban); });
      S(e, 'M-39 -54 C-20 -61 20 -61 39 -54 L39 -45 C20 -52 -20 -52 -39 -45 Z', ruban, { d: 1.8 });
    } else {
      balance(k, 0, -60, 0.6, (h) => { h.e.s('M-34 -50 C-62 -46 -68 -68 -50 -82 C-30 -97 14 -99 36 -84 C46 -76 46 -64 42 -56 C18 -64 -10 -62 -34 -50 Z', m, { ...G, over: [ov('M-14 -86 C2 -94 20 -90 30 -80 C16 -82 0 -78 -8 -68 C-14 -74 -16 -80 -14 -86 Z', 'l', 0.35)] }); h.e.l('M0 -92 C-20 -86 -40 -76 -52 -62 M14 -88 C-6 -80 -26 -70 -38 -56', 1.3); clou(h.e, 4, -93, 3, ruban); });
      S(e, 'M-36 -53 C-8 -65 18 -66 43 -60 L42 -51.6 C18 -58 -8 -57.6 -35 -44.6 Z', ruban, { d: 1.8 });
    }
  } else {
    // mitre : deux pans pointus
    if (F) {
      e.s('M-37 -47 C-42 -70 -30 -96 0 -122 C30 -96 42 -70 37 -47 C20 -54 -20 -54 -37 -47 Z', m, { ...G, over: [ov('M-28 -56 C-31 -74 -20 -94 -4 -108 C-14 -90 -18 -72 -17 -54 Z', 'l', 0.35), ...(o.over ?? [])] });
      cordon(e, 'M0 -116 L0 -56', 3.4, ruban);
      S(e, 'M-38.6 -56 C-20 -63 20 -63 38.6 -56 L38.6 -45 C20 -52 -20 -52 -38.6 -45 Z', ruban, { d: 2 });
    } else {
      e.s('M-32 -52 C-44 -72 -34 -100 -14 -114 L-4 -96 L10 -120 C34 -104 46 -78 42 -56 C18 -63 -8 -63 -32 -52 Z', m, { ...G, over: [ov('M8 -108 C24 -98 34 -80 34 -64 C28 -66 22 -66 18 -66 C20 -82 16 -96 8 -108 Z', 'l', 0.35), ...(o.over ?? [])] });
      cordon(e, 'M-4 -95 C-6 -84 -4 -74 0 -64', 2, ruban);
      S(e, 'M-35 -56 C-8 -68 18 -69 43.6 -62.6 L43 -52 C18 -59 -8 -59 -34.6 -45.6 Z', ruban, { d: 2 });
    }
  }
}

/* ================= Bandeaux, diadèmes, couronnes ================= */
/** Cercle de métal ou de cuir autour du front. */
export function cercle(k: K, m: string, h = 7) {
  if (k.f) S(k.e, `M-37.4 ${-50 - h * 0.5} C-20 ${-56.6 - h * 0.5} 20 ${-56.6 - h * 0.5} 37.4 ${-50 - h * 0.5} L37.4 ${-50 + h * 0.5} C20 ${-56 + h * 0.5} -20 ${-56 + h * 0.5} -37.4 ${-50 + h * 0.5} Z`, m, { d: 1.8 });
  else S(k.e, `M-33.4 ${-56 - h * 0.5} C-10 ${-66 - h * 0.5} 18 ${-66.6 - h * 0.5} 39.4 ${-59.6 - h * 0.5} L39 ${-59.6 + h * 0.5} C18 ${-66 + h * 0.5} -10 ${-65.6 + h * 0.5} -33 ${-55 + h * 0.5} Z`, m, { d: 1.8 });
}
/** Position d'un ornement du bandeau : t de -1 (oreille gauche, ou nuque) à 1 (oreille droite, ou front). */
export const surFront = (k: K, t: number): Pt => (k.f ? [t * 36, -51.6 - (1 - t * t) * 5] : [3 + t * 36, -58 - (1 - (t - 0.24) * (t - 0.24)) * 6.6]);
/** Pointes de couronne. */
export function pointes(k: K, m: string, h: number, n = 5, o: { boule?: string; brisee?: number } = {}) {
  const { e } = k;
  const L: [number, number][] = [];
  for (let i = 0; i < n; i++) L.push([-0.94 + (1.88 * i) / (n - 1), h * (0.72 + 0.28 * (1 - Math.abs((i / (n - 1)) * 2 - 1)))]);
  const P = L.map(([t, hh]) => [...surFront(k, t), hh] as [number, number, number]);
  const w = (k.f ? 36 : 35) / (n - 1);
  let d = '';
  P.forEach(([x, y, h0], i) => {
    const hh = i === o.brisee ? h0 * 0.5 : h0;
    if (i === o.brisee) d += `L${n1(x - w)} ${n1(y - h0 * 0.26)} L${n1(x - w * 0.42)} ${n1(y - hh)} L${n1(x - w * 0.12)} ${n1(y - hh * 0.66)} L${n1(x + w * 0.2)} ${n1(y - hh * 1.1)} L${n1(x + w * 0.46)} ${n1(y - hh * 0.72)} `;
    else if (i === 0) d += `M${n1(x - 1)} ${n1(y + 3)} L${n1(x - (k.f ? 1.4 : 1.4))} ${n1(y - hh)} `;
    else d += `L${n1(x - w)} ${n1(y - hh * 0.26)} L${n1(x)} ${n1(y - hh)} `;
  });
  const last = P[n - 1];
  d += `L${n1(last[0] + 1)} ${n1(last[1] + 3)} C${k.f ? '20 -54 -20 -54' : '18 -60 -10 -60'} ${n1(P[0][0] - 1)} ${n1(P[0][1] + 3)} Z`;
  e.s(d, m, { d: 3, rim: 1.6, lw: 2.2 });
  if (o.boule) P.forEach(([x, y, hh], i) => { if (i !== o.brisee) clou(e, x, y - hh, 2.8, o.boule!); });
}
/** Pierre au milieu du front. */
export const pierre = (k: K, m: string, w: number, h: number, dy = 0) => gemme(k.e, k.f ? 0 : 31, (k.f ? -56 : -63.4) + dy, k.f ? w : w * 0.8, h, m);
/** Emblème sur le front (resserré de profil). */
export const embleme = (k: K, nom: Sigle, s: number, m: string, m2 = 'gemR', dy = 0) => k.e.at(k.f ? 0 : 28, (k.f ? -66 : -72) + dy, k.f ? 0 : 8, s * (k.f ? 1 : 0.74), s, (g) => sigle(g, nom, 0, 0, 1, m, m2));
/** Couronne de lauriers posée sur le front. */
export function lauriers(k: K, m: string) {
  if (k.f) k.e.duo((g) => { for (let i = 0; i < 6; i++) { const [x, y] = [-4 - i * 6.2, -58 + i * i * 0.34]; feuille(g, x, y, -62 - i * 5, 0.8, m); feuille(g, x - 1, y + 3, -112 - i * 5, 0.72, ton(m, 0.86)); } });
  else for (let i = 0; i < 9; i++) { const t = i / 8; const [x, y] = [36 - t * 70, -61 - Math.sin(t * 2.4 + 0.4) * 5 + t * 8]; feuille(k.e, x, y, -58 - t * 26, 0.82, m); feuille(k.e, x, y + 3, -108 - t * 26, 0.74, ton(m, 0.86)); }
}

/* ================= Masques ================= */
/** Masque sur le bas du visage. */
export function demiMasque(k: K, m: string, o: { attache?: string; plis?: boolean } = {}) {
  const { e } = k;
  if (k.f) {
    if (o.attache) e.duo((g) => S(g, 'M-39 -32 L-31 -23 L-31 -14 L-38.6 -22 Z', o.attache!, { d: 1 }));
    e.s('M-34 -22 C-24 -26 -9 -24 0 -20 C9 -24 24 -26 34 -22 C34 -5 23 7 0 10 C-23 7 -34 -5 -34 -22 Z', m, { d: 4.6, rim: 1.7, lw: 2.3 });
    if (o.plis !== false) e.l('M-20 -12 C-11 -8 11 -8 20 -12 M-13 -3 C-6.6 0 6.6 0 13 -3 M0 -18 L0 -13', 1.3);
  } else {
    if (o.attache) S(e, 'M-34 -36 L0 -36 L0 -27 L-32 -26.6 Z', o.attache, { d: 1.8 });
    e.s('M-2 -35 C8 -36 18 -34.6 25 -36 C30 -37 35 -39 38.6 -38 C42 -36 44.6 -33 44.6 -31 C44.4 -28.6 42 -28 40.6 -27.4 C41 -22 40 -13 37 -8 C32 -1 24 1.6 16 0.4 C6 -1.4 -2 -7 -3 -15 C-3.4 -22 -3 -29 -2 -35 Z', m, { d: 4.8, rim: 1.8, lw: 2.4 });
    if (o.plis !== false) e.l('M34 -28 C31 -21 28 -14 24 -7 M39 -24 C36 -17 33 -11 29 -5.5 M3 -31.5 C11 -32 20 -31 26 -32.6', 1.2);
  }
}
export type Masque = 'lisse' | 'crane' | 'oni' | 'renard' | 'bec' | 'fanatique';
const YEUX_MASQUE_P = 'M17 -46 C22 -51.6 32 -51 38 -44.6 C34 -38 24 -36.6 17 -46 Z';
const YEUX_MASQUE_F = 'M-23 -36 C-18 -39.6 -8.4 -37.6 -5 -29.6 C-9 -22.6 -18 -22 -23 -28 Z M23 -36 C18 -39.6 8.4 -37.6 5 -29.6 C9 -22.6 18 -22 23 -28 Z';
/** Masque qui couvre tout le visage. */
export function masque(k: K, forme: Masque, m: string, t: string, lueur?: string, moitie?: string) {
  const { e } = k;
  const F = k.f;
  if (!F) cordon(e, 'M6 -46 C-8 -51 -22 -51 -34 -46', 2.8, t);
  if (forme === 'lisse') {
    if (F) e.s('M-32 -52 C-16 -59 16 -59 32 -52 C35 -32 31 -9 18 5 C9 12 -9 12 -18 5 C-31 -9 -35 -32 -32 -52 Z', m, { d: 5, rim: 2, lw: 2.4, over: [...(moitie ? [ov('M0 -70 L44 -70 L44 20 L0 20 Z', 'b', 1, moitie)] : []), ov('M-25 -48 C-17 -52 -9 -53 -3 -53 C-12 -44 -17 -30 -15 -6 C-24 -18 -28 -34 -25 -48 Z', 'l', 0.4)] });
    else e.s('M2 -62 C16 -68 36 -66 42 -55 C44 -49 44.6 -42 46 -34 C46 -30 43.6 -28.6 42.6 -26 C41 -15 34 -5 22 -1.6 C12 0.4 4 -5 2 -14 C-1 -30 -1 -48 2 -62 Z', m, { d: 5, rim: 2, lw: 2.4, over: moitie ? [ov('M-6 -72 L16 -72 L12 -46 L18 -30 L12 4 L-6 4 Z', 'b', 1, moitie)] : [] });
    regard(k, YEUX_MASQUE_P, YEUX_MASQUE_F, lueur);
  } else if (forme === 'crane') {
    if (F) {
      e.s('M-33 -50 C-34 -62 -18 -68 0 -68 C18 -68 34 -62 33 -50 C35 -36 33 -22 25 -15 L22 -4 L15 -1 L14 8 C8 12 -8 12 -14 8 L-15 -1 L-22 -4 L-25 -15 C-33 -22 -35 -36 -33 -50 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, '', 'M-25 -36 C-22 -43 -7 -41 -4.6 -31 C-6 -21 -18 -18 -24 -25 Z M25 -36 C22 -43 7 -41 4.6 -31 C6 -21 18 -18 24 -25 Z', lueur);
      e.s('M-3.6 -10 L0 -20 L3.6 -10 L0 -12.4 Z', '#1E120E', { d: 0, lw: 0.8, wo: 0 }); e.l('M-12 -3 L12 -3 M-8 -7 L-8 4 M-4 -7 L-4 6 M0 -7 L0 6.6 M4 -7 L4 6 M8 -7 L8 4', 1.5, 'ink');
      e.l('M-12 -62 L-7 -54 L-11 -49', 1.2);
    } else {
      e.s('M-2 -58 C8 -70 34 -70 42 -57 C44 -50 43 -44 40 -40 L45 -28 L38.6 -25 L39 -17 L35 -15 L34 -4 C28 1 16 0 11 -4 L10 -14 C2 -20 -4 -38 -2 -58 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, 'M15 -47 C20 -55 33 -53 36.6 -44 C34 -35 20 -33 15 -47 Z', '', lueur);
      e.s('M37 -36 L42.6 -29 L37 -28 Z', '#1E120E', { d: 0, lw: 0.8, wo: 0 }); e.l('M17 -13.6 L38 -16 M20 -18 L20.6 -7 M25 -19 L25.6 -6.4 M30 -19.6 L30.4 -7 M35 -20 L34.6 -10', 1.5, 'ink');
      e.l('M8 -62 L14 -55 L11 -50', 1.2);
    }
  } else if (forme === 'oni') {
    if (F) {
      e.s('M-34 -52 C-16 -62 16 -62 34 -52 C39 -34 36 -10 25 3 C12 13 -12 13 -25 3 C-36 -10 -39 -34 -34 -52 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, '', YEUX_MASQUE_F, lueur);
      e.duo((g) => S(g, 'M-30 -44 C-20 -50 -8 -44 -2 -32 L-6 -29 C-12 -38 -20 -40 -29 -37 Z', t, { d: 1.6 }));
      S(e, 'M-6 -20 C-7 -26 7 -26 6 -20 C10 -16 5 -12 0 -14 C-5 -12 -10 -16 -6 -20 Z', m, { d: 1.6 });
      e.s('M-19 -8 C-9 -12 9 -12 19 -8 C17 4 8 8 0 8 C-8 8 -17 4 -19 -8 Z', '#240D10', { d: 0, lw: 1.8, wo: 0 });
      e.duo((g) => { croc(g, -13, -9, 0, 6, 9, 'bone'); g.at(-7, 6, 180, 1, 1, (h) => croc(h, 0, 0, 0, 6, 13, 'bone')); g.l('M-25 -14 C-24 -8 -22 -4 -19 -1', 1.3); });
      e.l('M-4 -9.6 L-4 -5 M0 -9.8 L0 -4.6 M4 -9.6 L4 -5', 2.4, 'bone.b');
    } else {
      e.s('M0 -58 C14 -70 38 -68 44 -54 C46 -46 45 -42 47 -36 C50 -31 48 -27 44 -26 C45 -16 40 -4 28 2 C16 5 6 1 2 -9 C-2 -24 -3 -42 0 -58 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, YEUX_MASQUE_P, '', lueur);
      S(e, 'M12 -53 C22 -60 36 -56 44 -45 L41 -41.6 C33 -50 23 -52 13 -47 Z', t, { d: 1.6 });
      e.s('M22 -17 C30 -22 38 -22 44 -19 C43 -8 36 -1 28 0 C24 -5 22 -11 22 -17 Z', '#240D10', { d: 0, lw: 1.8, wo: 0 });
      croc(e, 39, -20.6, -6, 5.4, 9, 'bone'); e.at(33, -2, 184, 1, 1, (h) => croc(h, 0, 0, 0, 6, 14, 'bone')); e.l('M27 -18.6 L27 -13 M31.6 -19.6 L31.6 -14.6', 2.4, 'bone.b'); e.l('M12 -20 C14 -13 17 -7 21 -3', 1.3);
    }
  } else if (forme === 'renard') {
    if (F) {
      e.duo((g) => { S(g, 'M-31 -56 L-37 -92 L-10 -66 Z', m, { d: 2.4 }); S(g, 'M-29 -62 L-32 -80 L-18 -67 Z', t, { d: 1, lw: 1.3 }); });
      e.s('M-33 -54 C-16 -64 16 -64 33 -54 C34 -36 28 -22 16 -12 L6 6 C3 10 -3 10 -6 6 L-16 -12 C-28 -22 -34 -36 -33 -54 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, '', 'M-26 -36 C-19 -40 -9 -36 -5 -27 C-12 -23 -21 -25 -26 -36 Z M26 -36 C19 -40 9 -36 5 -27 C12 -23 21 -25 26 -36 Z', lueur);
      e.duo((g) => { g.l('M-29 -38 C-20 -45 -9 -40 -2 -28', 2.6, t + '.b'); g.l('M-27 -20 L-16 -17 M-24 -13 L-14 -12', 1.8, t + '.b'); });
      e.s('M-4.6 -2 L4.6 -2 L0 4 Z', '#1E120E', { d: 0, lw: 1, wo: 0 }); e.l('M0 4 L0 7', 1.3, 'ink');
    } else {
      S(e, 'M-2 -60 L-10 -96 L16 -68 Z', m, { d: 2.4 }); S(e, 'M0 -66 L-5 -84 L9 -69 Z', t, { d: 1, lw: 1.3 });
      e.s('M0 -60 C14 -70 36 -68 42 -54 L58 -30 C60 -25 56 -22 51 -21 L30 -12 C18 -8 6 -14 2 -24 C-2 -36 -2 -48 0 -60 Z', m, { d: 5, rim: 2, lw: 2.4 });
      regard(k, 'M15 -47 C22 -53 34 -50 41 -41 C32 -37 21 -38 15 -47 Z', '', lueur);
      e.l('M11 -49 C20 -58 35 -54 43 -42', 2.6, t + '.b').l('M14 -29 L28 -25 M16 -22 L28 -19', 1.8, t + '.b');
      e.s('M52 -33 L59.6 -29 L55 -24 Z', '#1E120E', { d: 0, lw: 1, wo: 0 });
    }
  } else if (forme === 'bec') {
    // médecin de peste : verres ronds et long bec
    if (F) {
      e.s('M-33 -50 C-16 -57 16 -57 33 -50 C35 -32 30 -14 20 -4 C10 2 -10 2 -20 -4 C-30 -14 -35 -32 -33 -50 Z', m, { d: 5, rim: 2, lw: 2.4 });
      S(e, 'M-11 -30 C-6 -36 6 -36 11 -30 C12 -14 7 4 0 22 C-7 4 -12 -14 -11 -30 Z', m, { d: 4, rim: 1.8, lw: 2.2 }); e.l('M0 -31 L0 16 M-6 -8 L-3 -7 M-5 0 L-2 1 M6 -8 L3 -7 M5 0 L2 1', 1.3);
      regard(k, '', `${rond(-16, -30, 8.4)} ${rond(16, -30, 8.4)}`, lueur); e.duo((g) => g.s(`${rond(-16, -30, 10.6)} ${rond(-16, -30, 7.6)}`, t, { d: 1.2, rim: 1, lw: 1.6, wo: 0.6, rule: 'evenodd' }));
    } else {
      e.s('M0 -60 C14 -68 36 -66 42 -54 C44 -44 43 -30 38 -18 C32 -6 20 -1 10 -4 C2 -8 -1 -24 -2 -38 Z', m, { d: 5, rim: 2, lw: 2.4 });
      S(e, 'M34 -46 C52 -46 72 -34 88 -10 C70 -14 50 -14 34 -14 C30 -24 30 -36 34 -46 Z', m, { d: 4.4, rim: 1.8, lw: 2.2 }); e.l('M36 -28 C54 -28 70 -22 83 -12 M46 -36 L47 -32 M54 -33 L55 -29', 1.3);
      regard(k, rond(26, -43, 9), '', lueur); e.s(`${rond(26, -43, 11.2)} ${rond(26, -43, 8)}`, t, { d: 1.2, rim: 1, lw: 1.6, wo: 0.6, rule: 'evenodd' });
    }
  } else {
    // fanatique : planche clouée, bouche cousue
    if (F) {
      e.s('M-31 -62 L-12 -66 L14 -64 L32 -60 L35 -30 L27 -4 L12 11 L-12 10 L-27 -4 L-35 -32 Z', m, { d: 5, rim: 2, lw: 2.4 });
      e.s('M-9 -65 L-3 -65 L-6 -6 L-12 9 L-15 8 L-12 -12 Z M8 -64 L15 -63 L12 -22 L18 4 L13 9 L8 -14 Z', t, { d: 0, lw: 0, wo: 0, rim: 0, clip: 'M-31 -62 L-12 -66 L14 -64 L32 -60 L35 -30 L27 -4 L12 11 L-12 10 L-27 -4 L-35 -32 Z' });
      regard(k, '', 'M-25 -36 L-6 -32 L-7 -23 L-23 -24 Z M25 -36 L6 -32 L7 -23 L23 -24 Z', lueur);
      e.l('M-14 -4 C-6 -1 6 -1 14 -4 M-11 -8 L-10 1 M-5 -7 L-4.6 2.6 M1 -6.6 L1 3 M7 -7 L6.6 2 M12 -8 L11.4 0', 1.8, 'ink');
    } else {
      e.s('M0 -62 L18 -68 L40 -62 L45 -46 L50 -32 L43 -26 L42 -10 L30 3 L10 1 L2 -14 L-3 -38 Z', m, { d: 5, rim: 2, lw: 2.4 });
      e.s('M14 -67 L21 -68 L24 -36 L20 -8 L22 2 L15 2 L17 -30 Z M36 -64 L41 -60 L42 -46 L46 -34 L42 -28 L38 -46 Z', t, { d: 0, lw: 0, wo: 0, rim: 0, clip: 'M0 -62 L18 -68 L40 -62 L45 -46 L50 -32 L43 -26 L42 -10 L30 3 L10 1 L2 -14 L-3 -38 Z' });
      regard(k, 'M16 -49 L38 -46 L37 -37 L17 -38 Z', '', lueur);
      e.l('M23 -14 C30 -14 37 -16 42 -18 M26 -19 L26.6 -9 M31.6 -20 L32 -10.6 M37 -21 L37 -12.6', 1.8, 'ink');
    }
  }
}

/* ================= Têtes de bêtes ================= */
export type Bete = 'loup' | 'ours' | 'lion' | 'sanglier' | 'aigle' | 'dragon' | 'crane';
const OREILLE_P: Partial<Record<Bete, [string, string]>> = {
  loup: ['M-22 -80 L-27 -114 L0 -91 Z', 'M-19 -86 L-22 -103 L-8 -90 Z'],
  ours: [rond(-14, -92, 11), rond(-14, -91, 5.4)],
  lion: [rond(-12, -91, 9), rond(-12, -90, 4.4)],
  sanglier: ['M-20 -82 L-30 -104 L-2 -92 Z', 'M-19 -87 L-24 -97 L-9 -91 Z'],
};
const OREILLE_F: Partial<Record<Bete, [string, string]>> = {
  loup: ['M-34 -78 L-44 -118 L-12 -94 Z', 'M-32 -86 L-37 -104 L-20 -93 Z'],
  ours: [rond(-30, -90, 12), rond(-30, -89, 6)],
  lion: [rond(-27, -90, 9.4), rond(-27, -89, 4.6)],
  sanglier: ['M-32 -80 L-50 -100 L-14 -93 Z', 'M-32 -85 L-42 -96 L-21 -91 Z'],
};
/** Tête d'animal portée en coiffe : la mâchoire du haut s'avance au-dessus du front. */
export function gueule(k: K, b: Bete, m: string, o: { oeil?: string; clair?: string; croc?: string; os?: string } = {}) {
  const { e } = k;
  const oeil = o.oeil ?? 'gemY';
  const clair = o.clair ?? ton(m, 1.3);
  const dent = o.croc ?? 'bone';
  if (k.f) {
    if (b === 'lion') e.s(etoileD(17, 66, 50), ton(m, 0.72), { d: 5, rim: 2, lw: 2.4, clip: 'M-90 -130 L90 -130 L90 30 L-90 30 Z' });
    const or = OREILLE_F[b === 'crane' ? 'loup' : b];
    if (or) e.duo((g) => { S(g, or[0], m, { d: 2.6 }); g.s(or[1], ton(m, 0.6), { d: 0, lw: 1.1, wo: 0 }); });
    if (b === 'aigle') e.duo((g) => { for (const [x, y, r, l] of [[-34, -72, -58, 32], [-28, -84, -38, 32], [-18, -92, -20, 28]] as const) plume(g, x, y, r, l, m); });
    if (b === 'dragon') e.duo((g) => { corne(g, -22, -86, -18, 1.1, 'bone', -1); S(g, 'M-40 -62 L-58 -72 L-44 -52 L-58 -50 L-42 -40 Z', clair, { d: 2 }); });
    // le crâne et la peau qui encadre le visage
    e.s('M-44 -4 L-50 -18 L-43 -26 L-50 -40 L-42 -50 C-44 -76 -28 -98 0 -99 C28 -98 44 -76 42 -50 L50 -40 L43 -26 L50 -18 L44 -4 L46 12 L36 8 L30 20 L27 6 L29 -22 C28 -42 17 -52 0 -52 C-17 -52 -28 -42 -29 -22 L-27 6 L-30 20 L-36 8 L-46 12 Z', m, { ...G, over: [ov('M-33 -58 C-31 -76 -20 -88 -6 -92 C-16 -82 -22 -70 -23 -56 Z', 'l', 0.3)] });
    e.l('M-38 -30 L-36 -18 M38 -30 L36 -18 M-37 -10 L-34 2 M37 -10 L34 2 M-20 -92 L-16 -84 M20 -92 L16 -84', 1.3);
    if (o.os) {
      S(e, 'M-37 -58 C-38 -82 -24 -101 0 -102 C24 -101 38 -82 37 -58 C31 -63 25 -61 20 -56 L-20 -56 C-25 -61 -31 -63 -37 -58 Z', o.os, { d: 5, rim: 2, lw: 2.4 });
      e.l('M4 -101 L0 -92 L6 -85 M-24 -88 C-20 -84 -19 -80 -20 -77', 1.3);
    }
    // museau
    if (b === 'aigle') {
      S(e, 'M-15 -70 C-12 -82 12 -82 15 -70 C14 -60 8 -52 3 -42 L0 -36 L-3 -42 C-8 -52 -14 -60 -15 -70 Z', 'gemY', { d: 3.4, rim: 1.7 });
      e.l('M0 -77 C-1 -64 -1 -52 0 -42 M-9 -68 L-6 -66 M9 -68 L6 -66', 1.4, 'ink');
      e.duo((g) => { g.s('M-31 -74 L-15 -68 L-28 -63 Z', oeil, { d: 0, lw: 1.8, wo: 0 }); g.l('M-22 -68.4 L-21.9 -68.4', 3, 'ink'); g.l('M-34 -80 L-14 -72', 2.6, 'ink'); });
      return;
    }
    const large = b === 'ours' ? 1.16 : b === 'sanglier' ? 1.1 : b === 'lion' ? 1.12 : b === 'dragon' ? 1.1 : 1;
    e.at(0, 0, 0, large, 1, (g) => {
      S(g, 'M-15 -80 C-9 -87 9 -87 15 -80 L18 -58 C14 -46 -14 -46 -18 -58 Z', o.os ?? clair, { d: 3.4, rim: 1.7 });
      g.s(b === 'sanglier' ? 'M-10 -60 C-8 -66 8 -66 10 -60 C9 -52 -9 -52 -10 -60 Z' : 'M-7 -62 L7 -62 C7 -56 3 -53 0 -52 C-3 -53 -7 -56 -7 -62 Z', b === 'sanglier' ? '#8E5A50' : '#1E120E', { d: b === 'sanglier' ? 1 : 0, lw: 1.4, wo: 0 });
      if (b === 'sanglier') g.l('M-4 -58.6 L-4 -57 M4 -58.6 L4 -57', 2, 'ink');
      g.l('M-13 -78 L-9 -66 M13 -78 L9 -66', 1.2);
    });
    if (b === 'crane') e.duo((g) => g.s('M-34 -74 C-30 -80 -18 -77 -16 -67 C-20 -60 -31 -62 -34 -74 Z', '#1E120E', { d: 0, lw: 1.6, wo: 0 }).l('M-23 -69 L-22.9 -69', 4, oeil + '.b'));
    else e.duo((g) => { g.s('M-34 -76 L-18 -68 L-31 -65 Z', oeil, { d: 0, lw: 1.8, wo: 0 }); g.l('M-26 -70 L-25.9 -70', 2.8, 'ink'); g.l('M-37 -81 L-17 -71', 2.8, 'ink'); });
    e.duo((g) => { croc(g, -14 * large, -51, 4, 6.4, 13, dent); croc(g, -23, -47, 8, 5.4, 9, dent); croc(g, -5, -50, 0, 4.4, 6, dent); });
    if (b === 'sanglier') e.duo((g) => S(g, 'M-20 -52 C-30 -48 -36 -58 -33 -72 C-42 -62 -42 -42 -26 -38 C-20 -38 -17 -44 -20 -52 Z', 'bone', { d: 2 }));
    return;
  }
  // de profil
  const or = OREILLE_P[b === 'crane' ? 'loup' : b];
  if (b === 'lion') e.s('M-34 -88 L-48 -96 L-46 -80 L-62 -78 L-52 -64 L-66 -54 L-52 -44 L-64 -30 L-49 -26 L-56 -8 L-40 -10 L-38 8 L-26 -2 L-14 8 L-10 -10 L2 -18 L-4 -40 L6 -60 L8 -92 L-6 -108 L-14 -96 L-28 -106 Z', ton(m, 0.72), { d: 5, rim: 2, lw: 2.4 });
  if (b === 'aigle') for (const [x, y, r, l] of [[-34, -62, -96, 32], [-32, -74, -76, 36], [-24, -84, -56, 36], [-12, -90, -36, 30]] as const) plume(e, x, y, r, l, m);
  if (b === 'dragon') { corne(e, -12, -84, -58, 1.24, 'bone', -1); S(e, 'M-32 -76 L-52 -84 L-44 -66 L-62 -60 L-46 -50 L-58 -36 L-40 -34 Z', clair, { d: 2.2 }); }
  if (or) e.at(20, -3, 10, 0.86, 0.9, (g) => S(g, or[0], ton(m, 0.72), { d: 2 }));
  e.s('M44 -58 C48 -66 46 -78 34 -86 C14 -98 -18 -96 -34 -80 C-46 -66 -46 -46 -43 -30 L-52 -14 L-43 -14 L-46 4 L-34 -2 L-28 10 L-18 -2 L-9 2 L-10 -18 C-14 -34 -14 -48 -6 -56 Z', m, { ...G, over: [ov('M-16 -80 C-4 -88 12 -88 24 -80 C10 -80 -2 -76 -9 -66 Z', 'l', 0.3)] });
  e.l('M-36 -38 L-34 -24 M-24 -30 L-24 -14 M-34 -62 L-26 -54 M-20 -70 L-14 -60', 1.3);
  if (or) { S(e, or[0], m, { d: 2.6 }); e.s(or[1], ton(m, 0.6), { d: 0, lw: 1.1, wo: 0 }); }
  if (o.os) {
    S(e, 'M-36 -58 C-38 -84 -16 -100 10 -100 C28 -100 42 -90 46 -76 L44 -56 C30 -53 14 -53 2 -57 C-10 -62 -24 -61 -36 -58 Z', o.os, { d: 5, rim: 2, lw: 2.4 });
    e.l('M-6 -98 L-2 -88 L-10 -80 M-26 -82 C-20 -80 -16 -76 -14 -71', 1.3);
  }
  if (b === 'aigle') {
    S(e, 'M22 -86 C44 -88 62 -76 65 -56 C65 -48 61 -42 58 -40 C57 -50 50 -57 38 -57 L16 -57 C14 -68 16 -78 22 -86 Z', 'gemY', { d: 3.6, rim: 1.7 });
    e.l('M20 -64 C36 -66 50 -64 59 -52 M36 -74 L40 -72', 1.4, 'ink'); e.s('M4 -78 L20 -73 L7 -67 Z', oeil, { d: 0, lw: 1.8, wo: 0 }); e.l('M12.6 -73 L12.7 -73', 3, 'ink').l('M0 -84 L22 -77', 2.6, 'ink');
    return;
  }
  const L = b === 'ours' ? 0.8 : b === 'lion' ? 0.78 : b === 'dragon' ? 1.1 : 1;
  e.at(12, 0, 0, L, 1, (g) => {
    S(g, 'M-6 -88 C10 -90 22 -84 34 -76 L52 -70 C58 -68 58 -60 54 -57 L30 -52 C14 -50 -2 -52 -12 -57 C-14 -70 -12 -80 -6 -88 Z', o.os ?? clair, { d: 3.8, rim: 1.8 });
    if (b === 'sanglier') { S(g, 'M46 -74 C54 -76 59 -70 58 -62 C57 -56 50 -54 46 -57 Z', '#8E5A50', { d: 1.4 }); g.l('M53 -67 L53 -64', 2, 'ink'); } else g.s('M46 -73 L57 -69 C58 -64 55 -61 50 -62 Z', '#1E120E', { d: 0, lw: 1.4, wo: 0 });
    g.l('M14 -62 C26 -60 40 -60 52 -61', 1.4);
    if (b === 'dragon') g.l('M4 -84 L8 -94 L14 -83 M18 -80 L23 -89 L28 -77', 2, 'ink');
  });
  if (b === 'crane') e.s('M8 -80 C16 -84 28 -80 28 -72 C24 -65 10 -65 8 -80 Z', '#1E120E', { d: 0, lw: 1.6, wo: 0 }).l('M19 -74 L19.1 -74', 4.2, oeil + '.b');
  else { e.s('M8 -80 L26 -73 L10 -69 Z', oeil, { d: 0, lw: 1.8, wo: 0 }); e.l('M17 -74 L17.1 -74', 3, 'ink').l('M4 -87 L28 -76', 2.8, 'ink'); }
  for (const [x, y, w, h] of [[12 + 46 * L, -57, 6.4, 13], [12 + 34 * L, -54, 5, 8], [12 + 22 * L, -53, 5, 8], [12 + 10 * L, -53, 5, 7]] as const) croc(e, x, y, -4, w, h, dent);
  if (b === 'sanglier') S(e, 'M44 -57 C40 -48 52 -42 62 -50 C70 -58 70 -70 66 -78 C78 -66 78 -44 62 -38 C46 -34 34 -46 38 -57 Z', 'bone', { d: 2 });
}

/* ================= Divers ================= */
/** Fissures ou lave, sur le haut du crâne. */
export function veines(k: K, m: string, l = 2) {
  const d = k.f ? 'M-2 -90 L3 -78 L-6 -70 L-1 -58 M-6 -70 L-20 -66 L-26 -56 M3 -78 L18 -74 L27 -60 M18 -74 L15 -60' : 'M2 -86 L8 -76 L0 -68 L4 -60 M8 -76 L22 -72 L28 -60 M0 -68 L-14 -66 L-22 -54 M-14 -66 L-18 -78';
  k.e.l(d, l + 2.2, 'ink').l(d, l, m + '.b').l(d, l * 0.4, m + '.l');
}
/** Flammes au sommet, de la plus lointaine à la plus proche. */
export function brasier(k: K, dehors: string, dedans: string, s = 1) {
  for (const [x, y, z] of k.f ? [[-14, -88, 0.62], [13, -88, 0.6], [0, -90, 0.98]] : [[-22, -78, 0.58], [16, -86, 0.6], [-4, -88, 1]]) flamme(k.e, x, y, z * s, dehors, dedans);
}
/** Cristaux dressés le long du bandeau. */
export function cristaux(k: K, m: string, h: number, n = 5) {
  for (const i of Array.from({ length: n }, (_, j) => j).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) {
    const t = -0.86 + (1.72 * i) / (n - 1);
    const [x, y] = surFront(k, t * 0.96);
    const hh = h * (1 - Math.abs(t) * 0.52);
    const w = 3.2 + hh * 0.08;
    k.e.at(x, y + 2, t * (k.f ? 22 : 20), 1, 1, (g) => g.s(poly([[-w, 0], [-w, -hh * 0.68], [0, -hh], [w, -hh * 0.62], [w, 0]]), m, { d: w * 0.6, rim: 1, lw: 1.9, wo: 0.8, over: [ov(poly([[-w, 0], [-w, -hh * 0.68], [0, -hh], [-w * 0.1, 0]]), 'l', 0.6)] }));
  }
}
/** Plume piquée sur le côté du chapeau ou du bandeau. */
export const aigrette = (k: K, m: string, l = 40, rot?: number, y = -56) =>
  balance(k, k.f ? 30 : -12, y, 1, (h) => plume(h.e, k.f ? 30 : -12, y, rot ?? (k.f ? 24 : -38), l, m));
/** Voile qui tombe derrière la nuque (couche arrière). */
export function voile(k: K, m: string, bord?: string) {
  const d = k.f ? 'M-38 -60 C-50 -34 -52 -8 -46 18 L-30 12 L-16 20 L0 14 L16 20 L30 12 L46 18 C52 -8 50 -34 38 -60 Z' : 'M-30 -62 C-48 -46 -58 -20 -58 10 L-46 6 L-38 16 L-28 6 L-16 12 L-10 -8 C-14 -26 -16 -44 -10 -58 Z';
  k.e.s(d, m, { d: 4, rim: 1.6, lw: 2.2 });
  k.e.l(k.f ? 'M-40 -30 C-43 -14 -42 0 -40 12 M40 -30 C43 -14 42 0 40 12' : 'M-34 -44 C-44 -28 -48 -10 -48 4 M-22 -44 C-30 -28 -32 -12 -30 4', 1.2);
  if (bord) cordon(k.e, k.f ? 'M-46 18 L-30 12 L-16 20 L0 14 L16 20 L30 12 L46 18' : 'M-58 10 L-46 6 L-38 16 L-28 6 L-16 12', 1.8, bord);
}
/** Petit rang de crocs ou de perles le long du front. */
export function pendants(k: K, m: string, n = 5, h = 9) {
  for (let i = 0; i < n; i++) {
    const [x, y] = surFront(k, (k.f ? -0.7 : -0.5) + ((k.f ? 1.4 : 1.4) * i) / (n - 1));
    croc(k.e, x, y + 4, 0, 5, h, m);
  }
}

/* ================= Pièces à part ================= */
/** Cagoule : tout le visage est couvert, sauf les yeux. */
export function cagoule(k: K, m: string, o: { fil?: string; bande?: string; lueur?: string } = {}) {
  const { e } = k;
  if (k.f) {
    e.s('M-41 10 C-47 -20 -47 -60 -34 -80 C-26 -94 -12 -99 0 -99 C12 -99 26 -94 34 -80 C47 -60 47 -20 41 10 C31 17 22 12 14 18 C6 13 -6 13 -14 18 C-22 12 -31 17 -41 10 Z', m, { ...G, over: [ov('M-34 -20 C-37 -48 -32 -72 -18 -86 C-24 -66 -27 -44 -25 -12 Z', 'l', 0.28)] });
    e.l('M0 -98 C-2 -84 2 -70 0 -56 M-26 6 C-29 -2 -30 -8 -29 -14 M26 6 C29 -2 30 -8 29 -14 M-8 -8 C-4 -4 4 -4 8 -8', 1.4);
    regard(k, '', 'M-25 -36 C-18 -39 -8 -36.6 -4.6 -29.6 C-8 -23 -19 -22 -25 -27 Z M25 -36 C18 -39 8 -36.6 4.6 -29.6 C8 -23 19 -22 25 -27 Z', o.lueur);
    if (o.fil) e.l('M-4 -93 L3 -90 M-4 -84 L4 -81 M-3 -75 L5 -72 M-4 -66 L4 -63 M-15 -11 L-13 -4 M-8 -9.6 L-7 -2.4 M0 -9 L0 -1.8 M8 -9.6 L7 -2.4 M15 -11 L13 -4', 2.2, o.fil + '.b');
    if (o.bande) {
      S(e, 'M-43.4 -56 C-22 -63 22 -63 43.4 -56 L43 -46 C22 -53 -22 -53 -43 -46 Z', o.bande, { d: 2.2 });
      pts(e, [[-34, -53], [-17, -57], [0, -58], [17, -57], [34, -53]], 2, o.bande);
    }
  } else {
    e.s('M-39 8 C-47 -16 -47 -60 -30 -80 C-14 -96 24 -95 38 -78 C47 -66 45 -52 44 -44 L49.6 -32 C48.6 -27 45.4 -26 43.4 -24 C43.6 -13 41 -3 34 7 C24 13 14 8 6 14 C-4 9 -16 14 -24 9.6 C-30 12.6 -35 11.6 -39 8 Z', m, { ...G, over: [ov('M-16 -74 C-4 -86 14 -87 26 -78 C12 -78 0 -72 -8 -60 Z', 'l', 0.28)] });
    e.l('M9 -92 C15 -82 15 -70 10 -58 M-20 4 C-16 -4 -14 -10 -14 -18 M4 6 C6 -2 6 -8 4 -14 M21 -13 C27 -13.4 35 -14.6 41 -16', 1.4);
    regard(k, 'M14.6 -46 C21 -52 32.6 -51.4 38.6 -44 C33.6 -37 21 -37 14.6 -46 Z', '', o.lueur);
    if (o.fil) e.l('M6 -90 L13 -88 M9 -81 L16.4 -80 M9 -72 L16.4 -71 M7 -63 L14 -62 M25 -18 L26.4 -10.6 M31 -18 L32 -10.8 M37 -19 L37.4 -12.4', 2.2, o.fil + '.b');
    if (o.bande) {
      S(e, 'M-42 -54 C-10 -68 22 -68 45 -61 L45 -51 C22 -58 -10 -57 -43 -43 Z', o.bande, { d: 2.2 });
      pts(e, [[-34, -53], [-18, -58.4], [-1, -61.6], [16, -62], [33, -59]], 2, o.bande);
    }
  }
}
/** Casque taillé dans une souche : écorce, cernes, jeunes pousses. */
export function souche(k: K, m: string, bois2: string, o: { pousse?: string; fer?: string; n?: number } = {}) {
  const { e } = k;
  const n = o.n ?? 1;
  if (k.f) {
    e.s('M-37 -88 C-41 -70 -43 -52 -40 -38 L-45 -14 L-36 -1 L-30 -11 L-28.6 -34 C-27 -45 -14 -51 0 -51 C14 -51 27 -45 28.6 -34 L30 -11 L36 -1 L45 -14 L40 -38 C43 -52 41 -70 37 -88 Z', m, G);
    e.l('M-31 -80 C-34 -66 -33 -52 -36 -40 C-38 -28 -36 -18 -37 -10 M-20 -78 C-23 -70 -20 -62 -24 -53 M-7 -77 C-9 -70 -6 -64 -8 -56 M8 -77 C6 -68 10 -64 8 -56 M21 -78 C19 -70 23 -62 22 -53 M31 -80 C34 -66 32 -52 36 -40 C38 -28 36 -18 37 -10', 1.7, 'ink');
    e.s(rond(0, -88, 38, 9.4), bois2, { d: 1.6, rim: 1, lw: 2.2 });
    e.l(`${rond(1, -88, 27, 6.4)} ${rond(2, -88, 16.6, 3.8)} ${rond(2.6, -88, 7, 1.6)} M20 -86 L33 -83.6`, 1.2);
  } else {
    e.s('M-37 -88 C-41 -70 -42 -54 -41 -42 L-49 -14 L-38 -2 L-26 -12 L-16 -8 L-13 -26 C-14 -42 -8 -54 8 -58 C20 -60 32 -59 44 -55 C46 -66 45 -78 43 -88 Z', m, G);
    e.l('M-30 -80 C-33 -64 -31 -48 -36 -34 C-38 -26 -38 -18 -40 -10 M-17 -78 C-20 -64 -18 -50 -24 -36 C-26 -28 -24 -20 -26 -14 M-3 -78 C-5 -70 -2 -66 -6 -58 M11 -78 C9 -72 13 -68 11 -62 M25 -78 C23 -72 27 -68 26 -62 M36 -80 C38 -72 37 -66 38 -60', 1.7, 'ink');
    e.s(rond(3, -88, 40, 9.4), bois2, { d: 1.6, rim: 1, lw: 2.2 });
    e.l(`${rond(4, -88, 29, 6.6)} ${rond(5, -88, 18, 4)} ${rond(6, -88, 8, 1.8)} M23 -86 L37 -83.6`, 1.2);
  }
  if (o.fer) k.f ? S(e, 'M-41.6 -66 C-20 -59 20 -59 41.6 -66 L41.4 -56 C20 -49 -20 -49 -41.4 -56 Z', o.fer, { d: 2.2 }) : S(e, 'M-41 -68 C-18 -60 22 -60 45.4 -68 L45.6 -58 C22 -50.6 -18 -50.4 -41.6 -57 Z', o.fer, { d: 2.2 });
  if (o.fer) pts(e, k.f ? [[-30, -58.4], [-10, -55], [10, -55], [30, -58.4]] : [[-30, -60], [-8, -55.6], [14, -55.4], [35, -59.6]], 1.9, o.fer);
  if (o.pousse) for (const [x, y, r, s] of (k.f ? [[24, -92, 24, 1.1], [24, -92, -26, 0.9], [-26, -90, -30, 1], [-26, -90, 16, 0.8], [6, -92, 6, 1.2], [-40, -52, -70, 0.9], [40, -40, 66, 0.9]] : [[-18, -92, -34, 1.1], [-18, -92, 14, 0.9], [22, -92, 22, 1], [22, -92, -20, 0.8], [4, -94, 0, 1.2], [-41, -44, -84, 0.9], [-34, -66, -60, 0.8]]).slice(0, 2 + n * 2) as [number, number, number, number][]) feuille(e, x, y, r, s, o.pousse);
}
/** Rayons dressés en éventail (casque solaire). */
export function rayons(k: K, m: string, h: number, n = 9) {
  const [cx, cy] = k.f ? [0, -50] : [3, -50];
  const [a0, a1] = k.f ? [-202, 22] : [-206, -8];
  const p = (a: number, r: number): Pt => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r];
  const P: Pt[] = [];
  const pas = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + pas * (i + 0.5);
    P.push(p(a - pas * 0.46, 38), p(a, 38 + h * (i % 2 ? 0.72 : 1)), p(a + pas * 0.46, 38));
  }
  for (let i = 8; i >= 0; i--) P.push(p(a0 + ((a1 - a0) * i) / 8, 26));
  k.e.s(poly(P), m, { d: 3, rim: 1.6, lw: 2.2 });
  k.e.l(Array.from({ length: n }, (_, i) => { const a = a0 + pas * (i + 0.5); const [u, v] = [p(a, 40), p(a, 34 + h * (i % 2 ? 0.7 : 1))]; return `M${n1(u[0])} ${n1(u[1])} L${n1(v[0])} ${n1(v[1])}`; }).join(' '), 1.1);
}
/** Oreilles de bête cousues sur une capuche. */
export function oreilles(k: K, b: 'loup' | 'ours' | 'lion' | 'sanglier', m: string, loin = false) {
  const [d, i] = k.f ? OREILLE_F[b]! : OREILLE_P[b]!;
  const une = (g: Etabli, mm: string) => S(g, d, mm, { d: 2.6 }).s(i, ton(mm, 0.6), { d: 0, lw: 1.1, wo: 0 });
  if (k.f) {
    if (loin) k.e.duo((g) => une(g, m));
  } else if (loin) k.e.at(20, -3, 10, 0.86, 0.9, (g) => une(g, ton(m, 0.72)));
  else une(k.e, m);
}
/** Bec de rapace posé sur le front. */
export function becRapace(k: K, m: string) {
  if (k.f) {
    S(k.e, 'M-10 -68 C-8 -78 8 -78 10 -68 C9.6 -59 4 -52 0 -42 C-4 -52 -9.6 -59 -10 -68 Z', m, { d: 2.6 });
    k.e.l('M0 -74 L0 -48 M-6 -65 L-3.6 -63 M6 -65 L3.6 -63', 1.3, 'ink');
  } else {
    S(k.e, 'M24 -76 C40 -80 56 -70 57 -51 C51 -57 45 -59.6 35 -58 L24 -60 Z', m, { d: 2.8 });
    k.e.l('M28 -66 C38 -68 47 -64 53 -57 M37 -72 L40.4 -70', 1.3, 'ink');
  }
}
/** Loup de bal : un bandeau percé pour les yeux. */
export function domino(k: K, m: string, bord: string) {
  const { e } = k;
  if (k.f) {
    S(e, 'M-37 -42 C-22 -47 -8 -44 0 -39 C8 -44 22 -47 37 -42 L33 -24 C24 -14 8 -15 0 -25 C-8 -15 -24 -14 -33 -24 Z', m, { d: 2.4 });
    regard(k, '', YEUX_MASQUE_F);
    cordon(e, 'M-33 -24 C-24 -14 -8 -15 0 -25 C8 -15 24 -14 33 -24', 1.6, bord);
  } else {
    S(e, 'M-20 -50 L10 -55 C22 -57 36 -56 43 -50 L44.6 -37 C38 -31.6 28 -30.6 20 -34 L-20 -41 Z', m, { d: 2.4 });
    regard(k, YEUX_MASQUE_P, '');
    cordon(e, 'M-20 -41 L20 -34 C28 -30.6 38 -31.6 44.6 -37', 1.6, bord);
  }
}
/** Rangée de feuilles le long du bord d'une capuche. */
export function lisereFeuilles(k: K, m: string) {
  const P: [number, number, number][] = k.f
    ? [[-31, -14, -104], [-32, -28, -84], [-29, -42, -56], [-20, -52, -30], [-8, -57, -10], [8, -57, 10], [20, -52, 30], [29, -42, 56], [32, -28, 84], [31, -14, 104]]
    : [[2, -12, -70], [0, -26, -80], [0, -41, -66], [5, -55, -44], [15, -63, -18], [28, -66, 4], [41, -64, 24]];
  P.forEach(([x, y, r], i) => feuille(k.e, x, y, r, 0.86, i % 2 ? ton(m, 0.82) : m));
}
