// Lances, tridents, hallebardes, javelots et faux. Hampe de y = -124 à 44.
import { aile, bague, clou, clous, corne, crane, croc, eclair, Etabli, etoile, feuille, flamme, flocon, gemme, laurier, lune, ov, ovl, plume, poly, rond, runes, serpent, soleil, trou } from '../forge';
import { lame, manche, pommeau } from '../weaponParts';
import { Dessin, goutte, hast, lourde, plumes, ruban } from './commun';

/** Lame de faux : pointe vers -x, tranchant dessous. */
const faux = (e: Etabli, d: string, fil: string, m: string, bord: string, d0 = 3) => e.s(d, m, { d: d0, rim: 1.5, lw: 2.3, over: [ov(fil, 'l', 1, bord), ov(fil, 'b', 0.45, bord), ovl(fil, 0.8, 's', 0.5)] });

export const HASTS: Record<string, Dessin> = {
  /* ---------- lances ---------- */
  lance: hast(-162, '#E9EEF2', (e) => {
    manche(e, -124, 44, 2.9, 'bois', 'wood', 'iron');
    lame(e, [[-124, 3.6], [-132, 7.4], [-148, 5], [-163, 0]], 'steel');
    e.s('M-4.6 -127 L4.6 -127 L3.6 -112 L-3.6 -112 Z', 'iron', { d: 1.2, rim: 0.9, lw: 1.7 });
    e.ll('M-3.6 -106 L3.6 -103 M-3.6 -101 L3.6 -98', 1.9, '#4F9A4A.b');
    ruban(e, 2, -110, 24, 2.6, '#4F9A4A', 100);
  }),
  lance_milice: hast(-172, '#E9EEF2', (e) => {
    manche(e, -132, 44, 2.7, 'bois', 'darkwood', 'iron');
    lame(e, [[-128, 3], [-134, 4.4], [-160, 3], [-173, 0]], 'iron', { arete: 0 });
    e.duo((h) => h.s('M2 -128 L14 -136 L16 -132 L6 -122 L2 -121 Z', 'iron', { d: 1.4, rim: 1, lw: 1.8 }));
    e.s('M-4 -130 L4 -130 L3.4 -112 L-3.4 -112 Z', 'iron', { d: 1.2, rim: 0.9, lw: 1.7 });
    clous(e, [[0, -125], [0, -117]], 1.3, 'steel');
    pommeau(e, 47, 'pointe', 'iron', undefined, 0.8);
  }),
  javelots_traque: hast(-160, '#D8E6C8', (e) => {
    // deux javelots liés au premier
    for (const [x, a] of [[-6, -5], [6, 5]] as const) e.at(x, -20, a, 1, 1, (g) => {
      g.s('M-1.8 -98 L1.8 -98 L2 56 L-2 56 Z', 'darkwood', { d: 1, rim: 0.6, lw: 1.6 });
      g.s('M0 -122 L4 -104 L2 -96 L-2 -96 L-4 -104 Z', 'iron', { d: 1.4, rim: 1, lw: 1.7 });
    });
    manche(e, -124, 44, 2.5, 'bois', 'wood', 'iron');
    lame(e, [[-122, 2.6], [-128, 5.6], [-138, 4.4], [-161, 0]], 'steel', { dents: [[1, 2, 3, 0.18, 0.5], [-1, 2, 3, 0.18, 0.5]] });
    e.ll('M-5 -118 L5 -115 M-5 -113 L5 -110', 1.8, '#A8322A.b');
    plumes(e, 0, 38, 180, 20, ['plumeW', '#A8322A', 'plumeW'], 24);
    e.ll('M-9 -24 L9 -21 M-9 -19 L9 -16', 2.2, 'rope.b');
  }),
  pilum_imperial: hast(-172, '#FFE1A6', (e) => {
    manche(e, -88, 44, 3.2, 'bois', 'darkwood', 'bronze');
    e.s('M-1.6 -154 L1.6 -154 L2.6 -92 L-2.6 -92 Z', 'iron', { d: 1, rim: 0.9, lw: 1.8 });
    e.s('M0 -174 L6 -154 L0 -148 L-6 -154 Z', 'steel', { d: 1.8, rim: 1.2, lw: 1.9, over: [ov('M0 -174 L6 -154 L0 -148 Z', 'l', 0.7)] });
    e.s('M-7 -92 L7 -92 L5 -74 L-5 -74 Z', 'bronze', { d: 2, rim: 1.2 });
    e.s(rond(0, -96, 6.6, 5.4), 'bronze', { d: 1.8, rim: 1.1, lw: 1.8 });
    clous(e, [[-2.6, -84], [2.6, -84]], 1.3, 'gold');
    aile(e, 4, -78, 8, 0.44, 'gold');
    aile(e, -4, -78, -8, 0.44, 'gold', -1);
    ruban(e, 0, -72, 24, 3, '#B4302A', 98);
    pommeau(e, 47, 'pointe', 'bronze', undefined, 0.9);
  }),
  epieu_veneur: hast(-164, '#E9DCC0', (e) => {
    manche(e, -118, 44, 3.4, 'noueux', '#6E4A2A', 'iron');
    lame(e, [[-122, 4], [-130, 10], [-144, 8], [-165, 0]], 'steel', { gorge: [0.2, 0.62, 2] });
    e.s('M-16 -121 L16 -121 L17 -115 L-17 -115 Z', 'iron', { d: 1.6, rim: 1 });
    e.s('M-5 -124 L5 -124 L4.4 -104 L-4.4 -104 Z', 'darkiron', { d: 1.4, rim: 1 });
    e.s('M-8 -106 C-11 -100 -9 -96 -12 -91 L-7 -93 L-5 -87 L-1 -92 L3 -86 L5 -92 L10 -90 C8 -96 11 -100 8 -106 Z', 'fur', { d: 2, rim: 0.9, lw: 1.8 });
    croc(e, -5, -90, 8, 4.4, 12, 'bone');
    croc(e, 3, -89, -8, 4.4, 11, 'bone');
    plumes(e, 4, -84, 146, 22, ['plumeW', 'fur'], 22);
  }),
  lance_dragon: hast(-176, '#FFB070', (e) => {
    manche(e, -124, 44, 3.1, 'torse', '#7A2A20', 'gold', '#3A1C1C');
    lame(e, [[-132, 4], [-146, 8.6], [-160, 5], [-177, 0]], 'steel', { bord: 'fire', onde: [0.8, 1] });
    e.duo((h) => h.s('M4 -120 C16 -118 24 -126 27 -138 C20 -132 18 -132 15 -138 C13 -130 10 -130 5 -132 Z', 'dragon', { d: 1.8, rim: 1 }));
    e.s('M-9 -108 C-13 -118 -10 -130 -5 -134 L-2 -128 L2 -128 L5 -134 C10 -130 13 -118 9 -108 L4 -102 L-4 -102 Z', 'dragon', { d: 3, rim: 1.3, lw: 2 });
    e.l('M-7 -116 L-2.6 -113 M7 -116 L2.6 -113', 1.7, 'ink');
    e.l('M-4.8 -113 L-4.7 -112.9 M4.8 -113 L4.7 -112.9', 2.2, 'gemY.b');
    e.l('M-5 -122 L0 -119 L5 -122 M-3 -105 L0 -107 L3 -105', 1.2);
    bague(e, -100, 4, 5, 'gold');
    e.ll('M-3.6 -92 L3.6 -89 M-3.6 -86 L3.6 -83', 1.8, 'gold.b');
    pommeau(e, 47, 'griffe', 'gold', 'gemR', 0.9);
  }),
  lance_solaire_champion: hast(-178, '#FFF0A8', (e) => {
    manche(e, -124, 44, 3, 'fer', 'sunGold', 'gold', '#8A2F1E');
    aile(e, 4, -122, -14, 0.82, 'white');
    aile(e, -4, -122, 14, 0.82, 'white', -1);
    lame(e, [[-124, 5], [-136, 9.4], [-150, 5.6], [-179, 0]], 'mithril', { bord: 'sunGold' });
    soleil(e, 0, -122, 11, 'sunGold', 'gemR', 12);
    bague(e, -106, 4, 4.6, 'gold');
    ruban(e, 2, -103, 26, 2.8, '#C8372A', 104);
    ruban(e, -2, -103, 21, 2.2, '#F2E3B4', 84, 1.6);
    pommeau(e, 47, 'couronne', 'gold', 'gemR', 0.95);
  }),
  lance_olympe: hast(-182, '#FFF6CE', (e) => {
    manche(e, -124, 44, 3.1, 'torse', 'white', 'sunGold', '#34589C');
    e.duo((h) => {
      h.s('M3 -126 L16 -142 L13 -134 L26 -148 L20 -132 L28 -136 L12 -116 L3 -114 Z', 'sunGold', { d: 1.8, rim: 1.2, lw: 1.9 });
    });
    lame(e, [[-126, 5], [-140, 8], [-152, 5.4], [-164, 7], [-183, 0]], 'mithril', { bord: 'gemB' });
    e.s('M-7 -126 L7 -126 L9 -118 L5 -106 L-5 -106 L-9 -118 Z', 'gold', { d: 2, rim: 1.2 });
    gemme(e, 0, -117, 3.4, 5, 'gemB');
    laurier(e, 0, -128, 14, 'gold', 4);
    bague(e, -98, 3.4, 4.4, 'sunGold');
    pommeau(e, 47, 'griffe', 'sunGold', 'gemB', 1);
  }),

  /* ---------- tridents ---------- */
  trident: hast(-174, '#BFEFFF', (e) => {
    manche(e, -126, 44, 3, 'bois', 'darkwood', 'brass');
    e.s('M-3 -172 L0 -176 L3 -172 L3 -138 C10 -138 13 -142 13 -150 L13 -154 L9.6 -152 L16 -168 L22 -152 L18.6 -154 L18.6 -148 C18.6 -134 12 -128 3 -127 L3 -122 L-3 -122 L-3 -127 C-12 -128 -18.6 -134 -18.6 -148 L-18.6 -154 L-22 -152 L-16 -168 L-9.6 -152 L-13 -154 L-13 -150 C-13 -142 -10 -138 -3 -138 Z', 'steel', { d: 2.4, rim: 1.4, lw: 2.1 });
    e.s('M0 -178 L6 -160 L0 -163 L-6 -160 Z', 'steel', { d: 1.4, rim: 1.1, lw: 1.8 });
    e.s('M-5.4 -128 L5.4 -128 L4.4 -112 L-4.4 -112 Z', 'brass', { d: 1.6, rim: 1 });
    // filet noué à la hampe
    e.l('M-4 -106 C6 -98 14 -92 12 -78 C8 -84 2 -86 -3 -88 M-2 -102 C4 -96 8 -88 8 -80 M4 -100 L-2 -92 M9 -94 L2 -86', 3, 'ink').l('M-4 -106 C6 -98 14 -92 12 -78 C8 -84 2 -86 -3 -88 M-2 -102 C4 -96 8 -88 8 -80 M4 -100 L-2 -92 M9 -94 L2 -86', 1.4, 'rope.b');
    pommeau(e, 47, 'rond', 'brass', undefined, 0.8);
  }),
  trident_poseidon: hast(-178, '#A9E6FF', (e) => {
    manche(e, -126, 44, 3.1, 'torse', '#2C6E8E', 'silver', '#1B3A4E');
    e.duo((h) => {
      h.s('M2 -128 C16 -128 24 -138 22 -152 C21 -160 24 -166 29 -170 C31 -156 32 -140 22 -128 C16 -121 8 -120 2 -120 Z', 'frostCrystal', { d: 2.2, rim: 1.4, lw: 2.1, over: [ov('M29 -170 C31 -156 32 -140 22 -128 C26 -140 25 -156 29 -170 Z', 'l', 0.8)] });
      h.s('M20 -148 L12 -156 L22 -158 Z', 'ice', { d: 1, rim: 0.8, lw: 1.5 });
    });
    lame(e, [[-124, 4], [-140, 6], [-160, 5], [-179, 0]], 'ice', { bord: 'frostCrystal' });
    e.s('M-9 -128 C-12 -118 -6 -112 0 -108 C6 -112 12 -118 9 -128 C5 -132 -5 -132 -9 -128 Z', 'silver', { d: 2, rim: 1.2 });
    e.l('M-5 -127 L-1 -112 M0 -129 L0 -111 M5 -127 L1 -112', 1);
    const v = 'M-3 -104 C-14 -100 -14 -88 -4 -88 C4 -88 4 -97 -3 -96';
    e.l(v, 4.4, 'ink').l(v, 2.4, 'ice.b');
    goutte(e, 6, -98, 0.8, 'frostCrystal');
    pommeau(e, 47, 'gemme', 'silver', 'gemB', 0.95);
  }),

  /* ---------- hallebardes ---------- */
  hallebarde: hast(-174, '#FFE1A6', (e) => {
    manche(e, -126, 44, 3.1, 'bois', '#7A2A20', 'gold', 'darkLeather');
    lame(e, [[-128, 3.4], [-140, 5], [-156, 3.6], [-175, 0]], 'steel');
    e.s('M2 -134 C10 -132 18 -140 30 -140 C35 -130 36 -114 30 -102 C20 -104 12 -110 2 -110 Z', 'steel', { d: 2.8, rim: 1.4, lw: 2.2, over: [ov('M25 -141 L31 -141 C36 -130 37 -114 31 -101 L25 -103 C29 -114 29 -130 25 -141 Z', 'l', 0.85)] });
    trou(e, rond(14, -122, 3.4));
    e.s('M-2 -132 C-10 -128 -18 -128 -26 -118 C-18 -120 -10 -116 -2 -112 Z', 'steel', { d: 2, rim: 1.1, lw: 2 });
    e.s('M-5 -136 L5 -136 L5 -106 L-5 -106 Z', 'gold', { d: 1.8, rim: 1.1 });
    gemme(e, 0, -121, 3, 5, 'gemR');
    ruban(e, 0, -102, 26, 3, '#B4302A', 98);
    pommeau(e, 47, 'pointe', 'gold', undefined, 0.9);
  }),
  hallebarde_imperiale: hast(-178, '#FFE7A0', (e) => {
    manche(e, -126, 44, 3.2, 'fer', '#2C2A44', 'sunGold', '#6B1B32');
    lame(e, [[-130, 4], [-144, 6], [-160, 4], [-179, 0]], 'silver', { bord: 'sunGold' });
    e.s('M2 -138 L12 -142 C22 -150 34 -146 40 -152 C38 -140 44 -128 38 -118 C44 -110 40 -100 34 -92 C28 -100 14 -102 2 -106 Z', 'darkiron', { d: 3, rim: 1.4, lw: 2.2, over: [ov('M33 -148 L41 -153 C39 -140 45 -128 39 -118 C45 -110 41 -100 34 -90 L29 -97 C34 -104 36 -110 32 -118 C37 -128 32 -138 33 -148 Z', 'l', 1, 'sunGold')] });
    laurier(e, 17, -118, 8, 'sunGold', 4);
    e.s('M-2 -136 L-14 -140 L-11 -130 L-30 -128 L-13 -120 L-18 -110 L-2 -108 Z', 'darkiron', { d: 2, rim: 1.1, lw: 2 });
    e.s('M-6 -140 L6 -140 L6 -103 L-6 -103 Z', 'sunGold', { d: 2, rim: 1.2 });
    gemme(e, 0, -130, 3, 4.4, 'gemR');
    gemme(e, 0, -113, 3, 4.4, 'gemR');
    ruban(e, -1, -100, 28, 3.2, '#7A1F3C', 100);
    pommeau(e, 47, 'couronne', 'sunGold', 'gemR', 1);
  }),
  lance_phenix: hast(-180, '#FFC06A', (e) => {
    manche(e, -124, 44, 3.1, 'torse', '#A3381E', 'sunGold', '#5A1F14');
    e.duo((h) => {
      for (const [a, l, m] of [[50, 40, 'fire'], [74, 34, 'gemR'], [98, 27, '#8F2119']] as const) plume(h, 3, -120, a, l, m);
    });
    lame(e, [[-128, 5], [-144, 9], [-160, 6], [-181, 0]], 'sunGold', { flamme: [1.4, 3], bord: 'fire' });
    e.s('M-7 -112 C-10 -124 -7 -134 0 -138 C7 -134 10 -124 7 -112 L0 -104 Z', 'fire', { d: 2.6, rim: 1.3, lw: 2 });
    e.s('M-2.6 -118 L2.6 -118 L0 -108 Z', 'gemY', { d: 0.8, rim: 0.7, lw: 1.4 });
    e.l('M-5 -124 L-2 -122 M5 -124 L2 -122', 1.6, 'ink');
    bague(e, -101, 4, 5, 'sunGold');
    pommeau(e, 47, 'griffe', 'sunGold', 'fire', 1);
  }),
  hallebarde_astrale: hast(-176, '#CFE0FF', (e) => {
    manche(e, -126, 44, 3.1, 'fer', '#2A2F5E', 'silver', '#1B1F40');
    lune(e, 15, -124, 180, 27, 'voidSteel', 0.42, 0.95);
    e.at(15, -124, 180, 1, 1, (g) => g.l('M-24 -10 C-27 -3 -27 4 -24 10', 2, 'gemB.l'));
    for (const [x, y, r] of [[33, -134, 2], [38, -124, 2.6], [34, -113, 2]] as const) etoile(e, x, y, r * 2, 'mithril', 4, 0.34);
    lame(e, [[-130, 4], [-142, 7], [-156, 4.4], [-177, 0]], 'mithril', { bord: 'gemB' });
    e.s('M-2 -132 L-16 -126 L-2 -116 Z', 'silver', { d: 1.6, rim: 1 });
    e.s('M-6 -134 L6 -134 L5 -112 L-5 -112 Z', 'silver', { d: 1.8, rim: 1.1 });
    gemme(e, 0, -123, 3.2, 5.4, 'gemB');
    runes(e, 0, -100, -64, 3, 0.62, 'gemB.l', 2);
    pommeau(e, 47, 'lune', 'silver', undefined, 0.9);
  }),

  /* ---------- faux ---------- */
  faux_ombre: lourde(-126, '#D8B4FE', (e) => {
    manche(e, -116, 38, 3.2, 'noueux', '#3B3048', 'darkiron', '#1E1A2C');
    faux(e, 'M4 -118 C-18 -132 -54 -128 -78 -98 C-56 -110 -32 -110 -12 -101 L4 -96 Z', 'M-4 -99 L-12 -101 C-32 -110 -56 -110 -78 -98 C-60 -116 -34 -118 -14 -108 L-2 -103 Z', 'voidSteel', '#C9A8F2');
    e.l('M-46 -115 L-40 -110 M-30 -119 L-26 -113', 1.1, '#8574B5.b');
    e.s('M-6 -120 L6 -120 L6 -94 L-6 -94 Z', 'darkiron', { d: 1.8, rim: 1.1 });
    crane(e, 0, -108, 0.84, 'bone', 'gemP.l');
    ruban(e, 3, -92, 28, 3, '#4B3B68', 100);
    pommeau(e, 40, 'pointe', 'darkiron');
  }, -108, 28),
  faux_cristal_brume: lourde(-132, '#BFEFFF', (e) => {
    manche(e, -116, 38, 3.2, 'fer', '#4C6E8E', 'silver', '#22405E');
    faux(e, 'M4 -116 L-14 -130 L-26 -122 L-44 -128 L-56 -114 L-82 -96 L-54 -102 L-34 -106 L-12 -100 L4 -94 Z', 'M4 -94 L-12 -100 L-34 -106 L-54 -102 L-82 -96 L-54 -108 L-34 -113 L-12 -107 L4 -101 Z', 'frostCrystal', 'white');
    e.l('M-14 -130 L-12 -107 M-26 -122 L-34 -113 M-44 -128 L-34 -113 M-56 -114 L-54 -108', 1, 'rgba(255,255,255,.85)');
    e.s('M-6 -118 L6 -118 L6 -92 L-6 -92 Z', 'silver', { d: 1.8, rim: 1.1 });
    flocon(e, 0, -105, 0.56, 'gemB.b');
    e.s('M6 -112 L20 -120 L14 -108 L22 -102 L6 -98 Z', 'ice', { d: 1.6, rim: 1, lw: 1.8 });
    pommeau(e, 40, 'gemme', 'silver', 'gemB');
  }, -106, 28),
  faux_sang: lourde(-130, '#FF9DA8', (e) => {
    manche(e, -116, 38, 3.3, 'os', 'boneDark', 'gold', '#6B1B22');
    faux(e, 'M5 -116 C-8 -134 -44 -136 -70 -112 C-80 -102 -84 -90 -84 -80 C-72 -98 -52 -108 -34 -106 C-20 -106 -8 -102 5 -94 Z', 'M5 -94 C-8 -102 -20 -106 -34 -106 C-52 -108 -72 -98 -84 -80 C-76 -104 -54 -116 -34 -114 C-18 -114 -6 -108 5 -102 Z', 'crimsonSteel', '#FFC2C8');
    e.l('M-10 -112 C-22 -120 -40 -122 -56 -112', 2.6, '#601418.b').l('M-10 -112 C-22 -120 -40 -122 -56 -112', 1.1, 'gemR.l');
    e.s('M8 -118 C16 -118 20 -110 16 -103 C13 -98 9 -96 8 -94 Z', 'gold', { d: 1.6, rim: 1 });
    e.s('M-7 -119 L7 -119 L7 -92 L-7 -92 Z', 'gold', { d: 2, rim: 1.2 });
    e.s('M0 -115 C6 -107 6 -99 0 -96 C-6 -99 -6 -107 0 -115 Z', 'gemR', { d: 1.4, rim: 1, lw: 1.5 });
    goutte(e, -81, -72, 1, 'gemR');
    goutte(e, -58, -92, 0.7, 'gemR');
    ruban(e, 3, -90, 24, 2.6, '#8F1D2C', 100);
    pommeau(e, 40, 'griffe', 'gold', 'gemR', 1.1);
  }, -108, 28),
  faux_cristal_eclipse: lourde(-136, '#FFE3A0', (e) => {
    manche(e, -116, 38, 3.3, 'torse', 'voidSteel', 'sunGold', '#1A1428');
    faux(e, 'M5 -118 L-6 -134 C-30 -140 -62 -132 -88 -96 C-66 -110 -40 -114 -24 -106 L5 -94 Z', 'M5 -94 L-24 -106 C-40 -114 -66 -110 -88 -96 C-68 -120 -38 -122 -22 -114 L5 -102 Z', '#2C2440', 'sunGold', 3.4);
    e.s('M4 -126 C16 -124 28 -112 30 -96 C22 -106 12 -108 4 -106 Z', 'sunGold', { d: 2, rim: 1.2, lw: 2 });
    soleil(e, 0, -107, 15, 'sunGold', 'gemY', 12);
    e.s(rond(0, -107, 8.4), 'obsidian', { d: 2, rim: 1.1, lw: 1.7 });
    e.l('M5.4 -112 C7.6 -108 7 -103 4.4 -100.6', 1.6, 'gemY.l');
    for (const [x, y] of [[-34, -120], [-50, -114], [-64, -107]] as const) etoile(e, x, y, 3.4, 'gemY', 4, 0.34);
    pommeau(e, 40, 'gemme', 'sunGold', 'gemP', 1.15);
  }, -110, 28),
  crocs_neant: lourde(-136, '#C9A2FF', (e) => {
    manche(e, -114, 38, 3.3, 'os', '#6E5C86', 'amethyst', '#1A1428');
    const dent = 'M4 -112 C-14 -124 -50 -122 -78 -84 C-54 -98 -30 -100 -8 -94 L4 -90 Z';
    faux(e, dent, 'M4 -90 L-8 -94 C-30 -100 -54 -98 -78 -84 C-56 -106 -30 -108 -10 -101 L4 -97 Z', 'obsidian', 'gemP', 3.2);
    e.s('M-2 -120 C-14 -138 -40 -146 -66 -130 C-46 -132 -26 -126 -12 -112 Z', 'obsidian', { d: 2.4, rim: 1.3, lw: 2.2, over: [ov('M-66 -130 C-46 -132 -26 -126 -12 -112 L-8 -116 C-22 -130 -44 -138 -66 -130 Z', 'l', 0.9, 'gemP')] });
    // gueule : œil et gencive
    e.s('M8 -124 C20 -120 22 -100 10 -88 L-10 -90 L-12 -118 Z', 'voidSteel', { d: 3, rim: 1.4, lw: 2.2 });
    e.s('M-4 -112 L8 -108 L-2 -104 Z', 'gemP', { d: 0.8, rim: 0.8, lw: 1.5 });
    e.l('M12 -116 L17 -119 M14 -108 L20 -109 M13 -99 L18 -97', 1.8, 'amethyst.b');
    goutte(e, -74, -78, 0.9, '#7BC043');
    goutte(e, -40, -92, 0.7, '#7BC043');
    ruban(e, 3, -86, 26, 2.8, '#5F3196', 102);
    pommeau(e, 40, 'griffe', 'amethyst', 'gemP', 1.1);
  }, -106, 28),
};
void clou; void corne; void eclair; void feuille; void flamme; void poly; void serpent;
