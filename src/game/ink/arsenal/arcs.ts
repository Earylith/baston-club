// Arcs : la poignée en (0,0), une branche vers le haut et une vers le bas, le ventre vers +x, la corde vers -x.
import { aile, bague, clous, courbe, croc, Etabli, etoile, feuille, flamme, gemme, laurier, lune, ov, ovl, plume, poly, Pt, rond, runes, soleil, tete, trou } from '../forge';
import type { Dessin } from './commun';
import { plumes, ruban } from './commun';

export type PointeT = 'fer' | 'large' | 'barbelee' | 'glace' | 'feu' | 'eclair' | 'os' | 'lune' | 'etoile';
export interface Arc extends Dessin {
  /** attache de la corde en haut (en bas : la même, retournée) */
  corde: { x: number; y: number; m?: string; w?: number };
  fleche: { p: PointeT; hampe: string; tete: string; plume: string };
}
const arc = (h: number, x: number, slash: string, fleche: [PointeT, string, string, string], g: (e: Etabli) => void, corde: { m?: string; w?: number; y?: number } = {}): Arc => ({
  fam: 'bow', tip: -h, mid: -h * 0.48, slash, g,
  corde: { x, y: -(corde.y ?? h), m: corde.m, w: corde.w },
  fleche: { p: fleche[0], hampe: fleche[1], tete: fleche[2], plume: fleche[3] },
});
/** Branche épaisse le long d'une ligne : [x, y, demi-épaisseur]. */
const branche = (pts: [number, number, number][]): string => {
  const L: Pt[] = [];
  const R: Pt[] = [];
  pts.forEach(([x, y, w], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n];
    L.push([x + nx * w, y + ny * w]);
    R.push([x - nx * w, y - ny * w]);
  });
  return courbe([...L, ...R.reverse()], true, 0.15);
};
/** Dessine les deux branches. */
const deuxBranches = (e: Etabli, g: (e: Etabli) => void) => e.at(0, 0, 0, 1, -1, g).at(0, 0, 0, 1, 1, g);
const prise = (e: Etabli, m: string, f = 'brass', h = 8, w = 4.4, x = -1) => {
  e.s(`M${x - w} ${-h} L${x + w} ${-h} C${x + w + 1} ${-h * 0.4} ${x + w + 1} ${h * 0.4} ${x + w} ${h} L${x - w} ${h} C${x - w - 1} ${h * 0.4} ${x - w - 1} ${-h * 0.4} ${x - w} ${-h} Z`, m, { d: 1.4, rim: 0.8, lw: 1.7 });
  let d = '';
  for (let y = -h + 2.4; y + 1.6 < h; y += 3.6) d += `M${x - w} ${y} L${x + w} ${y + 1.8} `;
  e.l(d, 1.1);
  e.at(x, 0, 0, 1, 1, (g) => { bague(g, -h, 2.8, w + 0.6, f); bague(g, h, 2.8, w + 0.6, f); });
};

export const ARCS: Record<string, Arc> = {
  arc_court: arc(48, -7, '#C8F0D8', ['fer', 'wood', 'steel', 'plumeW'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 3.6], [4, -16, 3.6], [4.6, -30, 3], [-1, -42, 2.4], [-8, -50, 1.8]]), 'wood', { d: 1.6, rim: 1, lw: 1.9 });
      g.ll('M0 -24 L8.6 -22 M0.4 -28 L8.8 -27', 1.6, 'leather.b');
    });
    prise(e, 'darkLeather', 'leather', 7);
  }),
  arc_fosse: arc(56, -8, '#DCE8C8', ['fer', 'wood', 'iron', '#7A9A4A'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4], [5, -18, 4.2], [4, -34, 3.2], [1, -44, 3], [-9, -58, 1.7]]), '#A9763F', { d: 1.7, rim: 1, lw: 1.9 });
      g.l('M3 -12 C6 -20 5 -30 3 -38', 1);
      g.s('M8 -29 L15 -35 L16 -31 L9 -25 Z', '#A9763F', { d: 1, rim: 0.7, lw: 1.5 });
      feuille(g, 15, -33, 52, 0.62, 'gemG');
    });
    feuille(e, 4, -44, 24, 0.7, 'gemG');
    prise(e, 'cloth', 'rope', 7, 4.6);
  }),
  arc_composite: arc(54, -13, '#FDE68A', ['fer', 'darkwood', 'steel', 'gemG'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4], [8, -15, 4], [9, -30, 3.4], [-1, -44, 2.8], [-9, -51, 2.4], [-14, -60, 1.7]]), 'darkwood', { d: 1.7, rim: 1, lw: 1.9 });
      g.s(branche([[-5, -47, 3], [-10, -52, 2.8], [-14, -60, 1.9]]), 'bone', { d: 1.2, rim: 0.8, lw: 1.7 });
      g.ll('M3.4 -20 L13 -18 M4 -25 L13 -24', 1.8, '#4F9A4A.b');
    });
    prise(e, '#3E6B3A', 'brass');
  }, { y: 57 }),
  arc_chasse: arc(60, -11, '#C8F0D8', ['barbelee', 'darkwood', 'steel', '#B4402F'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4.2], [7, -18, 4.2], [8, -34, 3.6], [1, -49, 2.8], [-8, -58, 2.2], [-15, -57, 1.8]]), '#6E4326', { d: 1.8, rim: 1.1, lw: 2 });
      g.s(branche([[4, -12, 1.4], [10, -24, 1.6], [8, -38, 1.2]]), '#C99A5A', { d: 0.6, rim: 0.6, lw: 1.2 });
      g.ll('M1 -45 L6 -40', 2, 'rope.b');
    });
    plumes(e, 6, 40, 140, 18, ['#B4402F', 'plumeW'], 28);
    prise(e, 'leather', 'iron');
  }, { y: 59 }),
  arc_ours: arc(60, -9, '#F4D9A8', ['large', 'darkwood', 'iron', 'fur'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 6], [8, -18, 6.4], [8, -36, 5.4], [0, -50, 4], [-10, -61, 2.4]]), '#5A3A22', { d: 2.4, rim: 1.2, lw: 2.2 });
      for (const [x, y, a] of [[2, -48, -118], [7, -40, -104], [10, -31, -92]] as const) croc(g, x, y, a, 5, 10, 'bone');
      g.s('M-1 -12 L4 -15 L2 -20 L6 -23 L3 -28 L7 -34 L10 -30 L14 -33 L15 -27 L18 -24 L16 -19 L18 -14 L13 -13 L10 -8 L6 -11 L2 -8 Z', 'fur', { d: 2, rim: 0.9, lw: 1.8 });
      g.l('M7 -28 L8 -23 M11 -24 L12 -18 M7 -18 L8 -13', 1.1);
    });
    prise(e, 'darkLeather', 'iron', 11, 5.4, 0);
    tete(e, 7, -1, 0.82, 'fur', 'ours', 'gemY');
  }),
  arc_runes: arc(60, -10, '#FFC58A', ['feu', 'darkwood', 'fire', '#7A3B2A'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-5 -2 L4 -2 L14 -16 L16 -30 L10 -46 L-6 -62 L-12 -60 L-2 -46 L4 -30 L2 -16 Z', '#7A4E2C', { d: 2.2, rim: 1.2, lw: 2.1 });
      g.l('M3 -18 L9 -30 L4 -44', 0.9);
      g.at(9, -26, 14, 1, 1, (h) => runes(h, 0, -6, 6, 2, 0.86, 'fire.l', 2));
      g.at(3, -46, -34, 1, 1, (h) => runes(h, 0, 0, 0, 1, 0.8, 'fire.l', 4));
      g.s('M-4 -63 L-14 -64 L-13 -57 L-5 -57 Z', 'brass', { d: 1.2, rim: 0.9, lw: 1.6 });
    });
    prise(e, '#4A2A1C', 'brass');
    gemme(e, 5.6, 0, 2.6, 3.6, 'fire');
  }, { y: 60 }),
  arc_meute: arc(58, -10, '#E6E0D4', ['os', 'wood', 'bone', 'furWhite'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4], [7, -17, 4], [8, -33, 3.6], [0, -47, 2.8], [-11, -58, 1.8]]), '#8A7560', { d: 1.8, rim: 1, lw: 1.9 });
      g.s('M-2 -44 L4 -50 L6 -44 L12 -44 L10 -37 L15 -32 L9 -28 L4 -32 L1 -36 Z', 'furWhite', { d: 1.6, rim: 0.8, lw: 1.7 });
      croc(g, -6, -52, 40, 4.6, 10, 'bone');
    });
    plumes(e, 5, 34, 150, 20, ['furWhite', '#5E6B78'], 28);
    prise(e, '#5E6B78', 'silver', 9, 4.6, 0);
    tete(e, 7, -1, 0.8, '#9AA3AC', 'loup', 'gemY');
  }),
  arc_bois_fer: arc(58, -11, '#D5DAE0', ['barbelee', 'darkwood', 'darkiron', 'plume'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4.6], [7, -17, 4.8], [8, -33, 4], [1, -47, 3], [-12, -58, 2]]), '#4F4238', { d: 2, rim: 1.1, lw: 2 });
      for (const [x, y, r] of [[8, -24, 12], [4, -42, -28]] as const) g.at(x, y, r, 1, 1, (h) => { h.s('M-6 -4 L6 -4 L6 4 L-6 4 Z', 'darkiron', { d: 1.2, rim: 0.9, lw: 1.6 }); clous(h, [[-2.8, 0], [2.8, 0]], 1.3, 'steel'); });
      g.s('M-8 -60 L-15 -60 L-14 -53 L-7 -53 Z', 'darkiron', { d: 1, rim: 0.8, lw: 1.6 });
      g.l('M4 -12 C8 -18 8 -26 7 -32', 0.9);
    });
    prise(e, '#6B2A1C', 'darkiron');
  }),
  arc_composite_steppe: arc(50, -18, '#FFE7A0', ['fer', 'wood', 'steel', '#C8372A'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4.2], [12, -12, 4.4], [16, -26, 4], [6, -40, 3.2], [-8, -45, 2.8], [-13, -52, 2.4], [-14, -64, 1.8]]), '#8F2F1E', { d: 1.9, rim: 1.1, lw: 2 });
      g.s(branche([[8, -12, 1.8], [14, -24, 1.9], [7, -36, 1.5]]), 'sunGold', { d: 0.7, rim: 0.7, lw: 1.3 });
      g.s(branche([[-7, -45, 3.4], [-13, -52, 3], [-14, -65, 2]]), 'bone', { d: 1.2, rim: 0.9, lw: 1.7 });
      g.at(-10, -48, -40, 1, 1, (h) => bague(h, 0, 3.4, 4, 'sunGold'));
    });
    prise(e, '#4A2A1C', 'sunGold');
    ruban(e, -14, 62, 16, 2, '#C8372A', 96);
  }, { y: 58 }),
  arc_venin: arc(58, -10, '#C8F07A', ['barbelee', 'darkwood', '#7BC043', '#3E5B2A'], (e) => {
    deuxBranches(e, (g) => {
      const d = 'M-1 -3 C6 -10 14 -18 9 -28 C5 -36 11 -42 5 -48 C1 -52 -5 -52 -9 -57';
      g.l(d, 10.4, 'ink').l(d, 7.8, 'emeraldSteel.s').l(d, 5.4, 'emeraldSteel.b').l(d, 1.8, '#C8F07A.b');
      g.l('M5 -14 L9 -12 M9 -22 L13 -22 M6 -32 L10 -34 M6 -42 L10 -42', 1.2);
      g.at(-9, -58, -58, 1, 1, (h) => {
        h.s('M0 5 C-6 3 -7 -4 -4 -9 C-2 -13 2 -13 4 -9 C7 -4 6 3 0 5 Z', 'emeraldSteel', { d: 1.6, rim: 1, lw: 1.8 });
        h.l('M-3 -4 L-2.8 -3.8 M3 -4 L2.8 -3.8', 2, 'gemY.l');
        h.l('M0 -12 L0 -17 L-2 -20 M0 -17 L2 -20', 1.2, 'gemR.b');
      });
    });
    prise(e, '#2C3A1C', 'brass');
    gemme(e, 5, 0, 2.6, 4, 'gemG');
  }),
  arc_esprits: arc(60, -10, '#D6F5EC', ['lune', '#6E6A66', '#BFF5DC', 'plumeW'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4], [8, -14, 3.4], [5, -28, 4], [10, -40, 2.8], [1, -50, 2.8], [-11, -61, 1.4]]), '#857C78', { d: 1.8, rim: 1, lw: 2 });
      g.s('M8 -14 L18 -20 L21 -28 L16 -24 L9 -21 Z M10 -40 L20 -44 L22 -52 L17 -47 L9 -45 Z', '#857C78', { d: 1.2, rim: 0.8, lw: 1.7 });
      g.l('M4 -10 C7 -18 3 -24 6 -32 M7 -40 L2 -48', 1);
    });
    prise(e, '#4B4644', 'silver', 8, 4.8);
    trou(e, 'M2 -3.6 C4 -6 7 -5 7 -2 C6 1 3 0 2 -3.6 Z M3 3 L7 2 L6 6 Z');
    for (const [x, y, s] of [[20, -26, 0.3], [19, 40, 0.26], [21, -52, 0.22]] as const) flamme(e, x, y, s, 'jade', 'mithril');
  }, { m: '#EFFFF8', w: 1.1 }),
  arc_givre: arc(58, -11, '#BAE6FD', ['glace', 'silver', 'ice', 'frostCrystal'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-5 -2 L4 -2 L15 -14 L10 -18 L20 -28 L9 -32 L12 -44 L0 -46 L-4 -58 L-14 -62 L-9 -50 L-1 -40 L3 -28 L1 -14 Z', 'ice', { d: 2, rim: 1.3, lw: 2.1, over: [ov('M15 -14 L10 -18 L20 -28 L9 -32 L12 -44 L0 -46 L4 -40 L6 -28 L6 -14 Z', 'l', 0.7)] });
      g.l('M3 -10 L8 -18 M4 -26 L10 -28 M0 -40 L5 -42', 1, 'frostCrystal.s');
    });
    prise(e, '#2F5E86', 'silver');
    e.s('M4 -6 L14 0 L4 6 Z', 'frostCrystal', { d: 1.2, rim: 1, lw: 1.7 });
  }, { m: '#E6F8FF' }),
  arc_cristal_hiver: arc(62, -12, '#CFF1FF', ['glace', 'mithril', 'frostCrystal', 'white'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-4 -2 L6 -4 L16 -20 L14 -36 L2 -52 L-13 -66 L-9 -54 L1 -40 L5 -26 L2 -12 Z', 'frostCrystal', { d: 2.2, rim: 1.5, lw: 2.1, over: [ov('M6 -4 L16 -20 L14 -36 L2 -52 L-13 -66 L-2 -50 L8 -36 L10 -22 Z', 'l', 0.8), ovl('M5 -26 L16 -20 M1 -40 L14 -36 M-9 -54 L2 -52 M2 -12 L10 -13', 0.9, 's', 0.9)] });
      g.s('M14 -32 L26 -38 L17 -24 Z', 'mithril', { d: 1.2, rim: 1, lw: 1.7 });
      g.s('M10 -44 L18 -54 L4 -52 Z', 'mithril', { d: 1.2, rim: 1, lw: 1.7 });
    });
    prise(e, '#3468B5', 'mithril');
    gemme(e, 6, 0, 3.4, 5.6, 'gemB');
  }, { m: '#F2FCFF' }),
  arc_foudre: arc(60, -12, '#A8E4FF', ['eclair', 'cobalt', 'gemY', 'silver'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-4 -2 L4 -2 L20 -20 L10 -22 L18 -40 L4 -40 L2 -54 L-14 -64 L-6 -48 L-3 -34 L6 -34 L0 -18 L8 -16 Z', 'gemY', { d: 1.8, rim: 1.2, lw: 2.1, over: [ov('M4 -2 L20 -20 L10 -22 L18 -40 L4 -40 L2 -54 L-14 -64 L0 -52 L2 -37 L13 -37 L6 -20 L14 -18 L0 -2 Z', 'l', 0.8)] });
      g.s('M-1 -12 L10 -9 L8 -3 L-3 -5 Z', 'cobalt', { d: 1.2, rim: 0.9, lw: 1.7 });
    });
    prise(e, '#1E2F55', 'silver');
    gemme(e, 5.6, 0, 2.8, 4.4, 'gemB');
  }, { m: '#BDEBFF' }),
  grand_arc_if: arc(82, -8, '#F4D9A8', ['large', 'wood', 'steel', 'plumeW'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 4.8], [5, -24, 4.8], [5.4, -46, 4], [0, -66, 3], [-9, -84, 1.8]]), '#A4552B', { d: 1.8, rim: 1.1, lw: 2 });
      g.s(branche([[2, -4, 1.6], [8, -24, 1.7], [8, -46, 1.4], [2, -66, 1]]), '#F0D9A6', { d: 0.6, rim: 0.6, lw: 1.1 });
      g.s('M-4 -84 L-13 -87 L-12 -78 L-5 -78 Z', 'boneDark', { d: 1.1, rim: 0.8, lw: 1.6 });
      g.ll('M0.6 -34 L11 -33 M0.8 -38 L11 -37.4', 1.7, 'cloth.b');
    });
    prise(e, 'darkLeather', 'brass', 10, 5);
  }),
  arc_long_guerre: arc(72, -9, '#E2E8F0', ['large', 'darkwood', 'darkiron', '#6B1B22'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 5], [6, -20, 5], [6.6, -40, 4.2], [0, -58, 3.2], [-10, -73, 2]]), '#5E3C27', { d: 2, rim: 1.1, lw: 2.1 });
      for (const [x, y, r] of [[7, -26, 10], [6, -44, -8]] as const) g.at(x, y, r, 1, 1, (h) => h.s('M-6.4 -3.6 L6.4 -3.6 L6.4 3.6 L-6.4 3.6 Z', 'steel', { d: 1.2, rim: 0.9, lw: 1.7 }));
      g.s('M-5 -73 L-15 -76 L-13 -66 L-5 -66 Z', 'steel', { d: 1.2, rim: 0.9, lw: 1.7 });
      g.s('M9 -14 L22 -12 L11 -7 Z', 'steel', { d: 1.2, rim: 1, lw: 1.7 });
    });
    prise(e, '#6B1B22', 'steel', 9, 5);
    ruban(e, 6, 44, 20, 2.4, '#6B1B22', 98);
  }),
  arc_croc: arc(58, -13, '#FFF6DC', ['os', 'darkwood', 'bone', '#8F2119'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-6 2 C2 -4 14 -10 15 -26 C15 -42 2 -54 -15 -63 C-6 -50 1 -40 2 -28 C3 -16 -3 -8 -8 -3 Z', 'bone', { d: 2.6, rim: 1.4, lw: 2.2 });
      g.l('M4 -8 C10 -14 11 -22 10 -30 M1 -44 L7 -40', 1.1);
      g.ll('M0 -34 L15 -30 M1 -39 L14 -35', 2, '#8F2119.b');
    });
    e.s('M-9 -11 L5 -13 L9 -5 L9 5 L5 13 L-9 11 L-10 0 Z', 'darkLeather', { d: 2, rim: 1, lw: 2 });
    e.ll('M-8 -8 L8 6 M8 -6 L-8 8', 2.4, 'rope.b');
    plumes(e, -6, 12, 168, 20, ['#8F2119', 'plumeW'], 26);
  }, { y: 61 }),
  arc_constellation: arc(62, -11, '#CFE0FF', ['etoile', 'silver', 'mithril', 'cobalt'], (e) => {
    deuxBranches(e, (g) => {
      g.s(branche([[-1, -3, 5], [9, -18, 5.6], [10, -36, 5], [1, -52, 3.8], [-13, -63, 1.8]]), '#26305E', { d: 2, rim: 1.2, lw: 2.1 });
      const pts: Pt[] = [[5, -11], [11, -23], [8, -34], [10, -44], [-1, -54]];
      g.l(poly(pts, false), 1.1, 'mithril.b');
      pts.forEach(([x, y], i) => etoile(g, x, y, i % 2 ? 4.6 : 3.4, 'mithril', 4, 0.36));
      g.s('M-6 -64 L-15 -68 L-12 -58 Z', 'silver', { d: 1, rim: 0.9, lw: 1.6 });
    });
    prise(e, '#151B3C', 'silver');
    etoile(e, 6, 0, 7, 'silver', 5, 0.42);
  }, { m: '#DCE9FF' }),
  arc_composite_faucon: arc(58, -12, '#FFE7A0', ['large', 'wood', 'sunGold', 'sunGold'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-4 -2 L5 -4 C14 -12 17 -24 14 -36 L18 -44 L9 -43 L9 -54 L1 -50 L-3 -62 L-9 -55 L-16 -62 L-12 -50 C-4 -42 3 -32 3 -20 C3 -12 0 -6 -4 -2 Z', 'sunGold', { d: 2.4, rim: 1.4, lw: 2.1 });
      g.l('M6 -14 C8 -26 6 -34 12 -42 M3 -28 C2 -38 4 -42 7 -51 M-1 -38 C-4 -44 -4 -50 -4 -58', 1.2, 'gold.s');
    });
    prise(e, '#6B3A1C', 'gold', 9, 4.6, -1);
    e.s('M0 -9 C8 -12 14 -7 15 -1 L21 2 L15 5 C12 9 5 10 0 7 Z', 'gold', { d: 2, rim: 1.2, lw: 2 });
    e.l('M8 -3 L11 -2.4', 2.4, 'ink');
    e.s('M14 -1 L22 2 L15 5 Z', 'darkiron', { d: 0.8, rim: 0.7, lw: 1.5 });
  }, { y: 60 }),
  arc_phoenix: arc(62, -12, '#FFC06A', ['feu', 'sunGold', 'fire', 'fire'], (e) => {
    deuxBranches(e, (g) => {
      for (const [x, y, a, l, m] of [[7, -14, 52, 20, 'gemR'], [10, -24, 34, 22, 'fire'], [8, -36, 14, 22, 'sunGold'], [2, -46, -8, 20, 'fire']] as const) plume(g, x, y, a, l, m);
      g.s(branche([[-1, -3, 4.4], [8, -17, 4.6], [8, -34, 3.8], [0, -49, 3], [-12, -63, 1.8]]), '#A3281E', { d: 1.9, rim: 1.1, lw: 2 });
      g.l('M4 -10 C9 -20 8 -32 2 -44', 1.3, 'gemY.b');
    });
    prise(e, '#5A1F14', 'sunGold');
    e.s('M1 -8 C8 -10 13 -6 14 -1 L20 1 L14 4 C10 8 4 8 1 6 Z', 'sunGold', { d: 1.8, rim: 1.2, lw: 1.9 });
    e.l('M8 -2.6 L10.6 -2', 2.2, 'gemR.s');
  }, { m: '#FFE3A0' }),
  arc_eclipse: arc(64, -13, '#FFD9A0', ['feu', 'obsidian', 'fire', 'obsidian'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-5 -2 L6 -3 C20 -14 21 -38 2 -54 C-4 -60 -10 -64 -17 -66 C-6 -54 5 -42 5 -26 C5 -14 1 -7 -5 -2 Z', 'obsidian', { d: 2.8, rim: 1.4, lw: 2.2, over: [ov('M6 -3 C20 -14 21 -38 2 -54 C-4 -60 -10 -64 -17 -66 C-4 -60 14 -46 14 -28 C14 -16 10 -8 6 -3 Z', 'l', 1, 'sunGold')] });
      for (const [x, y, a] of [[18, -18, 78], [17, -32, 58], [10, -46, 36]] as const) g.at(x, y, a, 1, 1, (h) => h.s('M-2.4 0 L0 -9 L2.4 0 Z', 'sunGold', { d: 0.8, rim: 0.8, lw: 1.4 }));
    });
    prise(e, '#1E1A2C', 'sunGold');
    soleil(e, 6, 0, 9.4, 'sunGold', 'gemR', 10);
    e.s(rond(6, 0, 5), 'obsidian', { d: 1.2, rim: 0.9, lw: 1.5 });
  }, { m: '#FFD27A' }),
  arc_cristal_lunaire: arc(64, -14, '#E6F2FF', ['lune', 'silver', 'mithril', 'mithril'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M-4 -2 L7 -3 C20 -16 20 -40 0 -56 C-6 -61 -12 -65 -18 -66 C-8 -55 4 -42 4 -26 C4 -14 1 -8 -4 -2 Z', 'mithril', { d: 2.6, rim: 1.6, lw: 2.1 });
      g.l('M9 -10 C16 -22 14 -38 2 -50', 1.3, 'gemB.b');
      lune(g, 13, -30, 200, 6.4, 'silver', 0.5);
      gemme(g, -4, -56, 2.4, 3.6, 'gemB');
    });
    prise(e, '#33508E', 'silver');
    lune(e, 8, 0, 180, 9, 'silver', 0.5);
  }, { m: '#F2FAFF' }),
  arc_chasse_sauvage: arc(62, -13, '#E9DCC0', ['os', 'darkwood', 'bone', 'fur'], (e) => {
    deuxBranches(e, (g) => {
      g.s('M9 -17 C18 -18 24 -24 26 -34 C20 -30 15 -28 10 -28 Z M8 -34 C17 -36 22 -42 23 -52 C17 -47 12 -45 7 -45 Z M-2 -50 C6 -54 9 -60 8 -68 C3 -62 -3 -60 -8 -60 Z', 'boneDark', { d: 1.6, rim: 1, lw: 1.9 });
      g.s(branche([[-1, -3, 5], [9, -17, 5], [9, -34, 4.4], [0, -50, 3.6], [-15, -66, 1.8]]), 'boneDark', { d: 2.1, rim: 1.2, lw: 2.1 });
      g.l('M4 -8 C9 -18 8 -30 4 -40', 1.1);
    });
    prise(e, '#3E5B2A', 'brass', 9, 5);
    e.s('M1 -9 L13 -7 L18 0 L13 7 L1 9 C5 4 5 -4 1 -9 Z', 'boneDark', { d: 1.8, rim: 1, lw: 1.9 });
    e.l('M7 -3 L11 -1.6 M7 3 L11 1.6', 2.4, 'ink');
    e.l('M7.6 -2.6 L7.7 -2.6 M7.6 2.6 L7.7 2.6', 1.5, 'gemG.l');
    plumes(e, 0, 12, 160, 18, ['fur', '#3E5B2A'], 26);
  }, { y: 63 }),
  arc_artemis: arc(66, -14, '#FFF6CE', ['etoile', 'silver', 'sunGold', 'white'], (e) => {
    deuxBranches(e, (g) => {
      aile(g, 9, -13, 14, 0.66, 'white');
      g.s(branche([[-1, -3, 4.8], [9, -18, 5], [11, -36, 4.2], [2, -53, 3.2], [-9, -60, 2.8], [-15, -70, 2]]), 'sunGold', { d: 2.1, rim: 1.3, lw: 2.1 });
      g.l('M5 -10 C11 -20 12 -32 7 -43', 1.6, 'mithril.l');
      etoile(g, -3, -57, 5.6, 'gemB', 4, 0.36);
      gemme(g, 11, -30, 2.6, 4, 'gemB');
    });
    prise(e, 'white', 'gold', 9, 4.8);
    laurier(e, 5, 2, 9, 'gold', 4);
    gemme(e, 6, 0, 3, 4.6, 'gemB');
  }, { m: '#FFF9E0', y: 68 }),
};
void ovl; void rond;

/** Pointes de flèche, dirigées vers +x ; l'empennage est derrière (x négatif). */
export const POINTES: Record<PointeT, string> = {
  fer: 'M22 -3.4 L33 0 L22 3.4 L24 0 Z',
  large: 'M19 -5 L35 0 L19 5 L22 0 Z',
  barbelee: 'M17 -5.4 L24 -2.4 L35 0 L24 2.4 L17 5.4 L20 0 Z',
  glace: 'M18 0 L23 -4.6 L30 -2.6 L37 0 L30 2.6 L23 4.6 Z',
  feu: 'M18 -4.4 C22 -4 26 -5 30 -3 L38 0 L30 3 C26 5 22 4 18 4.4 C21 1 21 -1 18 -4.4 Z',
  eclair: 'M17 -5 L28 -1.4 L26 -4 L38 0 L27 1.4 L29 4 L17 5 L21 0 Z',
  os: 'M20 -4 C26 -4 32 -2 36 0 C32 2 26 4 20 4 L22 0 Z',
  lune: 'M20 -7 C32 -6 32 6 20 7 C26 3 26 -3 20 -7 Z M26 -1.4 L38 0 L26 1.4 Z',
  etoile: 'M20 0 L25 -2 L27 -7 L29 -2 L39 0 L29 2 L27 7 L25 2 Z',
};
