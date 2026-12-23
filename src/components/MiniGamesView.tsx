import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Crosshair,
  Dices,
  Flame,
  Hammer,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { CHEST_TIERS } from '../game/dailyChest';
import { Gold, Screen, ScreenHeader } from './kit';
import { soundEngine } from '../game/soundEngine';
import { Brute, ConsumableId, MiniGameStats, Rarity } from '../game/types';

export const MAX_DAILY_MINIGAME_REWARDS = 6;

export interface MiniGameRewardPayload {
  game: 'anvil' | 'targets' | 'dice';
  score: number;
  gold: number;
  masteryXp?: number;
  chestRarity?: Rarity;
  consumableId?: ConsumableId;
  rewarded: boolean;
}

interface MiniGamesViewProps {
  brute: Brute;
  stats: MiniGameStats;
  onClaimReward: (payload: MiniGameRewardPayload) => void;
  onGoArena: () => void;
  onGoCell: () => void;
}

type MiniGameTab = 'anvil' | 'targets' | 'dice';

export const MiniGamesView: React.FC<MiniGamesViewProps> = ({
  brute,
  stats,
  onClaimReward,
}) => {
  const [activeGame, setActiveGame] = useState<MiniGameTab>('anvil');
  const [lastRewardBanner, setLastRewardBanner] = useState<string | null>(null);
  const remainingRewards = Math.max(0, MAX_DAILY_MINIGAME_REWARDS - stats.playsToday);

  const handleComplete = (payload: MiniGameRewardPayload) => {
    onClaimReward(payload);
    if (!payload.rewarded) {
      setLastRewardBanner(
        `Entraînement terminé (Score ${payload.score}) — quota de récompenses du jour atteint.`
      );
      return;
    }
    const parts: string[] = [`+${payload.gold} Or`];
    if (payload.masteryXp) parts.push(`+${payload.masteryXp} XP Maîtrise`);
    if (payload.consumableId) parts.push('+1 Potion de Soin');
    if (payload.chestRarity) parts.push(`+1 ${CHEST_TIERS[payload.chestRarity].name} !`);
    setLastRewardBanner(`Gagné : ${parts.join(' · ')}`);
  };

  const games = [
    {
      id: 'anvil' as const,
      title: 'Enclume',
      desc: 'Cinq frappes en rythme sur le fer chauffé à blanc.',
      loot: 'Or, XP de maîtrise, coffre vert ou bleu',
      best: stats.bestAnvilScore,
      Icon: Hammer,
      color: '#E8B54A',
    },
    {
      id: 'targets' as const,
      title: 'Cibles',
      desc: 'Touchez les cibles dorées en 18 s, évitez les crânes.',
      loot: 'Or, coffre bleu ou violet sur un haut score',
      best: stats.bestTargetScore,
      Icon: Crosshair,
      color: '#38BDF8',
    },
    {
      id: 'dice' as const,
      title: 'Dés',
      desc: 'Stop ou encore aux trois dés : encaissez avant le double 1.',
      loot: 'Or, potion, coffre sur un coup de maître',
      best: stats.bestDiceScore,
      Icon: Dices,
      color: '#C084FC',
    },
  ];
  const current = games.find((g) => g.id === activeGame)!;

  return (
    <Screen testId="minigames-view">
      <ScreenHeader
        title="Taverne"
        subtitle={
          <>
            Parties récompensées aujourd’hui :{' '}
            <span className={`font-mono-num font-semibold ${remainingRewards > 0 ? 'text-[#4CC38A]' : 'text-[#E2553B]'}`}>
              {remainingRewards}/{MAX_DAILY_MINIGAME_REWARDS}
            </span>
          </>
        }
        right={<Gold value={brute.gold} />}
      />

      <div className="grid grid-cols-3 gap-2 shrink-0">
        {games.map((g) => {
          const active = activeGame === g.id;
          return (
            <button
              key={g.id}
              type="button"
              data-testid={`minigame-tab-${g.id}`}
              onClick={() => {
                soundEngine.playClick();
                setActiveGame(g.id);
              }}
              className={`rounded-xl px-3 py-2.5 border text-left cursor-pointer flex flex-col sm:flex-row items-center gap-1 sm:gap-2.5 min-w-0 ${
                active ? 'bg-[#2E2219] border-[#E8B54A]' : 'bg-[#211813] border-[#33261D] hover:border-[#5A4535]'
              }`}
            >
              <g.Icon className="w-5 h-5 shrink-0" style={{ color: g.color }} />
              <span className="min-w-0 text-center sm:text-left">
                <span className="block text-[13px] font-semibold text-[#F3E9D8] break-words leading-snug">{g.title}</span>
                <span className="hidden sm:block font-mono-num text-[11px] text-[#8A765F] break-words leading-snug">
                  {g.best > 0 ? `Record ${g.best}` : 'Aucun record'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {lastRewardBanner && (
        <div
          role="status"
          data-testid="minigame-reward-banner"
          className="rounded-xl bg-[#4CC38A]/10 border border-[#4CC38A]/50 px-3 py-2 text-[13px] text-[#BBF7D0] flex items-center gap-2 shrink-0 toast-in"
        >
          <Trophy className="w-4 h-4 text-[#E8B54A] shrink-0" />
          <span>{lastRewardBanner}</span>
        </div>
      )}

      <section className="theme-dark rounded-xl bg-[#211813] border border-[#33261D] p-4 sm:p-6 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
          <p className="text-[13px] text-[#C9B59C]">{current.desc}</p>
          <p className="text-[11px] text-[#8A765F]">Gains : {current.loot}</p>
        </div>
        {activeGame === 'anvil' && (
          <AnvilMiniGame level={brute.level} rewarded={remainingRewards > 0} onFinish={handleComplete} />
        )}
        {activeGame === 'targets' && (
          <TargetGalleryMiniGame level={brute.level} rewarded={remainingRewards > 0} onFinish={handleComplete} />
        )}
        {activeGame === 'dice' && (
          <GladiatorDiceMiniGame level={brute.level} rewarded={remainingRewards > 0} onFinish={handleComplete} />
        )}
      </section>
    </Screen>
  );
};

// =============================================================================
// MINI-GAME 1: L'ENCLUME DU FORGERON (Timing Forge Rhythm)
// =============================================================================
const ANVIL_ROUNDS = 5;

const AnvilMiniGame: React.FC<{
  level: number;
  rewarded: boolean;
  onFinish: (payload: MiniGameRewardPayload) => void;
}> = ({ level, rewarded, onFinish }) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [cursor, setCursor] = useState(0.5);
  const [lastHitLabel, setLastHitLabel] = useState<string | null>(null);
  const [sweetCenter, setSweetCenter] = useState(0.5);

  const cursorRef = useRef(0.5);
  const dirRef = useRef(1);
  const rafRef = useRef(0);

  useEffect(() => {
    if (phase !== 'playing') return;
    let last = performance.now();
    const speed = 1.05 + round * 0.24;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = cursorRef.current + dirRef.current * speed * dt;
      if (next >= 1) {
        next = 1;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursor(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, round]);

  const startGame = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    cursorRef.current = 0.08;
    dirRef.current = 1;
    setCursor(0.08);
    setRound(0);
    setScore(0);
    setSweetCenter(0.5);
    setLastHitLabel(null);
    setPhase('playing');
  };

  const handleStrike = () => {
    if (phase !== 'playing') return;
    const dist = Math.abs(cursorRef.current - sweetCenter);
    let pts = 20;
    let quality: 'perfect' | 'good' | 'miss' = 'miss';
    let label = 'À côté (+20)';
    if (dist <= 0.065) {
      pts = 100;
      quality = 'perfect';
      label = 'FORGE PARFAITE ! (+100)';
    } else if (dist <= 0.17) {
      pts = 65;
      quality = 'good';
      label = 'Bon coup (+65)';
    }
    soundEngine.playAnvilStrike(quality === 'perfect');
    const nextScore = score + pts;
    setScore(nextScore);
    setLastHitLabel(label);

    if (round + 1 >= ANVIL_ROUNDS) {
      setPhase('done');
      const gold = Math.round((32 + level * 4) * (0.6 + nextScore / 420));
      const masteryXp = Math.round(14 + nextScore / 14);
      const chestRarity: Rarity | undefined =
        nextScore >= 440 ? 'rare' : nextScore >= 350 ? 'peu_commun' : nextScore >= 240 ? 'commun' : undefined;
      onFinish({
        game: 'anvil',
        score: nextScore,
        gold,
        masteryXp,
        chestRarity,
        rewarded,
      });
    } else {
      setRound((r) => r + 1);
      setSweetCenter(0.28 + Math.random() * 0.44);
    }
  };

  const goldZoneLeft = Math.max(0, (sweetCenter - 0.065) * 100);
  const goldZoneW = 13;
  const goodZoneLeft = Math.max(0, (sweetCenter - 0.17) * 100);
  const goodZoneW = 34;

  return (
    <div className="space-y-4 max-w-xl mx-auto text-center" data-testid="minigame-anvil">
      <div className="flex items-center justify-between text-xs font-bold text-[#E6C79C]">
        <span className="flex items-center gap-1.5">
          <Hammer className="w-4 h-4 text-[#FACC15]" />
          <span>
            Frappe {Math.min(round + 1, ANVIL_ROUNDS)} / {ANVIL_ROUNDS}
          </span>
        </span>
        <span className="font-mono-num text-sm font-extrabold text-[#FACC15]">Score : {score}</span>
      </div>

      {/* Forge Bar */}
      <div className="rounded-2xl bg-[#140D09] border border-[#4A372B] p-5 space-y-4">
        <div className="flex items-center justify-center gap-2 text-sm font-display font-extrabold text-[#FAF1E2]">
          <Flame className="w-5 h-5 text-[#FB923C]" />
          <span>
            {phase === 'ready'
              ? 'Frappez quand le curseur entre dans la zone dorée !'
              : phase === 'done'
              ? `Lame forgée ! Score final : ${score} / 500`
              : lastHitLabel ?? 'Visez le cœur incandescent !'}
          </span>
        </div>

        <div className="relative h-12 rounded-xl bg-[#261B15] border border-[#5C4435] overflow-hidden">
          {/* Good green zone */}
          <div
            className="absolute top-0 bottom-0 bg-[#16A34A]/45 border-x border-[#4ADE80]/60"
            style={{ left: `${goodZoneLeft}%`, width: `${goodZoneW}%` }}
          />
          {/* Perfect gold zone */}
          <div
            className="absolute top-0 bottom-0 bg-[#FACC15]/70 border-x-2 border-[#FEF08A]"
            style={{ left: `${goldZoneLeft}%`, width: `${goldZoneW}%` }}
          />
          {/* Moving hammer needle */}
          <div
            className="absolute top-0 bottom-0 w-2.5 -ml-1.25 bg-[#FFF8EE] border-x-2 border-[#120C09] shadow-[0_0_12px_#FACC15]"
            style={{ left: `${cursor * 100}%` }}
          />
        </div>

        <p className="text-[11px] text-[#CBB599]">
          Score ≥ 240 = Coffre de Fer · Score ≥ 350 = Coffre Vert · Score ≥ 440 = Coffre Bleu !
        </p>
      </div>

      {phase === 'playing' ? (
        <button
          type="button"
          data-testid="anvil-strike-btn"
          onClick={handleStrike}
          className="comic-btn w-full min-h-[54px] rounded-xl bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] font-display text-lg font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Hammer className="w-5 h-5" />
          <span>FRAPPER L’ENCLUME !</span>
        </button>
      ) : (
        <button
          type="button"
          data-testid="anvil-start-btn"
          onClick={startGame}
          className="comic-btn w-full min-h-[52px] rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          {phase === 'done' ? <RotateCcw className="w-5 h-5" /> : <Hammer className="w-5 h-5" />}
          <span>{phase === 'done' ? 'Rejouer à l’Enclume' : 'Allumer la Forge'}</span>
        </button>
      )}
    </div>
  );
};

// =============================================================================
// MINI-GAME 2: TIR SUR CIBLES D'ARÈNE (18s Arcade Gallery)
// =============================================================================
interface ArenaTarget {
  id: number;
  x: number;
  y: number;
  kind: 'normal' | 'gold' | 'bomb';
  expiresAt: number;
}

const TARGET_DURATION_SEC = 18;

const TargetGalleryMiniGame: React.FC<{
  level: number;
  rewarded: boolean;
  onFinish: (payload: MiniGameRewardPayload) => void;
}> = ({ level, rewarded, onFinish }) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(TARGET_DURATION_SEC);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [targets, setTargets] = useState<ArenaTarget[]>([]);

  const scoreRef = useRef(0);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (phase !== 'playing') return;
    const endTime = performance.now() + TARGET_DURATION_SEC * 1000;

    const spawnTarget = () => {
      const r = Math.random();
      const kind: ArenaTarget['kind'] = r < 0.2 ? 'gold' : r < 0.36 ? 'bomb' : 'normal';
      const lifespan = kind === 'gold' ? 1450 : 1950;
      const t: ArenaTarget = {
        id: nextIdRef.current++,
        x: 10 + Math.random() * 80,
        y: 15 + Math.random() * 70,
        kind,
        expiresAt: performance.now() + lifespan,
      };
      setTargets((prev) => [...prev.filter((item) => item.expiresAt > performance.now()), t].slice(-6));
    };

    spawnTarget();
    spawnTarget();

    const spawnTimer = window.setInterval(spawnTarget, 620);
    const tickTimer = window.setInterval(() => {
      const now = performance.now();
      const rem = Math.max(0, (endTime - now) / 1000);
      setTimeLeft(Math.ceil(rem));
      setTargets((prev) => prev.filter((item) => item.expiresAt > now));
      if (rem <= 0) {
        window.clearInterval(spawnTimer);
        window.clearInterval(tickTimer);
        setPhase('done');
        const finalScore = Math.max(0, scoreRef.current);
        const gold = Math.round((30 + level * 4) * (0.55 + finalScore / 220));
        const chestRarity: Rarity | undefined =
          finalScore >= 240 ? 'epique' : finalScore >= 165 ? 'rare' : finalScore >= 100 ? 'peu_commun' : undefined;
        onFinish({
          game: 'targets',
          score: finalScore,
          gold,
          chestRarity,
          rewarded,
        });
      }
    }, 120);

    return () => {
      window.clearInterval(spawnTimer);
      window.clearInterval(tickTimer);
    };
  }, [phase, level, rewarded, onFinish]);

  const startGame = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setTargets([]);
    setTimeLeft(TARGET_DURATION_SEC);
    setPhase('playing');
  };

  const hitTarget = (target: ArenaTarget) => {
    if (phase !== 'playing') return;
    setTargets((prev) => prev.filter((t) => t.id !== target.id));
    if (target.kind === 'bomb') {
      soundEngine.playAnvilStrike(false);
      scoreRef.current = Math.max(0, scoreRef.current - 25);
      setScore(scoreRef.current);
      setCombo(0);
      return;
    }
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    const basePts = target.kind === 'gold' ? 35 : 15;
    const bonus = Math.min(20, Math.floor(nextCombo / 3) * 5);
    scoreRef.current += basePts + bonus;
    setScore(scoreRef.current);
    soundEngine.playTargetHit(target.kind === 'gold');
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto" data-testid="minigame-targets">
      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#E6C79C]">
        <span className="font-mono-num">Temps : {timeLeft}s</span>
        <span className="font-mono-num text-[#38BDF8]">Combo ×{combo}</span>
        <span className="font-mono-num text-[#FACC15] font-extrabold">Score : {score}</span>
      </div>

      <div className="relative h-64 sm:h-72 rounded-2xl bg-[#160F0C] border border-[#4A372B] overflow-hidden select-none">
        {/* Subtle bullseye backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, #E6A229 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {phase === 'playing' ? (
          targets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => hitTarget(t)}
              style={{ left: `${t.x}%`, top: `${t.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border flex items-center justify-center font-display font-extrabold cursor-pointer transition-transform active:scale-90 ${
                t.kind === 'gold'
                  ? 'w-12 h-12 bg-[#FACC15] border-[#FFF8EE] text-[#1E130D] shadow-[0_0_18px_#FACC15]'
                  : t.kind === 'bomb'
                  ? 'w-12 h-12 bg-[#991B1B] border-[#FCA5A5] text-white'
                  : 'w-14 h-14 bg-[#D94126] border-[#FAF1E2] text-white'
              }`}
            >
              {t.kind === 'gold' ? '★' : t.kind === 'bomb' ? '✕' : '◎'}
            </button>
          ))
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center gap-3">
            <Crosshair className="w-10 h-10 text-[#38BDF8]" />
            <p className="font-display text-lg font-extrabold text-[#FAF1E2]">
              {phase === 'done'
                ? `Temps écoulé ! Score : ${score} pts`
                : 'Tirez sur les cibles rouges (◎) et dorées (★) ! Évitez les pièges (✕).'}
            </p>
            <p className="text-xs text-[#CBB599]">
              100+ pts = Coffre Vert · 165+ pts = Coffre Bleu · 240+ pts = Coffre Épique !
            </p>
            <button
              type="button"
              data-testid="targets-start-btn"
              onClick={startGame}
              className="comic-btn min-h-[46px] px-6 rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-sm font-extrabold cursor-pointer"
            >
              {phase === 'done' ? 'Rejouer au Tir' : 'Lancer la Salve (18s)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// MINI-GAME 3: DÉS DU GLADIATEUR (Push-Your-Luck 3-Dice Tavern Game)
// =============================================================================
const GladiatorDiceMiniGame: React.FC<{
  level: number;
  rewarded: boolean;
  onFinish: (payload: MiniGameRewardPayload) => void;
}> = ({ level, rewarded, onFinish }) => {
  const [dice, setDice] = useState<[number, number, number]>([6, 4, 5]);
  const [pot, setPot] = useState(0);
  const [rolls, setRolls] = useState(0);
  const [status, setStatus] = useState<'ready' | 'rolling' | 'busted' | 'banked'>('ready');
  const [message, setMessage] = useState('Lancez les 3 dés ! Un brelan double le pot, mais deux 1 font tout perdre.');

  const projectedGold = useMemo(
    () => Math.round((24 + level * 3) + pot * 2.2),
    [level, pot]
  );

  const handleRoll = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const d3 = 1 + Math.floor(Math.random() * 6);
    setDice([d1, d2, d3]);
    const nextRolls = rolls + 1;
    setRolls(nextRolls);

    const ones = [d1, d2, d3].filter((d) => d === 1).length;
    if (ones >= 2) {
      soundEngine.playAnvilStrike(false);
      setPot(0);
      setStatus('busted');
      setMessage('Double 1 ! La taverne rafle la mise… petit lot de consolation offert.');
      onFinish({
        game: 'dice',
        score: 0,
        gold: 18 + level * 2,
        rewarded,
      });
      return;
    }

    const isTriple = d1 === d2 && d2 === d3;
    const gain = isTriple ? (d1 + d2 + d3) * 2 : d1 + d2 + d3;
    const nextPot = pot + gain;
    setPot(nextPot);
    setStatus('rolling');
    soundEngine.playTargetHit(isTriple);
    setMessage(
      isTriple
        ? `BRELAN DE ${d1} ! +${gain} points ! Encaissez ou tentez le tout pour le tout !`
        : `+${gain} points (Pot : ${nextPot}). Encore un lancer ou on encaisse ?`
    );
  };

  const handleBank = () => {
    if (status !== 'rolling' || pot <= 0) return;
    soundEngine.playVictory();
    setStatus('banked');
    const chestRarity: Rarity | undefined =
      pot >= 52 ? 'epique' : pot >= 36 ? 'rare' : pot >= 24 ? 'peu_commun' : undefined;
    const consumableId: ConsumableId | undefined = pot >= 18 ? 'potion_soin' : undefined;
    setMessage(`Encaissé ! Pot de ${pot} points converti en Or et trésors.`);
    onFinish({
      game: 'dice',
      score: pot,
      gold: projectedGold,
      chestRarity,
      consumableId,
      rewarded,
    });
  };

  const handleReset = () => {
    soundEngine.playClick();
    setPot(0);
    setRolls(0);
    setStatus('ready');
    setMessage('Nouvelle manche ! Lancez les 3 dés de la Taverne.');
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto text-center" data-testid="minigame-dice">
      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#E6C79C]">
        <span>Lancers : {rolls}</span>
        <span className="font-mono-num text-[#FACC15] font-extrabold">
          Pot : {pot} pts ({projectedGold} Or)
        </span>
      </div>

      <div className="rounded-2xl bg-[#140D09] border border-[#4A372B] p-5 space-y-4">
        <div className="flex items-center justify-center gap-4">
          {dice.map((val, idx) => (
            <div
              key={idx}
              className={`w-16 h-16 rounded-2xl border flex items-center justify-center font-display text-3xl font-extrabold ${
                val === 1
                  ? 'bg-[#3A1616] border-[#F87171] text-[#FCA5A5]'
                  : 'bg-[#FAF1E2] border-[#1E130D] text-[#1E130D]'
              }`}
            >
              {val}
            </div>
          ))}
        </div>

        <p className="text-xs sm:text-sm font-bold text-[#FAF1E2]">{message}</p>
        <p className="text-[11px] text-[#CBB599]">
          18+ pts = Potion · 24+ = Coffre Vert · 36+ = Coffre Bleu · 52+ = Coffre Épique !
        </p>
      </div>

      {status === 'busted' || status === 'banked' ? (
        <button
          type="button"
          data-testid="dice-reset-btn"
          onClick={handleReset}
          className="comic-btn w-full min-h-[50px] rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Nouvelle Partie de Dés</span>
        </button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="dice-roll-btn"
            onClick={handleRoll}
            className="comic-btn min-h-[52px] rounded-xl bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Dices className="w-5 h-5" />
            <span>{status === 'ready' ? 'Lancer les 3 Dés' : 'Relancer (Risqué !)'}</span>
          </button>
          <button
            type="button"
            disabled={status !== 'rolling'}
            data-testid="dice-bank-btn"
            onClick={handleBank}
            className={`comic-btn min-h-[52px] rounded-xl font-display text-base font-extrabold flex items-center justify-center gap-2 ${
              status === 'rolling'
                ? 'bg-[#16A34A] hover:bg-[#22C55E] text-white cursor-pointer'
                : 'bg-[#261B15] text-[#7A624B] cursor-not-allowed'
            }`}
          >
            <Award className="w-5 h-5" />
            <span>Encaisser ({projectedGold} Or)</span>
          </button>
        </div>
      )}
    </div>
  );
};
