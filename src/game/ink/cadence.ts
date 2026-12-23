// Cadence réelle des images d'un combat. Sur un appareil lent, le dessin s'allège de lui-même : les figures
// au repos ne sont redessinées qu'une image sur deux, et moins de calques neufs sont peints à la fois.
let avant = -1e6;
let debut = 0;
let image = 0;
let lent = false;
let force: boolean | null = null;
/** images lentes parmi les dernières : l'écart entre deux images, et le temps passé à dessiner les figures */
const RECENTES: boolean[] = [];
const FENETRE = 20;
const heure = () => (typeof performance === 'undefined' ? 0 : performance.now());

/** À chaque image d'un combat, juste avant de dessiner les figures. */
export function nouvelleImage(): void {
  const t = heure();
  const ecart = t - avant;
  avant = debut = t;
  image++;
  if (ecart > 1000) {
    // nouveau combat, ou retour sur l'onglet : on juge à nouveau
    RECENTES.length = 0;
    lent = false;
  } else RECENTES.push(ecart > 24);
}
/** Les figures sont dessinées. Un écran bridé à 30 images par seconde, mais qui calcule vite, n'est pas un appareil lent. */
export function finImage(): void {
  const n = RECENTES.length;
  if (!n) return;
  if (heure() - debut < 7) RECENTES[n - 1] = false;
  if (n < FENETRE) return;
  if (!lent && RECENTES.filter(Boolean).length > FENETRE * 0.7) lent = true;
  RECENTES.shift();
}
export const imageCourante = (): number => image;
/** Pixels par point de la toile du combat, donnés à chaque redimensionnement. */
let densite = 2;
export const noterDensite = (d: number): void => {
  densite = d;
};
export const densiteDessin = (): number => densite;
/** Un combat est en train de se dessiner (sinon : portraits et menus). */
export const enCombat = (): boolean => heure() - avant < 250;
export const appareilLent = (): boolean => force ?? lent;
/** Outil de contrôle : impose un appareil lent, ou rapide. */
export function forcerCadence(l: boolean | null): void {
  force = l;
}
