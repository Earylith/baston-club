import React from 'react';
import { ASTON, CLUB, CLUB_TRANSFORM, HELMET, HELMET_OUTLINE, LOGO_BOX, LOGO_COLORS, MARK_BOX, PLATE, PLATE_SHADE } from './logoArt';

const box = (b: { x: number; y: number; w: number; h: number }) => `${b.x} ${b.y} ${b.w} ${b.h}`;

const Helmet: React.FC = () => (
  <>
    {HELMET.map(({ d, fill }) => (
      <path key={d} d={d} fill={fill} />
    ))}
  </>
);

/** Le casque seul, pour les petits formats. */
export const LogoMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox={box(MARK_BOX)} className={className} role="img" aria-label="Baston Club">
    <g fill={LOGO_COLORS.ink} stroke={LOGO_COLORS.ink} strokeWidth="12" strokeLinejoin="round">
      {HELMET_OUTLINE.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
    <Helmet />
  </svg>
);

/** Le logo entier : « Baston », dont le B est un casque, debout sur la plaque « Club ». `big` : le grand, en tête de l'accueil. */
export const Logo: React.FC<{ className?: string; big?: boolean }> = ({ className = '', big = false }) => (
  <svg viewBox={box(LOGO_BOX)} className={className} role="img" aria-label="Baston Club, L’Arène de Fer" data-big-logo={big || undefined}>
    <g fill={LOGO_COLORS.ink} stroke={LOGO_COLORS.ink} strokeWidth="13" strokeLinejoin="round">
      {[5, 0].map((drop) => (
        <g key={drop} transform={`translate(0 ${drop})`}>
          {HELMET_OUTLINE.map((d) => (
            <path key={d} d={d} />
          ))}
          {ASTON.map(({ x, d }) => (
            <path key={x} d={d} transform={`translate(${x} 0)`} fillRule="evenodd" />
          ))}
          <path d={PLATE} />
        </g>
      ))}
    </g>
    <Helmet />
    {ASTON.map(({ x, d, shade }) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <path d={d} fill={LOGO_COLORS.cream} fillRule="evenodd" />
        <path d={shade} fill={LOGO_COLORS.creamShade} />
      </g>
    ))}
    <path d={PLATE} fill={LOGO_COLORS.red} />
    <path d={PLATE_SHADE} fill={LOGO_COLORS.redShade} />
    <g transform={CLUB_TRANSFORM} fill={LOGO_COLORS.cream} fillRule="evenodd">
      {CLUB.map(({ x, d }) => (
        <path key={x} d={d} transform={`translate(${x} 0)`} />
      ))}
    </g>
  </svg>
);
