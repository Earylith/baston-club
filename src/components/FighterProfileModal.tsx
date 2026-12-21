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
  getItemMinLevel,
  getScaledGearStats,
  getWeaponQuality,
  getWeaponQualityInfo,
  RARITY_META,
} from '../game/balance';
import { computeEffectiveStats } from '../game/bruteGenerator';
import { GEAR, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { ENCHANTS, GEMS } from '../game/crafting';
import { describeGearBonuses, describeWeaponDamage, slotLabel } from '../game/describe';
import { computeActiveGearSets, getGearSetForItem } from '../game/gearSets';
import { compareGearItems, compareWeaponItems } from '../game/itemCompare';
import { getPetLevel, getScaledPetCombatStats } from '../game/pets';
import {
  buildChallengeUrl,
  DEFAULT_ELO,
  getLadderTier,
} from '../game/pvpService';
import { soundEngine } from '../game/soundEngine';
import { describeSpell, getSpellSpec } from '../game/spells';
import { getClassTalentTree, getOwnedTalentIds } from '../game/talents';
import { Brute, GearId, GearSlot, WeaponId } from '../game/types';
import { GearIconSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FullCombatStatsPanel } from './FullCombatStatsPanel';
import { FighterPreview, SpellGlyph } from './kit';

interface FighterProfileModalProps {
  fighter: Brute;
  /** Combattant du joueur actuel pour afficher une comparaison directe sur les objets inspectés. */
  viewerBrute?: Brute;
  rank?: number | null;
  isSelf?: boolean;
  isDirectChallenge?: boolean;
  hasFureur?: boolean;
  lockReason?: string | null;
  onChallenge?: (fighter: Brute) => void;
  onClose: () => void;
}

type ProfileTab = 'build' | 'stats' | 'spells';
type InspectedItem =
  | { kind: 'gear'; slot: GearSlot; id: GearId }
  | { kind: 'weapon'; id: WeaponId };

const GEAR_SLOTS_ORDER: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];

function weaponSpecialTags(weaponId: WeaponId): string[] {
  const w = WEAPONS[weaponId];
  if (!w) return [];
  const tags: string[] = [];
  if (w.guaranteedDouble) tags.push('Double coup garanti');
  if (w.guardBreak) tags.push('Brise-Garde');
  if (w.inflictsBleed) tags.push('Saignement');
  if (w.inflictsBurn) tags.push('Brûlure');
  if (w.inflictsFrost) tags.push('Givre');
  if (w.inflictsPoison) tags.push('Poison');
  if (w.inflictsStun) tags.push('Étourdissement');
  if (w.lifestealRatio) tags.push(`+${Math.round(w.lifestealRatio * 100)} % Vol de vie`);
  if (w.extraPostureDmg) tags.push(`+${w.extraPostureDmg} dég. Posture`);
  if (w.blockBonus > 0) tags.push(`+${Math.round(w.blockBonus * 100)} % Parade`);
  if (w.counterBonus > 0) tags.push(`+${Math.round(w.counterBonus * 100)} % Contre`);
  if (w.comboChance > 0) tags.push(`${Math.round(w.comboChance * 100)} % Combo`);
  return tags;
}

export const FighterProfileModal: React.FC<FighterProfileModalProps> = ({
  fighter,
  viewerBrute,
  rank,
  isSelf = false,
  isDirectChallenge = false,
  hasFureur = true,
  lockReason = null,
  onChallenge,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<ProfileTab>('build');
  const [inspected, setInspected] = useState<InspectedItem | null>(null);
  const [previewFlex, setPreviewFlex] = useState(0);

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

  const passiveSkills = useMemo(
    () => fighter.skills.map((id) => SKILLS[id]).filter((s) => s && s.kind === 'passive'),
    [fighter.skills]
  );

  const favWeaponId: WeaponId | null =
    fighter.favoriteWeapon && fighter.weapons.includes(fighter.favoriteWeapon)
      ? fighter.favoriteWeapon
      : fighter.weapons[0] ?? null;

  const [previewWeaponId, setPreviewWeaponId] = useState<WeaponId | null>(favWeaponId);
  const shownWeaponId =
    previewWeaponId && fighter.weapons.includes(previewWeaponId) ? previewWeaponId : favWeaponId;
  const shownWeapon = shownWeaponId ? WEAPONS[shownWeaponId] : null;

  const activePetId = fighter.pets[0] ?? null;
  const activePet = activePetId ? PETS[activePetId] : null;
  const activePetLevel = activePetId ? getPetLevel(fighter, activePetId) : 1;
  const activePetStats = activePetId
    ? getScaledPetCombatStats(activePetId, activePetLevel, fighter.level, fighter.skills.includes('maitre_betes'))
    : null;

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

  const handleCyclePreviewWeapon = () => {
    soundEngine.playWhoosh(false);
    setPreviewFlex((n) => n + 1);
    if (fighter.weapons.length > 1 && shownWeaponId) {
      const idx = fighter.weapons.indexOf(shownWeaponId);
      const next = fighter.weapons[(idx + 1) % fighter.weapons.length];
      setPreviewWeaponId(next);
    }
  };

  const renderInspectedDetail = () => {
    if (!inspected) return null;

    if (inspected.kind === 'gear') {
      const item = GEAR[inspected.id];
      if (!item) return null;
      const rMeta = RARITY_META[item.rarity];
      const upg = fighter.gearUpgrades?.[item.id] ?? 0;
      const gemId = fighter.gearGems?.[item.id];
      const enchId = fighter.gearEnchants?.[item.id];
      const scaled = getScaledGearStats(item, upg);
      const bonusLines = describeGearBonuses(item, upg);
      const setDef = getGearSetForItem(item.id);
      const viewerSameSlotId = !isSelf && viewerBrute ? viewerBrute.equippedGear?.[inspected.slot] ?? null : null;
      const viewerSameSlot = viewerSameSlotId ? GEAR[viewerSameSlotId] : null;
      const cmp =
        !isSelf && viewerBrute && viewerSameSlot
          ? compareGearItems(viewerBrute, viewerSameSlot, item, { rightTier: upg })
          : null;

      return (
        <div
          data-testid="profile-item-detail"
          className="rounded-xl border-2 bg-[#16100C] p-3.5 space-y-2.5 shadow-lg"
          style={{ borderColor: `${rMeta.hex}99` }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-12 h-12 rounded-xl bg-[#241A14] border flex items-center justify-center shrink-0"
                style={{ borderColor: `${rMeta.hex}88` }}
              >
                <GearIconSvg slot={inspected.slot} gearId={item.id} size={40} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: rMeta.hex }}>
                    {rMeta.label}
                  </span>
                  <span className="text-[10px] text-[#9A8670]">
                    · {slotLabel(inspected.slot, cls.id)} · Niv. {getItemMinLevel(item)}
                  </span>
                </div>
                <h4 className="font-display text-sm sm:text-base font-extrabold text-[#FAF1E2] leading-tight">
                  {item.name}
                  {upg > 0 && <span className="ml-1.5 text-[#FACC15]">+{upg}</span>}
                </h4>
                {setDef && (
                  <p className="text-[10px] font-bold text-[#FEF08A] mt-0.5">
                    ✦ {setDef.name}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspected(null)}
              aria-label="Fermer le détail"
              className="rounded-lg p-1 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Caractéristiques chiffrées */}
          <div className="flex flex-wrap gap-1.5 text-xs font-mono-num">
            {scaled.hp > 0 && (
              <span className="rounded-md bg-[#2A1816] border border-[#F87171]/35 px-2 py-0.5 font-bold text-[#FCA5A5]">
                +{scaled.hp} PV
              </span>
            )}
            {scaled.strength > 0 && (
              <span className="rounded-md bg-[#2B1F13] border border-[#FB923C]/35 px-2 py-0.5 font-bold text-[#FDBA74]">
                +{scaled.strength} Force
              </span>
            )}
            {scaled.agility > 0 && (
              <span className="rounded-md bg-[#13261C] border border-[#4ADE80]/35 px-2 py-0.5 font-bold text-[#86EFAC]">
                +{scaled.agility} Agilité
              </span>
            )}
            {scaled.speed > 0 && (
              <span className="rounded-md bg-[#122230] border border-[#38BDF8]/35 px-2 py-0.5 font-bold text-[#7DD3FC]">
                +{scaled.speed} Rapidité
              </span>
            )}
            {scaled.intelligence > 0 && (
              <span className="rounded-md bg-[#221630] border border-[#C084FC]/35 px-2 py-0.5 font-bold text-[#E9D5FF]">
                +{scaled.intelligence} Intelligence
              </span>
            )}
          </div>

          {/* Bonus passifs */}
          {bonusLines.length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              {bonusLines.map((line) => (
                <span
                  key={line}
                  className="rounded-md bg-[#231912] border border-[#3E2E22] px-2 py-0.5 text-[#E6D5BE]"
                >
                  {line}
                </span>
              ))}
            </div>
          )}

          {/* Gemme & Enchantement */}
          {(gemId || enchId) && (
            <div className="space-y-1 pt-1 border-t border-[#2E2219] text-xs">
              {gemId && GEMS[gemId] && (
                <p className="text-[#7DD3FC]">
                  <strong className="font-bold">◆ {GEMS[gemId].name} :</strong> {GEMS[gemId].label}
                </p>
              )}
              {enchId && ENCHANTS[enchId] && (
                <p className="text-[#FDE047]">
                  <strong className="font-bold">✦ {ENCHANTS[enchId].name} :</strong> {ENCHANTS[enchId].label}
                </p>
              )}
            </div>
          )}

          <p className="text-xs text-[#9A8670] leading-relaxed">{item.description}</p>

          {/* Comparaison rapide contre la pièce équipée du joueur */}
          {cmp && viewerSameSlot && (
            <div className="rounded-lg border border-[#3A2B20] bg-[#1F1610] px-2.5 py-2 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A8957D] truncate">
                  Vs votre <strong className="text-[#F3E9D8]">{viewerSameSlot.name}</strong>
                </span>
                <span
                  className={`font-mono-num font-extrabold shrink-0 ${
                    cmp.ipDelta > 0
                      ? 'text-[#F87171]'
                      : cmp.ipDelta < 0
                      ? 'text-[#4ADE80]'
                      : 'text-[#C8B092]'
                  }`}
                >
                  {cmp.ipDelta > 0
                    ? `Rival +${cmp.ipDelta} IP`
                    : cmp.ipDelta < 0
                    ? `Vous +${Math.abs(cmp.ipDelta)} IP`
                    : 'IP égal'}
                </span>
              </div>
            </div>
          )}
        </div>
      );
    }

    // Détail d'une arme
    const weapon = WEAPONS[inspected.id];
    if (!weapon) return null;
    const rMeta = RARITY_META[weapon.rarity];
    const upg = fighter.weaponUpgrades?.[weapon.id] ?? 0;
    const q = getWeaponQuality(fighter, weapon.id);
    const qMeta = getWeaponQualityInfo(q);
    const tags = weaponSpecialTags(weapon.id);
    const viewerWeaponId =
      !isSelf && viewerBrute ? viewerBrute.favoriteWeapon ?? viewerBrute.weapons[0] ?? null : null;
    const viewerWeapon = viewerWeaponId ? WEAPONS[viewerWeaponId] : null;
    const cmp =
      !isSelf && viewerBrute && viewerWeapon
        ? compareWeaponItems(viewerBrute, viewerWeapon, weapon, { rightTier: upg })
        : null;

    return (
      <div
        data-testid="profile-item-detail"
        className="rounded-xl border-2 bg-[#16100C] p-3.5 space-y-2.5 shadow-lg"
        style={{ borderColor: `${rMeta.hex}99` }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-12 h-12 rounded-xl bg-[#241A14] border flex items-center justify-center shrink-0"
              style={{ borderColor: `${rMeta.hex}88` }}
            >
              <WeaponIconSvg weaponId={weapon.id} size={40} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: rMeta.hex }}>
                  {rMeta.label}
                </span>
                <span className="text-[10px] text-[#9A8670]">· Niv. {getItemMinLevel(weapon)}</span>
                {q > 0 && (
                  <span
                    className="rounded px-1.5 py-0.5 text-[9px] font-extrabold leading-none"
                    style={{ backgroundColor: `${qMeta.color}24`, color: qMeta.color }}
                  >
                    {qMeta.label}
                  </span>
                )}
              </div>
              <h4 className="font-display text-sm sm:text-base font-extrabold text-[#FAF1E2] leading-tight">
                {weapon.name}
                {upg > 0 && <span className="ml-1.5 text-[#FACC15]">+{upg}</span>}
              </h4>
              <p className="text-xs font-mono-num font-bold text-[#FDBA74] mt-0.5">
                Dégâts : {describeWeaponDamage(weapon, q)}
                {upg > 0 ? ` (+${upg * 10} % forge)` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInspected(null)}
            aria-label="Fermer le détail"
            className="rounded-lg p-1 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            {tags.map((t) => (
              <span
                key={t}
                className="rounded-md bg-[#231912] border border-[#3E2E22] px-2 py-0.5 text-[#E6D5BE]"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <p className="text-xs text-[#9A8670] leading-relaxed">{weapon.description}</p>

        {cmp && viewerWeapon && (
          <div className="rounded-lg border border-[#3A2B20] bg-[#1F1610] px-2.5 py-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A8957D] truncate">
                Vs votre <strong className="text-[#F3E9D8]">{viewerWeapon.name}</strong>
              </span>
              <span
                className={`font-mono-num font-extrabold shrink-0 ${
                  cmp.ipDelta > 0
                    ? 'text-[#F87171]'
                    : cmp.ipDelta < 0
                    ? 'text-[#4ADE80]'
                    : 'text-[#C8B092]'
                }`}
              >
                {cmp.ipDelta > 0
                  ? `Rival +${cmp.ipDelta} IP`
                  : cmp.ipDelta < 0
                  ? `Vous +${Math.abs(cmp.ipDelta)} IP`
                  : 'IP égal'}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Profil de ${fighter.name}`}
      data-testid="fighter-profile-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] rounded-2xl border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isDirectChallenge && (
          <div className="bg-gradient-to-r from-[#B91C1C] via-[#D94126] to-[#B91C1C] px-4 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-[#FFF8EE] flex items-center justify-center gap-2 shrink-0">
            <Swords className="w-4 h-4 shrink-0" />
            {isSelf
              ? 'Voici votre lien de défi actif ! Envoyez-le à un ami pour qu’il vous affronte.'
              : 'Défi direct reçu ! Prêt à entrer dans l’arène ?'}
          </div>
        )}

        {/* Header identité compact + bouton fermer */}
        <div className="flex items-start justify-between gap-3 border-b border-[#33261D] bg-[#16100C] px-4 py-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#FAF1E2] leading-tight">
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
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#C8B092]">
              <span className="font-bold" style={{ color: cls.auraColor }}>
                {cls.name}
              </span>
              <span>· Niv. {fighter.level}</span>
              <span>
                · IP <strong className="font-mono-num text-[#FAF1E2]">{ip}</strong>
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                style={{
                  borderColor: `${tier.color}66`,
                  color: tier.color,
                  backgroundColor: `${tier.color}18`,
                }}
              >
                <Trophy className="w-3 h-3" />
                {tier.label} · {elo}
              </span>
              <span className="text-[#9A8670] font-mono-num text-[11px]">
                {fighter.wins}V / {fighter.losses}D
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {/* Vitrine animée du skin complet (équipement + arme en main) */}
          <div className="relative border-b border-[#33261D] bg-[#241A14]">
            <button
              type="button"
              onClick={handleCyclePreviewWeapon}
              title="Cliquer pour animer le combattant et faire défiler ses armes"
              className="block w-full cursor-pointer focus:outline-none"
              data-testid="profile-skin-showcase"
            >
              <FighterPreview
                brute={fighter}
                weapon={shownWeaponId}
                gear={fighter.equippedGear}
                flex={previewFlex}
                className="h-[175px] sm:h-[210px]"
              />
            </button>
            <div className="pointer-events-none absolute left-3 right-3 bottom-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="rounded-full bg-[#140E0B]/85 border border-[#3E2E22] px-2.5 py-1 font-bold text-[#FAF1E2] truncate">
                {shownWeapon ? shownWeapon.name : 'Mains nues'}
                {shownWeapon && (fighter.weaponUpgrades?.[shownWeapon.id] ?? 0) > 0 && (
                  <span className="ml-1 text-[#FACC15]">+{fighter.weaponUpgrades?.[shownWeapon.id]}</span>
                )}
              </span>
              <span className="rounded-full bg-[#140E0B]/80 border border-[#3E2E22] px-2.5 py-1 text-[10px] font-semibold text-[#C8B092] shrink-0">
                {fighter.weapons.length > 1 ? 'Toucher · changer d’arme' : 'Toucher · animer'}
              </span>
            </div>
          </div>

          {/* Onglets du profil */}
          <div className="sticky top-0 z-10 flex gap-1.5 border-b border-[#33261D] bg-[#1A120E]/95 backdrop-blur-xs px-4 py-2.5">
            {(
              [
                { id: 'build' as const, label: 'Stuff & Armes' },
                { id: 'stats' as const, label: 'Stats complètes' },
                { id: 'spells' as const, label: `Sorts & Talents (${activeSpells.length + activeTalents.length})` },
              ]
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`profile-tab-${t.id}`}
                  onClick={() => {
                    soundEngine.playClick();
                    setTab(t.id);
                  }}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E8B54A] text-[#1A120E]'
                      : 'bg-[#261B14] text-[#C8B092] hover:text-[#FAF1E2]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-4">
            {tab === 'build' && (
              <>
                {/* 5 stats rapides */}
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

                {/* Équipement porté cliquable (6 emplacements avec icônes) */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E8B54A]">
                      Équipement porté
                    </h3>
                    <span className="text-[11px] text-[#9A8670]">
                      Touchez un objet pour l’inspecter
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {GEAR_SLOTS_ORDER.map((slot) => {
                      const gearId = fighter.equippedGear?.[slot];
                      const item = gearId ? GEAR[gearId] : null;
                      const upg = gearId ? fighter.gearUpgrades?.[gearId] ?? 0 : 0;
                      const gemId = gearId ? fighter.gearGems?.[gearId] : undefined;
                      const enchId = gearId ? fighter.gearEnchants?.[gearId] : undefined;
                      const rarityHex = item ? RARITY_META[item.rarity].hex : '#3A2C22';
                      const isSelected = inspected?.kind === 'gear' && inspected.id === gearId;

                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={!item}
                          data-testid={`profile-gear-${slot}`}
                          onClick={() => {
                            if (!item || !gearId) return;
                            soundEngine.playClick();
                            setInspected(isSelected ? null : { kind: 'gear', slot, id: gearId });
                          }}
                          className={`rounded-xl border bg-[#16100C] p-2.5 text-left transition-all flex items-start gap-2 ${
                            item ? 'cursor-pointer hover:bg-[#221812]' : 'opacity-65 cursor-default'
                          }`}
                          style={{
                            borderColor: isSelected ? '#FAF1E2' : item ? `${rarityHex}88` : '#2B2018',
                            boxShadow: isSelected ? `0 0 0 1px ${rarityHex}` : undefined,
                          }}
                        >
                          <div
                            className="w-10 h-10 rounded-lg bg-[#241A14] border flex items-center justify-center shrink-0"
                            style={{ borderColor: item ? `${rarityHex}66` : '#2E2219' }}
                          >
                            {item ? (
                              <GearIconSvg slot={slot} gearId={item.id} size={34} />
                            ) : (
                              <Shield className="w-4 h-4 text-[#5D4C3D]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-bold text-[#9A8670] truncate">
                              {slotLabel(slot, cls.id)}
                            </div>
                            {item ? (
                              <>
                                <div
                                  className="text-xs font-extrabold leading-tight line-clamp-2 mt-0.5"
                                  style={{ color: rarityHex }}
                                >
                                  {item.name}
                                  {upg > 0 ? ` +${upg}` : ''}
                                </div>
                                {(gemId || enchId) && (
                                  <div className="mt-1 flex flex-wrap gap-1 text-[9px] font-bold">
                                    {gemId && GEMS[gemId] && (
                                      <span className="rounded bg-[#2A1D14] px-1 py-0.5 text-[#7DD3FC] leading-none">
                                        ◆ {GEMS[gemId].shortName}
                                      </span>
                                    )}
                                    {enchId && ENCHANTS[enchId] && (
                                      <span className="rounded bg-[#2A1D14] px-1 py-0.5 text-[#FDE047] leading-none">
                                        ✦ {ENCHANTS[enchId].shortName}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="text-[11px] italic text-[#6B5A48] mt-0.5">Vide</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeSets.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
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

                {/* Panneau de détail de l'objet/arme cliqué */}
                {renderInspectedDetail()}

                {/* Arsenal complet cliquable (chaque arme s'affiche aussi en main sur le skin !) */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E8B54A]">
                      Arsenal ({fighter.weapons.length})
                    </h3>
                    <span className="text-[11px] text-[#9A8670]">
                      Cliquer pour voir en main & stats
                    </span>
                  </div>
                  {fighter.weapons.length === 0 ? (
                    <p className="text-xs text-[#7A6753]">Mains nues</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {fighter.weapons.map((wId) => {
                        const w = WEAPONS[wId];
                        if (!w) return null;
                        const rHex = RARITY_META[w.rarity].hex;
                        const upg = fighter.weaponUpgrades?.[wId] ?? 0;
                        const q = getWeaponQuality(fighter, wId);
                        const isFav = wId === favWeaponId;
                        const isSelected = inspected?.kind === 'weapon' && inspected.id === wId;

                        return (
                          <button
                            key={wId}
                            type="button"
                            data-testid={`profile-weapon-${wId}`}
                            onClick={() => {
                              soundEngine.playClick();
                              setPreviewWeaponId(wId);
                              setPreviewFlex((n) => n + 1);
                              setInspected(isSelected ? null : { kind: 'weapon', id: wId });
                            }}
                            className="rounded-xl border bg-[#16100C] hover:bg-[#221812] p-2.5 text-left transition-all flex items-center gap-2 cursor-pointer"
                            style={{
                              borderColor: isSelected ? '#FAF1E2' : `${rHex}88`,
                              boxShadow: isSelected ? `0 0 0 1px ${rHex}` : undefined,
                            }}
                          >
                            <div
                              className="w-10 h-10 rounded-lg bg-[#241A14] border flex items-center justify-center shrink-0"
                              style={{ borderColor: `${rHex}66` }}
                            >
                              <WeaponIconSvg weaponId={wId} size={34} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1">
                                {isFav && (
                                  <span className="text-[9px] font-extrabold text-[#FACC15]">★</span>
                                )}
                                <span
                                  className="text-xs font-extrabold truncate"
                                  style={{ color: rHex }}
                                >
                                  {w.name}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono-num text-[#C8B092] flex items-center gap-1.5">
                                <span>{describeWeaponDamage(w, q)}</span>
                                {upg > 0 && <span className="text-[#FACC15] font-bold">+{upg}</span>}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Compagnon actif */}
                <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 flex items-center gap-3">
                  {activePet && activePetId ? (
                    <>
                      <div className="h-11 w-11 rounded-lg bg-[#241A14] border border-[#3E2C1F] flex items-center justify-center shrink-0">
                        <PetIconSvg petId={activePetId} size={36} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A8670]">
                            Compagnon actif
                          </span>
                          <span className="rounded bg-[#2A1D14] px-1.5 py-0.5 text-[10px] font-bold text-[#E8B54A]">
                            Niv. {activePetLevel}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#FAF1E2]">
                          {activePet.name}
                        </div>
                        {activePetStats && (
                          <div className="text-[11px] font-mono-num text-[#A8957D]">
                            {activePetStats.hp} PV · {activePetStats.minDmg}–{activePetStats.maxDmg} dég. · AGI {activePetStats.agility}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-[#7A6753]">Aucun compagnon actif · Combat en solo</div>
                  )}
                </div>
              </>
            )}

            {tab === 'stats' && <FullCombatStatsPanel brute={fighter} />}

            {tab === 'spells' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#C084FC] mb-2">
                    Sorts & Techniques équipés ({activeSpells.length}/4)
                  </h3>
                  {activeSpells.length === 0 ? (
                    <p className="text-xs text-[#7A6753]">Aucun sort actif équipé.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeSpells.map((sp) => {
                        const spec = getSpellSpec(sp.id);
                        return (
                          <div
                            key={sp.id}
                            className="rounded-xl border border-[#4C2F66] bg-[#16100C] p-3 flex items-start gap-2.5"
                          >
                            <SpellGlyph skill={sp} size={34} />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-extrabold text-[#E9D5FF]">{sp.name}</div>
                              <p className="text-[11px] text-[#C8B092] leading-snug mt-0.5">
                                {spec ? describeSpell(spec) : sp.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {passiveSkills.length > 0 && (
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#38BDF8] mb-2">
                      Passifs acquis ({passiveSkills.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {passiveSkills.map((sk) => (
                        <div
                          key={sk.id}
                          className="rounded-xl border border-[#2C3B4E] bg-[#16100C] p-2.5"
                        >
                          <div className="text-xs font-extrabold text-[#BAE6FD]">{sk.name}</div>
                          <p className="text-[11px] text-[#9A8670] leading-snug mt-0.5">{sk.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTalents.length > 0 && (
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-2">
                      Talents de classe ({activeTalents.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeTalents.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-xl border border-[#4E3B1E] bg-[#16100C] p-2.5"
                        >
                          <div className="text-xs font-extrabold text-[#FEF08A]">{t.name}</div>
                          <p className="text-[11px] text-[#C8B092] leading-snug mt-0.5">{t.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-[#33261D] bg-[#16100C] p-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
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
