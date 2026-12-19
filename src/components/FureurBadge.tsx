import React from 'react';
import { Flame } from 'lucide-react';
import { formatFureurCountdown, getMsUntilNextFureur } from '../game/fureur';
import { FureurState } from '../game/types';

interface FureurBadgeProps {
  fureur: FureurState;
  now?: number;
  compact?: boolean;
  className?: string;
}

export const FureurBadge: React.FC<FureurBadgeProps> = ({
  fureur,
  now = Date.now(),
  compact = false,
  className = '',
}) => {
  const isEmpty = fureur.current <= 0;
  const isOverflow = fureur.current > fureur.max;
  const msLeft = getMsUntilNextFureur(fureur, now);
  const countdown = msLeft > 0 ? formatFureurCountdown(msLeft) : null;

  return (
    <div
      data-testid="fureur-badge"
      title={
        countdown
          ? `Fureur : ${fureur.current}/${fureur.max} · +1 dans ${countdown} (10 combats / 4h)`
          : `Fureur : ${fureur.current}/${fureur.max} (pleine · 1 Fureur par combat)`
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono-num text-xs font-bold ${
        isEmpty
          ? 'bg-[#2B1612] border-[#EF4444]/60 text-[#FCA5A5]'
          : isOverflow
          ? 'bg-[#2E2110] border-[#FACC15]/70 text-[#FEF08A]'
          : 'bg-[#241A15] border-[#4A372B] text-[#F3E9D8]'
      } ${className}`}
    >
      <Flame
        className={`w-4 h-4 shrink-0 ${
          isEmpty ? 'text-[#EF4444]' : isOverflow ? 'text-[#FACC15]' : 'text-[#F97316]'
        }`}
      />
      <span>
        {fureur.current}/{fureur.max}
      </span>
      {!compact && <span className="text-[#A8957D] font-sans font-semibold">Fureur</span>}
      {countdown && (
        <span className="text-[11px] text-[#FDBA74] border-l border-[#4A372B] pl-1.5">
          +1 · {countdown}
        </span>
      )}
    </div>
  );
};
