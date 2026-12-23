import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, Hammer, Swords, Zap } from 'lucide-react';
import { GUEST_MAX_LEVEL } from '../../game/authService';
import type { Brute } from '../../game/types';
import { BrutePortraitSvg } from '../BrutePortraitSvg';
import { useMedia } from '../kit';
import { Logo } from '../Logo';
import { BillSide, TitleDuel } from '../TitleDuel';

interface HeroProps {
  playerBrute: Brute;
  hasProgress: boolean;
  isFirstVisit: boolean;
  onStart: () => void;
  onOpenCreator: () => void;
  onQuickFight: () => void;
}

/** Un combattant de l'affiche. Sans « min-w-0 » : un nom long passe à la ligne entre deux mots, jamais par-dessus son voisin. */
const BillFighter: React.FC<{ side: BillSide; right?: boolean }> = ({ side, right = false }) => (
  <span className={`flex items-center gap-1.5 @min-[386px]:gap-2 ${right ? 'flex-row-reverse text-right' : ''}`}>
    <BrutePortraitSvg
      appearance={side.brute.appearance}
      equippedGear={side.brute.equippedGear}
      size={48}
      className="!h-[34px] !w-[34px] shrink-0 @min-[326px]:!h-10 @min-[326px]:!w-10 @min-[386px]:!h-12 @min-[386px]:!w-12"
    />
    <span className="leading-tight">
      <span className="block font-display text-[13px] font-extrabold text-[#FAF1E2] @min-[345px]:text-[14px] @min-[386px]:text-[15px]">
        {side.build}
      </span>
      <span className="block text-xs font-bold" style={{ color: side.color }}>
        {side.className}
      </span>
    </span>
  </span>
);

/** Le haut de l'accueil : un vrai combat sur toute la largeur, le logo dans le ciel, et le bandeau pour entrer dans l'arène. */
export const Hero: React.FC<HeroProps> = ({ playerBrute, hasProgress, isFirstVisit, onStart, onOpenCreator, onQuickFight }) => {
  const [bill, setBill] = useState<BillSide[]>([]);
  const emblemRef = useRef<HTMLDivElement | null>(null);
  const [inset, setInset] = useState(90);
  const onBill = useCallback((b: BillSide[]) => setBill(b), []);
  // grand écran : le logo est dans le coin, téléphone couché : à côté du combat. Dans les deux cas, il ne prend rien à la scène.
  const beside = useMedia('(min-width: 64rem), ((max-height: 30rem) and (min-width: 40rem))');

  useEffect(() => {
    const el = emblemRef.current;
    if (!el) return;
    const measure = () => setInset(beside ? 12 : Math.round(el.offsetTop + el.offsetHeight + 6));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [beside]);

  return (
    <section className="relative isolate flex min-h-[calc(100dvh-97px)] w-full select-none flex-col overflow-hidden bg-[#18120E] short:min-h-[calc(100dvh-49px)] short:flex-row">
      <div className="relative min-h-[300px] flex-1 short:order-2 short:min-h-0">
        <TitleDuel hero={hasProgress ? playerBrute : null} inset={inset} onBill={onBill} className="!absolute inset-0" />
        <div ref={emblemRef} className="pointer-events-none absolute inset-x-0 top-2.5 flex justify-center lg:inset-x-auto lg:left-7 lg:top-5 short:hidden">
          <Logo big className="h-auto w-[150px] sm:w-[180px] lg:w-[212px]" />
        </div>
      </div>

      {/* Le bandeau : une bande rouge bien droite, puis l'encre */}
      <div className="relative z-10 shrink-0 border-t-[6px] border-[#D94126] bg-[#18120E] px-4 pb-6 pt-5 sm:px-8 lg:pb-7 lg:pt-7 short:order-1 short:flex short:w-[46%] short:flex-col short:justify-center short:border-r-[6px] short:border-t-0 short:px-5 short:py-2">

        <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-x-6 gap-y-4 lg:grid-cols-[1fr_260px_1fr] xl:gap-x-10 xl:grid-cols-[1fr_340px_1fr] short:gap-y-1.5">
          <div className="hidden short:block">
            <Logo big className="h-auto w-[164px]" />
          </div>

          <div className="text-center lg:text-left short:text-left">
            <h1 className="poster text-[27px] text-[#FAF1E2] sm:text-[34px] short:text-[21px]">
              Créez votre combattant, défiez ceux des autres joueurs
            </h1>
            <p className="mt-1.5 text-sm font-semibold text-[#C9B59C] short:mt-1 short:text-xs">
              Gratuit, sans inscription jusqu’au niveau {GUEST_MAX_LEVEL}.
            </p>
          </div>

          <div>
            <button
              type="button"
              data-start="true"
              data-testid="hero-play-btn"
              onClick={onStart}
              className="comic-btn flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#D94126] px-7 font-display text-[28px] font-extrabold tracking-wide text-[#FFF8EE] hover:bg-[#EA4C30] lg:min-h-[74px] lg:text-[32px] short:min-h-[46px] short:text-xl"
            >
              <Swords className="h-7 w-7 shrink-0 short:h-5 short:w-5" />
              JOUER
            </button>
            {!isFirstVisit && (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 short:mt-1.5">
                <button
                  type="button"
                  data-testid="title-creator-btn"
                  onClick={onOpenCreator}
                  className="comic-btn flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2E2219] px-2 font-display text-sm font-bold text-[#F3E9D8] hover:bg-[#3B2C20] short:min-h-[38px] short:text-xs"
                >
                  <Hammer className="h-4 w-4 shrink-0 text-[#E8B54A]" />
                  Atelier
                </button>
                <button
                  type="button"
                  onClick={onQuickFight}
                  className="comic-btn flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2E2219] px-2 font-display text-sm font-bold text-[#F3E9D8] hover:bg-[#3B2C20] short:min-h-[38px] short:text-xs"
                >
                  <Zap className="h-4 w-4 shrink-0 text-[#E8B54A]" />
                  Duel rapide
                </button>
              </div>
            )}
          </div>

          {/* L'affiche : hauteur réservée, pour que le combat ne bouge pas quand les noms changent */}
          <div className="@container min-h-[54px] short:hidden" aria-hidden={bill.length < 2}>
            {bill.length === 2 && (
              <div className="flex min-h-[54px] items-center justify-center gap-2.5 @min-[326px]:gap-2 @min-[386px]:gap-3 lg:justify-end">
                <BillFighter side={bill[0]} />
                <span className="hidden shrink-0 text-[11px] font-bold text-[#A8957D] @min-[326px]:block @min-[386px]:text-xs">contre</span>
                <BillFighter side={bill[1]} right />
              </div>
            )}
          </div>
        </div>

        <a
          href="#concept"
          className="relative mx-auto mt-4 hidden w-fit items-center gap-1.5 text-sm font-bold text-[#C9B59C] hover:text-[#FAF1E2] lg:flex"
        >
          Comment ça se joue
          <ArrowDown className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
};
