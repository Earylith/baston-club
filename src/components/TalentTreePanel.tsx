import React, { useMemo } from 'react';
import { Check, Lock } from 'lucide-react';
import { getBruteCombatClass } from '../game/balance';
import {
  computeTalentBonuses,
  getClassTalentTree,
  getOwnedTalentIds,
  TALENT_TIER_LEVELS,
  TALENT_TIERS,
} from '../game/talents';
import { Brute } from '../game/types';

interface TalentTreePanelProps {
  brute: Brute;
  onUpdateBrute?: (updated: Brute) => void;
  onFeedback?: (msg: string) => void;
}

/** Talents de la Brute, en lecture : ils se choisissent à la montée de niveau, un par palier. */
export const TalentTreePanel: React.FC<TalentTreePanelProps> = ({ brute }) => {
  const combatClass = useMemo(() => getBruteCombatClass(brute), [brute]);
  const tree = useMemo(() => getClassTalentTree(combatClass.id), [combatClass.id]);
  const summary = useMemo(() => computeTalentBonuses(brute), [brute]);
  const owned = useMemo(() => new Set(getOwnedTalentIds(brute)), [brute]);
  const pickedFor = (tier: number) => tree.nodes.find((n) => n.tier === tier && owned.has(n.id))?.id;

  return (
    <div data-testid="talent-tree-panel" className="space-y-3">
      <p className="text-[12px] text-[#A8957D]">
        Un talent par palier, choisi à la montée de niveau.
        {summary.dominantBranchName && (
          <>
            {' '}Voie dominante :{' '}
            <span className="font-semibold" style={{ color: summary.dominantBranchColor ?? '#E8B54A' }}>
              {summary.dominantBranchName}
            </span>{' '}
            · <span className="font-mono-num text-[#F3E9D8]">{summary.selectedCount}/5</span>
          </>
        )}
      </p>

      <div className="rounded-xl border border-[#33261D] bg-[#211813] overflow-hidden">
        <div className="grid grid-cols-[52px_1fr_1fr] gap-px bg-[#2A1F18]">
          <div className="bg-[#1C1511]" />
          {tree.branches.map((branch) => (
            <div key={branch.id} className="bg-[#1C1511] px-3 py-2 min-w-0">
              <div className="text-[13px] font-semibold truncate" style={{ color: branch.accentColor }}>{branch.name}</div>
              <div className="text-[11px] text-[#8A765F] truncate">{branch.subtitle}</div>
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
                  <span className="text-[10px] uppercase tracking-wide text-[#6E5A47]">Niv.</span>
                  <span className={`font-mono-num text-sm font-semibold ${unlocked ? 'text-[#F3E9D8]' : 'text-[#6E5A47]'}`}>{reqLevel}</span>
                </div>
                {nodes.map((node) => {
                  const branch = tree.branches[node.branchIndex];
                  const isPicked = activeId === node.id;
                  const dim = !unlocked || (activeId && !isPicked);
                  return (
                    <div
                      key={node.id}
                      data-testid={`talent-node-${node.id}`}
                      aria-current={isPicked ? 'true' : undefined}
                      className={`relative px-3 py-2 min-w-0 ${isPicked ? 'bg-[#2E2219]' : 'bg-[#211813]'} ${dim ? 'opacity-45' : ''}`}
                    >
                      {isPicked && <span className="absolute left-0 top-0 bottom-0 w-0.5" style={{ backgroundColor: branch.accentColor }} />}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-[#F3E9D8] truncate">{node.name}</span>
                        {isPicked && <Check className="w-3.5 h-3.5 shrink-0 text-[#4CC38A]" />}
                        {!unlocked && <Lock className="w-3 h-3 shrink-0 text-[#8A765F]" />}
                      </div>
                      <div className={`font-mono-num text-[11px] leading-snug ${isPicked ? 'text-[#4CC38A]' : 'text-[#C9B59C]'}`}>{node.effectLabel}</div>
                      <div className="hidden sm:block text-[11px] text-[#8A765F] leading-snug mt-0.5">{node.description}</div>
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
