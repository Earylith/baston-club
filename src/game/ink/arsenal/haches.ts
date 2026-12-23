// Haches, hachettes et serpes. La tête est autour de y = -82, le tranchant vers +x.
import { bague, chaine, clou, clous, corne, crane, eclair, Etabli, flamme, gemme, ov, ovl, plume, poly, rond, runes, tete, trou } from '../forge';
import { manche, pommeau } from '../weaponParts';
import { Dessin, goutte, lourde, paire, plumes, ruban } from './commun';

/** Fer de hache : la forme, son biseau clair le long du tranchant, sa matière. */
const fer = (e: Etabli, d: string, biseau: string, m: string, bord?: string, d0 = 3) =>
  e.s(d, m, { d: d0, rim: 1.4, lw: 2.2, over: [ov(biseau, 'l', bord ? 1 : 0.8, bord), ...(bord ? [ov(biseau, 'b', 0.55, bord)] : []), ovl(biseau, 0.8, 's', 0.55)] });

export const HACHES: Record<string, Dessin> = {
  hache_barbare: lourde(-114, '#FFC9A0', (e) => {
    manche(e, -106, 36, 3.2, 'noueux', 'darkwood', 'iron');
    plumes(e, -3, -70, 214, 25, ['furWhite', 'plume'], 24);
    fer(e, 'M-1 -103 L10 -104 C22 -108 34 -114 45 -111 C48 -94 46 -72 35 -54 C31 -65 21 -76 10 -78 L-1 -78 Z', 'M36 -112 L46 -112 C49 -92 46 -70 34 -52 L30 -62 C38 -76 39 -95 36 -112 Z', 'iron', 'steel');
    e.s('M1 -102 L-8 -100 L-10 -91 L-8 -80 L1 -79 Z', 'iron', { d: 2, rim: 1 });
    e.ll('M-5 -100 L6 -84 M6 -99 L-5 -83', 2.2, 'rope.b');
    e.l('M18 -92 L26 -96 M16 -86 L22 -87', 1);
  }, -82, 26),
  hachette_nord: lourde(-104, '#D8E6F2', (e) => {
    manche(e, -98, 32, 3, 'bois', 'wood', 'iron');
    fer(e, 'M-1 -96 C10 -97 22 -103 34 -101 C37 -88 36 -68 28 -52 C25 -64 21 -71 12 -75 L-1 -76 Z', 'M27 -102 L35 -102 C38 -86 36 -67 28 -50 L25 -60 C30 -74 30 -88 27 -102 Z', 'steel');
    e.l('M6 -90 C13 -96 20 -88 13 -84 C6 -81 5 -89 13 -89 C19 -89 20 -80 14 -78', 1.5, 'cobalt.b');
    e.s('M-5 -98 L5 -98 L5 -74 L-5 -74 Z', 'iron', { d: 1.6, rim: 1 });
    ruban(e, -3, -72, 22, 2.2, '#B4402F', 108);
    pommeau(e, 34, 'ecrou', 'iron', undefined, 0.9);
  }, -80, 24),
  hachettes_jumelles: paire(-72, '#FFC9A0', (e) => {
    manche(e, -66, 15, 2.8, 'bois', 'darkwood', 'iron');
    fer(e, 'M-1 -65 C8 -65 18 -72 28 -70 C31 -58 30 -45 23 -34 C20 -42 15 -47 8 -48 L-1 -49 Z', 'M22 -71 L29 -71 C32 -57 30 -44 23 -32 L20 -39 C25 -50 25 -60 22 -71 Z', 'steel');
    e.s('M1 -64 L-10 -60 L-1 -50 Z', 'steel', { d: 1.4, rim: 1 });
    e.ll('M-4 -63 L5 -52 M5 -62 L-4 -51', 1.9, '#B4402F.b');
    pommeau(e, 17, 'pointe', 'iron', undefined, 0.8);
  }),
  hache: lourde(-122, '#FFA88C', (e) => {
    manche(e, -112, 36, 3.3, 'fer', '#4A2A22', 'darkiron');
    e.s('M-2 -104 L-20 -98 L-26 -90 L-18 -84 L-2 -80 Z', 'darkiron', { d: 2.4, rim: 1.1 });
    fer(e, 'M-1 -108 L14 -110 C24 -114 38 -122 50 -118 C46 -106 45 -92 46 -78 C47 -66 49 -56 52 -48 C38 -46 24 -56 14 -70 L-1 -74 Z', 'M41 -120 L51 -119 C46 -104 45 -92 46 -78 C47 -64 49 -56 53 -46 L42 -49 C38 -58 37 -70 37 -82 C37 -96 38 -108 41 -120 Z', 'darkiron', 'steel', 3.6);
    crane(e, 14, -90, 0.86, 'bone', 'gemR.b');
    bague(e, -110, 5, 5.4, 'gold');
    bague(e, -72, 5, 5.4, 'gold');
    e.s('M-4 -112 L0 -124 L4 -112 Z', 'darkiron', { d: 1.2, rim: 1 });
    pommeau(e, 38, 'pointe', 'darkiron');
  }, -84, 26),
  hache_double_fer: lourde(-128, '#E2E8F0', (e) => {
    manche(e, -112, 36, 3.3, 'bois', 'darkwood', 'iron');
    e.s('M-4 -106 L0 -128 L4 -106 Z', 'steel', { d: 1.6, rim: 1.1 });
    e.duo((h) => fer(h, 'M1 -104 C10 -106 22 -114 36 -112 C42 -100 43 -90 43 -82 C43 -74 42 -64 36 -52 C22 -50 10 -58 1 -60 Z', 'M29 -113 L37 -113 C43 -100 44 -90 44 -82 C44 -74 43 -62 37 -51 L29 -51 C35 -62 36 -72 36 -82 C36 -92 35 -102 29 -113 Z', 'steel'));
    e.s('M-7 -106 L7 -106 L6 -58 L-6 -58 Z', 'iron', { d: 2, rim: 1.1 });
    clous(e, [[0, -99], [0, -65]], 1.9, 'brass');
    gemme(e, 0, -82, 4.4, 6, 'gemB');
    e.l('M14 -98 C20 -90 20 -74 14 -66 M-14 -98 C-20 -90 -20 -74 -14 -66', 1.3, 'iron.s');
    pommeau(e, 38, 'rond', 'iron');
  }, -82, 26),
  hache_sanglante: lourde(-120, '#FF9DA8', (e) => {
    manche(e, -112, 36, 3.3, 'fer', '#3A1C1C', 'darkiron', '#6B1B22');
    const dents: [number, number][] = [[40, -118], [47, -109], [40, -104], [49, -95], [41, -90], [50, -80], [41, -75], [48, -64], [38, -60], [42, -48]];
    fer(e, `M-1 -106 L12 -108 C22 -110 32 -118 ${dents.map(([x, y]) => `L${x} ${y}`).join(' ').slice(1)} C28 -52 18 -62 12 -72 L-1 -76 Z`.replace('C22 -110 32 -118 40 -118', 'C22 -110 30 -116 40 -118'), poly([[33, -116], ...dents, [32, -52], [34, -82]]), 'crimsonSteel', 'steel', 3.4);
    chaine(e, [[-6, -100], [8, -92], [-6, -84], [8, -76]], 2.6, 'darkiron');
    e.s('M1 -106 L-14 -112 L-9 -96 L-18 -90 L-9 -84 L-13 -70 L1 -76 Z', 'darkiron', { d: 2, rim: 1.1 });
    goutte(e, 44, -42, 0.9, 'gemR');
    goutte(e, 37, -50, 0.7, 'gemR');
    e.s('M-4 -110 L0 -121 L4 -110 Z', 'darkiron', { d: 1.2, rim: 1 });
    pommeau(e, 38, 'griffe', 'darkiron', 'gemR');
  }, -84, 26),
  hache_rituel: lourde(-126, '#F0A0A0', (e) => {
    manche(e, -112, 36, 3.4, 'os', 'boneDark');
    fer(e, 'M-1 -104 C10 -100 18 -112 30 -120 C40 -108 46 -92 42 -74 C40 -62 34 -54 26 -48 C26 -60 20 -72 10 -76 L-1 -76 Z', 'M24 -115 L31 -121 C42 -108 47 -92 43 -74 C40 -62 34 -53 25 -46 L25 -56 C32 -64 36 -74 36 -86 C36 -98 31 -108 24 -115 Z', 'obsidian', 'crimsonSteel', 3.4);
    runes(e, 21, -98, -74, 3, 0.85, 'gemR.l', 2);
    e.ll('M-4.6 -100 L5 -96 M-4.6 -94 L5 -90 M-4.6 -88 L5 -84 M-4.6 -82 L5 -78', 2, '#8F2119.b');
    e.duo((h) => corne(h, 5, -112, 18, 0.6, 'bone'));
    crane(e, 0, -108, 0.96, 'bone', 'gemR.l');
    plumes(e, -4, -72, 206, 26, ['#8F2119', 'plumeW', '#3A1C1C'], 20);
    pommeau(e, 38, 'crane', 'bone', 'gemR', 0.9);
  }, -84, 26),
  hache_orage: lourde(-126, '#A8E4FF', (e) => {
    manche(e, -112, 36, 3.3, 'torse', '#2B4C7E', 'gold', '#1E2F55');
    e.s('M-2 -102 L-16 -112 L-12 -98 L-30 -94 L-12 -88 L-18 -74 L-2 -80 Z', 'silver', { d: 2.2, rim: 1.2 });
    fer(e, 'M-1 -106 L12 -108 L20 -116 L30 -112 L46 -122 C54 -102 54 -72 42 -46 L32 -58 L22 -58 L14 -74 L-1 -76 Z', 'M38 -117 L47 -123 C56 -102 55 -72 42 -44 L35 -53 C44 -72 45 -98 38 -117 Z', 'cobalt', 'mithril', 3.4);
    eclair(e, 22, -86, 14, 1.35, 'gemY');
    bague(e, -110, 5.4, 6, 'gold');
    bague(e, -73, 5.4, 6, 'gold');
    e.s('M-4.6 -112 L0 -128 L4.6 -112 Z', 'gold', { d: 1.4, rim: 1.1 });
    pommeau(e, 38, 'griffe', 'gold', 'gemB', 1.1);
  }, -84, 26),
  hache_double_sang: lourde(-130, '#FF9DA8', (e) => {
    manche(e, -112, 36, 3.3, 'fer', '#2C1A20', 'gold', '#6B1B32');
    fer(e, 'M1 -106 C12 -106 26 -120 44 -124 C38 -110 52 -96 52 -82 C52 -66 40 -54 46 -40 C28 -44 12 -58 1 -60 Z', 'M34 -121 L45 -125 C38 -110 53 -96 53 -82 C53 -66 41 -54 47 -38 L36 -42 C34 -56 44 -68 44 -82 C44 -96 32 -106 34 -121 Z', 'crimsonSteel', 'silver', 3.6);
    fer(e, 'M-1 -100 C-10 -100 -18 -108 -28 -108 C-24 -98 -34 -90 -34 -82 C-34 -74 -26 -66 -30 -56 C-20 -58 -10 -64 -1 -66 Z', 'M-22 -108 L-29 -109 C-25 -98 -35 -90 -35 -82 C-35 -74 -27 -66 -31 -55 L-24 -57 C-20 -66 -28 -74 -28 -82 C-28 -90 -20 -98 -22 -108 Z', 'crimsonSteel', 'silver', 2.6);
    trou(e, 'M20 -94 C26 -92 30 -88 30 -82 C30 -76 26 -72 20 -70 C24 -78 24 -86 20 -94 Z');
    e.s('M-6 -108 L6 -108 L6.6 -57 L-6.6 -57 Z', 'gold', { d: 2, rim: 1.2 });
    gemme(e, 0, -82, 4.6, 9, 'gemR');
    e.s('M-5 -108 L0 -131 L5 -108 Z', 'gold', { d: 1.5, rim: 1.1 });
    pommeau(e, 38, 'couronne', 'gold', 'gemR', 1.1);
    ruban(e, -2, -54, 24, 2.4, '#A61F33', 112);
  }, -82, 26),
  haches_tempete: paire(-80, '#A8E4FF', (e) => {
    manche(e, -72, 15, 2.8, 'fer', '#3E5E8E', 'silver', '#1E2F55');
    fer(e, 'M-1 -70 L8 -71 C14 -74 24 -82 34 -80 C32 -72 38 -66 34 -58 C38 -50 30 -40 26 -34 C22 -44 14 -50 8 -52 L-1 -53 Z', 'M27 -81 L35 -81 C33 -72 39 -66 35 -58 C39 -50 31 -40 26 -32 L23 -39 C28 -46 32 -52 28 -58 C32 -66 27 -72 27 -81 Z', 'mithril', 'silver');
    e.at(-2, -62, 0, 1, 1, (g) => {
      for (const [a, l] of [[-64, 27], [-86, 23], [-108, 18]] as const) plume(g, 0, 0, a, l, '#DCE8F2');
    });
    eclair(e, 14, -62, 20, 0.72, 'gemB');
    e.s('M-5.4 -73 L5.4 -73 L5 -51 L-5 -51 Z', 'gold', { d: 1.5, rim: 1.1 });
    gemme(e, 0, -62, 2.7, 4.6, 'gemB');
    pommeau(e, 17, 'griffe', 'gold', 'gemB', 0.8);
  }),
  hache_esprits: lourde(-128, '#BFF5DC', (e) => {
    manche(e, -112, 36, 3.4, 'noueux', '#5B4632', 'silver', '#25453C');
    for (const [x, y, s] of [[34, -110, 0.52], [45, -86, 0.6], [36, -58, 0.46]] as const) flamme(e, x, y, s, 'jade', 'mithril');
    fer(e, 'M-1 -104 C12 -104 22 -116 38 -118 C46 -106 48 -94 46 -82 C48 -70 44 -58 36 -48 C26 -58 14 -70 -1 -74 Z', 'M29 -116 L39 -119 C47 -106 49 -94 47 -82 C49 -70 45 -57 36 -46 L29 -53 C36 -62 40 -72 39 -83 C40 -95 36 -106 29 -116 Z', '#2F6E5E', '#CFFFE9', 3.4);
    runes(e, 22, -98, -72, 3, 0.9, '#CFFFE9', 3);
    e.duo((h) => {
      const d = 'M3 -110 C12 -114 16 -122 14 -134 M9 -115 C16 -116 21 -121 22 -128';
      h.l(d, 5.4, 'ink').l(d, 3, 'bone.b').l(d, 1, 'bone.l');
    });
    tete(e, 0, -103, 0.92, 'furWhite', 'loup', 'jade');
    e.ll('M-5 -86 L5 -82 M-5 -80 L5 -76', 2, 'jade.b');
    plumes(e, -4, -70, 208, 26, ['jade', 'plumeW'], 24);
    pommeau(e, 38, 'gemme', 'silver', 'gemG', 1.1);
  }, -84, 26),
  fendeur_titans: lourde(-134, '#FFE7A0', (e) => {
    manche(e, -114, 38, 3.8, 'fer', 'darkiron', 'sunGold', '#6B2A1C');
    e.s('M-1 -112 L-22 -108 L-30 -100 L-30 -66 L-22 -58 L-1 -62 Z', 'darkiron', { d: 3, rim: 1.3, over: [ovl('M-14 -108 L-14 -60', 1.4, 's')] });
    clous(e, [[-22, -98], [-22, -83], [-22, -68]], 2.4, 'sunGold');
    fer(e, 'M-1 -114 L16 -116 L30 -128 L54 -130 C60 -108 60 -70 50 -38 L32 -46 L18 -60 L-1 -62 Z', 'M44 -130 L55 -131 C61 -108 61 -70 50 -36 L41 -40 C49 -66 50 -104 44 -130 Z', 'steel', 'sunGold', 4);
    trou(e, 'M20 -106 L36 -112 L38 -100 L22 -96 Z M22 -74 L38 -70 L36 -56 L22 -66 Z');
    e.l('M20 -90 L30 -86 L26 -80 L38 -78', 2.6, 'fire.s').l('M20 -90 L30 -86 L26 -80 L38 -78', 1.2, 'fire.l');
    e.s('M-7.4 -118 L7.4 -118 L7.8 -58 L-7.8 -58 Z', 'sunGold', { d: 2.2, rim: 1.3 });
    gemme(e, 0, -100, 4.4, 6, 'gemR');
    gemme(e, 0, -76, 4.4, 6, 'gemR');
    clou(e, 0, -88, 2.2, 'darkiron');
    e.s('M-6 -118 L-3 -126 L0 -138 L3 -126 L6 -118 Z', 'sunGold', { d: 1.6, rim: 1.2 });
    pommeau(e, 40, 'couronne', 'sunGold', 'gemR', 1.25);
  }, -86, 26),
  serpes_guerre: paire(-72, '#C8F0D8', (e) => {
    manche(e, -46, 15, 2.9, 'bois', 'darkwood', 'iron');
    e.s('M-3 -44 C-8 -62 4 -80 24 -78 C38 -76 46 -64 46 -52 C40 -62 32 -67 23 -66 C12 -65 6 -56 5 -44 Z', 'steel', { d: 2.4, rim: 1.4, over: [ov('M5 -44 C6 -56 12 -65 23 -66 C32 -67 40 -62 46 -52 C41 -68 32 -73 22 -72 C8 -71 1 -58 1 -44 Z', 'l', 0.8)] });
    e.l('M2 -50 C3 -62 12 -70 22 -70', 0.9);
    bague(e, -44, 6, 5, 'iron');
    e.ll('M-4 -36 L4 -33 M-4 -30 L4 -27', 1.6, '#4F7A3A.b');
    e.l(rond(0, 20, 4), 4.4, 'ink').l(rond(0, 20, 4), 2.2, 'iron.b');
  }),
};
