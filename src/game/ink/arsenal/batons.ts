// Bâtons, baguettes et sceptres. Hampe de y = -116 à 44 ; baguettes et sceptres : manche de -70 à 22.
import { aile, bague, chaine, clou, corne, crane, croc, eclair, engrenageD, Etabli, etoile, etoileD, feuille, flamme, flocon, gemme, laurier, lune, ov, ovl, plume, poly, Pt, rond, runes, serpent, soleil, trou } from '../forge';
import { manche, poignee, pommeau } from '../weaponParts';
import { baton, Dessin, goutte, plumes, ruban } from './commun';

/** Cristal dressé : base en (x, y), pointe vers -y. */
const cristal = (e: Etabli, x: number, y: number, rot: number, w: number, h: number, m: string) =>
  e.at(x, y, rot, 1, 1, (g) => g.s(`M${-w * 0.7} 0 L${-w} ${-h * 0.5} L0 ${-h} L${w} ${-h * 0.42} L${w * 0.7} 0 Z`, m, {
    d: 1.6, rim: 1.1, lw: 1.9,
    over: [ov(`M0 ${-h} L${w} ${-h * 0.42} L${w * 0.7} 0 L${w * 0.1} 0 L${w * 0.2} ${-h * 0.46} Z`, 'l', 0.72), ovl(`M0 ${-h} L${w * 0.2} ${-h * 0.46} L${w * 0.1} 0`, 0.9, 's', 0.7)],
  }));
/** Hampe de baguette, qui s'affine vers le haut. */
const verge = (e: Etabli, y0: number, y1: number, a: number, b: number, m: string) => e.s(`M${-a} ${y0} L${a} ${y0} L${b} ${y1} L${-b} ${y1} Z`, m, { d: 1.4, rim: 0.9, lw: 1.8 });

export const BATONS: Record<string, Dessin> = {
  /* ---------- baguettes et sceptres, une main ---------- */
  baguette_etincelle: baton(-92, '#FFE7A0', (e) => {
    verge(e, -72, 22, 1.8, 3.4, 'wood');
    e.l('M-1 -60 C1 -48 -1.4 -36 0.6 -24', 0.9);
    e.s('M-4 -66 C-8 -72 -6 -80 0 -80 C-3 -76 -1 -72 3 -70 Z', 'wood', { d: 1, rim: 0.8, lw: 1.6 });
    etoile(e, 1, -80, 11, 'gemY', 4, 0.3);
    e.at(1, -80, 0, 1, 1, (g) => g.at(0, 0, 45, 1, 1, (h) => etoile(h, 0, 0, 6, 'white', 4, 0.34)));
    poignee(e, -8, 14, 3.8, 'tissu', 'cloth');
    e.ll('M-3 -52 L3 -50 M-3 -48 L3 -46', 1.6, '#4C7AC9.b');
  }, true),
  baguette_givre: baton(-100, '#BFEFFF', (e) => {
    verge(e, -72, 22, 2.2, 3.4, 'silver');
    e.l('M-2.4 -62 L2.4 -56 M-2.6 -52 L2.6 -46 M-2.8 -42 L2.8 -36 M-3 -32 L3 -26', 1.7, 'gemB.s');
    cristal(e, -4, -70, -32, 3, 15, 'ice');
    cristal(e, 4, -70, 32, 3, 13, 'ice');
    cristal(e, 0, -72, 0, 5, 29, 'frostCrystal');
    e.s('M-7 -74 L7 -74 L4 -65 L-4 -65 Z', 'silver', { d: 1.4, rim: 1, lw: 1.8 });
    poignee(e, -8, 14, 3.8, 'fil', '#2F5E86', 'silver');
    pommeau(e, 22, 'gemme', 'silver', 'gemB', 0.86);
  }, true),
  baguette_braise: baton(-98, '#FFB070', (e) => {
    e.s('M-2 -70 C-4 -58 2 -44 -2 -30 C-4 -14 -3 6 -3.4 24 L3.4 24 C3.4 6 5 -12 3 -28 C1 -44 5 -56 2.6 -70 Z', '#4A3530', { d: 1.6, rim: 0.9, lw: 1.9 });
    e.l('M0 -60 L2 -50 L-1 -42 L2 -34', 2, 'fire.s').l('M0 -60 L2 -50 L-1 -42 L2 -34', 0.9, 'fire.l');
    e.duo((h) => h.s('M1 -66 C8 -68 10 -76 7 -84 C6 -78 4 -75 1 -74 Z', '#4A3530', { d: 1.2, rim: 0.8, lw: 1.7 }));
    flamme(e, 0, -72, 0.7);
    e.s('M-4 -72 L-2 -79 L3 -78 L5 -72 L1 -68 Z', 'fire', { d: 1, rim: 0.8, lw: 1.5 });
    poignee(e, -8, 13, 4, 'cuir', 'darkLeather', 'copper');
  }, true),
  sceptre_givre: baton(-120, '#BFEFFF', (e) => {
    manche(e, -74, 24, 3, 'torse', '#3C6EA0', 'silver', '#1E3A5C');
    e.at(0, -97, 0, 1, 1, (g) => {
      for (let i = 0; i < 6; i++) g.at(0, 0, i * 60, 1, 1, (h) => {
        h.s('M-2.4 -6 L-7 -12 L-2.6 -13 L0 -25 L2.6 -13 L7 -12 L2.4 -6 Z', i % 2 ? 'ice' : 'frostCrystal', { d: 1.2, rim: 1, lw: 1.7 });
      });
      g.s(poly(Array.from({ length: 6 }, (_, i) => [Math.sin((i * Math.PI) / 3) * 8, -Math.cos((i * Math.PI) / 3) * 8] as Pt)), 'mithril', { d: 1.6, rim: 1.1, lw: 1.8 });
      gemme(g, 0, 0, 3.6, 4.6, 'gemB');
    });
    e.s('M-6 -76 L6 -76 L4 -66 L-4 -66 Z', 'silver', { d: 1.6, rim: 1.1 });
    pommeau(e, 26, 'griffe', 'silver', 'gemB');
  }, true),
  sceptre_sang: baton(-114, '#FF9DA8', (e) => {
    manche(e, -70, 24, 3, 'torse', '#5A1A24', 'gold', '#2C1A20');
    e.s('M0 -112 C8 -98 13 -92 12 -84 C11 -76 6 -72 0 -72 C-6 -72 -11 -76 -12 -84 C-13 -92 -8 -98 0 -112 Z', 'gemR', { d: 3, rim: 1.4, lw: 2.1, over: [ov('M3 -100 C8 -94 9 -88 8 -84 C6 -88 4 -92 3 -100 Z', 'l', 0.9)] });
    e.l('M-5 -88 C-5 -82 -2 -79 2 -79', 1.3, '#FFC2C8.b');
    e.duo((h) => {
      h.s('M1 -68 C12 -68 18 -78 15 -92 C14 -98 11 -101 8 -102 C11 -92 11 -82 1 -76 Z', 'gold', { d: 1.6, rim: 1.1, lw: 1.9 });
      h.s('M14 -82 L21 -86 L15 -76 Z', 'gold', { d: 0.8, rim: 0.7, lw: 1.5 });
    });
    bague(e, -67, 5, 5, 'gold');
    goutte(e, 0, -58, 0.7, 'gemR');
    pommeau(e, 26, 'pointe', 'gold');
  }, true),
  sceptre_solaire: baton(-122, '#FFE3A0', (e) => {
    manche(e, -72, 24, 3.1, 'fer', 'sunGold', 'gold', '#8A2F1E');
    e.at(0, -97, 0, 1, 1, (g) => {
      for (let i = 0; i < 8; i++) g.at(0, 0, i * 45, 1, 1, (h) => h.s(i % 2 ? 'M-3 -7 L0 -20 L3 -7 Z' : 'M-4 -7 L-1 -18 L0 -29 L1 -18 L4 -7 Z', i % 2 ? 'fire' : 'gemY', { d: 1, rim: 0.9, lw: 1.7 }));
      g.s(etoileD(8, 12, 9), 'fire', { d: 1.8, rim: 1.1, lw: 1.8 });
      g.s(etoileD(5, 7.6, 3.6), 'white', { d: 0.8, rim: 0.6, lw: 1.4 });
    });
    e.duo((h) => h.s('M1 -68 C10 -70 14 -78 12 -86 C8 -82 4 -80 1 -78 Z', 'gold', { d: 1.4, rim: 1, lw: 1.8 }));
    bague(e, -67, 5, 5, 'gold');
    pommeau(e, 26, 'couronne', 'gold', 'gemR');
  }, true),
  sceptre_heures: baton(-124, '#FFE7A0', (e) => {
    manche(e, -72, 24, 3.1, 'fer', '#2C3A66', 'sunGold', '#1B2240');
    e.at(0, -97, 0, 1, 1, (g) => {
      for (let i = 0; i < 12; i++) g.at(0, 0, i * 30, 1, 1, (h) => h.s(i % 3 ? 'M-2 -17 L0 -23 L2 -17 Z' : 'M-2.8 -17 L0 -28 L2.8 -17 Z', 'sunGold', { d: 0.8, rim: 0.8, lw: 1.5 }));
      g.s(rond(0, 0, 18), 'sunGold', { d: 2.4, rim: 1.3, lw: 2 });
      g.s(rond(0, 0, 13.6), 'cloth', { d: 1.4, rim: 0.6, lw: 1.5 });
      for (let i = 0; i < 12; i++) g.at(0, 0, i * 30, 1, 1, (h) => h.l(i % 3 ? 'M0 -11.6 L0 -10' : 'M0 -11.8 L0 -8.6', i % 3 ? 1.2 : 1.8, 'ink'));
      g.l('M0 0 L-4.6 -7', 2.8, '#2C3A66.b').l('M0 0 L1.4 -10.6', 1.9, 'gemR.b');
      g.s(rond(0, 0, 1.9), 'sunGold', { d: 0.5, rim: 0.5, lw: 1.1 });
    });
    e.s('M-6 -78 L6 -78 L4 -66 L-4 -66 Z', 'sunGold', { d: 1.6, rim: 1.1 });
    pommeau(e, 26, 'griffe', 'sunGold', 'gemB');
  }, true),
  sceptre_coeur_noir: baton(-118, '#FF9DA8', (e) => {
    manche(e, -70, 24, 3.2, 'noueux', '#3A2A30', 'darkiron', '#4A1520');
    e.s('M0 -68 C-10 -76 -20 -86 -19 -98 C-18 -109 -6 -111 0 -101 C6 -111 18 -109 19 -98 C20 -86 10 -76 0 -68 Z', '#5B3542', { d: 4, rim: 1.8, lw: 2.3 });
    const v = 'M-3 -100 L-7 -92 L-1 -87 L-4 -79 M7 -101 L5 -92 L11 -87 M-7 -92 L-13 -95';
    e.l(v, 3, 'gemR.s').l(v, 1.3, 'gemR.l');
    e.s('M2 -103 C4 -110 10 -112 13 -110 L11 -105 C9 -106 7 -104 6 -101 Z', 'obsidian', { d: 1.2, rim: 0.8, lw: 1.7 });
    for (const [d, ep] of [
      ['M-3 -64 C-20 -66 -27 -80 -24 -94', [[-15, -69, -140], [-23, -79, -108], [-25, -91, -84]]],
      ['M3 -64 C20 -66 27 -80 24 -94', [[15, -69, 140], [23, -79, 108], [25, -91, 84]]],
      ['M-17 -78 C-8 -84 8 -80 18 -88', [[-6, -82, -4], [8, -83, 8]]],
    ] as [string, [number, number, number][]][]) {
      e.l(d, 5, 'ink').l(d, 2.8, '#5E6B3E.b').l(d, 0.9, '#9DB06A.b');
      for (const [x, y, a] of ep) e.at(x, y, a, 1, 1, (h) => h.s('M-2 1 L0 -7 L2 1 Z', '#5E6B3E', { d: 0.6, rim: 0.6, lw: 1.3 }));
    }
    bague(e, -66, 5, 5, 'darkiron');
    pommeau(e, 26, 'griffe', 'darkiron', 'gemR');
  }, true),
  prisme_infini: baton(-122, '#E9F6FF', (e) => {
    manche(e, -70, 24, 3, 'fer', 'white', 'silver', '#33508E');
    // rayons décomposés
    ([['gemR', 60], ['gemY', 74], ['gemG', 88], ['gemB', 102], ['gemP', 116]] as const).forEach(([m, a]) => e.at(6, -92, a, 1, 1, (h) => h.s('M-1.5 0 L-3.2 -27 L3.2 -27 L1.5 0 Z', m, { d: 0.6, rim: 0.5, lw: 1.3 })));
    e.l('M-26 -98 L-6 -93', 4, 'ink').l('M-26 -98 L-6 -93', 2, 'white.b');
    e.s('M0 -118 L17 -78 L-17 -78 Z', 'mithril', { d: 2.4, rim: 1.5, lw: 2.1, over: [ov('M0 -118 L17 -78 L4 -82 Z', 'l', 0.9), ov('M-17 -78 L4 -82 L17 -78 Z', 's', 0.6), ovl('M0 -118 L4 -82 L-17 -78 M4 -82 L17 -78', 1, 's', 0.7)] });
    e.duo((h) => h.s('M2 -66 C12 -66 20 -70 21 -80 L15 -77 C12 -74 8 -73 2 -74 Z', 'silver', { d: 1.4, rim: 1.1, lw: 1.8 }));
    const inf = 'M0 -62 C5 -68 12 -66 12 -62 C12 -58 5 -56 0 -62 C-5 -68 -12 -66 -12 -62 C-12 -58 -5 -56 0 -62 Z';
    e.l(inf, 4.6, 'ink').l(inf, 2.4, 'sunGold.b').l(inf, 0.8, 'sunGold.l');
    pommeau(e, 26, 'griffe', 'silver', 'gemB');
  }, true),

  /* ---------- bâtons, deux mains ---------- */
  baton_arcanique: baton(-152, '#FFB070', (e) => {
    manche(e, -114, 44, 3.2, 'noueux', 'darkwood', 'rope');
    e.duo((h) => h.s('M1 -112 C12 -114 17 -126 13 -142 C11 -134 9 -128 5 -125 L1 -122 Z', 'darkwood', { d: 1.7, rim: 1, lw: 2 }));
    flamme(e, 0, -128, 0.7);
    e.s('M-7 -128 L-4 -135 L3 -136 L8 -129 L4 -121 L-4 -121 Z', 'ash', { d: 1.8, rim: 1, lw: 1.8 });
    e.l('M-4 -130 L0 -127 L-2 -123 M3 -133 L2 -128 L6 -126', 2.2, 'fire.s').l('M-4 -130 L0 -127 L-2 -123 M3 -133 L2 -128 L6 -126', 1, 'fire.l');
    e.ll('M-4 -108 L4 -104 M-4 -102 L4 -98 M-4 -96 L4 -92', 2, 'rope.b');
  }),
  sablier_poche: baton(-160, '#F4E0A8', (e) => {
    manche(e, -112, 44, 3, 'bois', '#7A4E2C', 'brass');
    e.duo((h) => { h.s('M13 -154 L16 -154 L16 -118 L13 -118 Z', 'brass', { d: 1, rim: 0.8, lw: 1.6 }); });
    e.s('M-11 -154 L11 -154 C11 -144 4 -140 2 -136 C4 -132 11 -128 11 -118 L-11 -118 C-11 -128 -4 -132 -2 -136 C-4 -140 -11 -144 -11 -154 Z', '#DDEBEA', { d: 1.6, rim: 1.1, lw: 1.9 });
    e.s('M-8 -148 C-3 -146 3 -150 8 -148 C7 -143 3 -141 1 -137 L-1 -137 C-3 -141 -7 -143 -8 -148 Z', 'sunGold', { d: 0.8, rim: 0.5, lw: 1, wo: 0 });
    e.s('M-9 -119 C-7 -125 -3 -128 0 -129 C3 -128 7 -125 9 -119 Z', 'sunGold', { d: 0.8, rim: 0.5, lw: 1, wo: 0 });
    e.l('M0 -137 L0 -128', 1.2, 'sunGold.s').l('M-7 -151 C-7 -146 -5 -143 -3.4 -141', 1.3, 'rgba(255,255,255,.95)');
    e.s('M-18 -160 L18 -160 L18 -153 L-18 -153 Z M-18 -119 L18 -119 L18 -112 L-18 -112 Z', 'brass', { d: 1.8, rim: 1.2, lw: 2 });
    clou(e, 0, -156.5, 1.8, 'gemB');
    clou(e, 0, -115.5, 1.8, 'gemB');
    ruban(e, 3, -110, 22, 2.2, '#4C7AC9', 100);
  }),
  baton_veines: baton(-156, '#FFA0A8', (e) => {
    manche(e, -114, 44, 3.4, 'noueux', '#8A3A34', 'boneDark', '#4A1A1C');
    const veine = 'M0 -108 C4 -94 -4 -84 1 -70 C5 -58 -3 -46 1 -32';
    e.l(veine, 2.4, 'gemR.s').l(veine, 1, 'gemR.l');
    e.duo((h) => h.s('M1 -108 C14 -112 20 -124 14 -138 C12 -148 6 -152 3 -156 C6 -144 8 -132 1 -122 Z', '#8A3A34', { d: 1.8, rim: 1.1, lw: 2 }));
    e.s('M0 -118 C-7 -124 -11 -130 -9 -137 C-7 -143 -2 -143 0 -138 C2 -143 7 -143 9 -137 C11 -130 7 -124 0 -118 Z', 'gemR', { d: 2, rim: 1.2, lw: 1.9, over: [ov('M3 -138 C6 -139 7 -135 6 -132 C4 -133 3 -135 3 -138 Z', 'l', 0.9)] });
    e.l('M-12 -120 C-8 -124 -7 -127 -5 -130 M12 -120 C8 -124 7 -127 5 -130', 1.8, 'gemR.b');
  }),
  baton_foudre: baton(-162, '#BFE0FF', (e) => {
    manche(e, -114, 44, 3.1, 'fer', '#3A4E78', 'brass', '#1E2F55');
    runes(e, 0, -98, -56, 4, 0.66, 'gemY.l', 1);
    e.duo((h) => {
      h.s('M1 -112 C14 -114 20 -126 17 -140 L20 -158 L11 -142 C12 -132 8 -126 1 -124 Z', 'brass', { d: 1.9, rim: 1.2, lw: 2 });
      h.s(rond(13.6, -139, 3), 'gemB', { d: 0.8, rim: 0.7, lw: 1.4 });
    });
    eclair(e, 0, -140, 4, 1.25, 'gemY');
    bague(e, -110, 5.6, 6, 'brass');
    gemme(e, 0, -118, 3.2, 4, 'gemB');
  }),
  baton_jade: baton(-158, '#BFF5DC', (e) => {
    manche(e, -114, 44, 3.2, 'torse', 'jade', 'sunGold', '#1D4D34');
    // crosse sculptée en tête de dragon
    const crosse = 'M0 -112 C-2 -130 -14 -134 -12 -146 C-10 -158 8 -160 14 -150 C18 -142 12 -134 5 -136';
    e.l(crosse, 12, 'ink').l(crosse, 9, 'jade.s').l(crosse, 6.6, 'jade.b').l(crosse, 2, 'jade.l');
    e.s('M8 -144 C2 -144 -3 -140 -4 -134 L-10 -131 L-4 -127 C0 -123 8 -124 11 -130 L15 -138 Z', 'jade', { d: 2, rim: 1.2, lw: 1.9 });
    e.l('M-1 -136 L3 -135', 2, 'ink').l('M-9 -131 L2 -129', 1.4, 'ink');
    e.s('M8 -144 L16 -150 L14 -140 Z', 'sunGold', { d: 0.8, rim: 0.7, lw: 1.5 });
    const fume = 'M-10 -130 C-18 -130 -18 -138 -24 -138 M-9 -127 C-15 -122 -20 -128 -26 -124';
    e.l(fume, 3.6, '#5E8F3A.b').l(fume, 1.4, '#C8F07A.b');
    bague(e, -110, 5, 5.4, 'sunGold');
    ruban(e, 3, -106, 24, 2.4, '#C8372A', 100);
  }),
  baton_soleil_aube: baton(-162, '#FFF0A8', (e) => {
    manche(e, -114, 44, 3.1, 'fer', '#C99A3A', 'sunGold', '#8A4B22');
    e.at(0, -126, 0, 1, 1, (g) => {
      for (let i = 0; i < 7; i++) g.at(0, 0, -78 + i * 26, 1, 1, (h) => h.s(i % 2 ? 'M-2.4 -17 L0 -26 L2.4 -17 Z' : 'M-3 -17 L0 -34 L3 -17 Z', i % 2 ? 'fire' : 'sunGold', { d: 0.9, rim: 0.9, lw: 1.6 }));
      g.s('M-18 0 C-18 -24 18 -24 18 0 Z', 'gemY', { d: 2.4, rim: 1.4, lw: 2 });
      g.s('M-10 0 C-10 -13 10 -13 10 0 Z', 'fire', { d: 1.4, rim: 0.9, lw: 1.6 });
      g.s('M-24 -2 C-16 -6 -8 2 0 -2 C8 -6 16 2 24 -2 L22 7 C14 10 8 5 0 8 C-8 11 -14 5 -22 7 Z', '#4C7AC9', { d: 1.8, rim: 1.1, lw: 2 });
      g.l('M-18 2 C-12 0 -8 4 -3 3 M4 2 C9 0 13 4 18 2', 1.2, 'white.b');
    });
    bague(e, -112, 5, 5.6, 'sunGold');
    ruban(e, 0, -108, 22, 2.2, 'fire', 98);
  }),
  baton_pendule: { ...baton(-164, '#F4E0A8', (e) => {
    manche(e, -114, 44, 3.2, 'bois', '#5A3424', 'brass', '#2C3A66');
    const c = 'M0 -112 C-2 -140 4 -160 20 -160 C30 -160 32 -150 26 -146';
    e.l(c, 8.4, 'ink').l(c, 5.8, 'brass.s').l(c, 4, 'brass.b').l(c, 1.3, 'brass.l');
    e.at(-2, -132, 0, 1, 1, (g) => {
      g.s(rond(0, 0, 11), 'brass', { d: 2, rim: 1.2, lw: 2 });
      g.s(rond(0, 0, 7.6), 'cloth', { d: 1, rim: 0.5, lw: 1.4 });
      g.l('M0 0 L0 -5.6 M0 0 L3.6 2', 1.5, 'ink');
    });
    bague(e, -111, 5, 5.4, 'brass');
  }), pend: { x: 24, y: -147, l: 30, chaine: 'brass', r: 2, libre: true, g: (e) => {
    e.s(rond(0, 0, 8.6), 'sunGold', { d: 2.4, rim: 1.3, lw: 2 });
    e.s('M-3 -7 L3 -7 L0 -14 Z', 'sunGold', { d: 0.8, rim: 0.7, lw: 1.5 });
    gemme(e, 0, 0, 3.6, 4.4, 'gemB');
  } } },
  baton_astral: baton(-164, '#CFE0FF', (e) => {
    manche(e, -114, 44, 3.1, 'torse', '#3E4E9A', 'silver', '#22285A');
    e.duo((h) => h.s('M1 -112 C12 -114 20 -120 23 -130 L17 -128 C13 -123 8 -121 1 -122 Z', 'silver', { d: 1.5, rim: 1.1, lw: 1.9 }));
    // sphère armillaire : anneaux croisés autour d'une étoile
    for (const d of [rond(0, -141, 19), rond(0, -141, 19, 6.6)]) e.l(d, 5, 'ink').l(d, 2.8, 'silver.b').l(d, 0.9, 'silver.l');
    e.at(0, -141, 62, 1, 1, (g) => g.l(rond(0, 0, 19, 6.6), 4.6, 'ink').l(rond(0, 0, 19, 6.6), 2.4, 'sunGold.b'));
    etoile(e, 0, -141, 11, 'gemB', 5, 0.46);
    e.s(rond(18, -137, 2.8), 'sunGold', { d: 0.8, rim: 0.7, lw: 1.4 });
    bague(e, -110, 5, 5.4, 'silver');
    runes(e, 0, -98, -70, 3, 0.62, 'mithril.l', 3);
  }),
  baton_neant_ombre: baton(-162, '#D9B4FF', (e) => {
    manche(e, -114, 44, 3.1, 'fer', '#3B3048', 'amethyst', '#241B38');
    e.at(3, -138, -36, 1, 1, (g) => lune(g, 0, 0, 0, 22, 'amethyst', 0.44, 0.95));
    cristal(e, 5, -122, 8, 5, 24, 'gemP');
    for (const [x, y, s] of [[20, -150, 0.8], [25, -134, 0.6]] as const) etoile(e, x, y, 5 * s, 'gemP', 4, 0.34);
    bague(e, -112, 5.6, 5.8, 'silver');
    ruban(e, -3, -108, 24, 2.2, '#8848C4', 104);
  }),
  baton_ombres: baton(-160, '#C9B4F2', (e) => {
    manche(e, -114, 44, 3.2, 'noueux', '#2F2838', 'darkiron', '#1E1A2C');
    plumes(e, 0, -114, 200, 30, ['obsidian', '#2C2440', 'obsidian'], 26);
    e.duo((h) => plume(h, 3, -120, 66, 30, 'obsidian'));
    // tête de corbeau
    e.s('M-10 -120 C-15 -134 -9 -150 3 -152 C12 -153 17 -147 17 -141 L32 -134 L16 -130 C14 -122 8 -117 0 -116 Z', 'obsidian', { d: 3, rim: 1.4, lw: 2.2 });
    e.s('M16 -143 L33 -134 L16 -130 C18 -134 18 -139 16 -143 Z', 'darkiron', { d: 1.6, rim: 1.1, lw: 1.9 });
    e.l('M17 -136 L29 -134', 1.2, 'ink');
    e.s('M4 -143 L11 -141 L6 -137 Z', 'gemP', { d: 0.6, rim: 0.7, lw: 1.4 });
    e.l('M-7 -128 C-4 -126 -2 -126 1 -127 M-6 -134 C-3 -132 -1 -132 2 -133', 1.2, '#8574B5.b');
    bague(e, -112, 5, 5.6, 'darkiron');
  }),
  aiguilles_temps: baton(-168, '#FFE7A0', (e) => {
    manche(e, -110, 44, 2.8, 'fer', 'darkiron', 'sunGold', '#22285A');
    // petite aiguille
    e.at(0, -112, 46, 1, 1, (g) => {
      g.s('M-2 0 L-3 -14 L-7 -20 L0 -38 L7 -20 L3 -14 L2 0 Z', 'sunGold', { d: 1.8, rim: 1.2, lw: 1.9 });
      trou(g, 'M0 -30 L3.4 -20 L0 -16 L-3.4 -20 Z');
    });
    // grande aiguille
    e.s('M-2.6 -104 L-3.4 -128 L-9 -138 C-9 -146 -3 -148 -2 -153 L0 -170 L2 -153 C3 -148 9 -146 9 -138 L3.4 -128 L2.6 -104 Z', 'sunGold', { d: 2, rim: 1.3, lw: 2 });
    trou(e, 'M0 -148 C3 -144 5 -141 4.6 -138 L0 -131 L-4.6 -138 C-5 -141 -3 -144 0 -148 Z');
    e.at(0, -110, 0, 1, 1, (g) => {
      g.s(engrenageD(10, 11, 8.4), 'darkiron', { d: 2, rim: 1.2, lw: 2 });
      g.s(rond(0, 0, 5), 'sunGold', { d: 1.2, rim: 1, lw: 1.6 });
      gemme(g, 0, 0, 2.2, 2.8, 'gemB');
    });
  }),
  baton_soleil_zenith: baton(-172, '#FFF6CE', (e) => {
    manche(e, -114, 44, 3.2, 'torse', 'white', 'sunGold', '#B4302A');
    e.duo((h) => aile(h, 6, -120, -8, 0.86, 'sunGold'));
    soleil(e, 0, -141, 27, 'sunGold', 'gemR', 16);
    e.at(0, -141, 0, 1, 1, (g) => {
      for (let i = 0; i < 8; i++) g.at(0, 0, i * 45, 1, 1, (h) => h.l('M0 -11.4 L0 -14', 1.8, 'gemR.b'));
    });
    laurier(e, 0, -120, 12, 'gold', 4);
    bague(e, -110, 6, 6, 'sunGold');
    gemme(e, 0, -110, 2.6, 3.4, 'gemR');
    ruban(e, 3, -104, 26, 2.6, '#C8372A', 100);
  }),
  baton_neant_cosmos: baton(-172, '#E0C2FF', (e) => {
    manche(e, -114, 44, 3.2, 'torse', 'voidSteel', 'sunGold', '#1A1428');
    e.duo((h) => {
      h.s('M1 -112 C18 -112 30 -126 28 -146 C27 -158 20 -167 12 -172 C18 -160 20 -148 17 -138 C14 -128 8 -124 1 -124 Z', 'voidSteel', { d: 2.4, rim: 1.5, lw: 2.2 });
      h.l('M8 -116 C20 -122 24 -136 22 -152', 1.6, 'gemP.b');
      h.s('M27 -140 L36 -146 L28 -132 Z', 'sunGold', { d: 1, rim: 0.8, lw: 1.6 });
    });
    // éclat de nuit, taillé
    e.s('M0 -168 L11 -150 L9 -134 L0 -124 L-9 -134 L-11 -150 Z', '#2B1B52', { d: 2.4, rim: 1.4, lw: 2.1, over: [ov('M0 -168 L11 -150 L3 -146 Z M11 -150 L9 -134 L3 -146 Z', 'l', 0.4), ovl('M0 -168 L3 -146 L0 -124 M-11 -150 L3 -146 L11 -150 M-9 -134 L3 -146 L9 -134', 1, 'l', 0.7, 'gemP')] });
    etoile(e, -3, -140, 3.6, 'white', 4, 0.32);
    etoile(e, 5, -154, 2.8, 'gemY', 4, 0.32);
    etoile(e, -21, -166, 4.4, 'gemP', 4, 0.32);
    etoile(e, 24, -118, 3.6, 'gemB', 4, 0.32);
    bague(e, -111, 6, 6, 'sunGold');
    runes(e, 0, -98, -60, 4, 0.66, 'gemP.l', 2);
  }),
};
void chaine; void corne; void crane; void croc; void feuille; void flocon; void serpent;
