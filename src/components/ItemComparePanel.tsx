import React, { useMemo } from 'react';
import { ArrowLeftRight, Columns2, Pin, Scale, X } from 'lucide-react';
import { getBruteCombatClass, getItemMinLevel, RARITY_META } from '../game/balance';
import { slotLabel } from '../game/describe';
import {
  canCompareItems,
  ComparableItem,
  compareGearItems,
  compareWeaponItems,
  StatDiffRow,
} from '../game/itemCompare';
import { soundEngine } from '../game/soundEngine';
import { Brute } from '../game/types';
import { GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { AffinityPills } from './Affinity';
import { PropChanges } from './ItemFacts';
import { Btn } from './kit';
import { scalingList } from '../game/attributes';

export type { ComparableItem };

function ipBadgeStyle(delta: number): string {
  if (delta > 0) return 'bg-[#14532D]/70 border-[#4ADE80]/50 text-[#4ADE80]';
  if (delta < 0) return 'bg-[#7F1D1D]/60 border-[#F87171]/50 text-[#FCA5A5]';
  return 'bg-[#2A2018] border-[#4A3A2C] text-[#C8B092]';
}

function deltaColor(dir: StatDiffRow['direction']): string {
  if (dir === 'up') return 'text-[#4ADE80]';
  if (dir === 'down') return 'text-[#F87171]';
  return 'text-[#9A8670]';
}

/* ============================================================================
 * 1. Carte de comparaison automatique intégrée dans la fiche (Boutique / Atelier)
 * ========================================================================== */

interface InlineCompareCardProps {
  brute: Brute;
  current: ComparableItem | null;
  candidate: ComparableItem;
  isPinnedForCompare?: boolean;
  onPinForCompare?: () => void;
  onOpenFullCompare?: () => void;
}

export const InlineCompareCard: React.FC<InlineCompareCardProps> = ({
  brute,
  current,
  candidate,
  isPinnedForCompare = false,
  onPinForCompare,
  onOpenFullCompare,
}) => {
  const gearCmp = useMemo(() => {
    if (candidate.kind !== 'gear') return null;
    const leftGear = current && current.kind === 'gear' ? current.item : null;
    return compareGearItems(brute, leftGear, candidate.item);
  }, [brute, candidate, current]);

  const weaponCmp = useMemo(() => {
    if (candidate.kind !== 'weapon') return null;
    const leftWep = current && current.kind === 'weapon' ? current.item : null;
    return compareWeaponItems(brute, leftWep, candidate.item);
  }, [brute, candidate, current]);

  const ipDelta = gearCmp ? gearCmp.ipDelta : weaponCmp ? weaponCmp.ipDelta : 0;
  const rows = gearCmp ? gearCmp.rows : weaponCmp ? weaponCmp.rows : [];
  const props = gearCmp?.props ?? weaponCmp?.props ?? [];
  const currentName = current ? current.item.name : 'Emplacement vide';
  const currentTier =
    current?.kind === 'gear'
      ? brute.gearUpgrades?.[current.item.id] ?? 0
      : current?.kind === 'weapon'
      ? brute.weaponUpgrades?.[current.item.id] ?? 0
      : 0;

  return (
    <div
      data-testid="inline-item-compare"
      className="mt-3 rounded-xl border border-[#3E2E22] bg-[#16100C] p-3 space-y-2.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Scale className="w-3.5 h-3.5 text-[#E8B54A] shrink-0" />
          <span className="text-[11px] font-bold text-[#A8957D] break-words leading-snug">
            Face à{' '}
            <strong className="text-[#F3E9D8]">
              {currentName}
              {currentTier > 0 ? ` +${currentTier}` : ''}
            </strong>
          </span>
        </div>
        <span
          className={`rounded-full border px-2 py-0.5 font-mono-num text-[11px] font-extrabold shrink-0 ${ipBadgeStyle(
            ipDelta
          )}`}
        >
          {ipDelta > 0 ? `+${ipDelta}` : ipDelta} IP
        </span>
      </div>

      {/* Stat-by-stat diff list */}
      {rows.length > 0 && (
        <div className="divide-y divide-[#2A1F18]">
          {rows.map((r) => (
            <div
              key={r.key}
              className="py-1 flex items-center justify-between gap-2 text-xs"
            >
              <span className="text-[#A8957D] break-words leading-snug">{r.label}</span>
              <div className="flex items-center gap-2 shrink-0 font-mono-num">
                <span className="text-[11px] text-[#958169]">
                  {r.leftText} → <span className="text-[#F3E9D8] font-semibold">{r.rightText}</span>
                </span>
                <span
                  className={`min-w-[46px] text-right font-extrabold ${deltaColor(r.direction)}`}
                >
                  {r.direction === 'same' ? '=' : r.deltaText}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <PropChanges changes={props} />

      {/* Set Bonus Changes (Gear) */}
      {gearCmp && gearCmp.setChanges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {gearCmp.setChanges.map((sc) => (
            <span
              key={`${sc.kind}-${sc.label}`}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold leading-snug ${
                sc.kind === 'gained'
                  ? 'border-[#4ADE80]/45 bg-[#14532D]/45 text-[#86EFAC]'
                  : 'border-[#F87171]/45 bg-[#7F1D1D]/45 text-[#FCA5A5]'
              }`}
            >
              {sc.kind === 'gained' ? '+ ' : '− '}
              {sc.label}
            </span>
          ))}
        </div>
      )}

      {/* Weapon Trait Changes */}
      {weaponCmp && (weaponCmp.gainedTraits.length > 0 || weaponCmp.lostTraits.length > 0) && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {weaponCmp.gainedTraits.map((t) => (
            <span
              key={`+${t}`}
              className="rounded-md border border-[#4ADE80]/45 bg-[#14532D]/45 px-2 py-0.5 text-[10px] font-bold text-[#86EFAC]"
            >
              + {t}
            </span>
          ))}
          {weaponCmp.lostTraits.map((t) => (
            <span
              key={`-${t}`}
              className="rounded-md border border-[#F87171]/45 bg-[#7F1D1D]/45 px-2 py-0.5 text-[10px] font-bold text-[#FCA5A5]"
            >
              − {t}
            </span>
          ))}
        </div>
      )}

      {/* Quick compare actions */}
      {(onOpenFullCompare || onPinForCompare) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#2A1F18]">
          {onOpenFullCompare && current && (
            <button
              type="button"
              data-testid="open-full-compare-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenFullCompare();
              }}
              className="flex-1 min-h-[34px] rounded-lg border border-[#3E2E22] bg-[#241A14] hover:border-[#E8B54A] px-2.5 text-[11px] font-bold text-[#FEF08A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5" />
              Côte à côte
            </button>
          )}
          {onPinForCompare && (
            <button
              type="button"
              data-testid="pin-compare-btn"
              onClick={() => {
                soundEngine.playClick();
                onPinForCompare();
              }}
              className={`flex-1 min-h-[34px] rounded-lg border px-2.5 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                isPinnedForCompare
                  ? 'border-[#FACC15] bg-[#3A280D] text-[#FEF08A]'
                  : 'border-[#3E2E22] bg-[#241A14] hover:border-[#5C4533] text-[#E6D5BE]'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              {isPinnedForCompare ? 'Touchez l’objet à lui comparer' : 'Avec un autre objet'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. Modale de Comparaison Côte à Côte (PC & Mobile) — 2 objets au choix
 * ========================================================================== */

interface ItemCompareModalProps {
  brute: Brute;
  left: ComparableItem;
  right: ComparableItem;
  leftTag?: string;
  rightTag?: string;
  leftActionLabel?: string;
  rightActionLabel?: string;
  onSelectLeft?: () => void;
  onSelectRight?: () => void;
  onSwap?: () => void;
  onClose: () => void;
}

export const ItemCompareModal: React.FC<ItemCompareModalProps> = ({
  brute,
  left,
  right,
  leftTag = 'Objet A',
  rightTag = 'Objet B',
  leftActionLabel,
  rightActionLabel,
  onSelectLeft,
  onSelectRight,
  onSwap,
  onClose,
}) => {
  const cls = useMemo(() => getBruteCombatClass(brute), [brute]);
  const sameKind = canCompareItems(left, right);
  const categoryTitle =
    left.kind === 'gear'
      ? slotLabel(left.item.slot, cls.id, left.item)
      : 'Armes';

  const gearCmp = useMemo(() => {
    if (!sameKind || left.kind !== 'gear' || right.kind !== 'gear') return null;
    return compareGearItems(brute, left.item, right.item);
  }, [brute, left, right, sameKind]);

  const weaponCmp = useMemo(() => {
    if (!sameKind || left.kind !== 'weapon' || right.kind !== 'weapon') return null;
    return compareWeaponItems(brute, left.item, right.item);
  }, [brute, left, right, sameKind]);

  const rows = gearCmp ? gearCmp.rows : weaponCmp ? weaponCmp.rows : [];
  const ipDelta = gearCmp ? gearCmp.ipDelta : weaponCmp ? weaponCmp.ipDelta : 0;
  const props = gearCmp?.props ?? weaponCmp?.props ?? [];

  const renderCardHeader = (entry: ComparableItem, tag: string, winner: boolean) => {
    const rMeta = RARITY_META[entry.item.rarity];
    const lvl = getItemMinLevel(entry.item);
    const upg =
      entry.kind === 'gear'
        ? brute.gearUpgrades?.[entry.item.id] ?? 0
        : brute.weaponUpgrades?.[entry.item.id] ?? 0;
    const sub =
      entry.kind === 'gear'
        ? `${slotLabel(entry.item.slot, cls.id, entry.item)} · niveau ${lvl}`
        : `Arme · niveau ${lvl}`;
    return (
      <div
        className="flex-1 min-w-0 rounded-xl border-2 bg-[#16100C] p-2.5 sm:p-3 space-y-1.5"
        style={{ borderColor: winner ? '#4ADE80' : `${rMeta.hex}88` }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#A8957D] break-words leading-snug">
            {tag}
          </span>
          {winner && (
            <span className="rounded bg-[#14532D] px-1.5 py-0.5 text-[9px] font-extrabold text-[#4ADE80] shrink-0">
              Plus fort
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-[#241A14] border flex items-center justify-center shrink-0"
            style={{ borderColor: rMeta.hex }}
          >
            {entry.kind === 'gear' ? (
              <GearIconSvg slot={entry.item.slot} gearId={entry.item.id} size={34} />
            ) : (
              <WeaponIconSvg weaponId={entry.item.id} size={34} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="font-display text-xs sm:text-sm font-extrabold leading-tight break-words"
              style={{ color: rMeta.hex }}
            >
              {entry.item.name}
              {upg > 0 ? ` +${upg}` : ''}
            </p>
            <p className="text-[10px] sm:text-[11px] text-[#A8957D] break-words leading-snug">{sub}</p>
          </div>
        </div>
        {entry.kind === 'weapon' && <AffinityPills scaling={scalingList(entry.item)} />}
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono-num text-[#C8B092] pt-1 border-t border-[#2A1F18]">
          <span>{rMeta.label}</span>
          <span className="text-[#E8B54A] font-bold">{entry.item.price.toLocaleString('fr-FR')} or</span>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Comparateur d'équipement"
      data-testid="item-compare-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/82 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] rounded-t-2xl sm:rounded-2xl border-t-2 sm:border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] flex flex-col overflow-hidden sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[#33261D] bg-[#140F0B]">
          <div className="flex items-center gap-2 min-w-0">
            <Scale className="w-4 h-4 text-[#E8B54A] shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-extrabold break-words leading-snug">
              Comparateur · {categoryTitle}
            </h2>
            <span
              className={`rounded-full border px-2 py-0.5 font-mono-num text-[11px] font-extrabold shrink-0 ${ipBadgeStyle(
                ipDelta
              )}`}
            >
              {ipDelta > 0 ? `+${ipDelta}` : ipDelta} IP
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {onSwap && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSwap();
                }}
                title="Inverser gauche / droite"
                className="h-8 px-2.5 rounded-lg border border-[#33261D] bg-[#241A14] hover:border-[#E8B54A] text-xs font-bold text-[#FEF08A] inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Inverser</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="p-1.5 rounded-lg text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sticky Dual Item Header (works smoothly on 360px mobile & desktop) */}
        <div className="shrink-0 px-3 sm:px-4 pt-3 pb-2 bg-[#1A120E] border-b border-[#2E2219]">
          <div className="flex items-stretch gap-2 sm:gap-3">
            {renderCardHeader(left, leftTag, ipDelta < 0)}
            {renderCardHeader(right, rightTag, ipDelta > 0)}
          </div>
        </div>

        {/* Scrollable Comparison Table */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-3 space-y-3">
          {rows.length === 0 ? (
            <p className="text-xs text-[#9A8670] text-center py-4">
              Ces deux objets ont des statistiques identiques.
            </p>
          ) : (
            <div className="rounded-xl border border-[#33261D] bg-[#16100C] overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-1.5 bg-[#120D0A] border-b border-[#2A1F18] text-[10px] font-extrabold uppercase tracking-wider text-[#9A8670]">
                <span className="text-left break-words leading-snug">{leftTag}</span>
                <span className="text-center">Statistique</span>
                <span className="text-right break-words leading-snug">{rightTag}</span>
              </div>
              <div className="divide-y divide-[#261C15]">
                {rows.map((r) => {
                  const leftBetter = r.direction === 'down';
                  const rightBetter = r.direction === 'up';
                  return (
                    <div
                      key={r.key}
                      className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 text-xs"
                    >
                      <span
                        className={`font-mono-num text-left ${
                          leftBetter
                            ? 'text-[#4ADE80] font-extrabold'
                            : rightBetter
                            ? 'text-[#8C7863]'
                            : 'text-[#E6D5BE] font-semibold'
                        }`}
                      >
                        {r.leftText}
                      </span>
                      <div className="text-center px-1">
                        <div className="text-[11px] font-semibold text-[#C8B092] leading-tight">
                          {r.label}
                        </div>
                        {r.direction !== 'same' && (
                          <div className={`font-mono-num text-[10px] font-extrabold ${deltaColor(r.direction)}`}>
                            {r.deltaText}
                          </div>
                        )}
                      </div>
                      <span
                        className={`font-mono-num text-right ${
                          rightBetter
                            ? 'text-[#4ADE80] font-extrabold'
                            : leftBetter
                            ? 'text-[#8C7863]'
                            : 'text-[#E6D5BE] font-semibold'
                        }`}
                      >
                        {r.rightText}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {props.length > 0 && (
            <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#E8B54A]">
                Propriétés, en passant à « {rightTag} »
              </p>
              <PropChanges changes={props} />
            </div>
          )}

          {/* Weapon Traits Comparison */}
          {weaponCmp &&
            (weaponCmp.gainedTraits.length > 0 ||
              weaponCmp.lostTraits.length > 0 ||
              weaponCmp.sharedTraits.length > 0) && (
              <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#E8B54A]">
                  Effets spéciaux
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {weaponCmp.gainedTraits.map((t) => (
                    <span
                      key={`g-${t}`}
                      className="rounded-md border border-[#4ADE80]/45 bg-[#14532D]/45 px-2 py-0.5 text-[11px] font-bold text-[#86EFAC]"
                    >
                      + {t} ({rightTag})
                    </span>
                  ))}
                  {weaponCmp.lostTraits.map((t) => (
                    <span
                      key={`l-${t}`}
                      className="rounded-md border border-[#F87171]/45 bg-[#7F1D1D]/45 px-2 py-0.5 text-[11px] font-bold text-[#FCA5A5]"
                    >
                      − {t} ({leftTag})
                    </span>
                  ))}
                  {weaponCmp.sharedTraits.map((t) => (
                    <span
                      key={`s-${t}`}
                      className="rounded-md border border-[#3E2E22] bg-[#241A14] px-2 py-0.5 text-[11px] font-semibold text-[#C8B092]"
                    >
                      = {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

          {/* Gear Set Bonus Comparison */}
          {gearCmp && gearCmp.setChanges.length > 0 && (
            <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#E8B54A]">
                Impact Panoplie
              </p>
              <div className="flex flex-wrap gap-1.5">
                {gearCmp.setChanges.map((sc) => (
                  <span
                    key={`${sc.kind}-${sc.label}`}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                      sc.kind === 'gained'
                        ? 'border-[#4ADE80]/45 bg-[#14532D]/45 text-[#86EFAC]'
                        : 'border-[#F87171]/45 bg-[#7F1D1D]/45 text-[#FCA5A5]'
                    }`}
                  >
                    {sc.kind === 'gained' ? '+ ' : '− '}
                    {sc.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#9A8670]">
            <div className="rounded-xl border border-[#2A1F18] bg-[#16100C] p-2.5">
              <p className="font-bold text-[#C8B092] mb-0.5">{left.item.name}</p>
              <p className="leading-snug">{left.item.description}</p>
            </div>
            <div className="rounded-xl border border-[#2A1F18] bg-[#16100C] p-2.5">
              <p className="font-bold text-[#C8B092] mb-0.5">{right.item.name}</p>
              <p className="leading-snug">{right.item.description}</p>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="shrink-0 p-3 border-t border-[#33261D] bg-[#140F0B] pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-wrap items-center gap-2">
          {onSelectLeft && leftActionLabel && (
            <Btn
              kind="ghost"
              size="sm"
              className="flex-1"
              onClick={() => {
                onSelectLeft();
                onClose();
              }}
            >
              {leftActionLabel}
            </Btn>
          )}
          {onSelectRight && rightActionLabel && (
            <Btn
              kind="gold"
              size="sm"
              className="flex-1"
              onClick={() => {
                onSelectRight();
                onClose();
              }}
            >
              {rightActionLabel}
            </Btn>
          )}
          {!onSelectLeft && !onSelectRight && (
            <Btn kind="quiet" block size="sm" onClick={onClose}>
              Fermer
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
};
