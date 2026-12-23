import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Coins, Gem, Lock, Swords, X } from 'lucide-react';
import { CELL_COURTYARD_BG, CELL_COURTYARD_GROUND_RATIO, PET_LIST, PETS } from '../game/catalog';
import { getMinLevelForPet } from '../game/balance';
import { drawPet, PetPose } from '../game/fighterArt';
import { drawInkPuff, drawInkText } from '../game/ink/fx';
import {
  adoptPet,
  getMaxPetLevelForBrute,
  getNextPetUnlockLevel,
  getPetLevel,
  getPetStage,
  getPetTraitValues,
  getPetUpgradeCost,
  getScaledPetCombatStats,
  MAX_PET_LEVEL,
  PET_MILESTONES,
  PET_STAGE_LABELS,
  PET_TRAITS,
  setActivePet,
  upgradePet,
} from '../game/pets';
import { screenDpr } from '../game/renderQuality';
import { soundEngine } from '../game/soundEngine';
import { computeStageGroundLayout } from '../game/stageLayout';
import { Brute, PetId } from '../game/types';
import { PetIconSvg } from './BrutePortraitSvg';
import { Btn } from './kit';

/* ---------- l'animal en grand ---------- */

/** Le familier, animé : il respire et remue la queue ; il hurle quand on le touche ou qu'il gagne un niveau. */
const PetStage: React.FC<{ petId: PetId; petLevel: number; gain: { n: number; level: number } }> = ({ petId, petLevel, gain }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const live = useRef({ petId, petLevel, gain });
  live.current = { petId, petLevel, gain };
  const touched = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let w = 1;
    let h = 1;
    let ready = false;
    const bg = new Image();
    bg.onload = () => {
      ready = true;
    };
    bg.src = CELL_COURTYARD_BG;
    const measure = () => {
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      const dpr = screenDpr();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    measure();

    let pose: PetPose | null = null;
    let shown = '';
    let seen = live.current.gain.n;
    let touchSeen = touched.current;
    let gainAt = -9;
    let howlUntil = -9;
    let last = 0;
    let t = 0;
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 30) return;
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      const { petId: id, petLevel: level, gain: g } = live.current;
      if (!pose || shown !== id) {
        shown = id;
        pose = { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, t };
      }
      if (g.n !== seen) {
        seen = g.n;
        gainAt = t;
        howlUntil = t + 1.5;
      }
      if (touched.current !== touchSeen) {
        touchSeen = touched.current;
        howlUntil = Math.max(howlUntil, t + 1.2);
      }
      const since = t - gainAt;
      const layout = computeStageGroundLayout({ canvasW: w, canvasH: h, imgGroundRatio: CELL_COURTYARD_GROUND_RATIO, targetGroundRatio: 0.8 });
      ctx.fillStyle = '#C79A62';
      ctx.fillRect(0, 0, w, h);
      // le décor descend toujours jusqu'au bord bas
      if (ready) ctx.drawImage(bg, layout.bgLeft, Math.max(layout.bgTop, h - layout.bgHeight), layout.bgWidth, layout.bgHeight);

      const groundY = h * 0.86;
      const k = Math.min(w / 400, h / 260) * 1.95;
      pose.x = w * 0.44;
      pose.t = t;
      pose.stage = getPetStage(level);
      pose.howl = t < howlUntil;
      pose.hitFlash = since < 0.22 ? 0.9 * (1 - since / 0.22) : 0;
      const pop = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 0.07 : 0;
      pose.scaleX = 1 + pop;
      pose.scaleY = 1 + pop;
      drawPet(ctx, id, pose, groundY, k);

      if (since < 0.7) {
        // poussière soulevée au niveau gagné
        const p = since / 0.7;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        for (let i = 0; i < 6; i++) {
          const side = i % 2 ? 1 : -1;
          ctx.save();
          ctx.translate(pose.x + side * (26 + i * 13 + p * 46) * k * 0.5, groundY - 4 - Math.sin(p * Math.PI) * (8 + i * 2));
          drawInkPuff(ctx, (5 + (i % 3) * 2) * (0.7 + p * 0.6), '#C9A06A', undefined, 1.8);
          ctx.restore();
        }
        ctx.restore();
      }
      if (since < 1.5) {
        const p = since / 1.5;
        const s = p < 0.1 ? 0.6 + (p / 0.1) * 0.5 : p < 0.18 ? 1.1 - ((p - 0.1) / 0.08) * 0.1 : 1;
        ctx.save();
        ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1;
        ctx.translate(w / 2, 30 - p * 6);
        ctx.scale(s, s);
        drawInkText(ctx, `Niveau ${g.level}`, '#FFE27A', 26);
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="pet-canvas"
      onClick={() => {
        touched.current += 1;
        soundEngine.playClick();
      }}
      className="absolute inset-0 w-full h-full cursor-pointer"
    />
  );
};

/* ---------- niveaux ---------- */

/** Les dix niveaux du familier ; ceux des étapes (3, 6, 10) sont numérotés. */
export const PetLevelTrack: React.FC<{ level: number; cap: number; compact?: boolean }> = ({ level, cap, compact }) => (
  <div role="img" aria-label={`Niveau ${level} sur ${MAX_PET_LEVEL}`} className="grid grid-cols-10 gap-[3px]">
    {Array.from({ length: MAX_PET_LEVEL }, (_, i) => i + 1).map((n) => {
      const step = PET_MILESTONES.some((m) => m.level === n);
      return (
        <span key={n} className="flex flex-col items-center gap-1">
          <span className={`block w-full rounded-sm ${compact ? 'h-1.5' : 'h-2'} ${n <= level ? 'bg-[#E8B54A]' : n <= cap ? 'bg-[#5A4535]' : 'bg-[#33261D]'}`} />
          {!compact && step && (
            <span className={`font-mono-num text-[11px] font-bold leading-none ${n <= level ? 'text-[#E8B54A]' : 'text-[#9A8670]'}`}>{n}</span>
          )}
        </span>
      );
    })}
  </div>
);

const StatLine: React.FC<{ label: string; color: string; now: string; next?: string }> = ({ label, color, now, next }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#18120E] px-3 py-2 text-sm">
    <span className="text-[#C9B59C]">{label}</span>
    <span className="inline-flex items-center gap-1.5 font-mono-num font-bold whitespace-nowrap">
      <span style={{ color }}>{now}</span>
      {next && next !== now && (
        <>
          <ArrowRight aria-label="au niveau suivant" className="w-3.5 h-3.5 text-[#9A8670]" />
          <span className="text-[#4ADE80]">{next}</span>
        </>
      )}
    </span>
  </div>
);

/* ---------- la fiche ---------- */

interface PetKennelProps {
  brute: Brute;
  onUpdateBrute: (next: Brute) => void;
  initialPet?: PetId;
  /** « sheet » : fenêtre ouverte depuis la Cellule ; « page » : onglet de l'Atelier */
  variant?: 'sheet' | 'page';
  onClose?: () => void;
}

/** Les familiers : les choisir, les dompter et les entraîner jusqu'au niveau 10. */
export const PetKennel: React.FC<PetKennelProps> = ({ brute, onUpdateBrute, initialPet, variant = 'page', onClose }) => {
  const [petId, setPetId] = useState<PetId>(initialPet ?? brute.pets[0] ?? 'chien');
  const [gain, setGain] = useState({ n: 0, level: 0 });
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (variant !== 'sheet') return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [variant, onClose]);

  const pet = PETS[petId];
  const has = brute.pets.includes(petId);
  const active = brute.pets[0] === petId;
  const shards = brute.shards ?? 0;
  const level = has ? getPetLevel(brute, petId) : 1;
  const cap = getMaxPetLevelForBrute(brute.level);
  const isMax = level >= MAX_PET_LEVEL;
  const capped = has && !isMax && level >= cap;
  const cost = getPetUpgradeCost(level);
  const master = brute.skills.includes('maitre_betes');
  const now = getScaledPetCombatStats(petId, level, brute.level, master);
  const next = has && !isMax ? getScaledPetCombatStats(petId, level + 1, brute.level, master) : null;
  const trait = getPetTraitValues(petId, level);
  const nextStep = PET_MILESTONES.find((m) => m.level > level);
  const minLevel = getMinLevelForPet(petId);

  const missing = (gold: number, needShards: number) => {
    const parts: string[] = [];
    if (brute.gold < gold) parts.push(`${(gold - brute.gold).toLocaleString('fr-FR')} or`);
    if (shards < needShards) parts.push(`${needShards - shards} éclats`);
    return parts.length ? `Il vous manque ${parts.join(' et ')}.` : null;
  };

  const train = () => {
    const after = upgradePet(brute, petId);
    if (!after) return;
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onUpdateBrute(after);
    setGain((g) => ({ n: g.n + 1, level: level + 1 }));
  };
  const adopt = () => {
    const after = adoptPet(brute, petId);
    if (!after) return;
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onUpdateBrute(after);
    setGain((g) => ({ n: g.n + 1, level: 1 }));
  };
  const take = () => {
    soundEngine.playClick();
    onUpdateBrute(setActivePet(brute, petId));
  };

  const lack = has ? (isMax || capped ? null : missing(cost.gold, cost.shards)) : brute.level < minLevel ? null : missing(pet.price, 0);
  const price = (gold: number, s: number) => (
    <span className="inline-flex items-center gap-2 font-mono-num">
      <span className="inline-flex items-center gap-1">
        <Coins aria-hidden className="w-4 h-4" />
        {gold.toLocaleString('fr-FR')}
        <span className="sr-only"> or</span>
      </span>
      {s > 0 && (
        <span className="inline-flex items-center gap-1">
          <Gem aria-hidden className="w-4 h-4" />
          {s}
          <span className="sr-only"> éclats</span>
        </span>
      )}
    </span>
  );

  const content = (
    <>
      {/* Les trois familiers */}
      <div role="tablist" aria-label="Familiers" className="grid grid-cols-3 gap-2">
        {PET_LIST.map((p) => {
          const own = brute.pets.includes(p.id);
          const on = p.id === petId;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={on}
              data-testid={`pet-card-${p.id}`}
              onClick={() => {
                soundEngine.playClick();
                setPetId(p.id);
              }}
              className={`min-w-0 rounded-xl border-2 px-2 py-2 flex flex-col sm:flex-row items-center sm:gap-2.5 text-center sm:text-left transition-colors cursor-pointer ${
                on ? 'border-[#E8B54A] bg-[#2A1F18]' : 'border-[#33261D] bg-[#1B1410] hover:border-[#5A4535]'
              }`}
            >
              <span className={`shrink-0 ${own ? '' : 'opacity-45 grayscale'}`}>
                <PetIconSvg petId={p.id} size={44} stage={own ? getPetStage(getPetLevel(brute, p.id)) : 0} />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[#F3E9D8] leading-tight">{p.name}</span>
                <span className={`block mt-0.5 text-[11px] font-semibold leading-tight ${own ? 'text-[#E8B54A]' : 'text-[#9A8670]'}`}>
                  {own ? `Niveau ${getPetLevel(brute, p.id)}` : 'À dompter'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {/* L'animal et ses niveaux */}
        <div className="rounded-xl border border-[#33261D] bg-[#1B1410] overflow-hidden flex flex-col">
          <div className="relative h-[180px] sm:h-[220px] md:h-auto md:flex-1 md:min-h-[190px]">
            <PetStage petId={petId} petLevel={level} gain={gain} />
            {active && (
              <p data-testid="pet-active" className="absolute left-2 top-2 rounded-md bg-[#18120E]/90 px-2 py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4ADE80] pointer-events-none">
                <Swords className="w-3.5 h-3.5" /> Il combat avec vous
              </p>
            )}
          </div>
          <div className="p-3 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <h3 className="font-display text-base font-extrabold text-[#F3E9D8]">{pet.name}</h3>
              <span className="text-xs font-semibold text-[#C9B59C]">
                {has ? `Niveau ${level} sur ${MAX_PET_LEVEL} · ${PET_STAGE_LABELS[getPetStage(level)]}` : 'Pas encore dompté'}
              </span>
            </div>
            <PetLevelTrack level={has ? level : 0} cap={has ? cap : 0} />
          </div>
        </div>

        {/* Ce qu'il apporte */}
        <div className="space-y-1.5">
          <StatLine label="Points de vie" color="#F87171" now={`${now.hp}`} next={next ? `${next.hp}` : undefined} />
          <StatLine label="Dégâts par attaque" color="#FB923C" now={`${now.minDmg}–${now.maxDmg}`} next={next ? `${next.minDmg}–${next.maxDmg}` : undefined} />
          <StatLine label="Agilité (esquive)" color="#4ADE80" now={`${now.agility}`} next={next ? `${next.agility}` : undefined} />
          <StatLine label="Rapidité (cadence)" color="#38BDF8" now={`${now.speed}`} next={next ? `${next.speed}` : undefined} />
          <div className="rounded-lg bg-[#18120E] px-3 py-2">
            <p className="text-sm font-bold text-[#F3E9D8]">{PET_TRAITS[petId].name}</p>
            <p className="text-xs text-[#C9B59C] leading-snug">{trait.desc}</p>
          </div>
          {master && (
            <p className="px-1 text-xs text-[#C9B59C] leading-snug">Votre passif Maître des Bêtes : +25 % de points de vie et +30 % de dégâts.</p>
          )}
        </div>
      </div>

      {/* Les trois étapes */}
      <ul className="grid gap-1.5 md:grid-cols-3">
        {PET_MILESTONES.map((m) => {
          const got = has && level >= m.level;
          const soon = has && nextStep?.level === m.level;
          return (
            <li key={m.level} className={`rounded-lg border px-3 py-2 flex gap-2.5 ${got ? 'border-[#2F6B43] bg-[#17251B]' : soon ? 'border-[#E8B54A]/60 bg-[#1B1410]' : 'border-[#33261D] bg-[#1B1410]'}`}>
              <span className={`mt-0.5 shrink-0 ${got ? 'text-[#4ADE80]' : soon ? 'text-[#E8B54A]' : 'text-[#958169]'}`}>
                {got ? <Check aria-label="Obtenu" className="w-4 h-4" /> : <Lock aria-label="À débloquer" className="w-4 h-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#F3E9D8] leading-tight">
                  Niveau {m.level} : {m.name}
                </span>
                <span className="block mt-0.5 text-xs text-[#B5A089] leading-snug">{m.desc}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );

  const actions = (
    <div className="space-y-2">
      {(lack || capped || (!has && brute.level < minLevel)) && (
        <p className="text-xs text-[#E8C27A] leading-snug">
          {lack ??
            (capped
              ? `Le niveau ${level + 1} s’ouvre quand votre combattant atteint le niveau ${getNextPetUnlockLevel(level)} (il est niveau ${brute.level}).`
              : `Ce familier se dompte à partir du niveau ${minLevel}.`)}
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        {has ? (
          <>
            {isMax ? (
              <span className="flex-1 min-h-[48px] rounded-lg border border-[#2F6B43] bg-[#17251B] px-3 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#4ADE80]">
                <Check className="w-4 h-4" /> Niveau maximum atteint
              </span>
            ) : (
              <Btn kind="gold" size="lg" className="w-full sm:w-auto sm:flex-1 shrink-0 !px-3" disabled={capped || !!lack} onClick={train} data-testid={`upgrade-pet-${petId}`}>
                <span>Entraîner au niveau {level + 1}</span>
                {price(cost.gold, cost.shards)}
              </Btn>
            )}
            {!active && (
              <Btn kind="ghost" size="lg" onClick={take} className="w-full sm:w-auto shrink-0" data-testid={`select-pet-${petId}`}>
                <Swords className="w-4 h-4" /> Le prendre au combat
              </Btn>
            )}
          </>
        ) : (
          <Btn kind="primary" size="lg" block disabled={brute.level < minLevel || !!lack} onClick={adopt} data-testid={`adopt-pet-${petId}`}>
            <span>Dompter</span>
            {price(pet.price, 0)}
          </Btn>
        )}
      </div>
    </div>
  );

  if (variant === 'page') {
    return (
      <div className="space-y-3" data-testid="pet-training-panel">
        {content}
        <div className="rounded-xl border border-[#33261D] bg-[#211813] p-3">{actions}</div>
      </div>
    );
  }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="pets-title" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/75 cursor-default" />
      <div
        data-testid="pet-sheet"
        className="relative w-full sm:max-w-3xl max-h-[94dvh] sm:max-h-[92dvh] rounded-t-2xl sm:rounded-2xl bg-[#211813] border border-[#3A2C22] flex flex-col overflow-hidden sheet-up"
      >
        <header className="shrink-0 px-4 pt-3 pb-2.5 flex items-center justify-between gap-3">
          <h2 id="pets-title" className="font-display text-lg font-extrabold text-[#F3E9D8]">
            Familiers
          </h2>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-sm font-mono-num font-bold text-[#E8B54A]">
              <Coins aria-hidden className="w-4 h-4" />
              {brute.gold.toLocaleString('fr-FR')}
              <span className="sr-only"> or</span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-mono-num font-bold text-[#7DD3FC]">
              <Gem aria-hidden className="w-4 h-4" />
              {shards.toLocaleString('fr-FR')}
              <span className="sr-only"> éclats</span>
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              data-testid="pet-sheet-close"
              className="w-10 h-10 -mr-1.5 rounded-full inline-flex items-center justify-center text-[#C9B59C] hover:bg-[#2A1F18] hover:text-[#F3E9D8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-3 space-y-3">{content}</div>
        <footer className="shrink-0 bg-[#1B1410] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{actions}</footer>
      </div>
    </div>
  );
};
