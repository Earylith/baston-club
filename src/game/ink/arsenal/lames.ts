// Lames : épées, sabres, rapières, dagues, tranchoirs, grandes épées.
import { aile, bague, clou, clous, crane, croc, eclair, eclairD, etoile, feuille, flamme, flocon, gemme, laurier, lune, ov, ovl, poly, rond, runes, serpent, soleil, trou } from '../forge';
import { garde, lame, poignee, pommeau } from '../weaponParts';
import { Dessin, goutte, lourde, main, paire, ruban, estoc } from './commun';

export const LAMES: Record<string, Dessin> = {
  /* ---------- couteaux et dagues ---------- */
  couteau: main(-56, '#E9EEF2', (e) => {
    lame(e, [[-10, 5], [-34, 5.6], [-45, 4.4, -0.6], [-57, 0.3, -3]], 'steel', { arete: 0.1, dents: [[-1, 4, 1.8, 0.12, 0.44]] });
    garde(e, 'bague', -10, 7.6, 'iron');
    poignee(e, -8, 11, 3.5, 'cuir', 'darkLeather', 'rope');
    pommeau(e, 13, 'ecrou', 'iron');
  }),
  dague_fer_fosse: main(-50, '#C9CED4', (e) => {
    lame(e, [[-6, 3.6], [-34, 3.2, 0.6], [-51, 0.2, -2]], 'darkiron', { arete: 0.2, dents: [[1, 3, 1.4, 0.3, 0.6]] });
    e.l('M-2 -14 L1 -18 M-1 -28 L2 -31', 0.9);
    poignee(e, -8, 12, 3.8, 'tissu', 'cloth');
    e.ll('M-4 -6 L4 -4 M-4 -2 L4 0', 1.2, 'rope.b');
  }),
  dague_nuit: main(-60, '#A9C4F2', (e) => {
    lame(e, [[-11, 3.4], [-26, 6.8], [-44, 4], [-61, 0]], 'voidSteel', { lisse: true, bord: 'cobalt', gorge: [0.1, 0.6, 1.4] });
    garde(e, 'lune', -10, 11, 'silver', 'gemB');
    poignee(e, -7, 11, 3.3, 'croise', '#23284A', 'silver');
    pommeau(e, 13, 'gemme', 'silver', 'gemB', 0.86);
  }),
  aiguilles_fiel: estoc(-72, '#C8F07A', (e) => {
    lame(e, [[-18, 3], [-40, 2], [-73, 0.2]], 'emeraldSteel', { gorge: [0, 0.6, 1] });
    e.s('M-4.4 -19 L4.4 -19 L4.4 -9 C4.4 -7 -4.4 -7 -4.4 -9 Z', '#CFE9D8', { d: 1.2, rim: 1, lw: 1.6 });
    e.s('M-3 -15 C-1 -16.4 1 -13.8 3 -15 L3 -9.6 L-3 -9.6 Z', '#7BC043', { d: 1, rim: 0.6, lw: 0.6, wo: 0 });
    garde(e, 'epines', -7, 10, 'darkiron', 'gemG');
    poignee(e, -4, 12, 3.2, 'ecailles', '#3E5B2A');
    pommeau(e, 14, 'pointe', 'darkiron', undefined, 0.8);
    goutte(e, 0.6, -66, 0.7, '#7BC043');
  }),
  dague_rituel: main(-70, '#F0A0A0', (e) => {
    lame(e, [[-12, 5.8], [-42, 5], [-71, 0]], 'darkiron', { onde: [2.2, 1.6], bord: 'crimsonSteel' });
    runes(e, 0, -24, -46, 3, 0.62, 'gemR.l');
    garde(e, 'cornes', -11, 17, 'bone');
    e.s(rond(0, -10.4, 4.6, 3.4), 'bone', { d: 1, lw: 1.4 }).s(rond(0, -10.4, 1.9, 2.8), 'gemR', { d: 0.6, lw: 1 });
    poignee(e, -6, 11, 3.3, 'os', 'boneDark');
    pommeau(e, 13, 'crane', 'bone', 'gemR', 0.9);
  }),
  dagues_venin: paire(-60, '#C8F07A', (e) => {
    lame(e, [[-10, 4.8], [-28, 5.8, 2], [-46, 3.6, 0], [-61, 0, -7]], '#8DBB57', { lisse: true, arete: 0.2, gorge: [0.08, 0.62, 1.5] });
    garde(e, 'basse', -9, 10, 'darkiron');
    poignee(e, -7, 11, 3.3, 'ecailles', '#3E5B2A');
    serpent(e, 'M-3 13 C-9 16 -8 22 -2 21 C4 20 4 14 0 12', 3.4, 'emeraldSteel', null);
    goutte(e, -5, -56, 0.8, '#7BC043');
  }),
  dards_scorpion: paire(-76, '#F2B38A', (e) => {
    const S: [number, number, number, number][] = [[0, -16, 6.4, 0], [2.6, -27, 5.8, 14], [6, -37, 5.2, 16], [8, -47, 4.6, 2]];
    for (const [x, y, r, a] of S) e.at(x, y, a, 1, 1, (g) => g.s(`M${-r} -5 C${-r - 1.6} -1 ${-r - 1.4} 3 ${-r + 1} 6 L${r - 1} 6 C${r + 1.4} 3 ${r + 1.6} -1 ${r} -5 C${r * 0.5} -7 ${-r * 0.5} -7 ${-r} -5 Z`, 'crimsonSteel', { d: 1.8, rim: 1, lw: 1.7 }));
    e.s('M3.4 -52 C1 -60 -4 -66 -12 -76 C-2 -73 11 -66 13 -53 C11 -49 5 -49 3.4 -52 Z', 'obsidian', { d: 1.6, rim: 1.1 });
    goutte(e, -11, -71, 0.75, '#E9A13A');
    garde(e, 'griffes', -9, 10, 'crimsonSteel', 'gemY');
    poignee(e, -6, 11, 3.4, 'cuir', '#3A1C18', 'sunGold');
    pommeau(e, 13, 'pointe', 'crimsonSteel', undefined, 0.8);
  }),
  dagues_lune: paire(-68, '#D6EEFF', (e) => {
    e.at(4, -38, -58, 1, 1, (g) => {
      lune(g, 0, 0, 0, 29, 'mithril', 0.42, 0.92);
      g.l('M-25 -9 C-29 0 -28 8 -23 15 M-20 -17 C-22 -14 -23.6 -11 -24.4 -8', 1.1, 'rgba(255,255,255,.9)');
    });
    etoile(e, 2, -30, 5, 'silver', 4, 0.32);
    garde(e, 'volutes', -10, 9, 'silver', 'gemB');
    poignee(e, -7, 11, 3.3, 'fil', '#33406E', 'silver');
    pommeau(e, 13, 'lune', 'silver', undefined, 0.8);
  }),
  lames_doubles: paire(-80, '#FFC2CC', (e) => {
    lame(e, [[-11, 4.2], [-38, 6, 2.4], [-62, 5, 1], [-80, 0, -7]], 'steel', { lisse: true, arete: 0.25, gorge: [0.08, 0.6, 1.4] });
    garde(e, 'carree', -10, 8, 'darkiron');
    poignee(e, -6, 12, 3.3, 'croise', '#8E1F33', 'cloth');
    pommeau(e, 13, 'anneau', 'darkiron', undefined, 0.8);
    ruban(e, 0, 21, 16, 2.2, '#C22B45', 100);
  }),
  lames_crepuscule: paire(-86, '#F3C68A', (e) => {
    lame(e, [[-12, 4.4], [-34, 6.4, 2], [-58, 5.4, 2], [-86, 0, -9]], 'amethyst', { lisse: true, arete: 0.05, bord: 'sunGold' });
    e.s('M-3.6 -52 C-10 -56 -14 -62 -14 -70 C-9 -66 -4 -64 -1 -60 Z', 'amethyst', { d: 1.2, rim: 1, lw: 1.6 });
    garde(e, 'ailes', -10, 13, 'gold', 'gemP');
    poignee(e, -7, 11, 3.3, 'croise', '#3A2150', 'gold');
    pommeau(e, 13, 'griffe', 'gold', 'gemP', 0.9);
  }),
  lames_brise: paire(-74, '#D4F2EC', (e) => {
    const l = lame(e, [[-11, 3], [-34, 7.4, 1.6], [-54, 6, 0.6], [-75, 0, -8]], '#DDEBEA', { lisse: true, arete: -0.1, bord: '#A9D8D0' });
    let d = '';
    for (let i = 0; i < 6; i++) {
      const [x, y] = l.p(0.2 + i * 0.11, -0.1);
      const [a, b] = l.p(0.3 + i * 0.11, 1);
      d += `M${x} ${y} L${a} ${b} `;
    }
    e.l(d, 1.1);
    garde(e, 'bague', -10, 6, 'jade');
    poignee(e, -7, 11, 3.2, 'croise', '#2B6660', 'cloth');
    pommeau(e, 13, 'anneau', 'silver', undefined, 0.7);
    ruban(e, 0, 20, 20, 1.8, '#8FD3C8', 104);
  }),
  kriss_ames: main(-94, '#BFF5DC', (e) => {
    lame(e, [[-13, 6.6], [-56, 5.6], [-95, 0]], 'voidSteel', { onde: [4, 2.6], bord: 'jade' });
    runes(e, 0.6, -28, -64, 3, 0.7, '#B9FFE1', 1);
    garde(e, 'griffes', -11, 15, 'jade', 'gemG');
    for (const [x, y, s] of [[-9, -30, 0.3], [10, -44, 0.26], [-8, -60, 0.22]]) flamme(e, x, y, s, 'jade', 'mithril');
    poignee(e, -6, 12, 3.4, 'ecailles', '#20352F');
    pommeau(e, 14, 'crane', 'bone', 'gemG');
  }),
  katars_ombre: paire(-78, '#C9CED9', (e) => {
    lame(e, [[-15, 9.6], [-36, 7.4], [-60, 3.6], [-79, 0]], 'darkiron', { bord: 'steel', gorge: [0.04, 0.5, 2.6] });
    e.s('M-9.6 -17 L-6 -17 L-6 15 L-9.6 15 Z M6 -17 L9.6 -17 L9.6 15 L6 15 Z', 'steel', { d: 1.2, lw: 1.7 });
    for (const y of [-4, 5]) e.s(`M-6.4 ${y - 2} L6.4 ${y - 2} L6.4 ${y + 2} L-6.4 ${y + 2} Z`, '#4B2F6E', { d: 1, rim: 0.6, lw: 1.5 });
    garde(e, 'epines', -16, 12, 'darkiron', 'gemP');
    ruban(e, 8, 15, 14, 1.8, '#6B4A9C', 96);
  }),

  /* ---------- épées à une main ---------- */
  glaive_bronze_novice: main(-102, '#FFD8A8', (e) => {
    lame(e, [[-13, 6.2], [-32, 5.2], [-62, 9], [-84, 7.2], [-103, 0]], 'copper', { lisse: true });
    garde(e, 'carree', -10, 11, 'bronze');
    poignee(e, -7, 11, 3.6, 'bois', 'darkwood', 'brass');
    pommeau(e, 13, 'ecrou', 'bronze', undefined, 1.1);
  }),
  glaive_arene: main(-104, '#FFD8A8', (e) => {
    lame(e, [[-14, 8.6], [-76, 8], [-82, 8.8], [-104, 0]], 'steel', { gorge: [0.06, 0.6, 2.4] });
    e.s('M-13 -8 C-13 -16 13 -16 13 -8 Z', 'wood', { d: 2, rim: 1 });
    bague(e, -8, 3, 13, 'brass');
    poignee(e, -7, 9, 3.6, 'os', 'bone');
    e.s(rond(0, 15, 7), 'wood', { d: 2.4, rim: 1.1 });
    e.l('M-4 12.4 C-1 10.6 2 10.6 4.6 12.4', 1);
  }),
  glaive_pretoriens: main(-108, '#FFE1A6', (e) => {
    lame(e, [[-13, 8.4], [-20, 9.8], [-28, 7.8], [-80, 8.4], [-108, 0]], 'darkiron', { bord: 'steel', gorge: [0.12, 0.68, 2] });
    laurier(e, 0, -34, 9, 'gold', 4);
    garde(e, 'ailes', -10, 19, 'gold', 'gemR');
    poignee(e, -6, 11, 3.5, 'fil', '#3A2230', 'gold');
    pommeau(e, 13, 'couronne', 'gold', 'gemR');
  }),
  epee_large: main(-117, '#FFB48F', (e) => {
    lame(e, [[-13, 8.2], [-92, 6.8], [-117, 0]], 'steel', { gorge: [0.05, 0.64, 2.6] });
    garde(e, 'barre', -10.6, 16, 'brass');
    poignee(e, -7, 11, 3.5, 'cuir', '#7A3B2A', 'brass');
    pommeau(e, 13.4, 'rond', 'brass');
  }),
  spatha_centurion: main(-122, '#FFC9B0', (e) => {
    lame(e, [[-13, 6.8], [-104, 6], [-122, 0]], 'steel', { gorge: [0.04, 0.88, 3.4] });
    e.l('M-3 -24 L3 -24 M-3 -28 L3 -28 M0 -34 L-3 -40 L3 -40 Z M-3 -46 L3 -46', 1.1, 'brass.s');
    garde(e, 'relevee', -10, 14, 'brass', 'gemR');
    poignee(e, -5, 12, 3.4, 'cuir', '#8F2119', 'gold');
    pommeau(e, 14, 'fleur', 'brass', 'gemR');
  }),
  lame_consacree: main(-120, '#FFF1C4', (e) => {
    lame(e, [[-13, 7], [-20, 9.6], [-27, 6.8], [-98, 6.4], [-120, 0]], 'silver', { bord: 'gold' });
    e.ll('M0 -34 L0 -62 M-4.4 -42 L4.4 -42', 2, 'gold.b');
    garde(e, 'barre', -10, 20, 'gold');
    gemme(e, 0, -10, 3.4, 4.4, 'gemB');
    poignee(e, -6, 12, 3.4, 'cuir', 'cloth', 'gold');
    pommeau(e, 13, 'anneau', 'gold');
    ruban(e, 0, 21, 15, 2, 'white', 96);
  }),
  lame_aube: main(-128, '#FFEFA8', (e) => {
    lame(e, [[-14, 7], [-60, 7.4], [-100, 6], [-128, 0]], 'mithril', { flamme: [1.5, 4], bord: 'sunGold' });
    e.l('M0 -28 L0 -104', 1.6, 'sunGold.b');
    e.duo((h) => aile(h, 5, -14, -26, 0.62, 'white'));
    garde(e, 'soleil', -11, 20, 'sunGold', 'gemR');
    poignee(e, -4, 12, 3.4, 'fil', '#A33A2C', 'sunGold');
    pommeau(e, 14, 'couronne', 'sunGold', 'gemR');
  }),
  lame_givre: main(-126, '#BFEFFF', (e) => {
    lame(e, [[-13, 6.6], [-35, 9], [-40, 5.4], [-66, 10.4], [-71, 5.8], [-98, 9], [-126, 0]], 'ice', { bord: 'frostCrystal' });
    e.l('M-5 -40 L4 -52 M5.4 -71 L-4 -84 M-6 -66 L0 -72', 1, 'rgba(255,255,255,.9)');
    flocon(e, 0, -28, 0.55, 'white.b');
    garde(e, 'cristal', -10, 19, 'frostCrystal');
    poignee(e, -6, 11, 3.4, 'fil', '#2F5E86', 'silver');
    pommeau(e, 13, 'gemme', 'silver', 'gemB');
  }),
  lame_gravee: main(-108, '#BFD9FF', (e) => {
    lame(e, [[-13, 6.4], [-84, 6.6], [-96, 4.4, 1.6], [-108, 0, 4]], 'steel', { arete: 0.3 });
    runes(e, -1, -26, -78, 5, 0.8, 'gemB.l');
    garde(e, 'volutes', -10, 14, 'silver', 'gemB');
    poignee(e, -7, 11, 3.4, 'cuir', '#2F3E6E', 'silver');
    pommeau(e, 13, 'gemme', 'silver', 'gemB');
  }),
  relique_arene: main(-128, '#FFF3B0', (e) => {
    lame(e, [[-13, 6], [-24, 10], [-36, 5.6], [-72, 8.4], [-102, 5.4], [-128, 0]], 'sunGold', { bord: 'mithril' });
    eclair(e, 0, -58, 8, 1.15, 'gemB');
    laurier(e, 0, -15, 15, 'gold', 4);
    garde(e, 'relevee', -9, 13, 'gold', 'gemB');
    poignee(e, -4, 12, 3.4, 'fil', '#EDE6D8', 'gold');
    pommeau(e, 13, 'griffe', 'gold', 'gemB');
  }),

  /* ---------- pointes ---------- */
  rapiere_arene: estoc(-130, '#E9EEF2', (e) => {
    lame(e, [[-13, 2.8], [-116, 1.8], [-130, 0]], 'steel', { gorge: [0.02, 0.4, 1] });
    garde(e, 'coquille', -10, 13, 'steel');
    poignee(e, 0, 12, 3, 'fil', 'darkLeather', 'silver');
    pommeau(e, 14, 'rond', 'steel', undefined, 0.8);
  }),
  rapiere_maitre: estoc(-134, '#D8E6FF', (e) => {
    lame(e, [[-13, 3.8], [-30, 3.4], [-31, 2.6], [-120, 1.8], [-134, 0]], 'mithril', { gorge: [0.02, 0.5, 1] });
    garde(e, 'panier', -10, 12, 'gold', 'gemB');
    poignee(e, 0, 13, 3, 'fil', '#243B66', 'gold');
    pommeau(e, 15, 'couronne', 'gold', 'gemB', 0.86);
  }),
  estoc_royal: estoc(-146, '#FFD9DE', (e) => {
    lame(e, [[-15, 6], [-34, 5], [-130, 2], [-146, 0]], 'silver', { bord: 'mithril', gorge: [0.02, 0.8, 1.4] });
    garde(e, 'couronne', -11, 17, 'gold', 'gemR');
    e.l('M4 -6 C14 -4 14 12 2 14', 4.4, 'ink').l('M4 -6 C14 -4 14 12 2 14', 2.2, 'gold.b');
    poignee(e, -6, 13, 3.2, 'fil', '#6B1B32', 'gold');
    pommeau(e, 15, 'griffe', 'gold', 'gemR', 0.95);
  }),
  fleuret_aurore: estoc(-140, '#FFE0C8', (e) => {
    lame(e, [[-14, 2.8], [-128, 1.6], [-140, 0]], 'mithril', { bord: 'sunGold' });
    e.at(0, -8, 0, 1, 1, (g) => {
      const n = 7;
      for (let i = 0; i < n; i++) g.at(0, 0, -72 + (144 * i) / (n - 1), 1, 1, (h) => h.s(i % 2 ? 'M-2 -9 L0 -20 L2 -9 Z' : 'M-2.6 -9 L0 -26 L2.6 -9 Z', 'sunGold', { d: 1, rim: 0.8, lw: 1.4 }));
      g.s('M-13 1 C-13 -14 13 -14 13 1 C8 3.6 -8 3.6 -13 1 Z', 'roseGold', { d: 2, rim: 1.2 });
      gemme(g, 0, -4.4, 3, 3.6, 'gemR');
    });
    poignee(e, -4, 12, 3, 'fil', '#9C3E4C', 'sunGold');
    pommeau(e, 14, 'gemme', 'sunGold', 'gemR', 0.86);
    ruban(e, 0, 17, 24, 2.2, '#F0A3AE', 104);
    ruban(e, 0, 17, 18, 1.8, '#F6D28A', 84, 2);
  }),
  aiguille_vent: estoc(-128, '#D2F0EA', (e) => {
    lame(e, [[-13, 3.8], [-108, 2.9], [-128, 0]], 'silver', { bord: '#BFE3DC' });
    e.s('M-10 -9 C-13 -13 -7 -17 -4 -13.4 C-2 -17.6 2 -17.6 4 -13.4 C7 -17 13 -13 10 -9 C6 -6.6 -6 -6.6 -10 -9 Z', 'jade', { d: 1.6, rim: 1 });
    poignee(e, -7, 12, 3, 'croise', '#245A55', 'silver');
    pommeau(e, 13, 'anneau', 'jade', undefined, 0.8);
    ruban(e, 0, 21, 34, 2.4, '#4FB3A6', 104);
    ruban(e, 1, 21, 27, 1.8, '#D9F2EC', 88, 1.4);
  }),

  /* ---------- lames courbes ---------- */
  cimeterre_sable: main(-116, '#FFE1A6', (e) => {
    lame(e, [[-12, 5], [-44, 6.4, 1.6], [-76, 9.6, 0], [-98, 7.6, -6], [-117, 0, -17]], 'steel', { lisse: true, arete: 0.2, gorge: [0.08, 0.7, 1.6] });
    garde(e, 'basse', -10, 14, 'sunGold');
    poignee(e, -7, 11, 3.4, 'cuir', '#8A4B22', 'sunGold');
    pommeau(e, 13, 'queue', 'sunGold');
  }),
  cimeterre_gladiateur: main(-112, '#FFE1A6', (e) => {
    lame(e, [[-12, 5], [-46, 6, 1], [-80, 11.6, 3], [-98, 10, 0], [-113, 0, -13]], 'steel', { lisse: true, arete: 0.3, dents: [[-1, 2, 3.4, 0.7, 0.86]] });
    e.l('M-3 -18 C-1 -40 -2 -56 -4 -72', 2, 'sunGold.b');
    trou(e, rond(3, -84, 3.2));
    e.l(rond(3, -84, 3.6), 1.3, 'sunGold.b');
    garde(e, 'carree', -10, 11, 'sunGold');
    e.l('M8 -8 C15 -2 12 12 2 14', 4.4, 'ink').l('M8 -8 C15 -2 12 12 2 14', 2.2, 'sunGold.b');
    poignee(e, -6, 11, 3.4, 'tissu', '#C9A46A');
    pommeau(e, 13, 'ecrou', 'sunGold');
  }),
  cimeterre_nuit: main(-120, '#B9C6F0', (e) => {
    lame(e, [[-12, 5], [-50, 6.4, 2], [-84, 8.6, 0], [-104, 6, -7], [-121, 0, -18]], 'voidSteel', { lisse: true, arete: 0.25, bord: 'silver' });
    for (const [x, y, r] of [[-1, -40, 4.4], [-0.6, -56, 5], [-1.6, -73, 4.4]]) lune(e, x, y, 180, r, 'silver', 0.5);
    garde(e, 'lune', -9, 14, 'silver', 'gemB');
    poignee(e, -6, 12, 3.4, 'croise', '#2A2440', 'silver');
    pommeau(e, 13, 'lune', 'silver');
  }),
  katana: { fam: 'blade', twoHand: true, grip2: 20, tip: -124, mid: -58, slash: '#FFE1A6', g(e) {
    lame(e, [[-13, 4.8], [-56, 4.6, 1.8], [-98, 4.2, -1], [-124, 0, -10]], 'steel', { lisse: true, arete: -0.1 });
    e.l('M2.6 -18 C1 -24 4 -28 2.6 -34 C1.4 -40 5 -44 3.4 -50 C2 -56 5 -60 3.4 -66 C2 -72 4.4 -76 2.6 -82 C1.4 -88 2.4 -92 0.6 -98', 1.1, 'rgba(255,255,255,.95)');
    garde(e, 'disque', -11, 9.6, 'darkiron');
    e.l('M-5 -11 L-3 -11 M5 -11 L3 -11', 1.4, 'gold.b');
    poignee(e, -8, 29, 3.4, 'croise', '#1F4A66', 'cloth');
    pommeau(e, 31, 'ecrou', 'darkiron', undefined, 0.84);
  } },
  sabre_eclipse: { fam: 'blade', twoHand: true, grip2: 20, tip: -128, mid: -58, slash: '#D2B4FF', g(e) {
    lame(e, [[-13, 5], [-60, 5.2, 2.4], [-102, 4.4, -1], [-128, 0, -12]], 'obsidian', { lisse: true, arete: 0.3, bord: 'amethyst' });
    e.at(-1, -18, 0, 1, 1, (g) => lune(g, 0, 0, 90, 9, 'gold', 0.5));
    garde(e, 'disque', -10, 10.4, 'gold');
    poignee(e, -7, 29, 3.4, 'croise', '#2C1A3D', 'gemP');
    pommeau(e, 31, 'gemme', 'gold', 'gemP', 0.86);
    ruban(e, 0, 34, 16, 2, 'gemP', 100);
  } },
  wakizashi_sang: { fam: 'blade', twoHand: true, grip2: 20, tip: -102, mid: -50, slash: '#FF9DA8', g(e) {
    const l = lame(e, [[-13, 5.4], [-44, 6, 1.6], [-80, 5.2, 0], [-103, 0, -9]], 'darkiron', { lisse: true, arete: 0.1, bord: 'crimsonSteel' });
    e.l(poly([l.p(0.06, -0.3), l.p(0.4, -0.3), l.p(0.7, -0.3)], false), 1.7, 'gemR.b');
    goutte(e, 6, -40, 0.8, 'gemR');
    goutte(e, 6.6, -62, 0.6, 'gemR');
    garde(e, 'carree', -10, 8.6, 'darkiron');
    poignee(e, -6, 26, 3.4, 'croise', '#1E1518', 'gemR');
    pommeau(e, 28, 'ecrou', 'crimsonSteel', undefined, 0.9);
  } },
  sabre_zephyr: main(-122, '#CFF3F0', (e) => {
    lame(e, [[-12, 5], [-56, 8.8, 2], [-94, 11, 1], [-108, 8, -5], [-122, 0, -16]], 'mithril', { lisse: true, arete: 0.35, bord: 'silver' });
    e.l('M-2 -34 C6 -36 6 -44 0 -44 C-4 -44 -4 -39 -0.6 -39 M-2 -58 C8 -60 8 -70 0 -70 C-5 -70 -5 -64 -0.6 -64 M-2 -84 C7 -86 7 -95 0 -95 C-4 -95 -4 -90 -0.6 -90', 1.7, 'jade.b');
    for (const y of [-52, -66, -80]) e.l(rond(-9.4, y, 3.6), 4, 'ink').l(rond(-9.4, y, 3.6), 1.8, 'gold.b');
    garde(e, 'disque', -10, 10, 'gold');
    poignee(e, -7, 12, 3.4, 'croise', '#23625E', 'gold');
    pommeau(e, 13, 'anneau', 'gold');
    ruban(e, 0, 23, 34, 2.8, '#4FB3A6', 102);
    ruban(e, 1, 23, 26, 2, '#F2E3B4', 86, 1.7);
  }),

  /* ---------- tranchoirs ---------- */
  couperet: main(-82, '#E9EEF2', (e) => {
    e.s('M-4.4 -11 L-4.4 -20 L-8 -23 L-8.4 -78 L16 -82 C18 -62 18 -44 17 -27 L6 -21 L4.4 -11 Z', 'steel', { d: 3, rim: 1.3, over: [ov('M10 -82 L18 -83 L18 -26 L10 -23 Z', 'l', 0.8), ovl('M10 -81 L10 -24', 0.8, 's', 0.8)] });
    trou(e, rond(3, -72, 3.4));
    e.l('M-4 -34 L2 -38 M-3 -52 L1 -54', 0.9);
    garde(e, 'bague', -11, 6, 'iron');
    poignee(e, -9, 13, 3.8, 'bois', 'darkwood', 'brass');
  }),
  hachoir_abattoir: main(-106, '#F2C6C0', (e) => {
    e.s('M-4.6 -12 L-5.4 -26 L-10 -31 L-11 -90 C-2 -94 10 -96 21 -107 C18 -92 21 -80 20 -66 C19 -54 19 -42 18 -30 L6.4 -23 L4.6 -12 Z', 'iron', { d: 3.4, rim: 1.4, over: [ov('M11 -100 L22 -108 L21 -28 L11 -24 Z', 'l', 0.7), ovl('M11 -97 L11 -25', 0.8, 's', 0.8), ov('M14 -60 C10 -56 12 -50 8 -46 C12 -42 9 -36 13 -30 L22 -30 L22 -62 Z', 'b', 0.75, 'crimsonSteel')] });
    trou(e, rond(-3, -80, 3.4));
    trou(e, rond(-3, -66, 2.6));
    clous(e, [[-4, -36], [2, -34]], 1.5, 'darkiron');
    garde(e, 'bague', -12, 6.6, 'darkiron');
    poignee(e, -9, 14, 3.9, 'tissu', '#C9B79A');
    e.ll('M0 14 C-4 20 4 24 0 30', 1.6, 'iron.b');
  }),
  tranchoir_noir: main(-122, '#F0A7A0', (e) => {
    lame(e, [[-13, 6], [-26, 8, 1], [-34, 12.4, 3], [-104, 14, 3], [-114, 10, 0], [-124, 0, -8]], 'obsidian', { arete: 0.45, bord: 'crimsonSteel', dents: [[-1, 7, 4.4, 0.2, 0.84]] });
    trou(e, 'M0 -44 L5 -50 L5 -66 L0 -60 Z M0 -72 L5 -78 L5 -94 L0 -88 Z');
    garde(e, 'epines', -10, 14, 'darkiron', 'gemR');
    poignee(e, -6, 13, 3.8, 'cuir', '#2A1418', 'darkiron');
    pommeau(e, 15, 'pointe', 'darkiron');
  }),
  lame_dernier_souffle: main(-130, '#FFB0B0', (e) => {
    lame(e, [[-14, 8], [-30, 7.4], [-112, 10.6], [-124, 10], [-131, 5]], 'obsidian', { bord: 'silver', gorge: [0.06, 0.5, 3] });
    runes(e, 0, -76, -98, 3, 0.8, 'gemR.b', 2);
    for (const x of [-4, 0, 4]) trou(e, rond(x, -120, 1.5));
    garde(e, 'crane', -11, 18, 'darkiron', 'gemR');
    poignee(e, -4, 13, 3.6, 'cuir', '#2A1418', 'gemR');
    pommeau(e, 15, 'lune', 'darkiron', undefined, 1.1);
    ruban(e, -3, 24, 20, 2.4, '#7E1620', 100);
  }),

  /* ---------- grandes épées ---------- */
  espadon: lourde(-154, '#E2C6FF', (e) => {
    lame(e, [[-16, 6.4], [-30, 6.4], [-33, 13], [-40, 8.8], [-132, 8.2], [-154, 0]], 'steel', { gorge: [0.2, 0.36, 2] });
    runes(e, 0, -62, -118, 5, 1.05, 'gemP.b');
    garde(e, 'barre', -13, 24, 'iron');
    poignee(e, -9, 26, 3.6, 'cuir', '#3E2A55', 'silver');
    pommeau(e, 30, 'griffe', 'iron', 'gemP');
  }, -70, 20),
  espadon_volcan: lourde(-154, '#FFB070', (e) => {
    lame(e, [[-16, 8], [-40, 11], [-128, 9.6], [-154, 0]], 'obsidian', { arete: 0, dents: [[1, 5, 4, 0.18, 0.8], [-1, 4, 4, 0.24, 0.76]] });
    e.l('M0 -22 L-3 -38 L3 -52 L-2 -70 L4 -86 L-1 -104 L1 -128 M-3 -38 L-7 -46 M3 -52 L7 -60 M4 -86 L8 -94 M-2 -70 L-6 -78', 3.6, 'fire.s').l('M0 -22 L-3 -38 L3 -52 L-2 -70 L4 -86 L-1 -104 L1 -128 M-3 -38 L-7 -46 M3 -52 L7 -60 M4 -86 L8 -94 M-2 -70 L-6 -78', 1.8, 'fire.l');
    garde(e, 'griffes', -11, 23, 'darkiron', 'fire');
    e.duo((h) => flamme(h, 9, -16, 0.42));
    poignee(e, -7, 26, 3.7, 'cuir', '#4A1F16', 'fire');
    pommeau(e, 29, 'gemme', 'darkiron', 'fire', 1.1);
  }, -70, 20),
  glaive_solaire: lourde(-154, '#FFF0A8', (e) => {
    lame(e, [[-16, 7.6], [-52, 7.4], [-104, 13], [-132, 9], [-155, 0]], 'sunGold', { lisse: true, bord: 'mithril' });
    e.l('M0 -44 L0 -140', 1.8, 'gemY.l');
    soleil(e, 0, -100, 10, 'gold', 'gemR', 10);
    garde(e, 'soleil', -12, 27, 'gold', 'gemR');
    poignee(e, -3, 26, 3.6, 'fil', '#8A2F1E', 'gold');
    pommeau(e, 29, 'couronne', 'gold', 'gemR', 1.1);
  }, -70, 20),
  lame_immortel: lourde(-158, '#F4FAFF', (e) => {
    lame(e, [[-16, 9], [-110, 10], [-130, 14], [-158, 0]], 'mithril', { bord: 'gold' });
    e.l('M-3.4 -30 L-3.4 -112 M3.4 -30 L3.4 -112', 1.8, 'rgba(42,24,16,.42)');
    gemme(e, 0, -126, 4.4, 7, 'gemB');
    laurier(e, 0, -30, 13, 'gold', 5);
    garde(e, 'ailes', -12, 29, 'gold', 'gemB');
    poignee(e, -6, 26, 3.6, 'fil', 'white', 'gold');
    pommeau(e, 29, 'couronne', 'gold', 'gemB', 1.15);
  }, -72, 20),
  lame_runique_rempart: lourde(-150, '#A9DCFF', (e) => {
    lame(e, [[-16, 9], [-24, 16], [-108, 15], [-150, 0]], 'steel', { gorge: [0.08, 0.2, 2] });
    e.s('M-9 -40 L9 -40 L8.4 -104 L0 -116 L-8.4 -104 Z', 'cobalt', { d: 2, rim: 1.2, lw: 1.6 });
    runes(e, 0, -52, -100, 4, 1.15, 'mithril.l', 1);
    clous(e, [[-11, -32], [11, -32], [-11, -104], [11, -104]], 1.8, 'gold');
    garde(e, 'carree', -11, 21, 'cobalt');
    poignee(e, -7, 26, 3.7, 'cuir', '#1E2F55', 'gold');
    pommeau(e, 30, 'gemme', 'gold', 'gemB', 1.15);
  }, -72, 20),
  lame_runique_fureur: lourde(-158, '#CFF1FF', (e) => {
    lame(e, [[-18, 8], [-44, 9.4], [-50, 6.6], [-92, 9], [-99, 6.4], [-132, 8], [-158, 0]], 'frostCrystal', { bord: 'ice' });
    e.l('M-4 -34 L3 -50 L-2 -64 M4 -80 L-3 -98 L2 -112', 1.2, 'rgba(255,255,255,.95)');
    e.duo((h) => {
      h.s('M0 -9 L22 -25 L25 -21 L3 -5 Z', 'darkiron', { d: 1.6, rim: 1 });
      for (const [x, y] of [[27, -27], [31, -22], [27, -18], [23, -23]]) h.s(rond(x, y, 3), 'silver', { d: 1, rim: 0.8, lw: 1.4 });
    });
    e.s('M-6 -4 L-7 -15 L0 -21 L7 -15 L6 -4 Z', 'darkiron', { d: 1.6, rim: 1 });
    flocon(e, 0, -11, 0.5, 'ice.l');
    poignee(e, -4, 28, 3.6, 'cuir', '#6E4A30', 'rope');
    pommeau(e, 31, 'rond', 'silver', undefined, 1.1);
  }, -72, 20),
  glaive_immortel_olympe: lourde(-160, '#FFF6CE', (e) => {
    lame(e, [[-16, 8], [-30, 12], [-44, 8], [-118, 10], [-140, 8], [-146, 6]], 'silver', { bord: 'sunGold' });
    e.s('M-6.4 -144 L-9 -166 L0 -152 L9 -166 L6.4 -144 Z', 'sunGold', { d: 1.8, rim: 1.2 });
    e.at(0, -92, 0, 1, 1, (g) => { eclair(g, 0, 0, 4, 1.5, 'gemB'); });
    runes(e, 0, -50, -62, 2, 0.95, 'sunGold.b');
    garde(e, 'couronne', -11, 25, 'sunGold', 'gemB');
    poignee(e, -6, 26, 3.6, 'fil', '#34589C', 'sunGold');
    pommeau(e, 29, 'griffe', 'sunGold', 'gemB', 1.15);
  }, -74, 20),
  lame_ragnarok: lourde(-160, '#FF9C86', (e) => {
    lame(e, [[-18, 9], [-60, 10], [-120, 8.4], [-160, 0]], 'crimsonSteel', { flamme: [3, 5.5], arete: 0 });
    lame(e, [[-20, 3.4], [-120, 2.8], [-142, 0]], 'obsidian', { flamme: [1, 5.5], fil: false, d: 1 });
    runes(e, 0, -46, -104, 4, 0.8, 'fire.l', 3);
    garde(e, 'cornes', -13, 33, 'obsidian');
    crane(e, 0, -13, 0.95, 'bone', 'fire.b');
    poignee(e, -2, 26, 3.7, 'cuir', '#3A1214', 'sunGold');
    pommeau(e, 29, 'pointe', 'obsidian', undefined, 1.15);
  }, -74, 20),
  espadon_sortilege: lourde(-154, '#D9C6FF', (e) => {
    e.duo((h) => {
      h.s('M3 -24 L11 -30 L12.6 -112 L4 -152 L3.4 -112 Z', 'silver', { d: 2.2, rim: 1.2, over: [ov('M8 -28 L12.6 -30 L12.6 -112 L4 -152 L8 -112 Z', 'l', 0.7)] });
    });
    e.s('M0 -26 L2.4 -44 L1.6 -110 L0 -138 L-1.6 -110 L-2.4 -44 Z', 'gemP', { d: 0.8, rim: 0.8, lw: 1.2 });
    for (const y of [-52, -78, -102]) gemme(e, 0, y, 3.4, 6, 'amethyst');
    e.s('M-13 -24 L0 -31 L13 -24 L8 -15 L-8 -15 Z', 'gold', { d: 1.6, rim: 1 });
    garde(e, 'volutes', -12, 23, 'gold', 'gemP');
    poignee(e, -7, 26, 3.6, 'fil', '#3B2A66', 'gold');
    pommeau(e, 29, 'griffe', 'gold', 'gemP', 1.1);
  }, -70, 20),
};
void eclairD; void croc; void feuille; void clou;
