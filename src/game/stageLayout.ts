export interface StageGroundLayout {
  screenGroundY: number;
  bgLeft: number;
  bgTop: number;
  bgWidth: number;
  bgHeight: number;
  foregroundFloorTop: number;
}

/**
 * Computes exact background image placement so that the image's painted ground
 * plane (`imgGroundRatio`, e.g. 0.86 of image height) aligns pixel-for-pixel
 * with `screenGroundY` across every viewport aspect ratio and camera zoom level.
 *
 * Guarantees:
 *  - `bgTop <= 0` (sky always reaches the top of the viewport)
 *  - `bgWidth >= canvasW` (horizontally fills viewport with room for parallax)
 *  - `bgTop + bgHeight * imgGroundRatio === screenGroundY` (characters stand ON the ground)
 */
export function computeStageGroundLayout(params: {
  canvasW: number;
  canvasH: number;
  imageAspect?: number;
  imgGroundRatio: number;
  targetGroundRatio: number;
  zoom?: number;
  parallaxOffsetX?: number;
  shakeX?: number;
  shakeY?: number;
}): StageGroundLayout {
  const {
    canvasW,
    canvasH,
    imageAspect = 1000 / 560,
    imgGroundRatio,
    targetGroundRatio,
    zoom = 1,
    parallaxOffsetX = 0,
    shakeX = 0,
    shakeY = 0,
  } = params;

  const safeGroundRatio = Math.min(0.95, Math.max(0.5, imgGroundRatio));
  const screenGroundY = canvasH * targetGroundRatio;

  // Minimum height so background covers horizontally (with extra width for parallax)
  const minHForWidth = (canvasW * 1.06) / imageAspect;
  // Minimum height so image top stays at or above y = 0 when anchored to screenGroundY
  const minHForSky = (screenGroundY + 12) / safeGroundRatio;
  // On landscape screens, also ensure we roughly fill the viewport height
  const isPortrait = canvasW < canvasH;
  const baseHeight = isPortrait
    ? Math.max(minHForWidth, minHForSky)
    : Math.max(minHForWidth, minHForSky, canvasH * 1.02);

  // quand la caméra recule (zoom < 1), l'image couvre encore toute la scène : ni bande sur les côtés, ni ciel vide
  const cover = Math.max((canvasW + Math.abs(shakeX) + 4) / imageAspect, (screenGroundY + Math.abs(shakeY) + 4) / safeGroundRatio);
  const bgHeight = Math.max(cover, baseHeight * (1 + (zoom - 1) * 0.55));
  const bgWidth = bgHeight * imageAspect;

  // Lock image's painted floor line directly onto screenGroundY!
  const bgTop = screenGroundY - bgHeight * safeGroundRatio + shakeY * 0.5;
  const bgLeft = (canvasW - bgWidth) / 2 + parallaxOffsetX + shakeX * 0.5;
  const foregroundFloorTop = bgTop + bgHeight;

  return {
    screenGroundY,
    bgLeft,
    bgTop,
    bgWidth,
    bgHeight,
    foregroundFloorTop,
  };
}

/** Ce que voit la caméra de combat. */
export interface CombatFrame {
  worldScale: number;
  /** échelle quand rien ne se passe : le décor grossit par rapport à elle */
  restScale: number;
  centerX: number;
}

/**
 * Cadre la scène sur les deux combattants. Téléphone : plan serré, la largeur commande. Écran large : la hauteur libre
 * sous les barres de vie commande (tête, casque et arme levée y tiennent). Dans les deux cas, personne ne sort du
 * cadre, même projeté en arrière ou quand la caméra se resserre.
 */
export function frameFighters(o: {
  canvasW: number;
  /** hauteur libre au-dessus des pieds, sous les barres de vie */
  free: number;
  compact: boolean;
  leftX: number;
  rightX: number;
  /** écart et milieu des combattants, lissés */
  span: number;
  mid: number;
  camX: number;
  camZoom: number;
  /** place gardée derrière chaque combattant (son familier) ; à défaut, juste la sienne */
  margin?: number;
}): CombatFrame {
  const { canvasW, free, compact, span, camZoom } = o;
  let worldScale: number;
  let restScale: number;
  let mid: number;
  if (compact) {
    restScale = Math.min(free / 212, canvasW / 428);
    worldScale = Math.min(free / 212, canvasW / Math.max(335, span + 172)) * Math.max(0.8, Math.min(1.12, camZoom));
    mid = o.mid * 0.4 + o.camX * 0.6;
  } else {
    const near = Math.max(0, Math.min(1, (300 - span) / 200));
    restScale = Math.min(canvasW / 650, free / 190);
    worldScale = Math.min(canvasW / Math.max(460, span + Math.max(340, 2 * (o.margin ?? 0))), free / (190 - 8 * near));
    worldScale = Math.min(worldScale * Math.max(0.9, Math.min(1.14, camZoom)), free / 174);
    mid = o.mid * 0.55 + o.camX * 0.45;
  }
  const half = canvasW / 2 / worldScale;
  const edge = o.margin ?? (compact ? 62 : 66);
  // le centre ne dépasse ni la limite de gauche ni celle de droite ; si le cadre est trop étroit, il se place au milieu
  const max = Math.min(o.leftX, o.rightX) - edge + half;
  const min = Math.max(o.leftX, o.rightX) + edge - half;
  return { worldScale, restScale, centerX: min > max ? (min + max) / 2 : Math.max(min, Math.min(max, mid)) };
}

/** Pose un décor. Réduit de près de moitié ou plus, il lui faut un filtre plus soigné, sinon ses traits scintillent. */
export function poserDecor(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const petit = (Math.abs(ctx.getTransform().a) * w) / Math.max(1, img.naturalWidth) < 0.6;
  if (petit) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, w, h);
  if (petit) ctx.imageSmoothingQuality = 'low';
}
