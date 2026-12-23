import React, { useEffect, useRef } from 'react';
import { fermerLot, ouvrirLot } from '../../game/ink/finish';
import { setInkScene } from '../../game/ink/palette';
import { screenDpr } from '../../game/renderQuality';
import { SceneId, loadScene, paintScene } from './InkCanvas';
import type { Stage } from './InkCanvas';

/** Dessine une image de la scène. `t` : secondes écoulées depuis le début (ou depuis le dernier changement de `version`). */
export type LivePainter = (s: Stage, t: number) => void;

interface LiveCanvasProps {
  draw: LivePainter;
  scenes?: SceneId[];
  /** la scène repart de zéro quand cette clé change */
  version?: string;
  /** instant montré quand les animations sont réduites */
  still?: number;
  label?: string;
  className?: string;
}

const FRAME_MS = 24;

/** Une scène animée de l'accueil : elle ne tourne que sous les yeux du visiteur, à une quarantaine d'images par seconde au plus. */
export const LiveCanvas: React.FC<LiveCanvasProps> = ({ draw, scenes = [], version = '', still = 0.4, label, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef(draw);
  latest.current = draw;
  const start = useRef(0);
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    start.current = performance.now();
    redraw.current?.();
  }, [version]);

  const sceneKey = scenes.join(',');
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let gone = false;
    const paint = (now: number) => {
      if (!w || !h) return;
      const dpr = screenDpr();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      setInkScene('cour');
      // les figures d'une même image se finissent ensemble, comme dans un combat : bien plus léger
      ouvrirLot();
      latest.current({ ctx, w, h, backdrop: (id, ground, at, zoom) => paintScene(ctx, w, h, id, ground, at, zoom) }, calm ? still : (now - start.current) / 1000);
      fermerLot(ctx);
    };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = screenDpr();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (last) paint(performance.now());
    };
    // appareil lent : moins d'images pour la figurine, et la page reste réactive
    let cost = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < Math.max(FRAME_MS, Math.min(80, cost * 2))) return;
      last = now;
      const t0 = performance.now();
      paint(now);
      cost += (performance.now() - t0 - cost) * 0.15;
    };
    const run = (on: boolean) => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!on || gone) return;
      if (calm) {
        last = 1;
        paint(0);
      } else raf = requestAnimationFrame(loop);
    };
    redraw.current = () => {
      if (calm && last) paint(0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        const on = e.isIntersecting;
        if (on) void Promise.all((sceneKey ? sceneKey.split(',') : []).map((id) => loadScene(id as SceneId))).then(() => run(true));
        else run(false);
      },
      { rootMargin: '80px 0px' }
    );
    io.observe(canvas);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      redraw.current = null;
    };
  }, [sceneKey, still]);

  return <canvas ref={ref} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`block h-full w-full ${className}`} />;
};
