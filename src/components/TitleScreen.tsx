import React, { useEffect, useRef } from 'react';
import { ARENAS } from '../game/catalog';
import { createStarterBrute, generateRivalBrute } from '../game/bruteGenerator';
import { drawBrute, drawSlashArc, FighterPose } from '../game/fighterArt';
import { computeStageGroundLayout } from '../game/stageLayout';
import { Brute } from '../game/types';
import { screenDpr } from '../game/renderQuality';

interface TitleScreenProps {
  playerBrute: Brute;
  onStart: () => void;
  onOpenCreator: () => void;
  onQuickFight: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerBrute,
  onStart,
  onOpenCreator,
  onQuickFight,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bruteRef = useRef(playerBrute);
  bruteRef.current = playerBrute;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  // Live animated sparring backdrop on Canvas2D (mounted once)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const showcaseLeft = bruteRef.current ?? createStarterBrute('Valkor');
    const showcaseRight = generateRivalBrute('Brutus', Math.max(2, showcaseLeft.level), 9);

    const bgImg = new Image();
    let bgReady = false;
    bgImg.src = ARENAS.colosseum.imageUrl;
    bgImg.onload = () => {
      bgReady = true;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let t = 0;

    const resize = () => {
      const dpr = screenDpr();
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      t += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;

      const targetGroundRatio = w < h ? 0.8 : 0.84;
      const panX = Math.sin(t * 0.35) * 18;
      const layout = computeStageGroundLayout({
        canvasW: w,
        canvasH: h,
        imgGroundRatio: ARENAS.colosseum.groundYRatio,
        targetGroundRatio,
        zoom: 1.06,
        parallaxOffsetX: panX,
      });

      // Painted Colosseum locked pixel-for-pixel to fighter groundY
      if (bgReady) {
        ctx.drawImage(bgImg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
        if (layout.foregroundFloorTop < h + 2) {
          const sy = Math.floor(bgImg.naturalHeight * 0.88);
          const sh = Math.max(2, bgImg.naturalHeight - sy);
          ctx.drawImage(
            bgImg,
            0,
            sy,
            bgImg.naturalWidth,
            sh,
            layout.bgLeft,
            layout.foregroundFloorTop - 2,
            layout.bgWidth,
            h - layout.foregroundFloorTop + 4
          );
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#7EC4E8');
        grad.addColorStop(0.66, '#F4DFB4');
        grad.addColorStop(1, '#B87E45');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Soft radial atmosphere vignette for title legibility in upper negative sky space
      const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      topGrad.addColorStop(0, 'rgba(28, 18, 12, 0.48)');
      topGrad.addColorStop(0.55, 'rgba(28, 18, 12, 0.14)');
      topGrad.addColorStop(1, 'rgba(28, 18, 12, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, h * 0.55);

      // Ambient animated sparring loop (cycle = 3.2s)
      const cycle = (t % 3.2) / 3.2;
      const clash = cycle > 0.36 && cycle < 0.58;
      const lunge = clash ? Math.sin(((cycle - 0.36) / 0.22) * Math.PI) : 0;

      const worldScale = Math.min(w / 1000, h / 560) * (w < 640 ? 1.25 : 1.08);
      const groundY = layout.screenGroundY;
      const centerX = w / 2;

      ctx.save();
      ctx.translate(centerX, groundY);
      ctx.scale(worldScale, worldScale);

      const leftPose: FighterPose = {
        x: -175 + lunge * 115,
        y: lunge * 24,
        facing: 1,
        scaleX: 1,
        scaleY: 1,
        bodyLean: 0.08 + lunge * 0.28,
        walkCycle: t * 5,
        armSwing: -0.4 - lunge * 1.9 + (cycle > 0.46 && cycle < 0.58 ? 2.4 : 0),
        offArmAngle: 0.3,
        breath: t * 3.8,
        expression: clash ? 'fierce' : 'idle',
        hitFlash: 0,
        furieAura: lunge * 0.7,
        netted: false,
        koAngle: 0,
        capeWave: t * 6,
      };

      const rightPose: FighterPose = {
        x: 175 - lunge * 115,
        y: lunge * 18,
        facing: -1,
        scaleX: 1,
        scaleY: 1,
        bodyLean: 0.08 + lunge * 0.24,
        walkCycle: t * 5 + 1.5,
        armSwing: -0.4 - lunge * 1.7 + (cycle > 0.46 && cycle < 0.58 ? 2.2 : 0),
        offArmAngle: 0.35,
        breath: t * 3.8 + 1,
        expression: clash ? 'fierce' : 'idle',
        hitFlash: cycle > 0.47 && cycle < 0.52 ? 0.8 : 0,
        furieAura: 0,
        netted: false,
        koAngle: 0,
        capeWave: t * 6 + 2,
      };

      drawBrute(ctx, leftPose, showcaseLeft.appearance, showcaseLeft.weapons[0] ?? 'epee_large', 0, 1.22);
      drawBrute(ctx, rightPose, showcaseRight.appearance, showcaseRight.weapons[0] ?? 'hache', 0, 1.22);

      if (cycle > 0.44 && cycle < 0.62) {
        const sp = (cycle - 0.44) / 0.18;
        drawSlashArc(ctx, 0, -76, 1, 78, sp, '#FDE047', true);
      }

      ctx.restore();

      // Bottom ground contrast fade for clean control hint
      const botGrad = ctx.createLinearGradient(0, h * 0.85, 0, h);
      botGrad.addColorStop(0, 'rgba(20, 12, 8, 0)');
      botGrad.addColorStop(1, 'rgba(20, 12, 8, 0.72)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h * 0.85, w, h * 0.15);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative h-dvh w-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        data-testid="title-canvas"
        className="block h-full w-full"
      />

      {/* Overlay positioned in upper calm sky space so sparring fighters remain clear below */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-between px-6 py-8 sm:py-10">
        {/* Custom Inline SVG Forged-Iron & Ochre Title Emblem */}
        <div className="flex flex-col items-center text-center mt-2 sm:mt-4">
          <svg
            viewBox="0 0 460 156"
            className="w-[310px] sm:w-[440px] h-auto drop-shadow-[0_10px_14px_rgba(24,14,8,0.55)]"
            role="img"
            aria-label="L'Arène de Fer"
          >
            {/* Crossed blades behind shield crest */}
            <g stroke="#1B120C" strokeWidth="5" strokeLinejoin="round">
              <path d="M56 138 L168 16 L186 28 L74 150 Z" fill="#D4D4D8" />
              <path d="M404 138 L292 16 L274 28 L386 150 Z" fill="#D4D4D8" />
              {/* Forged parchment banner plaque */}
              <path
                d="M36 42 L424 42 L408 118 L230 134 L52 118 Z"
                fill="#D94126"
              />
              <path
                d="M48 52 L412 52 L399 110 L230 124 L61 110 Z"
                fill="#F4E3C1"
              />
            </g>
            {/* Rivets */}
            <circle cx="62" cy="64" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
            <circle cx="398" cy="64" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
            <circle cx="72" cy="102" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
            <circle cx="388" cy="102" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
            {/* Main Display Title */}
            <text
              x="230"
              y="98"
              textAnchor="middle"
              fill="#1E130D"
              stroke="#FAF1E2"
              strokeWidth="4"
              paintOrder="stroke fill"
              style={{
                fontFamily: '"Bricolage Grotesque", sans-serif',
                fontWeight: 800,
                fontSize: '58px',
                letterSpacing: '-0.02em',
              }}
            >
              L’ARÈNE
            </text>
            {/* Subtitle ribbon */}
            <rect x="130" y="114" width="200" height="28" rx="6" fill="#241913" stroke="#1B120C" strokeWidth="3.5" />
            <text
              x="230"
              y="133"
              textAnchor="middle"
              fill="#F3C767"
              style={{
                fontFamily: '"Bricolage Grotesque", sans-serif',
                fontWeight: 700,
                fontSize: '15px',
                letterSpacing: '0.42em',
              }}
            >
              DE FER
            </text>
          </svg>

          {/* Primary Actions */}
          <div className="pointer-events-auto mt-6 w-full max-w-[340px] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="comic-btn col-span-2 min-h-[54px] px-7 py-3 rounded-xl bg-[#D94126] hover:bg-[#E84D31] text-[#FFF8EE] font-display text-lg font-extrabold tracking-tight whitespace-nowrap cursor-pointer"
            >
              Entrer dans l’Arène
            </button>
            <button
              type="button"
              data-testid="title-creator-btn"
              onClick={onOpenCreator}
              className="comic-btn min-h-[46px] px-3 rounded-xl bg-[#211813] hover:bg-[#2E2219] border border-[#4A3828] text-[#F3E9D8] font-display text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              Nouveau personnage
            </button>
            <button
              type="button"
              onClick={onQuickFight}
              className="comic-btn min-h-[46px] px-3 rounded-xl bg-[#211813] hover:bg-[#2E2219] border border-[#4A3828] text-[#F3E9D8] font-display text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              Combat rapide
            </button>
          </div>
        </div>

        {/* Clean single-line control hint in bottom safe margin */}
        <p className="hidden sm:block text-sm font-medium text-[#FAF1E2]/90 tracking-wide ink-outline-sm text-center">
          Entrée ou Espace pour lancer · P Pause · M Son
        </p>
      </div>
    </div>
  );
};
