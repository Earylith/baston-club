import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Hammer,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  canClassUseItem,
  COMBAT_CAPS,
  computePowerRating,
  getBruteCombatClass,
  getGearUpgradeCost,
  getItemClassLabel,
  getScaledGearStats,
  RARITY_META,
  NO_SHIELD_BONUS,
} from '../game/balance';
import { slotLabel } from '../game/describe';
import {
  computeEffectiveStats,
  computeGearBonuses,
  getEquippedActiveSpells,
  MAX_EQUIPPED_SPELLS,
} from '../game/bruteGenerator';
import { GEAR, getWeaponUpgradeCost, SKILLS, WEAPONS } from '../game/catalog';
import { ENCHANTS, GEMS } from '../game/crafting';
import { computeActiveGearSets, getGearSetForItem } from '../game/gearSets';
import { computeTalentBonuses } from '../game/talents';
import { soundEngine } from '../game/soundEngine';
import { Brute, GearDef, GearId, GearSlot, SkillId, WeaponId } from '../game/types';
import { GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';

interface WoWEquipmentPanelProps {
  brute: Brute;
  onUpdateBrute: (updated: Brute) => void;
  onSelectPreviewWeapon?: (weaponId: WeaponId) => void;
  onGoShop: () => void;
}

const SLOT_META: Record<GearSlot, { label: string; short: string }> = {
  helm: { label: 'Casque', short: 'Tête' },
  shoulders: { label: 'Épaulières', short: 'Épaules' },
  armor: { label: 'Plastron', short: 'Torse' },
  gloves: { label: 'Gantelets', short: 'Mains' },
  amulet: { label: 'Amulette', short: 'Cou' },
  shield: { label: 'Bouclier', short: 'M. gauche' },
};

const LEFT_SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor'];
const RIGHT_SLOTS: GearSlot[] = ['gloves', 'amulet', 'shield'];

function summarizeGearBonus(g: GearDef, tier: number): string[] {
  const s = getScaledGearStats(g, tier);
  const lines: string[] = [];
  if (s.hp) lines.push(`+${s.hp} PV`);
  if (s.strength) lines.push(`+${s.strength} FOR`);
  if (s.agility) lines.push(`+${s.agility} AGI`);
  if (s.speed) lines.push(`+${s.speed} RAP`);
  if (g.blockBonus) lines.push(`+${Math.round(g.blockBonus * 100)}% Parade`);
  if (g.damageReduction) lines.push(`-${Math.round(g.damageReduction * 100)}% Dég. subis`);
  if (g.dodgeBonus) lines.push(`+${Math.round(g.dodgeBonus * 100)}% Esquive`);
  if (g.critBonus) lines.push(`+${Math.round(g.critBonus * 100)}% Crit`);
  if (g.critDamageBonus) lines.push(`+${Math.round(g.critDamageBonus * 100)}% Dég. Crit`);
  if (g.lifestealRatio) lines.push(`Vol vie ${Math.round(g.lifestealRatio * 100)}%`);
  if (g.counterBonus) lines.push(`+${Math.round(g.counterBonus * 100)}% Contre`);
  if (g.spellBoost) lines.push(`+${Math.round(g.spellBoost * 100)}% Sorts`);
  if (g.reflectRatio) lines.push(`Épines ${Math.round(g.reflectRatio * 100)}%`);
  if (g.postureBonus) lines.push(`+${g.postureBonus + tier * 5} Posture`);
  if (g.startingRage) lines.push(`+${g.startingRage}% Furie init.`);
  return lines;
}

export const WoWEquipmentPanel: React.FC<WoWEquipmentPanelProps> = ({
  brute,
  onUpdateBrute,
  onSelectPreviewWeapon,
  onGoShop,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<GearSlot | 'all'>('all');
  const [bagTab, setBagTab] = useState<'gear' | 'weapons' | 'spells'>('gear');

  const effective = useMemo(() => computeEffectiveStats(brute), [brute]);
  const bonuses = useMemo(() => computeGearBonuses(brute), [brute]);
  const power = useMemo(() => computePowerRating(brute), [brute]);
  const combatClass = useMemo(() => getBruteCombatClass(brute), [brute]);
  const slotName = (sl: GearSlot) => (sl === 'shield' ? slotLabel('shield', combatClass.id) : SLOT_META[sl].label);
  const activeSets = useMemo(() => computeActiveGearSets(brute), [brute]);
  const setCountById = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of activeSets) map.set(s.set.id, s.equippedCount);
    return map;
  }, [activeSets]);

  const equippedGear = brute.equippedGear ?? {};
  const ownedGear = brute.ownedGear ?? [];
  const gearUpgrades = brute.gearUpgrades ?? {};
  const weaponUpgrades = brute.weaponUpgrades ?? {};
  const equippedSpells = useMemo(() => getEquippedActiveSpells(brute), [brute]);

  const ownedActiveSpells = useMemo(
    () => brute.skills.filter((id) => SKILLS[id]?.kind === 'active'),
    [brute.skills]
  );

  const bagGear = useMemo(() => {
    return ownedGear
      .map((id) => GEAR[id])
      .filter((g): g is GearDef => Boolean(g))
      .filter((g) => (selectedSlot === 'all' ? true : g.slot === selectedSlot))
      .sort((a, b) => {
        const eqA = equippedGear[a.slot] === a.id ? 1 : 0;
        const eqB = equippedGear[b.slot] === b.id ? 1 : 0;
        if (eqA !== eqB) return eqB - eqA;
        return RARITY_META[b.rarity].order - RARITY_META[a.rarity].order;
      });
  }, [ownedGear, selectedSlot, equippedGear]);

  const handleEquipGear = (g: GearDef) => {
    if (!canClassUseItem(g, combatClass.id)) return;
    soundEngine.playClick();
    const isEquipped = equippedGear[g.slot] === g.id;
    onUpdateBrute({
      ...brute,
      equippedGear: { ...equippedGear, [g.slot]: isEquipped ? null : g.id },
    });
  };

  const handleUpgradeGear = (g: GearDef) => {
    const tier = gearUpgrades[g.id] ?? 0;
    if (tier >= COMBAT_CAPS.maxUpgradeTier) return;
    const cost = getGearUpgradeCost(g.id, tier);
    if (brute.gold < cost) return;
    soundEngine.playParryPerfect();
    onUpdateBrute({
      ...brute,
      gold: brute.gold - cost,
      gearUpgrades: { ...gearUpgrades, [g.id]: tier + 1 },
      equippedGear: { ...equippedGear, [g.slot]: g.id },
    });
  };

  const handleEquipWeapon = (weaponId: WeaponId) => {
    soundEngine.playWhoosh(false);
    onSelectPreviewWeapon?.(weaponId);
    onUpdateBrute({ ...brute, favoriteWeapon: weaponId });
  };

  const handleUpgradeWeapon = (weaponId: WeaponId) => {
    const tier = weaponUpgrades[weaponId] ?? 0;
    if (tier >= COMBAT_CAPS.maxUpgradeTier) return;
    const cost = getWeaponUpgradeCost(weaponId, tier);
    if (brute.gold < cost) return;
    soundEngine.playParryPerfect();
    onSelectPreviewWeapon?.(weaponId);
    onUpdateBrute({
      ...brute,
      gold: brute.gold - cost,
      weaponUpgrades: { ...weaponUpgrades, [weaponId]: tier + 1 },
      favoriteWeapon: weaponId,
    });
  };

  const handleToggleSpell = (skillId: SkillId) => {
    soundEngine.playClick();
    const current = [...equippedSpells];
    const idx = current.indexOf(skillId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      if (current.length >= MAX_EQUIPPED_SPELLS) {
        current.shift();
      }
      current.push(skillId);
    }
    onUpdateBrute({ ...brute, equippedSpells: current });
  };

  const renderSlotCard = (slot: GearSlot) => {
    const eqId: GearId | null | undefined = equippedGear[slot];
    const def = eqId ? GEAR[eqId] : null;
    const tier = eqId ? gearUpgrades[eqId] ?? 0 : 0;
    const rMeta = def ? RARITY_META[def.rarity] : null;
    const itemSet = eqId ? getGearSetForItem(eqId) : null;
    const itemSetCount = itemSet ? setCountById.get(itemSet.id) ?? 0 : 0;
    const gemDef = eqId && brute.gearGems?.[eqId] ? GEMS[brute.gearGems[eqId]!] : null;
    const enchDef = eqId && brute.gearEnchants?.[eqId] ? ENCHANTS[brute.gearEnchants[eqId]!] : null;
    const isSelected = selectedSlot === slot && bagTab === 'gear';
    const ownedCount = ownedGear.filter((id) => GEAR[id]?.slot === slot).length;

    return (
      <button
        key={slot}
        type="button"
        data-testid={`wow-slot-${slot}`}
        onClick={() => {
          soundEngine.playClick();
          setBagTab('gear');
          setSelectedSlot(isSelected ? 'all' : slot);
        }}
        className={`w-full rounded-xl p-2 border text-left transition-all cursor-pointer flex items-center gap-2 ${
          isSelected
            ? 'bg-[#241A15] text-[#FAF1E2] border-[#FACC15] ring-2 ring-[#FACC15]/40'
            : def
            ? 'bg-[#201611] text-[#FAF1E2] hover:bg-[#2B1E17]'
            : 'bg-[#241A15]/75 text-[#B39B80] border-[#4A372B] hover:border-[#E6A229]'
        }`}
        style={!isSelected && rMeta ? { borderColor: rMeta.hex } : undefined}
      >
        <div
          className="w-10 h-10 rounded-lg bg-[#140E0B] border flex items-center justify-center shrink-0 relative"
          style={{ borderColor: rMeta ? rMeta.hex : '#4A372B' }}
        >
          <GearIconSvg slot={slot} gearId={def ? def.id : null} size={22} />
          {tier > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-[#FACC15] text-[#1E130D] font-mono-num text-[9px] font-extrabold px-1 rounded">
              +{tier}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#C8B092]">
              {slotName(slot)}
            </span>
            {ownedCount > 0 && (
              <span className="font-mono-num text-[10px] text-[#E6A229]">({ownedCount})</span>
            )}
          </div>
          <p
            className="font-display text-xs font-extrabold truncate"
            style={{ color: rMeta ? rMeta.hex : '#9C8670' }}
          >
            {def ? def.name : slot === 'shield' ? 'Mains Libres' : 'Vide'}
          </p>
          {itemSet && (
            <p
              className="text-[10px] font-bold truncate leading-tight mt-0.5"
              style={{ color: itemSet.accentColor }}
            >
              ✦ {itemSet.shortName} ({itemSetCount}/{itemSet.bonuses[itemSet.bonuses.length - 1].requiredPieces})
            </p>
          )}
          {(gemDef || enchDef) && (
            <p className="text-[9.5px] font-bold truncate leading-tight mt-0.5 text-[#D6C2AA]">
              {gemDef && <span style={{ color: gemDef.color }}>◆ {gemDef.shortName}</span>}
              {gemDef && enchDef ? ' · ' : ''}
              {enchDef && <span style={{ color: enchDef.color }}>✦ {enchDef.shortName}</span>}
            </p>
          )}
        </div>
      </button>
    );
  };

  const talentSummary = computeTalentBonuses(brute);

  return (
    <div data-testid="wow-equipment-panel" className="space-y-3.5">
      {/* WoW 6-Slot Paperdoll Grid (Left 3 Slots · Center Class & Stat Sheet · Right 3 Slots) */}
      <div className="rounded-2xl bg-[#1B130F] border border-[#3A2B22] p-3 text-[#FAF1E2] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3A2B22] pb-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-sm font-extrabold text-[#FAF1E2]">
                Feuille d’Équipement
              </span>
              <span
                className="font-display text-xs font-extrabold"
                style={{ color: combatClass.accentColor }}
              >
                · {combatClass.name}
              </span>
              {talentSummary.dominantBranchName && (
                <span
                  className="font-display text-xs font-extrabold"
                  style={{ color: talentSummary.dominantBranchColor ?? '#FACC15' }}
                >
                  · {talentSummary.dominantBranchName}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#C8B092]">
              {combatClass.resourceName} : {combatClass.specialName} — {combatClass.specialDesc}
            </p>
          </div>
          <span className="font-mono-num text-sm font-extrabold text-[#FACC15]">IP {power}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
          {/* Left 3 WoW Slots */}
          <div className="md:col-span-4 space-y-2">{LEFT_SLOTS.map(renderSlotCard)}</div>

          {/* Center Stat Sheet */}
          <div className="md:col-span-4 rounded-xl bg-[#241A15] border border-[#4A372B] p-2.5 flex flex-col justify-between gap-2">
            <div className="grid grid-cols-2 gap-1.5 text-center">
              <div className="rounded-lg bg-[#17100C] py-1.5 px-2">
                <div className="text-[10px] text-[#B39B80]">PV Max</div>
                <div className="font-mono-num text-sm font-extrabold text-[#FAF1E2]">{effective.hp}</div>
              </div>
              <div className="rounded-lg bg-[#17100C] py-1.5 px-2">
                <div className="text-[10px] text-[#B39B80]">Force</div>
                <div className="font-mono-num text-sm font-extrabold text-[#FB923C]">{effective.strength}</div>
              </div>
              <div className="rounded-lg bg-[#17100C] py-1.5 px-2">
                <div className="text-[10px] text-[#B39B80]">Agilité</div>
                <div className="font-mono-num text-sm font-extrabold text-[#34D399]">{effective.agility}</div>
              </div>
              <div className="rounded-lg bg-[#17100C] py-1.5 px-2">
                <div className="text-[10px] text-[#B39B80]">Rapidité</div>
                <div className="font-mono-num text-sm font-extrabold text-[#38BDF8]">{effective.speed}</div>
              </div>
            </div>

            <div className="text-[11px] text-[#E6D5BE] space-y-0.5 border-t border-[#3A2B22] pt-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#B39B80] shrink-0">Style</span>
                <span className="font-bold text-[#FDE68A] text-right whitespace-nowrap">
                  {bonuses.hasShield ? `Bouclier +${Math.round(bonuses.blockBonus * 100)}%` : `Mains libres +${Math.round((NO_SHIELD_BONUS.damageMult - 1) * 100)} %`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B39B80]">Crit / Esquive</span>
                <span className="font-mono-num font-bold">
                  +{Math.round(bonuses.critBonus * 100)}% / +{Math.round(bonuses.dodgeBonus * 100)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B39B80]">Armure / Sorts</span>
                <span className="font-mono-num font-bold">
                  -{Math.round(Math.min(COMBAT_CAPS.maxDamageReduction, bonuses.damageReduction) * 100)}% / +{Math.round(bonuses.spellBoost * 100)}%
                </span>
              </div>
              {bonuses.lifestealRatio > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#B39B80]">Vol de vie</span>
                  <span className="font-mono-num font-bold text-[#4ADE80]">
                    {Math.round(bonuses.lifestealRatio * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right 3 WoW Slots */}
          <div className="md:col-span-4 space-y-2">{RIGHT_SLOTS.map(renderSlotCard)}</div>
        </div>

        {/* WoW Armor Sets (Panoplies Actives) */}
        <div
          data-testid="wow-active-sets"
          className="border-t border-[#3A2B22] pt-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-extrabold text-[#FACC15] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bonus de Panoplies (2 / 4 / 5–6 pièces)</span>
            </span>
            <span className="text-[10px] font-bold text-[#B39B80]">
              {activeSets.filter((s) => s.activeTiers.length > 0).length} bonus actif(s)
            </span>
          </div>

          {activeSets.length === 0 ? (
            <p className="text-[11px] text-[#B39B80]">
              Équipez au moins 2 pièces d’une même Panoplie (ex. <span className="text-[#FDE68A] font-bold">Panoplie de la Fosse</span> dès le Niv. 1) pour débloquer des bonus de set !
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeSets.map(({ set, equippedCount }) => {
                const maxPieces = set.bonuses[set.bonuses.length - 1].requiredPieces;
                return (
                  <div
                    key={set.id}
                    data-testid={`wow-set-card-${set.id}`}
                    className="rounded-xl bg-[#241A15] border p-2.5 space-y-1.5"
                    style={{ borderColor: equippedCount >= 2 ? set.accentColor : '#4A372B' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-display text-xs font-extrabold truncate"
                        style={{ color: set.accentColor }}
                      >
                        ✦ {set.name}
                      </span>
                      <span className="font-mono-num text-[11px] font-extrabold text-[#FAF1E2] shrink-0">
                        {equippedCount}/{maxPieces}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {set.bonuses.map((tier) => {
                        const unlocked = equippedCount >= tier.requiredPieces;
                        return (
                          <div
                            key={tier.requiredPieces}
                            className={`text-[11px] leading-snug flex items-start gap-1.5 ${
                              unlocked ? 'text-[#4ADE80] font-bold' : 'text-[#8C7662]'
                            }`}
                          >
                            <span className="font-mono-num shrink-0">({tier.requiredPieces}p)</span>
                            <span>
                              {tier.passiveTitle ? `${tier.passiveTitle} : ` : ''}
                              {tier.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bag & Loadout Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-[#E8D2AC] p-1 border border-[#2A1C14]/25 gap-1">
          {(
            [
              { id: 'gear', label: `Sac Stuff (${ownedGear.length})`, icon: <Shield className="w-3.5 h-3.5" /> },
              { id: 'weapons', label: `Armes (${brute.weapons.length})`, icon: <Swords className="w-3.5 h-3.5" /> },
              { id: 'spells', label: `Sorts (${equippedSpells.length}/${MAX_EQUIPPED_SPELLS})`, icon: <Sparkles className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setBagTab(t.id);
              }}
              className={`min-h-[34px] px-2.5 rounded-lg font-display text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                bagTab === t.id ? 'bg-[#241A15] text-[#FAF1E2]' : 'text-[#4A3525] hover:bg-[#FAF1E2]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onGoShop();
          }}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B9321A] hover:underline cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Acheter plus de stuff →</span>
        </button>
      </div>

      {/* BAG TAB 1: OWNED GEAR WITH GREEN/RED WoW COMPARISON DELTAS */}
      {bagTab === 'gear' && (
        <div className="space-y-2">
          {selectedSlot !== 'all' && (
            <div className="flex items-center justify-between text-xs font-bold text-[#5E4736] px-1">
              <span>Filtre actif : {slotName(selectedSlot)}</span>
              <button
                type="button"
                onClick={() => setSelectedSlot('all')}
                className="text-[#B9321A] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Tout afficher
              </button>
            </div>
          )}

          {bagGear.length === 0 ? (
            <div className="rounded-xl bg-[#FAF1E2] border border-dashed border-[#2A1C14]/30 p-4 text-center space-y-2">
              <p className="text-xs font-bold text-[#5E4736]">
                {selectedSlot === 'all'
                  ? 'Votre sac d’équipement est vide. Ouvrez des coffres ou visitez la Boutique !'
                  : `Aucune pièce possédée pour l’emplacement ${slotName(selectedSlot)}.`}
              </p>
              <button
                type="button"
                onClick={onGoShop}
                className="comic-btn min-h-[36px] px-3.5 rounded-xl bg-[#E6A229] text-[#1E130D] font-display text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Ouvrir la Boutique</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {bagGear.map((g) => {
                const isEquipped = equippedGear[g.slot] === g.id;
                const tier = gearUpgrades[g.id] ?? 0;
                const rMeta = RARITY_META[g.rarity];
                const upgCost = getGearUpgradeCost(g.id, tier);
                const canUpg = tier < COMBAT_CAPS.maxUpgradeTier && brute.gold >= upgCost;
                const usable = canClassUseItem(g, combatClass.id);

                // Compute green/red WoW comparison delta vs currently equipped item in this slot
                const curId = equippedGear[g.slot];
                const curDef = curId ? GEAR[curId] : null;
                const curTier = curId ? gearUpgrades[curId] ?? 0 : 0;
                const candStats = getScaledGearStats(g, tier);
                const curStats = curDef ? getScaledGearStats(curDef, curTier) : { hp: 0, strength: 0, agility: 0, speed: 0 };
                const deltas: { label: string; val: number }[] = isEquipped
                  ? []
                  : [
                      { label: 'PV', val: candStats.hp - curStats.hp },
                      { label: 'FOR', val: candStats.strength - curStats.strength },
                      { label: 'AGI', val: candStats.agility - curStats.agility },
                      { label: 'RAP', val: candStats.speed - curStats.speed },
                    ].filter((d) => d.val !== 0);

                const previewBrute: Brute = {
                  ...brute,
                  equippedGear: { ...equippedGear, [g.slot]: g.id },
                };
                const ipDelta = isEquipped ? 0 : computePowerRating(previewBrute) - power;
                const itemSet = getGearSetForItem(g.id);
                const curSetCount = itemSet ? setCountById.get(itemSet.id) ?? 0 : 0;
                const nextSetCount =
                  itemSet && !isEquipped
                    ? computeActiveGearSets(previewBrute).find((s) => s.set.id === itemSet.id)
                        ?.equippedCount ?? curSetCount
                    : curSetCount;
                const unlocksTier =
                  itemSet && !isEquipped
                    ? itemSet.bonuses.find(
                        (t) => t.requiredPieces > curSetCount && t.requiredPieces <= nextSetCount
                      )
                    : null;

                return (
                  <div
                    key={g.id}
                    className={`rounded-xl p-2.5 border flex flex-col justify-between gap-2 ${
                      isEquipped
                        ? 'bg-[#241A15] text-[#FAF1E2] border-[#FACC15]'
                        : 'bg-[#FAF1E2] text-[#1E130D]'
                    }`}
                    style={!isEquipped ? { borderColor: rMeta.hex } : undefined}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className="w-10 h-10 rounded-lg bg-[#1A120E] border flex items-center justify-center shrink-0"
                        style={{ borderColor: rMeta.hex }}
                      >
                        <GearIconSvg slot={g.slot} gearId={g.id} size={22} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-1">
                          <h4 className="font-display text-xs sm:text-sm font-extrabold truncate">
                            {g.name}
                            {tier > 0 && <span className="text-[#F59E0B] ml-1">+{tier}</span>}
                          </h4>
                          <span
                            className="text-[10px] font-extrabold shrink-0"
                            style={{ color: rMeta.hex }}
                          >
                            {rMeta.label}
                          </span>
                        </div>
                        <p className={`text-[10px] font-bold ${isEquipped ? 'text-[#C8B092]' : 'text-[#6E5440]'}`}>
                          {g.slot === 'shield' ? slotLabel('shield', combatClass.id, g) : SLOT_META[g.slot].label} · {getItemClassLabel(g)}
                        </p>
                        {itemSet && (
                          <p
                            className="text-[10px] font-extrabold mt-0.5 truncate"
                            style={{ color: isEquipped ? itemSet.accentColor : '#9A3412' }}
                          >
                            ✦ {itemSet.name} ({curSetCount}/{itemSet.bonuses[itemSet.bonuses.length - 1].requiredPieces})
                            {unlocksTier ? (
                              <span className="ml-1 text-[#15803D]">
                                → Active ({unlocksTier.requiredPieces}p) !
                              </span>
                            ) : null}
                          </p>
                        )}
                        <p className={`text-[11px] font-bold mt-0.5 ${isEquipped ? 'text-[#FDE68A]' : 'text-[#7C2D12]'}`}>
                          {summarizeGearBonus(g, tier).join(' · ')}
                        </p>
                        {!isEquipped && (deltas.length > 0 || ipDelta !== 0) && (
                          <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-1 font-mono-num text-[10px] font-extrabold">
                            {ipDelta !== 0 && (
                              <span className={ipDelta > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                                {ipDelta > 0 ? `+${ipDelta}` : ipDelta} IP
                              </span>
                            )}
                            {deltas.map((d) => (
                              <span key={d.label} className={d.val > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                                {d.val > 0 ? `+${d.val}` : d.val} {d.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-current/10">
                      <button
                        type="button"
                        disabled={!usable}
                        onClick={() => handleEquipGear(g)}
                        className={`min-h-[32px] px-2.5 rounded-lg font-display text-[11px] font-extrabold border inline-flex items-center gap-1 cursor-pointer ${
                          isEquipped
                            ? 'bg-[#3B2B22] text-[#FAF1E2] border-[#FACC15]'
                            : usable
                            ? 'bg-[#15803D] hover:bg-[#16A34A] text-white border-[#1E130D]'
                            : 'bg-[#D6C3A1] text-[#7A624B] border-[#2A1C14]/20 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Retirer</span>
                          </>
                        ) : (
                          <span>{usable ? 'Équiper' : 'Classe req.'}</span>
                        )}
                      </button>

                      {tier < COMBAT_CAPS.maxUpgradeTier && (
                        <button
                          type="button"
                          disabled={!canUpg}
                          onClick={() => handleUpgradeGear(g)}
                          className={`min-h-[32px] px-2.5 rounded-lg font-display text-[11px] font-extrabold border inline-flex items-center gap-1 ${
                            canUpg
                              ? 'comic-btn bg-[#E6A229] text-[#1E130D] cursor-pointer'
                              : 'bg-[#DFC9A1]/60 text-[#7A624B] border-[#2A1C14]/20 cursor-not-allowed'
                          }`}
                        >
                          <Hammer className="w-3 h-3" />
                          <span>+{tier + 1} · {upgCost}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BAG TAB 2: OWNED WEAPONS */}
      {bagTab === 'weapons' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {brute.weapons.map((wId) => {
            const w = WEAPONS[wId];
            if (!w) return null;
            const isFav = brute.favoriteWeapon === wId;
            const tier = weaponUpgrades[wId] ?? 0;
            const upgCost = getWeaponUpgradeCost(wId, tier);
            const canUpg = tier < COMBAT_CAPS.maxUpgradeTier && brute.gold >= upgCost;
            const mult = 1 + tier * COMBAT_CAPS.weaponDamageBonusPerTier;
            const rMeta = RARITY_META[w.rarity];
            return (
              <div
                key={wId}
                className={`rounded-xl p-2.5 border flex flex-col justify-between gap-2 ${
                  isFav ? 'bg-[#241A15] text-[#FAF1E2] border-[#FACC15]' : 'bg-[#FAF1E2] text-[#1E130D]'
                }`}
                style={!isFav ? { borderColor: rMeta.hex } : undefined}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-10 h-10 rounded-lg bg-[#E8D2AC] border flex items-center justify-center shrink-0"
                    style={{ borderColor: rMeta.hex }}
                  >
                    <WeaponIconSvg weaponId={wId} size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1">
                      <h4 className="font-display text-xs sm:text-sm font-extrabold truncate">
                        {w.name}
                        {tier > 0 && <span className="text-[#F59E0B] ml-1">+{tier}</span>}
                      </h4>
                      <span className="text-[10px] font-extrabold" style={{ color: rMeta.hex }}>
                        {rMeta.label}
                      </span>
                    </div>
                    <p className={`font-mono-num text-[11px] font-bold ${isFav ? 'text-[#FDE68A]' : 'text-[#7C2D12]'}`}>
                      {Math.round(w.minDmg * mult)}–{Math.round(w.maxDmg * mult)} dég. · Rap {w.speedBonus >= 0 ? `+${w.speedBonus}` : w.speedBonus}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-current/10">
                  <button
                    type="button"
                    onClick={() => handleEquipWeapon(wId)}
                    className={`min-h-[32px] px-2.5 rounded-lg font-display text-[11px] font-extrabold border inline-flex items-center gap-1 cursor-pointer ${
                      isFav
                        ? 'bg-[#15803D] text-white border-[#FACC15]'
                        : 'bg-[#E8D2AC] text-[#1E130D] border-[#2A1C14]'
                    }`}
                  >
                    {isFav ? <Check className="w-3 h-3" /> : null}
                    <span>{isFav ? 'Principale' : 'Équiper'}</span>
                  </button>
                  {tier < COMBAT_CAPS.maxUpgradeTier && (
                    <button
                      type="button"
                      disabled={!canUpg}
                      onClick={() => handleUpgradeWeapon(wId)}
                      className={`min-h-[32px] px-2.5 rounded-lg font-display text-[11px] font-extrabold border inline-flex items-center gap-1 ${
                        canUpg
                          ? 'comic-btn bg-[#E6A229] text-[#1E130D] cursor-pointer'
                          : 'bg-[#DFC9A1]/60 text-[#7A624B] border-[#2A1C14]/20 cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-3 h-3" />
                      <span>+{tier + 1} · {upgCost}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BAG TAB 3: EQUIPPED SPELLS (MAX 4 FOR BATTLE) */}
      {bagTab === 'spells' && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#5E4736]">
            Choisissez jusqu’à {MAX_EQUIPPED_SPELLS} sorts actifs à emporter en combat ({equippedSpells.length}/{MAX_EQUIPPED_SPELLS} équipés).
          </p>
          {ownedActiveSpells.length === 0 ? (
            <p className="text-xs text-[#6E5440] italic">
              Aucun sort actif acquis. Achetez des sorts en Boutique ou montez de niveau !
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ownedActiveSpells.map((sId) => {
                const s = SKILLS[sId];
                if (!s) return null;
                const active = equippedSpells.includes(sId);
                const rMeta = RARITY_META[s.rarity];
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => handleToggleSpell(sId)}
                    className={`rounded-xl p-2.5 border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-[#241A15] text-[#FAF1E2] border-[#FACC15]'
                        : 'bg-[#FAF1E2] text-[#1E130D] border-[#2A1C14]/25 hover:border-[#2A1C14]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs sm:text-sm font-extrabold truncate">
                          {s.name}
                        </span>
                        <span className="text-[10px] font-extrabold" style={{ color: rMeta.hex }}>
                          {rMeta.label}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 leading-snug ${active ? 'text-[#E6D5BE]' : 'text-[#5E4736]'}`}>
                        {s.description}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-1 rounded-lg font-display text-[10px] font-extrabold ${
                        active ? 'bg-[#15803D] text-white' : 'bg-[#E8D2AC] text-[#4A3525]'
                      }`}
                    >
                      {active ? 'Équipé' : 'Choisir'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
