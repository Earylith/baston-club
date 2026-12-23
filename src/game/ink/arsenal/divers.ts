// Grimoires et orbes tenus en main, griffes, faucilles à chaîne, éventails, fouet, pavois.
import { ink, INK, INK_SOFT } from '../core';
import { RAW } from '../palette';
import { aile, bague, chaine, clou, clous, corne, crane, croc, eclair, Etabli, etoile, etoileD, feuille, flamme, flocon, gemme, lion, lune, ov, ovl, plume, poly, Pt, rond, runes, serpent, soleil, trou } from '../forge';
import { lame, manche, poignee, pommeau } from '../weaponParts';
import { Dessin, goutte, main, paire, ruban } from './commun';

const livre = (tip: number, slash: string, g: (e: Etabli) => void): Dessin => ({ fam: 'book', tip, mid: tip * 0.5, slash, g });

/** Livre ouvert : couverture, pages, reliure. */
const ouvert = (e: Etabli, couv: string, pages: string, dos: string, encre = '#8C7A5E.b') => {
  e.s('M-27 -37 L0 -31 L27 -37 L29 1 L0 7 L-29 1 Z', couv, { d: 2, rim: 1.1, lw: 2.1 });
  e.duo((h) => {
    h.s('M0.6 -32 C8 -39 18 -40 24.6 -37 L26 -3 C18 -6 8 -4 0.6 2 Z', pages, { d: 1.6, rim: 0.9, lw: 1.8, over: [ov('M0.6 -32 C2.6 -34 4 -35 6 -36 L6 -1.6 C4 -0.6 2 1 0.6 2 Z', 's', 0.7)] });
    h.l('M9 -30 C13 -32 18 -32 21 -31 M9 -25 C13 -27 18 -27 21.4 -26 M9 -20 C13 -22 18 -22 21.6 -21 M9 -15 C13 -17 17 -17 19 -16.4 M9 -10 C13 -12 18 -12 22 -11', 1.2, encre);
  });
  e.s('M-2.4 -33 L2.4 -33 L2.4 5 L-2.4 5 Z', dos, { d: 0.9, rim: 0.7, lw: 1.6 });
};
/** Livre fermé, vu de face, tranche à droite. */
const ferme = (e: Etabli, couv: string, pages: string, dos: string, g?: (e: Etabli) => void, w = 16, h = 20, ep = 5) => {
  e.s(`M${-w + 2} ${-h + 2} L${w + ep} ${-h + 1} L${w + ep} ${h + ep * 0.6} L${-w + 4} ${h + ep * 0.8} Z`, couv + '*0.7', { d: 1, rim: 0.4, lw: 2 });
  e.s(`M${-w + 3} ${-h + 1} L${w + ep - 1.6} ${-h + 2.4} L${w + ep - 1.6} ${h + ep * 0.3} L${-w + 3} ${h + ep * 0.4} Z`, pages, { d: 1.4, rim: 0.6, lw: 1.6 });
  e.l(`M${w + 1.4} ${-h + 3} L${w + 1.4} ${h + 1} M${w + 3} ${-h + 3} L${w + 3} ${h + 1}`, 0.8);
  e.s(`M${-w} ${-h} L${w} ${-h} L${w} ${h} L${-w} ${h} Z`, couv, { d: 2.6, rim: 1.3, lw: 2.1 });
  e.s(`M${-w - 1.6} ${-h} L${-w + 4} ${-h} L${-w + 4} ${h} L${-w - 1.6} ${h} Z`, dos, { d: 1.2, rim: 0.8, lw: 1.8 });
  g?.(e);
};
const coins = (e: Etabli, w: number, h: number, m: string, s = 7) => {
  for (const [sx, sy] of [[1, 1], [1, -1]] as const) e.s(`M${w * sx + 0.6} ${h * sy + sy * 0.6} L${w * sx - s} ${h * sy + sy * 0.6} L${w * sx + 0.6} ${h * sy - s * sy} Z`, m, { d: 0.9, rim: 0.8, lw: 1.5 });
};

/** Faucille à chaîne : la faucille. */
const faucille = (e: Etabli, m: string, bord: string | undefined, bois: string, f: string) => {
  manche(e, -48, 16, 3, 'bois', bois, f);
  e.s('M-3 -50 C6 -62 24 -66 38 -56 C46 -50 48 -40 46 -32 C40 -42 32 -46 22 -46 C12 -46 6 -42 3 -36 L-4 -36 Z', m, { d: 2.4, rim: 1.4, lw: 2.1, over: [ov('M3 -36 C6 -42 12 -46 22 -46 C32 -46 40 -42 46 -32 C44 -46 34 -53 22 -52 C12 -51 5 -46 1 -39 Z', 'l', bord ? 1 : 0.8, bord)] });
};
/** Le poids au bout de la chaîne, dans l'autre main. */
const poids = (m: string, chaineM: string, orne?: (e: Etabli) => void) => (e: Etabli) => {
  chaine(e, [[0, 14], [-4, 4], [2, -6], [0, -14]], 3, chaineM);
  e.s('M-7 -17 L-9 -26 L0 -38 L9 -26 L7 -17 L0 -13 Z', m, { d: 2.4, rim: 1.3, lw: 2, over: [ov('M0 -38 L9 -26 L7 -17 L0 -13 Z', 'l', 0.45)] });
  orne?.(e);
  chaine(e, [[0, 14], [5, 24], [2, 34]], 3, chaineM);
};

export const DIVERS: Record<string, Dessin> = {
  /* ---------- grimoires ---------- */
  grimoire_novice: livre(-44, '#E9DCC0', (e) => e.at(-1, -20, -8, 1, 1, (g) => ferme(g, 'leather', 'cloth', 'darkLeather', (h) => {
    runes(h, 2, 0, 0, 1, 1.9, 'gemY.b', 1);
    h.s('M9 -20 L13 -20 L13 20 L9 20 Z', 'darkLeather', { d: 0.8, rim: 0.6, lw: 1.5 });
    clou(h, 11, 0, 2.2, 'brass');
    h.s('M-6 20 L-1 20 L-1 31 L-3.5 28 L-6 31 Z', '#4F9A4A', { d: 0.7, rim: 0.5, lw: 1.5 });
  }, 14, 17, 4))),
  grimoire_astral_bleu: livre(-56, '#CFE0FF', (e) => {
    ouvert(e, 'cobalt', '#DCE9F7', 'silver', 'cobalt.b');
    lune(e, -14, -20, 200, 8, 'gemB', 0.5);
    e.s('M-14 -44 L-9 -38 L-17 -38 Z', 'mithril', { d: 0.6, rim: 0.6, lw: 1.3 });
    etoile(e, 0, -48, 10, 'gemB', 5, 0.44);
    etoile(e, 13, -22, 6, 'gemB', 4, 0.34);
    ruban(e, 6, 5, 16, 2.6, 'gemB', 96);
  }),
  grimoire_chair: livre(-52, '#FFB8A8', (e) => e.at(-1, -21, -7, 1, 1, (g) => {
    // langue, puis dents entre les couvertures
    g.s('M12 10 C22 12 28 20 24 30 C21 34 17 31 18 27 C19 22 14 18 8 18 Z', '#C8485A', { d: 1.6, rim: 1, lw: 1.9 });
    ferme(g, '#C98A72', 'mouth', '#9A5A4A', (h) => {
      for (const y of [-16, -9, -2, 5, 12]) h.s(`M16 ${y - 3} L25 ${y} L16 ${y + 3} Z`, 'bone', { d: 0.8, rim: 0.7, lw: 1.5 });
      h.s('M-10 -4 C-5 -13 8 -13 12 -4 C8 4 -5 4 -10 -4 Z', 'eye', { d: 1.6, rim: 0.4, lw: 1.9 });
      h.s(rond(2, -4.4, 4.8), 'gemY', { d: 1.2, rim: 0.6, lw: 1.5 });
      h.l('M2 -8 L2 -1', 2.6, 'ink');
      h.l('M-12 -10 C-6 -18 8 -18 14 -9', 2.2, '#9A5A4A.s');
      h.l('M-9 12 L10 9 M-7 9.6 L-6 14 M-2 9 L-1 13.6 M3 8 L4 12.6 M8 7 L9 11.6', 1.6, 'ink');
    });
  })),
  grimoire_eclipse: livre(-54, '#FFE1A6', (e) => e.at(-1, -22, -7, 1, 1, (g) => ferme(g, 'obsidian', 'sunGold', '#5B2C86', (h) => {
    h.l('M-10 -18 L14 -18 L14 18 L-10 18 Z', 1.5, 'sunGold.b');
    coins(h, 17, 21, 'sunGold', 8);
    soleil(h, 2, 0, 13, 'sunGold', 'gemP', 12);
    h.s(rond(2, 0, 7), 'obsidian', { d: 1.6, rim: 1, lw: 1.6 });
    h.l('M6.6 -4 C8.4 -1 8 2.6 6 4.6', 1.6, 'gemY.l');
    for (const y of [-11, 11]) { h.s(`M12 ${y - 3} L24 ${y - 3} L24 ${y + 3} L12 ${y + 3} Z`, 'sunGold', { d: 1, rim: 0.8, lw: 1.6 }); clou(h, 21, y, 1.4, 'gemP'); }
    h.s('M-7 21 L-2 21 L-2 33 L-4.5 30 L-7 33 Z', 'gemP', { d: 0.7, rim: 0.5, lw: 1.5 });
  }, 17, 21, 6))),
  codex_eternite: livre(-62, '#FFF6CE', (e) => {
    e.duo((h) => aile(h, 22, -20, -16, 0.7, 'sunGold'));
    ouvert(e, 'sunGold', 'white', 'gold', 'gemB.b');
    e.duo((h) => { h.s('M20 -38 L29 -39 L30 -30 Z M22 1 L30.6 3 L30 -7 Z', 'gemB', { d: 0.8, rim: 0.7, lw: 1.5 }); });
    const inf = 'M0 -50 C6 -58 15 -56 15 -50 C15 -44 6 -42 0 -50 C-6 -58 -15 -56 -15 -50 C-15 -44 -6 -42 0 -50 Z';
    e.l(inf, 6.4, 'ink').l(inf, 3.8, 'gemB.b').l(inf, 1.3, 'gemB.l');
    flocon(e, 14, -20, 0.6, 'gemB.b');
    e.s('M-14 -26 C-10 -21 -9 -17 -11 -14 C-13 -12 -15 -12 -17 -14 C-19 -17 -18 -21 -14 -26 Z', 'gemR', { d: 0.9, rim: 0.7, lw: 1.4 });
    ruban(e, 6, 5, 18, 2.6, 'gemB', 96);
    ruban(e, -6, 5, 14, 2.2, 'gemR', 84, 1.4);
  }),

  /* ---------- orbes : objets serrés dans une monture ---------- */
  grimoire_feu: livre(-46, '#FFB070', (e) => {
    flamme(e, -7, -26, 0.5);
    flamme(e, 7, -27, 0.56);
    flamme(e, 0, -28, 0.76);
    e.s('M-13 -14 L-14 -23 L-7 -31 L4 -32 L13 -26 L14 -15 L8 -7 L-7 -7 Z', 'ash', { d: 3.4, rim: 1.3, lw: 2 });
    const f = 'M-11 -22 L-4 -19 L-6 -11 M-4 -19 L3 -25 L10 -21 M3 -25 L2 -31 M10 -21 L7 -12 L0 -9';
    e.l(f, 3.4, 'fire.s').l(f, 1.7, 'fire.l');
    e.duo((h) => h.s('M2 -2 C14 -3 20 -12 17 -24 C16 -19 13 -15 9 -12 L2 -9 Z', 'bronze', { d: 1.7, rim: 1.1, lw: 1.9 }));
    e.s('M-8 -8 L8 -8 L5 3 L-5 3 Z', 'bronze', { d: 1.6, rim: 1.1, lw: 1.9 });
  }),
  orbe_marais: livre(-44, '#C8F07A', (e) => {
    e.s('M-14 -14 C-17 -26 -8 -34 1 -34 C11 -34 17 -26 14 -14 C13 -8 11 -6 11 0 C11 3 8 3 8 0 C8 -3 6 -4 4 -3 C2 -2 3 5 0 5 C-3 5 -1 -3 -4 -4 C-7 -4 -6 0 -8 0 C-11 0 -11 -7 -14 -14 Z', '#6E9A3A', { d: 3.4, rim: 1.4, lw: 2.1, over: [ov('M-10 -24 C-7 -30 -2 -32 3 -31 C-3 -28 -7 -24 -8 -19 Z', 'l', 0.8)] });
    e.s(rond(5, -20, 5.4), 'gemY', { d: 1.4, rim: 0.8, lw: 1.7 });
    e.l('M2.4 -20 L7.6 -20', 2.6, 'ink');
    e.l(rond(-6, -13, 2.6), 1.4, '#C8F07A.l').l(rond(-1, -10, 1.6), 1.2, '#C8F07A.l');
    // racines qui l'enserrent
    for (const d of ['M-3 4 C-16 4 -21 -8 -17 -20 C-15 -27 -11 -30 -9 -36', 'M3 4 C16 4 21 -8 18 -19 C16 -25 14 -28 15 -33']) e.l(d, 6, 'ink').l(d, 3.8, 'darkwood.b').l(d, 1.2, 'darkwood.l');
    feuille(e, -9, -34, 20, 0.62, 'gemG');
    feuille(e, 15, -31, 40, 0.56, 'gemG');
    e.s('M-6 1 L6 1 L4 8 L-4 8 Z', 'darkwood', { d: 1.2, rim: 0.8, lw: 1.8 });
  }),
  grimoire_tempete: livre(-46, '#BFE0FF', (e) => {
    e.s(rond(0, -21, 15.6), '#3A5E96', { d: 3.4, rim: 1.4, lw: 2, over: [ov('M-13 -26 C-9 -33 -2 -36 5 -34 C-2 -32 -8 -28 -10 -21 Z', 'l', 0.75)] });
    e.s('M-11 -23 C-13 -28 -7 -31 -4 -28 C-2 -33 6 -32 6 -28 C11 -30 14 -25 11 -22 C10 -19 -9 -19 -11 -23 Z', '#DCE8F2', { d: 1.4, rim: 0.8, lw: 1.6 });
    eclair(e, 0, -14, 8, 0.56, 'gemY');
    e.l(rond(0, -21, 6.4, 16.4), 4, 'ink').l(rond(0, -21, 6.4, 16.4), 1.9, 'brass.b');
    e.l('M-16 -21 C-10 -16 10 -16 16 -21', 4.6, 'ink').l('M-16 -21 C-10 -16 10 -16 16 -21', 2.4, 'brass.b');
    e.s('M-3 -37 L3 -37 L0 -46 Z', 'brass', { d: 1, rim: 0.9, lw: 1.6 });
    e.duo((h) => h.s('M1 -1 C10 -1 17 -7 18 -16 L14 -14 C12 -9 7 -7 1 -7 Z', 'brass', { d: 1.4, rim: 1, lw: 1.8 }));
    e.s('M-6 -6 L6 -6 L5 4 L-5 4 Z', 'brass', { d: 1.4, rim: 1, lw: 1.8 });
  }),
  orbe_neant: livre(-46, '#D9B4FF', (e) => {
    // main de squelette
    for (const [d, w] of [['M-7 0 C-15 -6 -18 -16 -15 -26 L-10 -32', 4], ['M7 0 C15 -6 18 -16 15 -26 L10 -32', 4]] as const) e.l(d, w + 2.4, 'ink').l(d, w, 'boneDark.b').l(d, 1.3, 'bone.l');
    e.s('M-13 -18 C-13 -28 -7 -33 0 -33 C7 -33 13 -28 13 -18 C13 -9 7 -5 0 -5 C-7 -5 -13 -9 -13 -18 Z', 'voidSteel', { d: 3.4, rim: 1.5, lw: 2 });
    e.s('M-10 -19 C-5 -27 5 -27 10 -19 C5 -11 -5 -11 -10 -19 Z', 'gemP', { d: 1.4, rim: 0.9, lw: 1.6 });
    e.l('M0 -23.6 L0 -14.4', 2.2, 'ink').l('M4 -21 L4.1 -20.9', 2, 'white.b');
    for (const d of ['M-3 1 C-7 -3 -8 -8 -6 -12', 'M3 1 C7 -3 8 -8 6 -12']) e.l(d, 5.6, 'ink').l(d, 3.4, 'boneDark.b').l(d, 1.1, 'bone.l');
    e.s('M-8 -2 L8 -2 L6 7 L-6 7 Z', 'bone', { d: 1.4, rim: 0.9, lw: 1.8 });
    e.l('M-2 -1 L-2 6 M2 -1 L2 6', 1.1);
  }),
  orbe_stellaire: livre(-52, '#FFF0A8', (e) => {
    e.at(0, -24, 0, 1, 1, (g) => {
      g.at(0, 0, -24, 1, 1, (h) => h.l(rond(0, 0, 23, 7), 5, 'ink').l(rond(0, 0, 23, 7), 2.8, 'sunGold.b').l(rond(0, 0, 23, 7), 0.9, 'sunGold.l'));
      g.s('M0 -28 L5 -9 L18 -14 L9 0 L17 11 L3 8 L-2 21 L-6 7 L-19 8 L-9 -2 L-15 -15 L-4 -9 Z', 'gemY', { d: 2.4, rim: 1.3, lw: 2, over: [ov('M0 -28 L5 -9 L0 0 Z M18 -14 L9 0 L0 0 Z M17 11 L3 8 L0 0 Z M-2 21 L-6 7 L0 0 Z M-19 8 L-9 -2 L0 0 Z M-15 -15 L-4 -9 L0 0 Z', 'l', 0.8)] });
      g.at(0, 0, -24, 1, 1, (h) => h.l('M-23 0 C-22 5 -10 7 0 7 C10 7 22 5 23 0', 4.6, 'ink').l('M-23 0 C-22 5 -10 7 0 7 C10 7 22 5 23 0', 2.4, 'sunGold.b'));
      gemme(g, 21, -9, 2.6, 3.4, 'gemB');
    });
    e.duo((h) => h.s('M1 2 C8 1 12 -3 13 -9 C8 -7 4 -7 1 -5 Z', 'sunGold', { d: 1.2, rim: 0.9, lw: 1.7 }));
  }),

  /* ---------- griffes ---------- */
  griffe_acier: paire(-68, '#E9EEF2', (e) => {
    for (const [x, a, l] of [[-8, -9, 50], [8, 9, 50], [0, 0, 58]] as const) e.at(x, -10, a, 1, 1, (g) => g.s(`M-3.4 2 L-3 ${-l * 0.72} L1.6 ${-l} L3.4 ${-l * 0.66} L3.4 2 Z`, 'steel', { d: 1.7, rim: 1.2, lw: 1.9, over: [ov(`M0.4 2 L0.6 ${-l * 0.8} L1.6 ${-l} L3.4 ${-l * 0.66} L3.4 2 Z`, 'l', 0.7)] }));
    e.s('M-13 -14 L13 -14 L12 -5 L-12 -5 Z', 'iron', { d: 1.8, rim: 1.1, lw: 2 });
    clous(e, [[-8, -9.6], [0, -9.6], [8, -9.6]], 1.7, 'steel');
    e.s('M-10 -5 L10 -5 L9 9 L-9 9 Z', 'darkLeather', { d: 1.6, rim: 0.8, lw: 1.9 });
    e.l('M-9.6 0 L9.6 0 M-9.4 4.6 L9.4 4.6', 1.6, '#4F9A4A.b');
  }),
  griffes_tigre: paire(-62, '#FFD2A0', (e) => {
    for (const [x, a] of [[-9, -12], [9, 12], [0, 0]] as const) e.at(x, -8, a, 1, 1, (g) => g.s('M-4 2 C-6 -14 -3 -34 9 -52 C10 -34 8 -16 4 2 Z', 'bone', { d: 1.9, rim: 1.2, lw: 1.9 }).l('M-3 -4 C-1 -2.6 2 -2.6 4 -4', 1));
    e.s('M-14 -12 C-6 -16 6 -16 14 -12 L12 11 L-12 11 Z', '#E08A2E', { d: 2.4, rim: 1.1, lw: 2.1 });
    e.l('M-14 -7 L-6 -4 M14 -7 L6 -4 M-13 1 L-5 2 M13 1 L5 2 M-12.6 7 L-7 6 M12.6 7 L7 6', 2.8, 'ink');
    e.s('M-13 9 L13 9 L12 15 L-12 15 Z', 'darkLeather', { d: 1.1, rim: 0.7, lw: 1.8 });
  }),
  griffes_spectre: paire(-66, '#CFFFE9', (e) => {
    for (const [x, a, l] of [[-10, -16, 0.86], [-3.4, -5, 1], [3.6, 5, 1.02], [10, 15, 0.86]] as const) e.at(x, -8, a, l, l, (g) => {
      g.s('M-2.6 2 L-3.4 -14 C-4.6 -17 -4 -19 -2.6 -20 L-3 -34 C-1 -46 2 -52 5 -56 C5 -46 4 -38 3 -34 L2.8 -20 C4.4 -19 4.6 -17 3.4 -14 L2.6 2 Z', '#BFE6D2', { d: 1.5, rim: 1, lw: 1.8 });
      g.l('M-2.6 -17 L2.8 -17 M-2.4 -32 L2.6 -32', 1);
    });
    e.s('M-14 -12 C-6 -17 6 -17 14 -12 L11 8 L-11 8 Z', '#2F5E55', { d: 2.2, rim: 1.1, lw: 2 });
    crane(e, 0, -3, 0.66, '#DDF7EA', 'gemG.b');
    for (const [x, y, s] of [[-13, 6, 0.34], [13, 6, 0.34]] as const) flamme(e, x, y, s, 'jade', 'mithril');
    e.l('M-10 11 L10 11', 3.4, 'ink').l('M-10 11 L10 11', 1.6, 'silver.b');
  }),
  griffe_ombre_pur: paire(-68, '#D9B4FF', (e) => {
    for (const [x, a, k] of [[-9, -20, 0.92], [9, 16, 0.92], [0, -2, 1.06]] as const) e.at(x, -8, a, k, k, (g) => g.s('M-5 3 C-9 -14 -4 -40 10 -54 C5 -38 5 -18 5 3 Z', 'amethyst', { d: 2, rim: 1.3, lw: 2, over: [ov('M1 3 C-1 -16 2 -38 10 -54 C5 -38 5 -18 5 3 Z', 'l', 0.7)] }));
    e.s('M-14 -10 C-8 -17 8 -17 14 -10 L16 -2 L10 9 L-10 9 L-16 -2 Z', 'obsidian', { d: 2.4, rim: 1.2, lw: 2.1 });
    e.l('M-10 -8 L-4 -2 L-9 4 M10 -8 L4 -2 L9 4', 1.4, '#8574B5.b');
    gemme(e, 0, -3, 3.6, 5.4, 'gemP');
    goutte(e, 9, -58, 0.7, '#7BC043');
  }),
  griffe_neant_ultime: paire(-78, '#C9A2FF', (e) => {
    for (const s of [-1, 1] as const) e.at(s * 8, -8, s * 5, s, 1, (g) => {
      g.s('M-4 4 L-5 -40 L0 -54 L12 -70 L8 -50 L13 -42 L7 -36 L7 -20 L11 -14 L5 -8 L5 4 Z', 'voidSteel', { d: 2.2, rim: 1.4, lw: 2.1, over: [ov('M1 4 L1 -40 L5 -54 L12 -70 L8 -50 L13 -42 L7 -36 L7 -20 L11 -14 L5 -8 L5 4 Z', 'l', 1, 'gemP')] });
    });
    e.s('M-16 -13 L-7 -17 L0 -13 L7 -17 L16 -13 L13 9 L-13 9 Z', 'sunGold', { d: 2.2, rim: 1.3, lw: 2.1 });
    e.s('M-9 -9 L9 -9 L7 5 L-7 5 Z', 'voidSteel', { d: 1.2, rim: 0.7, lw: 1.6 });
    gemme(e, 0, -2, 4, 5.4, 'gemP');
    e.s('M-12 9 L12 9 L10 15 L-10 15 Z', '#1A1428', { d: 1, rim: 0.7, lw: 1.8 });
  }),

  /* ---------- faucilles à chaîne ---------- */
  kusarigama_fer: { ...paire(-64, '#D6EAE0', (e) => {
    faucille(e, 'iron', 'steel', 'darkwood', 'iron');
    e.ll('M-3.6 -32 L3.6 -29 M-3.6 -27 L3.6 -24', 1.7, '#4F9A4A.b');
    pommeau(e, 18, 'anneau', 'iron', undefined, 0.7);
  }), pend: { x: 0, y: 24, l: 20, chaine: 'iron', r: 2.6, libre: true, g: () => undefined }, off: poids('iron', 'iron') },
  kusarigama_venin: { ...paire(-66, '#C8F07A', (e) => {
    faucille(e, 'emeraldSteel', '#C8F07A', '#3B2A44', 'sunGold');
    serpent(e, 'M-4 12 C7 6 -7 -2 4 -8 C8 -16 -7 -22 -2 -30 C2 -38 -6 -44 -2 -52', 4.4, '#7BC043', [-2, -56, -14]);
    goutte(e, 45, -26, 0.8, '#7BC043');
    pommeau(e, 18, 'anneau', 'sunGold', undefined, 0.7);
  }), pend: { x: 0, y: 24, l: 20, chaine: 'sunGold', r: 2.6, libre: true, g: () => undefined }, off: poids('emeraldSteel', 'sunGold', (e) => { gemme(e, 0, -23, 3, 4.4, 'gemG'); }) },

  /* ---------- éventails ---------- */
  eventail: main(-66, '#FFC2A0', (e) => {
    const n = 7;
    const R = 66;
    const p = (a: number, r: number): Pt => [Math.sin((a * Math.PI) / 180) * r, 6 - Math.cos((a * Math.PI) / 180) * r];
    const bord: Pt[] = [];
    for (let i = 0; i < n; i++) { const a = -44 + (i * 88) / (n - 1); bord.push(p(a, R)); if (i < n - 1) bord.push(p(a + 44 / (n - 1), R - 5)); }
    const bas = Array.from({ length: n }, (_, i) => p(44 - (i * 88) / (n - 1), 26));
    e.s(poly([...bord, ...bas]), '#C8372A', { d: 2.6, rim: 1.3, lw: 2.1 });
    soleil(e, 0, -42, 13, 'sunGold', 'gemR', 12);
    for (let i = 0; i < n; i++) {
      const a = -44 + (i * 88) / (n - 1);
      e.at(0, 6, a, 1, 1, (g) => g.s(`M-1.4 0 L-1.8 ${-R + 4} L0 ${-R - 7} L1.8 ${-R + 4} L1.4 0 Z`, 'iron', { d: 0.8, rim: 0.7, lw: 1.5 }));
    }
    e.s(rond(0, 6, 4.4), 'brass', { d: 1.2, rim: 0.9, lw: 1.7 });
    ruban(e, 0, 10, 20, 2.2, '#F2E3B4', 96);
  }),
  eventails_ouragan: paire(-66, '#D6F2FF', (e) => {
    const n = 6;
    const R = 62;
    const p = (a: number, r: number): Pt => [Math.sin((a * Math.PI) / 180) * r, 6 - Math.cos((a * Math.PI) / 180) * r];
    const bord: Pt[] = [];
    for (let i = 0; i < n; i++) { const a = -40 + (i * 80) / (n - 1); bord.push(p(a, R)); if (i < n - 1) bord.push(p(a + 40 / (n - 1), R - 9)); }
    const bas = Array.from({ length: n }, (_, i) => p(40 - (i * 80) / (n - 1), 22));
    e.s(poly([...bord, ...bas]), '#DDEBF2', { d: 2.6, rim: 1.4, lw: 2.1 });
    const v = 'M-26 -30 C-12 -42 8 -38 8 -28 C8 -21 -2 -21 -2 -27 M-18 -20 C-4 -12 22 -20 26 -34 C27 -40 20 -42 18 -37';
    e.l(v, 5, 'ink').l(v, 2.8, 'cobalt.b');
    for (let i = 0; i < n; i++) {
      const a = -40 + (i * 80) / (n - 1);
      e.at(0, 6, a, 1, 1, (g) => g.s(`M-1.8 0 L-2.6 ${-R + 8} L0 ${-R - 11} L2.6 ${-R + 8} L1.8 0 Z`, i % 2 ? 'silver' : 'mithril', { d: 1, rim: 0.9, lw: 1.6 }));
    }
    e.s(rond(0, 6, 5), 'cobalt', { d: 1.4, rim: 1, lw: 1.8 });
    ruban(e, 0, 11, 22, 2.4, 'cobalt', 100);
    ruban(e, 0, 11, 17, 1.9, 'white', 82, 1.6);
  }),

  /* ---------- fouet ---------- */
  fouet: { fam: 'whip', tip: -110, mid: -70, slash: '#F4D9A8', g: (e) => {
    e.f((dc) => {
      const c = dc.ctx;
      const s = dc.crest;
      const q = (u: number): Pt => {
        const [a, b, d, f] = [[0, -18], [12 + s * 30, -50], [-22 + s * 40, -78], [8 + s * 60, -112]];
        const v = 1 - u;
        return [v ** 3 * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * d[0] + u ** 3 * f[0], v ** 3 * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * d[1] + u ** 3 * f[1]];
      };
      const N = 26;
      const seg = (u0: number, u1: number) => { const p = new Path2D(); const k = Math.ceil((u1 - u0) * N); for (let i = 0; i <= k; i++) { const [x, y] = q(u0 + ((u1 - u0) * i) / k); if (i) p.lineTo(x, y); else p.moveTo(x, y); } return p; };
      const lea = dc.m(RAW.leather);
      const os = dc.m(RAW.bone);
      for (const [u0, u1, w] of [[0, 0.4, 5.2], [0.36, 0.74, 4], [0.7, 1, 2.8]] as const) { const p = seg(u0, u1); ink(c, p, w + 2.8, INK); }
      for (const [u0, u1, w] of [[0, 0.4, 5.2], [0.36, 0.74, 4], [0.7, 1, 2.8]] as const) { const p = seg(u0, u1); ink(c, p, w, lea.b); ink(c, p, w * 0.3, lea.l); }
      // tresse, puis éclats d'os
      const t = new Path2D();
      for (let i = 1; i < 22; i++) { const [x, y] = q(i / 26); t.moveTo(x - 2, y + 1.4); t.lineTo(x + 2, y - 1.4); }
      ink(c, t, 1, INK_SOFT);
      for (const u of [0.56, 0.7, 0.84, 1]) {
        const [x, y] = q(u);
        const [x0, y0] = q(u - 0.04);
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(y - y0, x - x0) + Math.PI / 2);
        const p = new Path2D(u === 1 ? 'M-3 2 L0 -13 L3 2 Z' : 'M-2 0 L-8 -5 L-2.6 4 Z M2 0 L8 -5 L2.6 4 Z');
        ink(c, p, 2.6, INK);
        c.fillStyle = os.b;
        c.fill(p);
        c.restore();
      }
    }, { x0: -46, y0: -130, x1: 56, y1: 8 });
    poignee(e, -20, 14, 4, 'croise', 'darkLeather', '#4F9A4A');
    bague(e, -20, 5, 4.8, 'brass');
    pommeau(e, 16, 'crane', 'bone', undefined, 0.94);
  } },

  /* ---------- pavois à pointes ---------- */
  bouclier_pique: { fam: 'shieldw', tip: -30, mid: -14, slash: '#FFE1A6', g: (e) => e.at(0, 2, -90, 1, 1, (g) => {
    for (const y of [-26, -4, 18]) g.at(24, y, 90, 1, 1, (h) => h.s('M-5 3 L0 -16 L5 3 Z', 'steel', { d: 1.6, rim: 1.1, lw: 1.9 }));
    g.s('M-24 -38 C-10 -46 10 -46 24 -38 L25 28 C16 42 -16 42 -25 28 Z', 'darkiron', { d: 4.6, rim: 1.7, lw: 2.4 });
    g.l('M-18.6 -33 C-8 -38.6 8 -38.6 18.6 -33 L19.6 25 C12 35 -12 35 -19.6 25 Z', 5.6, 'ink').l('M-18.6 -33 C-8 -38.6 8 -38.6 18.6 -33 L19.6 25 C12 35 -12 35 -19.6 25 Z', 3.4, 'sunGold.b').l('M-18.6 -33 C-8 -38.6 8 -38.6 18.6 -33', 1, 'sunGold.l');
    for (const [x, y] of [[-10, -22], [10, -22], [-11, 18], [11, 18]] as const) { g.s(rond(x, y, 5), 'iron', { d: 1.4, rim: 1, lw: 1.7 }); g.s(`M${x - 3} ${y + 1} L${x + 1} ${y - 7} L${x + 3} ${y + 1} Z`, 'steel', { d: 0.8, rim: 0.8, lw: 1.5 }); }
    lion(g, 0, -2, 0.98, 'sunGold');
  }) },
};
void corne; void croc; void etoileD; void lame; void ovl; void plume; void trou;
