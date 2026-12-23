// Portraits et icônes de l'interface, au style encré du combat.
// Mêmes composants et mêmes paramètres qu'avant ; l'ancienne version SVG est dans la sauvegarde du 17/12.
import React from 'react';
import { flaskIconUrl, gearIconUrl, petPortraitUrl, portraitUrl, weaponIconUrl } from '../game/ink/icons';
import { BruteAppearance, ConsumableId, EquippedGear, GearId, GearSlot, PetId, WeaponId } from '../game/types';

interface BrutePortraitSvgProps {
  appearance: BruteAppearance;
  equippedGear?: EquippedGear;
  size?: number;
  className?: string;
}

/** Médaillon : fond ocre cerclé d'encre, la tête posée sur le bord bas. */
export const BrutePortraitSvg: React.FC<BrutePortraitSvgProps> = ({ appearance, equippedGear, size = 56, className = '' }) => {
  const url = portraitUrl(appearance, equippedGear, Math.round(size * 0.92));
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-end justify-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.19),
        background: '#E8D2AC',
        border: `${Math.max(2, Math.round(size / 24))}px solid #2A1810`,
        boxSizing: 'border-box',
      }}
    >
      {url && <img src={url} alt="" draggable={false} style={{ width: '92%', height: '92%', display: 'block' }} />}
    </span>
  );
};

const Icon: React.FC<{ url: string; size: number }> = ({ url, size }) =>
  url ? (
    <img src={url} alt="" aria-hidden="true" draggable={false} width={size} height={size} className="shrink-0" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="inline-block shrink-0" style={{ width: size, height: size }} />
  );

export const WeaponIconSvg: React.FC<{ weaponId: WeaponId; size?: number }> = ({ weaponId, size = 24 }) => (
  <Icon url={weaponIconUrl(weaponId, size)} size={size} />
);

/** gearId : la pièce exacte ; sans lui, une pièce type de l'emplacement (la couleur ne sert plus qu'aux anciens appels). */
export const GearIconSvg: React.FC<{ slot: GearSlot; color?: string; size?: number; gearId?: GearId | null }> = ({
  slot,
  size = 22,
  gearId,
}) =>
  gearId === null ? (
    // emplacement vide : silhouette de la pièce type, estompée
    <span className="inline-flex shrink-0" style={{ opacity: 0.32, filter: 'grayscale(1)' }}>
      <Icon url={gearIconUrl(slot, undefined, size)} size={size} />
    </span>
  ) : (
    <Icon url={gearIconUrl(slot, gearId, size)} size={size} />
  );

/** Médaillon du familier : sa tête, avec le collier ou l'armure de son niveau. */
/** Fiole de potion, dessinée comme le reste du jeu. */
export const FlaskIcon: React.FC<{ id: ConsumableId; size?: number; className?: string }> = ({ id, size = 24, className = '' }) => (
  <img
    src={flaskIconUrl(id, size)}
    alt=""
    aria-hidden="true"
    draggable={false}
    width={size}
    height={size}
    className={`shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);

export const PetIconSvg: React.FC<{ petId: PetId; size?: number; stage?: number }> = ({ petId, size = 24, stage = 0 }) => {
  const url = petPortraitUrl(petId, size, stage);
  return (
    <span
      aria-hidden="true"
      className="shrink-0 inline-block overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.19),
        background: '#E8D2AC',
        border: `${Math.max(1.5, Math.round(size / 24))}px solid #2A1810`,
        boxSizing: 'border-box',
      }}
    >
      {url && <img src={url} alt="" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />}
    </span>
  );
};
