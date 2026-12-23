import React from 'react';

const INK = '#1B120C';
const SHIELD = 'M60 26 L96 38 V68 C96 92 80 106 60 114 C40 106 24 92 24 68 V38 Z';
const FACE = 'M60 35 L88 44 V68 C88 87 76 98 60 105 C44 98 32 87 32 68 V44 Z';
const HALF = 'M60 35 L88 44 V68 C88 87 76 98 60 105 Z';
/** Teintes de chaque ligue : clair, foncé, liseré. */
const TONES: [light: string, dark: string, rim: string][] = [
  ['#A7AEB6', '#7D858E', '#5D646C'],
  ['#DE9450', '#B26A2C', '#8A4E1E'],
  ['#EEF2F6', '#BCC6D0', '#8D99A6'],
  ['#FFD75A', '#E0A524', '#B27C12'],
  ['#7FE8DA', '#35B5A5', '#1E7F75'],
  ['#8ADBFF', '#38A5DD', '#1F6FA3'],
  ['#FF8296', '#D9304C', '#F3C767'],
];

/** L'écu d'une ligue. Il s'orne en montant : chevrons, lauriers, ailes, couronne, épées. */
export const Crest: React.FC<{ rank: number; className?: string }> = ({ rank, className = '' }) => {
  const [light, dark, rim] = TONES[rank] ?? TONES[0];
  const chevrons = Math.min(3, rank);
  return (
    <svg viewBox="0 0 120 124" className={className} aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {rank >= 6 &&
        [-1, 1].map((d) => (
          <g key={d} transform={`translate(60 70) rotate(${48 * d})`}>
            <path d="M-5 42 V-52 L0 -64 L5 -52 V42 Z" fill="#E7ECF1" />
            <path d="M-14 40 H14 V47 H-14 Z" fill="#E8B54A" />
          </g>
        ))}
      {rank >= 4 &&
        [-1, 1].map((d) => (
          <g key={d} transform={`translate(60 0) scale(${d} 1)`}>
            <path d="M34 44 L58 30 L55 43 L59 46 L52 56 L55 60 L45 69 L46 74 L34 78 Z" fill={light} />
            <path d="M36 54 L52 46 M36 64 L48 58" fill="none" strokeWidth="2.4" />
          </g>
        ))}
      {rank >= 3 &&
        [-1, 1].map((d) => (
          <g key={d} transform={`translate(60 0) scale(${d} 1)`} fill={rank >= 6 ? '#F3C767' : '#6FAE4E'} strokeWidth="2.6">
            <path d="M8 119 C24 117 37 106 41 90 L45 92 C41 109 26 121 9 123 Z" />
            <path d="M40 90 C48 88 53 81 52 73 C44 75 39 82 40 90 Z" />
            <path d="M34 103 C43 104 50 99 52 91 C43 90 36 95 34 103 Z" />
            <path d="M22 113 C30 118 39 116 44 109 C36 104 27 106 22 113 Z" />
          </g>
        ))}
      <path d={SHIELD} fill={rim} strokeWidth="3.6" />
      <path d={FACE} fill={light} strokeWidth="2.6" />
      <path d={HALF} fill={dark} stroke="none" />
      <path d={FACE} fill="none" strokeWidth="2.6" />
      {rank === 0 && <path d="M60 52 V84 M48 62 H72" strokeWidth="7" />}
      {Array.from({ length: chevrons }, (_, i) => {
        const y = 71 + (i - (chevrons - 1) / 2) * 15;
        return <path key={i} d={`M43 ${y + 5} L60 ${y - 6} L77 ${y + 5} V${y + 13} L60 ${y + 2} L43 ${y + 13} Z`} fill="#FAF1E2" strokeWidth="2.4" />;
      })}
      {rank >= 5 && <path d="M38 27 L34 6 L48 15 L60 2 L72 15 L86 6 L82 27 Z" fill="#F3C767" strokeWidth="3.2" />}
      {rank >= 5 && <path d="M38 27 H82 V33 H38 Z" fill="#D99A2B" strokeWidth="2.6" />}
    </svg>
  );
};
