// Le public du premier plan : des spectateurs vus de dos, en silhouettes, au bas de l'image.
// Ils se balancent, sautent et lèvent les bras quand la ferveur monte (critiques, K.O.).
import type { ArenaId } from '../types';
import { clamp, inkQuality, P, TAU } from './core';

interface CrowdLook {
  back: string;
  front: string;
  rim: string;
  flags: [string, string];
}
const LOOKS: Record<ArenaId, CrowdLook> = {
  colosseum: { back: '#6B4329', front: '#2C1A11', rim: '#EDB868', flags: ['#B23A28', '#D79A35'] },
  canyon: { back: '#652C1B', front: '#2B120B', rim: '#FF9A4E', flags: ['#8E2F22', '#D08A34'] },
  dojo: { back: '#332C52', front: '#15122A', rim: '#DE9460', flags: ['#5F43A6', '#C2553A'] },
};

const BODY = P('M-31 90 L-31 27 C-31 11 -19 5 -8 3 L-7 -6 L7 -6 L8 3 C19 5 31 11 31 27 L31 90 Z');
/** Têtes vues de dos : nue, capuche, casque à cimier, chapeau de paille, chignon, casque à cornes, bonnet. */
const HEADS = [
  P('M0 -27 C9 -27 14 -20 14 -12 C14 -3 8 3 0 3 C-8 3 -14 -3 -14 -12 C-14 -20 -9 -27 0 -27 Z'),
  P('M1 -33 C13 -31 18 -18 17 -4 L22 8 L-22 8 L-17 -4 C-18 -20 -10 -30 1 -33 Z'),
  P('M-4 -27 C-9 -43 9 -45 7 -27 C13 -24 15 -18 15 -10 L15 3 L-15 3 L-15 -10 C-15 -18 -11 -25 -4 -27 Z'),
  P('M0 -36 L30 -9 C18 -5 -18 -5 -30 -9 Z M-12 -9 L12 -9 L10 3 L-10 3 Z'),
  P('M0 -26 C-9 -28 -8 -40 0 -40 C8 -40 9 -28 0 -26 C9 -27 14 -20 14 -12 C14 -3 8 3 0 3 C-8 3 -14 -3 -14 -12 C-14 -20 -9 -27 0 -26 Z'),
  P('M0 -26 C4 -26 8 -25 10 -22 C17 -23 20 -29 19 -37 C27 -27 24 -14 14 -11 L14 3 L-14 3 L-14 -11 C-24 -14 -27 -27 -19 -37 C-20 -29 -17 -23 -10 -22 C-8 -25 -4 -26 0 -26 Z'),
  P('M0 -30 C10 -30 15 -21 14 -12 L16 -8 L-16 -8 L-14 -12 C-15 -21 -10 -30 0 -30 Z M-12 -8 L12 -8 C12 -1 7 3 0 3 C-7 3 -12 -1 -12 -8 Z'),
];
/** Coiffures les plus vues dans chaque arène. */
const MIX: Record<ArenaId, number[]> = {
  colosseum: [0, 2, 0, 4, 6, 2, 0, 1],
  canyon: [1, 5, 0, 6, 1, 5, 0, 4],
  dojo: [3, 4, 3, 0, 1, 3, 4, 0],
};
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface CrowdOpts {
  w: number;
  h: number;
  /** horloge en secondes */
  t: number;
  /** ferveur, de 0 à 1 */
  cheer: number;
  arena: ArenaId;
  /** décalage horizontal de la caméra, en pixels */
  shift: number;
  /** image d'impact : silhouettes d'une seule couleur */
  flat?: string | null;
}

export function drawCrowd(ctx: CanvasRenderingContext2D, o: CrowdOpts): void {
  const look = LOOKS[o.arena] ?? LOOKS.colosseum;
  const mix = MIX[o.arena] ?? MIX.colosseum;
  const unit = clamp(o.h * 0.00165, 0.5, 1.35);
  const rows = inkQuality() === 'low' ? [1] : [0, 1];
  ctx.save();
  ctx.lineCap = 'round';
  for (const row of rows) {
    const u = unit * (row ? 1 : 0.84);
    const gap = 61 * u;
    const shift = o.shift * (row ? 1.3 : 1.12) + row * gap * 0.45;
    const baseY = o.h - (row ? 21 : 38) * unit;
    const fill = o.flat ?? (row ? look.front : look.back);
    const first = Math.floor((-60 * u - shift) / gap);
    const last = Math.ceil((o.w + 60 * u - shift) / gap);
    for (let i = first; i <= last; i++) {
      const id = i * 2 + row;
      const a = rnd(id, 1);
      const b = rnd(id, 2);
      const x = i * gap + shift + (a - 0.5) * gap * 0.34;
      const eager = clamp((o.cheer - 0.12 - b * 0.55) * 3.4, 0, 1);
      const hop = eager * Math.abs(Math.sin(o.t * (7.5 + a * 2) + b * 6)) * 9;
      const sway = Math.sin(o.t * (1.3 + a * 0.7) + b * 9);
      ctx.save();
      ctx.translate(x + sway * 1.3 * u, baseY + (b * 9 - hop + Math.abs(sway) * 1.2) * u);
      ctx.scale(u * (a < 0.5 ? 1 : -1), u);
      // fanion, seulement sur les bords : jamais devant les combattants
      const side = Math.min(x, o.w - x) / o.w;
      if (row === 0 && side < 0.13 && a > 0.62 && !o.flat) {
        ctx.strokeStyle = look.front;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(24, 40);
        ctx.lineTo(24, -84);
        ctx.stroke();
        const wv = Math.sin(o.t * 5 + b * 7) * 4;
        ctx.fillStyle = look.flags[b > 0.5 ? 1 : 0];
        ctx.beginPath();
        ctx.moveTo(24, -84);
        ctx.quadraticCurveTo(42, -88 + wv, 60, -74 - wv);
        ctx.quadraticCurveTo(42, -68 + wv, 24, -58);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      const head = HEADS[mix[Math.floor(a * 7.99)]];
      const paint = () => {
        ctx.fill(BODY);
        ctx.save();
        ctx.rotate(sway * 0.05);
        ctx.fill(head);
        ctx.restore();
        if (eager > 0.02) {
          // bras levés, poing fermé
          ctx.lineWidth = 11;
          const wave = Math.sin(o.t * 11 + b * 8) * 5 * eager;
          for (const s of b > 0.4 ? [-1, 1] : [1]) {
            const hy = 22 - 66 * eager;
            const hx = s * (27 + 5 * eager) + wave;
            ctx.beginPath();
            ctx.moveTo(s * 24, 20);
            ctx.quadraticCurveTo(s * 37, (20 + hy) / 2, hx, hy);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(hx, hy - 2, 7.4, 0, TAU);
            ctx.fill();
          }
        }
      };
      if (!o.flat) {
        // arête éclairée par la scène
        ctx.save();
        ctx.translate(a < 0.5 ? 1.7 : -1.7, -1.9);
        ctx.fillStyle = ctx.strokeStyle = look.rim;
        ctx.globalAlpha = row ? 0.75 : 0.5;
        paint();
        ctx.restore();
      }
      ctx.fillStyle = ctx.strokeStyle = fill;
      paint();
      ctx.restore();
    }
  }
  ctx.restore();
}
