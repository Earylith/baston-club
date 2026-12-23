// Ce que partagent les dessins de l'arsenal.
import { ink, INK } from '../core';
import { Etabli, matiere, plume } from '../forge';
import type { GripFamily } from '../rig';

export interface Dessin {
  fam: GripFamily;
  /** la main éloignée tient aussi le manche */
  twoHand?: boolean;
  /** distance de la seconde main, le long du manche (vers +y) */
  grip2?: number;
  /** distance de la pointe (vers -y) */
  tip: number;
  /** point de la lame qui borde la traînée */
  mid: number;
  /** couleur de la traînée */
  slash: string;
  /** l'arme pique plus qu'elle ne taille (rapière, stylet) */
  estoc?: boolean;
  g: (e: Etabli) => void;
  /** ce que tient l'autre main, si ce n'est pas la même arme */
  off?: (e: Etabli) => void;
  /** partie qui se balance (boule de fléau, pendule) : point d'attache, longueur, chaîne */
  pend?: { x: number; y: number; l: number; chaine?: string; r?: number; /** pend à la verticale, comme un balancier */ libre?: boolean; g: (e: Etabli) => void };
}
/** Une arme à une main. */
export const main = (tip: number, slash: string, g: (e: Etabli) => void, fam: GripFamily = 'blade'): Dessin => ({ fam, tip, mid: tip * 0.5, slash, g });
/** Une arme à une main qui pique : rapière, stylet. */
export const estoc = (tip: number, slash: string, g: (e: Etabli) => void): Dessin => ({ ...main(tip, slash, g), estoc: true });
/** Deux armes, une dans chaque main. */
export const paire = (tip: number, slash: string, g: (e: Etabli) => void): Dessin => ({ fam: 'twin', tip, mid: tip * 0.52, slash, g });
/** Une arme lourde, à deux mains. */
export const lourde = (tip: number, slash: string, g: (e: Etabli) => void, mid = tip * 0.6, grip2 = 24): Dessin => ({ fam: 'heavy', twoHand: true, grip2, tip, mid, slash, g });
/** Une arme d'hast. */
export const hast = (tip: number, slash: string, g: (e: Etabli) => void): Dessin => ({ fam: 'pole', twoHand: true, grip2: 30, tip, mid: tip * 0.77, slash, g });
/** Un bâton, tenu à deux mains ; `court` : baguette ou sceptre à une main. */
export const baton = (tip: number, slash: string, g: (e: Etabli) => void, court = false): Dessin => (court ? { fam: 'staff', tip, mid: tip * 0.8, slash, g } : { fam: 'staff', twoHand: true, grip2: 30, tip, mid: tip * 0.8, slash, g });

/** Ruban ou cordon qui flotte à partir d'un point ; `ang` en degrés, 90 = vers le bas. */
export function ruban(e: Etabli, x: number, y: number, len: number, w: number, m: string, ang = 100, phase = 0) {
  const [ax, ay] = e.point(x, y);
  const [bx, by] = e.point(x + Math.cos((ang * Math.PI) / 180), y + Math.sin((ang * Math.PI) / 180));
  const dx = bx - ax;
  const dy = by - ay;
  const L = len * Math.hypot(dx, dy);
  const n = Math.hypot(dx, dy) || 1;
  e.f((dc, pal, far) => {
    const c = dc.ctx;
    const mt = (far ? dc.mf : dc.m)(matiere(m, pal));
    const p = new Path2D();
    p.moveTo(ax, ay);
    const N = 7;
    for (let i = 1; i <= N; i++) {
      const u = i / N;
      const k = Math.sin(u * 5 - dc.t * 3.4 + phase) * L * 0.09 * u + dc.crest * L * 0.35 * u * u;
      p.lineTo(ax + (dx / n) * L * u - (dy / n) * k, ay + (dy / n) * L * u + (dx / n) * k);
    }
    ink(c, p, w + 2.4, INK);
    ink(c, p, w, mt.b);
    ink(c, p, w * 0.3, mt.l);
  }, { x0: Math.min(ax, ax + (dx / n) * L) - L * 0.42 - w, y0: Math.min(ay, ay + (dy / n) * L) - L * 0.42 - w, x1: Math.max(ax, ax + (dx / n) * L) + L * 0.42 + w, y1: Math.max(ay, ay + (dy / n) * L) + L * 0.42 + w });
}
/** Plumes attachées par un lien. */
export function plumes(e: Etabli, x: number, y: number, ang: number, len: number, ms: string[], ecart = 16) {
  ms.forEach((m, i) => plume(e, x, y, ang + (i - (ms.length - 1) / 2) * ecart, len * (1 - Math.abs(i - (ms.length - 1) / 2) * 0.14), m));
}
/** Goutte (sang, venin, résine) au bout d'une lame. */
export const goutte = (e: Etabli, x: number, y: number, s: number, m: string) => e.at(x, y, 0, s, s, (g) => g.s('M0 -5 C3 -1 4 2 3 4.4 C2 7 -2 7 -3 4.4 C-4 2 -3 -1 0 -5 Z', m, { d: 1, rim: 0.8, lw: 1.3, wo: 0.4 }));
