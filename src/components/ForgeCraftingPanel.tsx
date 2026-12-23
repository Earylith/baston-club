import React, { useMemo, useState } from 'react';
import { Gem, Recycle, ShoppingBag, Sparkles } from 'lucide-react';
import { getBruteCombatClass, RARITY_META } from '../game/balance';
import { BUILD_CRAFT, buildOf } from '../game/builds';
import { GEAR } from '../game/catalog';
import {
  applyEnchantOnGear,
  dismantleGearPiece,
  describeCraft,
  ENCHANT_LIST,
  ENCHANTS,
  GEM_LIST,
  GEMS,
  getDismantleYield,
  socketGemOnGear,
} from '../game/crafting';
import { describeGearBonuses, slotLabel } from '../game/describe';
import { soundEngine } from '../game/soundEngine';
import { Brute, EnchantId, GearId, GemId } from '../game/types';
import { GearIconSvg } from './BrutePortraitSvg';
import { PropertyLines } from './Affinity';
import { forgedProps } from './ItemFacts';
import { Btn, DetailPane, useIsDesktop } from './kit';

interface ForgeCraftingPanelProps {
  brute: Brute;
  onUpdateBrute: (updated: Brute) => void;
  onToggleGear: (gearId: GearId) => void;
  onUpgradeGear: (gearId: GearId) => void;
  onGoShop: () => void;
  onFeedback: (msg: string) => void;
}

/** Forge : une liste compacte des pièces, et pour la pièce choisie gemmes, runes et recyclage. */
export const ForgeCraftingPanel: React.FC<ForgeCraftingPanelProps> = ({ brute, onUpdateBrute, onGoShop, onFeedback }) => {
  const desktop = useIsDesktop();
  const [selected, setSelected] = useState<GearId | null>(null);

  const equippedGear = brute.equippedGear ?? {};
  const gearUpgrades = brute.gearUpgrades ?? {};
  const gearGems = brute.gearGems ?? {};
  const gearEnchants = brute.gearEnchants ?? {};
  const shards = brute.shards ?? 0;

  const owned = useMemo(() => {
    const list = (brute.ownedGear ?? []).filter((id) => GEAR[id]);
    const eq = (id: GearId) => (brute.equippedGear ?? {})[GEAR[id].slot] === id;
    return [...list].sort(
      (a, b) =>
        Number(eq(b)) - Number(eq(a)) ||
        RARITY_META[GEAR[b].rarity].order - RARITY_META[GEAR[a].rarity].order ||
        GEAR[a].name.localeCompare(GEAR[b].name),
    );
  }, [brute.ownedGear, brute.equippedGear]);

  const current = selected && GEAR[selected] && owned.includes(selected) ? selected : desktop ? owned[0] ?? null : null;

  const handleDismantle = (gearId: GearId) => {
    const def = GEAR[gearId];
    const res = dismantleGearPiece(brute, gearId);
    if (!res) return;
    soundEngine.playCoin();
    setSelected(null);
    onUpdateBrute(res.brute);
    onFeedback(`${def?.name ?? 'Pièce'} recyclée : +${res.shardsGained} éclats`);
  };

  const handleSocketGem = (gearId: GearId, gemId: GemId) => {
    const updated = socketGemOnGear(brute, gearId, gemId);
    if (!updated) return;
    soundEngine.playVictory();
    onUpdateBrute(updated);
    onFeedback(`${GEMS[gemId].name} sertie`);
  };

  const handleApplyEnchant = (gearId: GearId, enchantId: EnchantId) => {
    const updated = applyEnchantOnGear(brute, gearId, enchantId);
    if (!updated) return;
    soundEngine.playVictory();
    onUpdateBrute(updated);
    onFeedback(`${ENCHANTS[enchantId].name} gravée`);
  };

  const classId = getBruteCombatClass(brute).id;
  const voie = buildOf(classId, brute.build);
  const craft = BUILD_CRAFT[voie.id];
  /** gemmes et runes de sa voie en tête de liste, les autres dans l'ordre du catalogue */
  const first = <T extends { id: string }>(list: T[], wanted: readonly string[]) =>
    [...list].sort((a, b) => Number(wanted.includes(b.id)) - Number(wanted.includes(a.id)));
  const gems = first(GEM_LIST, craft.gems);
  const runes = first(ENCHANT_LIST, craft.runes);
  const forVoie = <span className="ml-1.5 text-[11px] font-bold text-[#4ADE80]">Voie {voie.name}</span>;
  const statLine = (gId: GearId) => describeGearBonuses(GEAR[gId], gearUpgrades[gId] ?? 0, classId).join(' · ');

  if (owned.length === 0) {
    return (
      <div data-testid="forge-crafting-panel" className="rounded-xl p-6 bg-[#211813] border border-[#33261D] text-center space-y-3">
        <p className="text-sm text-[#C9B59C]">Aucune pièce d’armure pour l’instant.</p>
        <Btn kind="gold" onClick={onGoShop}>
          <ShoppingBag className="w-4 h-4" />
          Ouvrir la boutique
        </Btn>
      </div>
    );
  }

  const detail = (gId: GearId) => {
    const g = GEAR[gId];
    const meta = RARITY_META[g.rarity];
    const isEquipped = equippedGear[g.slot] === gId;
    const tier = gearUpgrades[gId] ?? 0;
    const gemId = gearGems[gId];
    const enchId = gearEnchants[gId];
    const yieldShards = getDismantleYield(brute, gId);
    return (
      <div className="flex flex-col min-h-0 h-full">
        <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="flex items-center gap-3 p-4 pb-3 pr-12 lg:pr-4">
          <div className="w-16 h-16 self-start rounded-lg bg-[#18120E] border border-[#33261D] flex items-center justify-center shrink-0">
            <GearIconSvg slot={g.slot} gearId={g.id} size={56} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-bold text-[#F3E9D8] leading-tight">
              {g.name}
              {tier > 0 && <span className="text-[#E8B54A]"> +{tier}</span>}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: meta.hex }}>
              {slotLabel(g.slot, classId, g)} · {meta.label}
              {isEquipped && <span className="text-[#E8B54A]"> · portée</span>}
            </div>
            <div className="text-xs leading-snug text-[#C9B59C] mt-0.5">{statLine(gId)}</div>
          </div>
        </div>
        <PropertyLines props={forgedProps(g.props, tier)} className="px-4 pb-3" />

        <div className="px-4 pb-4 space-y-4">
          <section>
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#8A765F] flex items-center gap-1.5">
                <Gem className="w-3.5 h-3.5 text-[#38BDF8]" />
                Gemme
              </h4>
              <span className="text-[11px] text-[#958169]">une par pièce, remplaçable</span>
            </div>
            <div className="space-y-1">
              {gems.map((gem) => {
                const already = gemId === gem.id;
                const can = !already && shards >= gem.shardCost;
                return (
                  <button
                    key={gem.id}
                    type="button"
                    disabled={!can}
                    data-testid={`apply-gem-${gId}-${gem.id}`}
                    onClick={() => handleSocketGem(gId, gem.id)}
                    className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 border text-left ${
                      already
                        ? 'border-[#4CC38A]/60 bg-[#4CC38A]/10 cursor-default'
                        : can
                        ? 'border-[#33261D] bg-[#1C1511] hover:bg-[#2A1F18] cursor-pointer'
                        : 'border-[#2A1F18] bg-transparent opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: gem.color }} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs font-semibold text-[#F3E9D8]">{gem.name}{(craft.gems as string[]).includes(gem.id) && forVoie}</span>
                      <span className="block text-[11px] text-[#A8957D] leading-snug">{describeCraft(gem, brute.level)}</span>
                    </span>
                    <span className={`font-mono-num text-[11px] shrink-0 ${already ? 'text-[#4CC38A]' : 'text-[#38BDF8]'}`}>
                      {already ? 'Sertie' : `${gem.shardCost} éclats`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#8A765F] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C084FC]" />
                Rune
              </h4>
              <span className="text-[11px] text-[#958169]">une par pièce, remplaçable</span>
            </div>
            <div className="space-y-1">
              {runes.map((ench) => {
                const already = enchId === ench.id;
                const can = !already && shards >= ench.shardCost && brute.gold >= ench.goldCost;
                return (
                  <button
                    key={ench.id}
                    type="button"
                    disabled={!can}
                    data-testid={`apply-enchant-${gId}-${ench.id}`}
                    onClick={() => handleApplyEnchant(gId, ench.id)}
                    className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 border text-left ${
                      already
                        ? 'border-[#4CC38A]/60 bg-[#4CC38A]/10 cursor-default'
                        : can
                        ? 'border-[#33261D] bg-[#1C1511] hover:bg-[#2A1F18] cursor-pointer'
                        : 'border-[#2A1F18] bg-transparent opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: ench.color }} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs font-semibold text-[#F3E9D8]">{ench.name}{(craft.runes as string[]).includes(ench.id) && forVoie}</span>
                      <span className="block text-[11px] text-[#A8957D] leading-snug">{describeCraft(ench, brute.level)}</span>
                    </span>
                    <span className={`font-mono-num text-[11px] shrink-0 text-right ${already ? 'text-[#4CC38A]' : 'text-[#E8B54A]'}`}>
                      {already ? 'Gravée' : `${ench.shardCost} éclats · ${ench.goldCost} or`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
        </div>

        <div className="p-3 border-t border-[#33261D]">
          <Btn
            kind="danger"
            block
            disabled={isEquipped}
            data-testid={`dismantle-${gId}`}
            onClick={() => handleDismantle(gId)}
          >
            <Recycle className="w-4 h-4" />
            {isEquipped ? 'Retirez la pièce pour la recycler' : `Recycler · +${yieldShards} éclats`}
          </Btn>
        </div>
      </div>
    );
  };

  return (
    <div data-testid="forge-crafting-panel" className="flex gap-3 lg:h-full min-h-0">
      <div className="flex-1 min-w-0 flex flex-col min-h-0 gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[#A8957D]">Sertissez une gemme, gravez une rune, recyclez ce que vous ne portez plus.</p>
          <span data-testid="forge-shards-counter" className="font-mono-num text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1 shrink-0">
            <Gem className="w-3.5 h-3.5" />
            {shards}
          </span>
        </div>
        <div className="rounded-xl border border-[#33261D] bg-[#211813] lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
          {owned.map((gId, idx) => {
            const g = GEAR[gId];
            const meta = RARITY_META[g.rarity];
            const isEquipped = equippedGear[g.slot] === gId;
            const tier = gearUpgrades[gId] ?? 0;
            const gem = gearGems[gId] ? GEMS[gearGems[gId]!] : null;
            const ench = gearEnchants[gId] ? ENCHANTS[gearEnchants[gId]!] : null;
            const active = current === gId;
            return (
              <button
                key={gId}
                type="button"
                data-testid={`atelier-gear-${gId}`}
                onClick={() => {
                  soundEngine.playClick();
                  setSelected(gId);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer ${
                  active ? 'bg-[#2E2219]' : idx % 2 ? 'bg-[#1C1511] hover:bg-[#261C16]' : 'hover:bg-[#261C16]'
                }`}
              >
                <span className="w-0.5 self-stretch rounded-full" style={{ backgroundColor: meta.hex }} />
                <span className="w-12 h-12 rounded-md bg-[#18120E] flex items-center justify-center shrink-0">
                  <GearIconSvg slot={g.slot} gearId={g.id} size={42} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold text-[#F3E9D8] break-words leading-snug">
                    {g.name}
                    {tier > 0 && <span className="text-[#E8B54A]"> +{tier}</span>}
                  </span>
                  <span className="block text-[11px] text-[#8A765F] break-words leading-snug">
                    {slotLabel(g.slot, classId, g)}
                    {isEquipped && <span className="text-[#E8B54A]"> · portée</span>}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {gem && <span title={gem.name} className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: gem.color }} />}
                  {ench && <span title={ench.name} className="w-2.5 h-2.5 rotate-45" style={{ backgroundColor: ench.color }} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <DetailPane
        desktop={desktop}
        open={!!current}
        onClose={() => setSelected(null)}
        empty="Choisissez une pièce."
        testId="forge-detail"
      >
        {current && detail(current)}
      </DetailPane>
    </div>
  );
};
