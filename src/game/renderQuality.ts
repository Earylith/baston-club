// Netteté du dessin : chaque zone est peinte à la densité réelle de l'écran, jusqu'à 3 pixels par point.
// Si l'appareil peine, on allège d'abord ce qui coûte vraiment, et on revient au plus net dès que tout est fluide.
import { noterDensite } from './ink/cadence';
import { setInkQuality } from './ink/core';

/** Les téléphones récents ont 3 pixels par point ; au-delà, l'œil ne voit plus la différence. */
const MAX_DPR = 3;
/** Densités possibles, de la plus nette à la plus légère. */
const PALIERS = [2.5, 2, 1.5, 1.25, 1];

/** Densité de l'écran (au moins 1, au plus 3). Pour ce qui n'est peint qu'une fois : portraits, icônes, images fixes. */
export function ecranDpr(): number {
  if (typeof window === 'undefined') return 1;
  return Math.max(1, Math.min(window.devicePixelRatio || 1, MAX_DPR));
}

interface Reglage {
  /** plafond de densité */
  cap: number;
  /** finitions du trait : ombres, reflets, second rang du public */
  fin: boolean;
}
/** Appareil annoncé modeste (Android) : il démarre à la densité 2, comme avant. */
const modeste = (): boolean => {
  const n = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { deviceMemory?: number });
  return n?.deviceMemory !== undefined && (n.deviceMemory <= 3 || (n.hardwareConcurrency ?? 8) <= 4);
};
/** Ce que l'appareil a montré depuis l'ouverture du jeu : le combat suivant démarre directement à ce réglage. */
let retenu: Reglage = { cap: modeste() ? 2 : MAX_DPR, fin: true };
/** Réglages plus beaux abandonnés en route, du premier au dernier. */
const abandons: Reglage[] = [];
/** Combien de fois chacun n'a pas tenu : au deuxième échec, on ne le retente plus. */
const echecs = new Map<string, number>();
const cle = (r: Reglage) => `${r.cap}${r.fin}`;

/** Densité à utiliser pour une zone animée. Hors combat, elle ne descend jamais sous 2. */
export function screenDpr(cap = Math.max(2, retenu.cap)): number {
  return Math.min(ecranDpr(), cap);
}

/**
 * Donne à une toile exactement les pixels de l'écran qu'elle occupe, puis pose l'échelle (1 unité = 1 point).
 * Une largeur de 411,43 points compte : à 2 pixels près, l'écran rééchantillonnerait toute l'image et la rendrait floue.
 */
export function ajusterToile(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number): void {
  [canvas.width, canvas.height] = pixelsDe(canvas, w, h, dpr);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
}
/** Largeur et hauteur en pixels d'une toile affichée sur `w` × `h` points (arrondis), à cette densité. */
export function pixelsDe(canvas: HTMLCanvasElement, w: number, h: number, dpr: number): [number, number] {
  const s = getComputedStyle(canvas);
  const exact = (v: string, n: number) => {
    const x = parseFloat(v);
    return Math.max(1, Math.round((Math.abs(x - n) < 1 ? x : n) * dpr));
  };
  return [exact(s.width, w), exact(s.height, h)];
}

/**
 * Surveille la cadence réelle d'une boucle d'animation. Deux causes de lenteur, deux remèdes :
 * le calcul est lourd → on retire les finitions du trait (baisser la densité n'y changerait presque rien) ;
 * ce sont les pixels → on baisse la densité par paliers, sans aller jusqu'au flou.
 */
export class AdaptiveQuality {
  cap = retenu.cap;
  private last = 0;
  private acc = 0;
  private calc = 0;
  private n = 0;
  private min = Infinity;
  private max = 0;
  /** le temps que le combat se charge et que les calques se peignent (ms) */
  private warmup = 1400;
  private slowWindows = 0;
  /** durée d'images régulières à la suite (ms) */
  private fluide = 0;

  /** Densité de la toile du combat ; à demander à chaque redimensionnement. */
  densite(): number {
    const d = screenDpr(this.cap);
    noterDensite(d);
    return d;
  }

  /**
   * À appeler à chaque image dessinée pendant l'animation. Renvoie true si la densité a changé.
   * `calcul` : le temps passé à préparer cette image, en ms.
   */
  frame(now: number, targetMs: number, calcul = Infinity): boolean {
    const dt = this.last ? now - this.last : 0;
    this.last = now;
    if (!dt || dt > 1000) return false; // reprise après un onglet caché
    if (this.warmup > 0) {
      this.warmup -= dt;
      return false;
    }
    this.acc += dt;
    this.calc += calcul;
    this.n++;
    this.min = Math.min(this.min, dt);
    this.max = Math.max(this.max, dt);
    if (this.acc < 700 || this.n < 8) return false;
    const duree = this.acc;
    const avg = this.acc / this.n;
    const prep = this.calc / this.n;
    // téléphone en économie d'énergie : 30 images par seconde bien régulières, et un calcul léger. Rien à alléger.
    const bride = prep < avg * 0.4 && this.max - this.min < 7;
    this.acc = this.calc = this.n = this.max = 0;
    this.min = Infinity;
    const retard = bride ? 1 : avg / targetMs;

    // tout est fluide, et il reste de la marge : le ralentissement n'était que passager
    this.fluide = retard < 1.12 && prep < targetMs * 0.45 ? this.fluide + duree : 0;
    if (this.fluide > 5000) {
      this.fluide = 0;
      return this.embellir();
    }

    // à lui seul, le calcul mange déjà l'essentiel du temps d'une image
    const lourd = prep > targetMs * 0.6;
    // une fenêtre lente isolée (chargement, ramasse-miettes) ne suffit pas, sauf si l'appareil est vraiment à la peine ;
    // les finitions du trait, elles, ne partent qu'en dessous d'une trentaine d'images par seconde
    if (retard > (!lourd && this.palier() ? 1.45 : 1.9)) this.slowWindows += retard > 2.4 ? 2 : 1;
    else this.slowWindows = 0;
    if (this.slowWindows < 2) return false;
    this.slowWindows = 0;
    return this.alleger(lourd);
  }

  /** La densité juste en dessous, si elle reste nette : jamais moins de 1,5 sur un écran qui en a 2 ou plus. */
  private palier(): number | undefined {
    const cur = screenDpr(this.cap);
    return PALIERS.find((p) => p < cur * 0.9 && p >= (ecranDpr() >= 2 ? 1.5 : 1));
  }

  private alleger(lourd: boolean): boolean {
    const moins = this.palier();
    // calcul lourd : les finitions d'abord. Sinon la densité, jusqu'à 2 : la différence se voit à peine.
    if (moins && moins >= 2 && !(lourd && retenu.fin)) return this.regler({ cap: moins, fin: retenu.fin }, true);
    // ensuite, mieux vaut un trait plus simple qu'un trait flou
    if (retenu.fin) return this.regler({ cap: this.cap, fin: false }, true);
    if (moins && !lourd) return this.regler({ cap: moins, fin: false }, true);
    return false;
  }

  /** Revient au réglage précédent, s'il n'a pas déjà échoué deux fois. */
  private embellir(): boolean {
    const mieux = abandons[abandons.length - 1];
    if (!mieux || (echecs.get(cle(mieux)) ?? 0) > 1) return false;
    abandons.pop();
    return this.regler(mieux, false);
  }

  private regler(r: Reglage, baisse: boolean): boolean {
    if (baisse) {
      abandons.push(retenu);
      echecs.set(cle(retenu), (echecs.get(cle(retenu)) ?? 0) + 1);
    }
    const avant = screenDpr(this.cap);
    retenu = r;
    this.cap = r.cap;
    this.warmup = 600; // le temps de repeindre les calques
    setInkQuality(r.fin ? 'high' : 'low');
    return screenDpr(this.cap) !== avant;
  }

  /** Après une pause : on ne compte pas l'écart. */
  resetClock() {
    this.last = 0;
  }
}
