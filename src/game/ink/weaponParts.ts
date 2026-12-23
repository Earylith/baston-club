// Pièces d'armes : lames, gardes, poignées, pommeaux, manches. Repère : la main en (0,0), la pointe vers -y.
import { bague, clou, clous, corne, courbe, crane, Etabli, feuille, gemme, lune, ov, poly, Pt, rond, soleil } from './forge';

/** Profil d'une lame, du talon à la pointe : [y, demi-largeur, décalage de l'axe]. */
export type Profil = [number, number, number?][];
export interface LameO {
  /** courbes douces entre les points (sinon arêtes vives) */
  lisse?: boolean;
  /** ondulation de l'axe : amplitude, nombre de vagues */
  onde?: [number, number];
  /** bord ondulé des deux côtés (flamberge) */
  flamme?: [number, number];
  /** dents de scie : côté, nombre, hauteur, début et fin (0 = talon, 1 = pointe) */
  dents?: [1 | -1, number, number, number?, number?][];
  /** position de l'arête, de -1 (dos à gauche) à 1 ; null : pas de biseau */
  arete?: number | null;
  /** gouttière : début, fin (0 à 1), largeur */
  gorge?: [number, number, number?];
  fil?: boolean;
  d?: number;
  /** matière du tranchant */
  bord?: string;
}
export interface Lame {
  at: (u: number) => { y: number; h: number; c: number };
  /** point à la hauteur u, k = -1 (bord gauche) à 1 (bord droit) */
  p: (u: number, k?: number) => Pt;
  d: string;
}
/** Forge une lame et la pose ; rend de quoi la décorer. */
export function lame(e: Etabli, prof: Profil, m: string, o: LameO = {}): Lame {
  const y0 = prof[0][0];
  const y1 = prof[prof.length - 1][0];
  const cat = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (u: number) => {
    const y = y0 + (y1 - y0) * u;
    let i = 0;
    while (i < prof.length - 2 && (y1 < y0 ? y < prof[i + 1][0] : y > prof[i + 1][0])) i++;
    const [A, B] = [prof[i], prof[i + 1]];
    const t = (y - A[0]) / (B[0] - A[0] || 1);
    const Z = prof[Math.max(0, i - 1)];
    const D = prof[Math.min(prof.length - 1, i + 2)];
    const v = (k: 1 | 2) => (o.lisse ? cat(Z[k] ?? 0, A[k] ?? 0, B[k] ?? 0, D[k] ?? 0, t) : (A[k] ?? 0) + ((B[k] ?? 0) - (A[k] ?? 0)) * t);
    let h = Math.max(0, v(1));
    let c = v(2);
    if (o.onde) c += Math.sin(u * o.onde[1] * Math.PI * 2) * o.onde[0] * Math.min(1, u * 5) * (1 - u * 0.35);
    if (o.flamme) h += Math.sin(u * o.flamme[1] * Math.PI * 2) * o.flamme[0] * Math.min(1, (1 - u) * 5);
    return { y, h, c };
  };
  const p = (u: number, k = 0): Pt => {
    const a = at(u);
    return [a.c + a.h * k, a.y];
  };
  const N = Math.max(10, Math.round(Math.abs(y1 - y0) / 3.2));
  const cote = (k: 1 | -1): Pt[] => {
    const pts: Pt[] = [];
    const teeth = o.dents?.filter((x) => x[0] === k) ?? [];
    const inside = (u: number) => teeth.some(([, , , a = 0.1, b = 0.9]) => u > a && u < b);
    const all: [number, Pt][] = [];
    for (let i = 0; i <= N; i++) if (!inside(i / N)) all.push([i / N, p(i / N, k)]);
    for (const [, n, h, a = 0.1, b = 0.9] of teeth) {
      for (let j = 0; j < n; j++) {
        const u0 = a + ((b - a) * j) / n;
        const u1 = a + ((b - a) * (j + 0.62)) / n;
        const q = p(u1, k);
        all.push([u0, p(u0, k)], [u1, [q[0] + k * h, q[1]]]);
      }
      all.push([b, p(b, k)]);
    }
    all.sort((x, y) => x[0] - y[0]);
    for (const [, q] of all) pts.push(q);
    return pts;
  };
  const R = cote(1);
  const L = cote(-1);
  const d = poly([...R, ...L.slice().reverse()]);
  const ar = o.arete === undefined ? 0 : o.arete;
  const over = [];
  if (ar !== null) {
    const mid: Pt[] = [];
    for (let i = 0; i <= N; i++) mid.push(p(i / N, ar));
    over.push(ov(poly([...R, ...mid.slice().reverse()]), 'l', o.bord ? 1 : 0.62, o.bord));
    if (o.bord) over.push(ov(poly([...R, ...mid.slice().reverse()]), 'b', 0.6, o.bord));
  }
  e.s(d, m, { d: o.d ?? 2.4, rim: 1.2, lw: 2, over });
  if (ar !== null) e.l(poly(Array.from({ length: N + 1 }, (_, i) => p((i / N) * 0.97, ar)), false), 0.9, 'rgba(42,24,16,.42)');
  if (o.gorge) {
    const [a, b, w = 2.2] = o.gorge;
    const g = Array.from({ length: 9 }, (_, i) => p(a + ((b - a) * i) / 8, 0));
    e.l(poly(g, false), w, 'rgba(42,24,16,.42)').l(poly(g.map(([x, y]) => [x + w * 0.42, y] as Pt), false), 0.8, 'rgba(255,255,255,.6)');
  }
  if (o.fil !== false) {
    const f = Array.from({ length: 14 }, (_, i) => {
      const u = 0.06 + (0.88 * i) / 13;
      const q = at(u);
      return [q.c + Math.max(0, q.h - 1.5), q.y] as Pt;
    });
    if (!o.dents?.some((x) => x[0] === 1)) e.l(poly(f, false), 1, 'rgba(255,255,255,.78)');
  }
  return { at, p, d };
}

/** Garde, centrée en y (le bas de la lame). */
export type GardeT = 'barre' | 'relevee' | 'basse' | 'bague' | 'disque' | 'carree' | 'coquille' | 'panier' | 'ailes' | 'lune' | 'soleil' | 'crane' | 'cornes' | 'epines' | 'volutes' | 'cristal' | 'griffes' | 'os' | 'couronne' | 'feuilles' | 'larmes';
export function garde(e: Etabli, t: GardeT, y: number, w: number, m: string, m2 = 'gemR') {
  e.at(0, y, 0, 1, 1, (g) => {
    const bar = (h = 2.6, k = 1.6) => g.s(`M${-w} ${h} C${-w - 2.4} ${-h * 0.4} ${-w - 0.6} ${-h * k} ${-w + 4} ${-h * 1.1} L${w - 4} ${-h * 1.1} C${w + 0.6} ${-h * k} ${w + 2.4} ${-h * 0.4} ${w} ${h} C${w * 0.7} ${h * 0.5} ${w * 0.4} ${h * 1.3} 0 ${h * 1.3} C${-w * 0.4} ${h * 1.3} ${-w * 0.7} ${h * 0.5} ${-w} ${h} Z`, m, { d: 1.6, rim: 1.1 });
    switch (t) {
      case 'bague': bague(g, 0, 5, w, m); break;
      case 'barre': bar(); clous(g, [[-w + 1, -0.4], [w - 1, -0.4]], 1.4, m); break;
      case 'relevee':
        g.s(`M${-w} -9 C${-w + 1} -3 ${-w * 0.5} 0 0 0 C${w * 0.5} 0 ${w - 1} -3 ${w} -9 L${w + 2.6} -7 C${w + 1} 2 ${w * 0.55} 5 0 5 C${-w * 0.55} 5 ${-w - 1} 2 ${-w - 2.6} -7 Z`, m, { d: 1.6, rim: 1.1 });
        gemme(g, 0, 1.6, 2.4, 3, m2);
        break;
      case 'basse':
        g.s(`M0 -3.6 C${w * 0.5} -3.6 ${w * 0.9} 0 ${w} 7 L${w - 3.4} 7.6 C${w * 0.75} 3.4 ${w * 0.4} 2.4 0 2.4 C${-w * 0.4} 2.4 ${-w * 0.75} 3.4 ${-w + 3.4} 7.6 L${-w} 7 C${-w * 0.9} 0 ${-w * 0.5} -3.6 0 -3.6 Z`, m, { d: 1.6, rim: 1.1 });
        break;
      case 'disque':
        g.s(rond(0, 0, w, w * 0.42), m, { d: 1.6, rim: 1.1 });
        g.l(`M${-w * 0.62} -0.6 C${-w * 0.3} -${w * 0.2} ${w * 0.3} -${w * 0.2} ${w * 0.62} -0.6`, 1, m + '.l');
        break;
      case 'carree':
        g.s(`M${-w} -3.4 L${-w + 2.4} -4.6 L${w - 2.4} -4.6 L${w} -3.4 L${w} 3 L${w - 2.4} 4.2 L${-w + 2.4} 4.2 L${-w} 3 Z`, m, { d: 1.4, rim: 1 });
        g.l(`M${-w + 3} 0 L${-3.6} 0 M${w - 3} 0 L3.6 0`, 1.3, m + '.s');
        break;
      case 'coquille':
        g.l(`M2 2 C${w + 6} 4 ${w + 4} 22 1 24`, 4.6, 'ink').l(`M2 2 C${w + 6} 4 ${w + 4} 22 1 24`, 2.4, m + '.b');
        bar(1.7);
        g.s(`M${-w * 0.72} 0 C${-w * 0.72} 8 ${-w * 0.36} 10.6 0 10.6 C${w * 0.36} 10.6 ${w * 0.72} 8 ${w * 0.72} 0 C${w * 0.36} -2.6 ${-w * 0.36} -2.6 ${-w * 0.72} 0 Z`, m, { d: 2, rim: 1.2 });
        g.l(`M${-w * 0.4} 1.6 L${-w * 0.24} 8.6 M0 1.6 L0 9.6 M${w * 0.4} 1.6 L${w * 0.24} 8.6`, 1);
        break;
      case 'panier':
        for (const k of [1, 0.62, 0.2]) g.l(`M${-w * 0.1} -1 C${w * 1.5 * k} 0 ${w * 1.4 * k} 20 0 23`, 4.2, 'ink').l(`M${-w * 0.1} -1 C${w * 1.5 * k} 0 ${w * 1.4 * k} 20 0 23`, 2.1, m + '.b');
        bar(1.9);
        soleil(g, 0, 1, w * 0.52, m, m2, 12);
        break;
      case 'ailes':
        g.duo((h) => {
          h.s(`M2 2 C6 -5 ${w * 0.6} -7 ${w} -15 C${w + 2} -10 ${w + 1} -7 ${w - 1} -4 C${w} -3 ${w - 1} -0.6 ${w - 4} 0.4 C${w - 4} 2.6 ${w - 7} 3.6 ${w - 9} 3.4 C${w * 0.3} 6 4 5 2 4 Z`, m, { d: 1.6, rim: 1 });
          h.l(`M5 1 C${w * 0.5} -2 ${w * 0.8} -6 ${w - 0.6} -11 M6 2.6 C${w * 0.5} 1 ${w * 0.7} -1 ${w - 2.4} -3.6`, 0.9);
        });
        gemme(g, 0, 0.6, 3.2, 4.2, m2);
        break;
      case 'lune':
        g.at(0, 3, -90, 1, 1, (h) => h.at(-w * 0.18, 0, 0, 1, 1, (i) => lune(i, 0, 0, 0, w, m, 0.42, 1.0)));
        gemme(g, 0, 4, 2.6, 3.2, m2);
        break;
      case 'soleil': bar(2.2); soleil(g, 0, 0, w * 0.62, m, m2, 12); break;
      case 'crane': bar(2.4); crane(g, 0, 0.6, 0.72, 'bone', m2 + '.b'); break;
      case 'cornes': g.duo((h) => corne(h, 3.4, 1, 62, w / 34, m)); bague(g, 0.6, 5.6, 5.6, m); break;
      case 'epines':
        g.s(poly([[-w, 1], [-w * 0.72, -2], [-w * 0.6, -8], [-w * 0.42, -3], [-w * 0.2, -4], [0, -3.4], [w * 0.2, -4], [w * 0.42, -3], [w * 0.6, -8], [w * 0.72, -2], [w, 1], [w * 0.62, 2.6], [w * 0.44, 7], [w * 0.28, 3], [0, 4], [-w * 0.28, 3], [-w * 0.44, 7], [-w * 0.62, 2.6]]), m, { d: 1.6, rim: 1 });
        gemme(g, 0, 0.2, 2.4, 3, m2);
        break;
      case 'volutes':
        g.duo((h) => {
          const v = `M0 0 C${w * 0.5} -5 ${w} -3 ${w} 2 C${w} 6 ${w - 6} 6 ${w - 6} 2.6 C${w - 6} 0.6 ${w - 3} 0.4 ${w - 3} 2`;
          h.l(v, 5.4, 'ink').l(v, 3.2, m + '.s').l(v, 2, m + '.b').l(v, 0.7, m + '.l');
        });
        gemme(g, 0, 0, 3.2, 4.2, m2);
        break;
      case 'cristal':
        g.duo((h) => h.s(`M0 3 L${w * 0.4} 4 L${w} -7 L${w * 0.62} -3.6 L${w * 0.56} -10 L${w * 0.26} -3.4 L0 -5 Z`, m, { d: 1.6, rim: 1.2, over: [ov(`M${w * 0.4} 4 L${w} -7 L${w * 0.62} -3.6 Z`, 'l', 0.8)] }));
        break;
      case 'griffes':
        g.duo((h) => h.s(`M0 4 C${w * 0.7} 5 ${w} 0 ${w * 0.86} -8 C${w * 0.8} -13 ${w * 0.6} -16 ${w * 0.46} -18 C${w * 0.56} -10 ${w * 0.5} -5 0 -3 Z`, m, { d: 1.6, rim: 1 }));
        clou(g, 0, 0.6, 2.6, m2);
        break;
      case 'os':
        g.s(`M${-w + 3} -2 C${-w + 1} -6 ${-w - 4} -4 ${-w - 1.6} -0.6 C${-w - 4} 3 ${-w + 1} 5 ${-w + 3} 1.8 L${w - 3} 1.8 C${w - 1} 5 ${w + 4} 3 ${w + 1.6} -0.6 C${w + 4} -4 ${w - 1} -6 ${w - 3} -2 Z`, m, { d: 1.6, rim: 1 });
        break;
      case 'couronne':
        g.s(poly([[-w, 4], [-w - 2, -8], [-w * 0.62, -2.6], [-w * 0.36, -10], [0, -3.4], [w * 0.36, -10], [w * 0.62, -2.6], [w + 2, -8], [w, 4]]), m, { d: 1.8, rim: 1.1 });
        for (const k of [-0.55, 0, 0.55]) gemme(g, w * k, 1, 1.9, 2.3, m2);
        break;
      case 'feuilles':
        g.duo((h) => { feuille(h, 2, 1, 78, 0.92 * (w / 16), m); feuille(h, 2, 0, 48, 0.72 * (w / 16), m); });
        clou(g, 0, 0.6, 3, m2);
        break;
      case 'larmes':
        bar(2);
        g.duo((h) => h.s(`M${w - 2} 1 C${w + 3} 5 ${w + 3} 11 ${w - 2} 13 C${w - 6} 11 ${w - 6} 5 ${w - 2} 1 Z`, m2, { d: 1.2, rim: 0.8, lw: 1.5 }));
        break;
    }
  });
}

export type PoigneeT = 'cuir' | 'croise' | 'fil' | 'os' | 'bois' | 'tissu' | 'ecailles' | 'nu';
/** Poignée de y0 (haut) à y1 (bas), demi-largeur w. */
export function poignee(e: Etabli, y0: number, y1: number, w: number, t: PoigneeT, m: string, f = 'brass') {
  const H = y1 - y0;
  if (t === 'os') {
    const n = Math.max(2, Math.round(H / 7));
    let d = `M${-w} ${y0}`;
    for (let i = 0; i < n; i++) d += ` Q${-w - 1.8} ${y0 + (H * (i + 0.5)) / n} ${-w} ${y0 + (H * (i + 1)) / n}`;
    d += ` L${w} ${y1}`;
    for (let i = n; i > 0; i--) d += ` Q${w + 1.8} ${y0 + (H * (i - 0.5)) / n} ${w} ${y0 + (H * (i - 1)) / n}`;
    e.s(d + ' Z', m, { d: 1.6, rim: 0.9, lw: 1.7 });
    for (let i = 1; i < n; i++) e.l(`M${-w + 0.4} ${y0 + (H * i) / n} L${w - 0.4} ${y0 + (H * i) / n}`, 1.1);
    return;
  }
  const b = w * 0.16;
  e.s(`M${-w} ${y0} L${w} ${y0} C${w + b} ${y0 + H * 0.3} ${w + b} ${y0 + H * 0.7} ${w * 0.94} ${y1} L${-w * 0.94} ${y1} C${-w - b} ${y0 + H * 0.7} ${-w - b} ${y0 + H * 0.3} ${-w} ${y0} Z`, m, { d: 1.6, rim: 0.8, lw: 1.7 });
  const lines = (step: number, dy: number) => {
    let d = '';
    for (let y = y0 + step * 0.6; y + dy < y1; y += step) d += `M${-w * 0.94} ${y} L${w * 0.94} ${y + dy} `;
    return d;
  };
  if (t === 'cuir') e.l(lines(4.8, 2.4), 1.7, f + '.b').l(lines(4.8, 2.4), 0.5, f + '.l');
  if (t === 'tissu') e.l(lines(4, 1.8), 1, 'soft').s(`M${w * 0.8} ${y1 - 4} C${w + 5} ${y1 - 1} ${w + 4} ${y1 + 5} ${w + 7} ${y1 + 9} L${w + 3} ${y1 + 8} C${w + 1} ${y1 + 4} ${w} ${y1 + 1} ${w * 0.6} ${y1 - 1} Z`, m, { d: 0.8, rim: 0, lw: 1.2, wo: 0.4 });
  if (t === 'fil') e.l(lines(2.3, 0.9), 0.9, f + '.l');
  if (t === 'croise') {
    let d = '';
    for (let y = y0 + 1.6; y + 5 < y1; y += 5) d += `M${-w} ${y} L0 ${y + 2.6} L${w} ${y} M${-w} ${y + 5.2} L0 ${y + 2.6} L${w} ${y + 5.2} `;
    e.l(d, 1.9, f + '.s').l(d, 1.1, f + '.b');
  }
  if (t === 'bois') {
    e.l(`M${-w * 0.3} ${y0 + 2} C${-w * 0.6} ${y0 + H * 0.4} ${w * 0.1} ${y0 + H * 0.6} ${-w * 0.2} ${y1 - 2}`, 0.8);
    clous(e, [[0, y0 + H * 0.24], [0, y0 + H * 0.76]], 1.2, f);
  }
  if (t === 'ecailles') {
    let d = '';
    for (let y = y0 + 2; y < y1 - 1; y += 3) d += `M${-w * 0.9} ${y} Q${-w * 0.45} ${y + 2.6} 0 ${y} Q${w * 0.45} ${y + 2.6} ${w * 0.9} ${y} `;
    e.l(d, 0.9);
  }
}

export type PommeauT = 'rond' | 'ecrou' | 'pointe' | 'anneau' | 'gemme' | 'crane' | 'lune' | 'griffe' | 'fleur' | 'queue' | 'couronne' | 'aucun';
export function pommeau(e: Etabli, y: number, t: PommeauT, m: string, m2 = 'gemR', s = 1) {
  e.at(0, y, 0, s, s, (g) => {
    switch (t) {
      case 'rond': g.s(rond(0, 0, 4.8), m, { d: 1.8, rim: 1.1 }); g.l('M-2.4 -1 C-1 -2.6 1 -2.6 2.4 -1', 1, m + '.l'); break;
      case 'ecrou': g.s('M-4.4 -2.6 L4.4 -2.6 L5 1 L3 3.4 L-3 3.4 L-5 1 Z', m, { d: 1.2, rim: 0.9, lw: 1.7 }); break;
      case 'pointe': g.s('M-3.8 -3 L3.8 -3 L4.4 0 L0 10 L-4.4 0 Z', m, { d: 1.4, rim: 1, lw: 1.7 }); break;
      case 'anneau':
        g.l(rond(0, 3, 5), 5.4, 'ink').l(rond(0, 3, 5), 3, m + '.b').l('M-3 -0.6 C-1 -2.4 2 -2.4 4 -0.4', 1, m + '.l');
        break;
      case 'gemme': g.s('M-5 -3 L5 -3 L5.6 1 L3.4 5.4 L-3.4 5.4 L-5.6 1 Z', m, { d: 1.4, rim: 1, lw: 1.7 }); gemme(g, 0, 1.2, 2.7, 3, m2); break;
      case 'crane': crane(g, 0, 3, 0.62, 'bone', m2 + '.b'); break;
      case 'lune': g.at(0, 4, 90, 1, 1, (h) => lune(h, 0, 0, 180, 6.4, m, 0.5)); break;
      case 'griffe':
        gemme(g, 0, 4, 3.4, 4.6, m2);
        g.duo((h) => h.s('M0.6 -3 L5 -3 C6.6 1 5.4 5 2.4 7.6 C3.6 3.4 3 1 0.6 0 Z', m, { d: 1, rim: 0.7, lw: 1.3 }));
        break;
      case 'fleur':
        g.s('M-3 -3 L3 -3 C4 0 8 0 8 3.6 C8 7 4 7.4 2.6 5.4 C2.6 8 1.4 10 0 11 C-1.4 10 -2.6 8 -2.6 5.4 C-4 7.4 -8 7 -8 3.6 C-8 0 -4 0 -3 -3 Z', m, { d: 1.4, rim: 0.9, lw: 1.6 });
        clou(g, 0, 2.4, 1.6, m2);
        break;
      case 'queue': g.s('M-3.6 -3 L3.6 -3 C4 1 9 1 10 6 C6 5 5 6 5.6 9 C2.4 6 -4 5 -3.6 -3 Z', m, { d: 1.4, rim: 0.9, lw: 1.6 }); break;
      case 'couronne': g.s('M-4 -3 L4 -3 L4.4 2 L7 9 L2.6 5.4 L0 11 L-2.6 5.4 L-7 9 L-4.4 2 Z', m, { d: 1.4, rim: 1, lw: 1.6 }); clou(g, 0, 1, 1.7, m2); break;
      default: break;
    }
  });
}

export type MancheT = 'bois' | 'noueux' | 'fer' | 'os' | 'torse' | 'nerf' | 'lisse';
/** Hampe ou manche, de y0 (haut) à y1 (bas). La main tient autour de 0. */
export function manche(e: Etabli, y0: number, y1: number, w: number, t: MancheT, m: string, f = 'iron', prise = 'darkLeather') {
  const H = y1 - y0;
  if (t === 'os') {
    // vertèbres empilées
    const n = Math.round(H / 11);
    for (let i = n - 1; i >= 0; i--) {
      const y = y0 + (H * (i + 0.5)) / n;
      const h = H / n / 2;
      e.s(`M${-w} ${y - h} C${-w * 0.7} ${y - h * 0.4} ${-w * 0.7} ${y + h * 0.4} ${-w} ${y + h} L${w} ${y + h} C${w * 0.7} ${y + h * 0.4} ${w * 0.7} ${y - h * 0.4} ${w} ${y - h} Z`, m, { d: 1.4, rim: 0.8, lw: 1.5, wo: 0.6 });
    }
  } else if (t === 'noueux') {
    const pts: Pt[] = [];
    const n = Math.max(4, Math.round(H / 18));
    const jit = [0.2, -0.9, 0.7, -0.4, 1, -0.7, 0.5, -1, 0.3];
    for (let i = 0; i <= n; i++) pts.push([w * (1 + (i % 2 ? 0.22 : -0.1)) + jit[i % 9] * 0.7, y0 + (H * i) / n]);
    for (let i = n; i >= 0; i--) pts.push([-w * (1 + (i % 3 ? 0.16 : -0.12)) + jit[(i + 3) % 9] * 0.7, y0 + (H * i) / n]);
    e.s(courbe(pts, true, 0.16), m, { d: 1.7, rim: 0.9, lw: 1.9 });
    e.l(`M${-w * 0.3} ${y0 + H * 0.12} C${w * 0.6} ${y0 + H * 0.2} ${-w * 0.6} ${y0 + H * 0.3} ${w * 0.2} ${y0 + H * 0.4} M${w * 0.4} ${y0 + H * 0.55} C${-w * 0.6} ${y0 + H * 0.64} ${w * 0.5} ${y0 + H * 0.74} ${-w * 0.2} ${y0 + H * 0.88}`, 0.9);
  } else {
    e.s(`M${-w} ${y0} L${w} ${y0} L${w * 1.1} ${y1} L${-w * 1.1} ${y1} Z`, m, { d: 1.6, rim: 0.9, lw: 1.8 });
    if (t === 'bois') e.l(`M${-w * 0.2} ${y0 + 6} L${-w * 0.35} ${y0 + H * 0.4} M${w * 0.35} ${y0 + H * 0.3} L${w * 0.2} ${y0 + H * 0.62}`, 0.8);
    if (t === 'fer') e.l(`M${w * 0.1} ${y0 + 4} L${w * 0.1} ${y1 - 4}`, 0.9, m + '.l');
    if (t === 'torse') {
      let d = '';
      for (let y = y0 + 3; y + 6 < y1; y += 7) d += `M${-w} ${y + 6} C${-w * 0.4} ${y + 5} ${w * 0.4} ${y + 1} ${w} ${y} `;
      e.l(d, 1.8, m + '.s').l(d, 0.7, m + '.l');
    }
  }
  if (t !== 'nerf' && t !== 'lisse') {
    // cuir enroulé là où la main se pose, deux viroles
    const a = Math.max(y0 + 8, -13);
    const b = Math.min(y1 - 4, 14);
    e.s(`M${-w - 0.7} ${a} L${w + 0.7} ${a} L${w + 0.9} ${b} L${-w - 0.9} ${b} Z`, prise, { d: 1.2, rim: 0.6, lw: 1.5, wo: 0.6 });
    let d = '';
    for (let y = a + 2; y + 2.2 < b; y += 4.2) d += `M${-w - 0.6} ${y} L${w + 0.6} ${y + 2.2} `;
    e.l(d, 1);
    bague(e, a, 3, w + 0.9, f);
    if (y1 > 24) bague(e, y1 - 2.4, 5, w + 0.8, f);
  }
}
