// Place réellement prise par un objet dessiné (arme, tête casquée, épaulière…), dans son propre repère.
// Mesurée une seule fois, sur une petite toile : le cadre du combattant s'y ajuste, et rien n'est coupé.
import type { DC } from './dc';

export interface Cadre {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** pixels par unité de dessin, et demi-côté de la toile en unités : assez pour la plus longue lance */
const K = 0.34;
const R = 270;
const N = Math.round(2 * R * K);
const CADRES = new Map<string, Cadre>();
let toile: CanvasRenderingContext2D | null | undefined;

/** `secours` sert hors navigateur, ou si rien n'est peint. `connu` : la place donnée par les tracés, quand on la connaît sans mesurer. */
export function etendue(cle: string, dc: DC, secours: Cadre, peint: (dc: DC) => void, connu?: () => Cadre | null): Cadre {
  const deja = CADRES.get(cle);
  if (deja) return deja;
  const k = connu?.();
  if (k) {
    CADRES.set(cle, k);
    return k;
  }
  if (toile === undefined) {
    const c = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (c) c.width = c.height = N;
    toile = c?.getContext('2d', { willReadFrequently: true }) ?? null;
  }
  if (!toile) return secours;
  toile.setTransform(1, 0, 0, 1, 0, 0);
  toile.clearRect(0, 0, N, N);
  toile.setTransform(K, 0, 0, K, N / 2, N / 2);
  toile.lineJoin = 'round';
  toile.lineCap = 'round';
  toile.save();
  peint({ ...dc, ctx: toile, t: 0, crest: 0 });
  toile.restore();
  const d = toile.getImageData(0, 0, N, N).data;
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (d[(y * N + x) * 4 + 3] < 24) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const u = (p: number) => (p - N / 2) / K;
  const c = x1 < 0 ? secours : { x0: u(x0 - 1), y0: u(y0 - 1), x1: u(x1 + 2), y1: u(y1 + 2) };
  CADRES.set(cle, c);
  return c;
}

/** Le plus petit cadre qui contient les autres ; null dès que l'un d'eux est inconnu. */
export function reunir(...l: (Cadre | null)[]): Cadre | null {
  if (!l.length || l.some((c) => !c)) return null;
  const c = l as Cadre[];
  return { x0: Math.min(...c.map((q) => q.x0)), y0: Math.min(...c.map((q) => q.y0)), x1: Math.max(...c.map((q) => q.x1)), y1: Math.max(...c.map((q) => q.y1)) };
}

/** Les quatre coins d'un cadre une fois l'objet posé en (x, y), tourné (radians) et mis à l'échelle. */
export function coins(c: Cadre, x: number, y: number, a = 0, sx = 1, sy = sx): { x: number; y: number }[] {
  const [co, si] = [Math.cos(a), Math.sin(a)];
  return [[c.x0, c.y0], [c.x1, c.y0], [c.x0, c.y1], [c.x1, c.y1]].map(([u, v]) => ({ x: x + u * sx * co - v * sy * si, y: y + u * sx * si + v * sy * co }));
}
