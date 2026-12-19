import React, { useEffect, useRef } from 'react';
import {
  ChevronDown,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Hammer,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { ARENA_LIST, ARENAS, STARTER_ORIGINS } from '../game/catalog';
import { COMBAT_CLASS_LIST, MAX_LEVEL } from '../game/balance';
import { CLASS_GUIDE_BY_ID, STAT_GUIDE, STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import { createStarterBrute, generateRivalBrute } from '../game/bruteGenerator';
import { drawBrute, drawSlashArc, FighterPose } from '../game/fighterArt';
import { GUEST_MAX_LEVEL } from '../game/authService';
import { computeStageGroundLayout } from '../game/stageLayout';
import { Brute } from '../game/types';
import { screenDpr } from '../game/renderQuality';
import { WeaponIconSvg } from './BrutePortraitSvg';

interface TitleScreenProps {
  playerBrute: Brute;
  isFirstVisit?: boolean;
  onStart: () => void;
  onOpenCreator: () => void;
  onQuickFight: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerBrute,
  isFirstVisit = false,
  onStart,
  onOpenCreator,
  onQuickFight,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const bruteRef = useRef(playerBrute);
  bruteRef.current = playerBrute;

  const hasProgress = playerBrute.wins + playerBrute.losses > 0 || playerBrute.level > 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.code === 'Enter') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  // Live animated sparring backdrop inside the Hero section
  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;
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
    let cachedW = hero.clientWidth || window.innerWidth;
    let cachedH = hero.clientHeight || window.innerHeight;

    const resize = () => {
      const dpr = screenDpr();
      cachedW = hero.clientWidth || window.innerWidth;
      cachedH = hero.clientHeight || window.innerHeight;
      canvas.width = Math.floor(cachedW * dpr);
      canvas.height = Math.floor(cachedH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(hero);

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      t += dt;

      const w = cachedW;
      const h = cachedH;

      const targetGroundRatio = w < h ? 0.87 : 0.90;
      const panX = Math.sin(t * 0.35) * 18;
      const layout = computeStageGroundLayout({
        canvasW: w,
        canvasH: h,
        imgGroundRatio: ARENAS.colosseum.groundYRatio,
        targetGroundRatio,
        zoom: 1.06,
        parallaxOffsetX: panX,
      });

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

      const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      topGrad.addColorStop(0, 'rgba(20, 12, 8, 0.68)');
      topGrad.addColorStop(0.55, 'rgba(20, 12, 8, 0.25)');
      topGrad.addColorStop(1, 'rgba(20, 12, 8, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, h * 0.62);

      const cycle = (t % 3.2) / 3.2;
      const clash = cycle > 0.36 && cycle < 0.58;
      const lunge = clash ? Math.sin(((cycle - 0.36) / 0.22) * Math.PI) : 0;

      const worldScale = Math.min(w / 1000, h / 560) * (w < 640 ? 1.15 : 1.0);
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

      // Smooth fade into dark landing page body below
      const botGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
      botGrad.addColorStop(0, 'rgba(24, 18, 14, 0)');
      botGrad.addColorStop(1, 'rgba(24, 18, 14, 0.98)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const scrollToDetails = () => {
    document.getElementById('decouvrir')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh w-full bg-[#18120E] text-[#FAF1E2] overflow-x-hidden">
      {/* Barre supérieure légère */}
      <header className="sticky top-0 z-40 border-b border-[#33261D]/80 bg-[#140F0B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D94126] text-[#FFF8EE] border border-[#1E130D]">
              <Swords className="h-4 w-4" />
            </span>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#FAF1E2]">
              Baston Club
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#C8B092]">
            <a href="#decouvrir" className="hover:text-[#FAF1E2] transition-colors">
              Le jeu
            </a>
            <a href="#classes" className="hover:text-[#FAF1E2] transition-colors">
              5 Classes
            </a>
            <a href="#stats" className="hover:text-[#FAF1E2] transition-colors">
              Statistiques
            </a>
            <a href="#arenes" className="hover:text-[#FAF1E2] transition-colors">
              Arènes
            </a>
            <a href="#online" className="hover:text-[#FAF1E2] transition-colors">
              PvP &amp; Classement
            </a>
          </nav>

          <button
            type="button"
            onClick={onStart}
            className="comic-btn min-h-[40px] rounded-xl bg-[#D94126] hover:bg-[#E84D31] px-4 sm:px-5 font-display text-sm font-extrabold text-[#FFF8EE] cursor-pointer"
          >
            JOUER
          </button>
        </div>
      </header>

      {/* HERO plein écran avec arène animée en direct + GROS BOUTON JOUER */}
      <section
        ref={heroRef}
        className="relative min-h-[90dvh] sm:min-h-[680px] w-full flex flex-col items-center justify-between overflow-hidden select-none"
      >
        <canvas
          ref={canvasRef}
          data-testid="title-canvas"
          className="absolute inset-0 block h-full w-full"
        />

        <div className="relative z-10 flex w-full max-w-4xl flex-1 flex-col items-center justify-between px-4 pt-3 pb-4 sm:pt-5 sm:pb-5 text-center">
          <div className="flex flex-col items-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/50 bg-[#1B120C]/85 px-3 py-0.5 text-[11px] font-bold text-[#FEF08A] mb-2">
              <Globe className="w-3.5 h-3.5 text-[#4ADE80]" />
              PvP Asynchrone · Gratuit · PC &amp; Mobile
            </span>

            {/* Emblème SVG forgé Baston Club */}
            <svg
              viewBox="0 0 460 156"
              className="w-[240px] sm:w-[340px] h-auto drop-shadow-[0_10px_16px_rgba(24,14,8,0.65)]"
              role="img"
              aria-label="Baston Club — L'Arène de Fer"
            >
              <g stroke="#1B120C" strokeWidth="5" strokeLinejoin="round">
                <path d="M56 138 L168 16 L186 28 L74 150 Z" fill="#D4D4D8" />
                <path d="M404 138 L292 16 L274 28 L386 150 Z" fill="#D4D4D8" />
                <path d="M36 42 L424 42 L408 118 L230 134 L52 118 Z" fill="#D94126" />
                <path d="M48 52 L412 52 L399 110 L230 124 L61 110 Z" fill="#F4E3C1" />
              </g>
              <circle cx="62" cy="64" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
              <circle cx="398" cy="64" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
              <circle cx="72" cy="102" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
              <circle cx="388" cy="102" r="4.5" fill="#78716C" stroke="#1B120C" strokeWidth="2.5" />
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
                  fontSize: '54px',
                  letterSpacing: '-0.02em',
                }}
              >
                BASTON CLUB
              </text>
              <rect x="115" y="114" width="230" height="28" rx="6" fill="#241913" stroke="#1B120C" strokeWidth="3.5" />
              <text
                x="230"
                y="133"
                textAnchor="middle"
                fill="#F3C767"
                style={{
                  fontFamily: '"Bricolage Grotesque", sans-serif',
                  fontWeight: 700,
                  fontSize: '14px',
                  letterSpacing: '0.32em',
                }}
              >
                L’ARÈNE DE FER
              </text>
            </svg>

            <p className="mt-1.5 max-w-xl text-xs sm:text-sm font-semibold text-[#FAF1E2] ink-outline-sm leading-snug">
              Crée ton combattant, forge tes armes légendaires et défie les vrais joueurs de l’arène en mode{' '}
              <span className="text-[#FACC15]">Manuel tactique</span> ou{' '}
              <span className="text-[#FACC15]">Automatique</span>.
            </p>

            {/* GROS BOUTON JOUER */}
            <div className="mt-3 w-full max-w-[340px] space-y-2">
              <button
                type="button"
                data-start="true"
                data-testid="hero-play-btn"
                onClick={onStart}
                className="comic-btn w-full min-h-[54px] sm:min-h-[58px] rounded-2xl bg-[#D94126] hover:bg-[#EA4C30] text-[#FFF8EE] px-7 py-2.5 font-display text-xl sm:text-2xl font-extrabold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer ring-2 ring-[#FACC15]/70"
              >
                <Swords className="w-6 h-6 shrink-0" />
                <span>{isFirstVisit ? 'JOUER' : 'JOUER'}</span>
              </button>

              {isFirstVisit ? (
                <p className="text-xs font-bold text-[#FEF08A] ink-outline-sm">
                  Créez votre combattant (pseudo, classe &amp; look) pour démarrer
                </p>
              ) : (
                <>
                  {hasProgress && (
                    <p className="text-xs font-bold text-[#FEF08A] ink-outline-sm">
                      Reprendre avec {playerBrute.name} · Niveau {playerBrute.level}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="title-creator-btn"
                      onClick={onOpenCreator}
                      className="comic-btn min-h-[46px] px-3 rounded-xl bg-[#211813]/95 hover:bg-[#2E2219] border border-[#4A3828] text-[#F3E9D8] font-display text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                    >
                      Atelier / Personnage
                    </button>
                    <button
                      type="button"
                      onClick={onQuickFight}
                      className="comic-btn min-h-[46px] px-3 rounded-xl bg-[#211813]/95 hover:bg-[#2E2219] border border-[#4A3828] text-[#F3E9D8] font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-[#FACC15]" />
                      <span>Duel rapide</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={scrollToDetails}
            className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-[#18120E]/80 border border-[#4A372B] px-4 py-2 text-xs font-bold text-[#FAF1E2] hover:bg-[#2A1F18] transition-colors cursor-pointer"
          >
            <span>Découvrir le jeu en détail</span>
            <ChevronDown className="w-4 h-4 animate-bounce" />
          </button>
        </div>
      </section>

      {/* Bandeau chiffres clés */}
      <section id="decouvrir" className="border-y border-[#33261D] bg-[#1E1611]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-6 sm:grid-cols-4 sm:px-6">
          {[
            { val: '5 Classes', sub: 'Armes, sorts & passifs uniques' },
            { val: '190+ Objets', sub: 'Armes, armures, gemmes & runes' },
            { val: `Niv. 1 → ${MAX_LEVEL}`, sub: '9 Champions & panoplies légendaires' },
            { val: 'PvP Ladder', sub: '7 ligues ELO · Manuel ou Auto' },
          ].map((stat) => (
            <div
              key={stat.val}
              className="rounded-xl border border-[#33261D] bg-[#16100C] p-3.5 text-center"
            >
              <p className="font-display text-lg sm:text-xl font-extrabold text-[#FACC15]">{stat.val}</p>
              <p className="mt-0.5 text-xs text-[#C8B092]">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 1 : Les 4 piliers du gameplay */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#E2553A]">
            Fun immédiat, vraie profondeur compétitive
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#FAF1E2]">
            Tout ce qui fait vibrer Baston Club
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#C8B092] leading-relaxed">
            Inspiré de l’esprit nerveux de <em>La Brute</em>, repensé avec des combats tactiques,
            un vrai RPG d’équipement et un classement en ligne équilibré.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-[#33261D] bg-[#211813] p-5 sm:p-6 space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#D94126]/20 text-[#F87171]">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              Combat Manuel tactique ou Auto 3×
            </h3>
            <p className="text-sm text-[#C8B092] leading-relaxed">
              Choisis ton style à tout moment : prends le contrôle total avec la <strong>Parade Parfaite</strong> réflexe,
              les <strong>Coups Lourds brise-garde</strong>, les <strong>Feintes</strong>, les <strong>3 postures</strong>,
              les sorts de classe et l’<strong>Exécution</strong> — ou laisse ton combattant se battre en mode Auto jusqu’à vitesse 3×.
            </p>
          </article>

          <article id="online" className="rounded-2xl border border-[#33261D] bg-[#211813] p-5 sm:p-6 space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D]/25 text-[#4ADE80]">
              <Trophy className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              PvP Asynchrone &amp; Classement ELO
            </h3>
            <p className="text-sm text-[#C8B092] leading-relaxed">
              Affronte les vrais combattants construits par les autres joueurs (leur stuff, leurs talents, leurs sorts et leurs compagnons)
              sans attendre qu’ils soient en ligne. Grimpe les <strong>7 ligues ELO</strong> (de <em>Fer</em> à <em>Légende</em>) et défie
              directement les meilleurs du classement !
            </p>
          </article>

          <article className="rounded-2xl border border-[#33261D] bg-[#211813] p-5 sm:p-6 space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6A229]/20 text-[#FACC15]">
              <Hammer className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              Forge, Panoplies, Talents &amp; Compagnons
            </h3>
            <p className="text-sm text-[#C8B092] leading-relaxed">
              À chaque niveau, choisis une carte (<strong>Entraînement</strong>, <strong>Talent de voie</strong> ou <strong>Arsenal</strong> avec armes jusqu’à qualité <em>Mythique</em>).
              Équipe 6 emplacements d’armure, complète des <strong>Panoplies</strong>, sertis des <strong>Gemmes &amp; Runes</strong> et combats aux côtés de ton <strong>Chien, Loup ou Ours</strong>.
            </p>
          </article>

          <article className="rounded-2xl border border-[#33261D] bg-[#211813] p-5 sm:p-6 space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316]/20 text-[#FDBA74]">
              <Flame className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              Fureur équilibrée &amp; accès instantané
            </h3>
            <p className="text-sm text-[#C8B092] leading-relaxed">
              Joue tout de suite <strong>sans créer de compte jusqu’au Niveau {GUEST_MAX_LEVEL}</strong> (y compris contre de vrais joueurs),
              puis lie gratuitement ton compte Google ou Email pour débloquer le Niveau 6 à {MAX_LEVEL}.
              La <strong>Fureur</strong> se recharge au rythme de <strong>10 combats / 4h</strong> (+3 Fureur offerts à chaque niveau !).
            </p>
          </article>
        </div>
      </section>

      {/* Section 2 : Les 5 Classes */}
      <section id="classes" className="border-t border-[#33261D] bg-[#1B140F] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#E8B54A]">
              5 Archétypes équilibrés
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#FAF1E2]">
              Choisis ta classe de combat
            </h2>
            <p className="mt-2 text-sm text-[#C8B092]">
              Chaque classe possède sa propre ressource, ses armes exclusives, 2 voies de talents et une technique ultime.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {COMBAT_CLASS_LIST.map((cls) => {
              const origin = STARTER_ORIGINS.find((o) => o.id === cls.id);
              const guide = CLASS_GUIDE_BY_ID[cls.id];
              return (
                <div
                  key={cls.id}
                  className="rounded-2xl border border-[#33261D] bg-[#211813] p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-[#16100C]"
                        style={{ borderColor: `${cls.accentColor}88` }}
                      >
                        <WeaponIconSvg weaponId={origin?.weapon ?? 'epee_large'} size={28} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-extrabold text-[#FAF1E2] truncate">
                          {cls.name}
                        </h3>
                        <p className="text-[11px] font-bold truncate" style={{ color: cls.auraColor }}>
                          {cls.playstyleTag}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1 shrink-0">
                      {guide.keyStats.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md bg-[#16100C] border border-[#3E2C1F] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold"
                          style={{ color: STAT_GUIDE_BY_KEY[sk].color }}
                        >
                          {STAT_GUIDE_BY_KEY[sk].short}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-[#E8B54A] leading-snug">
                    {guide.tagline}
                  </p>

                  <div className="space-y-1.5 text-xs text-[#C8B092] leading-relaxed flex-1">
                    <p>
                      <strong className="text-[#FAF1E2]">Ressource ({guide.resourceName}) :</strong>{' '}
                      {guide.howToCharge}
                    </p>
                    <p>
                      <strong className="text-[#FAF1E2]">Passif ({guide.passiveName}) :</strong>{' '}
                      {guide.passiveDetail}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#16100C] border border-[#33261D] px-3 py-2.5 text-[11px] space-y-1">
                    <span className="font-bold text-[#FACC15] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      Ultime : {guide.ultimateName}
                    </span>
                    <span className="block text-[#C8B092] leading-snug">{guide.ultimateDetail}</span>
                    <span className="block text-[#9A8670] pt-0.5">{guide.offhandAdvice}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] border-t border-[#2E2219]">
                    <div className="text-[#4ADE80]">
                      <strong>+ </strong>{guide.strengths[0]}
                    </div>
                    <div className="text-[#FCA5A5]">
                      <strong>− </strong>{guide.weaknesses[0]}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2B : Comprendre les 5 Statistiques */}
      <section id="stats" className="border-t border-[#33261D] bg-[#16100C] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#38BDF8]">
              Guide du Combattant
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#FAF1E2]">
              À quoi sert chaque statistique ?
            </h2>
            <p className="mt-2 text-sm text-[#C8B092]">
              <strong>Toutes les 5 stats sont accessibles à toutes les classes</strong> pour un vrai theory-building ! Les stats{' '}
              <span className="text-[#4ADE80] font-bold">★ Optimisées</span> de votre classe montent plus vite (+1 pt bonus au niveau, -15 % Or au Camp), mais rien ne vous empêche de créer un Gladiateur anti-mage (INT) ou un Mage-Tank (PV).
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STAT_GUIDE.map((st) => (
              <article
                key={st.key}
                className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-lg bg-[#16100C] border border-[#3E2C1F] px-2.5 py-1 font-mono-num text-sm font-extrabold"
                    style={{ color: st.color }}
                  >
                    {st.short}
                  </span>
                  <span className="text-[11px] font-bold text-[#9A8670] text-right">
                    {st.label.split(' (')[0]}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#FAF1E2] leading-snug">
                  {st.summary}
                </p>
                <ul className="space-y-1 text-[11px] text-[#C8B092] list-disc pl-3.5 flex-1">
                  {st.effects.map((eff, idx) => (
                    <li key={idx}>{eff}</li>
                  ))}
                </ul>
                <p className="pt-2 border-t border-[#2E2219] text-[10px] font-bold text-[#E8B54A]">
                  {st.bestFor}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 : Les 3 Arènes */}
      <section id="arenes" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#E2553A]">
            Terrain &amp; Stratégie
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#FAF1E2]">
            3 Arènes illustrées aux règles uniques
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {ARENA_LIST.map((arena) => (
            <div
              key={arena.id}
              className="overflow-hidden rounded-2xl border border-[#33261D] bg-[#211813] flex flex-col"
            >
              <div className="relative h-36 w-full overflow-hidden">
                <img
                  src={arena.imageUrl}
                  alt={arena.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#211813] via-transparent to-transparent" />
                <span className="absolute bottom-2.5 left-3 rounded-md bg-[#140F0B]/90 border border-[#E8B54A]/50 px-2 py-0.5 text-[11px] font-bold text-[#FEF08A]">
                  {arena.effectName}
                </span>
              </div>
              <div className="p-4 flex-1">
                <h3 className="font-display text-base font-extrabold text-[#FAF1E2]">{arena.name}</h3>
                <p className="text-xs text-[#9A8670]">{arena.subtitle}</p>
                <p className="mt-2 text-xs text-[#C8B092] leading-relaxed">{arena.effectDesc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section finale : Gros CTA JOUER */}
      <section className="border-t border-[#33261D] bg-gradient-to-b from-[#211711] to-[#140F0B] py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center space-y-5">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D94126] text-[#FFF8EE] border-2 border-[#1E130D]">
            <Crown className="h-7 w-7" />
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-[#FAF1E2]">
            Prêt à entrer dans le Baston Club ?
          </h2>
          <p className="text-sm sm:text-base text-[#C8B092] max-w-xl mx-auto">
            Lance ton premier duel en moins de 5 secondes. Gratuit, jouable sur ordinateur comme sur smartphone,
            sans inscription jusqu’au Niveau {GUEST_MAX_LEVEL}.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="comic-btn w-full sm:w-auto min-w-[260px] min-h-[64px] rounded-2xl bg-[#D94126] hover:bg-[#EA4C30] text-[#FFF8EE] px-10 py-4 font-display text-2xl font-extrabold tracking-wide flex items-center justify-center gap-3 cursor-pointer ring-2 ring-[#FACC15]/70"
            >
              <Swords className="w-7 h-7 shrink-0" />
              <span>JOUER MAINTENANT</span>
            </button>
          </div>
          <p className="text-xs text-[#8E7964] flex items-center justify-center gap-2">
            <Shield className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Équilibré par simulations · 9 Champions · Classement ELO en direct</span>
          </p>
        </div>
      </section>
    </div>
  );
};
