import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Lock } from 'lucide-react';
import { getBruteCombatClass } from '../game/balance';
import {
  computeTalentBonuses,
  getClassTalentTree,
  getOwnedTalentIds,
  getTalentSwapCost,
  swapTalent,
  TALENT_TIER_LEVELS,
  TALENT_TIERS,
} from '../game/talents';
import { soundEngine } from '../game/soundEngine';
import { Brute } from '../game/types';

interface TalentTreePanelProps {
  brute: Brute;
  onUpdateBrute?: (updated: Brute) => void;
  onFeedback?: (msg: string) => void;
}

/** Talents de la Brute : ils se choisissent à la montée de niveau, un par palier, et s'échangent ici contre de l'or. */
export const TalentTreePanel: React.FC<TalentTreePanelProps> = ({ brute, onUpdateBrute, onFeedback }) => {
  const combatClass = useMemo(() => getBruteCombatClass(brute), [brute]);
  const tree = useMemo(() => getClassTalentTree(combatClass.id), [combatClass.id]);
  const summary = useMemo(() => computeTalentBonuses(brute), [brute]);
  const owned = useMemo(() => new Set(getOwnedTalentIds(brute)), [brute]);
  const pickedFor = (tier: number) => tree.nodes.find((n) => n.tier === tier && owned.has(n.id))?.id;
  const cost = getTalentSwapCost(brute);
  const poor = brute.gold < cost;
  /** l'échange se confirme d'un second appui : il coûte de l'or */
  const [asked, setAsked] = useState<string | null>(null);
  useEffect(() => setAsked(null), [brute]);
  const swap = (id: string, name: string) => {
    if (asked !== id) {
      soundEngine.playClick();
      setAsked(id);
      return;
    }
    const next = swapTalent(brute, id);
    if (!next) return;
    soundEngine.playRelicPickup();
    onUpdateBrute?.(next);
    onFeedback?.(`Talent échangé : ${name}`);
  };

  return (
    <div data-testid="talent-tree-panel" className="space-y-3">
      <p className="text-[12px] text-[#A8957D]">
        Un talent par palier, choisi à la montée de niveau.
        {onUpdateBrute && owned.size > 0 && (
          <> Vous pouvez l’échanger contre l’autre pour <span className="font-mono-num text-[#E8B54A]">{cost} or</span>.</>
        )}
        {summary.dominantBranchName && (
          <>
            {' '}Branche dominante :{' '}
            <span className="font-semibold" style={{ color: summary.dominantBranchColor ?? '#E8B54A' }}>
              {summary.dominantBranchName}
            </span>{' '}
            · <span className="font-mono-num text-[#F3E9D8]">{summary.selectedCount}/5</span>
          </>
        )}
      </p>

      <div className="rounded-xl border border-[#33261D] bg-[#211813] overflow-hidden">
        <div className="grid grid-cols-[44px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[52px_minmax(0,1fr)_minmax(0,1fr)] gap-px bg-[#2A1F18]">
          <div className="bg-[#1C1511]" />
          {tree.branches.map((branch) => (
            <div key={branch.id} className="bg-[#1C1511] px-2 sm:px-3 py-2 min-w-0">
              <div className="text-[13px] font-semibold break-words leading-snug" style={{ color: branch.accentColor }}>{branch.name}</div>
              <div className="text-[11px] text-[#8A765F] break-words leading-snug">{branch.subtitle}</div>
            </div>
          ))}
          {TALENT_TIERS.map((tier) => {
            const reqLevel = TALENT_TIER_LEVELS[tier];
            const unlocked = brute.level >= reqLevel;
            const activeId = pickedFor(tier);
            const nodes = [0, 1].map((b) => tree.nodes.find((n) => n.tier === tier && n.branchIndex === b)!);
            return (
              <React.Fragment key={tier}>
                <div className="bg-[#211813] flex flex-col items-center justify-center py-2">
                  <span className="text-[10px] text-[#A8957D]">Niveau</span>
                  <span className={`font-mono-num text-sm font-semibold ${unlocked ? 'text-[#F3E9D8]' : 'text-[#958169]'}`}>{reqLevel}</span>
                </div>
                {nodes.map((node) => {
                  const branch = tree.branches[node.branchIndex];
                  const isPicked = activeId === node.id;
                  const dim = !unlocked;
                  return (
                    <div
                      key={node.id}
                      data-testid={`talent-node-${node.id}`}
                      aria-current={isPicked ? 'true' : undefined}
                      className={`relative px-2 sm:px-3 py-2 min-w-0 ${isPicked ? 'bg-[#2E2219]' : 'bg-[#211813]'} ${dim ? 'opacity-60' : ''}`}
                    >
                      {isPicked && <span className="absolute left-0 top-0 bottom-0 w-0.5" style={{ backgroundColor: branch.accentColor }} />}
                      <div className="flex items-start gap-1.5">
                        <span className={`text-[13px] font-semibold break-words leading-snug ${activeId && !isPicked ? 'text-[#B5A089]' : 'text-[#F3E9D8]'}`}>{node.name}</span>
                        {isPicked && <Check className="mt-0.5 w-3.5 h-3.5 shrink-0 text-[#4CC38A]" />}
                        {!unlocked && <Lock className="mt-0.5 w-3 h-3 shrink-0 text-[#A8957D]" />}
                      </div>
                      <div className={`font-mono-num text-[11px] leading-snug ${isPicked ? 'text-[#4CC38A]' : 'text-[#C9B59C]'}`}>{node.effectLabel}</div>
                      <div className="hidden sm:block text-[11px] text-[#A8957D] leading-snug mt-0.5">{node.description}</div>
                      {onUpdateBrute && unlocked && activeId && !isPicked && (
                        <button
                          type="button"
                          data-testid={`talent-swap-${node.id}`}
                          disabled={poor}
                          onClick={() => swap(node.id, node.name)}
                          className={`mt-1.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-left text-[11px] font-bold leading-tight ${
                            poor
                              ? 'cursor-not-allowed border-[#33261D] text-[#A8957D]'
                              : asked === node.id
                                ? 'cursor-pointer border-[#E8B54A] bg-[#E8B54A] text-[#1E130D]'
                                : 'cursor-pointer border-[#5A4535] bg-[#2A1F18] text-[#F3E9D8] hover:bg-[#33261D]'
                          }`}
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
                          {poor ? 'Or insuffisant' : asked === node.id ? `Confirmer pour ${cost} or` : 'Échanger'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
