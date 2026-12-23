import React, { useEffect } from 'react';
import type { Brute, BuildClassId } from '../game/types';
import { Arsenal } from './home/Arsenal';
import { Champions } from './home/Champions';
import { Classes } from './home/Classes';
import { Finale } from './home/Finale';
import { Hero } from './home/Hero';
import { HomeHeader } from './home/HomeHeader';
import { Points } from './home/Points';
import { Programme } from './home/Programme';
import { Story } from './home/Story';

interface TitleScreenProps {
  playerBrute: Brute;
  isFirstVisit?: boolean;
  onStart: () => void;
  onOpenCreator: () => void;
  onQuickFight: () => void;
  /** premier passage : ouvre la création avec cette classe, et cette voie si elle est donnée */
  onCreateAs: (classId: BuildClassId, build?: string) => void;
  /** absent quand un compte est déjà connecté */
  onOpenAuth?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerBrute,
  isFirstVisit = false,
  onStart,
  onOpenCreator,
  onQuickFight,
  onCreateAs,
  onOpenAuth,
}) => {
  const hasProgress = playerBrute.wins + playerBrute.losses > 0 || playerBrute.level > 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
      if (e.code === 'Enter') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#18120E] text-[#FAF1E2]">
      <HomeHeader onStart={onStart} onOpenAuth={onOpenAuth} />
      <main>
        <Hero
          playerBrute={playerBrute}
          hasProgress={hasProgress}
          isFirstVisit={isFirstVisit}
          onStart={onStart}
          onOpenCreator={onOpenCreator}
          onQuickFight={onQuickFight}
        />
        <Story />
        <Classes onCreate={isFirstVisit ? onCreateAs : undefined} />
        <Points onCreate={isFirstVisit ? onCreateAs : undefined} />
        <Arsenal />
        <Champions />
        <Programme />
        <Finale onStart={onStart} />
      </main>
    </div>
  );
};
