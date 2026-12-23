// Éléments d'armure, dessinés de face dans le repère du buste (cou vers -66, taille à 0).
// Le même dessin sert à la vignette, à la vue de face et, déformé, au profil de combat.
import { clou, croc, Etabli, Fini, gemme, n1, ov, ovl, Over, poly, Pt, rond } from '../forge';
import { BUSTE } from './commun';
import { cordon, ton } from './sigles';

const NOIR = '#2A1810';
/** Suite de points brillants : rivets, clous, perles (deux traits pour tous, quel que soit leur nombre). */
export function rivets(e: Etabli, pts: Pt[], r: number, m: string) {
  const d = pts.map(([x, y]) => `M${n1(x)} ${n1(y)} L${n1(x + 0.1)} ${n1(y)}`).join(' ');
  const h = pts.map(([x, y]) => `M${n1(x - r * 0.3)} ${n1(y - r * 0.35)} L${n1(x - r * 0.2)} ${n1(y - r * 0.35)}`).join(' ');
  e.l(d, r * 2 + 1.8, 'ink').l(d, r * 2, m + '.b').l(h, r * 0.8, m + '.l');
}
/** Rangées d'arceaux : mailles, écailles, plumes. */
const rangs = (y0: number, y1: number, dx: number, dy: number, h: number, pointe = false) => {
  let d = '';
  let k = 0;
  for (let y = y0; y <= y1; y += dy, k++) for (let x = -36 + (k % 2 ? dx / 2 : 0); x <= 38; x += dx) {
    d += pointe
      ? `M${n1(x - dx / 2)} ${n1(y)} C${n1(x - dx / 2)} ${n1(y + h * 0.5)} ${n1(x - dx * 0.2)} ${n1(y + h * 0.8)} ${n1(x)} ${n1(y + h)} C${n1(x + dx * 0.2)} ${n1(y + h * 0.8)} ${n1(x + dx / 2)} ${n1(y + h * 0.5)} ${n1(x + dx / 2)} ${n1(y)} `
      : `M${n1(x - dx / 2)} ${n1(y)} C${n1(x - dx / 2)} ${n1(y + h)} ${n1(x + dx / 2)} ${n1(y + h)} ${n1(x + dx / 2)} ${n1(y)} `;
  }
  return d;
};

/* ================= Corps ================= */
export const corps = (e: Etabli, m: string, over: Over[] = [], o: Fini = {}) => e.s(BUSTE, m, { d: 6, rim: 2, lw: 2.4, over, ...o });
/** Cuirasse anatomique. */
export function musclee(e: Etabli, m: string) {
  corps(e, m, [
    ov('M-2 -46 C-4 -54 -14 -57 -24 -53 C-30 -49 -29 -41 -23 -37 C-15 -34 -5 -36 -2 -42 Z M2 -46 C4 -54 14 -57 24 -53 C30 -49 29 -41 23 -37 C15 -34 5 -36 2 -42 Z', 'l', 0.34),
    ov('M-2 -31 L-11 -32 C-13 -29 -13 -25 -11 -23 L-2 -22 Z M2 -31 L11 -32 C13 -29 13 -25 11 -23 L2 -22 Z M-2 -20 L-10 -20.6 C-12 -17 -11 -13 -9 -11 L-2 -10 Z M2 -20 L10 -20.6 C12 -17 11 -13 9 -11 L2 -10 Z', 'l', 0.26),
    ov('M-30 -34 C-23 -26 -20 -14 -20 6 L-30 6 Z', 's', 0.5),
  ]);
  e.l('M-1.4 -43 C-5 -33.6 -20 -32 -28 -41 M1.4 -43 C5 -33.6 20 -32 28 -41 M-12 -32 C-14.6 -27 -13.4 -24 -11.4 -22 C-13.4 -17 -12 -12 -9 -8 M12 -32 C14.6 -27 13.4 -24 11.4 -22 C13.4 -17 12 -12 9 -8 M-1.6 -21.6 L-11 -22 M1.6 -21.6 L11 -22 M0 -46 L0 -8', 1.5);
}
/** Lorica : cerclages d'acier, plaques de poitrine et bandes d'épaule. */
export function segments(e: Etabli, m: string, t: string, n = 4) {
  corps(e, ton(m, 0.6));
  for (let i = n - 1; i >= 0; i--) {
    const h = 44 / n;
    const y = -42 + i * h;
    const w = 32.6 - Math.max(0, y + 36) * 0.17;
    const w2 = 32.6 - Math.max(0, y + h + 36) * 0.17;
    e.s(`M${n1(-w)} ${n1(y)} C-12 ${n1(y + 5)} 12 ${n1(y + 5)} ${n1(w)} ${n1(y)} L${n1(w2)} ${n1(y + h)} C12 ${n1(y + h + 5.4)} -12 ${n1(y + h + 5.4)} ${n1(-w2)} ${n1(y + h)} Z`, m, { d: 3.2, rim: 1.4, lw: 1.7, wo: 0.8, clip: BUSTE });
  }
  e.duo((g) => {
    g.s('M1 -60 L8.4 -67.4 L18 -65 L20 -42 C14 -39.6 6 -38.6 1 -39.4 Z', m, { d: 3, rim: 1.3, lw: 1.8, wo: 0.8 });
    g.s('M18 -65.4 C27 -63 33 -54 32.6 -42 L25.6 -41 C25.8 -50 23.6 -57 17 -60 Z', m, { d: 2.6, rim: 1.3, lw: 1.8, wo: 0.8 });
    g.l('M20 -61 C25.6 -58 28.8 -51 28.6 -42', 1.2);
  });
  const attaches: Pt[] = Array.from({ length: n }, (_, i): Pt[] => [[-3.4, -36 + i * (44 / n) + 3], [3.4, -36 + i * (44 / n) + 3]]).flat();
  rivets(e, [...attaches, [-4, -56], [4, -56], [-4, -46], [4, -46], [-20.6, -56], [20.6, -56]], 1.5, t);
  e.l('M-4 -56 L4 -56 M-4 -46 L4 -46', 1.4, t + '.b');
}
/** Écailles ; `pointe` pour des feuilles ou des plumes. */
export function ecailles(e: Etabli, m: string, o: { dx?: number; pointe?: boolean; y0?: number; c?: string } = {}) {
  const dx = o.dx ?? 9;
  const h = o.pointe ? dx * 1.15 : dx * 0.95;
  const d = rangs(o.y0 ?? -66, 6, dx, dx * 0.82, h, o.pointe);
  corps(e, m, [ovl(d, 3.4, 's', 0.9), ovl(d, 1.4, 'b', 0.9, NOIR), ovl(rangs((o.y0 ?? -66) - 1.6, 6, dx, dx * 0.82, h * 0.8, o.pointe), 0.9, 'l', 0.75, o.c)]);
}
/** Cotte de mailles. */
export function mailles(e: Etabli, m: string, d0: string = BUSTE, y1 = 8) {
  const d = rangs(-68, y1, 5.2, 4, 3.6);
  e.s(d0, m, { d: 6, rim: 1.8, lw: 2.4, over: [ovl(d, 1.7, 's', 0.9), ovl(d, 0.8, 'b', 0.75, NOIR), ovl(rangs(-69, y1, 5.2, 4, 2.4), 0.7, 'l', 0.9)] });
}
/** Lamelles lacées, en rangs. */
export function lamelles(e: Etabli, m: string, lacet: string, o: { y0?: number; pas?: number } = {}) {
  const pas = o.pas ?? 10;
  const y0 = o.y0 ?? -52;
  let hz = '';
  let vt = '';
  let nd = '';
  for (let y = y0, k = 0; y <= 6; y += pas, k++) {
    hz += `M-36 ${y} C-12 ${y + 3} 12 ${y + 3} 36 ${y} `;
    for (let x = -33; x <= 33; x += 5.5) {
      vt += `M${x} ${y + 1.6} L${x} ${y + pas - 1} `;
      if ((Math.round((x + 33) / 5.5) + k) % 2 === 0) nd += `M${x + 2.7} ${y - 2.6} L${x + 2.7} ${y + 4} `;
    }
  }
  corps(e, m, [ovl(vt, 1, 'b', 0.55, NOIR), ovl(hz, 4.4, 's', 0.9), ovl(hz, 1.5, 'b', 1, NOIR), ovl(hz.replace(/M-36 (-?\d+(?:\.\d+)?) C-12 (-?\d+(?:\.\d+)?) 12 (-?\d+(?:\.\d+)?) 36 (-?\d+(?:\.\d+)?)/g, (_, a, b, c, f) => `M-36 ${+a + 2} C-12 ${+b + 2} 12 ${+c + 2} 36 ${+f + 2}`), 1.1, 'l', 0.8), ovl(nd, 2.4, 'b', 1, lacet), ovl(nd, 0.9, 'l', 0.8, lacet)]);
}
/** Plastron forgé, arête au milieu et braconnière en pointe. */
export function plastron(e: Etabli, m: string, t: string | null, bas = m) {
  corps(e, m, [ov('M0 -61 L-8 -67.5 L-18 -65 C-28 -62 -33 -53 -32 -40 C-31 -34 -29 -27 -28 -20 L0 -34 Z', 'l', 0.3), ovl('M-27 -52 C-22 -58 -14 -59 -5 -58', 2.2, 'l', 0.8)]);
  e.l('M0 -60 L0 -34', 1.7);
  e.s('M-31 -20 C-18 -23 -7 -29 0 -39 C7 -29 18 -23 31 -20 L27 6 L-27 6 Z', bas, { d: 4, rim: 1.6, lw: 2, wo: 1, clip: BUSTE, over: [ov('M0 -39 C-7 -29 -18 -23 -31 -20 L-27 6 L0 6 Z', 'l', 0.24)] });
  if (t) cordon(e, 'M-28.6 -18.4 C-17 -21 -7 -27 0 -36.4 C7 -27 17 -21 28.6 -18.4', 1.6, t);
  e.l('M0 -35 L0 -6', 1.4);
}
/** Plaques en chevron, comme une carapace. */
export function chevrons(e: Etabli, m: string, veine: string | null, n = 4) {
  corps(e, ton(m, 0.6));
  const h = 56 / n;
  for (let i = n - 1; i >= 0; i--) {
    const y = -60 + i * h;
    e.duo((g) => g.s(`M0 ${n1(y + 8)} C10 ${n1(y + 6)} 22 ${n1(y - 2)} 35 ${n1(y - 8)} L34 ${n1(y + h - 6)} C22 ${n1(y + h + 1)} 10 ${n1(y + h + 10)} 0 ${n1(y + h + 12)} Z`, m, { d: 3.2, rim: 1.4, lw: 1.8, wo: 0.8, clip: BUSTE }));
  }
  e.l('M0 -56 L0 4', 1.6);
  if (veine) {
    const d = Array.from({ length: n - 1 }, (_, i) => {
      const y = -60 + (i + 1) * h;
      return `M-30 ${n1(y - 5.6)} C-20 ${n1(y + 1)} -9 ${n1(y + 7)} 0 ${n1(y + 9)} C9 ${n1(y + 7)} 20 ${n1(y + 1)} 30 ${n1(y - 5.6)}`;
    }).join(' ');
    e.l(d, 2.2, veine + '.b').l(d, 0.8, veine + '.l');
  }
}
/** Cage thoracique : sternum et côtes, posés sur le corps. */
export function cotes(e: Etabli, m: string, n = 5) {
  for (let i = n - 1; i >= 0; i--) {
    const y = -53 + i * 9.4;
    const w = 28 - i * 1.6;
    e.duo((g) => g.s(`M2 ${y} C${w * 0.45} ${y - 5} ${w * 0.9} ${y - 3.6} ${w} ${y + 6} L${w - 2.6} ${y + 8} C${w * 0.76} ${y + 1.6} ${w * 0.4} ${y + 1} 2 ${y + 5} Z`, m, { d: 1.8, rim: 0.9, lw: 1.5, wo: 0.7 }));
  }
  e.s('M-3.8 -58 C-2 -60 2 -60 3.8 -58 L3 -14 L0 -8 L-3 -14 Z', m, { d: 1.6, rim: 0.9, lw: 1.6, wo: 0.7 });
  e.l('M-2.6 -48 L2.6 -48 M-2.6 -38 L2.6 -38 M-2.4 -28 L2.4 -28 M-2 -19 L2 -19', 1.1);
}
/** Losanges matelassés. */
export function matelasse(e: Etabli, m: string, clous: string | null, pas = 12) {
  let d = '';
  for (let x = -90; x <= 90; x += pas) d += `M${x} -70 L${x + 80} 10 M${x} -70 L${x - 80} 10 `;
  corps(e, m, [ovl(d, 2.6, 's', 0.8), ovl(d, 1, 'b', 0.7, NOIR)]);
  if (clous) {
    const pts: Pt[] = [];
    for (let k = 0; k <= 13; k++) for (let i = -6; i <= 6; i++) {
      const y = -70 + (k * pas) / 2;
      const x = i * pas + (k % 2 ? pas / 2 : 0) + (-90 % pas);
      if (Math.abs(x) < 27 - Math.max(0, y + 30) * 0.1 && y > -60 && y < 2) pts.push([x, y]);
    }
    rivets(e, pts, 1.1, clous);
  }
}
/** Étoffe : quelques plis. */
export function etoffe(e: Etabli, m: string, o: { fermee?: boolean } = {}) {
  corps(e, m, [ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z M-9 -34 C-6 -22 -7 -8 -9 6 L-3 6 C-2 -8 -3 -22 -9 -34 Z M12 -34 C16 -22 16 -8 13 6 L19 6 C21 -8 19 -22 12 -34 Z', 's', 0.55)]);
  e.l('M-20 -50 C-14 -45 -8 -43 -3 -44 M20 -50 C14 -45 8 -43 3 -44 M-9 -34 C-6 -22 -7 -8 -9 2 M12 -34 C16 -22 16 -8 13 2 M-24 -30 C-20 -20 -19 -10 -19 0', 1.2);
  if (o.fermee) e.l('M0 -58 L0 4', 1.4);
}
/** Cuir : coutures et empiècement d'épaule. */
export function cuir(e: Etabli, m: string, o: { yoke?: string } = {}) {
  corps(e, m, [ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z', 's', 0.55), ovl('M-27 -50 C-22 -57 -14 -58 -7 -57', 2, 'l', 0.55)]);
  if (o.yoke) e.s('M-34 -44 C-20 -38 -8 -42 0 -50 C8 -42 20 -38 34 -44 L36 -70 L-36 -70 Z', o.yoke, { d: 2.6, rim: 1.3, lw: 1.8, wo: 0.8, clip: BUSTE });
  e.l('M-19 -44 C-21 -30 -20 -14 -18 3 M19 -44 C21 -30 20 -14 18 3', 1.3).l('M-17 -43 L-17.8 -40 M-18.4 -36 L-18.8 -33 M-18.8 -28 L-18.8 -25 M-18.4 -20 L-18 -17 M-17.4 -12 L-17 -9 M17 -43 L17.8 -40 M18.4 -36 L18.8 -33 M18.8 -28 L18.8 -25 M18.4 -20 L18 -17 M17.4 -12 L17 -9', 1, 'soft');
}

/* ================= Encolures et bordures ================= */
export const encolure = (e: Etabli, m: string) => e.s('M-8.4 -68 C-4 -61 4 -61 8.4 -68 L13 -65.6 C6 -54.6 -6 -54.6 -13 -65.6 Z', m, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
/** Bordures des emmanchures. */
export const emmanchures = (e: Etabli, m: string) => e.duo((g) => g.s('M22 -64.4 C31 -61 34 -52 33 -38 L31.6 -31 L27.4 -32 C29.6 -44 29.4 -54 19 -60.6 Z', m, { d: 1.6, rim: 1, lw: 1.7, wo: 0.7, clip: BUSTE }));
/** Bas de la cuirasse. */
export const bordure = (e: Etabli, m: string) => e.s('M-29 -6 C-12 -2 12 -2 29 -6 L29 8 L-29 8 Z', m, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7, clip: BUSTE });
/** Col de métal. */
export function gorgerin(e: Etabli, m: string, t?: string) {
  e.s('M-20 -61 C-19 -70 -12 -73 0 -73 C12 -73 19 -70 20 -61 C17 -53 9 -48 0 -47 C-9 -48 -17 -53 -20 -61 Z', m, { d: 3, rim: 1.4, lw: 2, wo: 1 });
  e.s('M-11 -69 C-7 -72.4 7 -72.4 11 -69 C8 -63.6 -8 -63.6 -11 -69 Z', ton(m, 0.42), { d: 0, lw: 1.5, wo: 0 });
  e.l('M-17.6 -58 C-12 -52.4 -5 -51 0 -51 C5 -51 12 -52.4 17.6 -58', 1.2);
  if (t) rivets(e, [[-14, -60], [-7, -57], [0, -56], [7, -57], [14, -60]], 1.2, t);
}
/** Col droit d'une robe ou d'un manteau. */
export const colDroit = (e: Etabli, m: string, t?: string) => e.duo((g) => {
  g.s('M0.6 -45 C2.4 -54 4.6 -62 8.4 -70 C13 -72.6 20 -71.6 25 -67 C23.6 -57 16 -49 6.4 -43 Z', m, { d: 2.4, rim: 1.2, lw: 1.9, wo: 0.9 });
  g.l('M10 -66 C9.6 -59 7.6 -52 4.6 -46.4', 1.1);
  if (t) cordon(g, 'M9.6 -70 C14 -71.6 19.6 -70.4 23.6 -66.4 C21.8 -58 15 -50 6.4 -44.6', 1.5, t);
});
/** Revers en V, jusqu'à la hauteur `y`. */
export const revers = (e: Etabli, m: string, y = -32, l = 7) => {
  e.s(`M8 -68 L0 ${y - 10} L${n1(-l * 0.5)} ${y - 3} L0 ${y} L${n1(8 + l * 1.2)} -65.4 Z`, m, { d: 1.4, rim: 1, lw: 1.7, wo: 0.7 });
  e.s(`M-8 -68 L0 ${y - 10} L${n1(l * 0.5)} ${y - 3} L0 ${y} L${n1(-8 - l * 1.2)} -65.4 Z`, m, { d: 1.4, rim: 1, lw: 1.7, wo: 0.7 });
};
/** Veste croisée : le pan droit passe par-dessus. */
export function croisee(e: Etabli, m: string, bord: string, l = 6.4) {
  corps(e, m, [ov('M-30 -30 C-24 -20 -22 -8 -22 6 L-30 6 Z', 's', 0.55)]);
  e.s(`M-8 -68 L-${8 + l} -65.6 L6 -34 L12 -42 Z`, bord, { d: 1.4, rim: 1, lw: 1.7, wo: 0.7, clip: BUSTE });
  e.s('M8 -68 L18 -65 C28 -62 33 -53 32 -40 C30 -26 26 -10 25 6 L-21 6 L-19 -9 Z', m, { d: 4, rim: 1.4, lw: 1.9, wo: 0.9, clip: BUSTE, over: [ov('M14 -34 C18 -22 17 -8 15 6 L21 6 C22 -8 21 -22 14 -34 Z', 's', 0.5)] });
  e.s(`M8 -68 L${8 + l} -65.6 L-15 -6 L-24 4 L-20 -10 Z`, bord, { d: 1.4, rim: 1, lw: 1.7, wo: 0.7, clip: BUSTE });
  e.l('M14 -34 C18 -22 17 -8 15 2 M25 -44 C20 -38 14 -36 9 -37', 1.2);
}
/** Fourrure : col ou grande peau sur les épaules. */
export function fourrure(e: Etabli, m: string, grande = false) {
  if (grande) {
    e.s('M-38 -44 L-37 -57 C-32 -68 -21 -72 -9 -71 C-5 -64 5 -64 9 -71 C21 -72 32 -68 37 -57 L38 -44 L31 -48 L27 -38 L21 -46 L15 -36 L9 -46 L3 -35 L0 -44 L-3 -35 L-9 -46 L-15 -36 L-21 -46 L-27 -38 L-31 -48 Z', m, { d: 4, rim: 1.7, lw: 2.1, wo: 1 });
    e.l('M-28 -62 L-24 -53 M-19 -65 L-16 -55 M-10 -63 L-8 -54 M0 -60 L0 -52 M10 -63 L8 -54 M19 -65 L16 -55 M28 -62 L24 -53', 1.3);
  } else {
    e.s('M-26 -58 C-24 -70 -14 -75 -8 -72 C-4 -65 4 -65 8 -72 C14 -75 24 -70 26 -58 L20 -58 L18 -49 L12 -55 L7 -45 L3 -53 L0 -44 L-3 -53 L-7 -45 L-12 -55 L-18 -49 L-20 -58 Z', m, { d: 3, rim: 1.5, lw: 2, wo: 0.9 });
    e.l('M-18 -66 L-15 -58 M-9 -65 L-7 -57 M9 -65 L7 -57 M18 -66 L15 -58', 1.2);
  }
}
/** Capuche rabattue autour du cou. */
export function capucheBasse(e: Etabli, m: string, t?: string) {
  e.s('M-24 -60 C-23 -72 -10 -75 0 -75 C10 -75 23 -72 24 -60 C20 -50 9 -44 0 -43 C-9 -44 -20 -50 -24 -60 Z', m, { d: 3.4, rim: 1.5, lw: 2, wo: 1 });
  e.s('M-13 -68 C-8 -72 8 -72 13 -68 C10 -58 3 -54 0 -53 C-3 -54 -10 -58 -13 -68 Z', ton(m, 0.42), { d: 0, lw: 1.5, wo: 0 });
  e.l('M-20 -61 C-14 -52 -6 -48.6 0 -48 M20 -61 C14 -52 6 -48.6 0 -48', 1.2);
  if (t) cordon(e, 'M-22.4 -58 C-18 -50 -8 -45.6 0 -44.8 C8 -45.6 18 -50 22.4 -58', 1.5, t);
}
/** Écharpe nouée. */
export function echarpe(e: Etabli, m: string) {
  e.s('M4 -52 L13 -50 L18 -24 L11 -27 L7 -22 L4 -30 Z', m, { d: 2, rim: 1, lw: 1.7, wo: 0.7 });
  e.s('M-19 -64 C-17 -73 17 -73 19 -64 C18 -55 10 -50 0 -49 C-10 -50 -18 -55 -19 -64 Z', m, { d: 3, rim: 1.4, lw: 1.9, wo: 0.9 });
  e.l('M-16 -62 C-9 -55 5 -54 15 -59 M-11 -69 C-4 -64 6 -64 12 -67', 1.2);
}
/** Lacets croisés au milieu du buste. */
export const lacets = (e: Etabli, m: string, y0 = -60, y1 = -26, x = 0) => {
  let d = '';
  for (let y = y0; y < y1; y += 7) d += `M${x - 4} ${y} L${x + 4} ${y + 6} M${x + 4} ${y} L${x - 4} ${y + 6} `;
  e.l(`M${x} ${y0 - 2} L${x} ${y1 + 2}`, 1.5, 'ink').l(d, 3, 'ink').l(d, 1.5, m + '.b');
};
/** Boutons ou agrafes. */
export const boutons = (e: Etabli, m: string, y0 = -56, y1 = -10, n = 5, x = 0, r = 2) => rivets(e, Array.from({ length: n }, (_, i): Pt => [x, y0 + ((y1 - y0) * i) / (n - 1)]), r, m);
/** Sangle en travers du buste ; `dir` 1 : de l'épaule gauche à la hanche droite. */
export function sangle(e: Etabli, m: string, boucle: string | null, dir: 1 | -1 = 1, l = 7) {
  e.at(0, 0, 0, dir, 1, (g) => {
    g.s(`M${-26 - l * 0.1} ${-58 - l * 0.3} L${-26 + l} ${-60 - l * 0.7} L${20 + l * 0.6} ${-6 - l * 0.2} L${20 - l * 0.4} ${4} Z`, m, { d: 2.2, rim: 1.1, lw: 1.8, wo: 0.8, clip: BUSTE });
    if (boucle) g.at(-1, -30, 51, 1, 1, (h) => {
      h.s(`M-5 ${-l * 0.86} L5 ${-l * 0.86} L5 ${l * 0.86} L-5 ${l * 0.86} Z M-2 ${-l * 0.42} L-2 ${l * 0.42} L2.4 ${l * 0.42} L2.4 ${-l * 0.42} Z`, boucle, { d: 1.2, rim: 0.9, lw: 1.5, wo: 0.6, rule: 'evenodd' });
    });
  });
}
/** Harnais : deux sangles et leur anneau. */
export function harnais(e: Etabli, m: string, t: string, anneau = true) {
  e.duo((g) => {
    g.s('M-29 -60 L-19 -66 L25 -5 L17 4 Z', m, { d: 2.4, rim: 1.2, lw: 1.9, wo: 0.9, clip: BUSTE });
    g.l('M-22.4 -60.6 L19.6 -1.4', 1, 'soft');
  });
  rivets(e, [[-19, -57], [19, -57], [-13, -49], [13, -49], [13, -15], [-13, -15]], 1.5, t);
  if (anneau) e.s(`${rond(0, -32, 8.4)} ${rond(0, -32, 4.6)}`, t, { d: 1.8, rim: 1.1, lw: 1.8, wo: 0.8, rule: 'evenodd' });
}
/** Fissures ou veines qui luisent. */
export const fissures = (e: Etabli, d: string, m: string, l = 2) => e.l(d, l + 2, 'ink').l(d, l, m + '.b').l(d, l * 0.4, m + '.l');
/** Rangée de crocs pendus à un cordon. */
export function crocs(e: Etabli, m: string, fil: string, y = -50, n = 5, h = 9) {
  const x = (i: number) => -15 + (30 * i) / (n - 1);
  const yy = (i: number) => y + Math.cos(((i - (n - 1) / 2) / ((n - 1) / 2)) * 1.2) * 7 - 2;
  cordon(e, 'M' + Array.from({ length: n }, (_, i) => `${n1(x(i))} ${n1(yy(i))}`).join(' L'), 1.4, fil);
  for (let i = 0; i < n; i++) croc(e, x(i), yy(i), 0, 5, h * (1 - Math.abs(i - (n - 1) / 2) * 0.1), m);
}
/** Broche ronde à pierre. */
export function broche(e: Etabli, x: number, y: number, r: number, m: string, gem: string) {
  e.s(rond(x, y, r), m, { d: 1.8, rim: 1, lw: 1.7, wo: 0.8 });
  gemme(e, x, y, r * 0.55, r * 0.7, gem);
}
/** Liseré sur un tracé. */
export const galon = (e: Etabli, d: string, m: string, l = 1.8) => cordon(e, d, l, m);

/* ================= Manches et bas (vignette) ================= */
export type Manche = 'longue' | 'large' | 'courte' | 'mailles' | 'bouffante' | 'lanieres' | 'aucune';
export function manches(e: Etabli, t: Manche, m: string, b: string) {
  if (t === 'aucune') return;
  e.duo((g) => {
    if (t === 'longue' || t === 'large') {
      const L = t === 'large';
      g.s(L ? 'M18 -65 C33 -64 41 -54 45 -40 L60 -4 C56 4 44 8 36 5 L28 -30 Z' : 'M18 -65 C33 -64 40 -54 43 -40 L49 -6 C45 -1 38 0 33 -2 L28 -30 Z', m, { d: 4.4, rim: 1.6, lw: 2.3 });
      g.l(L ? 'M36 -46 C40 -32 46 -16 50 0 M32 -32 C36 -20 39 -10 41 2' : 'M35 -46 C38 -34 41 -20 42 -8', 1.2);
      g.s(L ? 'M60 -4 C56 4 44 8 36 5 L34.6 -1.6 C43 1 53 -2 57.6 -10 Z' : 'M49 -6 C45 -1 38 0 33 -2 L32 -8 C37 -6.4 43 -7.6 47.8 -12 Z', b, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
    } else if (t === 'courte' || t === 'mailles') {
      const d = 'M18 -65 C33 -64 42 -55 45 -41 L47 -29 C42 -24 36 -23 30 -25 L27 -44 Z';
      if (t === 'mailles') mailles(g, m, d);
      else {
        g.s(d, m, { d: 4, rim: 1.6, lw: 2.3 });
        g.l('M35 -50 C38 -42 39 -36 39 -28', 1.2);
      }
      g.s('M47 -29 C42 -24 36 -23 30 -25 L29.4 -30.6 C35 -29 41 -30.4 45.8 -35.4 Z', b, { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.7 });
    } else if (t === 'bouffante') {
      g.s('M18 -65 C36 -70 50 -58 48 -44 C47 -36 43 -31 37 -30 L28 -32 Z', m, { d: 4, rim: 1.6, lw: 2.3, over: [ov('M24 -64 C34 -60 40 -48 38 -32 L34 -31 C36 -46 31 -57 21 -62 Z M35 -66 C44 -60 47 -50 44 -36 L41 -33 C44 -48 40 -58 32 -65 Z', 'b', 1, b)] });
      g.l('M23 -63 C33 -58 38 -46 36 -31 M33 -66 C43 -59 46 -48 42 -34', 1.2);
      g.s('M39 -29 L29 -31 L29 -26 L38 -24 Z', b, { d: 1, rim: 0.8, lw: 1.6, wo: 0.6 });
    } else {
      for (const [x, y, a] of [[27, -52, -4], [33, -55, -16], [38, -58, -28]] as const) g.at(x, y, a, 1, 1, (h) => {
        h.s('M-4 -4 L4 -4 L4.2 19 C3.6 23 -3.6 23 -4.2 19 Z', m, { d: 1.8, rim: 1, lw: 1.8, wo: 0.8 });
        clou(h, 0, 15, 1.8, b);
      });
    }
  });
}
export type Bas = 'pteruges' | 'tassettes' | 'robe' | 'pans' | 'tabard' | 'peau' | 'basque' | 'lamelles' | 'mailles' | 'aucun';
export function bas(e: Etabli, t: Bas, m: string, b: string, c = 'C') {
  switch (t) {
    case 'pteruges':
      for (let i = -3; i < 3; i++) e.at(i * 8 + 4, 2, -(i + 0.5) * 3.4, 1, 1, (g) => g.s('M-4.2 -4 L4.2 -4 L4.6 24 C4 28 -4 28 -4.6 24 Z', ton(m, 0.72), { d: 1.8, rim: 0.8, lw: 1.8, wo: 0.8 }));
      for (let i = -3; i <= 3; i++) e.at(i * 8, 0, -i * 3.4, 1, 1, (g) => {
        g.s('M-4.4 -4 L4.4 -4 L4.8 16 C4 20.4 -4 20.4 -4.8 16 Z', m, { d: 2, rim: 1.1, lw: 1.9, wo: 0.8 });
        clou(g, 0, 12.6, 2, b);
      });
      return;
    case 'tassettes':
      e.duo((g) => {
        g.s('M4 16 L30 11 L35 26 C27 32 14 33 6 30 Z', m, { d: 3, rim: 1.4, lw: 2, wo: 0.9 });
        g.s('M3 6 L28 2 L32 16 C24 21 12 22 4 20 Z', m, { d: 3, rim: 1.4, lw: 2, wo: 0.9 });
        g.s('M1 -5 L26 -7 L29 6 C22 10 10 11 2 10 Z', m, { d: 3, rim: 1.4, lw: 2, wo: 0.9 });
        rivets(g, [[6, 5], [24, 1], [8, 15], [27, 11], [10, 25], [30, 20.6]], 1.4, b);
      });
      return;
    case 'robe':
      e.s('M-25 -4 L25 -4 C32 9 38 23 42 37 C18 44 -18 44 -42 37 C-38 23 -32 9 -25 -4 Z', m, { d: 7, rim: 1.8, lw: 2.4, over: [ov('M-12 2 C-16 16 -19 28 -20 42 L-11 43 C-10 28 -9 14 -12 2 Z M9 2 C12 16 14 28 14 43 L22 42 C21 28 16 14 9 2 Z', 's', 0.65)] });
      e.l('M-12 2 C-16 16 -19 28 -20 40 M9 2 C12 16 14 28 14 41 M-24 6 C-29 16 -32 26 -34 36 M24 6 C29 16 32 26 34 36', 1.3);
      e.s('M-42 37 C-18 44 18 44 42 37 L40.2 30.4 C18 37 -18 37 -40.2 30.4 Z', b, { d: 1.4, rim: 1, lw: 1.8, wo: 0.8 });
      return;
    case 'pans':
      e.s('M-22 -2 L22 -2 L26 33 L-26 33 Z', ton(m, 0.4), { d: 0, lw: 2 });
      e.duo((g) => {
        g.s('M1 -5 L25 -5 C33 9 38 22 41 36 C31 41 20 42 9 40 Z', m, { d: 6, rim: 1.7, lw: 2.3, over: [ov('M16 0 C22 14 26 26 27 41 L34 39 C32 24 26 10 16 0 Z', 's', 0.6)] });
        g.l('M16 0 C22 14 26 26 27 38', 1.3);
        galon(g, 'M3 -3 L10.6 38 C21 40 31 39 39.4 35', b, 1.8);
      });
      return;
    case 'tabard':
      e.duo((g) => g.s('M8 -4 L26 -6 C29 4 31 12 32 20 C24 24 16 24 10 22 Z', c, { d: 3, rim: 1.3, lw: 2, wo: 0.9 }));
      e.s('M-12 -4 L12 -4 L14 32 L0 39 L-14 32 Z', m, { d: 4, rim: 1.5, lw: 2.1 });
      galon(e, 'M-10.4 0 L-12 30.6 L0 36.4 L12 30.6 L10.4 0', b, 1.7);
      return;
    case 'peau':
      e.s('M-27 -6 L27 -6 L34 14 L28 13 L27 24 L20 16 L15 28 L9 17 L4 30 L0 18 L-5 29 L-9 17 L-15 27 L-20 16 L-27 23 L-28 13 L-34 14 Z', m, { d: 4, rim: 1.6, lw: 2.2 });
      e.l('M-22 2 L-24 11 M-13 3 L-14 14 M-4 3 L-4 15 M5 3 L5 15 M14 3 L15 14 M23 2 L25 11', 1.3);
      return;
    case 'basque':
      e.duo((g) => {
        g.s('M0 -5 L25 -6 C30 2 33 9 34 17 C24 23 11 23 1 16 Z', m, { d: 4, rim: 1.5, lw: 2.2 });
        g.l('M12 -2 C16 6 18 12 18 19', 1.2);
        galon(g, 'M2 14.6 C11 21 24 20.6 32.8 15.6', b, 1.7);
      });
      return;
    case 'mailles':
      mailles(e, m, 'M-25 -5 L25 -5 C28 4 30 13 31 21 L23 19 L16 25 L8 21 L0 26 L-8 21 L-16 25 L-23 19 L-31 21 C-30 13 -28 4 -25 -5 Z', 26);
      return;
    case 'lamelles':
      for (const s of [-1, 1]) e.at(0, 0, 0, s, 1, (g) => {
        for (const k of [2, 1, 0]) {
          g.s(`M${2 + k} ${-5 + k * 10} L${26 + k * 2.4} ${-7 + k * 10} L${29 + k * 2.4} ${5 + k * 10} L${3 + k} ${8 + k * 10} Z`, m, { d: 2.4, rim: 1.2, lw: 1.9, wo: 0.8 });
          const d = [8, 15, 22].map((x) => `M${x + k} ${k * 10 - 0.4 - (x - 2) * 0.09} L${x + k} ${k * 10 + 4.6 - (x - 2) * 0.09}`).join(' ');
          g.l(d, 2.2, b + '.b');
        }
      });
      return;
    default:
  }
}
/** Ceinture de la vignette (en jeu, c'est celle de la tenue qui se voit). */
export function ceinture(e: Etabli, m: string, b: string, forme: 'boucle' | 'disque' | 'noeud' | 'corde' | 'plaque' = 'boucle') {
  if (forme === 'corde') {
    cordon(e, 'M-23 -1 C-8 3 8 3 23 -1', 4, m);
    e.l('M-18 -1.4 L-15 2.4 M-11 0 L-8 3.6 M-4 0.6 L-1 4 M4 0.6 L7 4 M11 0 L14 3.6', 1);
    cordon(e, 'M4 3 C6 10 3 16 6 22 M7 3 C11 9 10 14 13 19', 2.4, m);
    return;
  }
  e.s('M-23.6 -6 C-9 -3 9 -3 23.6 -6 L24.4 3.4 C9 6.6 -9 6.6 -24.4 3.4 Z', m, { d: 2.4, rim: 1.2, lw: 2, wo: 0.9 });
  if (forme === 'boucle') e.s('M-7 -6.4 L7 -6.4 L7 6.6 L-7 6.6 Z M-3.4 -2.6 L-3.4 2.8 L3.4 2.8 L3.4 -2.6 Z', b, { d: 1.4, rim: 1, lw: 1.7, wo: 0.8, rule: 'evenodd' });
  else if (forme === 'disque') {
    e.s(rond(0, 0, 8), b, { d: 2, rim: 1.1, lw: 1.8, wo: 0.8 });
    e.s(rond(0, 0, 4.2), b, { d: 1, rim: 0.8, lw: 1.2, wo: 0.3 });
  } else if (forme === 'plaque') {
    e.s('M-13 -6.6 L13 -6.6 L10 7 L0 11 L-10 7 Z', b, { d: 2.2, rim: 1.2, lw: 1.9, wo: 0.8 });
  } else {
    e.s('M4 2 L12 0 L15 21 L9 19 L6 23 Z', m, { d: 1.8, rim: 1, lw: 1.7, wo: 0.7 });
    e.s('M-1 -5 C5 -9 12 -6 11 0 C11 6 3 7 -1 4 Z', m, { d: 1.6, rim: 1, lw: 1.7, wo: 0.7 });
  }
}
/** Intérieur du col, vu par l'encolure (vignette). */
export const doublure = (e: Etabli, m: string) => e.s('M-14 -62 C-12 -71.6 12 -71.6 14 -62 L10 -54 L-10 -54 Z', m, { d: 0, lw: 2.2 });
/** Pointe, clou long. */
export const pointe = (e: Etabli, x: number, y: number, rot: number, w: number, h: number, m: string) => e.at(x, y, rot, 1, 1, (g) => g.s(poly([[-w / 2, 1], [w / 2, 1], [0, -h]]), m, { d: 1.4, rim: 0.9, lw: 1.6, wo: 0.7 }));
