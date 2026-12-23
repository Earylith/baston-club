// Portraits et icônes de l'interface, au style encré du combat.
// Mêmes composants et mêmes paramètres qu'avant ; l'ancienne version SVG est dans la sauvegarde du 17/12.
import React, { useEffect, useRef } from 'react';
import { atOnce, whenNear } from '../game/ink/file';
import { alreadyDrawn, flaskIconUrl, gearIconUrl, petPortraitUrl, portraitUrl, weaponIconUrl } from '../game/ink/icons';
import { BruteAppearance, ConsumableId, EquippedGear, GearId, GearSlot, PetId, WeaponId } from '../game/types';

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/**
 * Une icône déjà dessinée s'affiche aussitôt. Les premières d'un écran sont dessinées sur-le-champ ; les suivantes
 * attendent leur tour dans la file, quand leur place approche de l'écran : la boutique et ses 131 pièces ne bloquent rien.
 * Le dessin est posé directement dans l'image : par un changement d'état, React le ferait attendre la fin de la liste.
 * `what` : tout ce qui change le dessin.
 */
function useDrawing(draw: () => string, what: unknown[]) {
  const ref = useRef<HTMLImageElement>(null);
  const src = alreadyDrawn(draw) || atOnce(draw) || BLANK;
  const waiting = src === BLANK;
  useEffect(() => {
    const img = ref.current;
    if (!waiting || !img) return;
    return whenNear(img, () => {
      img.src = draw() || BLANK;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, ...what]);
  return { ref, src };
}

interface BrutePortraitSvgProps {
  appearance: BruteAppearance;
  equippedGear?: EquippedGear;
  size?: number;
  className?: string;
}

/** Médaillon : fond ocre cerclé d'encre, la tête posée sur le bord bas. */
export const BrutePortraitSvg: React.FC<BrutePortraitSvgProps> = ({ appearance, equippedGear, size = 56, className = '' }) => {
  const drawing = useDrawing(() => portraitUrl(appearance, equippedGear, Math.round(size * 0.92)), [appearance, equippedGear, size]);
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
      <img {...drawing} alt="" draggable={false} style={{ width: '92%', height: '92%', display: 'block' }} />
    </span>
  );
};

/** Une icône nue. */
const Icon: React.FC<{ draw: () => string; what: unknown[]; size: number; className?: string }> = ({ draw, what, size, className = '' }) => (
  <img
    {...useDrawing(draw, [...what, size])}
    alt=""
    aria-hidden="true"
    draggable={false}
    width={size}
    height={size}
    className={`shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);

export const WeaponIconSvg: React.FC<{ weaponId: WeaponId; size?: number }> = ({ weaponId, size = 24 }) => (
  <Icon draw={() => weaponIconUrl(weaponId, size)} what={[weaponId]} size={size} />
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
      <Icon draw={() => gearIconUrl(slot, undefined, size)} what={[slot, null]} size={size} />
    </span>
  ) : (
    <Icon draw={() => gearIconUrl(slot, gearId, size)} what={[slot, gearId]} size={size} />
  );

/** Fiole de potion, dessinée comme le reste du jeu. */
export const FlaskIcon: React.FC<{ id: ConsumableId; size?: number; className?: string }> = ({ id, size = 24, className = '' }) => (
  <Icon draw={() => flaskIconUrl(id, size)} what={[id]} size={size} className={className} />
);

/** Médaillon du familier : sa tête, avec le collier ou l'armure de son niveau. */
export const PetIconSvg: React.FC<{ petId: PetId; size?: number; stage?: number }> = ({ petId, size = 24, stage = 0 }) => {
  const drawing = useDrawing(() => petPortraitUrl(petId, size, stage), [petId, size, stage]);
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
      <img {...drawing} alt="" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />
    </span>
  );
};
