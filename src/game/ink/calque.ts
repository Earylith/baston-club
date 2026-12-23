// Calques : une pièce rigide (casque, lame, épaulière…) est peinte une seule fois sur sa petite toile à elle,
// puis simplement posée à chaque image du combat. On en garde une par orientation : la lumière, elle, ne tourne
// pas avec la pièce. Sans cela, chaque image repeindrait les centaines de formes de deux équipements complets.
import { appareilLent, densiteDessin, enCombat, imageCourante } from './cadence';
import type { DC } from './dc';
import type { Cadre } from './etendue';

interface Calque {
  c: HTMLCanvasElement;
  /** origine de la pièce sur sa toile */
  ox: number;
  oy: number;
  /** orientation, sens (−1 : retournée) et taille au moment de la peindre */
  a: number;
  f: 1 | -1;
  s: number;
  vu: number;
  pile: Pile;
}
interface Pile {
  poses: Calque[];
  /** le dernier posé dans chaque sens : on le garde tant qu'il convient, pour que la lumière ne papillote pas */
  dern: [Calque | null, Calque | null];
}
/** Une pièce qui ne se déforme pas : sa place dans son propre repère, et ses toiles déjà peintes. */
export interface Rigide {
  cadre: Cadre;
  piles: Map<string, Pile>;
}
export const rigide = (cadre: Cadre): Rigide => ({ cadre, piles: new Map() });

/** Écart d'angle toléré avant de repeindre (radians) : au-delà, l'ombre ne tomberait plus du bon côté. Un appareil lent est moins exigeant. */
const TOLERE = [0.2, 0.3];
const GARDE = [0.29, 0.42];
/** Un peu plus grand que nécessaire : net même quand la caméra s'approche. Sur un écran très fin, il en faut moins. */
const aisance = () => (enCombat() ? Math.min(1.14, Math.max(1.04, 2.28 / densiteDessin())) : 1.14);
/** Jusqu'où une toile un peu petite convient encore quand la caméra s'approche : jamais moins de 2,5 pixels par point sur un écran qui en a 3. */
const assez = () => (enCombat() ? Math.min(0.97, Math.max(0.86, 2.5 / densiteDessin())) : 0.97);
/** Mémoire accordée à l'ensemble des toiles, en pixels (4 octets chacun). */
const plein = () => (densiteDessin() > 2 ? 24e6 : 15e6);
/** Toiles neuves permises par image : une pièce qui tourne vite garde un instant sa toile précédente. */
const PAR_IMAGE = [6, 2];
/** Pièces jamais vues sous cet angle : les peindre coûte autant avec ou sans toile, on en permet davantage. */
const NOUVELLES = 14;
/** Jusqu'où une toile voisine peut dépanner. */
const DEPANNE = 0.8;

const TOUS: Calque[] = [];
let pixels = 0;
let temps = 0;
let jetons = PAR_IMAGE[0];
let neuves = NOUVELLES;
let avant = 0;
let vueA = -1;
let actif = true;
/** Outil de contrôle : sans calques, tout est repeint à chaque image ; `presse` : aucune limite de toiles neuves. */
export function setCalques(oui: boolean, presse = false) {
  actif = oui;
  sansLimite = presse;
}
let sansLimite = false;
/** Outil de mesure. */
export const etatCalques = () => ({ toiles: TOUS.length, pixels, posees: temps, peintes });
let peintes = 0;

const ecart = (a: number, b: number) => {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
};

/** Jette les toiles les moins récentes, jusqu'à ne garder que cette part de la mémoire permise. */
export function menage(part = 0.7) {
  TOUS.sort((x, y) => x.vu - y.vu);
  while (pixels > plein() * part && TOUS.length) {
    const v = TOUS.shift()!;
    pixels -= v.c.width * v.c.height;
    v.pile.poses.splice(v.pile.poses.indexOf(v), 1);
    for (const i of [0, 1] as const) if (v.pile.dern[i] === v) v.pile.dern[i] = null;
    v.c.width = v.c.height = 0;
  }
}

/**
 * Pose la pièce dans le repère en cours. Renvoie false s'il faut la peindre directement
 * (hors navigateur, ou trop de pièces nouvelles d'un coup).
 */
export function poserCalque(ctx: CanvasRenderingContext2D, piece: Rigide, variante: string, peint: (g: CanvasRenderingContext2D) => void): boolean {
  if (!actif || typeof document === 'undefined') return false;
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-6) return true; // vue par la tranche : rien à montrer
  const f = det > 0 ? 1 : -1;
  // la rotation la plus proche ; ce qui reste (respiration, écrasement) se fait en posant l'image
  const a = f > 0 ? Math.atan2(m.b - m.c, m.a + m.d) : Math.atan2(m.b + m.c, m.a - m.d);
  const s = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  let pile = piece.piles.get(variante);
  if (!pile) piece.piles.set(variante, (pile = { poses: [], dern: [null, null] }));
  const cote = f > 0 ? 0 : 1;
  const l = appareilLent() ? 1 : 0;
  const sMin = s * assez();
  let q = pile.dern[cote];
  if (!q || ecart(q.a, a) > GARDE[l] || q.s < sMin || q.s > s * 1.7) {
    q = null;
    let proche: Calque | null = null;
    let e0 = Infinity;
    for (const p of pile.poses) {
      if (p.f !== f) continue;
      const e = ecart(p.a, a);
      if (e <= TOLERE[l] && p.s >= sMin && p.s <= s * 1.7 && (!q || e < ecart(q.a, a))) q = p;
      const x = e + (p.s < s ? (s / p.s - 1) * 0.6 : 0);
      if (x < e0) {
        e0 = x;
        proche = p;
      }
    }
    if (q) pile.dern[cote] = q;
    else {
      const t = performance.now();
      if (vueA !== imageCourante()) {
        vueA = imageCourante();
        jetons = PAR_IMAGE[l];
        neuves = NOUVELLES;
      } else if (!enCombat()) {
        // portraits et menus : pas d'image de combat pour rythmer le budget
        jetons = Math.min(PAR_IMAGE[0], jetons + ((t - avant) / 16) * PAR_IMAGE[0]);
        neuves = jetons;
      }
      avant = t;
      const depanne = !!proche && e0 < DEPANNE;
      if (sansLimite || (depanne ? jetons : neuves) >= 1) {
        q = peindreCalque(piece.cadre, pile, a, f, s * aisance(), peint);
        if (!q) return false;
        if (depanne) jetons--;
        else neuves--;
        pile.dern[cote] = q;
      } else if (depanne) q = proche!;
      else return false;
    }
  }
  q.vu = ++temps;
  // de la toile vers l'écran : inverse de l'orientation peinte, puis repère en cours
  const co = Math.cos(q.a) / q.s;
  const si = Math.sin(q.a) / q.s;
  const [ia, ib, ic, id] = [co, -si * f, si, co * f];
  ctx.setTransform(m.a * ia + m.c * ib, m.b * ia + m.d * ib, m.a * ic + m.c * id, m.b * ic + m.d * id, m.e, m.f);
  ctx.drawImage(q.c, -q.ox, -q.oy);
  ctx.setTransform(m);
  return true;
}

/** Numéro d'une matière, pour l'écrire dans une clé. */
const NUMEROS = new WeakMap<object, number>();
let compte = 0;
export function numero(o: object | null | undefined): number {
  if (!o) return 0;
  let n = NUMEROS.get(o);
  if (!n) NUMEROS.set(o, (n = ++compte));
  return n;
}
const BLOCS = new Map<string, Rigide>();
/** Des dessins qui ne bougent pas l'un par rapport à l'autre, gardés comme une seule pièce. `cle` : tout ce dont ils dépendent. */
export function bloc<T extends Pick<DC, 'ctx' | 'variante'>>(dc: T, cle: string, cadre: () => Cadre, peint: (dc: T) => void): void {
  if (dc.variante !== undefined) {
    let r = BLOCS.get(cle);
    if (!r) BLOCS.set(cle, (r = rigide(cadre())));
    if (poserCalque(dc.ctx, r, dc.variante, (g) => peint({ ...dc, ctx: g, variante: undefined }))) return;
  }
  peint(dc);
}

function peindreCalque(k: Cadre, pile: Pile, a: number, f: 1 | -1, s: number, peint: (g: CanvasRenderingContext2D) => void): Calque | null {
  const co = Math.cos(a) * s;
  const si = Math.sin(a) * s;
  // repère peint : x → (co, si), y → (−f·si, f·co)
  const xs = [k.x0 * co - k.y0 * f * si, k.x1 * co - k.y0 * f * si, k.x0 * co - k.y1 * f * si, k.x1 * co - k.y1 * f * si];
  const ys = [k.x0 * si + k.y0 * f * co, k.x1 * si + k.y0 * f * co, k.x0 * si + k.y1 * f * co, k.x1 * si + k.y1 * f * co];
  const ox = Math.ceil(-Math.min(...xs)) + 2;
  const oy = Math.ceil(-Math.min(...ys)) + 2;
  const w = Math.ceil(Math.max(...xs)) + ox + 2;
  const h = Math.ceil(Math.max(...ys)) + oy + 2;
  if (!(w * h < plein() / 6)) return null;
  if (pixels + w * h > plein()) menage();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.setTransform(co, si, -f * si, f * co, ox, oy);
  peint(g);
  pixels += w * h;
  peintes++;
  const q: Calque = { c, ox, oy, a, f, s, vu: ++temps, pile };
  pile.poses.push(q);
  TOUS.push(q);
  return q;
}
