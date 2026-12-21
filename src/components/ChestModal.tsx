import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Coins,
  Crown,
  Eye,
  FlaskConical,
  Gift,
  Hammer,
  Sparkles,
  Star,
} from 'lucide-react';
import { GEAR } from '../game/catalog';
import { getWeaponQualityInfo, RARITY_META } from '../game/balance';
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
  pityTriggered?: boolean;
  rewards: ChestReward[];
  nextCount?: number;
  nextLabel?: string;
  onOpenNext?: () => void;
  onClose: () => void;
}

type ChestPhase = 'dropping' | 'charging' | 'upgrading' | 'burst' | 'revealed';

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
  kind: 'spark' | 'star' | 'confetti';
  gravity: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface ImplodeStreak {
  angle: number;
  dist: number;
  speed: number;
  length: number;
  color: string;
}

const RARITY_ORDER: Record<Rarity, number> = {
  commun: 0,
  peu_commun: 1,
  rare: 2,
  epique: 3,
  legendaire: 4,
};

function drawStar4(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const a = (i * Math.PI) / 4;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export const ChestModal: React.FC<ChestModalProps> = ({
  title,
  subtitle,
  isMythic = false,
  chestRarity,
  upgradedFrom,
  pityTriggered = false,
  rewards,
  nextCount = 0,
  nextLabel,
  onOpenNext,
  onClose,
}) => {
  const finalRarity: Rarity = chestRarity ?? (isMythic ? 'legendaire' : 'rare');
  const [displayRarity, setDisplayRarity] = useState<Rarity>(upgradedFrom ?? finalRarity);
  const [crackStep, setCrackStep] = useState(0); // 0..3 interactive strikes
  const [phase, setPhase] = useState<ChestPhase>('dropping');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [shakeSeq, setShakeSeq] = useState(0);
  const [shakePower, setShakePower] = useState<'light' | 'medium' | 'heavy'>('light');
  const [flashColor, setFlashColor] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const motesRef = useRef<AmbientMote[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const streaksRef = useRef<ImplodeStreak[]>([]);
  const timersRef = useRef<number[]>([]);

  const tier = CHEST_TIERS[displayRarity];
  const tierRef = useRef(tier);
  tierRef.current = tier;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const crackRef = useRef(crackStep);
  crackRef.current = crackStep;

  const hidingUpgrade = Boolean(upgradedFrom && displayRarity !== finalRarity);

  const triggerShake = useCallback((power: 'light' | 'medium' | 'heavy') => {
    setShakePower(power);
    setShakeSeq((n) => n + 1);
  }, []);

  const triggerFlash = useCallback((color: string, durationMs = 340) => {
    setFlashColor(color);
    const id = window.setTimeout(() => setFlashColor(null), durationMs);
    timersRef.current.push(id);
  }, []);

  const spawnShockRing = useCallback((color: string, maxR = 200, lineWidth = 5, yRatio = 0.52) => {
    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 440;
    const h = canvas?.clientHeight || 380;
    ringsRef.current.push({
      x: w * 0.5,
      y: h * yRatio,
      r: 18,
      maxR,
      color,
      life: 0,
      maxLife: 0.52,
      lineWidth,
    });
  }, []);

  const spawnBurst = useCallback(
    (
      count: number,
      hex: string,
      glowHex: string,
      power = 1,
      origin?: { xRatio?: number; yRatio?: number }
    ) => {
      const canvas = canvasRef.current;
      const w = canvas?.clientWidth || 440;
      const h = canvas?.clientHeight || 380;
      const cx = w * (origin?.xRatio ?? 0.5);
      const cy = h * (origin?.yRatio ?? 0.52);
      const palette = [hex, glowHex, '#FFF8EE', '#FACC15'];

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
        const spd = (90 + Math.random() * 270) * power;
        const roll = Math.random();
        const kind: BurstParticle['kind'] =
          roll < 0.45 ? 'spark' : roll < 0.78 ? 'star' : 'confetti';
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 26,
          y: cy + (Math.random() - 0.5) * 18,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 115 : 70) * power,
          size: kind === 'star' ? 5 + Math.random() * 6 : 3.5 + Math.random() * 5.5,
          color: palette[i % palette.length],
          life: 0,
          maxLife: (kind === 'confetti' ? 0.95 : 0.58) + Math.random() * 0.6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 13,
          kind,
          gravity: kind === 'spark' ? 210 : kind === 'star' ? 140 : 340,
        });
      }
    },
    []
  );

  const spawnImplodeStreaks = useCallback((hex: string, glowHex: string) => {
    const list: ImplodeStreak[] = [];
    for (let i = 0; i < 24; i++) {
      list.push({
        angle: (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25,
        dist: 170 + Math.random() * 140,
        speed: 310 + Math.random() * 210,
        length: 22 + Math.random() * 26,
        color: i % 2 === 0 ? glowHex : hex,
      });
    }
    streaksRef.current = list;
  }, []);

  // Dramatic drop-in entrance on mount
  useEffect(() => {
    const startTier = CHEST_TIERS[upgradedFrom ?? finalRarity];
    const tLand = window.setTimeout(() => {
      soundEngine.playChestDrop();
      triggerShake('light');
      spawnShockRing(startTier.glowHex, 150, 3.5, 0.56);
      spawnBurst(18, startTier.hex, startTier.glowHex, 0.7, { yRatio: 0.57 });
      setPhase('charging');
    }, 340);
    timersRef.current.push(tLand);
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [finalRarity, spawnBurst, spawnShockRing, triggerShake, upgradedFrom]);

  // Canvas2D Engine: ambient rising embers, dual god-rays, pillar of light, rings, streaks & particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const initMotes = (w: number, h: number) => {
      const motes: AmbientMote[] = [];
      for (let i = 0; i < 28; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vy: 18 + Math.random() * 34,
          vx: (Math.random() - 0.5) * 14,
          size: 1.4 + Math.random() * 2.8,
          alpha: 0.22 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
      motesRef.current = motes;
    };

    const resize = () => {
      const w = Math.max(260, canvas.clientWidth || 440);
      const h = Math.max(240, canvas.clientHeight || 380);
      const dpr = screenDpr();
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (motesRef.current.length === 0) initMotes(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 380;
      ctx.clearRect(0, 0, w, h);

      const curTier = tierRef.current;
      const curPhase = phaseRef.current;
      const curCrack = crackRef.current;
      const cx = w * 0.5;
      const cy = curPhase === 'revealed' ? h * 0.16 : h * 0.5;

      // 1. Volumetric radial aura glow
      const pulse = 0.05 * Math.sin(t * 3.8);
      const intensity =
        curPhase === 'burst'
          ? 0.72
          : curPhase === 'upgrading'
          ? 0.64
          : curPhase === 'revealed'
          ? 0.24
          : 0.2 + curCrack * 0.11 + pulse;
      const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.66);
      rad.addColorStop(
        0,
        `${curTier.glowHex}${Math.min(255, Math.round(intensity * 255))
          .toString(16)
          .padStart(2, '0')}`
      );
      rad.addColorStop(0.5, `${curTier.hex}24`);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      // 2. Dual counter-rotating god-rays
      const rayCount = curPhase === 'burst' || curPhase === 'upgrading' ? 16 : 10;
      const speedMult =
        curPhase === 'burst' ? 1.35 : curPhase === 'upgrading' ? 1.85 : 0.24 + curCrack * 0.24;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * speedMult);
      for (let i = 0; i < rayCount; i++) {
        const a = (i / rayCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, Math.max(w, h) * 0.78, a, a + 0.14);
        ctx.closePath();
        ctx.fillStyle =
          curPhase === 'burst' || curPhase === 'upgrading'
            ? `${curTier.glowHex}36`
            : `${curTier.hex}18`;
        ctx.fill();
      }
      ctx.restore();

      // Secondary slender highlight beams rotating counter-clockwise
      if (curPhase !== 'revealed') {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-t * (speedMult * 0.55));
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, Math.max(w, h) * 0.68, a, a + 0.055);
          ctx.closePath();
          ctx.fillStyle = `${curTier.glowHex}1E`;
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Blazing vertical light pillar during explosion burst
      if (curPhase === 'burst') {
        const pillarW = 148 + Math.sin(t * 30) * 14;
        const gradPillar = ctx.createLinearGradient(cx - pillarW * 0.5, 0, cx + pillarW * 0.5, 0);
        gradPillar.addColorStop(0, 'rgba(255,255,255,0)');
        gradPillar.addColorStop(0.25, `${curTier.hex}55`);
        gradPillar.addColorStop(0.5, `${curTier.glowHex}CC`);
        gradPillar.addColorStop(0.75, `${curTier.hex}55`);
        gradPillar.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradPillar;
        ctx.fillRect(cx - pillarW * 0.5, 0, pillarW, cy + 36);
      }

      // 4. Ambient rising embers/motes
      const moteBoost = curPhase === 'upgrading' || curPhase === 'burst' ? 3.2 : 1 + curCrack * 0.45;
      for (const m of motesRef.current) {
        m.y -= m.vy * moteBoost * dt;
        m.x += (m.vx + Math.sin(t * 2.1 + m.phase) * 12) * dt;
        if (m.y < -12) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        ctx.save();
        ctx.globalAlpha = m.alpha * (0.65 + 0.35 * Math.sin(t * 3 + m.phase));
        ctx.fillStyle = curTier.glowHex;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Imploding upgrade energy streaks
      if (streaksRef.current.length > 0) {
        const nextStreaks: ImplodeStreak[] = [];
        for (const s of streaksRef.current) {
          s.dist -= s.speed * dt;
          if (s.dist <= 10) continue;
          const x1 = cx + Math.cos(s.angle) * s.dist;
          const y1 = cy + Math.sin(s.angle) * s.dist;
          const x2 = cx + Math.cos(s.angle) * (s.dist + s.length);
          const y2 = cy + Math.sin(s.angle) * (s.dist + s.length);
          ctx.save();
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.globalAlpha = Math.min(1, s.dist / 120);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();
          nextStreaks.push(s);
        }
        streaksRef.current = nextStreaks;
      }

      // 6. Expanding shockwave rings
      if (ringsRef.current.length > 0) {
        const aliveRings: ShockRing[] = [];
        for (const ring of ringsRef.current) {
          ring.life += dt;
          if (ring.life >= ring.maxLife) continue;
          const p = ring.life / ring.maxLife;
          const eased = 1 - Math.pow(1 - p, 3);
          const radius = ring.r + (ring.maxR - ring.r) * eased;
          ctx.save();
          ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = Math.max(1, ring.lineWidth * (1 - p * 0.7));
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          aliveRings.push(ring);
        }
        ringsRef.current = aliveRings;
      }

      // 7. Sparks, 4-point stars & metallic confetti
      if (particlesRef.current.length > 0) {
        const alive: BurstParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life >= p.maxLife) continue;
          p.vy += p.gravity * dt;
          p.vx *= 0.992;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          const alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 1.4));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          if (p.kind === 'spark') {
            const ang = Math.atan2(p.vy, p.vx);
            const speed = Math.hypot(p.vx, p.vy);
            const len = Math.min(24, Math.max(6, speed * 0.045));
            ctx.translate(p.x, p.y);
            ctx.rotate(ang);
            ctx.fillRect(-len * 0.5, -p.size * 0.28, len, p.size * 0.55);
          } else if (p.kind === 'star') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            drawStar4(ctx, p.size);
          } else {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            const scaleY = Math.cos(p.rot * 2);
            ctx.scale(1, Math.max(0.22, Math.abs(scaleY)));
            ctx.fillRect(-p.size * 0.55, -p.size * 0.45, p.size * 1.1, p.size * 0.9);
          }
          ctx.restore();
          alive.push(p);
        }
        particlesRef.current = alive;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const triggerFinalBurst = useCallback(() => {
    const finalTier = CHEST_TIERS[finalRarity];
    if (upgradedFrom && upgradedFrom !== finalRarity) {
      setPhase('upgrading');
      soundEngine.playChestUpgrade();
      triggerShake('medium');
      spawnImplodeStreaks(finalTier.hex, finalTier.glowHex);
      spawnShockRing(finalTier.glowHex, 240, 5.5, 0.5);
      spawnBurst(36, finalTier.hex, finalTier.glowHex, 1.1);

      const t1 = window.setTimeout(() => {
        setDisplayRarity(finalRarity);
        triggerShake('heavy');
        triggerFlash(finalTier.glowHex, 420);
        spawnShockRing('#FFF8EE', 290, 7, 0.5);
        spawnShockRing(finalTier.glowHex, 210, 4.5, 0.5);
        spawnBurst(78, finalTier.hex, finalTier.glowHex, 1.55);
        soundEngine.playChestBurst(finalRarity);
        setPhase('burst');
      }, 760);

      const t2 = window.setTimeout(() => {
        setPhase('revealed');
      }, 1480);
      timersRef.current.push(t1, t2);
    } else {
      soundEngine.playChestBurst(finalRarity);
      triggerShake('heavy');
      triggerFlash(finalTier.glowHex, 380);
      spawnShockRing('#FFF8EE', 270, 6.5, 0.5);
      spawnShockRing(finalTier.hex, 195, 4, 0.5);
      spawnBurst(72, finalTier.hex, finalTier.glowHex, 1.45);
      setPhase('burst');
      const t1 = window.setTimeout(() => {
        setPhase('revealed');
      }, 760);
      timersRef.current.push(t1);
    }
  }, [finalRarity, spawnBurst, spawnImplodeStreaks, spawnShockRing, triggerFlash, triggerShake, upgradedFrom]);

  const handleTapChest = useCallback(() => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    const nextStep = crackStep + 1;
    setCrackStep(nextStep);
    soundEngine.playChestCrack(nextStep);
    triggerShake(nextStep >= 2 ? 'medium' : 'light');
    spawnShockRing(tier.glowHex, 130 + nextStep * 42, 3 + nextStep * 1.1, 0.52);
    spawnBurst(18 + nextStep * 8, tier.hex, tier.glowHex, 0.78 + nextStep * 0.22);

    if (nextStep >= 3) {
      triggerFinalBurst();
    }
  }, [crackStep, phase, spawnBurst, spawnShockRing, tier.glowHex, tier.hex, triggerFinalBurst, triggerShake]);

  const handleInstantOpen = useCallback(() => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    setCrackStep(3);
    triggerFinalBurst();
  }, [phase, triggerFinalBurst]);

  const handleFlipCard = useCallback(
    (rewardId: string, cardIdx: number) => {
      if (flippedIds[rewardId]) return;
      const r = rewards.find((item) => item.id === rewardId);
      const cardRarity = r?.rarity ?? finalRarity;
      const meta = RARITY_META[cardRarity];
      soundEngine.playCardFlip(cardRarity);
      const col = cardIdx % 2 === 0 ? 0.28 : 0.72;
      const row = cardIdx < 2 ? 0.48 : 0.74;
      const isHigh = cardRarity === 'epique' || cardRarity === 'legendaire';
      spawnBurst(isHigh ? 34 : 18, meta.hex, '#FFF8EE', isHigh ? 1.15 : 0.8, {
        xRatio: col,
        yRatio: row,
      });
      if (isHigh) {
        spawnShockRing(meta.hex, 175, 4, row);
        triggerShake(cardRarity === 'legendaire' ? 'medium' : 'light');
      }
      setFlippedIds((prev) => ({ ...prev, [rewardId]: true }));
    },
    [finalRarity, flippedIds, rewards, spawnBurst, spawnShockRing, triggerShake]
  );

  const handleRevealAll = useCallback(() => {
    let delayStep = 0;
    rewards.forEach((r, idx) => {
      if (!flippedIds[r.id]) {
        const myDelay = delayStep * 145;
        delayStep++;
        const t = window.setTimeout(() => {
          const meta = RARITY_META[r.rarity];
          soundEngine.playCardFlip(r.rarity);
          const col = idx % 2 === 0 ? 0.28 : 0.72;
          const row = idx < 2 ? 0.48 : 0.74;
          const isHigh = r.rarity === 'epique' || r.rarity === 'legendaire';
          spawnBurst(isHigh ? 30 : 14, meta.hex, '#FFF8EE', isHigh ? 1.05 : 0.75, {
            xRatio: col,
            yRatio: row,
          });
          if (isHigh) triggerShake('light');
          setFlippedIds((prev) => ({ ...prev, [r.id]: true }));
        }, myDelay);
        timersRef.current.push(t);
      }
    });
  }, [flippedIds, rewards, spawnBurst, triggerShake]);

  const allFlipped = rewards.every((r) => flippedIds[r.id]);
  const highestRewardRarity = rewards.reduce<Rarity>(
    (best, r) => (RARITY_ORDER[r.rarity] > RARITY_ORDER[best] ? r.rarity : best),
    'commun'
  );

  // Keyboard shortcut: Space / Enter advances chest strikes & card reveals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.repeat) return;
      if (phase === 'charging') {
        e.preventDefault();
        handleTapChest();
      } else if (phase === 'revealed' && !allFlipped) {
        e.preventDefault();
        handleRevealAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [allFlipped, handleRevealAll, handleTapChest, phase]);

  const shakeAnim =
    shakeSeq === 0
      ? {}
      : shakePower === 'heavy'
      ? { x: [0, -10, 10, -7, 7, -3, 0], y: [0, 5, -5, 4, -3, 0] }
      : shakePower === 'medium'
      ? { x: [0, -6, 6, -4, 4, 0], y: [0, 3, -3, 0] }
      : { x: [0, -3.5, 3.5, -2, 0], y: [0, 2, -1.5, 0] };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="chest-modal"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/88 backdrop-blur-[2px] px-2.5 sm:px-3 py-3 sm:py-4 overflow-y-auto"
    >
      <motion.div
        key={`modal-shake-${shakeSeq}`}
        initial={shakeSeq === 0 ? { scale: 0.92, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1, ...shakeAnim }}
        transition={
          shakeSeq === 0
            ? { type: 'spring', stiffness: 320, damping: 24 }
            : { duration: shakePower === 'heavy' ? 0.36 : 0.24, ease: 'easeOut' }
        }
        className="relative w-full max-w-xl my-auto max-h-[92dvh] overflow-y-auto rounded-2xl border-2 p-4 sm:p-6 bg-[#19110D]"
        style={{
          borderColor: tier.hex,
          boxShadow: `0 0 42px ${tier.hex}44, inset 0 0 28px ${tier.woodDark}AA`,
        }}
      >
        {/* Canvas2D Volumetric God-Rays, Embers, Shockwaves & Particles */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />

        {/* Dynamic Impact / Burst Flash Veil */}
        <AnimatePresence>
          {flashColor && (
            <motion.div
              key={`flash-${flashColor}-${phase}`}
              aria-hidden="true"
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                background: `radial-gradient(circle at 50% 48%, #FFFFFF, ${flashColor} 58%, transparent 100%)`,
              }}
            />
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="relative z-10 text-center space-y-1">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <div
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border"
              style={{
                color: tier.glowHex,
                borderColor: `${tier.hex}66`,
                backgroundColor: `${tier.woodDark}CC`,
              }}
            >
              {displayRarity === 'legendaire' || isMythic ? (
                <Crown className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {upgradedFrom && displayRarity === finalRarity
                  ? `AMÉLIORATION ! ${RARITY_META[upgradedFrom].label} → ${RARITY_META[finalRarity].label}`
                  : `${tier.name} · ${RARITY_META[displayRarity].label}`}
              </span>
            </div>
            {pityTriggered && !hidingUpgrade && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#FACC15]/20 text-[#FEF08A] border border-[#FACC15]/60">
                <Star className="w-3 h-3 fill-current" />
                10e coffre garanti
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FAF1E2] drop-shadow">
            {hidingUpgrade ? tier.name : title}
          </h2>
          <p className="text-xs sm:text-sm text-[#D6C2A5]">
            {hidingUpgrade ? 'Un coffre qui vibre d’une énergie étrange…' : subtitle}
          </p>
        </div>

        {phase !== 'revealed' ? (
          <div className="relative z-10 my-5 sm:my-6 flex flex-col items-center gap-4">
            {/* Interactive Animated Chest Stage */}
            <button
              type="button"
              onClick={handleTapChest}
              disabled={phase !== 'charging'}
              data-testid="chest-open-trigger"
              className="group relative flex flex-col items-center justify-center cursor-pointer focus:outline-none disabled:cursor-default py-2"
            >
              {/* Glowing pedestal ellipse on the floor */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-14 w-44 h-9 rounded-full blur-md transition-all duration-300"
                style={{
                  backgroundColor: tier.hex,
                  opacity: phase === 'burst' ? 0.78 : 0.25 + crackStep * 0.14,
                  transform: `scale(${1 + crackStep * 0.08})`,
                }}
              />

              {/* Chest Physics Container (Drop slam -> Idle hover -> Recoil squash -> Upgrade levitation -> Burst) */}
              <motion.div
                key={`chest-body-${phase}-${crackStep}`}
                initial={
                  phase === 'dropping'
                    ? { y: -110, scaleX: 0.84, scaleY: 1.2, opacity: 0 }
                    : false
                }
                animate={
                  phase === 'dropping'
                    ? {
                        y: [-110, 8, -4, 0],
                        scaleX: [0.84, 1.22, 0.94, 1],
                        scaleY: [1.2, 0.76, 1.06, 1],
                        opacity: [0, 1, 1, 1],
                      }
                    : phase === 'upgrading'
                    ? {
                        y: [-4, -22, -16, -26],
                        rotate: [0, -14, 14, -12, 12, -8, 8, 0],
                        scale: [1.08, 1.24, 1.15, 1.36],
                      }
                    : phase === 'burst'
                    ? {
                        y: [-4, -20, -6],
                        scaleX: [1.24, 1.34, 1.04],
                        scaleY: [0.82, 1.22, 1.02],
                      }
                    : crackStep === 0
                    ? {
                        y: [0, -7, 0],
                        rotate: [0, -1.5, 1.5, 0],
                        scale: [1, 1.02, 1],
                      }
                    : {
                        y: [0, -14 - crackStep * 4, 3, 0],
                        rotate: [
                          0,
                          -11 - crackStep * 3,
                          11 + crackStep * 3,
                          -6,
                          5,
                          0,
                        ],
                        scaleX: [1.2, 0.9, 1.1, 1 + crackStep * 0.03],
                        scaleY: [0.82, 1.16, 0.94, 1 + crackStep * 0.03],
                      }
                }
                transition={
                  phase === 'dropping'
                    ? { duration: 0.36, times: [0, 0.62, 0.84, 1], ease: 'easeOut' }
                    : phase === 'upgrading'
                    ? { duration: 0.72, ease: 'easeInOut' }
                    : phase === 'burst'
                    ? { duration: 0.48, ease: 'easeOut' }
                    : crackStep === 0
                    ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.42, ease: 'easeOut' }
                }
                className="relative w-52 h-48 flex items-center justify-center"
              >
                <AnimatedChestArt
                  woodDark={tier.woodDark}
                  woodLight={tier.woodLight}
                  metalHex={tier.metalHex}
                  glowHex={tier.glowHex}
                  cracks={crackStep}
                  phase={phase}
                />
              </motion.div>

              {/* 3 Seal Charge Bars */}
              <div className="mt-1 flex items-center gap-2">
                {[1, 2, 3].map((step) => {
                  const filled = crackStep >= step || phase === 'burst' || phase === 'upgrading';
                  return (
                    <motion.span
                      key={step}
                      animate={filled ? { scale: [1, 1.25, 1] } : undefined}
                      transition={{ duration: 0.25 }}
                      className="h-2.5 w-11 rounded-full border border-[#120B08] transition-colors"
                      style={{
                        backgroundColor: filled ? tier.glowHex : '#2D2018',
                        boxShadow: filled ? `0 0 12px ${tier.hex}` : 'none',
                      }}
                    />
                  );
                })}
              </div>

              <motion.span
                key={`hint-${phase}-${crackStep}`}
                initial={{ opacity: 0.5, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 text-xs sm:text-sm font-extrabold tracking-wide"
                style={{ color: tier.glowHex }}
              >
                {phase === 'upgrading'
                  ? '✦ TRANSFORMATION DE RARETÉ ! ✦'
                  : phase === 'burst'
                  ? '✦ SCEAU BRISÉ ! ✦'
                  : crackStep === 0
                  ? 'Touchez le coffre 3 fois pour briser le sceau'
                  : crackStep === 1
                  ? 'Le sceau se fissure… encore 2 coups !'
                  : 'La lumière déborde — dernier coup !'}
              </motion.span>
            </button>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleTapChest}
                disabled={phase !== 'charging'}
                data-testid="chest-strike-btn"
                className="comic-btn min-h-[48px] rounded-xl font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: tier.glowHex,
                  color: '#1A110C',
                  boxShadow: `0 0 18px ${tier.hex}55`,
                }}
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
          <div className="relative z-10 mt-4 space-y-4">
            {/* Mini Open Chest Crown + Quick Reveal Bar */}
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#E6C79C]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: tier.glowHex }} />
                {allFlipped
                  ? `Butin révélé · Meilleure carte ${RARITY_META[highestRewardRarity].label}`
                  : 'Touchez chaque carte pour la retourner en 3D !'}
              </span>
              {!allFlipped && (
                <button
                  type="button"
                  data-testid="chest-reveal-all-btn"
                  onClick={handleRevealAll}
                  className="inline-flex items-center gap-1 text-[#FACC15] hover:underline font-extrabold cursor-pointer shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Tout révéler</span>
                </button>
              )}
            </div>

            {/* Interactive 3D Flip Reward Cards dealing out from chest */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              data-testid="chest-rewards-list"
            >
              {rewards.map((reward, idx) => {
                const rMeta = RARITY_META[reward.rarity];
                const isFlipped = Boolean(flippedIds[reward.id]);
                const isHighRarity =
                  reward.rarity === 'epique' || reward.rarity === 'legendaire';
                const statusTag =
                  reward.kind === 'upgrade_token'
                    ? 'RENFORT'
                    : reward.subtitle.includes('Équipé automatiquement')
                    ? 'ÉQUIPÉ'
                    : reward.kind === 'gear' || reward.kind === 'weapon' || reward.kind === 'skill'
                    ? 'NOUVEAU'
                    : null;

                return (
                  <motion.div
                    key={reward.id}
                    initial={{ opacity: 0, y: -28, scale: 0.65, rotate: idx % 2 === 0 ? -7 : 7 }}
                    animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                    transition={{
                      delay: idx * 0.11,
                      type: 'spring',
                      stiffness: 290,
                      damping: 20,
                    }}
                    className="chest-card-scene"
                  >
                    <button
                      type="button"
                      data-testid={`chest-card-${idx}`}
                      onClick={() => handleFlipCard(reward.id, idx)}
                      className="w-full text-left focus:outline-none cursor-pointer group"
                    >
                      <div className={`chest-card-3d ${isFlipped ? 'is-flipped' : ''}`}>
                        {/* BACK FACE (Unrevealed sealed card) */}
                        <div
                          className={`chest-card-face absolute inset-0 rounded-xl border-2 p-3 flex items-center justify-between gap-2 overflow-hidden bg-[#241913] group-hover:bg-[#2F2118] transition-colors chest-sheen ${
                            isHighRarity ? 'chest-legendary-pulse' : ''
                          }`}
                          style={{
                            borderColor: rMeta.hex,
                            boxShadow: isHighRarity
                              ? `0 0 22px ${rMeta.hex}55, inset 0 0 18px ${rMeta.hex}33`
                              : `inset 0 0 14px ${rMeta.hex}2A`,
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: '#130D0A',
                                borderColor: rMeta.hex,
                                boxShadow: `0 0 12px ${rMeta.hex}44`,
                              }}
                            >
                              {reward.rarity === 'legendaire' ? (
                                <Crown className="w-5 h-5" style={{ color: rMeta.hex }} />
                              ) : (
                                <Sparkles className="w-5 h-5" style={{ color: rMeta.hex }} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p
                                className="font-display text-sm font-extrabold"
                                style={{ color: rMeta.hex }}
                              >
                                Carte {rMeta.label}
                              </p>
                              <p className="text-[11px] text-[#D6C2A5]">
                                {isHighRarity ? '✦ Aura puissante ! Retourner' : 'Cliquer pour révéler'}
                              </p>
                            </div>
                          </div>
                          <span
                            className="font-display text-lg font-extrabold shrink-0"
                            style={{ color: rMeta.hex }}
                          >
                            ?
                          </span>
                        </div>

                        {/* FRONT FACE (Revealed loot card) */}
                        <div
                          className={`chest-card-face chest-card-front absolute inset-0 rounded-xl border-2 p-3 flex items-center gap-3 overflow-hidden ${rMeta.cardBg}`}
                          style={{
                            borderColor: rMeta.hex,
                            boxShadow: isHighRarity
                              ? `0 0 24px ${rMeta.hex}66, inset 0 0 18px ${rMeta.hex}2A`
                              : `0 0 14px ${rMeta.hex}38`,
                          }}
                        >
                          <div
                            className="w-11 h-11 rounded-xl bg-[#140E0B] border-2 flex items-center justify-center shrink-0"
                            style={{
                              borderColor: rMeta.hex,
                              boxShadow: `0 0 12px ${rMeta.hex}44`,
                            }}
                          >
                            <RewardIcon reward={reward} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="text-[10px] font-extrabold uppercase tracking-wider"
                                style={{ color: rMeta.hex }}
                              >
                                {rMeta.label}
                              </span>
                              {statusTag && (
                                <span className="px-1.5 py-0.5 rounded bg-[#4ADE80]/20 text-[#4ADE80] text-[9px] font-extrabold leading-none">
                                  {statusTag}
                                </span>
                              )}
                              {reward.isLuckyRoll && (
                                <span className="px-1.5 py-0.5 rounded bg-[#FACC15]/25 text-[#FEF08A] text-[9px] font-extrabold leading-none">
                                  ✦ RNG !
                                </span>
                              )}
                              {typeof reward.weaponQuality === 'number' && reward.weaponQuality !== 0 && (() => {
                                const qInfo = getWeaponQualityInfo(reward.weaponQuality);
                                const pct = Math.round((qInfo.mult - 1) * 100);
                                return (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-extrabold leading-none"
                                    style={{
                                      backgroundColor: pct < 0 ? 'rgba(168,162,158,0.22)' : `${qInfo.color}26`,
                                      color: qInfo.color,
                                    }}
                                  >
                                    {pct < 0 ? `☠ ${qInfo.label} ${pct}%` : `${reward.weaponQuality >= 4 ? '⚡ ' : ''}${qInfo.label} +${pct}%`}
                                  </span>
                                );
                              })()}
                            </div>
                            <h3 className="font-display text-xs sm:text-sm font-extrabold text-[#FAF1E2] leading-snug mt-0.5">
                              {reward.title}
                            </h3>
                            <p className="text-[11px] text-[#D6C2A5] mt-0.5 leading-snug line-clamp-2">
                              {reward.subtitle}
                            </p>
                          </div>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </div>

            {/* Footer actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              {!allFlipped ? (
                <button
                  type="button"
                  onClick={handleRevealAll}
                  className="comic-btn flex-1 min-h-[48px] rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Tout révéler</span>
                </button>
              ) : onOpenNext && nextCount > 0 ? (
                <button
                  type="button"
                  data-testid="chest-open-next-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenNext();
                  }}
                  className="comic-btn flex-1 min-h-[48px] rounded-xl bg-[#E8B54A] hover:bg-[#F3C55E] text-[#1E130D] font-display text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>{nextLabel ?? `Ouvrir suivant (×${nextCount})`}</span>
                </button>
              ) : null}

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

/**
 * Coffre illustré multi-couches avec couvercle articulé (Framer Motion),
 * fissures incandescentes progressives, rayons internes et serrure qui se brise en deux.
 */
const AnimatedChestArt: React.FC<{
  woodDark: string;
  woodLight: string;
  metalHex: string;
  glowHex: string;
  cracks: number;
  phase: ChestPhase;
}> = ({ woodDark, woodLight, metalHex, glowHex, cracks, phase }) => {
  const isOpen = phase === 'burst';
  const isUpgrading = phase === 'upgrading';
  const lidHoverAngle = isOpen ? -38 : isUpgrading ? -11 : cracks === 2 ? -6 : cracks === 1 ? -2 : 0;
  const lidHoverY = isOpen ? -20 : isUpgrading ? -7 : cracks === 2 ? -3.5 : 0;

  return (
    <svg width="176" height="164" viewBox="0 0 120 112" className="overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="chestWoodGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={woodLight} />
          <stop offset="100%" stopColor={woodDark} />
        </linearGradient>
        <linearGradient id="chestBeamGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="35%" stopColor={glowHex} stopOpacity="0.82" />
          <stop offset="100%" stopColor={glowHex} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="chestMetalGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF8EE" stopOpacity="0.55" />
          <stop offset="45%" stopColor={metalHex} />
          <stop offset="100%" stopColor={woodDark} stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Back aura circle */}
      <circle
        cx="60"
        cy="60"
        r={isOpen ? 56 : 38 + cracks * 4}
        fill={glowHex}
        opacity={isOpen ? 0.45 : isUpgrading ? 0.42 : 0.14 + cracks * 0.08}
      />

      {/* Light beam pouring out from inside the chest */}
      {(isOpen || isUpgrading || cracks >= 2) && (
        <motion.polygon
          initial={{ opacity: 0, scaleY: 0.4 }}
          animate={{ opacity: isOpen ? 0.92 : isUpgrading ? 0.62 : 0.35, scaleY: 1 }}
          transition={{ duration: 0.28 }}
          style={{ transformOrigin: '60px 56px' }}
          points={isOpen ? '24,56 96,56 118,-18 2,-18' : '30,54 90,54 102,12 18,12'}
          fill="url(#chestBeamGrad)"
        />
      )}

      {/* Ground contact shadow */}
      <ellipse cx="60" cy="99" rx="44" ry="7" fill="#090503" opacity="0.72" />

      {/* Vaulted Lid (hinged on left side, springs wide open on burst!) */}
      <motion.g
        animate={{ rotate: lidHoverAngle, y: lidHoverY }}
        transition={{
          type: 'spring',
          stiffness: isOpen ? 210 : 340,
          damping: isOpen ? 12 : 18,
        }}
        style={{ transformOrigin: '18px 54px' }}
      >
        {/* Lid silhouette */}
        <path
          d="M16 54 Q20 22 60 22 Q100 22 104 54 Z"
          fill="url(#chestWoodGrad)"
          stroke="#120B08"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Plank groove lines */}
        <path d="M22 39 Q60 33 98 39" fill="none" stroke="#120B08" strokeWidth="1.6" opacity="0.45" />
        {/* Forged vertical straps */}
        <rect x="31" y="24" width="10" height="29" rx="1.5" fill="url(#chestMetalGrad)" stroke="#120B08" strokeWidth="2.4" />
        <rect x="79" y="24" width="10" height="29" rx="1.5" fill="url(#chestMetalGrad)" stroke="#120B08" strokeWidth="2.4" />
        {/* Rivets on lid */}
        <circle cx="36" cy="31" r="1.8" fill="#FFF8EE" opacity="0.85" />
        <circle cx="84" cy="31" r="1.8" fill="#FFF8EE" opacity="0.85" />
        {/* Lid rim band */}
        <rect x="14" y="47" width="92" height="8" rx="2" fill="url(#chestMetalGrad)" stroke="#120B08" strokeWidth="2.6" />
        {/* Cracks on lid */}
        {!isOpen && cracks >= 2 && (
          <path d="M48 31 L56 41 L52 47 M73 29 L66 40" fill="none" stroke={glowHex} strokeWidth="2.6" strokeLinecap="round" />
        )}
      </motion.g>

      {/* Blazing energy seam between lid & body */}
      {(isOpen || isUpgrading || cracks >= 1) && (
        <rect
          x="19"
          y="52"
          width="82"
          height={isOpen ? 12 : isUpgrading ? 7 : cracks === 2 ? 5.5 : 3}
          rx="3"
          fill={isOpen ? '#FFFFFF' : glowHex}
          opacity={isOpen ? 0.96 : 0.78}
        />
      )}

      {/* Chest Body */}
      <rect
        x="16"
        y="55"
        width="88"
        height="42"
        rx="7"
        fill="url(#chestWoodGrad)"
        stroke="#120B08"
        strokeWidth="3.5"
      />
      {/* Wood horizontal plank shadow */}
      <line x1="18" y1="71" x2="102" y2="71" stroke="#120B08" strokeWidth="1.7" opacity="0.42" />
      <line x1="18" y1="84" x2="102" y2="84" stroke="#120B08" strokeWidth="1.7" opacity="0.42" />

      {/* Forged Corner Brackets */}
      <path d="M16 64 L16 55 L26 55" fill="none" stroke={metalHex} strokeWidth="4" strokeLinecap="round" />
      <path d="M94 55 L104 55 L104 64" fill="none" stroke={metalHex} strokeWidth="4" strokeLinecap="round" />
      <path d="M16 88 L16 97 L26 97" fill="none" stroke={metalHex} strokeWidth="4" strokeLinecap="round" />
      <path d="M94 97 L104 97 L104 88" fill="none" stroke={metalHex} strokeWidth="4" strokeLinecap="round" />

      {/* Body Vertical Metal Straps + Rivets */}
      <rect x="31" y="55" width="10" height="41" fill="url(#chestMetalGrad)" stroke="#120B08" strokeWidth="2.4" />
      <rect x="79" y="55" width="10" height="41" fill="url(#chestMetalGrad)" stroke="#120B08" strokeWidth="2.4" />
      <circle cx="36" cy="63" r="1.8" fill="#FFF8EE" opacity="0.8" />
      <circle cx="36" cy="88" r="1.8" fill="#FFF8EE" opacity="0.8" />
      <circle cx="84" cy="63" r="1.8" fill="#FFF8EE" opacity="0.8" />
      <circle cx="84" cy="88" r="1.8" fill="#FFF8EE" opacity="0.8" />

      {/* Glowing Energy Fissures spreading with strikes */}
      {!isOpen && cracks >= 1 && (
        <path
          d="M60 61 L48 73 L53 84 L46 92"
          fill="none"
          stroke={glowHex}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {!isOpen && cracks >= 2 && (
        <path
          d="M60 61 L74 71 L68 85 L77 93 M60 61 L61 89"
          fill="none"
          stroke="#FFF8EE"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}

      {/* Center Runic Crest Lock (shatters into 2 flying halves on burst!) */}
      {!isOpen ? (
        <motion.g
          animate={
            cracks > 0 || isUpgrading
              ? { scale: [1, 1.15, 1] }
              : undefined
          }
          transition={{ duration: 0.35, repeat: isUpgrading ? Infinity : 0 }}
          style={{ transformOrigin: '60px 56px' }}
        >
          <polygon
            points="60,41 73,56 60,71 47,56"
            fill={cracks >= 2 || isUpgrading ? '#FFF8EE' : glowHex}
            stroke="#120B08"
            strokeWidth="3"
          />
          <polygon
            points="60,47 67,56 60,65 53,56"
            fill={metalHex}
            opacity="0.85"
          />
          <circle cx="60" cy="56" r="3.4" fill="#120B08" />
        </motion.g>
      ) : (
        <>
          <motion.polygon
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ x: -34, y: -22, rotate: -55, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            points="60,41 60,71 47,56"
            fill="#FFF8EE"
            stroke="#120B08"
            strokeWidth="2.5"
          />
          <motion.polygon
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ x: 34, y: -18, rotate: 55, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            points="60,41 73,56 60,71"
            fill="#FFF8EE"
            stroke="#120B08"
            strokeWidth="2.5"
          />
        </>
      )}
    </svg>
  );
};
