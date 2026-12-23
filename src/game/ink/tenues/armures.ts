// Les armures : une composition propre à chaque pièce, dans les matières de son ensemble
// (M matière, T garniture, A accent, C cuir ou étoffe, F fourrure ou parement).
import { aile, chaine, clou, corne, crane, croc, eclair, Etabli, etoile, feuille, gemme, n1, ov, ovl, plume, poly, Pt, rond, runes, serpent, soleil } from '../forge';
import { bordure, boutons, broche, Bas, capucheBasse, chevrons, colDroit, corps, cotes, crocs, croisee, cuir, echarpe, ecailles, emmanchures, encolure, etoffe, fissures, fourrure, galon, gorgerin, harnais, lacets, lamelles, mailles, Manche, matelasse, musclee, plastron, pointe, revers, rivets, sangle, segments } from './buste';
import { BUSTE, propre } from './commun';
import { cordon, sigle, ton } from './sigles';
import type { Pal } from '../forge';

export interface Armure {
  g: (e: Etabli) => void;
  /** forme, matière, bord */
  manche?: [Manche, string, string];
  bas?: [Bas, string, string];
  /** ceinture de la vignette : matière, boucle, forme */
  cein?: [string, string, ('boucle' | 'disque' | 'noeud' | 'corde' | 'plaque')?];
  /** se porte à même la peau */
  peau?: boolean;
  cape?: [string, string | null];
  /** jambières de métal assorties */
  metal?: boolean;
  /** ce qui dépasse derrière le buste (ailes, cornes, auréole) */
  dos?: (e: Etabli) => void;
  pal?: Pal;
}
const D = (e: Etabli, d: string, m: string, o = {}) => e.s(d, m, { d: 2.4, rim: 1.2, lw: 1.9, wo: 0.9, ...o });

export const ARMURES: Record<string, Armure> = {
  /* ---------- toutes classes ---------- */
  cuirasse_cloutee: {
    g: (e) => { cuir(e, 'M', { yoke: 'C' }); encolure(e, 'M'); rivets(e, [[-24, -56], [-14, -52], [14, -52], [24, -56], [-10, -36], [0, -34], [10, -36], [-10, -24], [0, -22], [10, -24], [-10, -13], [0, -12], [10, -13]], 2.1, 'T'); },
    manche: ['courte', 'M', 'C'], bas: ['pteruges', 'C', 'T'], cein: ['C', 'T'],
  },
  u_plastron_dernier_carre: {
    pal: propre('iron', 'brass', '#8A2A22', 'leather', 'rope'), metal: true,
    g: (e) => {
      plastron(e, 'M', 'T'); encolure(e, 'T'); emmanchures(e, 'T');
      e.at(-14, -46, 14, 1, 1, (g) => { D(g, 'M-8 -7 L8 -7 L8 7 L-8 7 Z', ton('M', 1.15), { d: 1.6 }); rivets(g, [[-5.4, -4.4], [5.4, -4.4], [-5.4, 4.4], [5.4, 4.4]], 1.3, 'T'); });
      e.l('M4 -20 L22 -8 M-24 -24 L-8 -12 M-4 -58 L6 -48', 3.4, 'ink').l('M4.8 -20.8 L22.6 -9 M-23.4 -25 L-7.4 -13 M-3.4 -59 L6.6 -49', 1, 'M.l');
      e.at(15, -42, 38, 1, 1, (g) => { cordon(g, 'M0 0 L0 -20', 2.4, 'wood'); D(g, 'M0 -13 L-5 -18 L-5 -26 L0 -21 L5 -26 L5 -18 Z', 'A', { d: 1, lw: 1.5 }); });
    },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T'],
  },
  u_cuirasse_vide: {
    pal: propre('obsidian', 'amethyst', 'gemP', '#1A1428', 'bone'), metal: true, cape: ['C', 'T'],
    g: (e) => {
      chevrons(e, 'M', null, 4); emmanchures(e, 'T');
      e.s('M0 -58 L7 -52 L15 -52 L15 -42 L20 -34 L13 -28 L12 -18 L3 -19 L-4 -13 L-9 -20 L-17 -21 L-15 -31 L-20 -38 L-13 -44 L-12 -53 L-5 -52 Z', 'T', { d: 1.8, rim: 1.2, lw: 2 });
      e.s('M0 -52 C10 -50 14 -42 13 -34 C12 -24 5 -19 -1 -19 C-9 -20 -13 -27 -13 -35 C-13 -44 -8 -51 0 -52 Z', '#0B0812', { d: 0, lw: 1.6, wo: 0 });
      e.l('M0 -35 C4 -36 5 -31 1 -29.6 C-5 -28 -8 -33 -7 -38 C-5 -46 5 -47 9 -40 C12 -32 8 -24 1 -23', 2.6, 'T.b').l('M0 -35 C4 -36 5 -31 1 -29.6 C-5 -28 -8 -33 -7 -38 C-5 -46 5 -47 9 -40', 0.9, 'T.l');
      e.l('M0 -35 L0.1 -35', 5, 'A.l');
    },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  /* ---------- gladiateur ---------- */
  brigandine_fer: {
    g: (e) => {
      corps(e, 'M', [ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z', 's', 0.55)]);
      e.l('M-20 -64 C-22 -40 -20 -20 -18 4 M20 -64 C22 -40 20 -20 18 4 M-10 -60 L-10 4 M10 -60 L10 4', 1.2);
      rivets(e, [-15, 15].flatMap((x): Pt[] => [-54, -45, -36, -27, -18, -9].flatMap((y): Pt[] => [[x - 2.4, y], [x + 2.4, y]])).concat([-26, 26].flatMap((x): Pt[] => [-48, -39, -30].map((y): Pt => [x, y]))), 1.4, 'T');
      for (const y of [-52, -38, -24]) { D(e, `M-9 ${y - 3.4} L9 ${y - 3.4} L9 ${y + 3.4} L-9 ${y + 3.4} Z`, 'C', { d: 1.2, lw: 1.7 }); e.s(`M-3 ${y - 4.2} L3 ${y - 4.2} L3 ${y + 4.2} L-3 ${y + 4.2} Z M-1 ${y - 2} L-1 ${y + 2} L1.2 ${y + 2} L1.2 ${y - 2} Z`, 'T', { d: 0.8, rim: 0.8, lw: 1.4, wo: 0.4, rule: 'evenodd' }); }
      encolure(e, 'C'); emmanchures(e, 'C');
    },
    manche: ['mailles', 'F', 'C'], bas: ['basque', 'M', 'T'], cein: ['C', 'T'],
  },
  cotte_argent: {
    g: (e) => {
      mailles(e, 'M'); D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L20 -64 C15 -50 6 -44 0 -43 C-6 -44 -15 -50 -20 -64 Z', 'T'); e.l('M-16 -62 C-11 -51 -5 -47.6 0 -47 C5 -47.6 11 -51 16 -62', 1, 'soft'); lacets(e, 'cloth', -57, -48);
      emmanchures(e, 'T');
    },
    manche: ['mailles', 'M', 'T'], bas: ['mailles', 'M', 'T'], cein: ['T', 'iron'],
  },
  carapace_obsidienne: {
    metal: true, cape: ['C', 'T'],
    dos: (e) => e.duo((g) => { pointe(g, 27, -60, 30, 9, 15, 'M'); pointe(g, 33, -52, 58, 8, 13, 'M'); }),
    g: (e) => { chevrons(e, 'M', 'T', 5); gorgerin(e, 'M'); gemme(e, 0, -40, 5.4, 8.4, 'A'); },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  glad_armor_v1_com: {
    metal: true,
    g: (e) => {
      plastron(e, 'M', null);
      e.l('M-20 -46 C-17 -48 -14 -47 -13 -44 M12 -30 C15 -32 18 -31 19 -28 M-8 -50 C-6 -51 -4 -50 -3 -48 M16 -48 C18 -50 21 -49 22 -46 M-18 -12 C-15 -14 -12 -13 -11 -10', 1.6).l('M-19 -44.6 C-17 -46 -15 -45.6 -14.4 -43.4 M13 -28.6 C15 -30 17 -29.6 17.8 -27.6', 0.8, 'M.l');
      e.at(13, -45, -9, 1, 1, (g) => { D(g, 'M-8 -7 L8 -6 L7 7 L-8 6 Z', 'T', { d: 1.6 }); rivets(g, [[-5, -4], [5, -3.4], [-5, 3.4], [4.4, 4]], 1.3, 'M'); });
      e.duo((g) => { D(g, 'M12 -68 L21 -65.6 L22 -50 L14 -49 Z', 'C', { d: 1.6 }); clou(g, 18, -53, 1.8, 'T'); });
      rivets(e, [[-24, -2], [-12, 1], [0, 2], [12, 1], [24, -2]], 1.6, 'T');
    },
    manche: ['courte', 'F', 'C'], bas: ['pteruges', 'C', 'T'], cein: ['C', 'T'],
  },
  lorica_gladiateur: {
    metal: true,
    g: (e) => { segments(e, 'M', 'T', 4); echarpe(e, 'A'); },
    manche: ['courte', 'A', 'T'], bas: ['pteruges', 'C', 'T'], cein: ['C', 'T', 'disque'],
  },
  glad_armor_v2_unc: {
    metal: true,
    g: (e) => {
      corps(e, 'A', [ov('M0 -70 L40 -70 L40 10 L0 10 Z', 'b', 1, 'F'), ov('M0 -70 L40 -70 L40 -30 L22 -30 C18 -14 16 0 16 10 L0 10 Z', 'l', 0.35, 'F'), ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z', 's', 0.6)]);
      e.l('M0 -60 L0 4', 1.5).l('M-19 -34 C-17 -22 -17 -8 -18 4 M19 -34 C17 -22 17 -8 18 4', 1.2);
      e.at(0, -34, 0, 1.5, 1.5, (g) => g.s('M-10 -12 L10 -12 L10 -1 C10 7 4 11 0 13 C-4 11 -10 7 -10 -1 Z', 'T', { d: 1.8, rim: 1, lw: 1.9, wo: 0.8 }));
      sigle(e, 'croix', 0, -35, 0.94, 'A');
      gorgerin(e, 'M', 'T');
    },
    manche: ['mailles', 'M', 'T'], bas: ['tabard', 'A', 'T'], cein: ['leather', 'T'],
  },
  armure_pantheon: {
    metal: true, cape: ['T', 'M'],
    g: (e) => { musclee(e, 'M'); encolure(e, 'T'); emmanchures(e, 'T'); bordure(e, 'T'); soleil(e, 0, -40, 14, 'M', 'A', 12); },
    manche: ['lanieres', 'T', 'M'], bas: ['pteruges', 'T', 'M'], cein: ['A', 'M', 'disque'],
  },
  glad_armor_v3_rar: {
    metal: true, cape: ['C', 'T'],
    g: (e) => {
      corps(e, 'M', [ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z', 's', 0.6)]);
      e.duo((g) => {
        D(g, 'M2 -14 C10 -22 22 -28 32 -28 L28 -14 C18 -14 8 -8 2 0 Z', 'M', { d: 2 });
        D(g, 'M2 -26 C12 -36 24 -42 34 -42 L31 -28 C20 -28 9 -20 2 -12 Z', 'M', { d: 2 });
        galon(g, 'M6 -60 C16 -60 24 -54 25 -46 C25 -41 19 -40 18 -44 C17.6 -46.4 20 -47 21 -45.6', 'T', 1.5);
      });
      D(e, 'M0 -63 C12 -54 15 -38 0 -12 C-15 -38 -12 -54 0 -63 Z', 'T', { d: 2.6, over: [ov('M0 -63 C-12 -54 -15 -38 0 -12 Z', 'l', 0.7)] });
      e.l('M0 -58 L0 -48 M0 -30 L0 -18', 1.3); gemme(e, 0, -39, 5, 8, 'A');
      encolure(e, 'T'); emmanchures(e, 'T');
    },
    manche: ['mailles', 'M', 'T'], bas: ['basque', 'C', 'T'], cein: ['T', 'A', 'plaque'],
  },
  armure_valkyrie: {
    metal: true, cape: ['C', 'T'],
    g: (e) => {
      musclee(e, 'M'); encolure(e, 'T'); emmanchures(e, 'T'); bordure(e, 'T');
      e.duo((g) => aile(g, 1, -33, -2, 0.78, 'F')); gemme(e, 0, -36, 5, 7, 'A');
    },
    manche: ['courte', 'C', 'T'], bas: ['pteruges', 'C', 'T'], cein: ['C', 'T', 'plaque'],
  },
  glad_armor_v4_epi: {
    metal: true, cape: ['T', 'M'],
    dos: (e) => e.duo((g) => aile(g, 21, -52, -4, 0.92, 'F')),
    g: (e) => {
      ecailles(e, 'M', { dx: 11, pointe: true, y0: -40 });
      D(e, 'M-34 -48 C-22 -36 -8 -36 0 -28 C8 -36 22 -36 34 -48 L36 -70 L-36 -70 Z', 'T', { clip: BUSTE, d: 3 });
      galon(e, 'M-32 -46 C-21 -35.6 -8 -35.6 0 -28 C8 -35.6 21 -35.6 32 -46', 'M'); encolure(e, 'M'); broche(e, 0, -46, 7, 'M', 'A');
    },
    manche: ['courte', 'C', 'T'], bas: ['pteruges', 'T', 'M'], cein: ['C', 'M', 'disque'],
  },
  glad_armor_v4b_epi: {
    metal: true, cape: ['C', 'T'],
    g: (e) => {
      plastron(e, 'M', 'T'); emmanchures(e, 'T');
      D(e, 'M-11 -64 L11 -64 L12 8 L-12 8 Z', 'C', { clip: BUSTE, d: 2 }); galon(e, 'M-9 -56 L-9.6 5 M9 -56 L9.6 5', 'T', 1.4);
      soleil(e, 0, -34, 13, 'T', 'A', 8); sigle(e, 'croix', 0, -34, 0.62, 'T'); gorgerin(e, 'M', 'T');
    },
    manche: ['mailles', 'steel', 'T'], bas: ['tassettes', 'M', 'T'], cein: ['T', 'T', 'plaque'],
  },
  glad_armor_t6: {
    metal: true, cape: ['C', 'M'],
    g: (e) => {
      segments(e, 'M', 'F', 4);
      D(e, 'M-35 -60 C-18 -54 8 -36 30 -8 L26 8 L8 8 C0 -14 -18 -34 -36 -42 Z', 'C', { clip: BUSTE, d: 3.4 });
      e.l('M-31 -53 C-14 -46 6 -28 20 -4 M-32 -47 C-16 -40 0 -22 12 2', 1.2); galon(e, 'M-31 -58.6 C-16 -53 9 -35 29 -9', 'M', 1.7);
      sigle(e, 'laurier', -15, -50, 0.8, 'M', 'A'); encolure(e, 'F');
    },
    manche: ['lanieres', 'F', 'M'], bas: ['pteruges', 'C', 'M'], cein: ['M', 'A', 'disque'],
  },
  glad_armor_v5_leg: {
    metal: true, cape: ['C', 'M'],
    g: (e) => {
      const r = Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 0.5) / 12) * Math.PI * 2;
        return poly([[0, -36], [Math.cos(a - 0.14) * 70, -36 + Math.sin(a - 0.14) * 70], [Math.cos(a + 0.14) * 70, -36 + Math.sin(a + 0.14) * 70]]);
      }).join(' ');
      corps(e, 'M', [ov(r, 'b', 1, 'C'), ovl(r, 1, 'b', 0.7, '#2A1810')]);
      soleil(e, 0, -36, 18, 'M', 'A', 12); encolure(e, 'T'); emmanchures(e, 'T'); bordure(e, 'T');
    },
    manche: ['lanieres', 'C', 'M'], bas: ['pteruges', 'T', 'M'], cein: ['C', 'M', 'disque'],
  },
  armure_olympe: {
    metal: true, cape: ['C', 'M'],
    g: (e) => {
      musclee(e, 'M'); emmanchures(e, 'T'); bordure(e, 'T');
      e.duo((g) => { for (const [x, y, a] of [[7, -30, 0], [17, -34, -22], [26, -43, -46]] as const) g.at(x, y, a, 1, 1, (h) => serpent(h, 'M0 -6 C4 -2 -4 2 0 8', 3.4, 'gemG', null)); });
      const d = 'M-34 -50 C-22 -40 -9 -32 0 -26 C9 -32 22 -40 34 -50 L37 -72 L-37 -72 Z';
      let w = '';
      for (let y = -66, k = 0; y < -26; y += 6, k++) for (let x = -36 + (k % 2 ? 4 : 0); x < 38; x += 8) w += `M${x - 4} ${y} C${x - 4} ${y + 6.6} ${x + 4} ${y + 6.6} ${x + 4} ${y} `;
      D(e, d, 'C', { clip: BUSTE, d: 2.4, over: [ovl(w, 2.6, 's', 0.9), ovl(w, 1.1, 'b', 0.8, '#2A1810')] });
      galon(e, 'M-32 -49 C-21 -40 -9 -32 0 -26.4 C9 -32 21 -40 32 -49', 'M', 1.8); encolure(e, 'M'); sigle(e, 'meduse', 0, -42, 0.86, 'M', 'gemG');
      eclair(e, -13, -14, 14, 0.62, 'A'); eclair(e, 13, -14, -14, 0.62, 'A');
    },
    manche: ['lanieres', 'T', 'M'], bas: ['pteruges', 'T', 'M'], cein: ['C', 'M', 'disque'],
  },
  /* ---------- berserker ---------- */
  bers_armor_t1: {
    peau: true,
    g: (e) => {
      harnais(e, 'M', 'T', false); fourrure(e, 'F');
      cordon(e, 'M-22 -44 C-14 -30 14 -30 22 -44', 1.6, 'C');
      for (const [x, y] of [[-17, -37.6], [-9, -33.6], [0, -32], [9, -33.6], [17, -37.6]] as Pt[]) { e.s(rond(x, y + 4, 4.6), 'T', { d: 1.2, rim: 0.9, lw: 1.6, wo: 0.6 }); e.l(`M${x - 1.4} ${y + 4} L${x + 1.4} ${y + 4}`, 1.4, 'soft'); }
    },
    bas: ['peau', 'F', 'C'], cein: ['C', 'T'],
  },
  bers_armor_v1_com: {
    peau: true,
    g: (e) => {
      sangle(e, 'C', null, 1, 8); sangle(e, 'C', null, -1, 8); fourrure(e, 'F');
      D(e, rond(0, -31, 14.6), 'M', { d: 3.4, rim: 1.6 }); e.s(rond(0, -31, 9.6), 'M', { d: 1.6, rim: 1, lw: 1.3, wo: 0 }); D(e, rond(0, -31, 4), 'M', { d: 1.4 });
      rivets(e, Array.from({ length: 8 }, (_, i): Pt => [Math.cos((i * Math.PI) / 4) * 12, -31 + Math.sin((i * Math.PI) / 4) * 12]), 1.1, 'M');
    },
    bas: ['peau', 'F', 'C'], cein: ['C', 'M', 'disque'],
  },
  harnais_berserker: {
    peau: true,
    g: (e) => {
      sangle(e, 'M', 'T', -1, 9);
      fourrure(e, 'F', true);
      e.duo((g) => { g.s('M34 -50 C28 -36 18 -26 5 -20 C0 -22 -2 -27 2 -31 C12 -36 19 -46 22 -56 Z', 'F', { d: 3.4, rim: 1.6, lw: 2, wo: 0.9 }); for (const [x, y, a] of [[4, -20, 40], [0, -23, 55], [-1.4, -27.4, 74]] as const) croc(g, x, y, a, 3.6, 8, 'A'); });
      e.l('M26 -46 L22 -40 M19 -40 L15 -34 M-26 -46 L-22 -40 M-19 -40 L-15 -34', 1.2);
    },
    bas: ['peau', 'F', 'C'], cein: ['C', 'T', 'disque'],
  },
  bers_armor_v2_unc: {
    metal: true,
    g: (e) => {
      cuir(e, 'C'); sangle(e, 'C', null, -1, 7);
      D(e, 'M2 -61 L-8 -67 L-20 -64 C-31 -58 -33 -48 -30 -36 C-22 -28 -10 -26 2 -28 Z', 'M', { d: 3.4, rim: 1.6 }); D(e, 'M1 -28 C-9 -25 -20 -27 -29 -33 L-27 -18 C-18 -13 -8 -12 1 -14 Z', 'M', { d: 3, rim: 1.4 });
      rivets(e, [[-26, -40], [-22, -23], [-3, -32], [-3, -18]], 1.6, 'T'); galon(e, 'M1.4 -60 L1 -14', 'T', 1.5);
      sigle(e, 'loup', -13, -45, 0.86, 'T', 'A'); fourrure(e, 'F');
    },
    bas: ['peau', 'F', 'C'], cein: ['C', 'T'],
  },
  bers_armor_t3: {
    peau: true,
    g: (e) => {
      e.duo((g) => D(g, 'M12 -68 L22 -65 L24 -40 L13 -40 Z', 'M', { clip: BUSTE }));
      D(e, 'M-33 -46 C-12 -40 12 -40 33 -46 L30 -22 C12 -16 -12 -16 -30 -22 Z', 'M', { d: 3.4, rim: 1.5, clip: BUSTE }); e.l('M-30 -42 C-12 -36.6 12 -36.6 30 -42 M-28 -25 C-12 -19.6 12 -19.6 28 -25', 1.1, 'soft');
      rivets(e, [[-25, -37], [-24, -29], [25, -37], [24, -29], [-18, -52], [18, -52]], 1.8, 'T');
      sigle(e, 'ours', 0, -30, 1.24, 'T', 'A'); fourrure(e, 'F');
      e.duo((g) => { for (const y of [-12, -5]) g.l(`M7 ${y} L20 ${y - 2}`, 4.4, 'ink').l(`M7 ${y} L20 ${y - 2}`, 2.4, 'C.b'); });
    },
    bas: ['peau', 'F', 'C'], cein: ['C', 'T', 'plaque'],
  },
  bers_armor_v3_rar: {
    metal: true,
    g: (e) => {
      cuir(e, 'C');
      D(e, 'M-20 -62 L20 -62 L24 -40 L-24 -40 Z', 'M', { clip: BUSTE, d: 3.2, rim: 1.5 }); D(e, 'M-26 -38 L26 -38 L24 -20 L-24 -20 Z', 'M', { clip: BUSTE, d: 3.2, rim: 1.5 }); D(e, 'M-25 -18 L25 -18 L24 8 L-24 8 Z', 'M', { clip: BUSTE, d: 3.2, rim: 1.5 });
      rivets(e, [[-20, -56], [20, -56], [-20, -45], [20, -45], [-21, -34], [21, -34], [-21, -24], [21, -24], [-20, -13], [20, -13]], 1.9, 'T');
      sigle(e, 'enclume', 0, -40, 1.24, 'T', 'iron'); e.l('M-10 -14 L10 -14 M-10 -9 L10 -9', 3, 'ink').l('M-10 -14 L10 -14 M-10 -9 L10 -9', 1.4, 'A.b');
      gorgerin(e, 'M', 'T');
    },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  bers_armor_t4: {
    metal: true, peau: true,
    g: (e) => {
      sangle(e, 'C', null, 1, 8); sangle(e, 'C', null, -1, 8);
      e.duo((g) => {
        D(g, 'M1 -58 L9 -67 L22 -64 C32 -58 34 -48 31 -36 L22 -29 L1 -33 Z', 'M', { d: 3.6, rim: 1.6 }); g.l('M5 -40 L22 -36 L29 -41', 1.2);
        for (const [x, y, a] of [[11, -54, 8], [21, -53, 20], [15, -45, 12]] as const) pointe(g, x, y, a, 6, 9, 'T');
      });
      crane(e, 0, -29, 1.1, 'bone', 'A.b'); fourrure(e, 'F');
    },
    bas: ['lamelles', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  bers_armor_t5: {
    peau: true,
    g: (e) => { harnais(e, 'C', 'M', false); cotes(e, 'T', 5); gemme(e, 0, -44, 5, 7.6, 'A'); fourrure(e, 'F', true); },
    bas: ['peau', 'F', 'C'], cein: ['C', 'T', 'disque'], cape: ['F', null],
  },
  bers_armor_v4_epi: {
    metal: true, cape: ['C', 'T'],
    dos: (e) => e.duo((g) => corne(g, 24, -56, 24, 0.62, 'T')),
    g: (e) => {
      ecailles(e, 'M', { dx: 10 });
      for (let i = 4; i >= 0; i--) { const y = -42 + i * 10; const w = 12 - i * 0.7; D(e, `M${-w} ${y - 4} C${-w * 0.4} ${y} ${w * 0.4} ${y} ${w} ${y - 4} L${w - 1} ${y + 8} C${w * 0.4} ${y + 12} ${-w * 0.4} ${y + 12} ${-w + 1} ${y + 8} Z`, 'T', { d: 2.2, clip: BUSTE }); }
      encolure(e, 'T'); emmanchures(e, 'T'); sigle(e, 'dragon', 0, -41, 0.94, 'M', 'A');
    },
    bas: ['lamelles', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  bers_armor_v4b_epi: {
    metal: true,
    dos: (e) => e.duo((g) => { pointe(g, 24, -61, 18, 11, 17, 'M'); pointe(g, 32, -53, 44, 10, 14, 'M'); }),
    g: (e) => {
      corps(e, 'A', [ov('M-34 -20 L34 -20 L34 10 L-34 10 Z', 's', 0.7)]);
      const P: Pt[][] = [
        [[-34, -66], [-12, -70], [-4, -58], [-8, -46], [-24, -42], [-36, -50]], [[14, -70], [34, -64], [36, -48], [22, -42], [6, -48], [2, -58]], [[-6, -43], [4, -45], [18, -40], [14, -27], [-1, -24], [-10, -30]],
        [[-36, -46], [-24, -39], [-12, -28], [-16, -18], [-32, -20]], [[22, -39], [36, -44], [32, -20], [18, -18], [16, -27]], [[-14, -15], [-3, -21], [13, -24], [16, -14], [10, 0], [-10, 0]], [[-32, -17], [-17, -15], [-12, 2], [-16, 10], [-32, 10]], [[19, -15], [32, -18], [32, 10], [14, 10], [12, 2]],
      ];
      for (const p of P) D(e, poly(p), 'M', { clip: BUSTE, d: 2.6, rim: 1.5, lw: 1.3, wo: 0.6 });
      e.duo((g) => g.l('M8 -56 L16 -52 M20 -32 L26 -30', 1.1)); encolure(e, 'T');
    },
    bas: ['tassettes', 'M', 'A'], cein: ['T', 'A', 'plaque'],
  },
  plastron_colosse: {
    metal: true, cape: ['C', 'T'],
    dos: (e) => e.duo((g) => corne(g, 25, -56, 40, 0.72, 'F')),
    g: (e) => {
      plastron(e, 'M', 'T'); emmanchures(e, 'T'); gorgerin(e, 'M', 'T'); sigle(e, 'taureau', 0, -32, 1.24, 'T', 'A');
      rivets(e, [[-26, -46], [26, -46], [-24, -34], [24, -34], [-22, -12], [22, -12]], 2, 'T');
    },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'disque'],
  },
  bers_armor_v5_leg: {
    metal: true, cape: ['C', 'T'],
    g: (e) => {
      const f = 'M-34 10 L-34 -18 C-30 -14 -29 -22 -26 -30 C-22 -24 -22 -18 -18 -22 C-15 -30 -16 -38 -11 -46 C-8 -38 -8 -32 -4 -34 C-1 -38 -2 -46 0 -54 C3 -46 2 -38 5 -34 C9 -32 8 -38 11 -46 C16 -38 15 -30 18 -22 C22 -18 22 -24 26 -30 C29 -22 30 -14 34 -18 L34 10 Z';
      corps(e, 'M', [ov(f, 'b', 1, 'A'), ovl(f, 1.8, 'b', 0.9, '#2A1810'), ov('M-24 10 C-26 -2 -20 -10 -17 -14 C-14 -6 -12 -6 -9 -14 C-6 -22 -8 -26 -6 -30 C-1 -24 2 -24 5 -30 C8 -24 6 -18 9 -13 C12 -6 14 -8 17 -14 C20 -8 26 -2 24 10 Z', 'b', 1, 'F')]);
      encolure(e, 'T'); emmanchures(e, 'T'); D(e, 'M0 -56 L8 -46 L0 -30 L-8 -46 Z', 'T'); gemme(e, 0, -44, 4.6, 7.6, 'A');
    },
    bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  bers_armor_t7: {
    metal: true, peau: true, cape: ['C', 'T'],
    g: (e) => {
      harnais(e, 'C', 'T', false);
      e.duo((g) => { D(g, 'M2 -58 L9 -67 L22 -64 C32 -58 34 -48 31 -37 L20 -30 L6 -36 Z', 'M', { d: 3.4, rim: 1.6 }); fissures(g, 'M10 -58 L16 -52 L14 -46 L22 -42', 'A', 1.6); });
      serpent(e, 'M-25 0 C-8 -4 14 0 16 -10 C18 -20 -14 -14 -17 -25 C-18 -35 -4 -38 2 -40', 7.4, 'jade', [3, -39, 68], 'A');
      fourrure(e, 'F');
    },
    bas: ['lamelles', 'M', 'A'], cein: ['C', 'T', 'disque'],
  },
  /* ---------- archer ---------- */
  tunique_brousse: {
    g: (e) => { etoffe(e, 'M'); D(e, 'M-9 -68 L0 -38 L9 -68 L15 -65.6 L4 -32 L-4 -32 L-15 -65.6 Z', 'T'); lacets(e, 'C', -56, -44); feuille(e, -19, -47, -36, 0.9, 'F'); feuille(e, -15, -49, 14, 0.8, 'F'); feuille(e, -23, -50, -80, 0.8, 'F'); },
    manche: ['courte', 'M', 'T'], bas: ['basque', 'M', 'T'], cein: ['T', 'A'],
  },
  rod_armor_v1_com: {
    g: (e) => {
      cuir(e, 'M', { yoke: 'C' }); encolure(e, 'A'); sangle(e, 'C', 'T', 1, 7.4);
      e.at(11, -20, -18, 1, 1, (g) => { D(g, 'M-14 -8 C-12 3 0 9 12 3 L10 -5 C2 -1 -7 -3 -10 -10 Z', 'bone', { d: 2.2, rim: 1.2 }); g.l('M-6 -1 L-3 -5 M3 4 L4 -2', 1.2); g.s('M9 -7 L14 -5 L15 5 L10 5 Z', 'T', { d: 1, rim: 0.9, lw: 1.6, wo: 0.6 }); });
    },
    manche: ['courte', 'A', 'C'], bas: ['basque', 'M', 'T'], cein: ['C', 'T'],
  },
  justaucorps_chasseur: {
    g: (e) => {
      cuir(e, 'M'); e.l('M0 -48 L0 4', 1.6); fourrure(e, 'F');
      for (const y of [-34, -23, -12]) { e.l(`M-10 ${y} L10 ${y}`, 3.4, 'ink').l(`M-10 ${y} L10 ${y}`, 1.6, 'C.l'); e.at(4, y, 90, 1, 1, (g) => croc(g, 0, -1, 0, 5.4, 12, 'T')); }
    },
    manche: ['courte', 'A', 'C'], bas: ['basque', 'M', 'T'], cein: ['C', 'T'],
  },
  rod_armor_v2_unc: {
    g: (e) => { ecailles(e, 'M', { dx: 12, pointe: true, y0: -46 }); D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L20 -65 C18 -52 8 -44 0 -38 C-8 -44 -18 -52 -20 -65 Z', 'C'); galon(e, 'M-19 -63 C-17 -52 -8 -45 0 -40 C8 -45 17 -52 19 -63', 'T'); emmanchures(e, 'T'); gemme(e, 0, -48, 5, 7, 'A'); },
    manche: ['courte', 'C', 'T'], bas: ['basque', 'C', 'T'], cein: ['F', 'T'],
  },
  rod_armor_t3: {
    g: (e) => {
      cuir(e, 'M');
      e.at(-15, -28, 9, 1, 1, (g) => { D(g, 'M-7 -8 L8 -7 L7 8 L-8 7 Z', 'A', { d: 1.4, lw: 1.6 }); g.l('M-9 -5 L-5 -5 M-9 0 L-5 0 M-9 5 L-5 4 M5 -4 L10 -4 M5 1 L9 1 M5 5 L9 6', 1.2, 'ink'); });
      e.at(14, -14, -12, 1, 1, (g) => { D(g, 'M-6 -6 L7 -6 L6 6 L-7 6 Z', 'F', { d: 1.4, lw: 1.6 }); g.l('M-8 -3 L-4 -3 M-8 2 L-4 2 M4 -3 L9 -3 M4 2 L8 3', 1.2, 'ink'); });
      sangle(e, 'C', null, -1, 7);
      for (const [x, y] of [[10, -46], [-2, -29]] as Pt[]) e.at(x, y, -39, 1, 1, (g) => { D(g, 'M-6 -4 L6 -4 L6 8 C2 10 -2 10 -6 8 Z', 'T', { d: 1.6 }); D(g, 'M-7 -6 L7 -6 L6 1 L0 3 L-6 1 Z', 'T', { d: 1.2 }); clou(g, 0, 0, 1.3, 'brass'); });
      encolure(e, 'T');
    },
    manche: ['courte', 'C', 'T'], bas: ['basque', 'M', 'T'], cein: ['T', 'iron'],
  },
  rod_armor_v3_rar: {
    g: (e) => {
      matelasse(e, 'M', null, 15); D(e, 'M-3.4 -56 L3.4 -56 L3.4 8 L-3.4 8 Z', 'F', { clip: BUSTE, d: 1.4 });
      for (const y of [-34, -21, -8]) e.l(`M-9 ${y} L9 ${y}`, 5, 'ink').l(`M-9 ${y} L9 ${y}`, 2.8, 'T.b').l(`M-8 ${y - 0.7} L6 ${y - 0.7}`, 0.9, 'T.l');
      sigle(e, 'flocon', -17, -37, 0.72, 'A'); fourrure(e, 'F');
    },
    manche: ['longue', 'M', 'F'], bas: ['basque', 'M', 'F'], cein: ['C', 'T'],
  },
  rod_armor_t4: {
    g: (e) => {
      cuir(e, 'M');
      e.duo((g) => { for (const [x, y, a, l] of [[27, -50, 154, 25], [20, -48, 166, 27], [12, -46, 174, 28], [5, -44, 180, 28]] as const) plume(g, x, y, a, l, 'A'); });
      e.duo((g) => { for (const [x, y, a, l] of [[26, -58, 150, 20], [18, -57, 164, 21], [9, -56, 174, 22]] as const) plume(g, x, y, a, l, 'F'); });
      D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L24 -64 C18 -54 8 -51 0 -51 C-8 -51 -18 -54 -24 -64 Z', 'C'); sigle(e, 'aigle', 0, -52, 0.7, 'T');
    },
    manche: ['aucune', 'M', 'C'], bas: ['basque', 'M', 'T'], cein: ['C', 'T'],
  },
  rod_armor_t5: {
    g: (e) => {
      cuir(e, 'M'); sigle(e, 'griffures', 13, -20, 0.86, 'A');
      e.s('M-36 -66 L-14 -70 C-8 -56 8 -40 26 -22 L30 -10 L24 -12 L22 -4 L16 -10 L10 -2 L6 -12 L-2 -8 L-4 -20 L-13 -20 L-13 -31 L-22 -32 L-22 -42 L-32 -42 Z', 'F', { d: 3.6, rim: 1.7, lw: 2.1, wo: 1, clip: BUSTE });
      e.l('M-24 -58 L-18 -48 M-15 -52 L-8 -42 M-4 -42 L4 -33 M8 -31 L15 -23', 1.4); e.at(-17, -57, -34, 1, 1, (g) => sigle(g, 'loup', 0, 0, 0.8, 'F', 'gemY')); encolure(e, 'T');
    },
    manche: ['courte', 'C', 'T'], bas: ['peau', 'F', 'C'], cein: ['T', 'bone', 'disque'],
  },
  rod_armor_v4_epi: {
    cape: ['F', null],
    g: (e) => { ecailles(e, 'M', { dx: 9 }); fourrure(e, 'F', true); sigle(e, 'loup', 0, -36, 1.06, 'T', 'A'); e.duo((g) => chaine(g, [[8, -42], [18, -50]], 2.2, 'T')); },
    manche: ['courte', 'C', 'T'], bas: ['basque', 'C', 'T'], cein: ['leather', 'T', 'disque'],
  },
  rod_armor_v4b_epi: {
    cape: ['T', 'M'], metal: true,
    g: (e) => {
      cuir(e, 'T'); D(e, 'M-33 -30 C-18 -24 -8 -18 0 -8 C8 -18 18 -24 33 -30 L36 -72 L-36 -72 Z', 'M', { clip: BUSTE, d: 3.6, rim: 1.6 });
      e.at(0, -40, 0, 1.6, 1.5, (g) => sigle(g, 'aigle', 0, 0, 1, 'F')); gemme(e, 0, -38, 3.6, 5, 'A'); encolure(e, 'T'); emmanchures(e, 'F');
    },
    manche: ['courte', 'T', 'M'], bas: ['pteruges', 'T', 'M'], cein: ['C', 'M', 'disque'],
  },
  rod_armor_t6: {
    cape: ['C', 'T'],
    g: (e) => { cuir(e, 'M', { yoke: 'C' }); galon(e, 'M-31 -42 C-19 -37 -8 -41 0 -49 C8 -41 19 -37 31 -42', 'T', 1.6); fourrure(e, 'F'); sigle(e, 'cerf', 0, -18, 1.12, 'T', 'A'); },
    manche: ['courte', 'C', 'T'], bas: ['basque', 'M', 'T'], cein: ['F', 'T', 'disque'],
  },
  rod_armor_v5_leg: {
    cape: ['C', 'T'],
    g: (e) => {
      corps(e, 'M', [
        ov('M-36 -24 C-20 -40 -4 -14 12 -30 C22 -40 30 -36 36 -40 L36 -28 C28 -26 22 -28 14 -18 C-2 -2 -20 -28 -36 -10 Z', 'b', 0.95, 'jade'),
        ov('M-36 -10 C-20 -26 -2 0 14 -16 C22 -26 30 -24 36 -28 L36 -20 C28 -16 22 -18 14 -8 C-2 8 -20 -14 -36 2 Z', 'b', 0.9, 'gemP'),
        ov('M-30 -50 C-24 -58 -14 -59 -7 -57 L-8 -52 C-16 -54 -24 -50 -28 -44 Z', 'l', 0.8),
      ]);
      encolure(e, 'T'); emmanchures(e, 'T'); etoile(e, 0, -40, 15, 'T', 8, 0.4); gemme(e, 0, -40, 4, 5.6, 'A');
    },
    manche: ['longue', 'C', 'T'], bas: ['basque', 'C', 'T'], cein: ['F', 'T', 'disque'],
  },
  rod_armor_t7: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M'); D(e, 'M-36 -58 C-20 -50 6 -30 30 -10 L28 8 L12 8 C2 -10 -16 -28 -36 -38 Z', 'M', { clip: BUSTE, d: 3.2 }); e.l('M-30 -50 C-14 -40 6 -24 22 -4 M-31 -44 C-16 -34 2 -18 14 2', 1.2);
      galon(e, 'M-31 -57 C-16 -50 8 -30 29 -11', 'T', 1.8); galon(e, 'M30 -54 C16 -40 0 -24 -22 -12', 'T', 1.6);
      encolure(e, 'T'); sigle(e, 'lune', -17, -51, 0.92, 'T', 'A');
    },
    manche: ['aucune', 'M', 'T'], bas: ['basque', 'M', 'T'], cein: ['T', 'A', 'disque'],
  },
  /* ---------- arcaniste ---------- */
  plastron_azur: {
    g: (e) => { etoffe(e, 'M'); D(e, 'M-9 -68 L0 -30 L9 -68 L20 -65 L7 -18 L7 8 L-7 8 L-7 -18 L-20 -65 Z', 'F'); e.at(0, -13, 0, 0.62, 0.62, (g) => sigle(g, 'vague', 0, 0, 1, 'M')); galon(e, 'M-19 -63 L-6.4 -18 M19 -63 L6.4 -18', 'T', 1.4); gemme(e, 0, -34, 4, 6, 'A'); e.duo((g) => galon(g, 'M27 -46 C22 -40 20 -44 15 -39', 'F', 1.4)); },
    manche: ['longue', 'M', 'F'], bas: ['robe', 'M', 'F'], cein: ['C', 'T'],
  },
  arca_armor_t1: {
    g: (e) => {
      etoffe(e, 'M', { fermee: true }); capucheBasse(e, 'M');
      e.at(14, -22, -10, 1, 1, (g) => { D(g, 'M-7 -7 L7 -6 L6 7 L-7 6 Z', 'F', { d: 1.2, lw: 1.6 }); g.l('M-9 -4 L-5 -4 M-9 1 L-5 1 M4 -4 L9 -3 M4 2 L8 2 M-2 -9 L-2 -5 M3 -8 L3 -4', 1.2, 'ink'); });
    },
    manche: ['longue', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'C', 'corde'],
  },
  arca_armor_v1_com: {
    g: (e) => {
      etoffe(e, 'M'); revers(e, 'T', -34); e.l('M0 -34 L0 4', 1.4);
      e.s('M-24 -12 C-26 -18 -20 -22 -16 -19 C-12 -23 -7 -19 -9 -15 C-5 -12 -9 -7 -13 -9 C-16 -4 -23 -6 -24 -12 Z', 'A', { d: 0.6, lw: 0.8, wo: 0 }); e.l('M-6 -8 L-5.9 -7.9 M-24 -22 L-23.9 -21.9 M-9 -24 L-8.9 -23.9', 3.4, 'A.b');
      sigle(e, 'plume', 18, -41, 0.92, 'white'); D(e, 'M10 -34 L25 -35 L24 -20 L11 -19 Z', 'M', { d: 1.8 }); galon(e, 'M10.6 -31.6 L24.6 -32.6', 'T', 1.2);
    },
    manche: ['longue', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T'],
  },
  manteau_pyro: {
    cape: ['C', 'T'],
    g: (e) => {
      corps(e, 'C'); e.duo((g) => D(g, 'M4 -58 L9 -68 L18 -65 C28 -62 33 -53 32 -40 C30 -26 26 -10 25 8 L9 8 C6 -14 3 -34 4 -58 Z', 'M', { d: 4.4, rim: 1.6, clip: BUSTE }));
      e.duo((g) => galon(g, 'M4.6 -52 C4 -34 7 -14 9.6 6', 'T', 2));
      const f = 'M-34 10 L-34 -6 C-30 -4 -29 -10 -26 -18 C-22 -12 -22 -6 -18 -10 C-15 -16 -16 -22 -12 -28 C-9 -20 -9 -12 -8 10 Z';
      e.duo((g) => { g.at(0, 0, 0, -1, 1, (h) => h.s(f, 'A', { d: 1.6, rim: 0.9, lw: 1.6, wo: 0.6, clip: BUSTE })); });
      colDroit(e, 'M', 'T'); rivets(e, [[-9, -40], [9, -40], [-9.4, -30], [9.4, -30]], 2, 'F'); fissures(e, 'M0 -44 L-2 -34 L2 -26 L-1 -16', 'A', 2);
    },
    manche: ['large', 'M', 'T'], bas: ['pans', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  robe_etoiles: {
    g: (e) => {
      etoffe(e, 'M'); D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L27 -62 C24 -48 12 -42 0 -36 C-12 -42 -24 -48 -27 -62 Z', 'C'); galon(e, 'M-26 -60 C-22 -48 -11 -43 0 -38 C11 -43 22 -48 26 -60', 'T', 1.6);
      for (const [x, y, r] of [[-17, -29, 5], [15, -26, 6], [-8, -14, 6.4], [21, -12, 4], [3, -24, 3.6], [-22, -9, 3.6]] as const) etoile(e, x, y, r, 'T'); sigle(e, 'etoile', 0, -47, 0.8, 'T', 'A');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'disque'],
  },
  arca_armor_v2_unc: {
    g: (e) => {
      etoffe(e, 'M');
      e.duo((g) => { D(g, 'M0 -34 L6 -62 L12 -68 L28 -61 L20 -46 Z', 'A', { d: 2.2, over: [ov('M6 -62 L12 -68 L28 -61 L14 -56 Z', 'l', 0.75), ov('M0 -34 L14 -56 L20 -46 Z', 's', 0.4)] }); g.l('M6 -62 L14 -56 L28 -61 M14 -56 L0 -34', 1, 'soft'); });
      D(e, 'M0 -40 L7 -30 L0 -12 L-7 -30 Z', 'A', { over: [ov('M0 -40 L-7 -30 L0 -26 Z', 'l', 0.85), ov('M0 -12 L7 -30 L0 -26 Z', 's', 0.7)] }); galon(e, 'M0 -11 L0 6', 'T', 1.6);
    },
    manche: ['longue', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  arca_armor_v3_rar: {
    g: (e) => { croisee(e, 'M', 'T', 7); broche(e, 1, -36, 10, 'T', 'A'); e.l('M-8 -34 L-9 -20 M10 -34 L12 -20', 0.1); chaine(e, [[-9, -37], [-18, -46], [-24, -57]], 2, 'T'); chaine(e, [[11, -37], [19, -44], [26, -56]], 2, 'T'); gemme(e, 0, -17, 3.4, 6, 'A'); },
    manche: ['large', 'M', 'C'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  arca_armor_t4: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M', { fermee: true }); e.duo((g) => D(g, 'M4 -54 L10 -67.6 L21 -65 C20 -44 18 -20 18 8 L6 8 C5 -16 4 -36 4 -54 Z', 'T', { clip: BUSTE, d: 2 }));
      e.duo((g) => runes(g, 12.4, -46, -14, 4, 0.86, 'C.b')); colDroit(e, 'M', 'T'); broche(e, 0, -40, 6.4, 'T', 'A');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'disque'],
  },
  arca_armor_t5: {
    g: (e) => {
      etoffe(e, 'M'); encolure(e, 'T'); emmanchures(e, 'T'); e.at(0, -33, 0, 1.44, 1.44, (g) => sigle(g, 'zodiaque', 0, 0, 1, 'T', 'A'));
      const p: Pt[] = [[-25, -50], [-20, -56], [22, -55], [26, -48], [-22, -8], [-14, -5], [20, -8], [14, -4]]; e.l('M-25 -50 L-20 -56 M22 -55 L26 -48 M-22 -8 L-14 -5 M20 -8 L14 -4', 1, 'T.l'); rivets(e, p, 1.4, 'A');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T'],
  },
  arca_armor_v4_epi: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M'); rivets(e, [[-22, -50], [-12, -56], [20, -52], [24, -38], [-24, -30], [-18, -12], [18, -14], [8, -8], [-8, -6]], 1.1, 'white');
      e.at(0, -32, 0, 1.4, 1.4, (g) => sigle(g, 'orbite', 0, 0, 1, 'T', 'A')); e.s(rond(-17, -46, 3.6), 'amethyst', { d: 1, rim: 0.8, lw: 1.5, wo: 0.5 }); e.s(rond(17, -12, 3), 'fire', { d: 1, rim: 0.8, lw: 1.5, wo: 0.5 }); colDroit(e, 'C', 'T');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'disque'],
  },
  arca_armor_v4b_epi: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M'); D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L25 -63 L16 -50 L0 -46 L-16 -50 L-25 -63 Z', 'C'); galon(e, 'M-24 -61 L-15.6 -51 L0 -47.4 L15.6 -51 L24 -61', 'T', 1.5);
      e.at(0, -32, 0, 1.3, 1.3, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'gemB')); for (const [x, y] of [[-9, -15], [0, -11], [9, -15]] as Pt[]) { e.l(`M${x} ${y - 7} L${x} ${y - 4}`, 1.4, 'ink'); gemme(e, x, y, 2.6, 4.6, 'A'); }
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['C', 'T', 'plaque'],
  },
  robe_archimage: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M'); D(e, 'M-37 -60 C-20 -52 8 -34 31 -10 L28 8 L8 8 C-2 -14 -18 -30 -37 -40 Z', 'C', { clip: BUSTE, d: 3.4 }); e.l('M-31 -52 C-14 -43 6 -26 21 -4 M-32 -46 C-16 -37 0 -20 12 2', 1.2);
      galon(e, 'M-31 -58 C-16 -51 9 -33 30 -10', 'T', 2); galon(e, 'M-31 -41 C-18 -33 -2 -14 8 4', 'T', 1.6); encolure(e, 'T'); sigle(e, 'etoile', -16, -50, 0.86, 'T', 'A');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['T', 'A', 'disque'],
  },
  arca_armor_v5_leg: {
    cape: ['T', 'M'],
    dos: (e) => { e.s(`${rond(0, -60, 27)} ${rond(0, -60, 21.6)}`, 'M', { d: 1.8, rim: 1.1, lw: 1.9, rule: 'evenodd' }); rivets(e, Array.from({ length: 9 }, (_, i): Pt => { const a = Math.PI + (i * Math.PI) / 8; return [Math.cos(a) * 24.3, -60 + Math.sin(a) * 24.3]; }), 1.5, 'A'); },
    g: (e) => {
      etoffe(e, 'M'); e.s('M-30 -47 C-32 -55 -24 -58 -20 -54 C-18 -62 -7 -62 -6 -55 C-3 -60 3 -60 6 -55 C7 -62 18 -62 20 -54 C24 -58 32 -55 30 -47 C29 -40 21 -40 18 -43 C15 -37 7 -38 5 -42 C2 -38 -2 -38 -5 -42 C-7 -38 -15 -37 -18 -43 C-21 -40 -29 -40 -30 -47 Z', 'T', { d: 2.8, rim: 1.3, lw: 2, wo: 0.9 });
      e.l('M-22 -49 C-19 -51 -16 -49 -16 -47 M-4 -50 C-1 -52 3 -51 3 -48 M14 -49 C17 -51 20 -50 21 -48', 1.1); gemme(e, 0, -29, 5.4, 9, 'A'); e.duo((g) => galon(g, 'M6 -26 C12 -20 20 -20 26 -24 M4 -16 C10 -10 18 -10 25 -14', 'T', 1.5));
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['T', 'A', 'plaque'],
  },
  arca_armor_t7: {
    cape: ['C', 'T'],
    g: (e) => {
      etoffe(e, 'M', { fermee: true }); e.duo((g) => { D(g, 'M5 -54 L11 -67.4 L23 -64.4 C22 -44 20 -20 20 8 L8 8 C6 -16 5 -36 5 -54 Z', 'C', { clip: BUSTE, d: 2 }); galon(g, 'M5.4 -52 C5.6 -34 7 -16 8.6 6', 'T', 1.6); });
      colDroit(e, 'T'); e.at(0, -42, 0, 0.86, 0.86, (g) => sigle(g, 'infini', 0, 0, 1, 'T')); sigle(e, 'sablier', 0, -20, 0.84, 'T', 'A');
    },
    manche: ['large', 'M', 'T'], bas: ['robe', 'M', 'T'], cein: ['T', 'A', 'disque'],
  },
  /* ---------- assassin ---------- */
  assa_armor_t1: {
    g: (e) => {
      cuir(e, 'M'); D(e, 'M-9 -68 L0 -36 L9 -68 L18 -65 L5 -28 L-5 -28 L-18 -65 Z', 'C'); lacets(e, 'F', -50, -36);
      e.l('M-22 -20 L-13 -14 M-20 -13 L-14 -21 M14 -20 L22 -12 M20 -21 L15 -11', 3, 'ink').l('M-22 -20 L-13 -14 M-20 -13 L-14 -21 M14 -20 L22 -12 M20 -21 L15 -11', 1.3, 'F.b'); sangle(e, 'T', null, -1, 5);
    },
    manche: ['aucune', 'M', 'C'], bas: ['peau', 'C', 'T'], cein: ['F', 'F', 'corde'],
  },
  assa_armor_v1_com: {
    g: (e) => {
      cuir(e, 'M'); e.l('M6 -62 C8 -40 6 -20 4 4', 1.6); e.duo((g) => D(g, 'M2 -50 L8 -68 L20 -66 L24 -56 L12 -46 Z', 'C'));
      for (const y of [-40, -28, -16]) e.at(4, y, -10, 1, 1, (g) => { D(g, 'M-16 -3 L14 -3 L14 3 L-16 3 Z', 'C', { d: 1.2, lw: 1.6 }); g.s('M-3.4 -4.4 L3.4 -4.4 L3.4 4.4 L-3.4 4.4 Z M-1.2 -2 L-1.2 2 L1.2 2 L1.2 -2 Z', 'T', { d: 0.8, rim: 0.8, lw: 1.4, wo: 0.4, rule: 'evenodd' }); });
    },
    manche: ['longue', 'M', 'C'], bas: ['basque', 'M', 'T'], cein: ['C', 'T'],
  },
  tunique_nuit: {
    g: (e) => {
      croisee(e, 'M', 'C', 6); sangle(e, 'darkLeather', null, 1, 8.4);
      for (const [x, y] of [[-17, -51], [-8, -40], [1, -29], [10, -18]] as Pt[]) e.at(x, y, 51, 1, 1, (g) => { g.s('M-2.2 -2 L2.2 -2 L2.2 -9 L0 -13 L-2.2 -9 Z', 'T', { d: 0.8, rim: 0.8, lw: 1.4, wo: 0.4 }); g.s('M-2 -2 L2 -2 L2 6 L-2 6 Z', 'C', { d: 0.6, lw: 1.3, wo: 0.3 }); });
      capucheBasse(e, 'C');
    },
    manche: ['courte', 'M', 'C'], bas: ['tabard', 'M', 'T'], cein: ['A', 'A', 'noeud'],
  },
  assa_armor_v2_unc: {
    metal: true,
    g: (e) => { lamelles(e, 'M', 'T'); D(e, 'M-9 -68 C-4 -60 4 -60 9 -68 L22 -64.6 L18 -52 C7 -47 -7 -47 -18 -52 L-22 -64.6 Z', 'C'); galon(e, 'M-20 -53.4 C-8 -47.4 8 -47.4 20 -53.4', 'T', 1.6); emmanchures(e, 'C'); sigle(e, 'serpent', 0, -30, 0.8, 'T', 'A'); },
    manche: ['courte', 'C', 'T'], bas: ['lamelles', 'M', 'T'], cein: ['C', 'T'],
  },
  assa_armor_t3: {
    g: (e) => { chevrons(e, 'M', null, 5); capucheBasse(e, 'C'); e.at(0, -27, 0, 1.24, 1.24, (g) => sigle(g, 'scorpion', 0, 0, 1, 'T', 'A')); },
    manche: ['longue', 'C', 'T'], bas: ['lamelles', 'M', 'T'], cein: ['C', 'T'],
  },
  assa_armor_v3_rar: {
    g: (e) => { croisee(e, 'M', 'C', 7); e.at(3, -27, 0, 1.3, 1.3, (g) => sigle(g, 'oni', 0, 0, 1, 'T', 'A')); },
    manche: ['large', 'M', 'C'], bas: ['tabard', 'M', 'T'], cein: ['C', 'T', 'noeud'],
  },
  assa_armor_t4: {
    cape: ['C', null],
    g: (e) => {
      etoffe(e, 'M', { fermee: true }); e.at(0, -4, 0, 0.8, 0.74, (g) => cotes(g, 'F', 4)); colDroit(e, 'C', 'T'); e.at(0, -53, 0, 0.6, 0.6, (g) => sigle(g, 'faux', 0, 0, 1, 'T', 'wood'));
    },
    manche: ['longue', 'M', 'T'], bas: ['pans', 'M', 'T'], cein: ['C', 'T'],
  },
  assa_armor_t5: {
    g: (e) => {
      corps(e, 'C', [ov('M4 -70 L-5 -50 L5 -36 L-4 -20 L4 -8 L0 10 L40 10 L40 -70 Z', 'b', 1, 'A'), ov('M20 -70 L18 -40 L22 10 L40 10 L40 -70 Z', 's', 0.4, 'A')]);
      galon(e, 'M3 -62 L-5 -50 L5 -36 L-4 -20 L4 -8 L1 5', 'T', 1.8); revers(e, 'M', -42, 5); e.l('M-20 -38 C-18 -24 -18 -10 -19 2 M20 -38 C18 -24 18 -10 19 2', 1.2);
      e.s('M-23 -30 C-18 -34 -12 -33 -9 -29 C-13 -25 -19 -25 -23 -30 Z', 'A', { d: 0, lw: 1.5, wo: 0 }); e.s('M9 -29 C12 -33 18 -34 23 -30 C19 -25 13 -25 9 -29 Z', 'C', { d: 0, lw: 1.5, wo: 0 });
    },
    manche: ['longue', 'M', 'T'], bas: ['tabard', 'M', 'T'], cein: ['T', 'T', 'plaque'],
  },
  assa_armor_v4_epi: {
    metal: true, cape: ['A', 'T'],
    g: (e) => {
      lamelles(e, 'M', 'A', { y0: -32, pas: 9.4 }); D(e, 'M-34 -46 L-26 -64 L-11 -67 C-6 -58 6 -58 11 -67 L26 -64 L34 -46 L30 -32 C12 -28 -12 -28 -30 -32 Z', 'M', { clip: BUSTE, d: 3, rim: 1.5 });
      galon(e, 'M-29 -33.6 C-12 -29.6 12 -29.6 29 -33.6', 'T', 1.8); encolure(e, 'T'); e.duo((g) => D(g, 'M13 -68 L20 -66 L20 -52 L14 -52 Z', 'T', { d: 1.4 })); e.at(0, -45, 0, 0.86, 0.86, (g) => sigle(g, 'mon', 0, 0, 1, 'T'));
    },
    manche: ['courte', 'A', 'T'], bas: ['lamelles', 'M', 'A'], cein: ['A', 'T', 'noeud'],
  },
  assa_armor_v4b_epi: {
    g: (e) => { croisee(e, 'M', 'T', 5.4); e.at(3, -24, 0, 1.24, 1.24, (g) => sigle(g, 'lotus', 0, 0, 1, 'A', 'gemY')); e.duo((g) => galon(g, 'M25 -52 C22 -46 24 -42 28 -42', 'T', 1.2)); },
    manche: ['large', 'M', 'T'], bas: ['tabard', 'M', 'A'], cein: ['C', 'A', 'noeud'],
  },
  manteau_spectre: {
    cape: ['T', null],
    g: (e) => {
      etoffe(e, 'M'); e.duo((g) => { g.s('M4 -40 C8 -46 18 -46 21 -39 C20 -30 8 -28 4 -40 Z', '#14121A', { d: 0, lw: 1.9, wo: 0 }); g.l('M12.6 -37.6 L12.7 -37.5', 4.4, 'A.b').l('M12.6 -37.6 L12.7 -37.5', 1.8, 'white.b'); });
      e.s('M-9 -20 C-4 -25 4 -25 9 -20 C8 -8 5 2 0 3 C-5 2 -8 -8 -9 -20 Z', '#14121A', { d: 0, lw: 1.9, wo: 0 }); e.l('M-14 -28 C-17 -20 -17 -12 -15 -4 M14 -28 C17 -20 17 -12 15 -4', 1.3); colDroit(e, 'T');
    },
    manche: ['large', 'M', 'T'], bas: ['pans', 'M', 'T'], cein: ['T', 'F', 'corde'],
  },
  assa_armor_v5_leg: {
    metal: true, cape: ['C', 'A'],
    g: (e) => {
      lamelles(e, 'M', 'A', { y0: -56 }); encolure(e, 'T'); emmanchures(e, 'T');
      e.s('M-21 -30 C-10 -36 10 -36 21 -30 C20 -12 10 -3 0 -2 C-10 -3 -20 -12 -21 -30 Z', '#120A1C', { d: 0, lw: 2.2 }); e.duo((g) => { for (const [x, y, w, h] of [[3, -33, 6, 11], [9.4, -32.4, 5.4, 9], [15, -31, 5, 7]] as const) croc(g, x, y, 0, w, h, 'F'); for (const [x, y, w, h] of [[3.4, -3.4, 5, 8], [9, -6, 5, 8]] as const) g.at(x, y, 180, 1, 1, (k) => croc(k, 0, 0, 0, w, h, 'F')); });
      e.duo((g) => { g.l('M7 -46 L17 -50', 5.4, 'ink').l('M7 -46 L17 -50', 3, 'A.b').l('M8 -46.6 L16 -49.8', 1, 'A.l'); }); gemme(e, 0, -48, 3.6, 6, 'A');
    },
    manche: ['courte', 'C', 'T'], bas: ['lamelles', 'M', 'A'], cein: ['C', 'T', 'noeud'],
  },
  assa_armor_t7: {
    cape: ['C', 'A'],
    g: (e) => {
      etoffe(e, 'M'); fissures(e, 'M0 -44 L-8 -54 L-18 -56 M-8 -54 L-9 -62 M0 -44 L9 -53 L20 -52 M9 -53 L12 -61 M0 -24 L-9 -14 L-8 -4 M-9 -14 L-20 -12 M0 -24 L8 -13 L19 -14 M8 -13 L7 -3 M-14 -34 L-25 -38 M14 -34 L25 -36', 'A', 1.6);
      e.at(0, -34, 0, 1.16, 1.3, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'A')); colDroit(e, 'M', 'A');
    },
    manche: ['longue', 'M', 'A'], bas: ['pans', 'M', 'A'], cein: ['C', 'A', 'plaque'],
  },
};

/* ================= Ensembles à thème : la même coupe, plus riche à chaque âge ================= */
export const THEMES_ARMURES: Record<string, (a: number) => Armure> = {
  bourreau: (a) => ({
    peau: true, bas: ['tabard', 'M', 'T'], cein: ['C', 'T', a > 2 ? 'plaque' : 'boucle'], cape: a > 3 ? ['C', 'A'] : undefined,
    g: (e) => {
      e.duo((g) => D(g, 'M9 -58 L16 -67 L22 -65 L19 -50 L12 -50 Z', 'C'));
      D(e, 'M-15 -57 C-6 -53 6 -53 15 -57 C17 -44 24 -34 27 -28 L26 8 L-26 8 L-27 -28 C-24 -34 -17 -44 -15 -57 Z', 'M', { d: 4.4, rim: 1.7, lw: 2.2, clip: BUSTE });
      e.l('M-12.6 -53 C-6 -50 6 -50 12.6 -53 C14.6 -42 21 -32 24 -26 M-12.6 -53 C-14.6 -42 -21 -32 -24 -26', 1.1).l('M-16 -22 L-16 4 M16 -22 L16 4', 1.1);
      rivets(e, [[-13, -51], [13, -51], [-24, -26], [24, -26]], 2, 'T');
      if (a === 1) { D(e, 'M-11 -26 L11 -26 L10 -8 C4 -5 -4 -5 -10 -8 Z', 'C', { d: 2 }); e.l('M-9 -22 L9 -22', 1.1); }
      if (a >= 2) { D(e, 'M-12 -48 L12 -48 L14 -30 L0 -22 L-14 -30 Z', 'T', { d: 2.6, rim: 1.5 }); rivets(e, [[-9.4, -45], [9.4, -45], [-10.4, -31.6], [10.4, -31.6]], 1.3, 'T'); }
      if (a === 2) sigle(e, 'faux', 0, -36, 0.7, 'A', 'C');
      if (a >= 3) crane(e, 0, -37, 0.86, a > 3 ? 'gold' : 'bone', 'A.b');
      if (a >= 3) e.duo((g) => chaine(g, [[24, -26], [14, -16], [2, -13]], 2.4, 'T'));
      if (a > 3) fissures(e, 'M-20 -12 L-16 -4 L-19 3 M20 -14 L15 -6 L18 2', 'A', 1.5);
    },
  }),
  titan: (a) => ({
    metal: true, bas: ['tassettes', 'M', 'T'], cein: ['C', 'T', 'plaque'], cape: a > 3 ? ['C', 'T'] : undefined,
    dos: a > 2 ? (e) => e.duo((g) => D(g, 'M20 -66 L36 -62 L40 -46 L30 -44 Z', 'M', { d: 3 })) : undefined,
    g: (e) => {
      corps(e, a > 3 ? 'A' : 'C');
      D(e, 'M-36 -70 L36 -70 L34 -46 L6 -46 L0 -41 L-6 -46 L-34 -46 Z', 'M', { clip: BUSTE, d: 4, rim: 1.8, lw: 2 });
      D(e, 'M-34 -43 L-8 -43 L-1.4 -37 L-1.4 -23 L-32 -23 Z M34 -43 L8 -43 L1.4 -37 L1.4 -23 L32 -23 Z', 'M', { clip: BUSTE, d: 3.6, rim: 1.7, lw: 2 });
      D(e, 'M-31 -20 L31 -20 L28 8 L-28 8 Z', 'M', { clip: BUSTE, d: 3.6, rim: 1.7, lw: 2 });
      rivets(e, [[-22, -57], [22, -57], [-12, -53], [12, -53], [-24, -38], [24, -38], [-24, -28], [24, -28], [-6, -28], [6, -28], [-20, -14], [20, -14], [-7, -14], [7, -14]], 2.3, 'T');
      if (a >= 2) D(e, 'M-4 -70 L4 -70 L4 8 L-4 8 Z', 'T', { clip: BUSTE, d: 1.8, rim: 1.2 });
      if (a >= 3) { sigle(e, 'enclume', 0, -36, 0.92, 'T', 'F'); gorgerin(e, 'M', 'T'); } else encolure(e, 'T');
      if (a > 3) e.duo((g) => fissures(g, 'M10 -62 L15 -56 L12 -50 M14 -16 L18 -8 L15 0', 'A', 1.7));
    },
  }),
  danse_lame: (a) => ({
    manche: ['bouffante', 'M', a > 1 ? 'A' : 'C'], bas: ['basque', 'M', 'T'], cein: [a > 1 ? 'A' : 'C', 'T', a > 1 ? 'noeud' : 'boucle'],
    g: (e) => {
      matelasse(e, 'M', a > 2 ? 'T' : null, 13); D(e, 'M-3.6 -60 L3.6 -60 L3.6 8 L-3.6 8 Z', 'C', { clip: BUSTE, d: 1.2 }); boutons(e, 'T', -50, -12, 6, 0, 2.1);
      if (a >= 2) e.duo((g) => galon(g, 'M7 -56 C6 -36 7 -18 8 4', 'T', 1.6));
      e.s('M-15 -62 C-14 -72 14 -72 15 -62 C10 -55 -10 -55 -15 -62 Z', 'F', { d: 2, rim: 1.2, lw: 1.9, wo: 0.9 }); e.l('M-11 -66 L-9 -58 M-5.6 -68 L-4.6 -57 M0 -69 L0 -57 M5.6 -68 L4.6 -57 M11 -66 L9 -58', 1.1);
      if (a >= 3) { sangle(e, 'A', null, 1, 7); sigle(e, 'glaives', 0, -31, 0.92, 'F', 'T'); }
      if (a > 3) e.duo((g) => galon(g, 'M27 -50 C20 -46 14 -48 11 -54 M24 -20 C18 -16 14 -18 12 -24', 'T', 1.4));
    },
  }),
  tempete: (a) => ({
    bas: ['tabard', 'M', 'T'], cein: ['C', 'T', a > 2 ? 'disque' : 'boucle'], cape: a > 3 ? ['C', 'T'] : undefined,
    g: (e) => {
      corps(e, 'C'); e.duo((g) => { let d = ''; for (let y = -34; y < 2; y += 8) d += `M18 ${y} L30 ${y + 6} M30 ${y} L18 ${y + 6} `; g.l(d, 3, 'ink').l(d, 1.4, 'F.b'); });
      D(e, 'M-8 -68 C-4 -61 4 -61 8 -68 L22 -64 C24 -50 20 -40 19 -26 C18 -12 18 -2 18 8 L-18 8 C-18 -2 -18 -12 -19 -26 C-20 -40 -24 -50 -22 -64 Z', 'M', { d: 4.4, rim: 1.7, lw: 2.2, clip: BUSTE });
      galon(e, 'M-21 -62 C-22.6 -50 -18.6 -40 -17.4 -26 C-16.6 -12 -16.4 -2 -16.4 6 M21 -62 C22.6 -50 18.6 -40 17.4 -26 C16.6 -12 16.4 -2 16.4 6', 'T', 1.6); encolure(e, 'T');
      if (a === 1) e.l('M-9 -44 C-2 -50 6 -44 3 -38 C0 -34 -5 -38 -1 -41 M-8 -26 C0 -32 9 -26 6 -20', 3.2, 'ink').l('M-9 -44 C-2 -50 6 -44 3 -38 C0 -34 -5 -38 -1 -41 M-8 -26 C0 -32 9 -26 6 -20', 1.5, 'A.b');
      if (a >= 2) e.at(0, -32, 8, 1.24, 1.24, (g) => eclair(g, 0, 0, 0, 1, 'A'));
      if (a >= 3) e.duo((g) => galon(g, 'M7 -48 C14 -50 16 -42 11 -40 M8 -14 C14 -18 17 -10 12 -8', 'T', 1.5));
      if (a > 3) e.duo((g) => { for (const [x, y, r] of [[14, -56, 150], [9, -54, 168]] as const) plume(g, x, y, r, 16, 'F'); });
    },
  }),
  fleau: (a) => ({
    manche: ['longue', 'M', 'C'], bas: ['pans', 'M', a > 1 ? 'T' : 'C'], cein: ['C', 'T'], cape: a > 2 ? ['C', a > 3 ? 'T' : null] : undefined,
    g: (e) => {
      etoffe(e, 'M'); e.l('M5 -58 L5 4', 1.5); boutons(e, 'T', -50, -8, 6, 0, 2); boutons(e, 'T', -50, -8, 6, 10, 2);
      sangle(e, 'C', null, 1, 8);
      for (const [x, y] of ([[-16, -50], [-6, -38], [4, -26], [13, -14]] as Pt[]).slice(0, a + 1)) e.at(x, y, 12, 1, 1, (g) => { g.s('M-3.4 -3 L3.4 -3 L3.4 6 C3 9 -3 9 -3.4 6 Z', 'A', { d: 1.4, rim: 1, lw: 1.6, wo: 0.6 }); g.s('M-2.4 -7 L2.4 -7 L2.4 -3 L-2.4 -3 Z', 'wood', { d: 0.6, lw: 1.4, wo: 0.4 }); });
      colDroit(e, 'C', a > 1 ? 'T' : undefined); D(e, 'M-19 -63 C-10 -53 10 -53 19 -63 L22 -56 C12 -44 -12 -44 -22 -56 Z', 'C');
      if (a > 2) crane(e, 0, -52, 0.62, 'bone', 'A.b');
      if (a > 3) galon(e, 'M-20.4 -57 C-10 -46.6 10 -46.6 20.4 -57', 'T', 1.4);
    },
  }),
  lame_sort: (a) => ({
    metal: true, manche: ['mailles', 'F', 'T'], bas: ['tabard', 'M', 'T'], cein: [a > 2 ? 'T' : 'leather', a > 1 ? 'A' : 'iron', a > 1 ? 'disque' : 'boucle'], cape: a > 3 ? ['C', 'T'] : undefined,
    g: (e) => {
      plastron(e, 'F', a > 2 ? 'T' : null); if (a > 1) emmanchures(e, 'T');
      D(e, 'M-14 -66 C-8 -58 8 -58 14 -66 L17 -50 L16 8 L-16 8 L-17 -50 Z', 'M', { clip: BUSTE, d: 3.2, rim: 1.5 }); galon(e, 'M-14.4 -52 L-13.6 6 M14.4 -52 L13.6 6', 'T', 1.6);
      if (a === 1) runes(e, 0, -48, -14, 3, 1.2, 'A.l');
      if (a === 2) { sigle(e, 'glaives', 0, -36, 0.9, 'F', 'T'); runes(e, 0, -15, -15, 1, 1, 'A.l', 2); }
      if (a === 3) { e.at(0, -35, 0, 0.8, 0.8, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'gemB')); runes(e, 0, -18, -18, 1, 1, 'A.l', 1); }
      if (a > 3) { sigle(e, 'etoile', 0, -37, 1, 'T', 'A'); runes(e, -8, -18, -18, 1, 0.9, 'T.b', 2); runes(e, 8, -18, -18, 1, 0.9, 'T.b', 4); }
      gorgerin(e, 'F', a > 1 ? 'T' : undefined);
    },
  }),
  immortel: (a) => ({
    metal: true, bas: ['tassettes', 'M', 'T'], cein: ['C', a > 2 ? 'A' : 'T', a > 2 ? 'plaque' : 'corde'],
    g: (e) => {
      corps(e, ton('M', 0.55));
      const H: Pt[][] = [[[0, -52], [11, -46], [11, -32], [0, -25], [-11, -32], [-11, -46]], [[-13, -47], [-13, -31], [-34, -26], [-38, -48], [-28, -62], [-20, -62]], [[13, -47], [13, -31], [34, -26], [38, -48], [28, -62], [20, -62]], [[-10, -29], [-1.4, -23.6], [-1.4, 10], [-30, 10], [-34, -23]], [[10, -29], [1.4, -23.6], [1.4, 10], [30, 10], [34, -23]], [[-17, -64], [-8, -70], [8, -70], [17, -64], [11, -49], [0, -55], [-11, -49]]];
      for (const p of H) D(e, poly(p), 'M', { clip: BUSTE, d: 3.2, rim: 1.6, lw: 1.6, wo: 0.8 });
      e.l(a === 2 ? 'M-26 -54 C-22 -46 -22 -38 -24 -30 M-19 -54 C-17 -46 -17 -38 -18 -32 M26 -54 C22 -46 22 -38 24 -30 M19 -54 C17 -46 17 -38 18 -32 M-18 -18 C-14 -10 -14 -2 -15 5 M18 -18 C14 -10 14 -2 15 5' : 'M-27 -50 L-19 -44 L-22 -34 M27 -50 L19 -44 L22 -34 M-20 -16 L-12 -10 L-14 0 M20 -16 L12 -10 L14 0 M-5 -42 L3 -38', 1.3);
      if (a >= 2) for (const [x, y, r, s] of [[-25, -58, -50, 0.9], [-19, -60, 10, 0.8], [25, -58, 50, 0.9], [19, -60, -10, 0.8]] as const) feuille(e, x, y, r, s, a === 4 ? 'T' : a === 2 ? 'T' : 'F');
      if (a === 1) e.s(rond(0, -38.5, 5), 'A', { d: 1.4, rim: 1, lw: 1.6, wo: 0.6 }); else if (a === 2) sigle(e, 'chene', 0, -38, 0.7, 'T'); else { broche(e, 0, -38.6, 8.6, 'T', 'A'); }
      if (a > 3) { fissures(e, 'M-12 -48 L-12 -31 L-1 -24 L-1 4 M12 -48 L12 -31 L1 -24', 'A', 1.4); }
      encolure(e, 'C');
    },
  }),
  dompteur: (a) => ({
    peau: true, bas: ['peau', 'F', 'C'], cein: ['C', 'T', 'disque'], cape: a > 3 ? ['F', null] : undefined,
    g: (e) => {
      e.l('M9 -20 L18 -30 M13 -16 L22 -26 M18 -13 L26 -22', 2, '#8F2A22.b');
      harnais(e, 'M', 'T'); D(e, 'M-31 -46 L-20 -44 L-20 -37 L-32 -38 Z M31 -46 L20 -44 L20 -37 L32 -38 Z', 'M', { clip: BUSTE, d: 1.6 });
      if (a === 1) croc(e, 0, -25, 0, 6, 13, 'bone');
      if (a >= 2) crocs(e, a > 3 ? 'T' : 'bone', 'C', -50, 5 + (a > 2 ? 2 : 0), 10);
      if (a >= 3) sigle(e, a > 3 ? 'lion' : 'loup', 0, -31, a > 3 ? 1.06 : 0.92, 'T', 'A');
      if (a >= 2) fourrure(e, 'F', a > 2);
    },
  }),
};
void n1;
