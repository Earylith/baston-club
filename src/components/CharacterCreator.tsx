import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Dices,
  LogIn,
  Palette,
  Shirt,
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
import { BUILDS, buildOf, getClassBuilds, standardBuild } from '../game/builds';
import { CLASS_GUIDE_BY_ID, STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import { createStarterBrute, randomAppearance } from '../game/bruteGenerator';
import { checkPseudoAvailability, formatPseudo, formatPseudoLive } from '../game/pvpService';
import { drawSlashArc, FighterPose } from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import { ajusterToile, screenDpr } from '../game/renderQuality';
import { soundEngine } from '../game/soundEngine';
import { computeStageGroundLayout, poserDecor } from '../game/stageLayout';
import { Brute, BruteAppearance, BruteStats, BuildClassId } from '../game/types';
import { WeaponIconSvg } from './BrutePortraitSvg';
import { GameGuideModal, GuideTab } from './GameGuideModal';

interface CharacterCreatorProps {
  sponsorMaster?: { id: string; name: string; level: number } | null;
  pendingChallenge?: { name: string; level: number } | null;
  /** classe déjà choisie depuis l'accueil */
  initialClassId?: BuildClassId;
  /** voie déjà choisie depuis l'accueil */
  initialBuildId?: string;
  onComplete: (name: string, classId: BuildClassId, appearance: BruteAppearance, build: string) => void;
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
type LookSubTab = 'face' | 'style' | 'colors';

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  sponsorMaster = null,
  pendingChallenge = null,
  initialClassId = 'gladiateur',
  initialBuildId,
  onComplete,
  onBackToTitle,
  onOpenAuth,
}) => {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [pseudoStatus, setPseudoStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [classId, setClassId] = useState<BuildClassId>(initialClassId);
  const [tab, setTab] = useState<CreatorTab>('class');
  const [lookSubTab, setLookSubTab] = useState<LookSubTab>('face');
  const [selectedStatTip, setSelectedStatTip] = useState<keyof BruteStats | null>(null);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [appearance, setAppearance] = useState<BruteAppearance>(() => {
    const starter = createStarterBrute('Kaelen', 4242, initialClassId);
    return starter.appearance;
  });

  const [build, setBuild] = useState<string>(() => buildOf(classId, initialBuildId).id);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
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
    if (nextId !== classId) setBuild(standardBuild(nextId).id);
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
    soundEngine.playWhoosh(false);
    const seed = Math.floor(Math.random() * 999999) + 1;
    setAppearance(randomAppearance(seed));
    swingTimerRef.current = 0.5;
  };

  const handleRandomName = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const others = RANDOM_NAMES.filter((n) => n.toLowerCase() !== name.trim().toLowerCase());
    const pick = others[Math.floor(Math.random() * others.length)] ?? 'Kaelen';
    setName(pick);
    setNameError('');
  };

  // Vérification en temps réel de la disponibilité du pseudo (débounced 350 ms)
  useEffect(() => {
    const cleaned = name.trim().slice(0, 12);
    if (cleaned.length < 2) {
      setPseudoStatus('idle');
      return;
    }
    let cancelled = false;
    setPseudoStatus('checking');
    const timer = window.setTimeout(() => {
      void checkPseudoAvailability(cleaned).then((res) => {
        if (cancelled) return;
        if (res.available) {
          setPseudoStatus('available');
          setNameError('');
        } else {
          setPseudoStatus('taken');
          setNameError(res.reason ?? 'Ce pseudo est déjà pris.');
        }
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [name]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitting) return;
    const cleaned = formatPseudo(name);
    if (cleaned.length < 2) {
      setNameError('Choisissez un pseudo (2 à 12 caractères) avant d’entrer.');
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => nameInputRef.current?.focus(), 220);
      return;
    }
    setName(cleaned);
    setSubmitting(true);
    const check = await checkPseudoAvailability(cleaned);
    setSubmitting(false);
    if (!check.available) {
      setPseudoStatus('taken');
      setNameError(check.reason ?? 'Ce pseudo est déjà pris par un autre joueur.');
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => nameInputRef.current?.focus(), 220);
      return;
    }
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onComplete(cleaned, classId, appearance, build);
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
    let cachedH = 220;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedW = Math.max(1, Math.round(rect.width || 360));
      cachedH = Math.max(1, Math.round(rect.height || 220));
      ajusterToile(canvas, ctx, cachedW, cachedH, screenDpr());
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
        targetGroundRatio: 0.85,
        zoom: 1.04,
      });

      ctx.clearRect(0, 0, w, h);
      if (bgLoaded) {
        poserDecor(ctx, bgImg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
      } else {
        ctx.fillStyle = '#2A1D14';
        ctx.fillRect(0, 0, w, h);
      }

      const vig = ctx.createRadialGradient(w * 0.5, h * 0.55, w * 0.12, w * 0.5, h * 0.55, w * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(18,12,8,0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      const cur = bruteRef.current;
      const groundY = layout.screenGroundY;
      const stageScale = Math.min(w / 280, h / 188) * 0.94;
      const swingProgress = swingTimerRef.current > 0 ? 1 - swingTimerRef.current / 0.5 : 0;
      const swingArc = swingTimerRef.current > 0 ? Math.sin(swingProgress * Math.PI) : 0;
      const armSwing =
        swingTimerRef.current > 0
          ? -2.2 + swingProgress * 3.1
          : -0.35 + Math.sin(t * 2.6) * 0.06;
      const weapon = cur.favoriteWeapon ?? cur.weapons[0] ?? null;

      const pose: FighterPose = {
        x: w * 0.5,
        y: swingArc * 15,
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

  /** Bloc Stats + Kit de départ (affiché sous l'aperçu sur Desktop, et dans l'onglet Classe sur Mobile). */
  const voie = BUILDS[build] ?? standardBuild(classId);
  /** Les quatre façons de jouer la classe : un choix libre, qui se reprend à tout moment. */
  const buildPicker = (
    <section className="space-y-3 rounded-2xl border border-[#33261D] bg-[#211813] p-3.5 sm:p-4" data-testid="creator-build">
      <div>
        <h2 className="font-display text-base font-extrabold text-[#FAF1E2]">Sa voie</h2>
        <p className="mt-0.5 text-xs leading-snug text-[#C8B092]">
          Quatre façons de jouer cette classe. Vous en changerez quand vous voudrez, c’est gratuit.
        </p>
      </div>
      <div role="radiogroup" aria-label="Voie du combattant" className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        {getClassBuilds(classId).map((b) => {
          const on = b.id === voie.id;
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={on}
              data-testid={`creator-build-${b.id}`}
              onClick={() => {
                soundEngine.playClick();
                setBuild(b.id);
              }}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors ${
                on ? 'border-[#E8B54A] bg-[#2D1F15]' : 'border-[#33261D] bg-[#18110D] hover:border-[#5C4533]'
              }`}
            >
              <span className="block font-display text-sm font-extrabold leading-tight text-[#FAF1E2]">{b.name}</span>
              <span className={`mt-0.5 block text-[11px] leading-snug ${on ? 'text-[#E8B54A]' : 'text-[#A8957D]'}`}>{b.tagline}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-relaxed text-[#E6D5BE]">{voie.plan}</p>
    </section>
  );

  const statsAndKitCard = (
    <div className="rounded-2xl border border-[#33261D] bg-[#211813] p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#9A8670]">
          Touchez une caractéristique pour son effet
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setGuideTab('classes');
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#3E2C1F] bg-[#18110D] hover:border-[#E8B54A] px-2 py-1 text-[11px] font-bold text-[#FEF08A] cursor-pointer shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Guide
        </button>
      </div>
      <div className="grid grid-cols-[repeat(5,auto)] gap-1 sm:gap-1.5 text-center">
        {(
          [
            { key: 'hp', label: 'PV', val: previewBrute.stats.hp, color: '#F87171' },
            { key: 'strength', label: 'Force', val: previewBrute.stats.strength, color: '#FB923C' },
            { key: 'agility', label: 'Agilité', val: previewBrute.stats.agility, color: '#4ADE80' },
            { key: 'speed', label: 'Rapidité', val: previewBrute.stats.speed, color: '#38BDF8' },
            { key: 'intelligence', label: 'Intelligence', val: previewBrute.stats.intelligence, color: '#C084FC' },
          ] as const
        ).map((s) => {
          const isKeyStat = voie.main.includes(s.key);
          const isOpen = selectedStatTip === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedStatTip((prev) => (prev === s.key ? null : s.key));
              }}
              className={`rounded-xl border py-1.5 px-1 transition-colors cursor-pointer ${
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
            <div className="font-bold text-[#FAF1E2] leading-snug">
              Arme : {starterWeapon?.name}
            </div>
            <div className="text-[11px] text-[#9A8670] leading-snug">
              {classId === 'arcaniste' ? 'Sort' : 'Technique'} : {starterSkill?.name} · Passif : {starterPassive?.name}
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-[#18110D] border border-[#2E2219] p-2.5 space-y-1 text-[11px] text-[#C8B092] leading-snug">
          <p>
            <strong className="text-[#FAF1E2]">{selectedGuide.resourceName} :</strong> {selectedGuide.howToCharge}
          </p>
          <p>
            <strong className="text-[#FEF08A]">{selectedClass.specialName} :</strong> {selectedGuide.ultimateDetail}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-testid="character-creator"
      className="min-h-dvh w-full bg-[#18120E] text-[#FAF1E2] flex flex-col"
    >
      {/* Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#33261D] bg-[#140F0B]/95 backdrop-blur-md px-3 py-2 sm:px-6 sm:py-2.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {onBackToTitle && (
              <button
                type="button"
                onClick={onBackToTitle}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3B2B1E] bg-[#241A14] text-[#D8C5AE] hover:text-[#FAF1E2] cursor-pointer"
                aria-label="Retour à l'accueil"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#FAF1E2] leading-tight break-words">
                Créez votre Combattant
              </h1>
              <p className="hidden sm:block text-xs text-[#9A8670]">
                Choisissez votre pseudo, votre classe et votre apparence avant d’entrer dans l’Arène
              </p>
            </div>
          </div>

          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8B54A]/45 bg-[#2A1D14] hover:bg-[#3A281C] px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-[#FEF08A] cursor-pointer shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Déjà un compte ? Se connecter</span>
              <span className="sm:hidden">Connexion</span>
            </button>
          )}
        </div>
      </header>

      {/* Banners (Sponsor / Direct Challenge) */}
      {sponsorMaster && (
        <div
          data-testid="sponsor-welcome-banner"
          className="border-b border-[#E8B54A]/45 bg-[#33230F] px-3 py-2 text-center text-xs sm:text-sm font-bold text-[#FEF08A]"
        >
          Dojo de <span className="underline">{sponsorMaster.name}</span> (niveau {sponsorMaster.level}) — Bonus :{' '}
          <span className="text-[#4ADE80]">+120 Or, +3 Fureur &amp; 1 Coffre Rare</span> !
        </div>
      )}
      {pendingChallenge && (
        <div
          data-testid="challenge-welcome-banner"
          className="border-b border-[#D94126]/60 bg-[#461812] px-3 py-2 text-center text-xs sm:text-sm font-bold text-[#FFF1E6]"
        >
          Défi lancé par <span className="underline text-[#FACC15]">{pendingChallenge.name}</span> (niveau {pendingChallenge.level}) ! Créez votre combattant ou connectez-vous.
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col lg:flex-row gap-3 sm:gap-5 lg:gap-6 px-3 sm:px-6 pt-2.5 sm:pt-5 pb-24 lg:pb-8">
        {/* LEFT COLUMN (Desktop) / STICKY LIVE STAGE (Mobile so hero is ALWAYS visible while customizing!) */}
        <section className="sticky top-[53px] z-20 -mx-3 px-3 py-1.5 bg-[#18120E]/95 backdrop-blur-sm lg:static lg:mx-0 lg:px-0 lg:py-0 lg:bg-transparent lg:backdrop-blur-none lg:w-[400px] lg:shrink-0 flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#3A2B1F] bg-[#1F1611] shadow-xl">
            <canvas
              ref={canvasRef}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                swingTimerRef.current = 0.5;
              }}
              className="block h-[168px] sm:h-[215px] lg:h-[320px] w-full cursor-pointer"
              title="Touchez pour tester une attaque"
            />

            {/* Floating class pill */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full border border-[#1E130D] bg-[#140F0B]/88 px-2.5 py-1 text-[11px] sm:text-xs font-bold text-[#FAF1E2]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: selectedClass.accentColor }}
              />
              {selectedClass.name}
            </div>

            {/* Randomize Look button */}
            <button
              type="button"
              onClick={handleRandomLook}
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl border border-[#3B2B1E] bg-[#140F0B]/88 hover:bg-[#2A1D14] px-2.5 py-1 text-[11px] sm:text-xs font-bold text-[#FEF08A] cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Aléatoire</span>
            </button>

            {/* Bottom hero nameplate + Swing preview */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#140F0B] via-[#140F0B]/70 to-transparent px-3 sm:px-4 pt-6 pb-2 sm:pb-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-lg sm:text-2xl font-extrabold text-[#FAF1E2] break-words leading-tight">
                  {name.trim() || 'Votre Héros'}
                </p>
                <p className="text-[11px] sm:text-xs text-[#C8B092] break-words leading-snug">
                  {selectedOrigin.role} · niveau 1
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  swingTimerRef.current = 0.5;
                }}
                className="shrink-0 rounded-lg border border-[#3B2B1E] bg-[#241A14]/95 hover:bg-[#33241A] px-2.5 py-1 text-[11px] font-bold text-[#E6D5BE] cursor-pointer"
              >
                Frapper
              </button>
            </div>
          </div>

          {/* Desktop-only Starter Kit & Stats Preview */}
          <div className="hidden lg:block">{statsAndKitCard}</div>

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
        <section className="flex-1 min-w-0 flex flex-col gap-3 sm:gap-4">
          {/* Compact Pseudo Card (no autoFocus so mobile keyboard doesn't block preview on load) */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#33261D] bg-[#211813] p-3 sm:p-4 space-y-2"
          >
            <label
              htmlFor="creator-pseudo"
              className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#E8B54A]"
            >
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Pseudo du Combattant
              </span>
              <span className="font-mono-num text-[11px] text-[#9A8670]">
                {name.trim().length} / 12 lettres
              </span>
            </label>
            <div className="flex gap-2">
              <input
                ref={nameInputRef}
                id="creator-pseudo"
                data-testid="creator-name-input"
                type="text"
                maxLength={12}
                value={name}
                onChange={(e) => {
                  setName(formatPseudoLive(e.target.value));
                  if (nameError) setNameError('');
                }}
                placeholder="Ex : Kaelen, Freya, Brutus…"
                className="flex-1 min-h-[44px] rounded-xl border-2 border-[#3E2D20] focus:border-[#E8B54A] bg-[#140F0B] px-3 font-display text-base font-bold text-[#FAF1E2] placeholder:text-[#958169] outline-none"
              />
              <button
                type="button"
                onClick={handleRandomName}
                className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#3E2D20] bg-[#2A1D14] hover:bg-[#38271B] px-3 text-xs font-bold text-[#FEF08A] cursor-pointer"
                title="Générer un pseudo aléatoire"
              >
                <Dices className="h-4 w-4 text-[#FACC15]" />
                <span>Aléatoire</span>
              </button>
            </div>
            {nameError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#F87171]">
                <span>{nameError}</span>
                <button
                  type="button"
                  onClick={handleRandomName}
                  className="underline text-[#FEF08A] cursor-pointer"
                >
                  Tirer un autre nom
                </button>
              </div>
            ) : pseudoStatus === 'checking' ? (
              <p className="text-[11px] font-semibold text-[#A8957D]">Vérification de la disponibilité…</p>
            ) : pseudoStatus === 'available' ? (
              <p className="text-[11px] font-bold text-[#4ADE80]">Pseudo disponible</p>
            ) : null}
            <p className="text-xs leading-snug text-[#C8B092]">
              Un pseudo et une classe suffisent. La voie et l’apparence se changent plus tard, gratuitement.
            </p>
          </form>

          {/* Main Tabs: Classe vs Look */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#140F0B] p-1 border border-[#33261D]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('class');
              }}
              className={`min-h-[42px] rounded-xl font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'class'
                  ? 'bg-[#D94126] text-[#FFF8EE] shadow'
                  : 'text-[#C8B092] hover:text-[#FAF1E2]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              1. Classe
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('look');
              }}
              className={`min-h-[42px] rounded-xl font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'look'
                  ? 'bg-[#D94126] text-[#FFF8EE] shadow'
                  : 'text-[#C8B092] hover:text-[#FAF1E2]'
              }`}
            >
              <Palette className="h-4 w-4" />
              2. Apparence
            </button>
          </div>

          {/* TAB 1: CLASS PICKER */}
          {tab === 'class' && (
            <div className="space-y-3" data-testid="creator-class-grid">
              {/* Mobile Compact 5-Class Selector Pills (instant tap while watching sticky hero!) */}
              <div className="grid grid-cols-5 gap-1.5 sm:hidden">
                {STARTER_ORIGINS.map((origin) => {
                  const cls = COMBAT_CLASSES[origin.id];
                  const active = classId === origin.id;
                  return (
                    <button
                      key={origin.id}
                      type="button"
                      onClick={() => handleSelectClass(origin.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-2 px-1 transition-all cursor-pointer ${
                        active
                          ? 'border-[#FACC15] bg-[#2D1F15] shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                          : 'border-[#33261D] bg-[#211813]'
                      }`}
                    >
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-lg border"
                        style={{
                          backgroundColor: '#140F0B',
                          borderColor: active ? cls.accentColor : '#33261D',
                        }}
                      >
                        <WeaponIconSvg weaponId={origin.weapon} size={20} />
                      </div>
                      <span
                        className="text-[10px] font-extrabold leading-tight text-center break-words w-full"
                        style={{ color: active ? '#FEF08A' : '#C8B092' }}
                      >
                        {cls.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Active Class Detail Card */}
              <div className="sm:hidden rounded-2xl border-2 border-[#E8B54A]/60 bg-[#251A13] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: selectedClass.accentColor }}
                    />
                    <span className="font-display text-base font-extrabold text-[#FAF1E2]">
                      {selectedClass.name}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#140F0B] border border-[#3E2C1F] px-2 py-0.5 text-[10px] font-bold text-[#E8B54A]">
                    {selectedOrigin.role}
                  </span>
                </div>
                <p className="text-xs text-[#D6C2A5] leading-snug">
                  {selectedOrigin.description}
                </p>
              </div>

              {/* Desktop/Tablet 2-Column Class Grid */}
              <div className="hidden sm:grid sm:grid-cols-2 gap-3">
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
              </div>

              {/* Mobile/Tablet Stats + Starter Kit (moved inside Class tab so preview stays compact!) */}
              {buildPicker}
              <div className="lg:hidden">{statsAndKitCard}</div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTab('look');
                }}
                className="w-full rounded-2xl border border-dashed border-[#5C4533] bg-[#1B130E] hover:bg-[#261B14] p-3 text-center text-xs font-bold text-[#FEF08A] cursor-pointer"
              >
                Personnaliser le visage, la tenue et les couleurs
              </button>
            </div>
          )}

          {/* TAB 2: LOOK CUSTOMIZER (Sub-tabbed on mobile so zero scrolling is needed under the sticky hero!) */}
          {tab === 'look' && (
            <div className="rounded-2xl border border-[#33261D] bg-[#211813] p-3.5 sm:p-4 space-y-4">
              {/* Mobile Look Sub-Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#140F0B] p-1 border border-[#2E2219] lg:hidden">
                {(
                  [
                    { id: 'face' as const, label: 'Visage', Icon: User },
                    { id: 'style' as const, label: 'Tenue', Icon: Shirt },
                    { id: 'colors' as const, label: 'Couleurs', Icon: Palette },
                  ]
                ).map(({ id, label, Icon }) => {
                  const active = lookSubTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setLookSubTab(id);
                      }}
                      className={`min-h-[36px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E8B54A] text-[#1A120D]'
                          : 'text-[#B8A58E] hover:text-[#FAF1E2]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* SUB-SECTION 1: VISAGE (Coiffure, Barbe, Peinture) */}
              <div className={`space-y-3.5 ${lookSubTab === 'face' ? 'block' : 'hidden lg:block'}`}>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">Barbe</span>
                    <div className="grid grid-cols-3 gap-1.5">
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
                    <div className="grid grid-cols-3 gap-1.5">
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
              </div>

              {/* SUB-SECTION 2: TENUE & STYLE (Morphologie, Tenue, Accessoire) */}
              <div className={`space-y-3.5 ${lookSubTab === 'style' ? 'block' : 'hidden lg:block'}`}>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-extrabold text-[#E8B54A] mb-1.5">Tenue</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {OUTFIT_STYLES.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => updateAppearance({ outfitStyle: o.id })}
                          className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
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
                          className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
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
              </div>

              {/* SUB-SECTION 3: COULEURS (Pastilles tactiles agrandies) */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-0.5 ${lookSubTab === 'colors' ? 'grid' : 'hidden lg:grid'}`}>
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

      {/* Mobile Sticky Bottom CTA with 1-thumb Tab Shortcut */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#33261D] bg-[#140F0B]/95 backdrop-blur-md px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTab((t) => (t === 'class' ? 'look' : 'class'));
            }}
            className="min-h-[48px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#3E2D20] bg-[#241A14] px-3.5 text-xs font-extrabold text-[#FEF08A] cursor-pointer"
          >
            {tab === 'class' ? (
              <>
                <Palette className="h-4 w-4" />
                <span>Look</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Classe</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            data-testid="creator-submit-mobile"
            className="comic-btn flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#D94126] hover:bg-[#E84D31] px-4 font-display text-sm sm:text-base font-extrabold text-[#FFF8EE] cursor-pointer"
          >
            <Swords className="h-5 w-5" />
            ENTRER DANS L’ARÈNE
          </button>
        </div>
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
    <span className="block text-xs font-bold text-[#C8B092] mb-1.5">{label}</span>
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => {
        const active = selected.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            aria-label={`${label} ${c}`}
            aria-pressed={active}
            className={`h-9 w-9 sm:h-8 sm:w-8 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
              active ? 'border-[#FACC15] scale-110 ring-2 ring-[#FACC15]/45' : 'border-[#18110D]'
            }`}
            style={{ backgroundColor: c }}
          >
            {active && <Check className="h-4 w-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />}
          </button>
        );
      })}
    </div>
  </div>
);
