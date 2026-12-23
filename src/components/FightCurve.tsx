import React, { useRef, useState } from 'react';
import type { FightPoint } from '../game/fightStory';

/** Couleurs des deux camps sur fond sombre, dans la teinte de leurs barres de vie. */
const MINE = '#E8593F';
const THEIRS = '#5BA3E0';
const SURFACE = '#211813';

/**
 * Le film du combat : les PV des deux camps, du premier coup au dernier. Glisser le doigt ou la souris
 * sur la courbe montre les PV à cet instant.
 */
export const FightCurve: React.FC<{ film: readonly FightPoint[]; me: string; foe: string }> = ({ film, me, foe }) => {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const last = film.length - 1;
  if (last < 1) return null;
  const seen = film[at ?? last];
  const x = (i: number) => (100 * i) / last;
  const line = (side: 'left' | 'right') => film.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${100 - p[side]}`).join('');
  const read = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * last))));
  };
  const legend = (name: string, color: string, value: number, end = false) => (
    <span className={`flex min-w-0 items-baseline gap-1.5 ${end ? 'flex-row-reverse text-right' : ''}`}>
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="min-w-0 break-words text-[#C9B59C]">{name}</span>
      <span className="shrink-0 font-mono-num font-extrabold text-[#F3E9D8]">{value} %</span>
    </span>
  );
  return (
    <figure data-testid="fight-curve" className="rounded-xl px-3 pb-3 pt-2" style={{ backgroundColor: SURFACE }}>
      <figcaption className="flex items-start justify-between gap-3 text-[11px] font-bold leading-snug">
        {legend(me, MINE, seen.left)}
        {legend(foe, THEIRS, seen.right, true)}
      </figcaption>
      <div
        ref={box}
        role="img"
        aria-label={`PV au fil du combat : ${me} finit à ${film[last].left} %, ${foe} à ${film[last].right} %.`}
        className="relative mt-2 h-16 cursor-crosshair touch-pan-y short:h-12"
        onPointerDown={read}
        onPointerMove={read}
        onPointerLeave={() => setAt(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {[0, 50, 100].map((y) => (
            <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#3A2C22" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          {(['right', 'left'] as const).map((side) => (
            <path
              key={side}
              d={line(side)}
              fill="none"
              stroke={side === 'left' ? MINE : THEIRS}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {at !== null && <line x1={x(at)} x2={x(at)} y1="0" y2="100" stroke="#A8957D" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>
        {(['right', 'left'] as const).map((side) => (
          <span
            key={side}
            aria-hidden="true"
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${x(at ?? last)}%`,
              top: `${100 - seen[side]}%`,
              backgroundColor: side === 'left' ? MINE : THEIRS,
              boxShadow: `0 0 0 2px ${SURFACE}`,
            }}
          />
        ))}
      </div>
    </figure>
  );
};
