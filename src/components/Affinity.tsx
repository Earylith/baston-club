import React from 'react';
import { scalingList, ScalingGrade, ScalingStat } from '../game/attributes';
import { BUILDS } from '../game/builds';
import { describeProperty, listProperties, PropertyMap } from '../game/properties';
import type { WeaponDef } from '../game/types';

/**
 * Affinités et propriétés : les deux informations qui disent à quel combattant va un objet.
 * Les mêmes partout : arsenal, atelier, comparaison, fiche d'un rival.
 */
const STAT_TINT: Record<ScalingStat, string> = {
  hp: '#F87171',
  strength: '#FB923C',
  agility: '#4ADE80',
  speed: '#38BDF8',
  intelligence: '#C084FC',
};
const GRADE_WORD: Record<ScalingGrade, string> = {
  S: 'excellente',
  A: 'très bonne',
  B: 'bonne',
  C: 'moyenne',
  D: 'faible',
};

/** « Force A », « Agilité D » : l'affinité d'une arme avec chaque caractéristique. */
export const AffinityPills: React.FC<{ scaling: ReturnType<typeof scalingList>; className?: string }> = ({ scaling, className = '' }) => (
  <ul className={`flex flex-wrap gap-1 ${className}`} aria-label="Affinités">
    {scaling.map((s) => (
      <li
        key={s.stat}
        title={`Affinité ${GRADE_WORD[s.grade]} avec : ${s.label}`}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#3A2C22] bg-[#1B1410] pl-2 pr-1 py-0.5 text-[11px] font-semibold text-[#E6D5BE]"
      >
        {s.label}
        <span className="grid h-[18px] min-w-[18px] place-items-center rounded bg-[#2E221A] font-mono-num text-[11px] font-extrabold" style={{ color: STAT_TINT[s.stat] }}>
          {s.grade}
        </span>
      </li>
    ))}
  </ul>
);

export const WeaponAffinity: React.FC<{ weapon: WeaponDef; className?: string }> = ({ weapon, className }) => (
  <AffinityPills scaling={scalingList(weapon)} className={className} />
);

/** Les propriétés uniques d'un objet, une phrase chacune. */
export const PropertyLines: React.FC<{ props?: PropertyMap | null; className?: string; tone?: 'dark' | 'light' }> = ({ props, className = '', tone = 'dark' }) => {
  const list = listProperties(props);
  if (list.length === 0) return null;
  return (
    <ul className={`space-y-0.5 text-xs leading-snug ${tone === 'dark' ? 'text-[#E6D5BE]' : 'text-[#3B2A1F]'} ${className}`}>
      {list.map(({ id, def, value }) => (
        <li key={id}>
          <strong style={{ color: tone === 'dark' ? def.color : undefined }}>{def.name}</strong> : {describeProperty(id, value)}
        </li>
      ))}
    </ul>
  );
};

/** « Arme de la voie Duelliste » pour les armes faites pour une voie. */
export function weaponBuildName(w: WeaponDef): string | null {
  return w.build ? BUILDS[w.build]?.name ?? null : null;
}

/** La propriété la plus marquante d'un objet, pour sa tuile : « Exécution », ou « Exécution +1 » s'il en a deux. */
export function mainPropertyTag(props?: PropertyMap | null): { label: string; color: string } | null {
  const list = listProperties(props);
  if (list.length === 0) return null;
  const top = list.slice().sort((a, b) => b.value / b.def.cap - a.value / a.def.cap)[0];
  return { label: list.length > 1 ? `${top.def.name} +${list.length - 1}` : top.def.name, color: top.def.color };
}
