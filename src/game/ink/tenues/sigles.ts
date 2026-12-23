// Emblèmes : l'animal, l'astre ou l'outil qui signe un ensemble. Le même signe revient sur l'armure,
// la broche, l'épaule et le bouclier. Chacun tient dans un cercle de rayon 13 environ.
import { aile, crane, eclair, Etabli, etoile, etoileD, flamme, flocon, gemme, laurier, lion, lune, ov, rond, serpent, soleil, tete } from '../forge';

export type Sigle =
  | 'aigle' | 'lion' | 'loup' | 'ours' | 'taureau' | 'belier' | 'sanglier' | 'cerf' | 'scorpion' | 'dragon' | 'serpent' | 'oni' | 'meduse'
  | 'soleil' | 'lune' | 'etoile' | 'orbite' | 'zodiaque' | 'eclair' | 'flocon' | 'flamme'
  | 'croix' | 'trident' | 'enclume' | 'faux' | 'sablier' | 'oeil' | 'crane' | 'gemme' | 'laurier' | 'ailes'
  | 'lotus' | 'chene' | 'mon' | 'griffures' | 'infini' | 'vague' | 'plume' | 'glaives' | 'fleche';

/** La même matière, plus sombre ou plus claire, même si elle l'est déjà. */
export const ton = (m: string, k: number) => {
  const i = m.indexOf('*');
  return i < 0 ? `${m}*${k}` : `${m.slice(0, i)}*${Math.round(Number(m.slice(i + 1)) * k * 100) / 100}`;
};
/** Trait plein : cerne d'encre, corps, lumière. */
export const cordon = (e: Etabli, d: string, w: number, m: string) =>
  e.l(d, w + 2.2, 'ink').l(d, w, m + '.s').l(d, w * 0.62, m + '.b').l(d, w * 0.2, m + '.l');

const DESSINS: Record<Sigle, (g: Etabli, m: string, m2: string) => void> = {
  aigle: (g, m) => {
    g.s('M0 -13 C3 -13 4.4 -11 4 -9 L7.4 -7.6 L3.6 -6.4 C5 -4 8 -6 9 -12 C11 -8 13 -8 14.6 -13 C17 -6 15.6 1 9 4 L4.4 3.4 L6.4 11 L2.4 8.6 L0 14 L-2.4 8.6 L-6.4 11 L-4.4 3.4 L-9 4 C-15.6 1 -17 -6 -14.6 -13 C-13 -8 -11 -8 -9 -12 C-8 -6 -5 -4 -3.6 -6.4 C-4.6 -10 -3 -13 0 -13 Z', m, { d: 2, rim: 1, lw: 1.7 });
    g.l('M-12.6 -6 C-12 -2 -9 1 -5 1.6 M-9.4 -6 C-9 -3 -7 -1 -4 -0.6 M12.6 -6 C12 -2 9 1 5 1.6 M9.4 -6 C9 -3 7 -1 4 -0.6', 1, 'soft').l('M1.4 -10 L1.5 -10', 1.7, 'ink');
  },
  lion: (g, m) => lion(g, 0, 0, 1, m),
  loup: (g, m, m2) => tete(g, 0, 0, 1, m, 'loup', m2),
  ours: (g, m, m2) => tete(g, 0, 0, 1, m, 'ours', m2),
  taureau: (g, m, m2) => tete(g, 0, 2, 0.94, m, 'taureau', m2),
  belier: (g, m, m2) => tete(g, 0, 0, 0.9, m, 'belier', m2),
  sanglier: (g, m, m2) => {
    g.s('M-11 -13 L-5 -9.6 C-2 -11.4 2 -11.4 5 -9.6 L11 -13 L9.4 -4 C10 1 7 5 5.4 7 L5 11 C3 13 -3 13 -5 11 L-5.4 7 C-7 5 -10 1 -9.4 -4 Z', m, { d: 2.4, rim: 1, lw: 1.7 });
    g.s('M-5 5.6 C-3 3.6 3 3.6 5 5.6 L4.6 11 C2 13.4 -2 13.4 -4.6 11 Z', ton(m, 1.2), { d: 1.2, rim: 0.7, lw: 1.3, wo: 0.4 });
    g.duo((h) => h.s('M4 9 C8.6 10 11 6 9.6 -0.6 C14 4 12.6 13.4 4.6 13 Z', 'bone', { d: 1.2, rim: 0.8, lw: 1.4, wo: 0.4 }));
    g.l('M-6.4 -5 L-2.4 -2.6 M6.4 -5 L2.4 -2.6 M-1.8 8.4 L-1.7 8.8 M1.8 8.4 L1.7 8.8', 1.6, 'ink').l('M-4 -2 L-3.9 -1.9 M4 -2 L3.9 -1.9', 1.8, m2 + '.b');
  },
  cerf: (g, m, m2) => {
    g.duo((h) => cordon(h, 'M3 -5 C7 -10 5 -15 9 -21 M5.6 -11 C10 -11 13 -14 14 -18 M6 -15 C3 -17 2 -20 3 -23', 2.4, 'bone'));
    g.s('M-5 -7 L-12 -10 L-8 -3.6 C-6 1 -4.4 5 -3.4 10 C-2 12.6 2 12.6 3.4 10 C4.4 5 6 1 8 -3.6 L12 -10 L5 -7 C2 -8.6 -2 -8.6 -5 -7 Z', m, { d: 2, rim: 1, lw: 1.6, wo: 0.6 });
    g.l('M-4.4 -2 L-4 -0.6 M4.4 -2 L4 -0.6', 2, m2 + '.b').l('M-1.6 9.6 L1.6 9.6', 1.8, 'ink');
  },
  scorpion: (g, m, m2) => {
    g.duo((h) => {
      h.l('M4 -2 L10 -3 L12 0.6 M4 1 L10 2 L11 6 M3 4 L8 6 L8 10', 1.7, 'ink');
      h.s('M3 -5 C8 -6 9 -10 7 -14 C13 -14 15 -7 11 -4 C9 -2.6 6 -2.6 4 -2.6 Z', m, { d: 1.4, rim: 0.8, lw: 1.5, wo: 0.5 });
    });
    cordon(g, 'M0 4 C-1 12 7 16 11 11 C14 7 11 1 6 2', 3.6, m);
    g.s('M7.4 3.6 L0.6 2 L6.6 -1.6 Z', m2, { d: 0.6, rim: 0.6, lw: 1.3, wo: 0.3 });
    g.s('M0 -8 C5 -8 6 -3 5 2 C4 6 -4 6 -5 2 C-6 -3 -5 -8 0 -8 Z', m, { d: 1.8, rim: 1, lw: 1.6, wo: 0.5 });
    g.l('M-4.6 -2 C-2 -1 2 -1 4.6 -2 M-4.4 2 C-2 3 2 3 4.4 2', 1, 'soft');
  },
  dragon: (g, m, m2) => {
    g.duo((h) => h.s('M3 -8 C8 -11 11 -16 9 -23 C16 -17 17 -6 9 -2 Z', 'bone', { d: 1.6, rim: 0.9, lw: 1.5, wo: 0.5 }));
    g.s('M-8 -7 C-5 -12 5 -12 8 -7 L14 -3 L7.6 1 L5.4 7 C4.4 12 2 14 0 14 C-2 14 -4.4 12 -5.4 7 L-7.6 1 L-14 -3 Z', m, { d: 2.4, rim: 1, lw: 1.7, wo: 0.8 });
    g.l('M-8 -5 L-2 -0.6 M8 -5 L2 -0.6 M0 -10 L0 -2 M-2 9.6 L-1.8 10 M2 9.6 L1.8 10 M-4.6 5 L-1.4 4 M4.6 5 L1.4 4', 1.5, 'ink').l('M-5 -1.4 L-3.8 -0.8 M5 -1.4 L3.8 -0.8', 2, m2 + '.b');
  },
  serpent: (g, m, m2) => serpent(g, 'M-8 11 C2 15 10 9 5 3 C0 -2 -10 0 -9 -6 C-8 -11 0 -10 3 -8', 4.6, m, [4, -8.4, 74], m2),
  oni: (g, m, m2) => {
    g.duo((h) => h.s('M4 -9 C8 -11 10 -15 9 -21 C15 -15 14 -7 9 -4 Z', 'bone', { d: 1.4, rim: 0.8, lw: 1.5, wo: 0.5 }));
    g.s('M-10.6 -6 C-9 -11.6 9 -11.6 10.6 -6 C12 2 8.6 9 3.6 12.6 L-3.6 12.6 C-8.6 9 -12 2 -10.6 -6 Z', m, { d: 2.4, rim: 1, lw: 1.7, wo: 0.8 });
    g.l('M-9 -5.6 L-2 -1.6 M9 -5.6 L2 -1.6', 2.2, 'ink').l('M-6 -1.4 L-4 -0.8 M6 -1.4 L4 -0.8', 2, m2 + '.b');
    g.s('M-6 4 C-3 2.4 3 2.4 6 4 L4 9.6 L-4 9.6 Z', '#2A1014', { d: 0, lw: 1.2, wo: 0 }).l('M-4.4 8.8 L-3.6 5.4 L-2.4 8.8 M4.4 8.8 L3.6 5.4 L2.4 8.8', 1.5, 'bone.b');
  },
  meduse: (g, m, m2) => {
    for (const [a, l] of [[-78, 8], [-44, 9], [-12, 9.6], [18, 9.6], [48, 9], [82, 8]] as const) g.at(0, -2, a, 1, 1, (h) => cordon(h, `M0 -5 C4 -8 -4 ${-l - 1} 1 ${-l - 4}`, 2.6, m2));
    g.s('M-6.4 -5 C-5 -10 5 -10 6.4 -5 C7.4 1 5 7 0 10 C-5 7 -7.4 1 -6.4 -5 Z', m, { d: 2, rim: 1, lw: 1.6, wo: 0.6 });
    g.l('M-4.6 -2.4 L-1.6 -1.2 M4.6 -2.4 L1.6 -1.2 M-2.4 5 C-1 3.8 1 3.8 2.4 5 M0 -0.6 L-0.8 2.4 L0.6 2.6', 1.3, 'ink');
  },
  soleil: (g, m, m2) => soleil(g, 0, 0, 13, m, m2, 12),
  lune: (g, m, m2) => {
    lune(g, -1, 0, -40, 12, m);
    etoile(g, 5, -3, 4.6, m2);
  },
  etoile: (g, m, m2) => {
    g.s(etoileD(8, 13, 5.4), m, { d: 1.8, rim: 1, lw: 1.6, wo: 0.7 });
    gemme(g, 0, 0, 3.6, 4.4, m2);
  },
  orbite: (g, m, m2) => {
    g.at(0, 0, -26, 1, 1, (h) => {
      cordon(h, rond(0, 0, 14, 5), 1.8, m);
      h.s(rond(0, 0, 6.6), m2, { d: 2, rim: 1, lw: 1.5, wo: 0.5, over: [ov('M-6.6 -1 C-3 1 3 1 6.6 -1 L6.6 1.6 C3 3.4 -3 3.4 -6.6 1.6 Z', 's', 0.7)] });
      cordon(h, 'M-13.6 1 C-12 6.6 12 6.6 13.6 1', 1.8, m);
      h.s(rond(12, -3.4, 2.2), m, { d: 0.6, rim: 0.6, lw: 1.2, wo: 0.3 });
    });
  },
  zodiaque: (g, m, m2) => {
    g.s(`${rond(0, 0, 13)} ${rond(0, 0, 9)}`, m, { d: 1.2, rim: 0.8, lw: 1.5, wo: 0.6, rule: 'evenodd' });
    g.l(Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${(Math.cos(a) * 9.6).toFixed(1)} ${(Math.sin(a) * 9.6).toFixed(1)} L${(Math.cos(a) * 12.6).toFixed(1)} ${(Math.sin(a) * 12.6).toFixed(1)}`; }).join(' '), 1.2, 'ink');
    g.l('M-4 5 L-5 -2 L1 -5 L5 -1 L2 4', 1.1, m + '.l');
    g.l('M-4 5 L-4 5.1 M-5 -2 L-5 -1.9 M1 -5 L1 -4.9 M5 -1 L5 -0.9 M2 4 L2 4.1', 3.2, m2 + '.l');
  },
  eclair: (g, m) => eclair(g, 0, 0, 0, 0.86, m),
  flocon: (g, m) => flocon(g, 0, 0, 1.3, m + '.l'),
  flamme: (g, m, m2) => flamme(g, 0, 13, 0.7, m, m2),
  croix: (g, m) => {
    g.s('M-4.8 -13 L4.8 -13 C3 -8 2.4 -5 2.8 -2.8 C5 -2.4 8 -3 13 -4.8 L13 4.8 C8 3 5 2.4 2.8 2.8 C2.4 5 3 8 4.8 13 L-4.8 13 C-3 8 -2.4 5 -2.8 2.8 C-5 2.4 -8 3 -13 4.8 L-13 -4.8 C-8 -3 -5 -2.4 -2.8 -2.8 C-2.4 -5 -3 -8 -4.8 -13 Z', m, { d: 1.8, rim: 1, lw: 1.7, wo: 0.7 });
  },
  trident: (g, m) => {
    g.s('M-1.5 14 L-1.5 -1.6 L-6.6 -2.6 C-9 -5 -9.6 -9 -9 -14 L-6 -9.4 L-4.6 -6 L-1.7 -6 L-2.8 -12 L0 -17 L2.8 -12 L1.7 -6 L4.6 -6 L6 -9.4 L9 -14 C9.6 -9 9 -5 6.6 -2.6 L1.5 -1.6 L1.5 14 Z', m, { d: 1.2, rim: 0.8, lw: 1.6, wo: 0.6 });
  },
  enclume: (g, m, m2) => {
    g.at(1, -9, 38, 1, 1, (h) => h.s('M-1.4 -1 L1.4 -1 L1.4 13 L-1.4 13 Z', 'wood', { d: 0.8, lw: 1.3, wo: 0.3 }).s('M-6 -6 L6 -6 L6 0 L-6 0 Z', m2, { d: 1.4, rim: 0.9, lw: 1.5, wo: 0.4 }));
    g.s('M-14 0 C-9 0 -7 -1 -6 -2 L11 -2 L11 3 L5 4 C4 7 5 9 8 10.4 L8 13.6 L-8 13.6 L-8 10.4 C-5 9 -4 7 -5 4 C-10 4 -13 3 -14 0 Z', m, { d: 2, rim: 1.1, lw: 1.7, wo: 0.7 });
  },
  faux: (g, m, m2) => {
    cordon(g, 'M-7 14 C-4 4 0 -4 4 -11', 2.6, m2);
    g.s('M5 -13 C-3 -17 -13 -13 -15 -3 C-9 -9 -2 -9.6 3.4 -7.6 Z', m, { d: 1.4, rim: 1, lw: 1.6, wo: 0.6 });
  },
  sablier: (g, m, m2) => {
    g.s('M-6 -10 L6 -10 C6 -4 1.6 -2 1.6 0 C1.6 2 6 4 6 10 L-6 10 C-6 4 -1.6 2 -1.6 0 C-1.6 -2 -6 -4 -6 -10 Z', 'ice', { d: 1, rim: 0.8, lw: 1.5, wo: 0.4, over: [ov('M-4.6 -6 L4.6 -6 L1 -1.4 L-1 -1.4 Z M-5 9.6 C-3 4 3 4 5 9.6 Z', 'b', 1, m2)] });
    g.s('M-8.4 -13.4 L8.4 -13.4 L8.4 -9.6 L-8.4 -9.6 Z M-8.4 9.6 L8.4 9.6 L8.4 13.4 L-8.4 13.4 Z', m, { d: 1, rim: 0.8, lw: 1.5, wo: 0.4 });
  },
  oeil: (g, m, m2) => {
    g.s('M-15 0 C-9 -10 9 -10 15 0 C9 10 -9 10 -15 0 Z', m, { d: 1.6, rim: 1, lw: 1.7, wo: 0.7 });
    g.s('M-11 0 C-6 -6.4 6 -6.4 11 0 C6 6.4 -6 6.4 -11 0 Z', 'white', { d: 0.8, lw: 1.1, wo: 0 });
    g.s(rond(0, 0, 4.8), m2, { d: 1, rim: 0.8, lw: 1.1, wo: 0 });
    g.s('M0 -4.6 C1.8 -2 1.8 2 0 4.6 C-1.8 2 -1.8 -2 0 -4.6 Z', '#1A0E14', { d: 0, lw: 0.4, wo: 0 });
  },
  crane: (g, m, m2) => crane(g, 0, 0, 1, m, m2 + '.b'),
  gemme: (g, m, m2) => {
    g.s(rond(0, 0, 11, 13), m, { d: 1.6, rim: 1, lw: 1.7, wo: 0.7 });
    gemme(g, 0, 0, 7.4, 9.4, m2);
  },
  laurier: (g, m, m2) => {
    laurier(g, 0, 0, 10.6, m, 5);
    gemme(g, 0, 1, 4, 5, m2);
  },
  ailes: (g, m, m2) => {
    g.duo((h) => aile(h, 2, 5, 6, 0.52, m));
    gemme(g, 0, 2, 4, 5.4, m2);
  },
  lotus: (g, m, m2) => {
    for (const a of [-78, 78, -44, 44, 0]) g.at(0, 7, a, 1, 1, (h) => h.s('M0 1 C-6.4 -5 -5.4 -13 0 -19 C5.4 -13 6.4 -5 0 1 Z', a === 0 ? ton(m, 1.25) : m, { d: 1.4, rim: 0.9, lw: 1.5, wo: 0.5, over: [ov('M0 1 C-2.6 -5 -2 -12 0 -16 C2 -12 2.6 -5 0 1 Z', 'l', 0.5)] }));
    g.s(rond(0, 6.6, 2.6), m2, { d: 0.6, rim: 0.6, lw: 1.2, wo: 0.3 });
  },
  chene: (g, m) => {
    g.s('M-1 15 L-0.8 9.6 C-6 11 -9 7 -6.6 4 C-12 4.4 -12.6 -1.4 -8.6 -2.4 C-12 -6 -8.6 -10.6 -5.4 -8.8 C-5 -14.6 5 -14.6 5.4 -8.8 C8.6 -10.6 12 -6 8.6 -2.4 C12.6 -1.4 12 4.4 6.6 4 C9 7 6 11 0.8 9.6 L1 15 Z', m, { d: 1.8, rim: 1, lw: 1.6, wo: 0.6 });
    g.l('M0 12 L0 -9 M0 5 L-5 2 M0 5 L5 2 M0 -1 L-5 -5 M0 -1 L5 -5', 1.1, 'soft');
  },
  mon: (g, m) => {
    g.s(etoileD(12, 13, 11.2, 0), m, { d: 1.6, rim: 1, lw: 1.6, wo: 0.6 });
    g.l(Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 6; return `M${(Math.cos(a) * 4).toFixed(1)} ${(Math.sin(a) * 4).toFixed(1)} L${(Math.cos(a) * 11).toFixed(1)} ${(Math.sin(a) * 11).toFixed(1)}`; }).join(' '), 1.1, 'ink');
    g.s(rond(0, 0, 3.6), m, { d: 0.8, rim: 0.7, lw: 1.3, wo: 0.3 });
  },
  griffures: (g, m) => {
    for (const dx of [-7, 0, 7]) g.s(`M${dx + 5} -13 C${dx + 2.6} -4 ${dx - 0.6} 4 ${dx - 5} 13 C${dx - 3.4} 4 ${dx - 0.6} -5 ${dx + 5} -13 Z`, m, { d: 0.6, lw: 1.2, wo: 0 });
  },
  infini: (g, m) => cordon(g, 'M0 0 C-4 -8 -13 -8 -13 0 C-13 8 -4 8 0 0 C4 -8 13 -8 13 0 C13 8 4 8 0 0 Z', 3, m),
  vague: (g, m) => cordon(g, 'M-14 6 C-9 7 -7 2 -9 -1 C-11 -4 -5 -10 1 -7 C6 -4 4 1 1 0 M-3 7 C4 8 8 4 7 0 C6 -4 11 -8 14 -5', 2.6, m),
  plume: (g, m) => {
    g.s('M-2 14 C-9 4 -8 -8 3 -15 C9 -6 8 5 -0.6 12 Z', m, { d: 1.8, rim: 1, lw: 1.6, wo: 0.6 });
    g.l('M-3 16 C-1 6 1 -4 3 -11 M-0.4 4 L-5 1 M0.8 -1 L-4 -5 M0.4 3 L5 -1', 1.1, 'soft');
  },
  glaives: (g, m, m2) => {
    for (const s of [-1, 1]) g.at(0, 0, 36 * s, 1, 1, (h) => {
      h.s('M-2 6 L-2 -11 L0 -16 L2 -11 L2 6 Z', m, { d: 1, rim: 0.8, lw: 1.5, wo: 0.4 });
      h.s('M-5.4 5 L5.4 5 L5.4 8 L-5.4 8 Z', m2, { d: 0.8, rim: 0.7, lw: 1.3, wo: 0.3 }).s('M-1.4 8 L1.4 8 L1.4 13 L-1.4 13 Z', m2, { d: 0.6, lw: 1.2, wo: 0.2 });
    });
  },
  fleche: (g, m, m2) => {
    cordon(g, 'M-9 12 L6 -8', 2, m2);
    g.s('M11 -15 L9 -4 L5.4 -6.6 L1 -9.4 Z', m, { d: 1, rim: 0.8, lw: 1.4, wo: 0.4 });
    g.l('M-9 12 L-14 9 M-9 12 L-8 17 M-6 8 L-11 5 M-6 8 L-5 13', 1.8, m2 + '.l');
  },
};
/** Pose un emblème. `m` : sa matière, `m2` : son cœur, ses yeux. */
export function sigle(e: Etabli, nom: Sigle, x: number, y: number, s: number, m: string, m2 = 'gemR', rot = 0) {
  e.at(x, y, rot, s, s, (g) => DESSINS[nom](g, m, m2));
}
