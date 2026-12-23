// Finition peinte d'une figure entière (combattant, familier).
// La figure est d'abord dessinée à part, puis traitée d'un seul tenant : ombre portée au sol, contour épais
// de bande dessinée, ombre propre hachurée du côté opposé à la lumière, et lumière de la scène sur l'arête.
// Tout est à bords francs, comme les décors peints. Sur un appareil modeste, la figure est dessinée telle quelle.
import { appareilLent, finImage, imageCourante, nouvelleImage } from './cadence';
import { INK, inkQuality } from './core';
import { inkScene, InkSceneId } from './palette';

interface SceneLight {
  /** ombre propre, posée en « produit » */
  shade: string;
  shadeA: number;
  /** lumière principale, sur l'arête tournée vers elle */
  rim: string;
  rimA: number;
  /** lumière d'appoint venant du côté opposé (lune, reflet du sable) */
  back: string;
  backA: number;
  /** force de l'ombre portée au sol */
  castA: number;
}
const LIGHTS: Record<InkSceneId, SceneLight> = {
  colosseum: { shade: '#A4627A', shadeA: 0.62, rim: '#FFF0B8', rimA: 0.66, back: '#F2A85C', backA: 0.3, castA: 0.28 },
  canyon: { shade: '#8E4658', shadeA: 0.66, rim: '#FFD08A', rimA: 0.72, back: '#E2603A', backA: 0.38, castA: 0.34 },
  dojo: { shade: '#5A5494', shadeA: 0.7, rim: '#FFB765', rimA: 0.78, back: '#7FA8F0', backA: 0.5, castA: 0.52 },
  cour: { shade: '#A4627A', shadeA: 0.5, rim: '#FFF4C8', rimA: 0.6, back: '#F2B56C', backA: 0.24, castA: 0.26 },
  neutre: { shade: '#A4627A', shadeA: 0.5, rim: '#FFF6DA', rimA: 0.55, back: '#F2B56C', backA: 0.2, castA: 0.23 },
};
/** Direction de la lumière à l'écran (la même que celle des matières). */
const L = { x: 0.5, y: -0.866 };

const LAYERS = new Map<string, HTMLCanvasElement>();
function layer(name: string, w: number, h: number): CanvasRenderingContext2D {
  let c = LAYERS.get(name);
  if (!c) {
    c = document.createElement('canvas');
    LAYERS.set(name, c);
  }
  if (c.width < w || c.height < h) {
    c.width = Math.ceil(Math.max(c.width, w) / 64) * 64;
    c.height = Math.ceil(Math.max(c.height, h) / 64) * 64;
  }
  const x = c.getContext('2d')!;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  x.clearRect(0, 0, w, h);
  return x;
}

/** Hachures de plume, posées seulement dans l'ombre propre. */
const HACHURES = new Map<number, HTMLCanvasElement>();
function hatch(step: number): HTMLCanvasElement {
  const n = Math.max(5, Math.round(step));
  const deja = HACHURES.get(n);
  if (deja) return deja;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const x = c.getContext('2d')!;
  x.strokeStyle = INK;
  x.lineWidth = Math.max(0.8, n * 0.17);
  for (const o of [-n, 0, n]) {
    x.beginPath();
    x.moveTo(o - 1, n + 1);
    x.lineTo(o + n + 1, -1);
    x.stroke();
  }
  HACHURES.set(n, c);
  return c;
}

/* ---------- silhouettes et images fantômes ---------- */
/** Image d'impact : tant que ce ton est posé, les figures ne sont plus que des silhouettes à arête vive. */
let FLAT: { fill: string; edge: string } | null = null;
/** Pendant une image d'impact : seules les silhouettes comptent, on ne dessine pas les marques d'état. */
export const isInkFlat = (): boolean => FLAT !== null;
export function setInkFlat(f: { fill: string; edge: string } | null): void {
  FLAT = f;
}
/** Silhouette laissée derrière un combattant rapide (coordonnées de l'appelant). */
export interface Ghost {
  canvas: HTMLCanvasElement;
  sw: number;
  sh: number;
  x: number;
  y: number;
  w: number;
  h: number;
}
const GHOSTS: Ghost[] = [];
const POOL: HTMLCanvasElement[] = [];
let poolAt = 0;
/** Images fantômes capturées depuis le dernier appel. */
export function takeGhosts(): Ghost[] {
  return GHOSTS.splice(0, GHOSTS.length);
}

export interface FinishOpts {
  /** taille d'une unité du dessin, dans le repère de l'appelant */
  unit: number;
  /** ligne de sol, dans le repère de l'appelant */
  groundY: number;
  /** cadre de la figure, dans le repère de l'appelant */
  box: { x0: number; y0: number; x1: number; y1: number };
  /** point fixe de la figure (ses pieds) : les hachures le suivent au lieu de glisser sur elle */
  pied?: { x: number; y: number };
  /** force de l'ombre portée (0 = aucune) */
  cast?: number;
  alpha?: number;
  /** couleur de l'image fantôme à garder de cette figure */
  ghost?: string | null;
  /** éclair blanc du coup reçu, suie du feu, givre du gel (de 0 à 1) : posés d'un seul tenant sur toute la figure */
  teinte?: { eclair?: number; suie?: number; givre?: number };
  /** la figure elle-même (sa pose), quand elle est au repos : un appareil lent peut reprendre une fois son dessin précédent */
  repos?: object | null;
}
type Peintre = (c: CanvasRenderingContext2D) => void;
interface Figure {
  m: DOMMatrix;
  o: FinishOpts;
  draw: Peintre;
  apres?: () => void;
  /** cadre à l'écran, en pixels ; largeur nulle : hors de l'écran */
  x0: number;
  y0: number;
  w: number;
  h: number;
  k: number;
  /** coin de sa case sur la planche */
  ax: number;
  ay: number;
}

/** Pendant un combat, les figures d'une même image sont mises de côté, puis finies ensemble : cela coûte bien moins. */
let LOT: Figure[] | null = null;
export function ouvrirLot(): void {
  LOT = [];
  nouvelleImage();
}
export function fermerLot(ctx: CanvasRenderingContext2D): void {
  const l = LOT;
  LOT = null;
  if (l?.length) finir(ctx, l, appareilLent());
  finImage();
}

/** Le dernier dessin fini d'une figure : sa case sur la planche, sa place à l'écran, et le point où elle posait les pieds. */
interface Reste {
  image: number;
  fin: HTMLCanvasElement;
  sil: HTMLCanvasElement | null;
  ax: number;
  ay: number;
  w: number;
  h: number;
  x0: number;
  y0: number;
  px: number;
  py: number;
  k: number;
}
const RESTES = new WeakMap<object, Reste>();
/** Les pieds de la figure, à l'écran. */
const pieds = ({ o, m }: Figure): [number, number] => {
  const p = o.pied ?? { x: (o.box.x0 + o.box.x1) / 2, y: o.groundY };
  return [m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f];
};
/** Sur un appareil lent, la moitié (en surface) des figures au repos reprend son dessin de l'image d'avant ; l'autre moitié, la fois suivante. */
function reprises(figs: Figure[]): Map<Figure, Reste> {
  const n = imageCourante();
  const calmes = figs.filter((f) => f.o.repos && !f.o.ghost && !f.o.teinte);
  let reste = calmes.reduce((s, f) => s + f.w * f.h, 0) * 0.62;
  const out = new Map<Figure, Reste>();
  for (const f of calmes) {
    const r = RESTES.get(f.o.repos!);
    if (!r || r.image !== n - 1 || Math.abs(f.k / r.k - 1) > 0.03 || f.w * f.h > reste) continue;
    reste -= f.w * f.h;
    out.set(f, r);
  }
  return out;
}

/**
 * Dessine une figure avec sa finition. `draw` reçoit un contexte dont la transformation prolonge celle de `ctx` :
 * le dessin s'écrit donc exactement comme s'il allait droit à l'écran. `apres` : ce qui se pose par-dessus la figure.
 */
export function drawFinished(ctx: CanvasRenderingContext2D, o: FinishOpts, draw: Peintre, apres?: () => void): void {
  if (typeof document === 'undefined' || (inkQuality() === 'low' && !o.teinte && !(LOT && appareilLent()))) {
    // Le dessin déplace le repère sans le remettre : sans cette sauvegarde, tout ce qui suit sort de l'écran.
    ctx.save();
    draw(ctx);
    ctx.restore();
    apres?.();
    return;
  }
  const m = ctx.getTransform();
  // cadre à l'écran, borné à la toile
  const pts = [
    [o.box.x0, o.box.y0],
    [o.box.x1, o.box.y0],
    [o.box.x0, o.box.y1],
    [o.box.x1, o.box.y1],
  ].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const x0 = Math.max(-24, Math.floor(Math.min(...pts.map((p) => p[0]))));
  const y0 = Math.max(-24, Math.floor(Math.min(...pts.map((p) => p[1]))));
  const w = Math.min(ctx.canvas.width + 24, Math.ceil(Math.max(...pts.map((p) => p[0])))) - x0;
  const h = Math.min(ctx.canvas.height + 24, Math.ceil(Math.max(...pts.map((p) => p[1])))) - y0;
  const vue = w >= 4 && h >= 4;
  const f: Figure = { m, o, draw, apres, x0, y0, w: vue ? w : 0, h: vue ? h : 0, k: Math.hypot(m.a, m.b) * o.unit, ax: 0, ay: 0 };
  if (LOT) LOT.push(f);
  else finir(ctx, [f]);
}

/** Largeur maximale d'une planche : au-delà, on passe à la ligne. */
const PLANCHE = 4000;
/** Décalages réguliers tout autour d'un point. */
const TOUR = (n: number) => Array.from({ length: n }, (_, i) => [Math.cos(((i + 0.5) / n) * Math.PI * 2), Math.sin(((i + 0.5) / n) * Math.PI * 2)]);
const TOUR_ENCRE = TOUR(8);
/** Épaisseur du trait d'encre, que la lumière doit sauter. */
const TRAIT = 2.6;

function finir(ctx: CanvasRenderingContext2D, toutes: Figure[], lent = false): void {
  const vues = toutes.filter((f) => f.w);
  const reprise = lent && !FLAT ? reprises(vues) : new Map<Figure, Reste>();
  const figs = vues.filter((f) => !reprise.has(f));
  const basse = inkQuality() === 'low';
  // deux jeux de planches finies, à tour de rôle : celles de l'image d'avant restent lisibles
  const tour = lent ? imageCourante() & 1 : 0;
  const suites = () => {
    for (const f of toutes) if (!f.w) suite(f);
  };
  const suite = (f: Figure) => {
    if (!f.apres) return;
    ctx.save();
    ctx.setTransform(f.m);
    f.apres();
    ctx.restore();
  };
  if (!vues.length) return suites();
  // une case par figure, côte à côte
  let [X, Y, rang, W] = [0, 0, 0, 0];
  for (const f of figs) {
    if (X && X + f.w > PLANCHE) {
      X = 0;
      Y += rang;
      rang = 0;
    }
    f.ax = X;
    f.ay = Y;
    X += f.w;
    rang = Math.max(rang, f.h);
    W = Math.max(W, X);
  }
  const H = Y + rang;
  const k = Math.max(...figs.map((f) => f.k));
  const li = LIGHTS[inkScene()];
  const poser = (d: CanvasRenderingContext2D, s: CanvasRenderingContext2D, x = 0, y = 0) => d.drawImage(s.canvas, 0, 0, W, H, x, y, W, H);

  /** À l'écran : d'abord toutes les ombres portées, puis les figures dans l'ordre ; celles au repos reprennent leur dernier dessin. */
  const composer = (fin: HTMLCanvasElement, sil: HTMLCanvasElement | null) => {
    const n = imageCourante();
    const places = vues.map((f) => {
      const r = reprise.get(f);
      if (!r) {
        const [px, py] = pieds(f);
        if (lent && f.o.repos) RESTES.set(f.o.repos, { image: n, fin, sil, ax: f.ax, ay: f.ay, w: f.w, h: f.h, x0: f.x0, y0: f.y0, px, py, k: f.k });
        return { f, fin, sil, ax: f.ax, ay: f.ay, w: f.w, h: f.h, x: f.x0, y: f.y0, z: 1 };
      }
      const [px, py] = pieds(f);
      const z = Math.abs(f.k / r.k - 1) < 0.004 ? 1 : f.k / r.k;
      let x = px - (r.px - r.x0) * z;
      let y = py - (r.py - r.y0) * z;
      // calé sur les pixels : le trait reste net d'une image à l'autre
      if (z === 1) [x, y] = [Math.round(x), Math.round(y)];
      return { f, fin: r.fin, sil: r.sil, ax: r.ax, ay: r.ay, w: r.w, h: r.h, x, y, z };
    });
    if (!basse) {
      ctx.save();
      const a0 = ctx.globalAlpha;
      for (const { f, sil, ax, ay, w, h, x, y, z } of places) {
        const cast = f.o.cast ?? 1;
        if (cast <= 0 || !sil) continue;
        const GY = f.m.b * ((f.o.box.x0 + f.o.box.x1) / 2) + f.m.d * f.o.groundY + f.m.f;
        ctx.globalAlpha = a0 * li.castA * cast * (f.o.alpha ?? 1);
        // le soleil est derrière, à droite : l'ombre s'allonge vers nous et vers la gauche
        ctx.setTransform(1, 0, 0.5, -0.24, 0.5 * (y - GY) + x, GY - 0.24 * (y - GY));
        ctx.drawImage(sil, ax, ay, w, h, 0, 0, w * z, h * z);
      }
      ctx.restore();
    }
    for (const { f, fin, ax, ay, w, h, x, y, z } of places) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha *= f.o.alpha ?? 1;
      ctx.drawImage(fin, ax, ay, w, h, x, y, w * z, h * z);
      ctx.restore();
      suite(f);
    }
    suites();
  };

  // 1. les figures, à part
  const fig = layer(basse ? `fin${tour}` : 'fig', W, H);
  for (const f of figs) {
    const m = f.m;
    fig.save();
    fig.beginPath();
    fig.rect(f.ax, f.ay, f.w, f.h);
    fig.clip();
    fig.setTransform(m.a, m.b, m.c, m.d, m.e - f.x0 + f.ax, m.f - f.y0 + f.ay);
    f.draw(fig);
    fig.restore();
    if (f.o.teinte && !FLAT) teindre(fig, f);
  }
  if (basse && !FLAT) return composer(fig.canvas, null);

  // 2. leurs silhouettes
  const sil = layer(`sil${tour}`, W, H);
  poser(sil, fig);
  sil.globalCompositeOperation = 'source-in';
  sil.fillStyle = INK;
  sil.fillRect(0, 0, W, H);

  for (const { o, m, x0, y0, w, h, ax, ay } of figs) {
    if (!o.ghost) continue;
    const c = POOL[poolAt] ?? (POOL[poolAt] = document.createElement('canvas'));
    poolAt = (poolAt + 1) % 10;
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    x.drawImage(sil.canvas, ax, ay, w, h, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = o.ghost;
    x.fillRect(0, 0, w, h);
    GHOSTS.push({ canvas: c, sw: w, sh: h, x: (x0 - m.e) / m.a, y: (y0 - m.f) / m.d, w: w / m.a, h: h / m.d });
  }
  if (FLAT) {
    // silhouettes franches, soulignées du côté de la lumière
    const teinte = (nom: string, col: string) => {
      const t = layer(nom, W, H);
      poser(t, sil);
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = col;
      t.fillRect(0, 0, W, H);
      return t;
    };
    const bord = teinte('shade', FLAT.edge);
    const plein = teinte('rim', FLAT.fill);
    for (const f of figs) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bord.canvas, f.ax, f.ay, f.w, f.h, f.x0 + L.x * 5 * k, f.y0 + L.y * 5 * k, f.w, f.h);
      ctx.drawImage(plein.canvas, f.ax, f.ay, f.w, f.h, f.x0, f.y0, f.w, f.h);
      ctx.restore();
      suite(f);
    }
    return suites();
  }

  /**
   * Bande comprise entre deux décalages de la silhouette, à l'opposé d'une direction : l'arête tournée vers elle.
   * Partir de l'épaisseur du trait (`de`) laisse l'encre intacte.
   */
  const band = (name: string, dx: number, dy: number, de: number, a: number, color: string) => {
    const b = layer(name, W, H);
    poser(b, sil, -dx * de * k, -dy * de * k);
    b.globalCompositeOperation = 'destination-out';
    poser(b, sil, -dx * a * k, -dy * a * k);
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = color;
    b.fillRect(0, 0, W, H);
    return b;
  };

  // 3. ombre propre du côté opposé à la lumière, hachurée à la plume
  const shade = band('shade', -L.x, -L.y, 0, 14, li.shade);
  const pat = k > 0.42 ? shade.createPattern(hatch(6.2 * k), 'repeat') : null;
  if (pat) {
    shade.globalCompositeOperation = 'source-atop';
    shade.globalAlpha = 0.34;
    shade.fillStyle = pat;
    // case par case : les hachures partent des pieds de chaque figure et la suivent
    for (const f of figs) {
      const p = f.o.pied ?? { x: (f.o.box.x0 + f.o.box.x1) / 2, y: f.o.groundY };
      pat.setTransform?.(new DOMMatrix([1, 0, 0, 1, Math.round(f.m.a * p.x + f.m.c * p.y + f.m.e - f.x0 + f.ax), Math.round(f.m.b * p.x + f.m.d * p.y + f.m.f - f.y0 + f.ay)]));
      shade.fillRect(f.ax, f.ay, f.w, f.h);
    }
  }
  fig.globalCompositeOperation = 'multiply';
  fig.globalAlpha = li.shadeA;
  poser(fig, shade);
  // 4. lumière d'appoint, puis lumière de la scène, juste à l'intérieur du trait
  fig.globalCompositeOperation = 'source-atop';
  if (li.backA > 0) {
    fig.globalAlpha = li.backA;
    poser(fig, band('rim', -0.94, 0.34, TRAIT, TRAIT + 2.4, li.back));
  }
  fig.globalAlpha = li.rimA;
  poser(fig, band('rim', L.x, L.y, TRAIT, TRAIT + 4.2, li.rim));
  // 5. le bas du corps s'assombrit près du sol
  fig.globalAlpha = 1;
  const sols = figs.map((f) => f.m.b * ((f.o.box.x0 + f.o.box.x1) / 2) + f.m.d * f.o.groundY + f.m.f - f.y0);
  figs.forEach((f, i) => {
    const gy = sols[i] + f.ay;
    const g = fig.createLinearGradient(0, gy - 66 * f.k, 0, gy);
    g.addColorStop(0, 'rgba(60,24,30,0)');
    g.addColorStop(1, 'rgba(60,24,30,.34)');
    fig.fillStyle = g;
    const y0 = Math.max(f.ay, gy - 66 * f.k);
    fig.fillRect(f.ax, y0, f.w, Math.max(0, Math.min(f.ay + f.h, gy + 14 * f.k) - y0));
  });

  // 6. le contour épais, puis la figure par-dessus
  const fin = layer(`fin${tour}`, W, H);
  for (const [x, y] of TOUR_ENCRE) poser(fin, sil, (x * 2.1 - L.x * 0.9) * k, (y * 2.1 - L.y * 0.9) * k);
  poser(fin, fig);

  // 7. à l'écran
  composer(fin.canvas, sil.canvas);
}

/** Éclair blanc, suie, givre : sur la figure entière, sans toucher au fond. */
function teindre(fig: CanvasRenderingContext2D, f: Figure): void {
  const { eclair = 0, suie = 0, givre = 0 } = f.o.teinte!;
  const { ax, ay, w, h } = f;
  fig.save();
  fig.setTransform(1, 0, 0, 1, 0, 0);
  fig.globalCompositeOperation = 'source-atop';
  const voile = (col: string, a: number) => {
    fig.globalAlpha = a;
    fig.fillStyle = col;
    fig.fillRect(ax, ay, w, h);
  };
  if (givre > 0) voile('#79B8E4', givre * 0.4);
  if (suie > 0) voile('#3C2B23', suie * 0.58);
  if (eclair > 0) {
    // surexposée : les couleurs brûlent jusqu'au blanc, le trait d'encre reste lisible
    const c = layer('eclair', w, h);
    c.drawImage(fig.canvas, ax, ay, w, h, 0, 0, w, h);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#A6A6A6';
    c.fillRect(0, 0, w, h);
    fig.globalAlpha = eclair;
    fig.globalCompositeOperation = 'color-dodge';
    fig.drawImage(c.canvas, 0, 0, w, h, ax, ay, w, h);
    fig.globalCompositeOperation = 'source-atop';
    voile('#FFFFFF', eclair * 0.45);
  }
  fig.restore();
}
