// Les armures portées. Un seul dessin par pièce, montré de face (Cellule), de profil (combat) et en vignette ;
// les manches, le bas et la ceinture suivent les membres.
import type { MatRaw } from '../core';
import type { DC } from '../dc';
import { type Cadre, reunir } from '../etendue';
import { cadreDe, clou, Etabli, immobile, matiere, Op, ov, Pal, peindre, pose, Pt } from '../forge';
import { ARMURES, Armure, THEMES_ARMURES } from './armures';
import { bas, Bas, ceinture, corps, doublure, galon, mailles, Manche, manches, rivets } from './buste';
import { carrure, palDe, profil, themeDe } from './commun';
import { ton } from './sigles';

const SPECS = new Map<string, Armure>();
/** La composition d'une armure (une pièce inconnue prend la cuirasse cloutée). */
export function armureDe(id: string | null | undefined): Armure | null {
  if (!id) return null;
  let a = SPECS.get(id);
  if (!a) {
    const th = themeDe(id);
    a = ARMURES[id] ?? (th ? THEMES_ARMURES[th.theme]?.(th.age) : undefined) ?? ARMURES.cuirasse_cloutee;
    SPECS.set(id, a);
  }
  return a;
}
/** Cette armure a-t-elle son propre dessin ? */
export const armureDessinee = (id: string) => id in ARMURES || !!THEMES_ARMURES[themeDe(id)?.theme ?? ''];
export const palArmure = (id: string): Pal => armureDe(id)?.pal ?? palDe(id);
const brut = (id: string, ref: string | null | undefined): MatRaw | null => (ref ? matiere(ref, palArmure(id)) : null);

type Vue = 'face' | 'profil' | 'vignette';
const LISTES = new Map<string, () => Op[]>();
/** Liste de formes gardée en mémoire. */
export function garde(cle: string, g: (e: Etabli) => void, warp: ((x: number, y: number) => Pt) | null = null): Op[] {
  let f = LISTES.get(cle);
  if (!f) LISTES.set(cle, (f = pose(g, warp)));
  return f();
}

/* ================= Buste ================= */
/** Ce qui dépasse derrière le buste : ailes, cornes, auréole. */
export function dosArmure(dc: DC, id: string, vue: Vue) {
  const a = armureDe(id);
  if (a?.dos) peindre(dc, garde(`ad|${id}|${vue}`, a.dos, vue === 'profil' ? profil : vue === 'vignette' ? carrure : null), palArmure(id));
}
export function busteArmure(dc: DC, id: string, vue: Vue) {
  const a = armureDe(id);
  if (!a) return;
  peindre(dc, garde(`ab|${id}|${vue}`, a.g, vue === 'profil' ? profil : vue === 'vignette' ? carrure : null), palArmure(id));
}
const couches = (id: string, vue: 'face' | 'profil'): Op[][] => {
  const a = armureDe(id);
  const w = vue === 'profil' ? profil : null;
  return a ? [...(a.dos ? [garde(`ad|${id}|${vue}`, a.dos, w)] : []), garde(`ab|${id}|${vue}`, a.g, w)] : [];
};
/** Rien ne bouge sur ce buste : corps et armure tiennent dans un seul calque. */
export const armureFigee = (id: string, vue: 'face' | 'profil' = 'profil') => couches(id, vue).every(immobile);
export const cadreArmure = (id: string, vue: 'face' | 'profil' = 'profil'): Cadre | null => reunir(...couches(id, vue).map(cadreDe));
/** Une armure qui se porte à même la peau repose, en vignette, sur un buste de couture sombre. */
const MANNEQUIN = '#4A3F40';
export function vignetteArmure(dc: DC, id: string) {
  const a = armureDe(id);
  if (!a) return;
  dosArmure(dc, id, 'vignette');
  peindre(dc, garde(`av|${id}`, (e) => {
    if (!a.peau) doublure(e, '#2B2224');
    if (a.manche) manches(e, a.manche[0], a.manche[1], a.manche[2]);
    if (a.bas) bas(e, a.bas[0], a.bas[1], a.bas[2]);
    if (a.peau) {
      e.s('M-9 -58 L-9.6 -76 C-6 -80 6 -80 9.6 -76 L9 -58 Z', MANNEQUIN, { d: 4, rim: 1.4, lw: 2.2 });
      corps(e, MANNEQUIN);
    }
  }, carrure), palArmure(id));
  busteArmure(dc, id, 'vignette');
  if (a.cein) peindre(dc, garde(`ac|${id}`, (e) => ceinture(e, a.cein![0], a.cein![1], a.cein![2]), carrure), palArmure(id));
}

/* ================= Ce que l'armure change ailleurs ================= */
export function habitDe(id: string | null | undefined) {
  const a = armureDe(id);
  if (!a || !id) return null;
  return {
    peau: !!a.peau,
    /** manche longue ou large : elle couvre tout le bras */
    manche: a.manche && (a.manche[0] === 'longue' || a.manche[0] === 'large') ? { raw: brut(id, a.manche[1])!, bord: brut(id, a.manche[2]), large: a.manche[0] === 'large' } : null,
    haut: a.manche && !['longue', 'large', 'aucune'].includes(a.manche[0]) ? a.manche : null,
    bas: a.bas && a.bas[0] !== 'aucun' ? { forme: a.bas[0], raw: brut(id, a.bas[1])!, bord: brut(id, a.bas[2]) } : null,
    ceinture: !!a.cein,
    cape: a.cape ? brut(id, a.cape[0]) : null,
    capeBord: a.cape ? brut(id, a.cape[1]) : null,
    metal: a.metal ? brut(id, 'M') : null,
    metalBord: a.metal ? brut(id, 'T') : null,
  };
}
/* ================= Manches courtes (repère du bras : épaule en 0, coude vers y = 40) ================= */
const COURTE = 'M-15.6 -4 C-17.2 -18.6 16.2 -20 17.2 -4.6 C18.6 5 19 12 18.6 19.6 C9 24.4 -8 25 -17.2 21.4 C-18 12 -16.6 4 -15.6 -4 Z';
const HAUTS: Partial<Record<Manche, (e: Etabli, m: string, b: string) => void>> = {
  courte: (e, m, b) => {
    e.s(COURTE, m, { d: 4, rim: 1.6, lw: 2.2 }).l('M6 -10 C9.4 -2 10 6 8.8 13 M-8 -8 C-9.6 0 -9.8 7 -9 14', 1.2);
    e.s('M-17.2 21.4 C-8 25 9 24.4 18.6 19.6 L18.4 14 C9 18.6 -8 19.2 -17.3 15.6 Z', b, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
  },
  mailles: (e, m, b) => {
    mailles(e, m, COURTE, 28);
    e.s('M-17.2 21.4 C-8 25 9 24.4 18.6 19.6 L18.4 14.8 C9 19.4 -8 20 -17.3 16.4 Z', b, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
  },
  bouffante: (e, m, b) => {
    e.s('M-16 -6 C-21 -21 18 -23 21 -5 C24 6 21 16 13.4 22 L-12.4 23 C-20 17 -22 4 -16 -6 Z', m, {
      d: 4, rim: 1.6, lw: 2.2,
      over: [ov('M-9 -15 C-15 -4 -14 10 -8 22 L-4 22 C-9 10 -9 -4 -4 -17 Z M4 -18 C1 -4 1 10 3 22 L7 22 C7 10 8 -4 11 -17 Z M16 -13 C16 -2 14 10 10 22 L13 21 C18 12 20 0 19.6 -9 Z', 'b', 1, b)],
    });
    e.l('M-6 -16 C-11.6 -4 -11.4 10 -6 22 M7.6 -17.4 C4.8 -4 4.4 10 5.4 22 M17.6 -11 C17.4 0 15.6 10 11.6 21.6', 1.2);
    e.s('M-13 20 L13.8 19 L13.8 25.8 L-12.8 26.8 Z', b, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
  },
  lanieres: (e, m, b) => {
    for (const [x, a] of [[-10, 5], [11, -5], [0.6, 0]] as const) e.at(x, -4, a, 1, 1, (g) => {
      g.s('M-5.6 -7 L5.6 -7 L5.8 21 C4.8 26 -4.8 26 -5.8 21 Z', m, { d: 2, rim: 1.1, lw: 1.9, wo: 0.8 });
      clou(g, 0, 17, 2.1, b);
    });
  },
};
export function mancheHaute(dc: DC, id: string, far: boolean) {
  const t = armureDe(id)?.manche;
  const h = t ? HAUTS[t[0]] : undefined;
  if (t && h) peindre(dc, garde(`am|${id}`, (e) => h(e, t[1], t[2])), palArmure(id), far);
}

/* ================= Ceinture ================= */
/** Du bassin de face au bassin de profil : le devant passe à droite. */
const hanche = (x: number, y: number): Pt => {
  const u = Math.max(-24.4, Math.min(24.4, x));
  return [15 + 1.05 * u - 0.021 * u * u + (x - u), y - 4.6];
};
export function ceintureArmure(dc: DC, id: string, vue: 'face' | 'profil') {
  const c = armureDe(id)?.cein;
  if (c) peindre(dc, garde(`ac|${id}|${vue}`, (e) => ceinture(e, c[0], c[1], c[2]), vue === 'profil' ? hanche : null), palArmure(id));
}

/* ================= Bas, de face ================= */
export function basFace(dc: DC, id: string) {
  const b = armureDe(id)?.bas;
  if (b) peindre(dc, garde(`af|${id}`, (e) => bas(e, b[0], b[1], b[2])), palArmure(id));
}
/* ================= Bas, de profil : un pan par cuisse ================= */
type Pan = (e: Etabli, m: string, b: string) => void;
const plaques = (cordons: boolean): Pan => (e, m, b) => {
  for (const k of [2, 1, 0]) e.at(0, k * 9.4, 0, 1 + k * 0.05, 1, (g) => {
    g.s('M-20 -6 C-8 -9 8 -9 20 -7 L22 6 C10 10.6 -10 11.4 -22 8 Z', m, { d: 2.8, rim: 1.4, lw: 2, wo: 0.9 });
    if (cordons) g.l('M-14 1 L-14 6.6 M-5 0.4 L-5 6.4 M4 0 L4 6 M13 -0.6 L13 5', 2.2, b + '.b');
    else rivets(g, [[-17, 1.4], [16.6, -0.6]], 1.5, b);
  });
};
const PANS: Partial<Record<Bas, Pan>> = {
  tassettes: plaques(false),
  lamelles: plaques(true),
  mailles: (e, m) => mailles(e, m, 'M-22 -6 C-8 -10 8 -10 22 -6 L26 18 L18 15 L11 22 L3 17 L-5 24 L-13 18 L-26 21 Z', 28),
  basque: (e, m, b) => {
    e.s('M-22 -6 C-8 -10 8 -10 22 -6 L26 14 C12 21.6 -12 22.6 -26 17 Z', m, { d: 4, rim: 1.5, lw: 2.2 }).l('M-6 0 C-8 7 -9 13 -9 19 M8 -1 C9 6 10 12 10 17.6', 1.2);
    galon(e, 'M-24.8 14.6 C-12 20 12 19 24.8 11.8', b, 1.8);
  },
  peau: (e, m) => {
    e.s('M-23 -6 C-8 -11 8 -11 23 -6 L28 12 L21.6 11.6 L21 24 L14 15 L9 28 L2 16.6 L-4 29 L-10.4 17 L-17 26.6 L-20 14 L-29 18 Z', m, { d: 4, rim: 1.6, lw: 2.2 });
    e.l('M-16 1 L-18 10 M-7 1 L-8 13 M3 0 L3 13 M13 0 L15 11', 1.3);
  },
  tabard: (e, m, b) => {
    e.s('M-22 -6 C-8 -10 8 -10 20 -7 L20 12 C8 18 -14 18 -26 13 Z', 'C', { d: 3.4, rim: 1.4, lw: 2.1 });
    void m;
    void b;
  },
};
const DEVANT: Partial<Record<Bas, Pan>> = {
  tabard: (e, m, b) => {
    e.s('M-10.4 -4 L10.4 -4 C11.4 10 11.4 24 10 34 L0 41 L-10 34 C-11.4 24 -11.4 10 -10.4 -4 Z', m, { d: 4, rim: 1.4, lw: 2.1 });
    galon(e, 'M-8.2 0 C-9 12 -9 24 -7.8 32.6 L0 38 L7.8 32.6 C9 24 9 12 8.2 0', b, 1.7);
  },
};
/** Placé par le dessin du combattant : bassin, angles des cuisses, balancement. */
export function basProfil(dc: DC, id: string, pel: { at: { x: number; y: number }; a: number }, thN: number, thF: number, swing: number) {
  const b = armureDe(id)?.bas;
  if (!b) return;
  const pan = PANS[b[0]];
  if (!pan) return;
  const pal = palArmure(id);
  const ctx = dc.ctx;
  const ops = garde(`ap|${id}`, (e) => pan(e, b[1], b[2]));
  const poser = (x: number, y: number, rot: number, k: number, liste: Op[], far: boolean) => {
    ctx.save();
    ctx.translate(pel.at.x, pel.at.y);
    ctx.rotate(pel.a);
    ctx.translate(x, y);
    ctx.rotate(rot - pel.a);
    ctx.scale(k, 1);
    peindre(dc, liste, pal, far);
    ctx.restore();
  };
  poser(12, 0, thF * 0.62 + swing * 0.5, 0.82, ops, true);
  const dv = DEVANT[b[0]];
  if (dv) poser(13, 0, (thN + thF) * 0.18 + swing * 1.1, 1, garde(`aq|${id}`, (e) => dv(e, b[1], b[2])), false);
  poser(-1, 0, thN * 0.62 + swing * 0.6, 1, ops, false);
}
export { ton };
