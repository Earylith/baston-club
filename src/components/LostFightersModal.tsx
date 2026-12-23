import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { getBruteCombatClass } from '../game/balance';
import { fetchFighterOwners } from '../game/cloudSave';
import { OnlineFighterRecord } from '../game/pvpService';
import { CharacterSlot, MAX_ROSTER_SLOTS } from '../game/storage';
import { BrutePortraitSvg } from './BrutePortraitSvg';

interface LostFightersModalProps {
  /** personnages publiés par ce compte et absents de sa partie */
  lost: OnlineFighterRecord[];
  /** personnages actuellement dans la partie */
  roster: CharacterSlot[];
  accountUid: string;
  onRecover: (recoverIds: string[], replacedIds: string[]) => void;
  onClose: () => void;
}

/**
 * Personnages retrouvés : ceux qu'un changement de compte avait remplacés.
 * Rien ne se fait sans un choix du joueur, et on dit quel personnage laisse sa place.
 */
export const LostFightersModal: React.FC<LostFightersModalProps> = ({ lost, roster, accountUid, onRecover, onClose }) => {
  const [owners, setOwners] = useState<ReadonlyMap<string, string> | null>(null);
  const [picked, setPicked] = useState<string[]>(() => lost.slice(0, MAX_ROSTER_SLOTS).map((r) => r.id));
  const [replaced, setReplaced] = useState<string[]>([]);

  // Les personnages d'un autre compte sont proposés d'office à la sortie : ils restent jouables chez eux.
  useEffect(() => {
    let alive = true;
    void fetchFighterOwners(roster.map((s) => s.id)).then((map) => {
      if (alive) setOwners(map);
    });
    return () => {
      alive = false;
    };
  }, [roster]);
  const foreign = useMemo(
    () => new Set(roster.filter((s) => owners?.get(s.id) && owners.get(s.id) !== accountUid).map((s) => s.id)),
    [accountUid, owners, roster]
  );
  const overflow = Math.max(0, picked.length + roster.length - MAX_ROSTER_SLOTS);
  useEffect(() => {
    if (foreign.size > 0) setReplaced([...foreign]);
  }, [foreign]);

  const ready = picked.length > 0 && replaced.length >= overflow;
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const row = (active: boolean) =>
    `w-full min-h-[56px] rounded-xl border-2 px-3 py-2 flex items-center gap-3 text-left cursor-pointer transition-colors ${
      active ? 'border-[#D94126] bg-[#3A2318]' : 'border-[#2A1C14]/20 bg-[#FAF1E2] hover:border-[#2A1C14]/45'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lost-title"
      data-testid="lost-fighters-modal"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-2.5 sm:p-4"
    >
      <div className="parchment-panel w-full max-w-lg max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4">
          <div>
            <h2 id="lost-title" className="font-display text-xl font-extrabold text-[#1E130D]">
              {lost.length > 1 ? 'Vos personnages sont retrouvés' : 'Votre personnage est retrouvé'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5E4736]">
              En changeant de compte, d’autres personnages avaient pris leur place. Ils reviennent avec leur niveau, leurs
              caractéristiques, leurs armes, leurs talents, l’équipement porté et leur classement. Leur or et leurs objets
              rangés n’étaient pas gardés en ligne : de l’or est offert pour compenser.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="shrink-0 p-1.5 text-[#5E4736] hover:text-[#1E130D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3 space-y-4">
          <div className="space-y-2">
            {lost.map((rec) => {
              const active = picked.includes(rec.id);
              return (
                <button
                  key={rec.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`lost-${rec.id}`}
                  onClick={() =>
                    setPicked((prev) => (active ? prev.filter((x) => x !== rec.id) : [...prev, rec.id].slice(-MAX_ROSTER_SLOTS)))
                  }
                  className={row(active)}
                >
                  <BrutePortraitSvg appearance={rec.snapshot.appearance} equippedGear={rec.snapshot.equippedGear} size={44} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-base font-extrabold leading-tight text-[#1E130D]">{rec.name}</span>
                    <span className="block text-xs text-[#5E4736]">
                      {getBruteCombatClass({ originId: rec.originId }).name}, niveau {rec.level}, {rec.wins} victoires
                    </span>
                  </span>
                  <span className={`text-xs font-extrabold ${active ? 'text-[#B9321A]' : 'text-[#8A6F55]'}`}>
                    {active ? 'Récupérer' : 'Laisser'}
                  </span>
                </button>
              );
            })}
          </div>

          {roster.length > 0 && (overflow > 0 || foreign.size > 0) && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#4A3525]">
                {overflow > 0
                  ? `Un compte garde ${MAX_ROSTER_SLOTS} personnages. ${overflow > 1 ? `Choisissez les ${overflow} qui laissent` : 'Choisissez celui qui laisse'} leur place :`.replace('celui qui laisse leur', 'celui qui laisse sa')
                  : 'Personnages d’un autre compte affichés ici :'}
              </p>
              {roster.map((slot) => {
                const out = replaced.includes(slot.id);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    aria-pressed={out}
                    onClick={() => setReplaced((prev) => toggle(prev, slot.id))}
                    className={row(out)}
                  >
                    <BrutePortraitSvg appearance={slot.brute.appearance} equippedGear={slot.brute.equippedGear} size={38} className="shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-sm font-extrabold leading-tight text-[#1E130D]">{slot.brute.name}</span>
                      <span className="block text-xs text-[#5E4736]">
                        Niveau {slot.brute.level}
                        {foreign.has(slot.id) ? ', vient d’un autre compte (il y reste)' : ', sera supprimé d’ici'}
                      </span>
                    </span>
                    <span className={`text-xs font-extrabold ${out ? 'text-[#B9321A]' : 'text-[#15803D]'}`}>{out ? 'Sort' : 'Reste'}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="shrink-0 grid grid-cols-2 gap-2 border-t border-[#33261D] bg-[#1A130F] px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn min-h-[46px] rounded-xl bg-[#FAF1E2] font-display text-sm font-extrabold text-[#241811] cursor-pointer"
          >
            Plus tard
          </button>
          <button
            type="button"
            data-testid="lost-recover-btn"
            disabled={!ready}
            onClick={() => onRecover(picked, replaced)}
            className={`min-h-[46px] rounded-xl font-display text-sm font-extrabold ${
              ready
                ? 'comic-btn bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] cursor-pointer'
                : 'bg-[#30241C] text-[#B7A48B] border border-[#3A2C22] cursor-not-allowed'
            }`}
          >
            {ready || picked.length === 0 ? 'Récupérer' : `Libérez ${overflow - replaced.length} place${overflow - replaced.length > 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};
