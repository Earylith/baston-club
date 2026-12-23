// Arbalètes, canons et armes de jet. Vues de dessus : la bouche vers -y, la crosse vers +y.
import { aile, bague, clous, crane, engrenageD, Etabli, etoile, etoileD, flamme, gemme, lion, ov, ovl, plume, poly, rond, soleil, trou } from '../forge';
import { Dessin, goutte, ruban } from './commun';

const tir = (tip: number, slash: string, g: (e: Etabli) => void, grip2 = 18): Dessin => ({ fam: 'gun', twoHand: true, grip2, tip, mid: tip * 0.64, slash, g });
const jet = (tip: number, slash: string, g: (e: Etabli) => void): Dessin => ({ fam: 'throw', tip, mid: tip * 0.5, slash, g });
/** Corde tendue jusqu'à la noix. */
const corde = (e: Etabli, x: number, y: number, n: number, c = '#F4EBDA', w = 1.6) => {
  const d = `M${-x} ${y} L0 ${n} L${x} ${y}`;
  e.l(d, w + 1.8, 'ink').l(d, w, c + '.b');
};
/** Carreau d'arbalète, pointe en y0. */
const carreau = (e: Etabli, x: number, y0: number, y1: number, m: string, bois = 'wood', s = 1) => {
  e.s(`M${x - 1.3 * s} ${y0 + 8} L${x + 1.3 * s} ${y0 + 8} L${x + 1.3 * s} ${y1} L${x - 1.3 * s} ${y1} Z`, bois, { d: 0.7, rim: 0.5, lw: 1.4 });
  e.s(`M${x} ${y0} L${x + 4 * s} ${y0 + 9 * s} L${x + 1.4 * s} ${y0 + 11 * s} L${x - 1.4 * s} ${y0 + 11 * s} L${x - 4 * s} ${y0 + 9 * s} Z`, m, { d: 1, rim: 0.9, lw: 1.6 });
};

export const TIRS: Record<string, Dessin> = {
  /* ---------- arbalètes ---------- */
  arbalete_poing: tir(-62, '#C8F0D8', (e) => {
    corde(e, 25, -34, -14);
    e.s('M0 -46 C12 -46 22 -42 28 -32 L24 -28 C18 -36 10 -39 0 -39 C-10 -39 -18 -36 -24 -28 L-28 -32 C-22 -42 -12 -46 0 -46 Z', 'wood', { d: 1.8, rim: 1.1, lw: 2 });
    e.s('M-4.6 -50 L4.6 -50 L5 6 C8 12 7 18 4 22 L-5 20 C-6 14 -5 10 -5 6 Z', 'darkwood', { d: 2, rim: 1, lw: 2 });
    e.l('M0 -46 L0 -12', 1.4);
    carreau(e, 0, -64, -14, 'steel');
    e.ll('M-6 -43 L6 -37 M6 -43 L-6 -37', 2, '#4F9A4A.b');
    bague(e, -10, 4, 5.4, 'iron');
    ruban(e, -4, 18, 16, 2.4, '#4F9A4A', 104);
  }),
  arbalete_double: tir(-72, '#BFE0FF', (e) => {
    corde(e, 32, -38, -14);
    corde(e, 27, -24, -6);
    e.s('M0 -40 C12 -40 24 -36 31 -24 L27 -20 C19 -30 10 -33 0 -33 C-10 -33 -19 -30 -27 -20 L-31 -24 C-24 -36 -12 -40 0 -40 Z', 'iron', { d: 1.7, rim: 1.1, lw: 1.9 });
    e.s('M0 -54 C14 -54 28 -50 36 -37 L32 -33 C23 -44 12 -47 0 -47 C-12 -47 -23 -44 -32 -33 L-36 -37 C-28 -50 -14 -54 0 -54 Z', 'steel', { d: 2, rim: 1.2, lw: 2 });
    e.s('M-8 -58 L8 -58 L8.6 -2 L5 8 L6 22 L-6 22 L-5 8 L-8.6 -2 Z', 'wood', { d: 2.4, rim: 1.1, lw: 2.1 });
    e.l('M-4 -56 L-4 -12 M4 -56 L4 -12', 1.5);
    carreau(e, -4, -74, -14, 'mithril', 'darkwood', 0.86);
    carreau(e, 4, -74, -14, 'mithril', 'darkwood', 0.86);
    e.s('M-10 -53 L10 -53 L10 -47 L-10 -47 Z', 'brass', { d: 1.3, rim: 0.9, lw: 1.7 });
    e.s('M-10 -11 L10 -11 L10 -6 L-10 -6 Z', 'brass', { d: 1.3, rim: 0.9, lw: 1.7 });
    clous(e, [[-7, -50], [7, -50]], 1.3, 'darkiron');
  }),
  arbalete_acier: tir(-74, '#E2E8F0', (e) => {
    corde(e, 33, -38, -14);
    e.s('M0 -54 C16 -56 30 -52 38 -38 L32 -33 C24 -44 12 -47 0 -46 C-12 -47 -24 -44 -32 -33 L-38 -38 C-30 -52 -16 -56 0 -54 Z', 'steel', { d: 2.4, rim: 1.5, lw: 2.2, over: [ovl('M-31 -40 C-22 -50 -10 -51 0 -50.6 C10 -51 22 -50 31 -40', 1, 's', 0.8)] });
    e.s('M-5.6 -60 L5.6 -60 L6.4 -4 L4.6 8 L8 24 L-7 24 L-4.6 8 L-6.4 -4 Z', 'iron', { d: 2.4, rim: 1.3, lw: 2.1 });
    e.l('M0 -58 L0 -14', 1.5);
    carreau(e, 0, -76, -14, 'darkiron', 'silver', 1.1);
    e.s('M-9 -57 L9 -57 L11 -50 L9 -43 L-9 -43 L-11 -50 Z', 'darkiron', { d: 1.6, rim: 1.1, lw: 1.9 });
    clous(e, [[-6, -50], [6, -50]], 1.7, 'steel');
    e.l(rond(0, -66, 5, 6), 4.4, 'ink').l(rond(0, -66, 5, 6), 2.2, 'darkiron.b');
    e.s('M-6 10 L6 10 L7 22 L-6 22 Z', '#7A2A20', { d: 1.2, rim: 0.7, lw: 1.6 });
  }),
  arbalete_treuil: tir(-76, '#F4D9A8', (e) => {
    corde(e, 36, -38, -8);
    e.s('M0 -58 C16 -58 32 -54 42 -38 L35 -32 C26 -45 13 -49 0 -49 C-13 -49 -26 -45 -35 -32 L-42 -38 C-32 -54 -16 -58 0 -58 Z', 'darkwood', { d: 2.4, rim: 1.3, lw: 2.2 });
    for (const x of [-24, -13, 13, 24]) e.s(`M${x - 2.4} ${-56 + Math.abs(x) * 0.2} L${x + 2.4} ${-56 + Math.abs(x) * 0.2} L${x + 2.4} ${-45 + Math.abs(x) * 0.24} L${x - 2.4} ${-45 + Math.abs(x) * 0.24} Z`, 'brass', { d: 1, rim: 0.8, lw: 1.5 });
    e.s('M-6.6 -62 L6.6 -62 L7.4 14 L6 26 L-6 26 L-7.4 14 Z', 'wood', { d: 2.4, rim: 1.2, lw: 2.1 });
    e.l('M0 -60 L0 -10', 1.6);
    carreau(e, 0, -80, -9, 'steel', 'darkwood', 1.2);
    // cordes du treuil et manivelles
    e.l('M-3.4 -8 L-4 12 M3.4 -8 L4 12', 2.8, 'ink').l('M-3.4 -8 L-4 12 M3.4 -8 L4 12', 1.3, 'rope.b');
    e.s('M-14 10 L14 10 L14 17 L-14 17 Z', 'iron', { d: 1.6, rim: 1, lw: 1.9 });
    e.at(16, 13.4, 0, 1, 1, (g) => g.s(engrenageD(8, 9, 6.6), 'brass', { d: 1.8, rim: 1.1, lw: 1.8 }).s(rond(0, 0, 2.6), 'darkiron', { d: 0.6, rim: 0.4, lw: 1.2 }));
    e.at(-16, 13.4, 0, 1, 1, (g) => g.s(engrenageD(8, 9, 6.6), 'brass', { d: 1.8, rim: 1.1, lw: 1.8 }).s(rond(0, 0, 2.6), 'darkiron', { d: 0.6, rim: 0.4, lw: 1.2 }));
    e.ll('M16 13 L27 22', 2.6, 'iron.b').s('M24 19 L31 17 L33 25 L26 27 Z', 'darkwood', { d: 1, rim: 0.7, lw: 1.6 });
    e.ll('M-16 13 L-27 5', 2.6, 'iron.b').s('M-24 1 L-31 0 L-33 8 L-26 9 Z', 'darkwood', { d: 1, rim: 0.7, lw: 1.6 });
  }),
  arbalete_siege: tir(-84, '#FFE1A6', (e) => {
    corde(e, 40, -40, -6, 'rope', 2.2);
    e.s('M0 -64 C18 -64 36 -60 48 -41 L40 -33 C30 -48 15 -53 0 -53 C-15 -53 -30 -48 -40 -33 L-48 -41 C-36 -60 -18 -64 0 -64 Z', 'steel', { d: 3, rim: 1.6, lw: 2.4 });
    e.duo((h) => { h.s('M26 -60 L36 -54 L32 -42 L22 -49 Z', 'sunGold', { d: 1.6, rim: 1.1, lw: 1.9 }); clous(h, [[29, -51]], 1.8, 'darkiron'); });
    e.s('M-10 -68 L10 -68 L11 6 L7 14 L9 28 L-9 28 L-7 14 L-11 6 Z', '#6B2F22', { d: 3.2, rim: 1.4, lw: 2.3 });
    e.l('M0 -66 L0 -8', 1.8);
    carreau(e, 0, -92, -7, 'mithril', 'darkwood', 1.7);
    e.s('M-13 -66 L13 -66 L13 -56 L-13 -56 Z', 'sunGold', { d: 1.8, rim: 1.2, lw: 2 });
    e.s('M-13 -4 L13 -4 L13 5 L-13 5 Z', 'sunGold', { d: 1.8, rim: 1.2, lw: 2 });
    lion(e, 0, 0.6, 0.62, 'gold');
    clous(e, [[-9.6, -61], [9.6, -61]], 2, 'darkiron');
    e.s('M-10 22 L10 22 L11 31 L-11 31 Z', 'darkiron', { d: 1.6, rim: 1, lw: 1.9 });
  }),
  baliste_poing: tir(-82, '#FFD98A', (e) => {
    corde(e, 42, -44, -10, 'rope', 2);
    e.duo((h) => {
      h.s('M12 -56 L40 -48 L46 -42 L42 -38 L12 -48 Z', 'wood', { d: 2, rim: 1.2, lw: 2.1 });
      h.s('M12 -70 L25 -70 L25 -34 L12 -34 Z', 'rope', { d: 2.4, rim: 1.1, lw: 2.1 });
      h.l('M12 -64 L25 -61 M12 -58 L25 -55 M12 -47 L25 -44 M12 -41 L25 -38', 1.5, 'rope.s');
      h.s('M10 -75 L27 -75 L28 -68 L10 -68 Z M10 -36 L28 -36 L27 -29 L10 -29 Z', 'sunGold', { d: 1.6, rim: 1.1, lw: 1.9 });
    });
    e.s('M-9 -76 L9 -76 L10 14 L-10 14 Z', 'darkwood', { d: 2.8, rim: 1.3, lw: 2.3 });
    e.l('M0 -74 L0 -12', 1.8);
    carreau(e, 0, -96, -11, 'mithril', 'wood', 1.7);
    // brassard
    e.s('M-13 -6 L13 -6 L14 24 C8 28 -8 28 -14 24 Z', 'darkiron', { d: 2.8, rim: 1.4, lw: 2.2 });
    e.l('M-13 2 L13 2 M-13.4 12 L13.4 12', 2.4, 'sunGold.b');
    clous(e, [[-9, 7], [0, 7], [9, 7]], 1.8, 'steel');
    gemme(e, 0, 19, 3, 3.6, 'gemR');
  }),
  arbalete_celeste: tir(-80, '#E6E0FF', (e) => {
    corde(e, 45, -50, -12, 'gemB', 1.6);
    e.duo((h) => aile(h, 4, -46, 30, 1.12, 'mithril'));
    e.s('M-6 -66 L6 -66 L8 -44 L6 4 L4 12 L7 26 L-7 26 L-4 12 L-6 4 L-8 -44 Z', 'white', { d: 2.4, rim: 1.4, lw: 2.1 });
    e.s('M-3 -64 L3 -64 L3 -14 L-3 -14 Z', 'cobalt', { d: 1, rim: 0.8, lw: 1.5 });
    carreau(e, 0, -84, -13, 'sunGold', 'silver', 1.2);
    etoile(e, 0, -46, 11, 'sunGold', 5, 0.44);
    gemme(e, 0, -46, 3, 3.6, 'gemB');
    e.s('M-9 -9 L9 -9 L8 -2 L-8 -2 Z', 'sunGold', { d: 1.4, rim: 1.1, lw: 1.8 });
    etoile(e, 0, 7, 4.4, 'gemB', 4, 0.36);
    e.s('M-8 22 L8 22 L9 29 L-9 29 Z', 'sunGold', { d: 1.4, rim: 1.1, lw: 1.8 });
  }),

  /* ---------- canon ---------- */
  canon_mitraille: tir(-88, '#FFB070', (e) => {
    e.s('M-6 -8 L6 -8 C10 6 12 18 8 30 L-5 32 C-7 18 -8 6 -6 -8 Z', 'darkwood', { d: 2.2, rim: 1.1, lw: 2.1 });
    for (const x of [-9, 9]) e.s(`M${x - 5} -84 L${x + 5} -84 L${x + 5} -14 L${x - 5} -14 Z`, 'darkiron', { d: 2.2, rim: 1.2, lw: 2 });
    e.s('M-6 -88 L6 -88 L6.6 -12 L-6.6 -12 Z', 'iron', { d: 2.6, rim: 1.4, lw: 2.1 });
    for (const [x, y] of [[-9, -85], [9, -85], [0, -89]] as const) {
      e.s(rond(x, y, 6.4, 3.4), 'iron', { d: 1, rim: 0.8, lw: 1.7 });
      trou(e, rond(x, y, 3.8, 1.9));
    }
    for (const y of [-68, -40, -16]) e.s(`M-16 ${y - 3.6} L16 ${y - 3.6} L16 ${y + 3.6} L-16 ${y + 3.6} Z`, 'brass', { d: 1.6, rim: 1.1, lw: 1.9 });
    clous(e, [[-12, -68], [0, -68], [12, -68], [-12, -40], [12, -40]], 1.6, 'darkiron');
    crane(e, 0, -52, 0.6, 'bone');
    e.ll('M10 -14 C16 -8 20 -10 21 -17', 1.8, 'rope.b');
    flamme(e, 21, -17, 0.34);
  }, 22),

  /* ---------- armes de jet ---------- */
  shurikens: jet(-26, '#E9EEF2', (e) => {
    const etoileDe = (x: number, y: number, r: number, a: number) => e.at(x, y, a, r, r, (g) => {
      g.s('M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4 Z', 'steel', { d: 1.8, rim: 1.2, lw: 1.9, over: [ov('M0 -15 L4 -4 L0 0 Z M15 0 L4 4 L0 0 Z M0 15 L-4 4 L0 0 Z M-15 0 L-4 -4 L0 0 Z', 'l', 0.85)] });
      trou(g, rond(0, 0, 2.6));
    });
    etoileDe(-9, 2, 0.8, 24);
    etoileDe(8, 5, 0.74, -14);
    etoileDe(1, -11, 1, 8);
  }),
  dards_chasse: jet(-34, '#D8F0C8', (e) => {
    for (const [x, a, m] of [[-8, -16, '#4F9A4A'], [8, 16, '#4F9A4A'], [0, 0, '#B4402F']] as const) e.at(x, 0, a, 1, 1, (g) => {
      g.s('M-1.3 -20 L1.3 -20 L1.5 14 L-1.5 14 Z', 'wood', { d: 0.8, rim: 0.5, lw: 1.5 });
      g.s('M0 -36 L4 -22 L1.6 -18 L-1.6 -18 L-4 -22 Z', 'steel', { d: 1.3, rim: 1, lw: 1.7 });
      g.s('M-1 8 L-6 12 L-6 22 L-1 17 Z M1 8 L6 12 L6 22 L1 17 Z', m, { d: 0.9, rim: 0.6, lw: 1.4 });
      g.ll('M-2 -14 L2 -13', 1.6, 'rope.b');
    });
  }),
  chakram_solaire: jet(-40, '#FFE1A6', (e) => {
    e.at(0, -14, 0, 1, 1, (g) => {
      const n = 12;
      for (let i = 0; i < n; i++) g.at(0, 0, (i * 360) / n, 1, 1, (h) => h.s(i % 2 ? 'M-3.4 -20 L0 -28 L3.4 -20 Z' : 'M-4 -20 C-3 -28 2 -30 5 -34 C6 -27 5 -23 4 -20 Z', i % 2 ? 'gemY' : 'fire', { d: 1, rim: 0.9, lw: 1.6 }));
      g.s(`${rond(0, 0, 22)} ${rond(0, 0, 13)}`, 'sunGold', { d: 2.4, rim: 1.4, lw: 2.1, rule: 'evenodd' });
      g.l(rond(0, 0, 17.4), 1.4, 'gold.s');
      for (let i = 0; i < 4; i++) g.at(0, 0, 45 + i * 90, 1, 1, (h) => gemme(h, 0, -17.4, 2.2, 2.6, 'gemR'));
      g.s('M-3.4 -14 L3.4 -14 L3 14 L-3 14 Z', '#8A2F1E', { d: 1, rim: 0.7, lw: 1.6 });
      g.l('M-3 -8 L3 -6 M-3 -2 L3 0 M-3 4 L3 6', 1.2, 'gold.b');
    });
  }),
  kunais_brume: jet(-38, '#C8F07A', (e) => {
    for (const [x, a] of [[-9, -22], [9, 22], [0, 0]] as const) e.at(x, 2, a, 1, 1, (g) => {
      g.s('M0 -40 L6 -20 L2.4 -13 L-2.4 -13 L-6 -20 Z', 'darkiron', { d: 1.8, rim: 1.2, lw: 1.9, over: [ov('M0 -40 L6 -20 L2.4 -13 L0 -13 Z', 'l', 0.6)] });
      g.s('M-2 -13 L2 -13 L2 6 L-2 6 Z', '#3E5B2A', { d: 0.8, rim: 0.5, lw: 1.5 });
      g.l('M-2 -9 L2 -7 M-2 -4 L2 -2 M-2 1 L2 3', 0.9);
      g.l(rond(0, 10, 4), 4, 'ink').l(rond(0, 10, 4), 2, 'darkiron.b');
      goutte(g, 0.8, -27, 0.6, '#7BC043');
    });
    ruban(e, 0, 16, 16, 2, '#7BC043', 96);
  }),
};
void etoileD; void plume; void poly; void soleil;
