import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useAnimate } from 'motion/react';
import { Check, Coins, Eye, Gift, Hammer } from 'lucide-react';
import { CONSUMABLES, GEAR, SKILLS, WEAPONS } from '../game/catalog';
import { getBruteCombatClass, getItemMinLevel, getWeaponQualityInfo, RARITY_META } from '../game/balance';
import { CHEST_TIERS } from '../game/dailyChest';
import { describeGearBonuses, slotLabel } from '../game/describe';
import { getGearSetForItem } from '../game/gearSets';
import { compareGearItems, StatDiffRow } from '../game/itemCompare';
import { pixelsDe, screenDpr } from '../game/renderQuality';
import { soundEngine } from '../game/soundEngine';
import { Brute, ChestReward, Rarity } from '../game/types';
import { PropertyLines, WeaponAffinity, weaponBuildName } from './Affinity';
import { FlaskIcon, GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FactChips, WeaponHit } from './ItemFacts';
import { Btn, SpellGlyph } from './kit';

/**
 * Ouverture d'un coffre : trois coups pour briser le sceau, puis les cartes à retourner.
 * Tout est dessiné à l'encre et en aplats, comme les combattants. Une pièce trouvée montre
 * ses vrais chiffres, ce qu'elle change face à la vôtre, et se porte d'ici.
 */

interface ChestModalProps {
  title: string;
  subtitle: string;
  isMythic?: boolean;
  chestRarity?: Rarity;
  upgradedFrom?: Rarity;
  pityTriggered?: boolean;
  rewards: ChestReward[];
  /** le combattant, butin compris : ses dégâts et ses comparaisons viennent de lui */
  brute: Brute;
  onEquip?: (reward: ChestReward) => void;
  nextCount?: number;
  nextLabel?: string;
  onOpenNext?: () => void;
  onClose: () => void;
}

type ChestPhase = 'dropping' | 'charging' | 'upgrading' | 'burst' | 'revealed';

const RARITY_ORDER: Record<Rarity, number> = { commun: 0, peu_commun: 1, rare: 2, epique: 3, legendaire: 4 };
const INK = '#120B08';
const calm = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------- éclats dessinés ---------- */

type Pt = [number, number];

/** Éclat de bois, de métal ou étoile plate : un polygone cerné d'encre qui vole et retombe. */
interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  life: number;
  span: number;
  color: string;
  pts: Pt[];
}
/** Étoile d'impact de bande dessinée, à l'endroit du coup. */
interface Boom {
  x: number;
  y: number;
  r: number;
  life: number;
  span: number;
  color: string;
  spikes: number[];
}

const star = (r: number): Pt[] =>
  Array.from({ length: 8 }, (_, i): Pt => {
    const a = (i * Math.PI) / 4;
    const q = i % 2 === 0 ? r : r * 0.36;
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
const splinter = (r: number): Pt[] => {
  const w = r * (0.28 + Math.random() * 0.24);
  return [
    [-r, -w * 0.4],
    [r * 0.5, -w],
    [r * (0.9 + Math.random() * 0.3), 0],
    [r * 0.3, w],
    [-r * 0.9, w * 0.7],
  ];
};

function tracePoly(ctx: CanvasRenderingContext2D, pts: readonly Pt[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Rayons plats derrière le coffre, puis étoiles d'impact et éclats. Ne tourne que s'il y a quelque chose à montrer. */
function useChestCanvas(tierHex: string, phase: ChestPhase) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const shards = useRef<Shard[]>([]);
  const booms = useRef<Boom[]>([]);
  const state = useRef({ tierHex, phase, burstAt: 0 });
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (phase === 'burst' && state.current.phase !== 'burst') state.current.burstAt = performance.now();
    state.current.tierHex = tierHex;
    state.current.phase = phase;
    wake.current();
  }, [phase, tierHex]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let last = 0;

    const draw = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const { phase: p, tierHex: hex, burstAt } = state.current;
      const [pw, ph] = pixelsDe(canvas, w, h, screenDpr());
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.setTransform(pw / Math.max(1, w), 0, 0, ph / Math.max(1, h), 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (p !== 'revealed') {
        const lit = p === 'burst' || p === 'upgrading';
        const R = Math.hypot(w, h) * (p === 'burst' ? Math.min(1, (now - burstAt) / 160) : 1);
        ctx.save();
        ctx.translate(w / 2, h * 0.48);
        if (!calm) ctx.rotate(now * (lit ? 0.0009 : 0.00006));
        ctx.fillStyle = lit ? hex : '#221813';
        ctx.globalAlpha = lit ? 0.45 : 1;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
          ctx.lineTo(Math.cos(a + 0.26) * R, Math.sin(a + 0.26) * R);
          ctx.closePath();
        }
        ctx.fill();
        ctx.restore();
      }

      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      booms.current = booms.current.filter((b) => (b.life += dt) < b.span);
      for (const b of booms.current) {
        const t = b.life / b.span;
        const k = t < 0.3 ? 0.45 + (t / 0.3) * 0.55 : 1 - Math.max(0, t - 0.6) * 1.6;
        const outline = b.spikes.map((q, i): Pt => {
          const a = (i / b.spikes.length) * Math.PI * 2;
          return [Math.cos(a) * b.r * q * k, Math.sin(a) * b.r * q * k];
        });
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.lineWidth = 4;
        ctx.fillStyle = '#FFF1D6';
        tracePoly(ctx, outline);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.color;
        tracePoly(ctx, outline.map(([x, y]): Pt => [x * 0.62, y * 0.62]));
        ctx.fill();
        ctx.restore();
      }

      shards.current = shards.current.filter((s) => (s.life += dt) < s.span);
      ctx.lineWidth = 1.8;
      for (const s of shards.current) {
        s.vy += 760 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.spin * dt;
        const z = Math.min(1, (1 - s.life / s.span) * 3);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(z, z);
        ctx.fillStyle = s.color;
        tracePoly(ctx, s.pts);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (p !== 'revealed' || shards.current.length > 0 || booms.current.length > 0) raf = requestAnimationFrame(draw);
      else last = 0;
    };

    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => undefined;
    };
  }, []);

  /** Un coup : l'étoile d'impact et des éclats, à l'endroit donné (en part de la fenêtre). */
  const hit = useCallback((colors: readonly string[], power: number, at: { x: number; y: number } = { x: 0.5, y: 0.48 }, boom = true) => {
    const canvas = ref.current;
    if (!canvas) return;
    const x = canvas.clientWidth * at.x;
    const y = canvas.clientHeight * at.y;
    if (boom)
      booms.current.push({
        x,
        y,
        r: 60 + power * 46,
        life: 0,
        span: 0.24 + power * 0.05,
        color: colors[0],
        spikes: Array.from({ length: 22 }, (_, i) => (i % 2 ? 0.58 : 0.86 + Math.random() * 0.24)),
      });
    const n = Math.round((calm ? 5 : 12) * power);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      const v = (170 + Math.random() * 260) * (0.7 + power * 0.35);
      const size = 5 + Math.random() * 7;
      shards.current.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rot: Math.random() * 6,
        spin: (Math.random() - 0.5) * 14,
        life: 0,
        span: 0.7 + Math.random() * 0.5,
        color: colors[i % colors.length],
        pts: i % 3 === 0 ? star(size) : splinter(size),
      });
    }
    wake.current();
  }, []);

  return { ref, hit };
}

/** Couleurs des éclats d'un coffre : son métal et son bois. */
const chipsOf = (r: Rarity): string[] => {
  const t = CHEST_TIERS[r];
  return [t.hex, t.woodLight, t.metalHex, t.woodDark];
};

/* ---------- fenêtre ---------- */

export const ChestModal: React.FC<ChestModalProps> = ({
  title,
  subtitle,
  isMythic = false,
  chestRarity,
  upgradedFrom,
  pityTriggered = false,
  rewards,
  brute,
  onEquip,
  nextCount = 0,
  nextLabel,
  onOpenNext,
  onClose,
}) => {
  const finalRarity: Rarity = chestRarity ?? (isMythic ? 'legendaire' : 'rare');
  const [displayRarity, setDisplayRarity] = useState<Rarity>(upgradedFrom ?? finalRarity);
  const [cracks, setCracks] = useState(0);
  const [phase, setPhase] = useState<ChestPhase>('dropping');
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [frame, animateFrame] = useAnimate<HTMLDivElement>();
  const timers = useRef<number[]>([]);

  const tier = CHEST_TIERS[displayRarity];
  const hidingUpgrade = Boolean(upgradedFrom && displayRarity !== finalRarity);
  const { ref: canvasRef, hit } = useChestCanvas(tier.hex, phase);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  /** La fenêtre tremble sous le coup, sans être reconstruite. */
  const rattle = useCallback(
    (power: number) => {
      if (calm || !frame.current) return;
      const s = power * 7;
      animateFrame(frame.current, { x: [0, -s, s, -s * 0.6, s * 0.4, 0], y: [0, s * 0.5, -s * 0.5, s * 0.3, 0, 0] }, { duration: 0.28, ease: 'easeOut' });
    },
    [animateFrame, frame]
  );

  // Le coffre tombe au sol.
  useEffect(() => {
    const id = window.setTimeout(() => {
      soundEngine.playChestDrop();
      rattle(0.5);
      hit(chipsOf(upgradedFrom ?? finalRarity), 0.5, { x: 0.5, y: 0.62 }, false);
      setPhase('charging');
    }, 340);
    return () => {
      window.clearTimeout(id);
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, [finalRarity, hit, rattle, upgradedFrom]);

  const finalBurst = useCallback(() => {
    const blow = () => {
      soundEngine.playChestBurst(finalRarity);
      rattle(1.6);
      hit(chipsOf(finalRarity), 2.4);
      setPhase('burst');
    };
    if (upgradedFrom && upgradedFrom !== finalRarity) {
      setPhase('upgrading');
      soundEngine.playChestUpgrade();
      rattle(0.8);
      later(() => {
        setDisplayRarity(finalRarity);
        blow();
      }, 700);
      later(() => setPhase('revealed'), 1420);
    } else {
      blow();
      later(() => setPhase('revealed'), 720);
    }
  }, [finalRarity, hit, later, rattle, upgradedFrom]);

  const strike = useCallback(() => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    const next = cracks + 1;
    setCracks(next);
    soundEngine.playChestCrack(next);
    rattle(0.4 + next * 0.3);
    hit(chipsOf(displayRarity), 0.55 + next * 0.3);
    if (next >= 3) finalBurst();
  }, [cracks, displayRarity, finalBurst, hit, phase, rattle]);

  const openNow = useCallback(() => {
    if (phase !== 'charging') return;
    soundEngine.unlock();
    setCracks(3);
    finalBurst();
  }, [finalBurst, phase]);

  /** Le butin d'abord : les pièces en grand, puis l'or et la potion. L'indice d'origine reste celui du tirage. */
  const cards = useMemo(() => {
    const all = rewards.map((reward, idx) => ({ reward, idx }));
    const big = (r: ChestReward) => r.kind === 'gear' || r.kind === 'weapon' || r.kind === 'skill';
    return { loot: all.filter((c) => big(c.reward)), rest: all.filter((c) => !big(c.reward)) };
  }, [rewards]);

  const flip = useCallback(
    (r: ChestReward) => {
      soundEngine.playCardFlip(r.rarity);
      if (RARITY_ORDER[r.rarity] >= 3) {
        const top = r.rarity === 'legendaire';
        rattle(top ? 0.9 : 0.5);
        hit([RARITY_META[r.rarity].hex, '#FFF1D6'], top ? 1.8 : 1.2, { x: 0.5, y: 0.35 }, false);
      }
      setFlipped((prev) => ({ ...prev, [r.id]: true }));
    },
    [hit, rattle]
  );
  const flipAll = useCallback(() => {
    [...cards.loot, ...cards.rest].filter((c) => !flipped[c.reward.id]).forEach((c, i) => later(() => flip(c.reward), i * 140));
  }, [cards, flip, flipped, later]);

  const allFlipped = rewards.every((r) => flipped[r.id]);

  // Espace ou Entrée : un coup de plus, puis toutes les cartes. Un bouton déjà visé garde sa touche.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      if (e.target instanceof HTMLElement && frame.current?.contains(e.target) && e.target.closest('button')) return;
      if (phase === 'charging') {
        e.preventDefault();
        strike();
      } else if (phase === 'revealed' && !allFlipped) {
        e.preventDefault();
        flipAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [allFlipped, flipAll, frame, phase, strike]);

  const rank = RARITY_META[displayRarity].label;
  const label = title === tier.name || hidingUpgrade ? rank : `${tier.name}, ${rank.toLowerCase()}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="chest-modal"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 px-2.5 py-3 sm:items-center sm:py-4"
    >
      <div
        ref={frame}
        className={`sheet-up relative my-auto w-full overflow-hidden rounded-xl border-2 bg-[#18120E] ${phase === 'revealed' ? 'max-w-3xl' : 'max-w-lg'}`}
        style={{ borderColor: tier.hex }}
      >
        <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${phase === 'revealed' ? 'z-20' : ''}`} />

        <div className="relative z-10 p-4 sm:p-5">
          <header className="text-center">
            <p className="text-xs font-bold" style={{ color: tier.glowHex }} data-testid="chest-label">
              {upgradedFrom && !hidingUpgrade ? `Le coffre a gagné un rang : ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-extrabold leading-tight text-[#FAF1E2]">{hidingUpgrade ? tier.name : title}</h2>
            {phase !== 'revealed' && <p className="mx-auto mt-1 max-w-sm text-sm leading-snug text-[#C9B59C]">{subtitle}</p>}
            {pityTriggered && !hidingUpgrade && <p className="mt-1 text-xs font-bold text-[#E8B54A]">Dixième coffre : un rang de plus, garanti.</p>}
          </header>

          {phase !== 'revealed' ? (
            <div className="mt-3 flex flex-col items-center gap-3.5">
              <button
                type="button"
                onClick={strike}
                disabled={phase !== 'charging'}
                aria-label="Frapper le coffre"
                data-testid="chest-open-trigger"
                className="flex cursor-pointer flex-col items-center rounded-lg px-6 py-1 disabled:cursor-default"
              >
                <motion.span
                  key={`coffre-${phase}-${cracks}`}
                  className="block"
                  initial={phase === 'dropping' && !calm ? { y: -130, scaleY: 1.15, scaleX: 0.88 } : false}
                  animate={
                    calm
                      ? {}
                      : phase === 'dropping'
                        ? { y: [-130, 6, 0], scaleX: [0.88, 1.16, 1], scaleY: [1.15, 0.82, 1] }
                        : phase === 'upgrading'
                          ? { rotate: [0, -7, 7, -7, 7, -5, 5, 0], y: [0, -8, -4, -12, -6, -14, -10, -14], scale: [1, 1.12] }
                          : phase === 'burst'
                            ? { scaleX: [1.18, 0.96, 1], scaleY: [0.84, 1.1, 1] }
                            : cracks > 0
                              ? { rotate: [0, -6 - cracks * 2, 6 + cracks * 2, -3, 0], scaleX: [1.12, 0.95, 1], scaleY: [0.88, 1.06, 1] }
                              : { y: 0 }
                  }
                  transition={{ duration: phase === 'upgrading' ? 0.7 : 0.34, ease: 'easeOut' }}
                >
                  <ChestArt tier={tier} cracks={cracks} open={phase === 'burst'} />
                </motion.span>
                <span className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className="h-2 w-10 rounded-sm" style={{ backgroundColor: cracks >= n ? tier.hex : '#3A2C22' }} />
                  ))}
                </span>
                <span className="mt-2 text-sm font-semibold text-[#E6D5BE]">
                  {phase === 'upgrading'
                    ? 'Le coffre change de rang'
                    : ['Trois coups pour briser le sceau', 'Le sceau se fend, encore deux coups', 'Encore un coup', 'Sceau brisé'][Math.min(3, cracks)]}
                </span>
              </button>
              <div className="grid w-full grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                <Btn kind="primary" size="lg" block onClick={strike} disabled={phase !== 'charging'} data-testid="chest-strike-btn">
                  <Hammer className="h-5 w-5" /> Frapper
                </Btn>
                <Btn size="lg" block onClick={openNow} disabled={phase !== 'charging'} data-testid="chest-instant-open-btn">
                  Ouvrir tout de suite
                </Btn>
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex min-h-9 items-center justify-between gap-2 text-sm">
                <span className="text-[#C9B59C]">{allFlipped ? 'Tout est déjà rangé chez vous.' : 'Touchez une carte pour la retourner.'}</span>
                {!allFlipped && (
                  <Btn kind="gold" size="sm" data-testid="chest-reveal-all-btn" onClick={flipAll}>
                    <Eye className="h-4 w-4" /> Tout retourner
                  </Btn>
                )}
              </div>
              <div className="space-y-2.5" data-testid="chest-rewards-list">
                {cards.loot.length > 0 && (
                  <div className={`grid items-stretch gap-2.5 ${cards.loot.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                    {cards.loot.map(({ reward, idx }, i) => (
                      <FlipCard key={reward.id} idx={idx} order={i} reward={reward} flipped={!!flipped[reward.id]} onFlip={() => flip(reward)}>
                        <LootFace reward={reward} brute={brute} onEquip={onEquip} />
                      </FlipCard>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 items-stretch gap-2.5">
                  {cards.rest.map(({ reward, idx }, i) => (
                    <FlipCard
                      key={reward.id}
                      idx={idx}
                      order={cards.loot.length + i}
                      reward={reward}
                      flipped={!!flipped[reward.id]}
                      onFlip={() => flip(reward)}
                      small
                      className={cards.rest.length % 2 === 1 && i === cards.rest.length - 1 ? 'col-span-2' : ''}
                    >
                      <SmallFace reward={reward} />
                    </FlipCard>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                {onOpenNext && nextCount > 0 && allFlipped && (
                  <Btn
                    kind="gold"
                    size="lg"
                    block
                    data-testid="chest-open-next-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenNext();
                    }}
                  >
                    <Gift className="h-5 w-5" /> {nextLabel ?? `Ouvrir le suivant (${nextCount})`}
                  </Btn>
                )}
                <Btn
                  kind={allFlipped && !(onOpenNext && nextCount > 0) ? 'primary' : 'ghost'}
                  size="lg"
                  block
                  data-testid="chest-collect-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                >
                  <Check className="h-5 w-5" /> {allFlipped ? 'Continuer' : 'Tout prendre et fermer'}
                </Btn>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- cartes ---------- */

const FlipCard: React.FC<{
  reward: ChestReward;
  idx: number;
  order: number;
  flipped: boolean;
  onFlip: () => void;
  small?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ reward, idx, order, flipped, onFlip, small, className = '', children }) => {
  const meta = RARITY_META[reward.rarity];
  return (
    <motion.div
      initial={calm ? false : { opacity: 0, y: -22, rotate: order % 2 ? 4 : -4 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: order * 0.08, duration: 0.24, ease: 'easeOut' }}
      className={`chest-card-scene ${className}`}
    >
      <div className={`chest-card-3d ${flipped ? 'is-flipped' : ''}`}>
        {/* La face donne sa hauteur à la carte : rien ne bouge quand on la retourne. */}
        <div inert={!flipped} className="chest-card-face chest-card-front rounded-lg border bg-[#211813]" style={{ borderColor: meta.hex }}>
          {children}
        </div>
        <button
          type="button"
          data-testid={`chest-card-${idx}`}
          onClick={onFlip}
          disabled={flipped}
          aria-hidden={flipped}
          aria-label={`Carte ${meta.label.toLowerCase()} : retourner`}
          className={`chest-card-face absolute inset-0 flex cursor-pointer items-center justify-center rounded-lg border-2 bg-[#2A1F18] text-left hover:bg-[#33271F] ${small ? 'gap-2' : 'gap-3'} ${
            flipped ? 'pointer-events-none' : ''
          }`}
          style={{ borderColor: meta.hex }}
        >
          <CardBack color={meta.hex} size={small ? 38 : 88} />
          <span>
            <span className={`block font-display font-extrabold leading-tight ${small ? 'text-sm' : 'text-base'}`} style={{ color: meta.hex }}>
              {meta.label}
            </span>
            {!small && <span className="block text-xs text-[#C9B59C]">Touchez pour retourner</span>}
          </span>
        </button>
      </div>
    </motion.div>
  );
};

/** Dos de carte : deux lames croisées sur un écu, à l'encre. */
const CardBack: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
    <path d="M32 5 L55 13 L52 38 L32 59 L12 38 L9 13 Z" fill="#18120E" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M32 5 L55 13 L52 38 L32 59 L12 38 L9 13 Z" fill="#18120E" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
    {[1, -1].map((d) => (
      <g key={d} transform={d < 0 ? 'translate(64 0) scale(-1 1)' : undefined} strokeLinejoin="round">
        <path d="M18 15 L23 16 L42 38 L38 42 L17 21 Z" fill="#E6D5BE" stroke={INK} strokeWidth="2.6" />
        <path d="M33 44 L44 33 L47 36 L36 47 Z" fill={color} stroke={INK} strokeWidth="2.6" />
        <path d="M42 43 L48 49 L45 52 L39 46 Z" fill="#8A5A33" stroke={INK} strokeWidth="2.6" />
      </g>
    ))}
  </svg>
);

/** « +12 Force, −3 Esquive » : ce que la pièce change face à celle que l'on portait. */
const Changes: React.FC<{ rows: StatDiffRow[] }> = ({ rows }) => {
  const list = rows.filter((r) => r.direction !== 'same');
  if (list.length === 0) return <span className="text-[#C9B59C]">mêmes chiffres</span>;
  return (
    <>
      {list.map((r, i) => (
        <React.Fragment key={r.key}>
          {i > 0 && ', '}
          <span className={`whitespace-nowrap font-semibold ${r.direction === 'up' ? 'text-[#4ADE80]' : 'text-[#F87171]'}`}>
            {r.deltaText} {r.label}
          </span>
        </React.Fragment>
      ))}
    </>
  );
};

const LootFace: React.FC<{ reward: ChestReward; brute: Brute; onEquip?: (r: ChestReward) => void }> = ({ reward, brute, onEquip }) => {
  const cls = getBruteCombatClass(brute).id;
  const gear = reward.gearId ? GEAR[reward.gearId] : null;
  const weapon = reward.weaponId ? WEAPONS[reward.weaponId] : null;
  const skill = reward.skillId ? SKILLS[reward.skillId] : null;
  const item = gear ?? weapon ?? skill;
  const meta = RARITY_META[reward.rarity];
  const wornId = gear ? brute.equippedGear?.[gear.slot] ?? null : null;
  const worn = gear ? wornId === gear.id : weapon ? brute.favoriteWeapon === weapon.id : false;
  /** La pièce portée à l'ouverture : la comparaison reste lisible après « Porter ». */
  const [before] = useState(() => (wornId && !worn ? GEAR[wornId] ?? null : null));
  const diff = useMemo(() => (gear && before ? compareGearItems(brute, before, gear) : null), [brute, before, gear]);
  const set = gear ? getGearSetForItem(gear.id) : null;
  const quality = weapon ? getWeaponQualityInfo(reward.weaponQuality ?? 0) : null;
  const voie = weapon ? weaponBuildName(weapon) : null;
  const where = gear ? slotLabel(gear.slot, cls, gear) : weapon ? 'Arme' : skill?.kind === 'passive' ? 'Passif' : 'Technique';

  return (
    <div className="flex h-full flex-col gap-2.5 p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-[#18120E]">
          {gear && <GearIconSvg slot={gear.slot} gearId={gear.id} size={72} />}
          {weapon && <WeaponIconSvg weaponId={weapon.id} size={72} />}
          {skill && <SpellGlyph skill={skill} size={56} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold" style={{ color: meta.hex }}>
            {meta.label}
            {reward.isLuckyRoll && <span className="text-[#E8B54A]">, coup de chance</span>}
          </span>
          <span className="block font-display text-base font-extrabold leading-tight text-[#FAF1E2]">{item?.name ?? reward.title}</span>
          <span className="block text-xs text-[#A8957D]">
            {where}
            {item && `, niveau ${getItemMinLevel(item)}`}
          </span>
          {quality && quality.mult !== 1 && (
            <span className="block text-xs font-bold" style={{ color: quality.color }}>
              {quality.label} : {quality.mult > 1 ? '+' : '−'}
              {Math.round(Math.abs(quality.mult - 1) * 100)} % de dégâts
            </span>
          )}
        </span>
      </div>

      {gear && (
        <>
          <FactChips lines={describeGearBonuses(gear, brute.gearUpgrades?.[gear.id] ?? 0, cls)} />
          <PropertyLines props={gear.props} />
          {set && <p className="text-xs text-[#C9B59C]">{set.name}</p>}
        </>
      )}
      {weapon && (
        <>
          <WeaponHit brute={brute} weaponId={weapon.id} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <WeaponAffinity weapon={weapon} />
            {voie && <span className="text-xs text-[#A8957D]">Voie {voie}</span>}
          </div>
          <PropertyLines props={weapon.props} />
        </>
      )}
      {skill && <p className="text-xs leading-relaxed text-[#C9B59C]">{skill.description}</p>}
      {diff && before && (
        <p className="text-xs leading-relaxed text-[#A8957D]">
          Face à {before.name} : <Changes rows={diff.rows} />
        </p>
      )}

      {(gear || weapon) && onEquip && (
        <span className="mt-auto pt-0.5">
          {worn ? (
            <span className="flex h-10 items-center gap-1.5 text-sm font-semibold text-[#4ADE80]">
              <Check className="h-4 w-4" /> {gear ? 'Sur vous' : 'En main'}
            </span>
          ) : (
            <Btn
              block
              data-testid="chest-equip-btn"
              onClick={() => {
                soundEngine.playClick();
                onEquip(reward);
              }}
            >
              {gear ? 'Porter tout de suite' : 'Prendre en main'}
            </Btn>
          )}
        </span>
      )}
    </div>
  );
};

const SmallFace: React.FC<{ reward: ChestReward }> = ({ reward }) => {
  const forged = reward.kind === 'upgrade_token';
  const potion = reward.kind === 'consumable' && reward.consumableId ? CONSUMABLES[reward.consumableId] : null;
  return (
    <div className="flex h-full flex-col items-start gap-1.5 p-3 sm:flex-row sm:items-center sm:gap-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#18120E]">
        {forged && reward.gearId && GEAR[reward.gearId] ? (
          <GearIconSvg slot={GEAR[reward.gearId].slot} gearId={reward.gearId} size={42} />
        ) : forged && reward.weaponId ? (
          <WeaponIconSvg weaponId={reward.weaponId} size={42} />
        ) : potion ? (
          <FlaskIcon id={potion.id} size={40} />
        ) : (
          <Coins className="h-6 w-6 text-[#E8B54A]" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-sm font-extrabold leading-tight text-[#FAF1E2]">{reward.title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-[#A8957D]">{potion ? potion.description : reward.subtitle}</span>
      </span>
    </div>
  );
};

/* ---------- le coffre ---------- */

interface TierLook {
  woodDark: string;
  woodLight: string;
  metalHex: string;
  glowHex: string;
}

/** Coffre cerné d'encre, en aplats : fermé, fendu, puis ouvert sur son trésor. */
export const ChestArt: React.FC<{ tier: TierLook; cracks: number; open: boolean; width?: number }> = ({ tier, cracks, open, width = 216 }) => {
  const { woodDark, woodLight, metalHex } = tier;
  const line = { stroke: INK, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const strap = (d: string, light: string, shade: string) => (
    <>
      <path d={d} fill={metalHex} {...line} strokeWidth="3.4" />
      <path d={light} fill="#FFF8EE" opacity="0.5" />
      <path d={shade} fill={INK} opacity="0.26" />
    </>
  );
  return (
    <svg width={width} height={Math.round(width * 0.852)} viewBox="0 0 200 170" className="overflow-visible" aria-hidden="true">
      <path d="M22 156 L178 156 L166 167 L34 167 Z" fill="#0C0705" />
      {open ? (
        <g>
          {/* couvercle rabattu, vu de l'intérieur */}
          <path d="M26 78 L16 26 Q100 -2 184 26 L174 78 Z" fill={metalHex} {...line} strokeWidth="5" />
          <path d="M36 76 L28 34 Q100 10 172 34 L164 76 Z" fill={woodDark} {...line} strokeWidth="3.4" />
          <path d="M28 34 Q100 10 172 34 L170 45 Q100 22 30 45 Z" fill={INK} opacity="0.45" />
          <path d="M64 72 L60 26 M100 70 L100 20 M136 72 L140 26" fill="none" {...line} strokeWidth="2.2" opacity="0.7" />
          {/* le trésor */}
          <path d="M30 92 Q38 66 62 70 Q74 50 98 58 Q122 46 136 66 Q160 62 170 92 Z" fill="#E8B54A" {...line} strokeWidth="4" />
          <path d="M62 74 Q74 56 96 62 L90 68 Q74 66 66 80 Z" fill="#FFE9A8" />
          <path d="M44 86 Q52 74 64 80 M78 72 Q90 62 102 70 M146 78 Q156 74 162 86" fill="none" {...line} strokeWidth="2.2" />
          <path d="M112 78 L122 66 L134 70 L136 84 L122 92 Z" fill={tier.glowHex} {...line} strokeWidth="3" />
          <path d="M122 66 L124 78 L136 84 M124 78 L112 78 M124 78 L122 92" fill="none" {...line} strokeWidth="1.8" />
        </g>
      ) : (
        <g transform={cracks > 0 ? `translate(0 ${-cracks * 1.6}) rotate(${cracks * -0.8} 100 84)` : undefined}>
          <path d="M22 84 Q18 38 58 28 L142 28 Q182 38 178 84 Z" fill={woodLight} {...line} strokeWidth="5" />
          <path d="M24 62 Q100 54 176 62 L178 84 L22 84 Z" fill={woodDark} opacity="0.62" />
          <path d="M31 46 Q100 38 169 46 M24 62 Q100 54 176 62" fill="none" {...line} strokeWidth="2.4" />
          <path d="M70 34 L84 33 M112 36 L132 37 M74 52 L92 51 M108 69 L130 70 M76 70 L88 69" fill="none" {...line} strokeWidth="1.8" opacity="0.6" />
          {strap('M42 84 L46 35 Q53 30 62 28 L60 84 Z', 'M46 80 L49 38 L53 36 L51 80 Z', 'M55 82 L57 32 L61 30 L59 82 Z')}
          {strap('M140 84 L138 28 Q147 30 154 35 L158 84 Z', 'M143 80 L142 34 L146 35 L147 80 Z', 'M152 82 L150 34 L153 36 L157 82 Z')}
          {cracks >= 2 && <path d="M78 30 L86 42 L80 50 L90 62 M124 33 L116 44 L123 54" fill="none" {...line} strokeWidth="3.4" />}
        </g>
      )}
      {!open && cracks > 0 && <path d={`M26 ${88 - cracks * 2} L174 ${88 - cracks * 3} L174 92 L26 92 Z`} fill="#FFE9A8" />}

      {/* caisse */}
      <path d="M24 88 L176 88 L169 156 L31 156 Z" fill={woodLight} {...line} strokeWidth="5" />
      <path d="M27 112 L173 112 L169 156 L31 156 Z" fill={woodDark} opacity="0.55" />
      <path d="M29 134 L171 134 L169 156 L31 156 Z" fill={woodDark} opacity="0.7" />
      <path d="M27 112 L173 112 M29 134 L171 134" fill="none" {...line} strokeWidth="2.4" />
      <path d="M68 122 L88 122 M112 123 L130 122 M72 144 L84 145 M118 145 L134 144 M70 102 L80 103" fill="none" {...line} strokeWidth="1.8" opacity="0.6" />
      {strap('M42 90 L60 90 L62 155 L46 155 Z', 'M46 96 L50 96 L53 150 L50 150 Z', 'M56 96 L60 96 L62 153 L58 153 Z')}
      {strap('M140 90 L158 90 L154 155 L138 155 Z', 'M144 96 L148 96 L146 150 L142 150 Z', 'M153 96 L158 96 L154 153 L150 153 Z')}
      <path d="M20 84 L180 84 L179 98 L21 98 Z" fill={metalHex} {...line} strokeWidth="4" />
      <path d="M24 87 L176 87 L176 90 L24 90 Z" fill="#FFF8EE" opacity="0.5" />
      {[50, 149].map((x) => (
        <path key={x} d={`M${x} 106 l4 3 l-3 4 l-4 -3 Z M${x} 142 l4 3 l-3 4 l-4 -3 Z`} fill={INK} />
      ))}

      {/* serrure : elle se fend, puis vole en deux */}
      {!open ? (
        <g>
          <path d="M80 74 L120 74 L123 104 L100 122 L77 104 Z" fill={metalHex} {...line} strokeWidth="4.4" />
          <path d="M84 78 L100 78 L100 116 L81 102 Z" fill="#FFF8EE" opacity="0.42" />
          <path d="M96 88 L104 88 L107 95 L103 99 L105 109 L95 109 L97 99 L93 95 Z" fill={INK} />
          {cracks >= 1 && <path d="M112 74 L106 84 L114 92 L108 102" fill="none" {...line} strokeWidth="3" />}
          {cracks >= 2 && <path d="M86 76 L92 86 L84 96 L92 110" fill="none" {...line} strokeWidth="3" />}
        </g>
      ) : (
        [-1, 1].map((d) => (
          <motion.path
            key={d}
            d={d < 0 ? 'M80 74 L100 74 L96 90 L101 104 L100 122 L77 104 Z' : 'M100 74 L120 74 L123 104 L100 122 L101 104 L96 90 Z'}
            fill={metalHex}
            {...line}
            strokeWidth="4.4"
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ x: d * 74, y: [0, -46, 70], rotate: d * 150, opacity: [1, 1, 0] }}
            transition={{ duration: 0.6, ease: 'easeIn' }}
          />
        ))
      )}
    </svg>
  );
};
