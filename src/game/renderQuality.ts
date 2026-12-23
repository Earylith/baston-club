// Netteté du dessin : la densité de pixels de l'écran (plafonnée à 2), réduite d'elle-même si l'appareil peine.
import { setInkQuality } from './ink/core';

const MAX_DPR = 2;

/** Densité à utiliser pour une zone de dessin (au moins 1, au plus le plafond). */
export function screenDpr(cap = MAX_DPR): number {
  if (typeof window === 'undefined') return 1;
  return Math.max(1, Math.min(window.devicePixelRatio || 1, cap));
}

/** Ce que l'appareil a montré au combat précédent : le suivant démarre directement à cette densité. */
let capRetenu = MAX_DPR;

/**
 * Surveille la cadence réelle d'une boucle d'animation. Si les images arrivent trop lentement,
 * baisse la densité par paliers (2 → 1,5 → 1,25 → 1), puis retire les finitions du trait.
 */
export class AdaptiveQuality {
  cap = capRetenu;
  private last = 0;
  private acc = 0;
  private calc = 0;
  private n = 0;
  private min = Infinity;
  private max = 0;
  /** le temps que le combat se charge et que les calques se peignent (ms) */
  private warmup = 1400;
  private slowWindows = 0;

  /**
   * À appeler à chaque image dessinée pendant l'animation. Renvoie true si la densité a baissé.
   * `calcul` : le temps passé à préparer cette image, en ms (sert à reconnaître un écran bridé).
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
    const avg = this.acc / this.n;
    // téléphone en économie d'énergie : 30 images par seconde bien régulières, et un calcul léger. Rien à alléger.
    const bride = this.calc / this.n < avg * 0.4 && this.max - this.min < 7;
    this.acc = this.calc = this.n = this.max = 0;
    this.min = Infinity;
    const cur = screenDpr(this.cap);
    const retard = bride ? 1 : avg / targetMs;
    // une fenêtre lente isolée (chargement, ramasse-miettes) ne suffit pas, sauf si l'appareil est vraiment à la peine ;
    // les finitions du trait, elles, ne partent qu'en dessous d'une trentaine d'images par seconde
    if (retard > (cur > 1 ? 1.45 : 1.9)) this.slowWindows += retard > 2.4 ? 2 : 1;
    else this.slowWindows = 0;
    if (this.slowWindows < 2) return false;
    this.slowWindows = 0;
    if (cur > 1) {
      this.cap = capRetenu = cur > 1.5 ? 1.5 : cur > 1.25 ? 1.25 : 1;
      return true;
    }
    setInkQuality('low');
    return false;
  }

  /** Après une pause : on ne compte pas l'écart. */
  resetClock() {
    this.last = 0;
  }
}
