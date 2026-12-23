import React, { useMemo, useState } from 'react';
import { RotateCcw, Swords } from 'lucide-react';
import { getRematchLockStatus } from '../game/antiFarm';
import { ARENAS } from '../game/catalog';
import { getRematchPlayerId, rebuildOpponent } from '../game/rematch';
import { soundEngine } from '../game/soundEngine';
import { Brute, FightRecord } from '../game/types';
import { BrutePortraitSvg } from './BrutePortraitSvg';
import { Btn, Screen, ScreenHeader, Tabs } from './kit';

interface HistoryViewProps {
  player: Brute;
  history: FightRecord[];
  /** assez de Fureur pour un combat */
  canFight: boolean;
  onRematch: (record: FightRecord) => Promise<void>;
  onGoArena: () => void;
}

type Filter = 'all' | 'won' | 'lost';

/** Journal : le bilan en une ligne, puis les duels, du plus récent au plus ancien. */
export const HistoryView: React.FC<HistoryViewProps> = ({ player, history, canFight, onRematch, onGoArena }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  // un vrai joueur a pu progresser depuis : on ne le saura qu'en relisant sa fiche, au moment de la revanche
  const closed = useMemo(
    () => new Map(history.map((r) => [r.id, getRematchPlayerId(r) ? undefined : getRematchLockStatus(player, rebuildOpponent(r, player).opponent).reason])),
    [history, player]
  );
  const total = player.wins + player.losses;
  const ratio = total ? Math.round((player.wins / total) * 100) : 0;
  const shown = history.filter((r) => filter === 'all' || (filter === 'won' ? r.won : !r.won));
  const wonCount = history.filter((r) => r.won).length;

  const stats: { label: string; value: React.ReactNode; color?: string }[] = [
    { label: 'Victoires', value: player.wins, color: '#4CC38A' },
    { label: 'Défaites', value: player.losses, color: '#E2553B' },
    { label: 'Réussite', value: `${ratio} %` },
    { label: 'Série max.', value: player.bestStreak, color: '#E8B54A' },
  ];

  return (
    <Screen testId="history-view">
      <ScreenHeader title="Journal" subtitle="Vos derniers duels" />

      <div className="grid grid-cols-4 gap-2 shrink-0">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-[#211813] border border-[#33261D] px-3 py-2.5 min-w-0">
            <div className="font-mono-num text-lg lg:text-xl font-semibold" style={{ color: s.color ?? '#F3E9D8' }}>
              {s.value}
            </div>
            <div className="text-[11px] text-[#8A765F] break-words leading-snug">{s.label}</div>
          </div>
        ))}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl bg-[#211813] border border-[#33261D] p-8 text-center space-y-3">
          <p className="font-display text-base font-bold text-[#F3E9D8]">Aucun duel pour l’instant</p>
          <p className="text-sm text-[#A8957D] max-w-sm mx-auto">Vos combats s’inscriront ici, avec une revanche à portée de main.</p>
          <Btn kind="primary" onClick={onGoArena}>
            <Swords className="w-4 h-4" />
            Aller à l’Arène
          </Btn>
        </div>
      ) : (
        <>
          <Tabs<Filter>
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: 'all', label: 'Tous', count: history.length },
              { id: 'won', label: 'Victoires', count: wonCount },
              { id: 'lost', label: 'Défaites', count: history.length - wonCount },
            ]}
          />
          <div className="rounded-xl bg-[#211813] border border-[#33261D] overflow-hidden lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
            {shown.map((rec, idx) => {
              const arenaName = ARENAS[rec.arenaId]?.name ?? 'Arène';
              const reason = canFight ? closed.get(rec.id) : 'Plus assez de Fureur';
              return (
                <div key={rec.id} className={`flex items-center gap-3 px-3 py-2.5 ${idx % 2 ? 'bg-[#1C1511]' : ''}`}>
                  <span className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: rec.won ? '#4CC38A' : '#E2553B' }} />
                  <BrutePortraitSvg appearance={rec.opponentAppearance} size={40} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className={`text-xs font-semibold shrink-0 ${rec.won ? 'text-[#4CC38A]' : 'text-[#E2553B]'}`}>
                        {rec.won ? 'Victoire' : 'Défaite'}
                      </span>
                      <span className="text-[13px] font-semibold text-[#F3E9D8] leading-snug break-words">
                        {rec.opponentName}
                        {rec.wasBoss ? ' · champion' : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8A765F] font-mono-num break-words leading-snug">
                      Niveau {rec.opponentLevel}<span className="hidden sm:inline"> · {arenaName} · {rec.damageDealt} dégâts</span> · +{rec.xpEarned} XP
                      {typeof rec.goldEarned === 'number' ? ` · +${rec.goldEarned} or` : ''}
                    </p>
                  </div>
                  <Btn
                    size="sm"
                    kind="ghost"
                    disabled={Boolean(reason) || busyId === rec.id}
                    title={reason}
                    aria-label={`Revanche contre ${rec.opponentName}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setBusyId(rec.id);
                      void onRematch(rec).finally(() => setBusyId(null));
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Revanche</span>
                  </Btn>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Screen>
  );
};
