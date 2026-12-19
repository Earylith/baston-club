// Les animaux de combat au style encré : chien, loup, ours (vus de profil, tournés vers +x).
import { PETS } from '../catalog';
import type { PetId } from '../types';
import { circ, clamp, ell, INK, Mat, MatRaw, P, shp, TAU } from './core';
import { grade, RAW, rawOf, Variant } from './palette';
import type { PetPose } from './pose';

interface PetShape {
  body: Path2D;
  saddle?: Path2D;
  belly?: Path2D;
  ruff?: Path2D;
  tail: Path2D;
  tailPivot: [number, number];
  tailWag: number;
  hipY: number;
  legLen: number;
  legW: number;
  front: number;
  back: number;
  head: Path2D;
  headPivot: [number, number];
  snout: Path2D;
  muzzle?: Path2D;
  nose: Path2D;
  jaw: Path2D;
  jawPivot: [number, number];
  mouth: Path2D;
  teeth: Path2D;
  ears: Path2D;
  earFar?: Path2D;
  eye: [number, number, number];
  brow: Path2D;
  collar?: Path2D;
  collarMat?: 'red' | 'steel';
  studs?: [number, number][];
  eyeCol: string;
  lightRaw: MatRaw;
}

const leg = (w: number, l: number) => P(`M${-w} 0 C${-w} ${l * 0.4} ${-w * 0.75} ${l * 0.75} ${-w * 0.7} ${l - 3} L${w * 0.7} ${l - 3} C${w * 0.75} ${l * 0.75} ${w} ${l * 0.4} ${w} 0 Z`);
const paw = (w: number, l: number) => ell(w * 0.35, l - 2, w * 1.1, w * 0.62);

const SHAPES: Record<PetId, PetShape> = {
  chien: {
    body: P('M-26 -30 C-28 -42 -14 -46 0 -44 C12 -43 20 -45 25 -37 C29 -29 23 -18 12 -17 C2 -16 -12 -16 -20 -18 C-27 -20 -27 -25 -26 -30 Z'),
    saddle: P('M-24 -36 C-20 -44 -6 -45 4 -44 C10 -43 12 -40 8 -37 C-2 -34 -14 -34 -24 -32 Z'),
    belly: P('M14 -36 C24 -36 26 -26 20 -20 C14 -17 8 -18 6 -22 C10 -26 12 -30 14 -36 Z'),
    tail: P('M0 0 C-8 -4 -12 -14 -8 -24 C-6 -20 -4 -12 4 -6 Z'),
    tailPivot: [-24, -36],
    tailWag: 0.35,
    hipY: -24,
    legLen: 24,
    legW: 4.2,
    front: 14,
    back: -17,
    head: P('M18 -40 C16 -52 26 -58 34 -55 C40 -53 40 -46 38 -42 C36 -37 26 -34 20 -36 Z'),
    headPivot: [20, -40],
    snout: P('M33 -51 L44 -48 C48 -47 48 -42 45 -41 L33 -40 Z'),
    nose: ell(45.5, -47, 3, 2.4),
    jaw: P('M32 -40 L43 -40 C45 -40 45 -37 43 -36 L32 -35 Z'),
    jawPivot: [32, -40],
    mouth: P('M32 -40.5 L44 -41 L44 -38 L32 -37 Z'),
    teeth: P('M36 -41 L37 -39 L38 -41 Z M40 -41 L41 -39 L42 -41 Z'),
    ears: P('M24 -55 C17 -55 14 -47 16 -39 C18 -37 22 -40 25 -47 Z'),
    eye: [32.5, -50, 2.1],
    brow: P('M30 -54 L35 -53'),
    collar: P('M17 -41 L27 -38 L22 -28 Z'),
    collarMat: 'red',
    eyeCol: INK,
    lightRaw: [[232, 201, 160], [190, 150, 110], [250, 232, 205]],
  },
  loup: {
    body: P('M-30 -31 C-30 -42 -16 -45 0 -44 C14 -44 22 -47 27 -39 C30 -31 25 -21 14 -20 C2 -19 -14 -19 -22 -21 C-30 -23 -31 -27 -30 -31 Z'),
    saddle: P('M-28 -36 C-22 -45 -4 -46 8 -45 C14 -44 16 -42 12 -39 C0 -36 -16 -36 -28 -33 Z'),
    belly: P('M-18 -22 C-8 -24 6 -24 14 -22 C12 -19 -10 -18 -18 -22 Z'),
    ruff: P('M14 -46 L18 -51 L21 -45 L26 -50 L27 -42 L32 -43 L28 -35 L32 -31 L25 -29 L27 -24 L18 -25 C16 -32 14 -40 14 -46 Z'),
    tail: P('M0 0 C-10 0 -20 6 -24 16 C-18 14 -14 14 -10 16 C-12 10 -6 6 2 5 Z'),
    tailPivot: [-28, -36],
    tailWag: 0.18,
    hipY: -25,
    legLen: 25,
    legW: 3.8,
    front: 15,
    back: -20,
    head: P('M20 -42 C18 -53 28 -58 36 -55 C41 -53 42 -47 40 -43 C38 -38 28 -36 22 -38 Z'),
    headPivot: [22, -42],
    snout: P('M35 -52 L50 -47 C53 -46 52 -42 49 -42 L35 -41 Z'),
    nose: ell(51, -46, 3, 2.3),
    jaw: P('M34 -41 L48 -41 C50 -41 50 -38 48 -37.5 L34 -36.5 Z'),
    jawPivot: [34, -41],
    mouth: P('M34 -41.5 L49 -42 L49 -39 L34 -38 Z'),
    teeth: P('M38 -42 L39 -39.5 L40 -42 Z M43 -42 L44 -39.5 L45 -42 Z'),
    ears: P('M25 -53 L24 -66 L32 -56 Z'),
    earFar: P('M30 -55 L32 -67 L36 -55 Z'),
    eye: [34.5, -50.5, 2],
    brow: P('M31 -54.5 L37.5 -52'),
    collar: P('M15 -44 C20 -42 26 -40 29 -36 L26 -31 C22 -35 17 -37 13 -38 Z'),
    collarMat: 'steel',
    studs: [[18.5, -40.5], [24, -37.6]],
    eyeCol: '#FBBF24',
    lightRaw: [[201, 206, 214], [150, 156, 166], [232, 236, 242]],
  },
  ours: {
    body: P('M-34 -32 C-36 -54 -16 -62 2 -60 C20 -58 30 -50 32 -38 C34 -26 26 -14 12 -12 C-6 -10 -24 -12 -30 -17 C-35 -21 -34 -26 -34 -32 Z'),
    saddle: P('M-30 -44 C-24 -57 -6 -61 6 -60 C16 -59 22 -55 22 -52 C10 -52 -12 -50 -30 -40 Z'),
    tail: P('M0 0 C-5 -2 -7 2 -5 5 C-3 7 1 5 1 2 Z'),
    tailPivot: [-33, -36],
    tailWag: 0.1,
    hipY: -20,
    legLen: 20,
    legW: 6.6,
    front: 16,
    back: -20,
    head: P('M20 -44 C18 -58 30 -64 40 -60 C48 -57 50 -48 48 -42 C46 -34 34 -30 26 -34 C22 -36 20 -40 20 -44 Z'),
    headPivot: [24, -42],
    muzzle: ell(48, -42, 9, 7),
    snout: P('M42 -48 C48 -50 55 -48 56 -44 C57 -41 54 -38 50 -38 L42 -38 Z'),
    nose: ell(54.5, -45.5, 3.2, 2.6),
    jaw: P('M40 -38 L52 -38 C54 -38 54 -34 52 -33 L40 -32 Z'),
    jawPivot: [40, -38],
    mouth: P('M40 -38.5 L53 -39 L53 -35 L40 -34 Z'),
    teeth: P('M44 -39 L45 -36.5 L46 -39 Z M49 -39 L50 -36.5 L51 -39 Z'),
    ears: circ(28, -58, 5.6),
    earFar: circ(38, -62, 5),
    eye: [41, -50, 2],
    brow: P('M38 -53.5 L43.5 -52.5'),
    eyeCol: INK,
    lightRaw: [[201, 164, 130], [160, 122, 90], [226, 198, 168]],
  },
};

const RED: MatRaw = [[200, 62, 37], [140, 38, 26], [240, 120, 90]];

/** Animal de combat. Même signature que l'ancien dessin. */
export function drawPetInk(ctx: CanvasRenderingContext2D, petId: PetId, pose: PetPose, groundY: number, worldScale = 1): void {
  if (pose.koAlpha <= 0.02) return;
  const def = PETS[petId];
  const sh = SHAPES[petId] ?? SHAPES.chien;
  const s = def.scale * worldScale;
  const flash = clamp((pose.hitFlash - 0.3) / 0.5, 0, 1);
  const v: Variant = { flash };
  const vf: Variant = { far: true, flash };
  const fur = rawOf(def.furPrimary);
  const furD = rawOf(def.furSecondary);
  const m = (r: MatRaw): Mat => grade(r, v);
  const mf = (r: MatRaw): Mat => grade(r, vf);
  const t = performance.now() / 1000;
  const stride = Math.sin(pose.runCycle);
  const running = Math.abs(stride) > 0.02;
  const bob = running ? -Math.abs(Math.cos(pose.runCycle)) * 3 : Math.sin(t * 2.4) * 0.6;
  const ko = 1 - pose.koAlpha;

  // ombre
  ctx.save();
  ctx.globalAlpha = 0.32 * pose.koAlpha;
  ctx.fillStyle = 'rgba(40,22,10,1)';
  ctx.beginPath();
  ctx.ellipse(pose.x + 4 * s * pose.facing, groundY + 3, 30 * s, 7 * s, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = pose.koAlpha;
  ctx.translate(pose.x, groundY - pose.y);
  ctx.scale(pose.facing * pose.scaleX * s, pose.scaleY * s);
  if (ko > 0) {
    ctx.translate(0, ko * 6);
    ctx.rotate(-ko * 0.35);
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const o = { d: 2.6, rim: 1.3, lw: 2.4 };

  const drawLeg = (x: number, a: number, far: boolean) => {
    ctx.save();
    ctx.translate(x, sh.hipY + bob);
    ctx.rotate(a);
    const mat = far ? mf(furD) : m(fur);
    shp(ctx, leg(sh.legW, sh.legLen - bob * 0.4), mat, o);
    shp(ctx, paw(sh.legW, sh.legLen - bob * 0.4), far ? mf(furD) : m(furD), { ...o, d: 1.6 });
    ctx.restore();
  };
  const A = running ? 0.55 : 0.04;
  // pattes éloignées
  drawLeg(sh.back + 3, -stride * A, true);
  drawLeg(sh.front + 3, stride * A, true);
  // queue
  ctx.save();
  ctx.translate(sh.tailPivot[0], sh.tailPivot[1] + bob);
  ctx.rotate(Math.sin(t * (running ? 14 : 6)) * sh.tailWag);
  shp(ctx, sh.tail, m(furD), o);
  ctx.restore();
  // corps
  ctx.save();
  ctx.translate(0, bob);
  shp(ctx, sh.body, m(fur), { ...o, d: 4 });
  if (sh.saddle) shp(ctx, sh.saddle, m(furD), { d: 1.6, rim: 0, lw: 1.4, wo: 0 });
  if (sh.belly) shp(ctx, sh.belly, m(sh.lightRaw), { d: 1.4, rim: 0, lw: 1.4, wo: 0 });
  if (sh.ruff) shp(ctx, sh.ruff, m(fur), { ...o, d: 2 });
  ctx.restore();
  // pattes proches
  drawLeg(sh.back, stride * A, false);
  drawLeg(sh.front, -stride * A, false);
  // collier
  ctx.save();
  ctx.translate(0, bob);
  if (sh.collar) shp(ctx, sh.collar, m(sh.collarMat === 'steel' ? RAW.steel : RED), { d: 1.6, rim: 1, lw: 2 });
  if (sh.studs)
    for (const [x, y] of sh.studs) {
      shp(ctx, circ(x, y, 1.4), m(RAW.brass), { d: 0, rim: 0, lw: 1, wo: 0 });
    }
  ctx.restore();
  // tête (avance pour mordre)
  ctx.save();
  const lunge = pose.biteOpen * 6;
  ctx.translate(sh.headPivot[0] + lunge, sh.headPivot[1] + bob - pose.biteOpen * 2);
  ctx.rotate(-pose.biteOpen * 0.12 + (running ? Math.sin(pose.runCycle * 2) * 0.03 : 0));
  ctx.translate(-sh.headPivot[0], -sh.headPivot[1]);
  if (sh.earFar) shp(ctx, sh.earFar, mf(furD), o);
  // mâchoire et gueule
  if (pose.biteOpen > 0.05 && !flash) {
    ctx.save();
    ctx.translate(sh.jawPivot[0], sh.jawPivot[1]);
    ctx.rotate(pose.biteOpen * 0.5);
    ctx.translate(-sh.jawPivot[0], -sh.jawPivot[1]);
    shp(ctx, sh.mouth, m(RAW.mouth), { d: 0, rim: 0, lw: 1.6, wo: 0 });
    shp(ctx, sh.jaw, m(fur), o);
    ctx.restore();
    ctx.fillStyle = '#FFFBF2';
    ctx.fill(sh.teeth);
  } else {
    shp(ctx, sh.jaw, m(fur), o);
  }
  shp(ctx, sh.head, m(fur), o);
  if (sh.muzzle) shp(ctx, sh.muzzle, m(sh.lightRaw), { ...o, d: 1.6 });
  shp(ctx, sh.snout, m(sh.muzzle ? sh.lightRaw : fur), o);
  shp(ctx, sh.nose, m(RAW.eye), { d: 0, rim: 0.8, lw: 1.4 });
  shp(ctx, sh.ears, m(furD), o);
  // œil
  const [ex, ey, er] = sh.eye;
  if (!flash) {
    ctx.beginPath();
    ctx.arc(ex, ey, er + 0.6, 0, TAU);
    ctx.fillStyle = INK;
    ctx.fill();
    if (sh.eyeCol !== INK) {
      ctx.beginPath();
      ctx.arc(ex, ey, er - 0.2, 0, TAU);
      ctx.fillStyle = sh.eyeCol;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(ex + 0.3, ey, 0.6, er - 0.4, 0, 0, TAU);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(ex + 0.7, ey - 0.8, 0.7, 0, TAU);
    ctx.fillStyle = '#FFFBF2';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke(sh.brow);
  }
  ctx.restore();
  ctx.restore();
}
