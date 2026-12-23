import React, { useEffect, useRef } from 'react';
import { ARENAS, CELL_COURTYARD_BG, CELL_COURTYARD_GROUND_RATIO } from '../../game/catalog';
import { setInkScene } from '../../game/ink/palette';
import { screenDpr } from '../../game/renderQuality';
import type { ArenaId } from '../../game/types';

/**
 * Scènes dessinées de l'accueil. Chacune se peint une seule fois, quand on s'en approche, sur une toile cachée
 * puis posée d'un coup. Une file commune répartit le travail : quelques millisecondes par image, jamais de saccade.
 */
export type SceneId = ArenaId | 'cour';

export interface Stage {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** pose un décor : son sol tombe à `ground`, `at` (0 à 1) choisit la partie montrée, `zoom` l'agrandit */
  backdrop: (scene: SceneId, ground: number, at?: number, zoom?: number) => void;
}
/** Un peintre rend la main (`yield`) après chaque figure. */
export type Painter = (s: Stage) => Generator<void, void, void>;

const SCENES: Record<SceneId, { src: string; ground: number }> = {
  colosseum: { src: ARENAS.colosseum.imageUrl, ground: ARENAS.colosseum.groundYRatio },
  canyon: { src: ARENAS.canyon.imageUrl, ground: ARENAS.canyon.groundYRatio },
  dojo: { src: ARENAS.dojo.imageUrl, ground: ARENAS.dojo.groundYRatio },
  cour: { src: CELL_COURTYARD_BG, ground: CELL_COURTYARD_GROUND_RATIO },
};
const images = new Map<SceneId, HTMLImageElement>();

export function loadScene(id: SceneId): Promise<void> {
  let img = images.get(id);
  if (!img) {
    img = new Image();
    img.src = SCENES[id].src;
    images.set(id, img);
  }
  const wanted = img;
  if (wanted.complete) return Promise.resolve();
  return new Promise((ok) => {
    wanted.addEventListener('load', () => ok(), { once: true });
    wanted.addEventListener('error', () => ok(), { once: true });
  });
}

/** Le décor couvre toujours toute la toile ; sous l'image, son sol se prolonge. */
export function paintScene(ctx: CanvasRenderingContext2D, w: number, h: number, id: SceneId, ground: number, at = 0.5, zoom = 1): void {
  setInkScene(id);
  const img = images.get(id);
  if (!img?.naturalWidth) {
    ctx.fillStyle = '#C9A06A';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const foot = SCENES[id].ground * ih;
  const k = Math.max(w / iw, ground / foot) * zoom;
  const x = Math.min(0, Math.max(w - iw * k, w / 2 - at * iw * k));
  const y = ground - foot * k;
  ctx.drawImage(img, x, y, iw * k, ih * k);
  const end = y + ih * k;
  if (end < h) ctx.drawImage(img, 0, ih * 0.93, iw, ih * 0.07, x, end - 1, iw * k, h - end + 2);
}

/* ---------- la file commune ---------- */

interface Job {
  /** la lumière du décor en cours : reposée avant chaque étape, d'autres scènes ont pu passer entre-temps */
  scene: SceneId;
  steps: Iterator<void>;
  dead: boolean;
  done: () => void;
}
const BUDGET_MS = 6;
const jobs: Job[] = [];
let ticking = false;

function tick(): void {
  const t0 = performance.now();
  while (jobs.length && performance.now() - t0 < BUDGET_MS) {
    const job = jobs[0];
    if (job.dead) {
      jobs.shift();
      continue;
    }
    setInkScene(job.scene);
    if (job.steps.next().done) {
      jobs.shift();
      job.done();
    }
  }
  ticking = jobs.length > 0;
  if (ticking) requestAnimationFrame(tick);
}

function enqueue(steps: Iterator<void>, done: () => void): Job {
  const job: Job = { steps, done, dead: false, scene: 'cour' };
  jobs.push(job);
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(tick);
  }
  return job;
}

/** Un petit travail de dessin (une icône) rangé dans la file commune. */
export function whenFree(work: () => void): () => void {
  const job = enqueue(
    (function* () {
      work();
      yield;
    })(),
    () => {}
  );
  return () => {
    job.dead = true;
  };
}

interface InkCanvasProps {
  paint: Painter;
  /** décors à charger avant de peindre */
  scenes?: SceneId[];
  /** la scène se repeint quand cette clé change */
  version?: string;
  className?: string;
  /** description pour les lecteurs d'écran ; sans elle, la scène est décorative */
  label?: string;
}

export const InkCanvas: React.FC<InkCanvasProps> = ({ paint, scenes = [], version = '', className = '', label }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef({ paint, scenes });
  latest.current = { paint, scenes };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let near = false;
    let gone = false;
    let job: Job | null = null;
    let size = '';
    let timer = 0;

    const start = async () => {
      if (!near || gone) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const key = `${w}x${h}`;
      if (key === size) return;
      size = key;
      await Promise.all(latest.current.scenes.map(loadScene));
      if (gone || size !== key) return;
      if (job) job.dead = true;
      const dpr = screenDpr();
      const hidden = document.createElement('canvas');
      hidden.width = Math.round(w * dpr);
      hidden.height = Math.round(h * dpr);
      const ctx = hidden.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const stage: Stage = {
        ctx,
        w,
        h,
        backdrop: (id, ground, at, zoom) => {
          if (job) job.scene = id;
          paintScene(ctx, w, h, id, ground, at, zoom);
        },
      };
      job = enqueue(latest.current.paint(stage), () => {
        canvas.width = hidden.width;
        canvas.height = hidden.height;
        canvas.getContext('2d')?.drawImage(hidden, 0, 0);
        canvas.style.opacity = '1';
        hidden.width = hidden.height = 0;
      });
    };

    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        void start();
      },
      { rootMargin: '500px 0px' }
    );
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void start(), size ? 160 : 0);
    });
    ro.observe(canvas);
    return () => {
      gone = true;
      if (job) job.dead = true;
      window.clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
    };
  }, [version]);

  return (
    <canvas
      ref={ref}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block h-full w-full transition-opacity duration-300 ${className}`}
      style={{ opacity: 0 }}
    />
  );
};
