import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Coins,
  Crown,
  Eye,
  FlaskConical,
  Hammer,
  Sparkles,
} from 'lucide-react';
import { GEAR } from '../game/catalog';
import { RARITY_META } from '../game/balance';
import { CHEST_TIERS } from '../game/dailyChest';
import { soundEngine } from '../game/soundEngine';
import { ChestReward, Rarity } from '../game/types';
import { GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { screenDpr } from '../game/renderQuality';

interface ChestModalProps {
  title: string;
  subtitle: string;
  isMythic?: boolean;
  chestRarity?: Rarity;
  upgradedFrom?: Rarity;
  rewards: ChestReward[];
  onClose: () => void;
}

type ChestPhase = 'charging' | 'upgrading' | 'burst' | 'revealed';

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

export const ChestModal: React.FC<ChestModalProps> = ({
  title,
  subtitle,
  isMythic = false,
  chestRarity,
  upgradedFrom,
  rewards,
  onClose,
}) => {
  const finalRarity: Rarity = chestRarity ?? (isMythic ? 'legendaire' : 'rare');
  const [displayRarity, setDisplayRarity] = useState<Rarity>(upgradedFrom ?? finalRarity);
  const [crackStep, setCrackStep] = useState(0); // 0..3 interactive taps
  const [phase, setPhase] = useState<ChestPhase>('charging');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const timersRef = useRef<number[]>([]);
  const tierRef = useRef(CHEST_TIERS[displayRarity]);
  tierRef.current = CHEST_TIERS[displayRarity];
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const crackRef = useRef(crackStep);
  crackRef.current = crackStep;

  const tier = CHEST_TIERS[displayRarity];
  // Tant que la surprise n’a pas eu lieu, rien ne trahit la vraie rareté.
  const hidingUpgrade = !!upgradedFrom && displayRarity !== finalRarity;

  const spawnBurst = (count: number, hex: string, glowHex: string, power = 1) => {
    const canvas = canvasRef.current;
    const cx = (canvas?.clientWidth || 440) * 0.5;
    const cy = (canvas?.clientHeight || 280) * 0.52;
    const palette = [hex, glowHex, '#FFF8EE', '#FACC15'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (95 + Math.random() * 230) * power;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65 * power,
        size: 3.5 + Math.random() * 5.5,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.65 + Math.random() * 0.65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
      });
    }
  };

  // Canvas2D ambient god-rays + explosion particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const resize = () => {
      const w = Math.max(260, canvas.clientWidth || 440);
      const h = Math.max(220, canvas.clientHeight || 360);
      const dpr = screenDpr();
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 360;
      ctx.clearRect(0, 0, w, h);

      const curTier = tierRef.current;
      const curPhase = phaseRef.current;
      const curCrack = crackRef.current;
      const cx = w * 0.5;
      const cy = curPhase === 'revealed' ? h * 0.25 : h * 0.5;

      // Radial aura glow
      const intensity =
        curPhase === 'burst' || curPhase === 'upgrading'
          ? 0.55
          : curPhase === 'revealed'
          ? 0.26
          : 0.18 + curCrack * 0.1;
      const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.6);
      rad.addColorStop(0, `${curTier.glowHex}${Math.round(intensity * 255).toString(16).padStart(2, '0')}`);
      rad.addColorStop(0.55, `${curTier.hex}22`);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      // Rotating god-rays
      const rayCount = curPhase === 'burst' || curPhase === 'upgrading' ? 14 : 8;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (curPhase === 'burst' ? 1.1 : 0.28 + curCrack * 0.2));
      for (let i = 0; i < rayCount; i++) {
        const a = (i / rayCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, Math.max(w, h) * 0.72, a, a + 0.16);
        ctx.closePath();
        ctx.fillStyle = curPhase === 'burst' ? `${curTier.glowHex}3A` : `${curTier.hex}18`;
        ctx.fill();
      }
      ctx.restore();

      // Update & draw particles
      const alive: BurstParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.85);
        ctx.restore();
        alive.push(p);
      }
      particlesRef.current = alive;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerFinalBurst = () => {
    const finalTier = CHEST_TIERS[finalRarity];
    if (upgradedFrom && upgradedFrom !== finalRarity) {
      setPhase('upgrading');
      soundEngine.playChestUpgrade();
      spawnBurst(38, finalTier.hex, finalTier.glowHex, 1.15);

      const t1 = window.setTimeout(() => {
        setDisplayRarity(finalRarity);
        spawnBurst(56, finalTier.hex, finalTier.glowHex, 1.45);
        soundEngine.playChestBurst();
        setPhase('burst');
      }, 680);

      const t2 = window.setTimeout(() => {
        setPhase('revealed');
      }, 1250);
      timersRef.current.push(t1, t2);
    } else {
      soundEngine.playChestBurst();
      spawnBurst(64, finalTier.hex, finalTier.glowHex, 1.35);
      setPhase('burst');
      const t1 = window.setTimeout(() => {
        setPhase('revealed');
      }, 620);
      timersRef.current.push(t1);
    }
  };

  const handleTapChest = () => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    const nextStep = crackStep + 1;
    setCrackStep(nextStep);
    soundEngine.playChestCrack(nextStep);
    spawnBurst(14 + nextStep * 6, tier.hex, tier.glowHex, 0.72 + nextStep * 0.18);

    if (nextStep >= 3) {
      triggerFinalBurst();
    }
  };

  const handleInstantOpen = () => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    setCrackStep(3);
    triggerFinalBurst();
  };

  const handleFlipCard = (rewardId: string) => {
    if (flippedIds[rewardId]) return;
    soundEngine.playCardFlip();
    const r = rewards.find((item) => item.id === rewardId);
    const meta = r ? RARITY_META[r.rarity] : RARITY_META[finalRarity];
    spawnBurst(16, meta.hex, '#FFF8EE', 0.75);
    setFlippedIds((prev) => ({ ...prev, [rewardId]: true }));
  };

  const handleRevealAll = () => {
    rewards.forEach((r, idx) => {
      if (!flippedIds[r.id]) {
        const t = window.setTimeout(() => {
          soundEngine.playCardFlip();
          setFlippedIds((prev) => ({ ...prev, [r.id]: true }));
        }, idx * 110);
        timersRef.current.push(t);
      }
    });
  };

  const allFlipped = rewards.every((r) => flippedIds[r.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="chest-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 px-3 py-4 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="relative w-full max-w-xl rounded-2xl border p-5 sm:p-6 overflow-hidden bg-[#1D1410]"
        style={{ borderColor: tier.hex }}
      >
        {/* Canvas2D God-Rays & Particle Engine */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />

        {/* Burst / Upgrade Flash Veil */}
        <AnimatePresence>
          {(phase === 'burst' || phase === 'upgrading') && (
            <motion.div
              key={phase}
              aria-hidden="true"
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="pointer-events-none absolute inset-0 z-20"
              style={{ backgroundColor: tier.glowHex }}
            />
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="relative z-10 text-center space-y-1">
          <div
            className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
            style={{ color: tier.glowHex }}
          >
            {displayRarity === 'legendaire' || isMythic ? (
              <Crown className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {upgradedFrom && displayRarity === finalRarity
                ? `AMÉLIORATION SURPRISE ! ${RARITY_META[upgradedFrom].label} → ${RARITY_META[finalRarity].label}`
                : `${tier.name} · ${RARITY_META[displayRarity].label}`}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FAF1E2]">
            {hidingUpgrade ? tier.name : title}
          </h2>
          <p className="text-xs sm:text-sm text-[#D6C2A5]">{hidingUpgrade ? 'Un coffre ordinaire… en apparence.' : subtitle}</p>
        </div>

        {phase !== 'revealed' ? (
          <div className="relative z-10 my-6 flex flex-col items-center gap-4">
            {/* Interactive 3-Tap Chest */}
            <button
              type="button"
              onClick={handleTapChest}
              disabled={phase !== 'charging'}
              data-testid="chest-open-trigger"
              className="group relative flex flex-col items-center justify-center cursor-pointer focus:outline-none disabled:cursor-default"
            >
              {/* Expanding energy pulse ring */}
              {(crackStep > 0 || phase !== 'charging') && (
                <motion.div
                  key={`${crackStep}-${phase}`}
                  aria-hidden="true"
                  initial={{ scale: 0.78, opacity: 0.95 }}
                  animate={{ scale: 1.95, opacity: 0 }}
                  transition={{ duration: 0.55 }}
                  className="pointer-events-none absolute w-40 h-40 rounded-full border-4"
                  style={{ borderColor: tier.glowHex }}
                />
              )}

              <motion.div
                key={`chest-anim-${crackStep}-${phase}`}
                animate={
                  phase === 'upgrading'
                    ? {
                        rotate: [0, -16, 16, -14, 14, 0],
                        scale: [1.1, 1.32, 1.18, 1.38],
                        y: [-6, -16, -8],
                      }
                    : phase === 'burst'
                    ? { scale: [1.22, 1.42, 0.92], y: -16 }
                    : crackStep === 0
                    ? { y: [0, -6, 0], rotate: [0, -1.8, 1.8, 0] }
                    : {
                        rotate: [0, -10 - crackStep * 3, 10 + crackStep * 3, -6, 6, 0],
                        scale: [1 + crackStep * 0.04, 1.14 + crackStep * 0.05, 1 + crackStep * 0.05],
                        y: [0, -10, 0],
                      }
                }
                transition={
                  crackStep === 0 && phase === 'charging'
                    ? { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.45, ease: 'easeOut' }
                }
                className="w-44 h-44 rounded-3xl border flex items-center justify-center"
                style={{
                  background: `linear-gradient(180deg, ${tier.woodLight}, ${tier.woodDark})`,
                  borderColor: tier.hex,
                  boxShadow: `0 0 ${24 + crackStep * 14}px ${tier.hex}88`,
                }}
              >
                <ColoredChestSvg
                  woodDark={tier.woodDark}
                  woodLight={tier.woodLight}
                  metalHex={tier.metalHex}
                  glowHex={tier.glowHex}
                  cracks={crackStep}
                  open={phase === 'burst'}
                />
              </motion.div>

              {/* 3 Crack-Charge Pips */}
              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className="h-2.5 w-9 rounded-full border border-[#120B08] transition-all"
                    style={{
                      backgroundColor: crackStep >= step ? tier.glowHex : '#2D2018',
                      boxShadow: crackStep >= step ? `0 0 10px ${tier.hex}` : 'none',
                    }}
                  />
                ))}
              </div>

              <span className="mt-2 text-xs font-extrabold" style={{ color: tier.glowHex }}>
                {phase === 'upgrading'
                  ? '✦ TRANSFORMATION DE RARETÉ ! ✦'
                  : phase === 'burst'
                  ? 'OUVERTURE EXPLOSIVE !'
                  : crackStep === 0
                  ? 'Frappez le coffre 3 fois pour briser le sceau !'
                  : `Sceau fissuré (${crackStep}/3) — Encore !`}
              </span>
            </button>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleTapChest}
                disabled={phase !== 'charging'}
                data-testid="chest-strike-btn"
                className="comic-btn min-h-[48px] rounded-xl font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#E8B54A', color: '#1E130D' }}
              >
                <Hammer className="w-5 h-5" />
                <span>Frapper ({crackStep}/3)</span>
              </button>
              <button
                type="button"
                onClick={handleInstantOpen}
                disabled={phase !== 'charging'}
                data-testid="chest-instant-open-btn"
                className="comic-btn min-h-[48px] rounded-xl bg-[#2E2016] hover:bg-[#3F2C1E] text-[#FAF1E2] font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-[#FACC15]" />
                <span>Ouvrir tout de suite</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-10 mt-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#E6C79C]">
              <span>Touchez chaque carte pour révéler votre butin !</span>
              {!allFlipped && (
                <button
                  type="button"
                  data-testid="chest-reveal-all-btn"
                  onClick={handleRevealAll}
                  className="inline-flex items-center gap-1 text-[#FACC15] hover:underline font-extrabold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Tout révéler</span>
                </button>
              )}
            </div>

            {/* Interactive Flip Cards */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              data-testid="chest-rewards-list"
            >
              {rewards.map((reward, idx) => {
                const rMeta = RARITY_META[reward.rarity];
                const isFlipped = Boolean(flippedIds[reward.id]);
                return (
                  <motion.button
                    key={reward.id}
                    type="button"
                    data-testid={`chest-card-${idx}`}
                    initial={{ opacity: 0, y: 22, scale: 0.88 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: idx * 0.1, type: 'spring', stiffness: 320, damping: 22 }}
                    onClick={() => handleFlipCard(reward.id)}
                    className={`rounded-xl border p-3 text-left transition-all min-h-[84px] flex items-center gap-3 cursor-pointer ${
                      isFlipped
                        ? `${rMeta.cardBg} ${rMeta.border}`
                        : 'bg-[#261B14] hover:bg-[#32231A]'
                    }`}
                    style={{
                      borderColor: rMeta.hex,
                      boxShadow: isFlipped
                        ? `0 0 16px ${rMeta.hex}44`
                        : `inset 0 0 18px ${rMeta.hex}33`,
                    }}
                  >
                    {!isFlipped ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                            style={{ backgroundColor: '#140E0B', borderColor: rMeta.hex }}
                          >
                            <Sparkles className="w-5 h-5" style={{ color: rMeta.hex }} />
                          </div>
                          <div>
                            <p
                              className="font-display text-sm font-extrabold"
                              style={{ color: rMeta.hex }}
                            >
                              Carte {rMeta.label}
                            </p>
                            <p className="text-[11px] text-[#D6C2A5]">Cliquer pour retourner</p>
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-extrabold text-[#FACC15]">?</span>
                      </div>
                    ) : (
                      <>
                        <div
                          className="w-11 h-11 rounded-xl bg-[#140E0B] border flex items-center justify-center shrink-0"
                          style={{ borderColor: rMeta.hex }}
                        >
                          <RewardIcon reward={reward} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1.5">
                            <h3 className="font-display text-xs sm:text-sm font-extrabold text-[#FAF1E2] truncate">
                              {reward.title}
                            </h3>
                            <span
                              className={`text-[10px] font-extrabold uppercase shrink-0 ${rMeta.darkText}`}
                            >
                              {rMeta.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#D6C2A5] mt-0.5 leading-snug line-clamp-2">
                            {reward.subtitle}
                          </p>
                        </div>
                      </>
                    )}
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              {!allFlipped && (
                <button
                  type="button"
                  onClick={handleRevealAll}
                  className="comic-btn flex-1 min-h-[48px] rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Tout révéler</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                data-testid="chest-collect-btn"
                className="comic-btn flex-1 min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#22C55E] text-white font-display text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-5 h-5" />
                <span>Récupérer le butin</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

const RewardIcon: React.FC<{ reward: ChestReward }> = ({ reward }) => {
  if (reward.gearId && GEAR[reward.gearId]) {
    const g = GEAR[reward.gearId];
    return <GearIconSvg slot={g.slot} gearId={g.id} size={26} />;
  }
  if (reward.weaponId) {
    return <WeaponIconSvg weaponId={reward.weaponId} size={26} />;
  }
  if (reward.kind === 'skill') {
    return <Sparkles className="w-5 h-5" style={{ color: reward.accentColor }} />;
  }
  if (reward.kind === 'upgrade_token') {
    return <Hammer className="w-5 h-5 text-[#FACC15]" />;
  }
  if (reward.kind === 'consumable') {
    return <FlaskConical className="w-5 h-5" style={{ color: reward.accentColor }} />;
  }
  return <Coins className="w-5 h-5 text-[#FACC15]" />;
};

const ColoredChestSvg: React.FC<{
  woodDark: string;
  woodLight: string;
  metalHex: string;
  glowHex: string;
  cracks: number;
  open: boolean;
}> = ({ woodDark, woodLight, metalHex, glowHex, cracks, open }) => (
  <svg width="112" height="112" viewBox="0 0 88 88" aria-hidden="true">
    {/* Backlight aura */}
    <circle cx="44" cy="46" r={open ? 41 : 32 + cracks * 2.5} fill={glowHex} opacity={open ? 0.44 : 0.16 + cracks * 0.08} />
    {/* Light beam pouring out */}
    {open && <polygon points="18,40 70,40 85,2 3,2" fill={glowHex} opacity="0.82" />}
    {/* Lid */}
    <g transform={open ? 'translate(0, -16) rotate(-18 14 36)' : undefined}>
      <path
        d="M12 36 Q15 15 44 15 Q73 15 76 36 Z"
        fill={woodLight}
        stroke="#120B08"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="23" y="16" width="8" height="20" fill={metalHex} stroke="#120B08" strokeWidth="2.5" />
      <rect x="57" y="16" width="8" height="20" fill={metalHex} stroke="#120B08" strokeWidth="2.5" />
      <rect x="11" y="31" width="66" height="6" fill={metalHex} stroke="#120B08" strokeWidth="2.5" />
    </g>
    {/* Glowing energy seam */}
    {(open || cracks >= 2) && (
      <rect x="15" y="34" width="58" height={open ? 9 : 4} rx="2" fill={glowHex} />
    )}
    {/* Body */}
    <rect x="12" y="37" width="64" height="36" rx="6" fill={woodDark} stroke="#120B08" strokeWidth="3.5" />
    <rect x="23" y="37" width="8" height="35" fill={metalHex} stroke="#120B08" strokeWidth="2.5" />
    <rect x="57" y="37" width="8" height="35" fill={metalHex} stroke="#120B08" strokeWidth="2.5" />
    {/* Glowing energy cracks spreading with taps */}
    {!open && cracks >= 1 && (
      <path d="M44 42 L34 52 L39 62" fill="none" stroke={glowHex} strokeWidth="2.6" strokeLinecap="round" />
    )}
    {!open && cracks >= 2 && (
      <path d="M44 42 L55 50 L50 65 M29 24 L37 31" fill="none" stroke={glowHex} strokeWidth="2.8" strokeLinecap="round" />
    )}
    {/* Center crest lock */}
    {!open && (
      <>
        <polygon
          points="44,29 53,40 44,51 35,40"
          fill={cracks > 0 ? '#FFF8EE' : glowHex}
          stroke="#120B08"
          strokeWidth="2.5"
        />
        <circle cx="44" cy="40" r="3" fill="#120B08" />
      </>
    )}
  </svg>
);
