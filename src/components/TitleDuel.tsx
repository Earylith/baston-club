import React, { useEffect, useRef } from 'react';
import { getBruteCombatClass } from '../game/balance';
import { BattleDirector } from '../game/battleDirector';
import { generateRivalBrute } from '../game/bruteGenerator';
import { buildOf } from '../game/builds';
import { AdaptiveQuality, screenDpr } from '../game/renderQuality';
import type { ArenaId, Brute, BuildClassId } from '../game/types';

/** Les affiches qui tournent : deux classes et une arène. */
const DUELS: { left: BuildClassId; right: BuildClassId; arena: ArenaId }[] = [
  { left: 'gladiateur', right: 'assassin', arena: 'colosseum' },
  { left: 'berserker', right: 'arcaniste', arena: 'canyon' },
  { left: 'archer', right: 'gladiateur', arena: 'dojo' },
  { left: 'assassin', right: 'berserker', arena: 'colosseum' },
  { left: 'arcaniste', right: 'archer', arena: 'canyon' },
];
const NAMES = ['Kaelen', 'Solène', 'Maugrim', 'Iris', 'Torvald', 'Nérys', 'Aldric', 'Vespera', 'Bohort', 'Lysandre'];
const SHOW_LEVEL = 66;
const FADE_S = 0.45;

/** Un des deux combattants de l'affiche en cours. */
export interface BillSide {
  name: string;
  className: string;
  build: string;
  color: string;
  brute: Brute;
}

interface TitleDuelProps {
  /** le combattant du joueur, s'il a déjà joué : il tient alors le côté gauche */
  hero?: Brute | null;
  /** hauteur gardée libre en haut de la scène (le logo) */
  inset?: number;
  /** prévient à chaque nouvelle affiche */
  onBill?: (bill: BillSide[]) => void;
  className?: string;
}

const sideOf = (b: Brute): BillSide => {
  const cls = getBruteCombatClass(b);
  return { name: b.name, className: cls.name, build: buildOf(cls.id, b.build).name, color: cls.auraColor, brute: b };
};

/** Un vrai combat du jeu, joué en boucle et sans le son derrière l'accueil. */
export const TitleDuel: React.FC<TitleDuelProps> = ({ hero = null, inset = 0, onBill, className = '' }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef(hero);
  heroRef.current = hero;
  const insetRef = useRef(inset);
  insetRef.current = inset;
  const billRef = useRef(onBill);
  billRef.current = onBill;

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!box || !canvas || !ctx) return;

    let turn = Math.floor(Math.random() * DUELS.length);
    let fadeOutAt = -1;
    let clock = 0;
    let startedAt = 0;
    let visible = true;
    const make = () => {
      const duel = DUELS[turn % DUELS.length];
      const seed = 11 + Math.floor(Math.random() * 9000);
      const own = heroRef.current;
      const rivalClass = own && getBruteCombatClass(own).id === duel.right ? duel.left : duel.right;
      let left = own ?? generateRivalBrute(NAMES[(turn * 2) % NAMES.length], SHOW_LEVEL, seed, duel.left);
      let right = generateRivalBrute(NAMES[(turn * 2 + 1) % NAMES.length], own ? Math.max(3, own.level) : SHOW_LEVEL, seed + 50, rivalClass);
      // cadre étroit : les familiers n'y tiendraient qu'à moitié
      if (box.clientWidth < 640) {
        left = { ...left, pets: [] };
        right = { ...right, pets: [] };
      }
      const d = new BattleDirector(left, right, duel.arena, seed, () => {}, () => {
        if (fadeOutAt < 0) fadeOutAt = clock;
      });
      d.silent = true;
      d.poster = { margin: 240 };
      billRef.current?.([sideOf(left), sideOf(right)]);
      startedAt = clock;
      fadeOutAt = -1;
      return d;
    };
    let director = make();

    const quality = new AdaptiveQuality();
    let w = 1;
    let h = 1;
    const paint = () => {
      director.render(ctx, w, h, insetRef.current);
      const veil = Math.max(1 - (clock - startedAt) / FADE_S, fadeOutAt >= 0 ? (clock - fadeOutAt) / FADE_S : 0);
      if (veil > 0) {
        ctx.fillStyle = `rgba(20,15,11,${Math.min(1, veil)})`;
        ctx.fillRect(0, 0, w, h);
      }
    };
    const resize = () => {
      w = Math.max(1, box.clientWidth);
      h = Math.max(1, box.clientHeight);
      const dpr = screenDpr(quality.cap);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Animations réduites : une seule image, combattants en garde.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < 70; i++) director.update(1 / 30, 1, false, 'auto');
      startedAt = -10;
      resize();
      const later = window.setTimeout(resize, 700);
      return () => {
        window.clearTimeout(later);
        ro.disconnect();
      };
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      quality.resetClock();
    });
    io.observe(box);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        last = now;
        return;
      }
      if (now - last < 13) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      const debut = performance.now();
      director.update(dt, 1, false, 'auto');
      if (fadeOutAt >= 0 && clock - fadeOutAt > FADE_S) {
        turn++;
        director = make();
      }
      paint();
      if (quality.frame(now, 16.7, performance.now() - debut)) resize();
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={boxRef} className={`relative overflow-hidden bg-[#140F0B] ${className}`}>
      <canvas ref={canvasRef} data-testid="title-canvas" aria-hidden="true" className="absolute inset-0 block h-full w-full" />
    </div>
  );
};
