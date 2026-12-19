import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Dices,
  LogIn,
  Palette,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import {
  ACCESSORY_STYLES,
  BEARD_STYLES,
  CELL_COURTYARD_BG,
  CELL_COURTYARD_GROUND_RATIO,
  EYE_PALETTE,
  HAIR_PALETTE,
  HAIR_STYLES,
  OUTFIT_PRIMARY_PALETTE,
  OUTFIT_SECONDARY_PALETTE,
  OUTFIT_STYLES,
  SKIN_PALETTE,
  SKILLS,
  STARTER_ORIGINS,
  WAR_PAINT_STYLES,
  WEAPONS,
} from '../game/catalog';
import { COMBAT_CLASSES } from '../game/balance';
import { CLASS_GUIDE_BY_ID, STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import { createStarterBrute, randomAppearance } from '../game/bruteGenerator';
import { drawSlashArc, FighterPose } from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import { screenDpr } from '../game/renderQuality';
import { soundEngine } from '../game/soundEngine';
import { computeStageGroundLayout } from '../game/stageLayout';
import { Brute, BruteAppearance, BruteStats, BuildClassId } from '../game/types';
import { WeaponIconSvg } from './BrutePortraitSvg';
import { GameGuideModal } from './GameGuideModal';

interface CharacterCreatorProps {
  sponsorMaster?: { id: string; name: string; level: number } | null;
  pendingChallenge?: { name: string; level: number } | null;
  onComplete: (name: string, classId: BuildClassId, appearance: BruteAppearance) => void;
  onBackToTitle?: () => void;
  onOpenAuth?: () => void;
}

const RANDOM_NAMES = [
  'Kaelen',
  'Freya',
  'Draven',
  'Lyra',
  'Soren',
  'Torg',
  'Nyx',
  'Cassian',
  'Zira',
  'Orin',
  'Vex',
  'Aurelia',
  'Garrick',
  'Isolde',
  'Ragnar',
  'Maelis',
];

const BUILD_OPTIONS: { id: BruteAppearance['build']; label: string }[] = [
  { id: 'agile', label: 'Agile' },
  { id: 'balanced', label: 'Équilibré' },
  { id: 'heavy', label: 'Colosse' },
];

type CreatorTab = 'class' | 'look';

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  sponsorMaster = null,
  pendingChallenge = null,
  onComplete,
  onBackToTitle,
  onOpenAuth,
}) => {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [classId, setClassId] = useState<BuildClassId>('gladiateur');
  const [tab, setTab] = useState<CreatorTab>('class');
  const [selectedStatTip, setSelectedStatTip] = useState<keyof BruteStats | null>(null);
  const [guideTab, setGuideTab] = useState<'classes' | 'stats' | null>(null);
  const [appearance, setAppearance] = useState<BruteAppearance>(() => {
    const starter = createStarterBrute('Kaelen', 4242, 'gladiateur');
    return starter.appearance;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swingTimerRef = useRef(0);

  const previewBrute: Brute = useMemo(() => {
    const base = createStarterBrute(name.trim() || 'Votre Héros', 4242, classId);
    return {
      ...base,
      appearance,
    };
  }, [name, classId, appearance]);

  const bruteRef = useRef(previewBrute);
  bruteRef.current = previewBrute;

  const selectedOrigin = useMemo(
    () => STARTER_ORIGINS.find((o) => o.id === classId) ?? STARTER_ORIGINS[0],
    [classId]
  );
  const selectedClass = COMBAT_CLASSES[classId];
  const selectedGuide = CLASS_GUIDE_BY_ID[classId];
  const starterWeapon = WEAPONS[selectedOrigin.weapon];
  const starterSkill = SKILLS[selectedOrigin.skill];
  const starterPassive = SKILLS[selectedOrigin.passiveSkill];

  const handleSelectClass = (nextId: BuildClassId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setClassId(nextId);
    const preset = createStarterBrute(name.trim() || 'Héros', 4242, nextId);
    setAppearance((prev) => ({
      ...prev,
      outfitStyle: preset.appearance.outfitStyle,
      primaryColor: preset.appearance.primaryColor,
      secondaryColor: preset.appearance.secondaryColor,
      build: preset.appearance.build,
    }));
    swingTimerRef.current = 0.5;
  };

  const updateAppearance = (patch: Partial<BruteAppearance>) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setAppearance((prev) => ({ ...prev, ...patch }));
  };

  const handleRandomLook = () => {
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    setAppearance(randomAppearance(Math.floor(Math.random() * 999999)));
    swingTimerRef.current = 0.5;
  };

  const handleRandomName = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const pick = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    setName(pick);
    setNameError('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = name.trim().slice(0, 12);
    if (cleaned.length < 2) {
      setNameError('Choisissez un pseudo entre 2 et 12 caractères.');
      setTab('class');
      return;
    }
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onComplete(cleaned, classId, appearance);
  };

  // Live animated courtyard character showcase
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgImg = new Image();
    let bgLoaded = false;
    bgImg.src = CELL_COURTYARD_BG;
    bgImg.onload = () => {
      bgLoaded = true;
    };

    let rafId = 0;
    let last = performance.now();
    let t = 0;
    let cachedW = 360;
    let cachedH = 260;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedW = Math.max(1, Math.round(rect.width || 360));
      cachedH = Math.max(1, Math.round(rect.height || 260));
      const dpr = screenDpr();
      canvas.width = Math.floor(cachedW * dpr);
      canvas.height = Math.floor(cachedH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      if (swingTimerRef.current > 0) {
        swingTimerRef.current = Math.max(0, swingTimerRef.current - dt);
      }

      const w = cachedW;
      const h = cachedH;
      const layout = computeStageGroundLayout({
        canvasW: w,
        canvasH: h,
        imgGroundRatio: CELL_COURTYARD_GROUND_RATIO,
        targetGroundRatio: 0.86,
        zoom: 1.04,
      });

      ctx.clearRect(0, 0, w, h);
      if (bgLoaded) {
        ctx.drawImage(bgImg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
      } else {
        ctx.fillStyle = '#2A1D14';
        ctx.fillRect(0, 0, w, h);
      }

      const vig = ctx.createRadialGradient(w * 0.5, h * 0.55, w * 0.12, w * 0.5, h * 0.55, w * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(18,12,8,0.55)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      const cur = bruteRef.current;
      const groundY = layout.screenGroundY;
      const stageScale = Math.min(w / 300, h / 205) * 0.96;
      const swingProgress = swingTimerRef.current > 0 ? 1 - swingTimerRef.current / 0.5 : 0;
      const swingArc = swingTimerRef.current > 0 ? Math.sin(swingProgress * Math.PI) : 0;
      const armSwing =
        swingTimerRef.current > 0
          ? -2.2 + swingProgress * 3.1
          : -0.35 + Math.sin(t * 2.6) * 0.06;
      const weapon = cur.favoriteWeapon ?? cur.weapons[0] ?? null;

      const pose: FighterPose = {
        x: w * 0.5,
        y: swingArc * 16,
        facing: 1,
        scaleX: 1 + swingArc * 0.08,
        scaleY: 1 - swingArc * 0.05,
        bodyLean: swingArc * 0.22,
        walkCycle: 0,
        armSwing,
        offArmAngle: 0.25 - swingArc * 0.7,
        breath: t * 3.6,
        expression: swingArc > 0.15 ? 'fierce' : 'idle',
        hitFlash: 0,
        furieAura: swingArc * 0.55,
        netted: false,
        koAngle: 0,
        capeWave: t * 5.0,
        classId: cur.originId ?? 'gladiateur',
        classCharges: 0,
      };
      drawBruteFrontInk(ctx, pose, cur.appearance, weapon, groundY, stageScale, cur.equippedGear, 0);

      if (swingTimerRef.current > 0 && swingProgress > 0.2 && swingProgress < 0.85) {
        ctx.save();
        ctx.translate(pose.x, groundY);
        ctx.scale(stageScale, stageScale);
        drawSlashArc(ctx, 14, -76, 1, 78, (swingProgress - 0.2) / 0.65, '#FDE047', true);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      data-testid="character-creator"
      className="min-h-dvh w-full bg-[#18120E] text-[#FAF1E2] flex flex-col"
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#33261D] bg-[#140F0B]/95 backdrop-blur-md px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBackToTitle && (
              <button
                type="button"
                onClick={onBackToTitle}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B2B1E] bg-[#241A14] text-[#D8C5AE] hover:text-[#FAF1E2] cursor-pointer"
                aria-label="Retour à l'accueil"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h1 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#FAF1E2] leading-tight">
                Créez votre Combattant
              </h1>
              <p className="text-[11px] sm:text-xs text-[#9A8670]">
                Choisissez votre pseudo, votre classe et votre apparence avant d’entrer dans l’Arène
              </p>
            </div>
          </div>

          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8B54A]/45 bg-[#2A1D14] hover:bg-[#3A281C] px-3 py-2 text-xs font-bold text-[#FEF08A] cursor-pointer shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Déjà un compte ? Se connecter</span>
              <span className="sm:hidden">Connexion</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      {sponsorMaster && (
        <div
          data-testid="sponsor-welcome-banner"
          className="border-b border-[#E8B54A]/45 bg-gradient-to-r from-[#2D1F12] via-[#3A2714] to-[#2D1F12] px-4 py-2.5 text-center text-xs sm:text-sm font-bold text-[#FEF08A]"
        >
          🥋 Vous rejoignez le Dojo de <span className="underline">{sponsorMaster.name}</span> (Niv. {sponsorMaster.level}) — Bonus de bienvenue :{' '}
          <span className="text-[#4ADE80]">+120 Or, +3 Fureur &amp; 1 Coffre Rare offerts</span> !
        </div>
      )}
      {pendingChallenge && (
        <div
          data-testid="challenge-welcome-banner"
          className="border-b border-[#D94126]/60 bg-gradient-to-r from-[#3A1410] via-[#521A14] to-[#3A1410] px-4 py-2.5 text-center text-xs sm:text-sm font-bold text-[#FFF1E6]"
        >
          ⚔️ Défi direct reçu de <span className="underline text-[#FACC15]">{pendingChallenge.name}</span> (Niv. {pendingChallenge.level}) ! Créez votre combattant ou connectez-vous pour l’affronter.
        </div>
      )}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col lg:flex-row gap-4 sm:gap-6 px-4 py-4 sm:px-6 sm:py-6 pb-28 lg:pb-8">
        {/* LEFT COLUMN: Live Hero Preview + Summary */}
        <section className="lg:w-[400px] lg:shrink-0 flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#3A2B1F] bg-[#1F1611] shadow-xl">
            <canvas
              ref={canvasRef}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                swingTimerRef.current = 0.5;
              }}
              className="block h-[230px] sm:h-[280px] lg:h-[320px] w-full cursor-pointer"
              title="Cliquez pour tester une attaque"
            />
            <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-[#1E130D] bg-[#140F0B]/85 px-3 py-1 text-xs font-bold text-[#FAF1E2]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: selectedClass.accentColor }}
              />
              {selectedClass.name}
            </div>

            <button
              type="button"
              onClick={handleRandomLook}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border border-[#3B2B1E] bg-[#140F0B]/85 hover:bg-[#2A1D14] px-2.5 py-1.5 text-xs font-bold text-[#FEF08A] cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" />
              Look aléatoire
            </button>

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#140F0B] via-[#140F0B]/75 to-transparent px-4 pt-8 pb-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-xl sm:text-2xl font-extrabold text-[#FAF1E2] truncate">
                  {name.trim() || 'Votre Héros'}
                </p>
                <p className="text-xs text-[#C8B092] truncate">
                  {selectedOrigin.role} · Niv. 1
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  swingTimerRef.current = 0.5;
                }}
                className="shrink-0 rounded-lg border border-[#3B2B1E] bg-[#241A14] hover:bg-[#33241A] px-2.5 py-1.5 text-[11px] font-bold text-[#E6D5BE] cursor-pointer"
              >
                Tester l’arme
              </button>
            </div>
          </div>

          {/* Starter Kit & Stats Preview */}
          <div className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#9A8670]">
                Touchez une stat pour comprendre son effet
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setGuideTab('classes');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3E2C1F] bg-[#18110D] hover:border-[#E8B54A] px-2 py-1 text-[11px] font-bold text-[#FEF08A] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Guide complet
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center">
              {(
                [
                  { key: 'hp', label: 'PV', val: previewBrute.stats.hp, color: '#F87171' },
                  { key: 'strength', label: 'FOR', val: previewBrute.stats.strength, color: '#FB923C' },
                  { key: 'agility', label: 'AGI', val: previewBrute.stats.agility, color: '#4ADE80' },
                  { key: 'speed', label: 'VIT', val: previewBrute.stats.speed, color: '#38BDF8' },
                  { key: 'intelligence', label: 'INT', val: previewBrute.stats.intelligence, color: '#C084FC' },
                ] as const
              ).map((s) => {
                const isKeyStat = selectedGuide.keyStats.includes(s.key);
                const isOpen = selectedStatTip === s.key;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedStatTip((prev) => (prev === s.key ? null : s.key));
                    }}
                    className={`rounded-xl border py-2 px-1 transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-[#2C1F16] border-[#FACC15]'
                        : isKeyStat
                        ? 'bg-[#1D1510] border-[#E8B54A]/45'
                        : 'bg-[#18110D] border-[#2E2219]'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-[#9A8670]">
                      {s.label}
                      {isKeyStat ? ' ★' : ''}
                    </div>
                    <div className="font-mono-num text-sm font-extrabold" style={{ color: s.color }}>
                      {s.val}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedStatTip && (
              <div className="rounded-xl border border-[#E8B54A]/40 bg-[#18110D] p-2.5 text-xs space-y-1">
                <div className="font-bold" style={{ color: STAT_GUIDE_BY_KEY[selectedStatTip].color }}>
                  {STAT_GUIDE_BY_KEY[selectedStatTip].label}
                </div>
                <p className="text-[11px] text-[#E6D5BE] leading-snug">
                  {STAT_GUIDE_BY_KEY[selectedStatTip].summary}
                </p>
                <p className="text-[10px] text-[#E8B54A]">
                  {STAT_GUIDE_BY_KEY[selectedStatTip].bestFor}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex items-center gap-2.5 rounded-xl bg-[#18110D] border border-[#2E2219] p-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2A1D14] border border-[#3E2C1F]">
                  <WeaponIconSvg weaponId={selectedOrigin.weapon} size={24} />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[#FAF1E2] truncate">
                    Arme : {starterWeapon?.name}
                  </div>
                  <div className="text-[11px] text-[#9A8670] truncate">
                    Sort : {starterSkill?.name} · Passif : {starterPassive?.name}
                  </div>
                </div>
              </div>
              <div className="rounded-xl bg-[#18110D] border border-[#2E2219] p-2.5 space-y-1 text-[11px] text-[#C8B092] leading-snug">
                <p>
                  <strong className="text-[#FAF1E2]">Ressource :</strong> {selectedGuide.resourceName} — {selectedGuide.howToCharge}
                </p>
                <p>
                  <strong className="text-[#FEF08A]">Ultime :</strong> {selectedGuide.ultimateName} — {selectedGuide.ultimateDetail}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop CTA */}
          <button
            type="button"
            onClick={() => handleSubmit()}
            data-testid="creator-submit-desktop"
            className="hidden lg:flex comic-btn w-full min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-[#D94126] hover:bg-[#E84D31] px-6 font-display text-lg font-extrabold tracking-wide text-[#FFF8EE] cursor-pointer shadow-lg"
          >
            <Swords className="h-5 w-5" />
            ENTRER DANS L’ARÈNE
          </button>
        </section>

        {/* RIGHT COLUMN: Pseudo + Class + Look Customization */}
        <section className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Pseudo Input Card (always visible at top) */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 space-y-2"
          >
            <label
              htmlFor="creator-pseudo"
              className="flex items-center justify-between gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#E8B54A]"
            >
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                1. Votre Pseudo de Combattant
              </span>
              <span className="font-mono-num text-[11px] text-[#9A8670]">{name.trim().length}/12</span>
            </label>
            <div className="flex gap-2">
              <input
                id="creator-pseudo"
                data-testid="creator-name-input"
                type="text"
                maxLength={12}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="Ex : Kaelen, Freya, Brutus..."
                autoFocus
                className="flex-1 min-h-[46px] rounded-xl border-2 border-[#3E2D20] focus:border-[#E8B54A] bg-[#140F0B] px-3.5 font-display text-base font-bold text-[#FAF1E2] placeholder:text-[#6E5A47] outline-none"
              />
              <button
                type="button"
                onClick={handleRandomName}
                className="min-h-[46px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#3E2D20] bg-[#2A1D14] hover:bg-[#38271B] px-3.5 text-xs font-bold text-[#E6D5BE] cursor-pointer"
                title="Générer un pseudo aléatoire"
              >
                <Dices className="h-4 w-4 text-[#FACC15]" />
                <span className="hidden sm:inline">Aléatoire</span>
              </button>
            </div>
            {nameError && (
              <p className="text-xs font-bold text-[#F87171]">{nameError}</p>
            )}
          </form>

          {/* Tabs: Classe vs Look */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#140F0B] p-1.5 border border-[#33261D]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('class');
              }}
              className={`min-h-[44px] rounded-xl font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'class'
                  ? 'bg-[#D94126] text-[#FFF8EE] shadow'
                  : 'text-[#C8B092] hover:text-[#FAF1E2]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              2. Choisir la Classe
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('look');
              }}
              className={`min-h-[44px] rounded-xl font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'look'
                  ? 'bg-[#D94126] text-[#FFF8EE] shadow'
                  : 'text-[#C8B092] hover:text-[#FAF1E2]'
              }`}
            >
              <Palette className="h-4 w-4" />
              3. Créer le Look
            </button>
          </div>

          {/* TAB 1: CLASS PICKER */}
          {tab === 'class' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="creator-class-grid">
              {STARTER_ORIGINS.map((origin) => {
                const cls = COMBAT_CLASSES[origin.id];
                const active = classId === origin.id;
                const w = WEAPONS[origin.weapon];
                return (
                  <button
                    key={origin.id}
                    type="button"
                    onClick={() => handleSelectClass(origin.id)}
                    className={`text-left rounded-2xl border-2 p-3.5 transition-all cursor-pointer ${
                      active
                        ? 'border-[#FACC15] bg-[#2D1F15] shadow-[0_0_0_2px_rgba(250,204,21,0.22)]'
                        : 'border-[#33261D] bg-[#211813] hover:border-[#5C4533]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: cls.accentColor }}
                        />
                        <span className="font-display text-base font-extrabold text-[#FAF1E2]">
                          {cls.name}
                        </span>
                      </div>
                      {active && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FACC15]/20 border border-[#FACC15]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#FEF08A]">
                          <Check className="h-3 w-3" /> Choisi
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#E8B54A] mb-1">{origin.role}</p>
                    <p className="text-xs text-[#C8B092] leading-snug mb-2">
                      {origin.description}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#9A8670] pt-1.5 border-t border-[#33261D]">
                      <span>Arme : {w?.name}</span>
                      <span className="font-bold text-[#FAF1E2]">{cls.specialName}</span>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTab('look');
                }}
                className="sm:col-span-2 rounded-2xl border border-dashed border-[#5C4533] bg-[#1B130E] hover:bg-[#261B14] p-3 text-center text-xs font-bold text-[#FEF08A] cursor-pointer"
              >
                Personnaliser le visage, la coiffure et les couleurs →
              </button>
            </div>
          )}

          {/* TAB 2: LOOK CUSTOMIZER */}
          {tab === 'look' && (
            <div className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 space-y-4">
              {/* Morphologie */}
              <div>
                <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">
                  Morphologie
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {BUILD_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => updateAppearance({ build: b.id })}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        appearance.build === b.id
                          ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                          : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D] hover:border-[#5C4533]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coiffure & Casque */}
              <div>
                <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">
                  Coiffure &amp; Casque
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateAppearance({ hairStyle: h.id })}
                      className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                        appearance.hairStyle === h.id
                          ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                          : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D] hover:border-[#5C4533]'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Barbe & Peinture de guerre */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">Barbe</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {BEARD_STYLES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => updateAppearance({ beardStyle: b.id })}
                        className={`min-h-[36px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                          (appearance.beardStyle ?? 'none') === b.id
                            ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                            : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">
                    Peinture de guerre
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {WAR_PAINT_STYLES.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => updateAppearance({ warPaint: w.id })}
                        className={`min-h-[36px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                          (appearance.warPaint ?? 'none') === w.id
                            ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                            : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D]'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tenue & Accessoire */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">Tenue</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {OUTFIT_STYLES.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => updateAppearance({ outfitStyle: o.id })}
                        className={`min-h-[36px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                          appearance.outfitStyle === o.id
                            ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                            : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D]'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">
                    Accessoire
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {ACCESSORY_STYLES.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateAppearance({ accessory: a.id })}
                        className={`min-h-[36px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                          appearance.accessory === a.id
                            ? 'bg-[#D94126] text-[#FFF8EE] border-[#FACC15]'
                            : 'bg-[#18110D] text-[#D8C5AE] border-[#33261D]'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Palettes Couleurs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                <ColorSwatchRow
                  label="Peau"
                  colors={SKIN_PALETTE}
                  selected={appearance.skinColor}
                  onSelect={(c) => updateAppearance({ skinColor: c })}
                />
                <ColorSwatchRow
                  label="Cheveux"
                  colors={HAIR_PALETTE}
                  selected={appearance.hairColor}
                  onSelect={(c) => updateAppearance({ hairColor: c })}
                />
                <ColorSwatchRow
                  label="Yeux"
                  colors={EYE_PALETTE}
                  selected={appearance.eyeColor ?? '#1B120C'}
                  onSelect={(c) => updateAppearance({ eyeColor: c })}
                />
                <ColorSwatchRow
                  label="Tunique"
                  colors={OUTFIT_PRIMARY_PALETTE}
                  selected={appearance.primaryColor}
                  onSelect={(c) => updateAppearance({ primaryColor: c })}
                />
                <ColorSwatchRow
                  label="Bordure"
                  colors={OUTFIT_SECONDARY_PALETTE}
                  selected={appearance.secondaryColor}
                  onSelect={(c) => updateAppearance({ secondaryColor: c })}
                />
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#33261D] bg-[#140F0B]/95 backdrop-blur-md p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => handleSubmit()}
          data-testid="creator-submit-mobile"
          className="comic-btn w-full min-h-[50px] flex items-center justify-center gap-2 rounded-2xl bg-[#D94126] hover:bg-[#E84D31] px-5 font-display text-base font-extrabold text-[#FFF8EE] cursor-pointer"
        >
          <Swords className="h-5 w-5" />
          ENTRER DANS L’ARÈNE
        </button>
      </div>

      {guideTab && (
        <GameGuideModal
          initialTab={guideTab}
          highlightClassId={classId}
          onClose={() => setGuideTab(null)}
        />
      )}
    </div>
  );
};

interface ColorSwatchRowProps {
  label: string;
  colors: string[];
  selected: string;
  onSelect: (color: string) => void;
}

const ColorSwatchRow: React.FC<ColorSwatchRowProps> = ({
  label,
  colors,
  selected,
  onSelect,
}) => (
  <div>
    <span className="block text-[11px] font-bold text-[#C8B092] mb-1.5">{label}</span>
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => {
        const active = selected.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            aria-label={`${label} ${c}`}
            className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
              active ? 'border-[#FACC15] scale-110 ring-2 ring-[#FACC15]/40' : 'border-[#18110D]'
            }`}
            style={{ backgroundColor: c }}
          />
        );
      })}
    </div>
  </div>
);
