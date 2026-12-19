// Netteté du dessin : la densité de pixels de l'écran (plafonnée à 2), réduite d'elle-même si l'appareil peine.
import { setInkQuality } from './ink/core';

const MAX_DPR = 2;

/** Densité à utiliser pour une zone de dessin (au moins 1, au plus le plafond). */
export function screenDpr(cap = MAX_DPR): number {
  if (typeof window === 'undefined') return 1;
  return Math.max(1, Math.min(window.devicePixelRatio || 1, cap));
}

/**
 * Surveille la cadence réelle d'une boucle d'animation. Si les images arrivent trop lentement,
 * baisse la densité par paliers (2 → 1,5 → 1,25 → 1), puis retire les finitions du trait.
 */
export class AdaptiveQuality {
  cap = MAX_DPR;
  private last = 0;
  private acc = 0;
  private n = 0;
  private warmup = 60;
  private slowWindows = 0;

  /** À appeler à chaque image dessinée pendant l'animation. Renvoie true si la densité a baissé. */
  frame(now: number, targetMs: number): boolean {
    const dt = this.last ? now - this.last : 0;
    this.last = now;
    if (!dt || dt > 1000) return false; // reprise après un onglet caché
    if (this.warmup > 0) {
      this.warmup--;
      return false;
    }
    this.acc += dt;
    this.n++;
    if (this.n < 40) return false;
    const avg = this.acc / this.n;
    this.acc = 0;
    this.n = 0;
    // une fenêtre lente isolée (chargement, ramasse-miettes) ne suffit pas
    if (avg > targetMs * 1.45) this.slowWindows++;
    else this.slowWindows = 0;
    if (this.slowWindows < 2) return false;
    this.slowWindows = 0;
    const cur = screenDpr(this.cap);
    if (cur > 1) {
      this.cap = cur > 1.5 ? 1.5 : cur > 1.25 ? 1.25 : 1;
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
