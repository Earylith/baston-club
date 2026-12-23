import React from 'react';
import { Swords } from 'lucide-react';
import { GUEST_MAX_LEVEL } from '../../game/authService';
import { LADDER_TIERS } from '../../game/elo';
import { Crest } from './Crest';

/** La fin de la page : les sept ligues, une question, un bouton. */
export const Finale: React.FC<{ onStart: () => void }> = ({ onStart }) => (
    <section className="bg-[#C2341C] text-[#FFF8EE]">
      <div className="mx-auto max-w-[1264px] px-4 pb-14 pt-12 text-center sm:px-8 lg:pb-20 lg:pt-20">
        <h2 className="poster text-[50px] sm:text-7xl lg:text-[96px]">Jusqu’où irez-vous ?</h2>

        <ol className="mx-auto mt-8 flex max-w-[1060px] flex-wrap items-end justify-center gap-x-1.5 gap-y-5 sm:gap-x-4 lg:mt-12 lg:flex-nowrap lg:gap-x-7">
          {LADDER_TIERS.map((t, i) => (
            <li key={t.id} className="w-[23%] shrink-0 sm:w-auto" style={{ '--haut': `${92 + i * 9}px` } as React.CSSProperties}>
              <Crest rank={i} className="mx-auto h-[74px] w-auto sm:h-[92px] lg:h-[var(--haut)]" />
              <span className="mt-2 block font-display text-sm font-extrabold sm:text-base">{t.label}</span>
            </li>
          ))}
        </ol>

        <p className="mx-auto mt-8 max-w-[52ch] text-base font-semibold leading-relaxed sm:text-lg lg:mt-11">
          Sept ligues, du Fer à la Légende. La suite dépend de vous.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="comic-btn mx-auto mt-6 flex min-h-[70px] w-full max-w-[380px] cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#1B120C] px-8 font-display text-[30px] font-extrabold tracking-wide text-[#F6D588] hover:bg-[#2A1D14]"
        >
          <Swords className="h-7 w-7 shrink-0" />
          JOUER
        </button>
        <p className="mt-4 text-sm font-bold">Gratuit, sans inscription jusqu’au niveau {GUEST_MAX_LEVEL}.</p>
      </div>
    </section>
);
