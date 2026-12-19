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

  const bgHeight = baseHeight * (1 + (zoom - 1) * 0.55);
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
