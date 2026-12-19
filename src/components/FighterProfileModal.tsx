import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  computePowerRating,
  getBruteCombatClass,
  RARITY_META,
} from '../game/balance';
import { computeEffectiveStats } from '../game/bruteGenerator';
import { GEAR, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { ENCHANTS, GEMS } from '../game/crafting';
import { computeActiveGearSets } from '../game/gearSets';
import {
  buildChallengeUrl,
  DEFAULT_ELO,
  getLadderTier,
} from '../game/pvpService';
import { getClassTalentTree, getOwnedTalentIds } from '../game/talents';
import { Brute, GearSlot } from '../game/types';
import { BrutePortraitSvg, WeaponIconSvg } from './BrutePortraitSvg';

interface FighterProfileModalProps {
  fighter: Brute;
  rank?: number | null;
  isSelf?: boolean;
  isDirectChallenge?: boolean;
  hasFureur?: boolean;
  lockReason?: string | null;
  onChallenge?: (fighter: Brute) => void;
  onClose: () => void;
}

const GEAR_SLOTS_ORDER: { slot: GearSlot; label: string }[] = [
  { slot: 'helm', label: 'Casque' },
  { slot: 'shoulders', label: 'Épaules' },
  { slot: 'armor', label: 'Armure' },
  { slot: 'gloves', label: 'Gants' },
  { slot: 'amulet', label: 'Amulette' },
  { slot: 'shield', label: 'Main gauche' },
];

export const FighterProfileModal: React.FC<FighterProfileModalProps> = ({
  fighter,
  rank,
  isSelf = false,
  isDirectChallenge = false,
  hasFureur = true,
  lockReason = null,
  onChallenge,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const cls = useMemo(() => getBruteCombatClass(fighter), [fighter]);
  const stats = useMemo(() => computeEffectiveStats(fighter), [fighter]);
  const ip = useMemo(() => computePowerRating(fighter), [fighter]);
  const elo = fighter.onlineElo ?? fighter.elo ?? DEFAULT_ELO;
  const tier = useMemo(() => getLadderTier(elo), [elo]);
  const activeSets = useMemo(() => computeActiveGearSets(fighter), [fighter]);
  const talentTree = useMemo(() => getClassTalentTree(cls.id), [cls.id]);
  const ownedTalentIds = useMemo(() => getOwnedTalentIds(fighter), [fighter]);
  const activeTalents = useMemo(
    () => talentTree.nodes.filter((n) => ownedTalentIds.includes(n.id)),
    [talentTree, ownedTalentIds]
  );

  const activeSpells = useMemo(() => {
    const ids =
      fighter.equippedSpells && fighter.equippedSpells.length > 0
        ? fighter.equippedSpells
        : fighter.skills.filter((id) => SKILLS[id]?.kind === 'active').slice(0, 4);
    return ids.map((id) => SKILLS[id]).filter(Boolean);
  }, [fighter.equippedSpells, fighter.skills]);

  const favWeapon = fighter.favoriteWeapon
    ? WEAPONS[fighter.favoriteWeapon]
    : fighter.weapons[0]
    ? WEAPONS[fighter.weapons[0]]
    : null;

  const activePet = fighter.pets[0] ? PETS[fighter.pets[0]] : null;

  const handleCopyLink = async () => {
    const url = buildChallengeUrl(fighter.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copiez ce lien de défi :', url);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Profil de ${fighter.name}`}
      data-testid="fighter-profile-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] rounded-2xl border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isDirectChallenge && (
          <div className="bg-gradient-to-r from-[#B91C1C] via-[#D94126] to-[#B91C1C] px-4 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-[#FFF8EE] flex items-center justify-center gap-2">
            <Swords className="w-4 h-4 shrink-0" />
            {isSelf
              ? 'Voici votre lien de défi actif ! Envoyez-le à un ami pour qu’il vous affronte.'
              : 'Défi direct reçu ! Prêt à entrer dans l’arène ?'}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#33261D] bg-[#16100C] p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-xl border-2 border-[#3E2C1F] bg-[#241A14] p-1 shrink-0">
              <BrutePortraitSvg
                appearance={fighter.appearance}
                equippedGear={fighter.equippedGear}
                size={60}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#FAF1E2] truncate">
                  {fighter.name}
                </h2>
                {fighter.isRealPlayer && (
                  <span className="rounded-md bg-[#14532D]/70 border border-[#22C55E]/50 px-1.5 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                    Vrai joueur
                  </span>
                )}
                {rank != null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#2A1D14] border border-[#E8B54A]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#FEF08A]">
                    <Crown className="w-3 h-3" /> #{rank}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#C8B092] mt-0.5">
                <span className="font-bold" style={{ color: cls.accentColor }}>
                  {cls.name}
                </span>{' '}
                · Niv. {fighter.level} · IP{' '}
                <span className="font-mono-num font-bold text-[#FAF1E2]">{ip}</span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold"
                  style={{
                    borderColor: `${tier.color}66`,
                    color: tier.color,
                    backgroundColor: `${tier.color}18`,
                  }}
                >
                  <Trophy className="w-3 h-3" />
                  {tier.label} · {elo} ELO
                </span>
                <span className="text-[#9A8670] font-mono-num">
                  {fighter.wins}V / {fighter.losses}D
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {[
              { label: 'PV', val: stats.hp, color: '#F87171' },
              { label: 'FOR', val: stats.strength, color: '#FB923C' },
              { label: 'AGI', val: stats.agility, color: '#4ADE80' },
              { label: 'VIT', val: stats.speed, color: '#38BDF8' },
              { label: 'INT', val: stats.intelligence, color: '#C084FC' },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-[#33261D] bg-[#16100C] py-2 px-1"
              >
                <div className="text-[10px] font-bold text-[#9A8670]">{s.label}</div>
                <div className="font-mono-num text-sm font-extrabold" style={{ color: s.color }}>
                  {s.val}
                </div>
              </div>
            ))}
          </div>

          {/* Arme favorite + Compagnon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 flex items-center gap-2.5">
              {favWeapon && (
                <div className="h-9 w-9 rounded-lg bg-[#241A14] border border-[#3E2C1F] flex items-center justify-center shrink-0">
                  <WeaponIconSvg weaponId={favWeapon.id} size={24} />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A8670]">
                  Arme principale
                </div>
                <div className="text-xs font-extrabold text-[#FAF1E2] truncate">
                  {favWeapon ? favWeapon.name : 'Mains nues'}
                  {favWeapon && (fighter.weaponUpgrades?.[favWeapon.id] ?? 0) > 0 && (
                    <span className="ml-1 text-[#FACC15]">
                      +{fighter.weaponUpgrades?.[favWeapon.id]}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-[#9A8670]">
                  {fighter.weapons.length} arme(s) en arsenal
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A8670]">
                  Compagnon actif
                </div>
                <div className="text-xs font-extrabold text-[#FAF1E2] truncate">
                  {activePet ? activePet.name : 'Aucun compagnon'}
                </div>
                <div className="text-[10px] text-[#9A8670] truncate">
                  {activePet ? `${activePet.hp} PV · ${activePet.minDmg}–${activePet.maxDmg} dég.` : 'Combat en solo'}
                </div>
              </div>
              <Shield className="w-5 h-5 text-[#9A8670]/60 shrink-0" />
            </div>
          </div>

          {/* Équipement (6 emplacements) */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E8B54A] mb-2">
              Équipement porté
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {GEAR_SLOTS_ORDER.map(({ slot, label }) => {
                const gearId = fighter.equippedGear?.[slot];
                const item = gearId ? GEAR[gearId] : null;
                const upg = gearId ? fighter.gearUpgrades?.[gearId] ?? 0 : 0;
                const gemId = gearId ? fighter.gearGems?.[gearId] : undefined;
                const enchId = gearId ? fighter.gearEnchants?.[gearId] : undefined;
                const rarityHex = item ? RARITY_META[item.rarity].hex : '#4A3A2C';

                return (
                  <div
                    key={slot}
                    className="rounded-xl border bg-[#16100C] p-2.5"
                    style={{ borderColor: item ? `${rarityHex}66` : '#2B2018' }}
                  >
                    <div className="text-[10px] font-bold text-[#9A8670]">{label}</div>
                    {item ? (
                      <>
                        <div
                          className="text-xs font-extrabold truncate mt-0.5"
                          style={{ color: rarityHex }}
                        >
                          {item.name}
                          {upg > 0 ? ` +${upg}` : ''}
                        </div>
                        {(gemId || enchId) && (
                          <div className="mt-1 flex flex-wrap gap-1 text-[9px] font-bold">
                            {gemId && GEMS[gemId] && (
                              <span className="rounded bg-[#2A1D14] px-1.5 py-0.5 text-[#7DD3FC]">
                                ◆ {GEMS[gemId].name}
                              </span>
                            )}
                            {enchId && ENCHANTS[enchId] && (
                              <span className="rounded bg-[#2A1D14] px-1.5 py-0.5 text-[#FDE047]">
                                ✦ {ENCHANTS[enchId].name}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-[11px] italic text-[#6B5A48] mt-0.5">Vide</div>
                    )}
                  </div>
                );
              })}
            </div>

            {activeSets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeSets.map((s) => (
                  <span
                    key={s.set.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[#FACC15]/45 bg-[#2A1D14] px-2.5 py-0.5 text-[11px] font-bold text-[#FEF08A]"
                  >
                    <Sparkles className="w-3 h-3" />
                    {s.set.name} ({s.equippedCount}/6)
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Sorts & Talents */}
          {(activeSpells.length > 0 || activeTalents.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeSpells.length > 0 && (
                <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#C084FC] mb-1.5">
                    Sorts équipés
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSpells.map((sp) => (
                      <span
                        key={sp.id}
                        className="rounded-lg border border-[#4C2F66] bg-[#241630] px-2 py-0.5 text-[11px] font-bold text-[#E9D5FF]"
                      >
                        {sp.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeTalents.length > 0 && (
                <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15] mb-1.5">
                    Talents ({activeTalents.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeTalents.map((t) => (
                      <span
                        key={t.id}
                        className="rounded-lg border border-[#4E3B1E] bg-[#281F12] px-2 py-0.5 text-[11px] font-bold text-[#FEF08A]"
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-[#33261D] bg-[#16100C] p-3.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#3E2C1F] bg-[#241A14] hover:bg-[#33241A] px-3.5 text-xs font-bold text-[#E6D5BE] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#4ADE80]" />
                Lien copié !
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#E8B54A]" />
                Copier le lien de défi
              </>
            )}
          </button>

          {!isSelf && onChallenge ? (
            <button
              type="button"
              disabled={!hasFureur || Boolean(lockReason)}
              data-testid="profile-challenge-btn"
              title={lockReason ?? undefined}
              onClick={() => onChallenge(fighter)}
              className={`comic-btn min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl px-5 font-display text-sm font-extrabold ${
                hasFureur && !lockReason
                  ? 'bg-[#D94126] hover:bg-[#E84D31] text-[#FFF8EE] cursor-pointer'
                  : 'bg-[#2C211A] text-[#7A6753] cursor-not-allowed'
              }`}
            >
              {lockReason ? (
                <span>🔒 {lockReason}</span>
              ) : hasFureur ? (
                <>
                  <Swords className="w-4 h-4" />
                  {isDirectChallenge ? 'ACCEPTER LE DÉFI' : 'DÉFIER CE COMBATTANT'}
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4" />
                  Plus de Fureur
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl bg-[#2A1D14] hover:bg-[#3A281C] px-4 text-xs font-bold text-[#FAF1E2] cursor-pointer"
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
