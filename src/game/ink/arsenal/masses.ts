// Gourdins, masses, fléaux, marteaux et armes de poing.
import { bague, chaine, clou, clous, corne, crane, croc, eclair, eclairD, Etabli, etoile, etoileD, feuille, flamme, gemme, laurier, lion, ov, ovl, poly, Pt, rond, runes, soleil, tete, trou } from '../forge';
import { manche, poignee, pommeau } from '../weaponParts';
import { Dessin, goutte, lourde, main, plumes, ruban } from './commun';

/** Clou ou pointe plantée sur un flanc : base en (x, y), dirigée vers `rot`. */
const pointe = (e: Etabli, x: number, y: number, rot: number, w: number, h: number, m: string) =>
  e.at(x, y, rot, 1, 1, (g) => g.s(`M${-w / 2} 2 L0 ${-h} L${w / 2} 2 Z`, m, { d: w * 0.26, rim: 0.9, lw: 1.6 }));
const boule = (e: Etabli, r: number, m: string, pointes: string, n: number, h: number) => {
  for (let i = 0; i < n; i++) pointe(e, Math.sin((i * 2 * Math.PI) / n) * (r - 2), -Math.cos((i * 2 * Math.PI) / n) * (r - 2), (i * 360) / n, r * 0.62, h, pointes);
  e.s(rond(0, 0, r), m, { d: r * 0.34, rim: 1.5, lw: 2.1 });
};
/** Fer cubique ou cylindrique d'un marteau, une face vers +x, l'autre vers -x. */
const bloc = (e: Etabli, w0: number, w1: number, y0: number, y1: number, m: string, face: string) => {
  e.s(`M${w0} ${y0} L${w1} ${y0} L${w1} ${y1} L${w0} ${y1} Z`, m, { d: 4, rim: 1.6, lw: 2.3 });
  e.s(`M${w1 - 1} ${y0 - 3} L${w1 + 6} ${y0 - 1} L${w1 + 6} ${y1 + 1} L${w1 - 1} ${y1 + 3} Z`, face, { d: 2, rim: 1.3, lw: 2 });
  e.s(`M${w0 + 1} ${y0 - 3} L${w0 - 6} ${y0 - 1} L${w0 - 6} ${y1 + 1} L${w0 + 1} ${y1 + 3} Z`, face, { d: 2, rim: 1, lw: 2 });
};
const TRONC = 'M-4 14 L-4 -18 C-6 -40 -13 -60 -13 -80 C-13 -94 -6 -102 1 -102 C10 -102 16 -94 15 -80 C14 -62 8 -40 4 -18 L4 14 Z';

export const MASSES: Record<string, Dessin> = {
  /* ---------- gourdins ---------- */
  massue: main(-102, '#F4D9A8', (e) => {
    for (const [x, y, r] of [[-12, -86, -78], [-10, -68, -84], [14, -90, 74], [13, -72, 84], [9, -54, 88], [-3, -101, -10], [7, -99, 22]] as const) pointe(e, x, y, r, 5, 9, 'iron');
    e.s(TRONC, 'wood', { d: 4, rim: 1.4, lw: 2.2 });
    e.l('M-7 -78 C-6 -62 -3 -48 -1 -30 M2 -92 C4 -78 4 -66 3 -50 M-3 -90 C-2 -84 -3 -78 -2 -72', 1);
    clous(e, [[0, -86], [8, -78], [-6, -68], [5, -60], [0, -46]], 2.2, 'iron');
    poignee(e, -10, 13, 4.3, 'cuir', 'darkLeather', 'rope');
    bague(e, 14, 4, 4.6, 'rope');
  }),
  gourdin_ferre: main(-102, '#E2E8F0', (e) => {
    e.s('M8 -58 C16 -62 20 -70 27 -72 L28 -66 C23 -62 18 -54 9 -50 Z', 'darkwood', { d: 1.6, rim: 1 });
    e.s('M-4 14 L-4 -20 C-9 -34 -9 -46 -13 -58 C-17 -72 -14 -96 -4 -102 C4 -105 14 -100 15 -90 C17 -78 12 -66 11 -54 C10 -42 6 -30 4 -18 L4 14 Z', 'darkwood', { d: 4, rim: 1.4, lw: 2.2 });
    for (const [y, w, c] of [[-92, 14.5, 0], [-74, 14.8, 0], [-54, 12.4, -0.6]] as const) {
      e.s(`M${c - w} ${y - 4} C${c - w * 0.4} ${y - 1} ${c + w * 0.4} ${y - 1} ${c + w} ${y - 4} L${c + w} ${y + 4} C${c + w * 0.4} ${y + 7} ${c - w * 0.4} ${y + 7} ${c - w} ${y + 4} Z`, 'iron', { d: 1.8, rim: 1.1, lw: 1.8 });
      clous(e, [[c - w * 0.55, y + 1.4], [c, y + 2.6], [c + w * 0.55, y + 1.4]], 1.7, 'steel');
    }
    e.l('M-2 -44 C-1 -36 -1 -30 0 -24 M4 -66 C2 -64 1 -62 2 -60', 1);
    poignee(e, -10, 13, 4.2, 'tissu', 'cloth');
  }),
  gourdin_ogre: lourde(-122, '#F4D9A8', (e) => {
    e.s('M14 -76 C24 -82 26 -92 36 -96 L38 -90 C32 -84 28 -72 16 -66 Z', 'darkwood', { d: 1.8, rim: 1 });
    feuille(e, 36, -92, 62, 0.8, 'emeraldSteel');
    feuille(e, 34, -90, 112, 0.66, 'gemG');
    for (const [x, y, r, h] of [[-19, -104, -70, 13], [-20, -84, -88, 12], [-14, -62, -98, 11], [20, -108, 62, 13], [22, -56, 96, 11], [-8, -121, -14, 13], [8, -122, 14, 14]] as const) pointe(e, x, y, r, 6, h, 'steel');
    e.s('M-5 34 L-6 -10 C-10 -30 -18 -42 -21 -62 C-25 -84 -24 -112 -12 -121 C-2 -126 14 -124 20 -114 C28 -100 24 -80 19 -62 C15 -44 8 -28 6 -10 L5 34 Z', 'wood', { d: 5.4, rim: 1.8, lw: 2.5 });
    e.s('M-12 -121 C-2 -126 14 -124 20 -114 C14 -108 -8 -108 -14 -114 Z', '#D9AE74', { d: 1.6, rim: 1, lw: 1.8 });
    e.l('M-6 -119 C0 -121 8 -120 11 -116 C6 -113 -2 -113 -6 -116 M-14 -98 C-10 -78 -8 -58 -4 -38 M8 -102 C11 -84 8 -64 5 -44 M-2 -96 C0 -86 -1 -74 1 -64', 1.2);
    e.s(rond(4, -80, 4.4, 5.6), 'darkwood', { d: 1.4, rim: 0.8, lw: 1.6 });
    clous(e, [[-10, -92], [13, -96], [-8, -70], [12, -66], [0, -54]], 2.6, 'steel');
    poignee(e, -12, 32, 5.6, 'cuir', 'darkLeather', 'rope');
    e.ll('M-5 32 C-12 42 8 46 5 34', 2.4, 'rope.b');
  }, -86, 24),
  femur_geant: lourde(-120, '#FFF6DC', (e) => {
    e.s('M-5 34 C-11 36 -11 28 -6 26 L-5 -40 C-6 -62 -10 -80 -16 -88 C-27 -92 -28 -110 -15 -113 C-8 -115 -3 -110 0 -106 C4 -114 14 -118 21 -112 C29 -104 25 -92 14 -88 C9 -78 6 -60 5 -40 L6 26 C11 28 11 36 5 34 C2 37 -2 37 -5 34 Z', 'bone', { d: 4.6, rim: 1.8, lw: 2.4 });
    e.l('M-18 -104 C-14 -108 -8 -106 -6 -101 M8 -104 C12 -109 18 -107 19 -101 M-2 -92 C0 -86 0 -80 -1 -72', 1.2);
    e.l('M3 -70 L-2 -64 L3 -58 L-1 -50 M12 -98 L8 -92', 1.3);
    e.ll('M-9 -80 L9 -74 M-8 -73 L8 -67', 2.4, '#8F2119.b');
    croc(e, -7, -72, 12, 5, 12, 'boneDark');
    croc(e, -1, -70, -4, 5, 11, 'boneDark');
    poignee(e, -12, 22, 5.4, 'cuir', 'darkLeather', 'leather');
  }, -86, 22),
  colonne_brisee: lourde(-130, '#FFF6DC', (e) => {
    e.s('M-20 -50 L-19 -102 L19 -102 L20 -50 C16 -44 10 -52 4 -45 C-2 -40 -8 -50 -13 -44 C-16 -41 -18 -46 -20 -50 Z', '#E8E1D2', { d: 5, rim: 1.8, lw: 2.4 });
    e.l('M-13 -100 L-13.6 -50 M-6.4 -100 L-6.8 -48 M0 -100 L0 -46 M6.4 -100 L6.8 -50 M13 -100 L13.6 -52', 2.2, '#B9AF9A.b');
    e.s('M-20 -103 C-31 -101 -34 -112 -26 -115 C-21 -116 -19 -111 -23 -109 M-20 -103 L20 -103 C31 -101 34 -112 26 -115 C21 -116 19 -111 23 -109 L20 -116 L-20 -116 Z', '#F4EEE0', { d: 2.4, rim: 1.3, lw: 2 });
    e.s('M-28 -116 L-18 -125 L-4 -122 L4 -127 L14 -121 L27 -125 L28 -116 Z', '#F4EEE0', { d: 2.4, rim: 1.4, lw: 2.1 });
    e.l('M8 -96 L2 -84 L9 -74 L3 -62 M-16 -72 L-9 -66', 1.3);
    e.l('M-22 -70 C-14 -74 -8 -66 0 -70 C8 -74 14 -68 22 -74', 3.6, 'ink').l('M-22 -70 C-14 -74 -8 -66 0 -70 C8 -74 14 -68 22 -74', 1.8, 'emeraldSteel.b');
    for (const [x, y, r] of [[-16, -72, -30], [-6, -68, 150], [4, -71, 20], [14, -70, 170]] as const) feuille(e, x, y, r, 0.56, 'gemG');
    manche(e, -50, 34, 4, 'fer', 'darkiron', 'gold', 'leather');
    e.s('M-13 -47 L13 -47 L9 -36 L-9 -36 Z', 'darkiron', { d: 1.8, rim: 1.1 });
    clous(e, [[-7, -42], [0, -42], [7, -42]], 1.6, 'gold');
    pommeau(e, 37, 'rond', 'gold', undefined, 1.2);
  }, -92, 24),

  /* ---------- fléaux ---------- */
  fleau: { ...main(-78, '#F4D9A8', (e) => {
    manche(e, -34, 16, 3.3, 'bois', 'darkwood', 'iron');
    bague(e, -34, 7, 4.8, 'iron');
    e.l(rond(0, -39, 3), 3.8, 'ink').l(rond(0, -39, 3), 1.8, 'steel.b');
    pommeau(e, 18, 'ecrou', 'iron', undefined, 0.9);
  }), mid: -50, pend: { x: 0, y: -40, l: 36, chaine: 'steel', r: 3, g: (e) => { boule(e, 11, 'iron', 'steel', 9, 10); pointe(e, 0, 3, 0, 7, 7, 'steel'); } } },
  fleau_stellaire: { ...main(-86, '#FFC58A', (e) => {
    manche(e, -38, 16, 3.4, 'torse', '#4A3560', 'sunGold', '#2B2140');
    e.s('M-6 -34 L6 -34 L8 -42 L0 -47 L-8 -42 Z', 'sunGold', { d: 1.6, rim: 1.1 });
    gemme(e, 0, -39.6, 2.6, 3.2, 'gemP');
    pommeau(e, 18, 'griffe', 'sunGold', 'gemP');
  }), mid: -56, pend: { x: 0, y: -47, l: 38, chaine: 'sunGold', r: 3, g: (e) => {
    for (const [x, y, s] of [[-7, -8, 0.6], [5, -11, 0.74], [12, -3, 0.5]] as const) flamme(e, x, y, s);
    e.s('M-13 -4 L-9 -13 L1 -15 L11 -11 L15 -1 L11 9 L3 14 L-8 12 L-14 5 Z', 'ash', { d: 4, rim: 1.6, lw: 2.2 });
    e.l('M-9 -6 L-2 -2 L-5 5 L3 9 M-2 -2 L6 -6 L10 1', 3, 'fire.s').l('M-9 -6 L-2 -2 L-5 5 L3 9 M-2 -2 L6 -6 L10 1', 1.4, 'fire.l');
    e.s(rond(-7, 0.6, 2.2, 1.8), 'darkiron', { d: 0.6, rim: 0.4, lw: 1 });
  } } },

  /* ---------- masses ---------- */
  masse_benie: main(-104, '#FFF1C4', (e) => {
    manche(e, -66, 15, 3, 'lisse', 'silver');
    e.duo((h) => {
      h.s('M3 -97 C14 -98 22 -90 18 -82 C24 -76 18 -64 3 -63 Z', 'sunGold', { d: 2.4, rim: 1.3 });
      h.l('M6 -91 C12 -90 14 -84 11 -81 C15 -77 12 -70 6 -69', 1.1, 'gold.s');
    });
    e.s('M-6 -98 L6 -98 L7 -80 L6 -62 L-6 -62 L-7 -80 Z', 'gold', { d: 2, rim: 1.2 });
    e.ll('M0 -92 L0 -70 M-3.6 -86 L3.6 -86', 1.9, 'white.b');
    e.s('M-5 -98 L0 -108 L5 -98 Z', 'silver', { d: 1.4, rim: 1 });
    bague(e, -61, 4.6, 5.6, 'silver');
    bague(e, -40, 3, 4, 'gold');
    poignee(e, -10, 13, 3.6, 'fil', 'cloth', 'gold');
    pommeau(e, 15, 'gemme', 'gold', 'gemB');
    ruban(e, -2, -58, 26, 2.4, 'white', 106);
  }),
  masse_os_graves: main(-108, '#D9F2B0', (e) => {
    manche(e, -72, 15, 3.4, 'os', 'boneDark');
    e.duo((h) => corne(h, 11, -92, 24, 0.66, 'boneDark'));
    crane(e, 0, -84, 1.72, 'bone', 'gemG.l');
    e.l('M-7 -102 L-4 -98 L-8 -96 M7 -103 L3 -99 L8 -97 M0 -105 L0 -100', 1.5, 'gemG.s');
    e.ll('M-6 -66 L6 -62 M-6 -61 L6 -57', 2, '#3E5B2A.b');
    plumes(e, -4, -58, 208, 22, ['#3E5B2A', 'plumeW'], 26);
    poignee(e, -10, 12, 3.8, 'cuir', '#3A2A1C', 'rope');
    goutte(e, 6, -56, 0.8, '#7BC043');
  }),
  masse_fonte: main(-104, '#D5DAE0', (e) => {
    manche(e, -66, 15, 3.4, 'bois', 'darkwood', 'darkiron');
    e.s('M-17 -96 C-19 -102 -14 -106 -9 -105 L11 -105 C17 -105 20 -101 19 -96 L18 -66 C18 -61 14 -59 9 -59 L-9 -59 C-14 -59 -17 -62 -17 -66 Z', 'darkiron', { d: 5, rim: 1.8, lw: 2.4 });
    e.l('M-17 -92 L19 -92 M-17 -70 L18 -70', 1.8, 'darkiron.s');
    e.ll('M-5 -87 L-5 -75 M-5 -81 L5 -81 M5 -87 L5 -75', 1.8, 'iron.l');
    clous(e, [[-11, -98.6], [13, -98.6], [-11, -64.6], [12, -64.6]], 2, 'iron');
    e.l(rond(0, -109, 4.4, 5), 4.6, 'ink').l(rond(0, -109, 4.4, 5), 2.4, 'iron.b');
    e.l('M12 -88 L15 -84 L12 -80', 1);
    pommeau(e, 17, 'ecrou', 'darkiron', undefined, 1.1);
  }),
  morgenstern_pillard: lourde(-116, '#E2E8F0', (e) => {
    manche(e, -76, 32, 3.4, 'noueux', 'darkwood', 'iron');
    e.at(0, -88, 0, 1, 1, (g) => {
      for (const [r, h, w] of [[4, 15, 9], [46, 13, 8], [88, 17, 9], [128, 12, 8], [-40, 14, 9], [-86, 13, 8], [-130, 13, 8]] as const) pointe(g, Math.sin((r * Math.PI) / 180) * 14, -Math.cos((r * Math.PI) / 180) * 14, r, w, h, 'boneDark');
      g.s('M-16 -4 C-16 -14 -8 -18 2 -17 C12 -16 18 -8 17 2 C16 12 8 17 -2 16 C-12 15 -17 6 -16 -4 Z', 'iron', { d: 4.6, rim: 1.6, lw: 2.3 });
      g.l('M-9 -9 L-3 -5 L-7 1 M7 4 L2 9', 1.2);
      clous(g, [[4, -7], [-6, 8], [9, 9]], 2, 'darkiron');
    });
    e.ll('M-5 -72 L5 -68 M-5 -67 L5 -63 M-5 -62 L5 -58', 2.2, 'rope.b');
    croc(e, -5, -58, 14, 4.6, 11, 'bone');
    croc(e, 1, -57, -6, 4.6, 12, 'bone');
  }, -86, 22),
  morgenstern_legion: lourde(-122, '#FFE1A6', (e) => {
    manche(e, -74, 32, 3.2, 'fer', '#7A2A20', 'gold', 'darkLeather');
    e.at(0, -90, 0, 1, 1, (g) => {
      for (let i = 0; i < 8; i++) pointe(g, Math.sin((i * Math.PI) / 4) * 14, -Math.cos((i * Math.PI) / 4) * 14, i * 45, 9, i % 2 ? 11 : 16, i % 2 ? 'gold' : 'steel');
      g.s(rond(0, 0, 16), 'steel', { d: 4.8, rim: 1.7, lw: 2.2 });
      g.s('M-16.4 -3.6 C-8 0.6 8 0.6 16.4 -3.6 L16.4 3.6 C8 7.8 -8 7.8 -16.4 3.6 Z', 'gold', { d: 1.6, rim: 1.1, lw: 1.7 });
      gemme(g, 0, 2.4, 3.4, 4, 'gemR');
    });
    e.s('M-7 -74 L7 -74 L5 -62 L-5 -62 Z', 'gold', { d: 1.6, rim: 1 });
    ruban(e, -3, -60, 24, 3, '#B4302A', 106);
    pommeau(e, 34, 'pointe', 'gold');
  }, -88, 22),
  masse_montagne: lourde(-124, '#E0DDD4', (e) => {
    manche(e, -66, 34, 3.8, 'fer', 'darkiron', 'iron', 'leather');
    e.s('M-22 -70 L-27 -88 L-21 -108 L-8 -118 L6 -122 L20 -112 L28 -94 L24 -72 L12 -60 L-10 -60 Z', '#9A958C', { d: 6, rim: 2, lw: 2.5, over: [ov('M6 -122 L20 -112 L28 -94 L14 -98 L4 -110 Z', 'l', 0.55), ov('M-22 -70 L-10 -76 L-4 -60 L-10 -60 Z', 's', 0.7)] });
    e.l('M-21 -108 L-8 -100 L4 -110 M-8 -100 L-12 -84 M14 -98 L10 -84', 1.2);
    for (const y of [-96, -76]) {
      e.s(`M-26 ${y - 4} C-10 ${y} 10 ${y} 27.4 ${y - 4} L27 ${y + 4} C10 ${y + 8} -10 ${y + 8} -25.6 ${y + 4} Z`, 'darkiron', { d: 2, rim: 1.2, lw: 1.9 });
      clous(e, [[-17, y + 1.4], [0, y + 3], [17, y + 1.4]], 2, 'iron');
    }
    e.s('M-19 -108 C-12 -114 -4 -118 4 -121 C6 -116 0 -113 -4 -113 C-6 -109 -12 -110 -13 -106 C-16 -105 -18 -106 -19 -108 Z', 'emeraldSteel', { d: 1.2, rim: 0.8, lw: 1.5 });
    pommeau(e, 36, 'ecrou', 'iron', undefined, 1.2);
  }, -90, 24),
  totem_ancetres: lourde(-134, '#FFD2A0', (e) => {
    manche(e, -52, 34, 3.8, 'bois', 'darkwood', 'rope', '#6B2A1C');
    plumes(e, 0, -120, 0, 24, ['plume', 'plumeW', '#2B6660'], 30);
    const visage = (y: number, m: string, bouche: 'dents' | 'cri' | 'serre') => e.at(0, y, 0, 1, 1, (g) => {
      g.duo((h) => h.s('M14 -8 L21 -11 L20 3 L14 6 Z', m, { d: 1.4, rim: 0.8, lw: 1.7 }));
      g.s('M-15 -12 L15 -12 L16 0 L13 12 L-13 12 L-16 0 Z', m, { d: 3.6, rim: 1.4, lw: 2.1 });
      g.l('M-12 -7 L-3 -4 M12 -7 L3 -4', 2.4, 'ink');
      g.l('M-8 -2 L-7.8 -2 M8 -2 L7.8 -2', 3.4, 'cloth.b').l('M-7.6 -2 L-7.5 -2 M7.6 -2 L7.5 -2', 1.5, 'ink');
      g.s('M-2.6 -5 L2.6 -5 L4 4 L-4 4 Z', m, { d: 1.2, rim: 0.7, lw: 1.3 });
      if (bouche === 'dents') g.s('M-9 6 L9 6 L8 10.4 L-8 10.4 Z', 'bone', { d: 0.8, rim: 0.4, lw: 1.4 }).l('M-4.6 6 L-4.6 10 M0 6 L0 10 M4.6 6 L4.6 10', 1);
      if (bouche === 'cri') trou(g, 'M-6 6 L6 6 L4.6 11 L-4.6 11 Z');
      if (bouche === 'serre') g.l('M-7 8 L-3 7 L0 8.4 L3 7 L7 8', 1.7, 'ink');
      g.l('M-13 2 L-9.6 4 M13 2 L9.6 4', 1.8, 'fire.b');
    });
    visage(-60, '#9C5A32', 'serre');
    visage(-84, '#C98A4A', 'cri');
    visage(-108, '#B4552E', 'dents');
    e.ll('M-13 -72 L13 -72 M-13 -96 L13 -96', 2.2, 'rope.b');
    pommeau(e, 36, 'rond', 'darkwood', undefined, 1.1);
  }, -88, 24),
  ancre_naufrage: lourde(-126, '#CFE6E6', (e) => {
    e.duo((h) => {
      h.s('M-1 -118 C18 -118 34 -104 40 -80 L46 -88 L50 -62 L28 -72 L34 -76 C28 -94 14 -102 -1 -103 Z', '#5F7376', { d: 3.2, rim: 1.4, lw: 2.3 });
      h.l('M10 -112 C20 -108 28 -98 33 -86', 1.2, '#A9BDBE.b');
    });
    e.s('M-5 -124 L0 -130 L5 -124 L5.4 24 L-5.4 24 Z', '#5F7376', { d: 2.4, rim: 1.2, lw: 2.1 });
    e.s('M-20 14 L20 14 L22 18 L20 22 L-20 22 L-22 18 Z', 'darkwood', { d: 1.8, rim: 1, lw: 2 });
    e.l(rond(0, 32, 7), 6, 'ink').l(rond(0, 32, 7), 3.4, '#5F7376.b').l('M-4 27 C-1 25 2 25 4.6 27', 1, '#A9BDBE.b');
    e.l('M-4 -96 L0 -90 L-3 -82 M3 -70 L-1 -62', 1.2);
    chaine(e, [[-11, -92], [10, -80], [-9, -66], [9, -52], [-7, -38]], 3.4, 'iron');
    e.l('M20 -104 C16 -94 22 -88 17 -78 C14 -72 18 -68 16 -62', 4.2, 'ink').l('M20 -104 C16 -94 22 -88 17 -78 C14 -72 18 -68 16 -62', 2.2, 'emeraldSteel.b');
    clous(e, [[-24, -96], [-30, -86]], 2, '#D8CDB4');
    poignee(e, -13, 12, 5.8, 'cuir', 'darkLeather', 'rope');
  }, -94, 20),
  masse_abysse: lourde(-126, '#C9A2FF', (e) => {
    manche(e, -66, 34, 3.6, 'torse', 'voidSteel', 'amethyst', '#1A1428');
    for (const [r, h, w] of [[0, 24, 12], [44, 17, 10], [90, 21, 11], [-44, 17, 10], [-90, 21, 11]] as const) e.at(Math.sin((r * Math.PI) / 180) * 13, -90 - Math.cos((r * Math.PI) / 180) * 13, r, 1, 1, (g) => g.s(`M${-w / 2} 3 L${-w * 0.3} ${-h * 0.6} L0 ${-h} L${w * 0.36} ${-h * 0.5} L${w / 2} 3 Z`, 'amethyst', { d: 1.8, rim: 1.1, lw: 1.8, over: [ov(`M0 ${-h} L${w * 0.36} ${-h * 0.5} L${w / 2} 3 L0 3 Z`, 'l', 0.6)] }));
    e.s('M-17 -92 C-17 -103 -9 -108 0 -108 C9 -108 17 -103 17 -92 C17 -80 9 -73 0 -73 C-9 -73 -17 -80 -17 -92 Z', 'voidSteel', { d: 5, rim: 1.8, lw: 2.4 });
    e.s('M-10 -91 C-5 -99 5 -99 10 -91 C5 -83 -5 -83 -10 -91 Z', 'gemP', { d: 1.6, rim: 1, lw: 1.7 });
    e.l('M0 -97 L0 -85', 3.4, 'ink').l('M2.4 -94 L2.5 -93.9', 1.8, 'white.b');
    e.duo((h) => {
      const d = 'M2 -64 C14 -62 22 -70 20 -82 C19 -90 26 -92 27 -86';
      h.l(d, 7.4, 'ink').l(d, 4.8, '#4A3A78.b').l(d, 1.6, '#8574B5.b');
      h.l('M16 -68 L16.1 -68 M20 -76 L20.1 -76 M20.4 -84 L20.5 -84', 1.8, 'amethyst.l');
    });
    pommeau(e, 36, 'griffe', 'amethyst', 'gemP', 1.2);
  }, -90, 24),

  /* ---------- marteaux ---------- */
  broyeur_os: lourde(-108, '#E2E8F0', (e) => {
    manche(e, -72, 32, 3.6, 'os', 'boneDark');
    bloc(e, -20, 20, -100, -68, 'darkiron', 'iron');
    for (const y of [-101, -93, -85, -77, -69]) {
      e.s(`M25 ${y - 1} L34 ${y + 2.4} L25 ${y + 5} Z`, 'bone', { d: 1.2, rim: 0.8, lw: 1.6 });
      e.s(`M-25 ${y - 1} L-34 ${y + 2.4} L-25 ${y + 5} Z`, 'bone', { d: 1.2, rim: 0.8, lw: 1.6 });
    }
    crane(e, 0, -83, 1.06, 'bone');
    e.ll('M-15 -99 L-15 -69 M15 -99 L15 -69', 1.8, 'iron.b');
    e.ll('M-5 -62 L5 -58 M-5 -57 L5 -53', 2.2, 'rope.b');
    croc(e, -4, -54, 10, 4.6, 12, 'bone');
    poignee(e, -12, 14, 4.6, 'cuir', 'darkLeather', 'leather');
  }, -84, 22),
  marteau: lourde(-106, '#FFC9A0', (e) => {
    manche(e, -72, 34, 3.4, 'bois', 'wood', 'iron');
    e.s('M8 -102 L24 -104 L26 -66 L8 -68 Z', 'iron', { d: 3.4, rim: 1.4, lw: 2.2 });
    e.s('M23 -107 L33 -105 L34 -65 L24 -63 Z', 'steel', { d: 2.6, rim: 1.5, lw: 2.1 });
    e.s('M-8 -102 L-24 -96 L-38 -82 L-24 -74 L-8 -68 Z', 'iron', { d: 3, rim: 1.4, lw: 2.2, over: [ov('M-24 -96 L-38 -82 L-24 -74 L-27 -85 Z', 'l', 0.7)] });
    e.s('M-11 -106 L11 -106 L12 -64 L-12 -64 Z', 'darkiron', { d: 3, rim: 1.4, lw: 2.1 });
    e.l('M-6 -99 L6 -99 M-6 -71 L6 -71', 1.6, 'iron.l');
    e.ll('M-5 -90 L5 -80 M5 -90 L-5 -80', 2, 'fire.b');
    e.s('M-4 -106 L4 -106 L3 -110 L-3 -110 Z', 'wood', { d: 0.8, rim: 0.6, lw: 1.5 });
    ruban(e, 0, 36, 14, 2.2, 'leather', 100);
  }, -84, 24),
  marteau_forge_ardente: lourde(-122, '#FFB070', (e) => {
    manche(e, -72, 34, 3.5, 'fer', 'darkiron', 'copper', '#5A2A1C');
    flamme(e, -10, -98, 0.6);
    flamme(e, 8, -98, 0.8);
    e.s('M-34 -102 L30 -102 L34 -96 L28 -88 C20 -86 16 -82 16 -76 L24 -64 L-16 -64 L-12 -76 C-14 -84 -24 -90 -38 -92 Z', 'ash', { d: 4.4, rim: 1.7, lw: 2.4 });
    e.l('M-26 -98 L-14 -92 L-18 -86 M2 -100 L-3 -90 L6 -82 L0 -72 L4 -65 M20 -100 L14 -92 L22 -90', 3.4, 'fire.s').l('M-26 -98 L-14 -92 L-18 -86 M2 -100 L-3 -90 L6 -82 L0 -72 L4 -65 M20 -100 L14 -92 L22 -90', 1.6, 'fire.l');
    bague(e, -61, 6, 6, 'copper');
    bague(e, -46, 3.4, 4.6, 'copper');
    pommeau(e, 36, 'gemme', 'copper', 'fire', 1.1);
  }, -84, 24),
  marteau_foi: lourde(-112, '#FFF1C4', (e) => {
    manche(e, -68, 34, 3.5, 'bois', 'wood', 'gold', 'cloth');
    e.s('M-34 -98 L16 -100 L16 -70 L-34 -72 Z', '#C99A62', { d: 4, rim: 1.5, lw: 2.3 });
    e.l('M-30 -90 L12 -91 M-30 -81 L12 -81', 1.1);
    for (const x of [-31, -14]) e.s(`M${x - 3.6} -101 L${x + 3.6} -101 L${x + 3.6} -69 L${x - 3.6} -69 Z`, 'gold', { d: 1.8, rim: 1.1, lw: 1.8 });
    e.s('M12 -104 C24 -108 36 -104 42 -94 C46 -88 46 -80 41 -76 C36 -74 34 -76 30 -72 C24 -66 16 -66 12 -68 Z', 'bronze', { d: 3.4, rim: 1.5, lw: 2.3 });
    const c = 'M22 -96 C10 -106 0 -92 8 -82 C14 -74 26 -80 23 -89 C21 -95 13 -92 15 -87';
    e.l(c, 8.4, 'ink').l(c, 5.8, 'gold.s').l(c, 3.8, 'gold.b').l(c, 1.2, 'gold.l');
    e.l('M31 -92 L36 -90', 2.2, 'ink');
    e.l('M40 -82 L36 -81', 1.6, 'ink');
    e.s('M-10 -68 L6 -68 L6 -44 L-2 -50 L-10 -44 Z', 'white', { d: 1.6, rim: 0.8, lw: 1.8 });
    e.l('M-2 -65 L-2 -54 M-6 -61 L2 -61', 2.2, 'gold.b');
    pommeau(e, 36, 'gemme', 'gold', 'gemB', 1.1);
  }, -86, 24),
  marteau_tonnerre: lourde(-118, '#9FE6FF', (e) => {
    manche(e, -70, 34, 3.6, 'fer', '#33476E', 'silver', '#1E2F55');
    e.duo((h) => {
      h.s('M30 -98 L46 -108 L40 -92 L52 -88 L40 -80 L46 -64 L30 -72 Z', 'mithril', { d: 2, rim: 1.2, lw: 2 });
    });
    e.s('M-22 -108 L22 -108 L34 -98 L34 -72 L22 -62 L-22 -62 L-34 -72 L-34 -98 Z', 'cobalt', { d: 5, rim: 1.9, lw: 2.5 });
    e.s('M-13 -108 L13 -108 L13 -62 L-13 -62 Z', 'silver', { d: 2.4, rim: 1.4, lw: 2 });
    eclair(e, 0, -85, 8, 1.2, 'gemY');
    clous(e, [[-24, -96], [-24, -74], [24, -96], [24, -74]], 2.4, 'silver');
    e.s('M-5 -108 L0 -119 L5 -108 Z', 'silver', { d: 1.4, rim: 1 });
    bague(e, -59, 5, 6, 'silver');
    pommeau(e, 36, 'griffe', 'silver', 'gemB', 1.15);
  }, -84, 24),
  marteau_colosse: lourde(-124, '#FFD98A', (e) => {
    manche(e, -72, 36, 4, 'torse', 'darkiron', 'sunGold', '#4A1A1C');
    e.s('M-24 -112 L24 -112 L30 -104 L30 -68 L24 -60 L-24 -60 L-30 -68 L-30 -104 Z', 'darkiron', { d: 5.4, rim: 2, lw: 2.6 });
    e.duo((h) => {
      h.s('M27 -114 L40 -108 L44 -98 L44 -74 L40 -64 L27 -58 C31 -76 31 -96 27 -114 Z', 'sunGold', { d: 3, rim: 1.5, lw: 2.2 });
      h.l('M34 -104 C38 -94 38 -78 34 -68', 1.4, 'gold.s');
    });
    tete(e, 0, -86, 1.34, 'silver', 'loup', 'gemR');
    e.l('M-22 -104 L-15 -98 L-22 -92 M22 -104 L15 -98 L22 -92 M-22 -68 L-15 -74 M22 -68 L15 -74', 2.6, 'fire.s').l('M-22 -104 L-15 -98 L-22 -92 M22 -104 L15 -98 L22 -92 M-22 -68 L-15 -74 M22 -68 L15 -74', 1.2, 'fire.l');
    e.duo((h) => corne(h, 9, -110, 34, 0.5, 'bone'));
    e.s('M-7 -112 L0 -125 L7 -112 Z', 'sunGold', { d: 1.8, rim: 1.2 });
    bague(e, -57, 6, 6.6, 'sunGold');
    pommeau(e, 38, 'couronne', 'sunGold', 'gemR', 1.3);
  }, -86, 24),
  enclume_titan: lourde(-116, '#E2E8F0', (e) => {
    manche(e, -62, 34, 4, 'fer', '#7A2A20', 'gold', 'darkLeather');
    e.s('M-30 -112 L24 -112 L54 -104 C46 -94 34 -92 24 -92 C16 -90 14 -84 14 -78 L24 -66 L24 -58 L-24 -58 L-24 -66 L-14 -78 C-14 -86 -20 -92 -30 -94 Z', 'iron', { d: 5.4, rim: 2, lw: 2.6 });
    e.s('M-32 -115 L25 -115 L25 -107 L-32 -107 Z', 'steel', { d: 1.8, rim: 1.4, lw: 2 });
    e.l('M-24 -64 L24 -64', 1.6, 'darkiron.b');
    trou(e, 'M-25 -113 L-20 -113 L-20 -109.4 L-25 -109.4 Z');
    e.ll('M-9 -100 L-3 -88 M-3 -100 L-9 -88 M4 -100 L4 -88 L10 -94 Z', 1.8, 'gold.b');
    chaine(e, [[-20, -62], [-28, -50], [-16, -40], [-5, -46]], 3.2, 'darkiron');
    e.l('M30 -101 C37 -101 43 -102 48 -103', 1.2, 'steel.l');
    e.s('M-10 -58 L10 -58 L8 -48 L-8 -48 Z', 'gold', { d: 1.8, rim: 1.2 });
    pommeau(e, 37, 'griffe', 'gold', 'gemR', 1.3);
  }, -88, 24),
  marteau_volcan_titan: lourde(-134, '#FF9C5A', (e) => {
    manche(e, -66, 36, 4, 'torse', '#3B2A2A', 'copper', '#4A1A14');
    flamme(e, -11, -108, 0.74);
    flamme(e, 9, -108, 0.86);
    flamme(e, -1, -110, 1);
    e.s('M-14 -108 L-6 -112 L6 -110 L15 -108 L26 -94 L42 -84 L46 -66 L40 -56 L-40 -56 L-46 -66 L-42 -84 L-26 -94 Z', 'ash', { d: 6, rim: 2, lw: 2.6 });
    const lave = 'M-10 -109 L-13 -98 L-24 -88 L-26 -76 M3 -110 L0 -96 L6 -84 L2 -72 L8 -60 M12 -108 L20 -92 L32 -82 L34 -70 M0 -96 L-9 -86 L-10 -74';
    e.l(lave, 5, 'fire.s').l(lave, 2.6, 'fire.l');
    e.l('M-38 -76 L-31 -70 L-37 -62 M40 -74 L30 -64', 1.4);
    e.s('M-13 -110 C-8 -105 8 -105 14 -109 C8 -114 -7 -114 -13 -110 Z', 'fire', { d: 1, rim: 0.8, lw: 1.6 });
    e.s('M-12 -56 L12 -56 L8 -46 L-8 -46 Z', 'copper', { d: 1.8, rim: 1.2 });
    pommeau(e, 38, 'gemme', 'copper', 'fire', 1.3);
  }, -84, 24),
  marteau_arcanes: lourde(-122, '#D9C6FF', (e) => {
    manche(e, -72, 34, 3.4, 'fer', '#4A3A78', 'silver', '#2B2140');
    e.s('M-34 -100 L-10 -106 L-10 -64 L-34 -70 Z', 'steel', { d: 3.4, rim: 1.5, lw: 2.2 });
    e.s('M34 -100 L10 -106 L10 -64 L34 -70 Z', 'steel', { d: 3.4, rim: 1.5, lw: 2.2 });
    e.duo((h) => {
      h.s('M32 -103 L40 -99 L40 -71 L32 -67 Z', 'silver', { d: 2, rim: 1.2, lw: 2 });
      h.at(22, -85, 0, 1, 1, (g) => runes(g, 0, -7, 7, 2, 0.8, 'gemP.l', 1));
    });
    e.s('M0 -124 L11 -106 L13 -84 L8 -62 L-8 -62 L-13 -84 L-11 -106 Z', 'gemP', { d: 3, rim: 1.6, lw: 2.2, over: [ov('M0 -124 L11 -106 L13 -84 L4 -86 L2 -104 Z', 'l', 0.75), ov('M-13 -84 L-3 -86 L-2 -62 L-8 -62 Z', 's', 0.7), ovl('M0 -124 L2 -104 L4 -86 L-2 -62 M-11 -106 L2 -104 L11 -106 M-13 -84 L4 -86 L13 -84', 0.9, 'l', 0.8)] });
    e.duo((h) => h.s('M15 -112 C10 -108 8 -102 9 -96 L15 -98 Z M15 -58 C10 -62 8 -68 9 -74 L15 -72 Z', 'gold', { d: 1.2, rim: 0.9, lw: 1.6 }));
    bague(e, -59, 5.6, 6.4, 'gold');
    pommeau(e, 36, 'griffe', 'gold', 'gemP', 1.15);
  }, -86, 24),
};
void lion; void laurier; void soleil; void etoile; void etoileD; void eclairD; void ovl; void clou; void poly; void ({} as Pt);

/* ---------- armes de poing : repère du poing, phalanges vers +y ---------- */
const poing = (slash: string, g: (e: Etabli) => void): Dessin => ({ fam: 'fist', tip: 20, mid: 10, slash, g });
export const POINGS: Record<string, Dessin> = {
  gantelets_titan: poing('#FFD38A', (e) => {
    e.s('M-14 -14 C-13 -19 13 -19 14 -14 L12 -5 L-12 -5 Z', 'gold', { d: 2, rim: 1.2, lw: 2 });
    e.s('M-12.4 -7 C-13 -11 13 -11 13 -7 L15 13 C15 23 -13 23 -14 13 Z', 'darkiron', { d: 3.6, rim: 1.6, lw: 2.2 });
    e.l('M-12.6 -1 C-4 2 5 2 13.4 -1 M-13.2 5 C-4 8 5 8 14 5', 1.3);
    e.s('M-12.8 12 L14.4 12 L15.6 19 L-12.6 20 Z', 'gold', { d: 1.6, rim: 1.1, lw: 1.9 });
    for (const x of [-9, -1.6, 5.8, 12]) e.s(`M${x - 3} 18 L${x + 3} 18 L${x + 0.4} 28 Z`, 'steel', { d: 1.2, rim: 0.9, lw: 1.6 });
    clous(e, [[-8, 15.6], [0.6, 15.6], [9.4, 15.6]], 1.4, 'darkiron');
    gemme(e, 0.6, -13, 2.6, 2.8, 'gemR');
  }),
  cestes_fauve: poing('#FFC9A0', (e) => {
    for (const [x, a] of [[-9, 12], [-1.4, 4], [6.2, -4], [12, -12]] as const) e.at(x, 15, a, 1, 1, (g) => g.s('M-3 0 L3 0 C4 8 2 14 -3 19 C-1 12 -3 6 -3 0 Z', 'bone', { d: 1.2, rim: 0.9, lw: 1.6 }));
    e.s('M-12 -8 C-13 -12 13 -12 13 -8 L14.4 12 C14 21 -13 21 -13.4 12 Z', 'leather', { d: 3.2, rim: 1.2, lw: 2.1 });
    e.l('M-12.6 -2 L14 2 M-13 4 L14.2 8 M13 -4 L-13 0 M14 3 L-13.2 7', 2.6, 'darkLeather.b');
    e.s('M-13.4 11 C-5 14 6 14 14.6 11 L14.4 17 C6 20 -5 20 -13 17 Z', 'darkiron', { d: 1.4, rim: 1, lw: 1.8 });
    clous(e, [[-8, 14.8], [0.6, 15.8], [9, 14.8]], 1.5, 'brass');
    e.s('M-15 -8 L-12 -13 L-14 -18 L-8 -16 L-5 -21 L-1 -16 L4 -21 L7 -16 L13 -18 L12 -13 L16 -8 L9 -5 L4 -8 L0 -4 L-5 -8 L-9 -5 Z', 'furDark', { d: 2, rim: 0.9, lw: 1.8 });
  }),
  belier_poing: poing('#FFE1A6', (e) => {
    e.s('M-11 -12 C-10 -16 10 -16 11 -12 L12 4 L-12 4 Z', 'leather', { d: 2, rim: 1, lw: 1.9 });
    e.l('M-11 -8 L11 -8 M-11.6 -2 L11.6 -2', 2, 'gold.b');
    e.s('M-13 0 C-10 -5 11 -5 14 0 L13 14 C12 22 8 30 1 32 C-6 30 -11 22 -12 14 Z', 'bronze', { d: 3.6, rim: 1.6, lw: 2.3 });
    e.l('M-7 9 L-2 11 M9 9 L4 11', 2, 'ink');
    e.l('M-3 26 L-1.4 27.4 M5 26 L3.4 27.4 M1 20 L1 28', 1.5, 'ink');
    e.duo((h) => {
      const c = 'M8 2 C20 -6 27 6 21 15 C16 22 8 17 11 10 C13 6 18 9 16 13';
      h.l(c, 8, 'ink').l(c, 5.4, 'gold.s').l(c, 3.4, 'gold.b').l(c, 1.1, 'gold.l');
    });
    clou(e, 1, 3, 2.2, 'gemR');
  }),
};
