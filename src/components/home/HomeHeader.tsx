import React, { useEffect, useState } from 'react';
import { Logo, LogoMark } from '../Logo';

const LINKS: [href: string, label: string][] = [
  ['#concept', 'Le jeu'],
  ['#classes', 'Les classes'],
  ['#style', 'Votre style'],
  ['#arsenal', 'L’arsenal'],
  ['#champions', 'Les champions'],
  ['#programme', 'Au programme'],
];

/** Vrai une fois le grand logo de l'accueil passé : la barre montre alors le sien, jamais les deux ensemble. */
function useBigLogoGone(): boolean {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target);
          else seen.delete(e.target);
        }
        setGone(seen.size === 0);
      },
      { rootMargin: '-60px 0px 0px' },
    );
    document.querySelectorAll('[data-big-logo]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return gone;
}

/** Barre du haut de l'accueil : le logo, les parties de la page, la connexion et le bouton pour jouer. */
export const HomeHeader: React.FC<{ onStart: () => void; onOpenAuth?: () => void }> = ({ onStart, onOpenAuth }) => {
  const gone = useBigLogoGone();
  return (
    <header className="sticky top-0 z-40 bg-[#140F0B]">
      <div className="mx-auto flex h-[57px] max-w-[1264px] items-center justify-between gap-3 px-4 sm:px-8 short:h-[49px]">
        <button
          type="button"
          aria-label="Baston Club, revenir en haut de la page"
          onClick={() => window.scrollTo({ top: 0 })}
          className="grid shrink-0 cursor-pointer items-center justify-items-start rounded-md"
        >
          <LogoMark className={`col-start-1 row-start-1 h-[42px] w-auto transition-opacity duration-200 short:h-9 ${gone ? 'opacity-0' : ''}`} />
          <Logo className={`col-start-1 row-start-1 h-[47px] w-auto transition-opacity duration-200 short:h-10 ${gone ? '' : 'opacity-0'}`} />
        </button>

        <nav aria-label="Parties de la page" className="hidden items-center gap-6 whitespace-nowrap text-sm font-semibold text-[#C8B092] lg:flex">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="rounded-sm py-2 transition-colors hover:text-[#FAF1E2]">
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {onOpenAuth && (
            <button
              type="button"
              data-testid="title-login-btn"
              onClick={onOpenAuth}
              className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl px-2.5 text-sm font-bold text-[#F3C767] hover:text-[#FFF8EE]"
            >
              Se connecter
            </button>
          )}
          <button
            type="button"
            onClick={onStart}
            className="comic-btn min-h-[40px] cursor-pointer rounded-xl bg-[#D94126] px-4 font-display text-sm font-extrabold text-[#FFF8EE] hover:bg-[#E84D31] sm:px-5"
          >
            JOUER
          </button>
        </div>
      </div>
    </header>
  );
};
