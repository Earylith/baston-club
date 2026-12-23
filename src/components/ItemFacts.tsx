import React, { useMemo } from 'react';
import { COMBAT_CAPS } from '../game/balance';
import { computeFullCombatStats } from '../game/combatStats';
import { describeGearBonuses, describeWeaponDamage } from '../game/describe';
import type { GearSetDef } from '../game/gearSets';
import { PropChange, weaponNumbers, weaponTraits } from '../game/itemCompare';
import { addProperties, describeProperty, PROPERTIES, PropertyMap } from '../game/properties';
import type { Brute, BuildClassId, GearDef, WeaponDef } from '../game/types';
import { PropertyLines, WeaponAffinity, weaponBuildName } from './Affinity';
import { PanelTitle, Row } from './kit';

/**
 * Ce qu'il faut savoir d'un objet, écrit pareil partout : Boutique, Atelier, profil d'un rival.
 * Les chiffres viennent du moteur de combat, jamais d'un texte tapé à la main.
 */

/** Le même combattant avec cette arme en main. */
export function withWeapon(brute: Brute, weaponId: string): Brute {
  return brute.favoriteWeapon === weaponId && brute.weapons.includes(weaponId)
    ? brute
    : { ...brute, favoriteWeapon: weaponId, weapons: brute.weapons.includes(weaponId) ? brute.weapons : [...brute.weapons, weaponId] };
}

/** Propriétés d'une pièce une fois forgée : +10 % de leur valeur par niveau de forge. */
export function forgedProps(props: PropertyMap | undefined, tier: number): PropertyMap {
  const out: PropertyMap = {};
  addProperties(out, props, 1 + tier * COMBAT_CAPS.propertyBonusPerTier);
  return out;
}

export const FactChips: React.FC<{ lines: string[]; className?: string }> = ({ lines, className = '' }) =>
  lines.length === 0 ? null : (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {lines.map((l) => (
        <li key={l} className="inline-flex min-h-7 items-center rounded-md bg-[#2A1F18] px-2 py-1 text-xs font-semibold leading-tight text-[#E6D5BE]">
          {l}
        </li>
      ))}
    </ul>
  );

/** « Vos dégâts par coup : 45 à 62 (+8 face à la vôtre) » : l'arme dans les mains de ce combattant, affinités et qualité comprises. */
export const WeaponHit: React.FC<{ brute: Brute; weaponId: string; quality?: number }> = ({ brute, weaponId, quality }) => {
  const { now, next } = useMemo(() => {
    const armed = withWeapon(brute, weaponId);
    const q = Math.max(quality ?? -9, brute.weaponQuality?.[weaponId] ?? (quality === undefined ? 0 : -9));
    return {
      now: computeFullCombatStats(brute).hitDmg,
      next: computeFullCombatStats({ ...armed, weaponQuality: { ...brute.weaponQuality, [weaponId]: q } }).hitDmg,
    };
  }, [brute, weaponId, quality]);
  const gap = next.avg - now.avg;
  return (
    <span className="block text-xs text-[#C9B59C]">
      Vos dégâts par coup : <strong className="whitespace-nowrap font-mono-num text-[#E8B54A]">{next.min} à {next.max}</strong>
      {gap !== 0 && (
        <span className={`whitespace-nowrap font-mono-num font-bold ${gap > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}`}>
          {' '}
          ({gap > 0 ? '+' : '−'}
          {Math.max(1, Math.round(Math.abs(gap)))} face à la vôtre)
        </span>
      )}
    </span>
  );
};

export const WeaponFacts: React.FC<{ brute: Brute; weapon: WeaponDef; quality?: number; tier?: number; owner?: 'you' | 'rival' }> = ({
  brute,
  weapon,
  quality = 0,
  tier = 0,
  owner = 'you',
}) => {
  const hit = useMemo(() => computeFullCombatStats(withWeapon(brute, weapon.id)).hitDmg, [brute, weapon.id]);
  const voie = weaponBuildName(weapon);
  return (
    <div className="space-y-2.5">
      <div>
        <Row
          label={owner === 'you' ? 'Vos dégâts par coup' : 'Ses dégâts par coup'}
          value={`${hit.min} à ${hit.max}${weapon.guaranteedDouble ? ', deux coups' : ''}`}
          tone="gold"
        />
        <Row label="Dégâts de l’arme seule" value={describeWeaponDamage(weapon, quality).replace(' · frappe deux fois', '')} />
        {tier > 0 && <Row label={`Forge +${tier}`} value={`+${Math.round(tier * COMBAT_CAPS.weaponDamageBonusPerTier * 100)} % de dégâts`} tone="up" />}
      </div>
      <div className="space-y-1.5">
        <PanelTitle>Affinités{voie ? `, voie ${voie}` : ''}</PanelTitle>
        <WeaponAffinity weapon={weapon} />
      </div>
      <PropertyLines props={weapon.props} />
      <FactChips lines={[...weaponTraits(weapon), ...weaponNumbers(weapon)]} />
    </div>
  );
};

export const GearFacts: React.FC<{ gear: GearDef; tier?: number; classId?: BuildClassId }> = ({ gear, tier = 0, classId }) => (
  <div className="space-y-2.5">
    <FactChips lines={describeGearBonuses(gear, tier, classId)} />
    <PropertyLines props={forgedProps(gear.props, tier)} />
  </div>
);

/** Paliers d'une panoplie ou d'un ensemble : ceux qui sont actifs ressortent. */
export const SetFacts: React.FC<{ set: GearSetDef; count: number }> = ({ set, count }) => (
  <div className="space-y-1.5 pt-1">
    <PanelTitle right={<span className="font-mono-num text-xs text-[#A8957D]">{count} portée{count > 1 ? 's' : ''}</span>}>
      {set.theme ? 'Ensemble' : 'Panoplie'} {set.shortName}
    </PanelTitle>
    {set.theme && <p className="text-xs leading-snug text-[#A8957D]">Cinq pièces ouvertes à toutes les classes : on mélange deux ensembles, ou un ensemble et sa panoplie.</p>}
    {set.bonuses.map((t) => {
      const on = count >= t.requiredPieces;
      return (
        <p key={t.requiredPieces} className={`text-xs leading-snug ${on ? 'text-[#4ADE80]' : 'text-[#A8957D]'}`}>
          <strong className="font-mono-num">{t.requiredPieces} pièces</strong> : {t.passiveTitle ? `${t.passiveTitle}. ` : ''}
          {t.label}
        </p>
      );
    })}
  </div>
);

/** Propriétés gagnées, perdues ou modifiées en passant d'un objet à l'autre. */
export const PropChanges: React.FC<{ changes: PropChange[] }> = ({ changes }) =>
  changes.length === 0 ? null : (
    <ul className="space-y-1 text-xs leading-snug">
      {changes.map((c) => {
        const up = c.right > c.left;
        return (
          <li key={c.id} className={up ? 'text-[#C9E8D3]' : 'text-[#F0C4BC]'}>
            <span className={`font-bold ${up ? 'text-[#4ADE80]' : 'text-[#F87171]'}`}>{c.left === 0 ? 'Gagnée' : c.right === 0 ? 'Perdue' : up ? 'Plus forte' : 'Moins forte'}</span>
            {' : '}
            <strong>{PROPERTIES[c.id].name}</strong>, {describeProperty(c.id, c.right === 0 ? c.left : c.right)}
          </li>
        );
      })}
    </ul>
  );
