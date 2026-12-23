// La forge : une arme ou une pièce d'équipement est une liste de formes, préparée une seule fois
// puis repeinte à chaque image. Les ornements (gemme, aile, crâne, flamme…) servent à tous les slots.
import { ink, INK, INK_SOFT, Mat, MatRaw, mixRgb, RGB, shp, ShpOpts, solid } from './core';
import { poserCalque, rigide, Rigide } from './calque';
import type { DC } from './dc';
import { type Cadre, reunir } from './etendue';
import { RAW, RawKey, rawOf } from './palette';

/** Matières propres à la pièce dessinée : A accent, M matière du rang, T garniture du rang… */
export type Pal = Record<string, MatRaw>;
type Tone = 'b' | 's' | 'l';
/** Forme peinte à l'intérieur d'une autre, sans contour (reflet, biseau, gravure). */
export interface Over {
  p: Path2D | string;
  m?: string;
  t?: Tone;
  a?: number;
  /** trait plutôt qu'aplat */
  w?: number;
}
type OverPret = Omit<Over, 'p'> & { p: Path2D };
export type Op =
  | { k: 's'; p: Path2D; m: string; o: ShpOpts; over?: OverPret[]; place: Cadre | null }
  | { k: 'l'; p: Path2D; w: number; c: string; place: Cadre | null }
  /** `fixe` : ne dépend ni de l'heure, ni du visage, ni des mouvements */
  | { k: 'f'; f: (dc: DC, pal: Pal, far: boolean) => void; fixe?: boolean; /** ne change qu'avec l'expression */ visage?: boolean; place: Cadre | null };

/* ---------- matières ---------- */
const SHADES = new WeakMap<MatRaw, Map<number, MatRaw>>();
/** Même matière, plus sombre (k < 1) ou plus claire (k > 1). */
export function nuance(raw: MatRaw, k: number): MatRaw {
  let m = SHADES.get(raw);
  if (!m) SHADES.set(raw, (m = new Map()));
  let v = m.get(k);
  if (!v) {
    const f = (c: RGB): RGB => (k < 1 ? mixRgb([34, 22, 24], c, k) : mixRgb(c, [255, 250, 240], Math.min(0.9, k - 1)));
    v = [f(raw[0]), f(raw[1]), f(raw[2])];
    m.set(k, v);
  }
  return v;
}
/** « steel », « #AA3344 », « A » (palette de la pièce), « M*0.7 » (plus sombre). */
export function matiere(ref: string, pal: Pal): MatRaw {
  const star = ref.indexOf('*');
  const key = star < 0 ? ref : ref.slice(0, star);
  const raw = pal[key] ?? (key in RAW ? RAW[key as RawKey] : rawOf(key[0] === '#' ? key : '#8C959F'));
  return star < 0 ? raw : nuance(raw, Number(ref.slice(star + 1)));
}
const couleur = (dc: DC, ref: string, pal: Pal, far: boolean): string => {
  if (ref === 'ink') return INK;
  if (ref === 'soft') return INK_SOFT;
  if (ref.startsWith('rgba') || ref.startsWith('rgb(')) return ref;
  const dot = ref.lastIndexOf('.');
  const tone = dot > 0 && 'bsl'.includes(ref.slice(dot + 1)) ? (ref.slice(dot + 1) as Tone) : null;
  const m = (far ? dc.mf : dc.m)(matiere(tone ? ref.slice(0, dot) : ref, pal));
  return m[tone ?? 'b'];
};

/* ---------- tracés ---------- */
export type Pt = [number, number];
export const n1 = (v: number) => Math.round(v * 100) / 100;
export const poly = (pts: Pt[], close = true) => 'M' + pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join(' L') + (close ? ' Z' : '');
/** Courbe qui passe par tous les points. */
export function courbe(pts: Pt[], close = false, k = 1 / 6): string {
  const n = pts.length;
  const at = (i: number) => (close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C${n1(p1[0] + (p2[0] - p0[0]) * k)} ${n1(p1[1] + (p2[1] - p0[1]) * k)} ${n1(p2[0] - (p3[0] - p1[0]) * k)} ${n1(p2[1] - (p3[1] - p1[1]) * k)} ${n1(p2[0])} ${n1(p2[1])}`;
  }
  return d + (close ? ' Z' : '');
}
/** Le même tracé, chaque point déplacé par `f` (tracés en coordonnées absolues M, L, C, Q). */
export function deplace(d: string, f: (x: number, y: number) => Pt): string {
  let i = 0;
  let px = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    if (i++ % 2 === 0) {
      px = Number(n);
      return '@';
    }
    const [x, y] = f(px, Number(n));
    return `${n1(x)} ${n1(y)}`;
  }).replace(/@[ ,]*/g, '');
}
/** Une forme et son reflet de l'autre côté de l'axe. */
export const deux = (d: string) => `${d} ${deplace(d, (x, y) => [-x, y])}`;
/** Rond ou ovale, en courbes (suit les déformations et les reflets). */
export const rond = (x: number, y: number, rx: number, ry = rx): string => {
  const [a, b] = [rx * 0.5523, ry * 0.5523];
  const q = (dx: number, dy: number) => `${n1(x + dx)} ${n1(y + dy)}`;
  return `M${q(rx, 0)} C${q(rx, b)} ${q(a, ry)} ${q(0, ry)} C${q(-a, ry)} ${q(-rx, b)} ${q(-rx, 0)} C${q(-rx, -b)} ${q(-a, -ry)} ${q(0, -ry)} C${q(a, -ry)} ${q(rx, -b)} ${q(rx, 0)} Z`;
};
const CACHE = new Map<string, Path2D>();
export const pp = (d: string | Path2D): Path2D => {
  if (typeof d !== 'string') return d;
  let p = CACHE.get(d);
  if (!p) CACHE.set(d, (p = new Path2D(d)));
  return p;
};

/** Place prise par un tracé (tous ses points, poignées des courbes comprises). */
function placeDe(d: string): Cadre {
  const n = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let i = 0; i + 1 < n.length; i += 2) {
    const [x, y] = [Number(n[i]), Number(n[i + 1])];
    c.x0 = Math.min(c.x0, x);
    c.x1 = Math.max(c.x1, x);
    c.y0 = Math.min(c.y0, y);
    c.y1 = Math.max(c.y1, y);
  }
  return c;
}
const placee = (c: Cadre, m: DOMMatrix): Cadre => {
  const P = [[c.x0, c.y0], [c.x1, c.y0], [c.x0, c.y1], [c.x1, c.y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const [X, Y] = [P.map((p) => p[0]), P.map((p) => p[1])];
  return { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y) };
};
export const elargie = (c: Cadre | null, k: number): Cadre | null => c && { x0: c.x0 - k, y0: c.y0 - k, x1: c.x1 + k, y1: c.y1 + k };
const commune = (a: Cadre | null, b: Cadre | null): Cadre | null => (a && b ? { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) } : a ?? b);

/* ---------- l'établi ---------- */
export interface Fini extends Omit<ShpOpts, 'clip'> {
  over?: Over[];
  clip?: string | Path2D;
}
export class Etabli {
  ops: Op[] = [];
  private mx: DOMMatrix | null = null;
  /** place du dernier tracé ; inconnue pour un tracé fourni tout fait */
  private place: Cadre | null = null;
  /** déformation des tracés (vue de profil d'une pièce dessinée de face) */
  constructor(private warp: ((x: number, y: number) => Pt) | null = null) {}

  /** Le tracé, placé dans le groupe en cours. */
  trace(d: string | Path2D): Path2D {
    if (typeof d === 'string') {
      if (this.warp) {
        const m = this.mx;
        const w = this.warp;
        const t = deplace(d, (x, y) => {
          if (m) [x, y] = [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
          return w(x, y);
        });
        this.place = placeDe(t);
        return pp(t);
      }
      this.place = this.mx ? placee(placeDe(d), this.mx) : placeDe(d);
    } else this.place = null;
    if (!this.mx) return pp(d);
    const p = new Path2D();
    p.addPath(pp(d), this.mx);
    return p;
  }
  /** Forme pleine : trait d'encre, ombre propre (profondeur d), liseré de lumière. */
  s(d: string | Path2D, m: string, o: Fini = {}): this {
    const { over, clip, ...rest } = o;
    const p = this.trace(d);
    let place = this.place;
    const c = clip && this.trace(clip);
    if (c) place = place && commune(place, this.place);
    this.ops.push({
      k: 's', p, m, place: elargie(place, (rest.lw ?? 1.9) + (rest.wo ?? 1.4) + 0.6),
      o: { d: 2, rim: 1, lw: 1.9, ...rest, ...(c ? { clip: c } : {}) },
      over: over?.map((v) => ({ ...v, p: this.trace(v.p) })),
    });
    return this;
  }
  /** Trait. Couleur : « ink », « soft », « steel.l », « rgba(…) ». */
  l(d: string | Path2D, w: number, c = 'soft'): this {
    const p = this.trace(d);
    this.ops.push({ k: 'l', p, w, c, place: elargie(this.place, w / 2 + 0.6) });
    return this;
  }
  /** Trait cerné d'encre : rune, corde, veine. */
  ll(d: string | Path2D, w: number, c: string): this {
    return this.l(d, w + 2.2, 'ink').l(d, w, c);
  }
  /** Un point, placé dans le groupe en cours. */
  point(x: number, y: number): Pt {
    const m = this.mx;
    const q: Pt = m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : [x, y];
    return this.warp ? this.warp(q[0], q[1]) : q;
  }
  /** Place du dernier tracé. */
  vu(): Cadre | null {
    return this.place;
  }
  /** Dessin animé : refait à chaque image. `place` : celle qu'il occupe, mouvement compris. */
  f(f: (dc: DC, pal: Pal, far: boolean) => void, place: Cadre | null = null, visage = false): this {
    this.ops.push({ k: 'f', f, place, visage });
    return this;
  }
  /** Dessin particulier mais immobile, à l'intérieur des formes voisines. */
  fixe(f: (dc: DC, pal: Pal, far: boolean) => void): this {
    this.ops.push({ k: 'f', f, fixe: true, place: null });
    return this;
  }
  /** Dessine un groupe ailleurs : déplacement, rotation (degrés), échelle. */
  at(x: number, y: number, rot: number, sx: number, sy: number, g: (e: Etabli) => void): this {
    const prev = this.mx;
    this.mx = (prev ?? new DOMMatrix()).translate(x, y).rotate(rot).scale(sx, sy);
    g(this);
    this.mx = prev;
    return this;
  }
  /** Le groupe et son reflet. */
  duo(g: (e: Etabli) => void): this {
    return this.at(0, 0, 0, -1, 1, g).at(0, 0, 0, 1, 1, g);
  }
}
/** Surcouche d'une forme : aplat clair ou sombre. */
export const ov = (d: string, t: Tone, a = 1, m?: string): Over => ({ p: d, t, a, m });
export const ovl = (d: string, w: number, t: Tone, a = 1, m?: string): Over => ({ p: d, t, a, w, m });

const CADRES = new WeakMap<Op[], { c: Cadre | null }>();
/** Place prise par une liste de formes ; null si une partie animée ne l'annonce pas. */
export function cadreDe(ops: Op[]): Cadre | null {
  let k = CADRES.get(ops);
  if (!k) {
    const l = ops.filter((o) => !(o.k === 'f' && o.fixe)).map((o) => o.place).filter((p) => !p || p.x1 > p.x0);
    CADRES.set(ops, (k = { c: reunir(...l) }));
  }
  return k.c;
}
/** Rien ne s'y anime, sauf ce qui suit l'expression du visage. */
export const immobile = (ops: Op[]) => ops.every((o) => o.k !== 'f' || o.fixe || o.visage);

/** Une liste découpée : les suites de formes immobiles, gardées en calques, et ce qui bouge entre elles. */
interface Morceau {
  ops: Op[];
  calque: Rigide | null;
}
const MORCEAUX = new WeakMap<Op[], Morceau[]>();
function morceaux(ops: Op[]): Morceau[] {
  let l = MORCEAUX.get(ops);
  if (l) return l;
  l = [];
  let suite: Op[] = [];
  const clore = () => {
    if (!suite.length) return;
    let poids = 0;
    let sure = true;
    const c: Cadre = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const o of suite) {
      if (o.k === 'f') continue;
      poids += o.k === 'l' ? 1 : 6 + (o.over?.length ?? 0);
      if (!o.place) sure = false;
      else if (o.place.x1 > o.place.x0) {
        c.x0 = Math.min(c.x0, o.place.x0);
        c.y0 = Math.min(c.y0, o.place.y0);
        c.x1 = Math.max(c.x1, o.place.x1);
        c.y1 = Math.max(c.y1, o.place.y1);
      }
    }
    l!.push({ ops: suite, calque: sure && poids >= 7 && c.x1 > c.x0 ? rigide(c) : null });
    suite = [];
  };
  for (const o of ops) {
    if (o.k === 'f' && !o.fixe) {
      clore();
      l.push({ ops: [o], calque: null });
    } else suite.push(o);
  }
  clore();
  MORCEAUX.set(ops, l);
  return l;
}
/** Peint une liste de formes ; en combat, ce qui est immobile n'est peint qu'une fois. */
export function peindre(dc: DC, ops: Op[], pal: Pal, far = false) {
  if (dc.variante === undefined) return peindreTout(dc, ops, pal, far);
  const cle = far ? dc.variante + 'L' : dc.variante;
  for (const m of morceaux(ops)) {
    if (m.calque && poserCalque(dc.ctx, m.calque, cle, (g) => peindreTout({ ...dc, ctx: g, variante: undefined }, m.ops, pal, far))) continue;
    peindreTout(dc, m.ops, pal, far);
  }
}
function peindreTout(dc: DC, ops: Op[], pal: Pal, far: boolean) {
  const ctx = dc.ctx;
  const mm = far ? dc.mf : dc.m;
  for (const o of ops) {
    if (o.k === 'f') {
      o.f(dc, pal, far);
      continue;
    }
    if (o.k === 'l') {
      ink(ctx, o.p, o.w, couleur(dc, o.c, pal, far));
      continue;
    }
    const c = mm(matiere(o.m, pal));
    const over = o.over;
    shp(ctx, o.p, c, over
      ? {
          ...o.o,
          extra: (g) => {
            for (const v of over) {
              const vm: Mat = v.m ? mm(matiere(v.m, pal)) : c;
              if (v.a !== undefined) g.globalAlpha = v.a;
              if (v.w) ink(g, v.p, v.w, vm[v.t ?? 'l']);
              else solid(g, v.p, vm[v.t ?? 'l']);
              g.globalAlpha = 1;
            }
          },
        }
      : o.o);
  }
}
/** Prépare une liste de formes au premier affichage. */
export function pose(g: (e: Etabli) => void, warp: ((x: number, y: number) => Pt) | null = null): () => Op[] {
  let ops: Op[] | null = null;
  return () => {
    if (!ops) {
      const e = new Etabli(warp);
      g(e);
      ops = e.ops;
    }
    return ops;
  };
}

/* ================= Ornements ================= */
const TAU = Math.PI * 2;
/** Pierre taillée, à facettes. */
export function gemme(e: Etabli, x: number, y: number, w: number, h: number, m: string) {
  const T = (k: number): Pt[] => [[0, -h * k], [w * k, -h * 0.36 * k], [w * k, h * 0.36 * k], [0, h * k], [-w * k, h * 0.36 * k], [-w * k, -h * 0.36 * k]];
  const o = T(1);
  const i = T(0.5);
  e.at(x, y, 0, 1, 1, (g) => {
    g.s(poly(o), m, {
      d: Math.min(2, w * 0.4), rim: 0.7, lw: 1.5, wo: 0.8,
      over: [ov(poly([o[0], o[1], i[1], i[0]]), 'l', 0.75), ov(poly([o[3], o[4], i[4], i[3]]), 's', 0.8), ovl(poly(i), 0.7, 'l', 0.9)],
    });
  });
}
/** Clou, rivet. */
export const clou = (e: Etabli, x: number, y: number, r: number, m: string) => e.s(rond(x, y, r), m, { d: r * 0.5, rim: 0.6, lw: 1, wo: 0.3 });
export const clous = (e: Etabli, pts: Pt[], r: number, m: string) => pts.forEach(([x, y]) => clou(e, x, y, r, m));
/** Bague autour d'un manche. */
export const bague = (e: Etabli, y: number, h: number, w: number, m: string) =>
  e.s(`M${-w} ${y - h / 2} L${w} ${y - h / 2} C${w + 1.2} ${y - h / 4} ${w + 1.2} ${y + h / 4} ${w} ${y + h / 2} L${-w} ${y + h / 2} C${-w - 1.2} ${y + h / 4} ${-w - 1.2} ${y - h / 4} ${-w} ${y - h / 2} Z`, m, { d: 1, rim: 0.8, lw: 1.4, wo: 0.6 });
/** Plume. */
export function plume(e: Etabli, x: number, y: number, rot: number, len: number, m: string) {
  const k = len / 36;
  e.at(x, y, rot, k, k, (g) => {
    g.s('M0 2 C-6 -8 -8 -22 -3 -36 C1 -30 2 -28 3 -24 L6 -26 C6 -16 5 -6 0 2 Z', m, { d: 2, rim: 0.8, lw: 1.5 / k ** 0.4, wo: 0.6 });
    g.l('M0 4 C-1 -8 -2 -20 -2 -30 M-0.6 -8 L3.6 -13 M-1.2 -15 L3.4 -20 M-1 -10 L-4.6 -15', 0.9);
  });
}
/** Aile déployée vers +x. */
export function aile(e: Etabli, x: number, y: number, rot: number, s: number, m: string, dir: 1 | -1 = 1) {
  e.at(x, y, rot, s * dir, s, (g) => {
    g.s('M0 3 C2 -14 14 -26 36 -30 C33 -26 32 -23 33 -20 C29 -20 27 -17 28 -13 C23 -13 21 -10 22 -6 C17 -7 15 -4 15 0 C10 -1 5 1 0 3 Z', m, {
      d: 2.4, rim: 1.1, lw: 1.9, wo: 1,
      over: [ov('M0 3 C2 -14 14 -26 36 -30 C22 -22 10 -12 0 3 Z', 'l', 0.4)],
    });
    g.l('M3 -2 C10 -14 20 -22 33 -20 M4 0 C10 -8 18 -13 28 -13 M5 1 C10 -4 15 -7 22 -6', 1.1);
  });
}
/** Crâne de face, mâchoire comprise. */
export function crane(e: Etabli, x: number, y: number, s: number, m: string, yeux?: string) {
  e.at(x, y, 0, s, s, (g) => {
    g.s('M-9 1 C-10.5 -9 -5 -13 0 -13 C5 -13 10.5 -9 9 1 C8.6 3.4 7 4.6 5.4 5 L5 10.5 C3 12.4 -3 12.4 -5 10.5 L-5.4 5 C-7 4.6 -8.6 3.4 -9 1 Z', m, {
      d: 3, rim: 1.1, lw: 1.7, wo: 0.9, over: [ov('M-9 1 C-6 6 -5.4 5 -5 10.5 L-10 12 Z', 's', 0.6)],
    });
    g.l('M-3 -9.6 C-1 -10.6 1 -10.6 3 -9.6', 0.9);
    const creux = g.trace('M-6.6 -1.6 C-6.4 -5 -1.8 -4.6 -1.7 -1.4 C-1.9 1.6 -6 2 -6.6 -1.6 Z M6.6 -1.6 C6.4 -5 1.8 -4.6 1.7 -1.4 C1.9 1.6 6 2 6.6 -1.6 Z M-1.3 4.4 L0 1.6 L1.3 4.4 Z');
    g.fixe((dc) => solid(dc.ctx, creux, '#22140E'));
    if (yeux) g.l('M-4.2 -1.4 L-4.1 -1.3 M4.2 -1.4 L4.1 -1.3', 2.3, yeux);
    g.l('M-2.6 7.4 L-2.6 11 M0 7.4 L0 11.4 M2.6 7.4 L2.6 11', 0.9);
  });
}
/** Trou sombre dans le métal, bord éclairé. */
export function trou(e: Etabli, d: string, col = '#22140E') {
  const p = e.trace(d);
  e.fixe((dc) => {
    solid(dc.ctx, p, col);
    ink(dc.ctx, p, 0.8, 'rgba(255,255,255,.28)');
  });
}
/** Flamme à deux tons ; elle respire un peu. */
export function flamme(e: Etabli, x: number, y: number, s: number, dehors = 'fire', dedans = 'gemY') {
  const out = g2At(e, x, y, s, 'M0 2 C-11 -3 -12 -15 -5 -25 C-5 -19 -2 -17 0 -20 C3 -27 1 -33 -2 -39 C9 -33 15 -21 12 -10 C10.4 -3 6 1 0 2 Z');
  const place = elargie(e.vu(), 5);
  const inn = g2At(e, x, y, s, 'M0 0 C-6 -3 -6 -10 -2 -15 C-1 -11 1 -11 2 -14 C3 -17 3 -20 2 -23 C7 -18 8 -11 7 -7 C6 -3 3 0 0 0 Z');
  const [bx, by] = e.point(x, y);
  e.f((dc, pal, far) => {
    const mm = far ? dc.mf : dc.m;
    const c = dc.ctx;
    c.save();
    c.translate(bx, by);
    c.scale(1 + Math.sin(dc.t * 11 + x) * 0.04, 1 + Math.sin(dc.t * 9 + y) * 0.07);
    c.translate(-bx, -by);
    shp(c, out, mm(matiere(dehors, pal)), { d: 1.6 * s, rim: 0.8, lw: 1.7, wo: 0.8 });
    solid(c, inn, mm(matiere(dedans, pal)).l);
    c.restore();
  }, place);
}
const g2At = (e: Etabli, x: number, y: number, s: number, d: string) => {
  let p!: Path2D;
  e.at(x, y, 0, s, s, (g) => (p = g.trace(d)));
  return p;
};
/** Éclair. */
export const eclairD = 'M3 -16 L-6 1 L-0.6 1 L-4 16 L7 -3 L1.2 -3 L6 -16 Z';
export const eclair = (e: Etabli, x: number, y: number, rot: number, s: number, m: string) => e.at(x, y, rot, s, s, (g) => g.s(eclairD, m, { d: 1.2, rim: 0.8, lw: 1.5 / s ** 0.5, wo: 0.6 }));
/** Étoile à n branches. */
export const etoileD = (n: number, R: number, r: number, rot = -Math.PI / 2) =>
  poly(Array.from({ length: n * 2 }, (_, i) => [Math.cos(rot + (i * Math.PI) / n) * (i % 2 ? r : R), Math.sin(rot + (i * Math.PI) / n) * (i % 2 ? r : R)] as Pt));
export const etoile = (e: Etabli, x: number, y: number, R: number, m: string, n = 4, k = 0.36) => e.at(x, y, 0, 1, 1, (g) => g.s(etoileD(n, R, R * k), m, { d: 1, rim: 0.6, lw: 1.3, wo: 0.5 }));
/** Soleil : disque et rayons. */
export function soleil(e: Etabli, x: number, y: number, R: number, m: string, coeur: string, n = 10) {
  e.at(x, y, 0, 1, 1, (g) => {
    g.s(etoileD(n, R, R * 0.66), m, { d: 1.8, rim: 1, lw: 1.7, wo: 0.9 });
    g.s(rond(0, 0, R * 0.55), m, { d: 1.6, rim: 1, lw: 1.4, wo: 0.5 });
    gemme(g, 0, 0, R * 0.26, R * 0.34, coeur);
  });
}
/** Croissant de lune ouvert vers +x (rayon R, creux k). */
export const luneD = (R: number, k = 0.55, a = 1.05) => {
  const x = Math.cos(a) * R;
  const y = Math.sin(a) * R;
  const arc = (r: number, cx: number, a0: number, a1: number, n: number): Pt[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = a0 + ((a1 - a0) * i) / n;
      return [cx + Math.cos(t) * r, Math.sin(t) * r];
    });
  const cx = R * k;
  const r = Math.hypot(x - cx, y);
  const b = Math.atan2(y, x - cx);
  return poly([...arc(R, 0, a, TAU - a, 18), ...arc(r, cx, TAU - b, b, 14)]);
};
export const lune = (e: Etabli, x: number, y: number, rot: number, R: number, m: string, k = 0.55, a = 1.05) =>
  e.at(x, y, rot, 1, 1, (g) => g.s(luneD(R, k, a), m, { d: R * 0.16, rim: 1, lw: 1.7, wo: 0.8 }));
/** Corne ou défense, cerclée ; pointe vers le haut et +x. */
export function corne(e: Etabli, x: number, y: number, rot: number, s: number, m: string, dir: 1 | -1 = 1) {
  e.at(x, y, rot, s * dir, s, (g) => {
    g.s('M-6 2 C-6 -12 2 -24 18 -34 C14 -22 12 -8 7 3 C3 5 -3 5 -6 2 Z', m, { d: 2.6, rim: 1, lw: 1.8, wo: 0.9 });
    g.l('M-5 -5 C-1 -3 4 -2 9 -3 M-2 -13 C2 -11 6 -10 11 -11 M3 -20 C6 -18 9 -17 13 -18', 1);
  });
}
/** Griffe, croc : pointe vers le bas. */
export const croc = (e: Etabli, x: number, y: number, rot: number, w: number, h: number, m: string) =>
  e.at(x, y, rot, 1, 1, (g) => g.s(`M${-w / 2} 0 L${w / 2} 0 C${w / 2} ${h * 0.45} ${w * 0.25} ${h * 0.8} ${-w * 0.2} ${h} C${-w * 0.1} ${h * 0.6} ${-w * 0.45} ${h * 0.35} ${-w / 2} 0 Z`, m, { d: w * 0.22, rim: 0.7, lw: 1.4, wo: 0.6 }));
/** Feuille. */
export const feuille = (e: Etabli, x: number, y: number, rot: number, s: number, m: string) =>
  e.at(x, y, rot, s, s, (g) => {
    g.s('M0 0 C-3.6 -4 -4.4 -11 0 -17 C4.4 -11 3.6 -4 0 0 Z', m, { d: 1.2, rim: 0.7, lw: 1.3, wo: 0.5 });
    g.l('M0 -1 L0 -13', 0.8);
  });
/** Maillons le long d'une ligne. */
export function chaine(e: Etabli, pts: Pt[], r: number, m: string) {
  let d = '';
  const L: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / (r * 1.7)));
    for (let j = 0; j < n; j++) L.push([a[0] + ((b[0] - a[0]) * (j + 0.5)) / n, a[1] + ((b[1] - a[1]) * (j + 0.5)) / n]);
  }
  for (const [x, y] of L) d += `M${n1(x + r)} ${n1(y)} C${n1(x + r)} ${n1(y + r)} ${n1(x - r)} ${n1(y + r)} ${n1(x - r)} ${n1(y)} C${n1(x - r)} ${n1(y - r)} ${n1(x + r)} ${n1(y - r)} ${n1(x + r)} ${n1(y)} Z `;
  e.l(d, r * 0.95 + 1.4, 'ink').l(d, r * 0.7, m + '.b').l(d, r * 0.24, m + '.l');
}
/** Serpent enroulé : corps en tube, tête en losange. */
export function serpent(e: Etabli, d: string, w: number, m: string, tete: [number, number, number] | null, oeil = 'gemR') {
  e.l(d, w + 2.6, 'ink').l(d, w, m + '.s').l(d, w * 0.62, m + '.b').l(d, w * 0.2, m + '.l');
  if (tete) {
    e.at(tete[0], tete[1], tete[2], w / 5, w / 5, (g) => {
      g.s('M0 3 C-4 1 -5 -3 -3.4 -7 C-2 -11 2 -11 3.4 -7 C5 -3 4 1 0 3 Z', m, { d: 1.2, rim: 0.8, lw: 1.4, wo: 0.5 });
      g.l('M-1.8 -5.4 L-1.7 -5.2 M1.8 -5.4 L1.7 -5.2', 1.5, oeil + '.b');
    });
  }
}
/** Gravures le long d'un axe vertical : petits signes anguleux. */
export function runes(e: Etabli, x: number, y0: number, y1: number, n: number, s: number, c: string, graine = 0) {
  const G = ['M0 -4 L0 4 M-3 -1 L3 -3', 'M-3 4 L0 -4 L3 4 M-2 1 L2 1', 'M-2 -4 L-2 4 M-2 -4 L3 0 L-2 1', 'M-3 -4 L3 4 M3 -4 L-3 4', 'M0 4 L0 -4 L3 -1 M0 -4 L-3 -1', 'M-2 4 L-2 -4 L3 -1 L-2 1 L3 4'];
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * (n === 1 ? 0.5 : i / (n - 1)));
    e.at(x, y, 0, s, s, (g) => g.l(G[(i * 2 + graine) % G.length], 3.2, 'ink').l(G[(i * 2 + graine) % G.length], 1.7, c));
  }
}
/** Flocon de givre. */
export const flocon = (e: Etabli, x: number, y: number, s: number, c: string) => {
  const d = [0, 60, 120].map((a) => {
    const [cx, sx] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    const q = (r: number, t: number): string => `${n1(cx * r - sx * t)} ${n1(sx * r + cx * t)}`;
    return `M${q(-9, 0)} L${q(9, 0)} M${q(5, 0)} L${q(8, 3)} M${q(5, 0)} L${q(8, -3)} M${q(-5, 0)} L${q(-8, 3)} M${q(-5, 0)} L${q(-8, -3)}`;
  }).join(' ');
  e.at(x, y, 0, s, s, (g) => g.l(d, 3, 'ink').l(d, 1.5, c));
};
/** Roue dentée. */
export const engrenageD = (n: number, R: number, r: number) =>
  poly(Array.from({ length: n * 4 }, (_, i) => {
    const a = ((i + 0.5) / (n * 4)) * TAU;
    const k = i % 4 === 1 || i % 4 === 2 ? R : r;
    return [Math.cos(a) * k, Math.sin(a) * k] as Pt;
  }));
/** Tête de lion de face, stylisée. */
export function lion(e: Etabli, x: number, y: number, s: number, m: string) {
  e.at(x, y, 0, s, s, (g) => {
    g.s(etoileD(9, 13, 9.4), m + '*0.8', { d: 2, rim: 0.8, lw: 1.6, wo: 0.7 });
    g.s('M-6.4 -5 C-5 -9 5 -9 6.4 -5 C7 0 5 6 0 9 C-5 6 -7 0 -6.4 -5 Z', m, { d: 1.8, rim: 0.9, lw: 1.3, wo: 0.5 });
    g.l('M-4.4 -3 L-1.6 -1.8 M4.4 -3 L1.6 -1.8 M-1.6 2.4 L1.6 2.4 L0 4 Z M0 4 L0 6 M-2.6 7 L2.6 7', 1.2, 'ink');
  });
}
/** Tête de loup ou d'ours de face. */
export function tete(e: Etabli, x: number, y: number, s: number, m: string, espece: 'loup' | 'ours' | 'taureau' | 'belier', yeux = 'gemY') {
  e.at(x, y, 0, s, s, (g) => {
    if (espece === 'loup') g.s('M-9 -14 L-4 -8 L4 -8 L9 -14 L10 -2 C9 3 5 6 3 11 L0 13 L-3 11 C-5 6 -9 3 -10 -2 Z', m, { d: 2.6, rim: 1, lw: 1.7, wo: 0.8 });
    if (espece === 'ours') g.s('M-9 -8 C-12 -13 -5 -15 -4 -10 L4 -10 C5 -15 12 -13 9 -8 C11 -2 9 3 5 6 L4 11 L-4 11 L-5 6 C-9 3 -11 -2 -9 -8 Z', m, { d: 2.6, rim: 1, lw: 1.7, wo: 0.8 });
    if (espece === 'taureau') {
      g.duo((h) => h.s('M6 -7 C13 -7 17 -12 16 -19 C20 -12 18 -2 8 -1 Z', 'bone', { d: 1.6, rim: 0.8, lw: 1.5, wo: 0.6 }));
      g.s('M-7 -9 L7 -9 C9 -4 7 2 5 6 L4 12 L-4 12 L-5 6 C-7 2 -9 -4 -7 -9 Z', m, { d: 2.4, rim: 1, lw: 1.6, wo: 0.8 });
    }
    if (espece === 'belier') {
      g.s('M-6 -9 L6 -9 C8 -4 6 3 4 7 L3 12 L-3 12 L-4 7 C-6 3 -8 -4 -6 -9 Z', m, { d: 2.4, rim: 1, lw: 1.6, wo: 0.8 });
      g.duo((h) => {
        const d = 'M5 -8 C13 -14 21 -7 18 2 C16 8 8 7 9 1 C10 -3 14 -2 13 1';
        h.l(d, 7.4, 'ink').l(d, 5, 'bone.s').l(d, 3, 'bone.b').l(d, 1, 'bone.l');
      });
    }
    g.l('M-5.6 -3.6 L-2 -1.8 M5.6 -3.6 L2 -1.8', 1.5, 'ink');
    g.l('M-3.6 -1.4 L-3.5 -1.3 M3.6 -1.4 L3.5 -1.3', 1.8, yeux + '.b');
    g.l(espece === 'loup' ? 'M-1.6 8.6 L1.6 8.6 L0 10.4 Z M-2.4 5 L-1 8 M2.4 5 L1 8' : 'M-2 7 L2 7 M-1.6 9.4 L-1.5 9.4 M1.6 9.4 L1.5 9.4 M0 4 L0 7', 1.3, 'ink');
  });
}
/** Couronne de lauriers ouverte vers le haut. */
export function laurier(e: Etabli, x: number, y: number, R: number, m: string, n = 5) {
  e.at(x, y, 0, 1, 1, (g) => {
    for (const d of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 - d * (0.35 + i * 0.42);
      feuille(g, Math.cos(a) * R, Math.sin(a) * R, (a * 180) / Math.PI + (d > 0 ? -30 : 210), R / 26, m);
    }
  });
}
