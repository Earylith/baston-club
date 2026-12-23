import React, { useMemo, useState } from 'react';
import { Check, Dices, Sparkles, Swords, X } from 'lucide-react';
import { computePowerRating, getBruteCombatClass } from '../game/balance';
import { getEquippedActiveSpells, MAX_EQUIPPED_SPELLS } from '../game/bruteGenerator';
import { ARENAS, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { getChampionProfile } from '../game/champions';
import { soundEngine } from '../game/soundEngine';
import { describeSpell, getSpellSpec, RESOURCE_META, resourceKindOf } from '../game/spells';
import { ArenaId, Brute, PetId, SkillId, WeaponId } from '../game/types';
import { BrutePortraitSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { SpellGlyph } from './kit';

interface PreBattleModalProps {
  player: Brute;
  opponent: Brute;
  forcedArenaId?: ArenaId;
  onConfirm: (loadout: {
    favoriteWeapon: WeaponId | null;
    equippedSpells: SkillId[];
    petsOrder: PetId[];
  }) => void;
  onCancel: () => void;
}

export const PreBattleModal: React.FC<PreBattleModalProps> = ({
  player,
  opponent,
  forcedArenaId,
  onConfirm,
  onCancel,
}) => {
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId | null>(
    player.favoriteWeapon ?? player.weapons[0] ?? null
  );
  const [selectedSpells, setSelectedSpells] = useState<SkillId[]>(() =>
    getEquippedActiveSpells(player)
  );
  const [selectedPet, setSelectedPet] = useState<PetId | null>(player.pets[0] ?? null);

  const ownedActiveSpells = useMemo(
    () => player.skills.filter((sId) => SKILLS[sId]?.kind === 'active'),
    [player.skills]
  );
  const playerClass = useMemo(() => getBruteCombatClass(player), [player]);
  const playerResKind = resourceKindOf(playerClass.id);
  const playerResMeta = RESOURCE_META[playerResKind];
  const chargeNames: [string, string] = [playerClass.resourceShort, playerClass.resourceName];
  const oppClass = useMemo(() => getBruteCombatClass(opponent), [opponent]);
  const oppIp = useMemo(() => computePowerRating(opponent), [opponent]);

  const toggleSpell = (skillId: SkillId) => {
    soundEngine.playClick();
    setSelectedSpells((prev) => {
      if (prev.includes(skillId)) {
        return prev.filter((id) => id !== skillId);
      }
      if (prev.length < MAX_EQUIPPED_SPELLS) {
        return [...prev, skillId];
      }
      return [...prev.slice(1), skillId];
    });
  };

  const handleLaunch = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const petsOrder =
      selectedPet && player.pets.includes(selectedPet)
        ? [selectedPet, ...player.pets.filter((p) => p !== selectedPet)]
        : [...player.pets];
    onConfirm({
      favoriteWeapon: selectedWeapon,
      equippedSpells: selectedSpells,
      petsOrder,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choisissez votre arme et vos 4 sorts"
      data-testid="prebattle-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] rounded-2xl border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Adversaire + Arène */}
        <div className="flex items-center justify-between gap-3 border-b border-[#33261D] bg-[#16100C] p-3.5 sm:p-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrutePortraitSvg
              appearance={opponent.appearance}
              equippedGear={opponent.equippedGear}
              size={48}
              className="shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E8B54A]">
                Duel contre {opponent.name}
              </p>
              <p className="text-xs text-[#C8B092]">
                <span style={{ color: oppClass.auraColor }} className="font-bold">
                  {oppClass.name}
                </span>{' '}
                · niveau {opponent.level} · IP {oppIp}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#9A8670]">
                <Dices className="w-3.5 h-3.5 text-[#38BDF8]" />
                {forcedArenaId
                  ? `Arène : ${ARENAS[forcedArenaId]?.name}`
                  : 'Arène aléatoire (Colisée, Canyon ou Dojo)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body : Briefing Boss (si Champion) + Choix Arme + 4 Sorts + Familier */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {opponent.bossId && (() => {
            const bossProfile = getChampionProfile(opponent.bossId);
            if (!bossProfile) return null;
            return (
              <div className="rounded-xl border border-[#F59E0B]/55 bg-[#261910] px-3 py-2.5 space-y-1 text-xs">
                <p className="font-display font-extrabold text-[#FACC15]">
                  {opponent.bossHeroic ? 'Champion héroïque' : 'Champion'} · Phase 2 : {bossProfile.phase2Name}
                </p>
                <p className="text-[#E6D5BE] leading-snug">{bossProfile.phase2Desc}</p>
                <p className="text-[11px] text-[#7DD3FC] leading-snug">
                  <strong>Conseil :</strong> {bossProfile.strategyTip}
                </p>
              </div>
            );
          })()}

          {/* 1. Arme de départ */}
          <section className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E8B54A]">
                1. Arme de départ
              </h3>
              <span className="text-[11px] text-[#9A8670]">
                Par défaut : arme choisie dans la Forge
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {player.weapons.map((wId) => {
                const w = WEAPONS[wId];
                if (!w) return null;
                const active = selectedWeapon === wId;
                const upg = player.weaponUpgrades?.[wId] ?? 0;
                return (
                  <button
                    key={wId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      soundEngine.playWhoosh(false);
                      setSelectedWeapon(wId);
                    }}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FACC15] bg-[#2D1F15] text-[#FAF1E2]'
                        : 'border-[#33261D] bg-[#16100C] text-[#C8B092] hover:border-[#5C4533]'
                    }`}
                  >
                    <WeaponIconSvg weaponId={wId} size={24} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-tight">
                        {w.name}
                        {upg > 0 ? <span className="text-[#FACC15]"> +{upg}</span> : null}
                      </div>
                      <div className="font-mono-num text-[10px] text-[#9A8670]">
                        {w.minDmg}–{w.maxDmg} dégâts
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#FACC15] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Deck de 4 Sorts / Techniques */}
          <section className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#C084FC] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                2. Deck de Sorts ({selectedSpells.length}/{MAX_EQUIPPED_SPELLS})
              </h3>
              <span className="text-[11px] text-[#9A8670]">
                Touchez pour équiper / retirer
              </span>
            </div>

            {ownedActiveSpells.length === 0 ? (
              <p className="text-xs text-[#9A8670] rounded-xl border border-[#33261D] bg-[#16100C] p-3">
                Aucun sort actif possédé pour le moment.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {ownedActiveSpells.map((sId) => {
                  const s = SKILLS[sId];
                  if (!s) return null;
                  const on = selectedSpells.includes(sId);
                  const spec = getSpellSpec(sId);
                  const fullDetail = spec ? describeSpell(spec, chargeNames) : s.description;
                  return (
                    <button
                      key={sId}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSpell(sId)}
                      className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        on
                          ? 'border-[#C084FC] bg-[#281835] text-[#FAF1E2]'
                          : 'border-[#33261D] bg-[#16100C] text-[#C8B092] hover:border-[#5C4533]'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        <SpellGlyph skill={s} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-xs sm:text-sm font-extrabold text-[#FAF1E2] leading-tight">
                            {s.name}
                          </span>
                          {spec && (
                            <span
                              className="rounded px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold"
                              style={{
                                backgroundColor: `${playerResMeta.color}22`,
                                color: playerResMeta.color,
                                border: `1px solid ${playerResMeta.color}55`,
                              }}
                            >
                              {spec.cost > 0 ? `${spec.cost} ${playerResMeta.short}` : 'Gratuit'}
                            </span>
                          )}
                          {spec?.cooldown && (
                            <span className="rounded bg-[#241A14] border border-[#3E2C1F] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#E8B54A]">
                              Recharge {spec.cooldown} tour{spec.cooldown > 1 ? 's' : ''}
                            </span>
                          )}
                          {spec?.once && (
                            <span className="rounded bg-[#241A14] border border-[#3E2C1F] px-1.5 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                              1×/duel
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#E6D5BE] leading-snug">
                          {fullDetail}
                        </p>
                      </div>
                      <div
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                          on
                            ? 'border-[#C084FC] bg-[#C084FC] text-[#18120E]'
                            : 'border-[#4A3828] bg-[#140F0B]'
                        }`}
                      >
                        {on && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Familier actif (si le joueur en possède au moins 2) */}
          {player.pets.length > 1 && (
            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4ADE80]">
                3. Familier
              </h3>
              <div className="flex flex-wrap gap-2">
                {player.pets.map((pId) => {
                  const pet = PETS[pId];
                  if (!pet) return null;
                  const on = selectedPet === pId;
                  const petLvl = player.petLevels?.[pId] ?? 1;
                  return (
                    <button
                      key={pId}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedPet(pId);
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                        on
                          ? 'border-[#4ADE80] bg-[#153020] text-[#FAF1E2]'
                          : 'border-[#33261D] bg-[#16100C] text-[#A8957D]'
                      }`}
                    >
                      <PetIconSvg petId={pId} size={22} />
                      <span>
                        {pet.name} <span className="text-[#4ADE80]">Niveau {petLvl}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer : Lancer le combat */}
        <div className="border-t border-[#33261D] bg-[#16100C] p-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-[#3E2C1F] bg-[#241A14] hover:bg-[#33241A] px-4 text-xs font-bold text-[#C8B092] cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            data-testid="prebattle-launch-btn"
            onClick={handleLaunch}
            className="comic-btn min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#D94126] hover:bg-[#E84D31] px-6 font-display text-sm sm:text-base font-extrabold text-[#FFF8EE] cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            LANCER LE COMBAT !
          </button>
        </div>
      </div>
    </div>
  );
};
