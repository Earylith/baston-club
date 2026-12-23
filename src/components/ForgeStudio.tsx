import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Dices,
  Dumbbell,
  Gem,
  Hammer,
  Lock,
  Palette,
  PawPrint,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  ACCESSORY_STYLES,
  BEARD_STYLES,
  CELL_COURTYARD_BG,
  CELL_COURTYARD_GROUND_RATIO,
  EYE_PALETTE,
  GEAR,
  getWeaponUpgradeCost,
  HAIR_PALETTE,
  HAIR_STYLES,
  OUTFIT_PRIMARY_PALETTE,
  OUTFIT_SECONDARY_PALETTE,
  OUTFIT_STYLES,
  SKIN_PALETTE,
  WAR_PAINT_STYLES,
  WEAPONS,
} from '../game/catalog';
import {
  COMBAT_CAPS,
  computePowerRating,
  getBruteCombatClass,
  getGearUpgradeCost,
  MAX_LEVEL,
  RARITY_META,
  NO_SHIELD_BONUS_LABEL,
} from '../game/balance';
import {
  getLeagueForLevel,
  randomAppearance,
} from '../game/bruteGenerator';
import {
  drawPet,
  drawSlashArc,
  FighterPose,
  PetPose,
} from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import { soundEngine } from '../game/soundEngine';
import { computeStageGroundLayout } from '../game/stageLayout';
import {
  describeMasteryPerRank,
  drillMastery,
  getMasteryDrillCost,
  getMasteryProgress,
  getMasteryXp,
  getMaxDrillRankForLevel,
  getNextDrillUnlockLevel,
  getWeaponMasteryBonuses,
  MASTERY_TIERS,
  MAX_MASTERY_RANK,
} from '../game/weaponMastery';
import { getPetLevel, getPetStage } from '../game/pets';
import { slotLabel } from '../game/describe';
import { Brute, BruteAppearance, GearId, WeaponId } from '../game/types';
import { WeaponIconSvg } from './BrutePortraitSvg';
import { PetKennel } from './PetKennel';
import { ForgeCraftingPanel } from './ForgeCraftingPanel';
import { TalentTreePanel } from './TalentTreePanel';
import { TrainingCamp } from './TrainingCamp';
import { EquipmentTab } from './EquipmentTab';
import { Gold, ScreenHeader, Tabs, Toast } from './kit';
import { screenDpr } from '../game/renderQuality';
import { pointLines } from '../game/points';

type AtelierTab = 'equip' | 'talents' | 'renfort' | 'mastery' | 'pets' | 'look' | 'camp';

interface ForgeStudioProps {
  brute: Brute;
  onUpdateBrute: (updated: Brute) => void;
  onGoArena: () => void;
  onGoShop: () => void;
  onRequestReset?: () => void;
}

const BUILD_OPTIONS: { id: BruteAppearance['build']; label: string }[] = [
  { id: 'agile', label: 'Agile' },
  { id: 'balanced', label: 'Équilibré' },
  { id: 'heavy', label: 'Colosse' },
];

export const ForgeStudio: React.FC<ForgeStudioProps> = ({
  brute,
  onUpdateBrute,
  onGoArena,
  onGoShop,
  onRequestReset,
}) => {
  const [activeTab, setActiveTab] = useState<AtelierTab>('equip');
  const [previewWeapon, setPreviewWeapon] = useState<WeaponId | null>(
    brute.favoriteWeapon ?? brute.weapons[0] ?? null
  );
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swingTimerRef = useRef(0);
  const bruteRef = useRef(brute);
  bruteRef.current = brute;
  const previewWeaponRef = useRef<WeaponId | null>(previewWeapon);
  previewWeaponRef.current = previewWeapon;
  const drawerScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    drawerScrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    setPreviewWeapon(brute.favoriteWeapon ?? brute.weapons[0] ?? null);
  }, [brute.favoriteWeapon, brute.id]);

  useEffect(() => {
    if (!feedbackToast) return;
    const id = setTimeout(() => setFeedbackToast(null), 2400);
    return () => clearTimeout(id);
  }, [feedbackToast]);

  const powerRating = useMemo(() => computePowerRating(brute), [brute]);
  const combatClass = useMemo(() => getBruteCombatClass(brute), [brute]);
  const league = useMemo(() => getLeagueForLevel(brute.level), [brute.level]);
  const ownedGear = brute.ownedGear ?? [];
  const equippedGear = brute.equippedGear ?? {};
  const weaponUpgrades = brute.weaponUpgrades ?? {};
  const gearUpgrades = brute.gearUpgrades ?? {};
  const shards = brute.shards ?? 0;

  // Live Courtyard Showcase Canvas (pinned above mobile scroll panel)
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
    let lastDraw = 0;
    let t = 0;
    let cachedW = 360;
    let cachedH = 220;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedW = Math.max(1, Math.round(rect.width || 360));
      cachedH = Math.max(1, Math.round(rect.height || 220));
      const dpr = screenDpr();
      canvas.width = Math.max(1, Math.floor(cachedW * dpr));
      canvas.height = Math.max(1, Math.floor(cachedH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDraw = 0;
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(canvas);
    handleResize();

    let petPose: PetPose | null = null;
    let petShown = '';
    const loop = (now: number) => {
      if (now - lastDraw < 33) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastDraw = now;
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
        targetGroundRatio: 0.84,
      });

      if (bgLoaded) {
        ctx.drawImage(bgImg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
        if (layout.foregroundFloorTop < h + 2) {
          const sy = Math.floor(bgImg.naturalHeight * 0.88);
          const sh = Math.max(2, bgImg.naturalHeight - sy);
          ctx.drawImage(
            bgImg,
            0,
            sy,
            bgImg.naturalWidth,
            sh,
            layout.bgLeft,
            layout.foregroundFloorTop - 2,
            layout.bgWidth,
            h - layout.foregroundFloorTop + 4
          );
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#9DD4EC');
        grad.addColorStop(0.65, '#F5DFAF');
        grad.addColorStop(1, '#CE9B5B');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.34);
      topScrim.addColorStop(0, 'rgba(24, 15, 10, 0.56)');
      topScrim.addColorStop(1, 'rgba(24, 15, 10, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, h * 0.34);

      const groundY = layout.screenGroundY;
      // scène en largeur (téléphone, écran moyen) ou en hauteur (colonne de gauche sur grand écran) :
      // en hauteur, le personnage est plus grand et le familier se serre contre lui
      const tall = h > w * 1.2;
      const stageScale = (tall ? Math.min(w / 165, h / 280) : Math.min(w / 320, h / 200)) * 0.96;
      const activeBrute = bruteRef.current;
      const weapon = previewWeaponRef.current;

      const swingProgress = swingTimerRef.current > 0 ? 1 - swingTimerRef.current / 0.52 : 0;
      const swingArc = swingTimerRef.current > 0 ? Math.sin(swingProgress * Math.PI) : 0;

      if (activeBrute.pets.length > 0) {
        const petId = activeBrute.pets[0];
        // la même pose d'une image à l'autre : c'est elle qui porte la respiration et les gestes de l'animal
        if (!petPose || petShown !== petId) {
          petShown = petId;
          petPose = { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, t };
        }
        petPose.x = w * 0.5 - (tall ? 46 : 84) * stageScale;
        petPose.t = t;
        petPose.stage = getPetStage(getPetLevel(activeBrute, petId));
        petPose.howl = swingArc > 0.05;
        drawPet(ctx, petId, petPose, groundY + 2, stageScale * (tall ? 0.54 : 0.62));
      }

      const armSwing =
        swingTimerRef.current > 0
          ? -2.2 + swingProgress * 3.1
          : -0.35 + Math.sin(t * 2.6) * 0.06;

      const pose: FighterPose = {
        x: w * 0.5 + (activeBrute.pets.length > 0 ? (tall ? 22 : 18) * stageScale : 0),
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
        classId: getBruteCombatClass(activeBrute).id,
        classCharges: 0,
      };

      const upgTier = weapon ? activeBrute.weaponUpgrades?.[weapon] ?? 0 : 0;
      drawBruteFrontInk(ctx, pose, activeBrute.appearance, weapon, groundY, stageScale, activeBrute.equippedGear, upgTier);

      if (swingTimerRef.current > 0 && swingProgress > 0.22 && swingProgress < 0.85) {
        const slashT = (swingProgress - 0.22) / 0.63;
        const color = weapon ? WEAPONS[weapon].accentColor : '#FAF1E2';
        drawSlashArc(
          ctx,
          pose.x - 34 * stageScale,
          groundY - 92 * stageScale,
          -1,
          58 * stageScale,
          slashT,
          color,
          true
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const triggerTestSwing = () => {
    swingTimerRef.current = 0.52;
    soundEngine.playWhoosh(true);
  };

  const updateAppearance = (patch: Partial<BruteAppearance>) => {
    soundEngine.playClick();
    swingTimerRef.current = 0.34;
    onUpdateBrute({
      ...brute,
      appearance: { ...brute.appearance, ...patch },
    });
  };

  const handleRandomizeLook = () => {
    soundEngine.playClick();
    swingTimerRef.current = 0.48;
    onUpdateBrute({
      ...brute,
      appearance: randomAppearance(Math.floor(Math.random() * 999999)),
    });
  };

  const handleEquipFavoriteWeapon = (weaponId: WeaponId) => {
    soundEngine.playWhoosh(false);
    setPreviewWeapon(weaponId);
    swingTimerRef.current = 0.52;
    onUpdateBrute({ ...brute, favoriteWeapon: weaponId });
    setFeedbackToast(`${WEAPONS[weaponId].name} équipée en arme principale`);
  };

  const handleUpgradeWeapon = (weaponId: WeaponId) => {
    const tier = weaponUpgrades[weaponId] ?? 0;
    if (tier >= COMBAT_CAPS.maxUpgradeTier) return;
    const cost = getWeaponUpgradeCost(weaponId, tier);
    if (brute.gold < cost) return;
    soundEngine.unlock();
    soundEngine.playParryPerfect();
    setPreviewWeapon(weaponId);
    swingTimerRef.current = 0.52;
    onUpdateBrute({
      ...brute,
      gold: brute.gold - cost,
      weaponUpgrades: { ...weaponUpgrades, [weaponId]: tier + 1 },
      favoriteWeapon: weaponId,
    });
    setFeedbackToast(`${WEAPONS[weaponId].name} forgée en +${tier + 1} !`);
  };

  const handleToggleGear = (gearId: GearId) => {
    const def = GEAR[gearId];
    if (!def) return;
    const isEquipped = equippedGear[def.slot] === gearId;
    soundEngine.playClick();
    swingTimerRef.current = 0.45;
    onUpdateBrute({
      ...brute,
      equippedGear: { ...equippedGear, [def.slot]: isEquipped ? null : gearId },
    });
    setFeedbackToast(isEquipped ? `${def.name} retiré` : `${def.name} équipé !`);
  };

  const handleUpgradeGear = (gearId: GearId) => {
    const def = GEAR[gearId];
    if (!def) return;
    const tier = gearUpgrades[gearId] ?? 0;
    if (tier >= COMBAT_CAPS.maxUpgradeTier) return;
    const cost = getGearUpgradeCost(gearId, tier);
    if (brute.gold < cost) return;
    soundEngine.unlock();
    soundEngine.playParryPerfect();
    swingTimerRef.current = 0.52;
    onUpdateBrute({
      ...brute,
      gold: brute.gold - cost,
      gearUpgrades: { ...gearUpgrades, [gearId]: tier + 1 },
      equippedGear: { ...equippedGear, [def.slot]: gearId },
    });
    setFeedbackToast(`${def.name} renforcé en +${tier + 1} !`);
  };

  const handleDrillMastery = () => {
    const prevXp = getMasteryXp(brute);
    const prevRank = getMasteryProgress(prevXp).rank;
    const updated = drillMastery(brute);
    if (!updated) return;
    const nextXp = getMasteryXp(updated);
    const nextRank = getMasteryProgress(nextXp).rank;
    const xpGained = Math.max(1, nextXp - prevXp);
    soundEngine.unlock();
    if (nextRank > prevRank) {
      soundEngine.playVictory();
      setFeedbackToast(`Maîtrise : rang ${nextRank} !`);
    } else {
      soundEngine.playCoin();
      setFeedbackToast(`Maîtrise +${xpGained} XP`);
    }
    swingTimerRef.current = 0.52;
    onUpdateBrute(updated);
  };

  const tabs: { id: AtelierTab; label: string; icon: React.ReactNode }[] = [
    { id: 'equip', label: 'Équipement', icon: <Shield className="w-3.5 h-3.5 shrink-0" /> },
    {
      id: 'talents',
      label: 'Talents',
      icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
    },
    { id: 'renfort', label: 'Forge', icon: <Hammer className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'mastery', label: 'Maîtrise', icon: <Award className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'pets', label: 'Familiers', icon: <PawPrint className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'look', label: 'Apparence', icon: <Palette className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'camp', label: 'Entraînement', icon: <Dumbbell className="w-3.5 h-3.5 shrink-0" /> },
  ];

  return (
    <main
      data-testid="forge-studio"
      className="w-full max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 lg:pt-5 pb-20 lg:pb-5 lg:h-dvh flex flex-col gap-3 lg:gap-4"
    >
      <ScreenHeader
        title="Atelier"
        subtitle={`${combatClass.name} · niveau ${brute.level} · IP ${powerRating}`}
        right={
          <span className="hidden items-center gap-3 lg:flex">
            <span className="inline-flex items-center gap-1 text-sm font-mono-num font-semibold text-[#7DD3FC]" title="Éclats de forge">
              <Gem className="w-4 h-4" />
              {shards}
            </span>
            <Gold value={brute.gold} className="text-base" />
          </span>
        }
      />
      <div className="flex-1 min-h-0 flex flex-col min-[87.5rem]:flex-row gap-3 lg:gap-4">
        <section className={`relative h-[180px] sm:h-[220px] ${activeTab === 'look' ? '' : activeTab === 'pets' ? 'hidden min-[87.5rem]:block' : 'lg:hidden min-[87.5rem]:block'} min-[87.5rem]:h-auto min-[87.5rem]:self-stretch min-[87.5rem]:w-[320px] 2xl:w-[400px] shrink-0 rounded-xl overflow-hidden border border-[#33261D] bg-[#D9B684]`}>
          <canvas ref={canvasRef} onClick={triggerTestSwing} data-testid="forge-canvas" className="absolute inset-0 w-full h-full cursor-pointer" />
          <div className="absolute top-2 right-2 flex gap-1.5">
            <button
              type="button"
              onClick={triggerTestSwing}
              aria-label="Tester un coup"
              className="h-8 px-2.5 rounded-lg bg-[#18120E]/80 text-[#F3E9D8] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#E2553A]" />
              Tester
            </button>
          </div>
          <div className="absolute left-2 right-2 bottom-2 flex items-center justify-between gap-2 pointer-events-none">
            <span className="min-h-7 py-1 px-2.5 rounded-md bg-[#18120E]/80 text-[11px] font-semibold text-[#F3E9D8] flex items-center leading-tight">
              {previewWeapon ? `${WEAPONS[previewWeapon].name}${(weaponUpgrades[previewWeapon] ?? 0) > 0 ? ` +${weaponUpgrades[previewWeapon]}` : ''}` : 'Mains nues'}
            </span>
          </div>
        </section>
        {feedbackToast && (
          <Toast>{feedbackToast}</Toast>
        )}

        <section className="flex-1 min-w-0 min-h-0 flex flex-col gap-3">
          <Tabs<AtelierTab>
            value={activeTab}
            onChange={(t) => {
              soundEngine.playClick();
              setActiveTab(t);
            }}
            tabs={tabs.map((t) => ({ id: t.id, label: t.label }))}
          />
          {activeTab === 'equip' ? (
            <EquipmentTab
              brute={brute}
              onUpdateBrute={onUpdateBrute}
              onPreviewWeapon={(wId) => {
                setPreviewWeapon(wId);
                swingTimerRef.current = 0.52;
              }}
              onGoShop={onGoShop}
            />
          ) : (
          <div ref={drawerScrollRef} className="theme-dark flex-1 min-h-0 lg:overflow-y-auto lg:pr-1 space-y-4 pb-2">
          {activeTab === 'talents' && (
            <TalentTreePanel brute={brute} onUpdateBrute={onUpdateBrute} onFeedback={setFeedbackToast} />
          )}

          {activeTab === 'look' && (
            <>
              {/* 5 Real Combat Classes & Active Passive */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4A3525] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#9A7B56]" />
                    <span>Identité verrouillée (Pseudo &amp; Classe)</span>
                  </span>
                  {onRequestReset && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onRequestReset();
                      }}
                      data-testid="forge-reset-btn"
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B9321A] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Nouvelle Brute (niveau 1)</span>
                    </button>
                  )}
                </div>

                {/* Locked Identity & Active Class Passive Card */}
                <div
                  data-testid="active-class-banner"
                  className="rounded-xl bg-[#241A15] text-[#FAF1E2] border border-[#E6A229]/75 px-3 py-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-display text-xs sm:text-sm font-extrabold text-[#FAF1E2] flex items-center gap-1.5">
                      <span>{brute.name}</span>
                      <span className="text-[#E6A229]">·</span>
                      <span className="text-[#FACC15]">{combatClass.name}</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#E6C79C]">
                      {equippedGear.shield
                        ? `${slotLabel('shield', combatClass.id)} : ${GEAR[equippedGear.shield]?.name}`
                        : `Mains libres (${NO_SHIELD_BONUS_LABEL})`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#E6D5BE] leading-snug">
                    <span className="font-bold text-[#FACC15]">{combatClass.passiveName} :</span> {combatClass.passiveDesc}
                  </p>
                  <p className="text-[10px] text-[#B8A188] flex items-center gap-1">
                    <Lock className="w-3 h-3 shrink-0 text-[#C9A87C]" />
                    <span>Le pseudo et la classe sont définitifs après la création. Personnalisez librement votre apparence ci-dessous.</span>
                  </p>
                </div>
              </div>

              <div>
                <span className="block text-xs font-extrabold text-[#4A3525] mb-1">Carrure</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUILD_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => updateAppearance({ build: b.id })}
                      className={`min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
                        brute.appearance.build === b.id
                          ? 'bg-[#D94126] text-white border-[#1E130D]'
                          : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/30 hover:border-[#2A1C14]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Face Details: Beard + War Paint */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">Barbe</span>
                  <div className="grid grid-cols-5 gap-1">
                    {BEARD_STYLES.map((b) => {
                      const active = (brute.appearance.beardStyle ?? 'none') === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateAppearance({ beardStyle: b.id })}
                          className={`min-h-[38px] px-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer break-words leading-snug ${
                            active
                              ? 'bg-[#241A15] text-[#FAF1E2] border-[#241A15]'
                              : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/25 hover:border-[#2A1C14]'
                          }`}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">
                    Peinture de Guerre
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {WAR_PAINT_STYLES.map((w) => {
                      const active = (brute.appearance.warPaint ?? 'none') === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => updateAppearance({ warPaint: w.id })}
                          className={`min-h-[38px] px-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer break-words leading-snug ${
                            active
                              ? 'bg-[#241A15] text-[#FAF1E2] border-[#241A15]'
                              : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/25 hover:border-[#2A1C14]'
                          }`}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">
                  Coiffure & Casque
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateAppearance({ hairStyle: h.id })}
                      className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                        brute.appearance.hairStyle === h.id
                          ? 'bg-[#241A15] text-[#FAF1E2] border-[#241A15]'
                          : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/25 hover:border-[#2A1C14]'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">Tenue</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {OUTFIT_STYLES.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => updateAppearance({ outfitStyle: o.id })}
                        className={`min-h-[38px] px-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          brute.appearance.outfitStyle === o.id
                            ? 'bg-[#241A15] text-[#FAF1E2] border-[#241A15]'
                            : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/25'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">
                    Accessoire
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {ACCESSORY_STYLES.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateAppearance({ accessory: a.id })}
                        className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer leading-tight ${
                          brute.appearance.accessory === a.id
                            ? 'bg-[#241A15] text-[#FAF1E2] border-[#241A15]'
                            : 'bg-[#FAF1E2] text-[#241811] border-[#2A1C14]/25'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                <ForgeSwatchRow
                  label="Peau"
                  colors={SKIN_PALETTE}
                  selected={brute.appearance.skinColor}
                  onSelect={(c) => updateAppearance({ skinColor: c })}
                />
                <ForgeSwatchRow
                  label="Cheveux"
                  colors={HAIR_PALETTE}
                  selected={brute.appearance.hairColor}
                  onSelect={(c) => updateAppearance({ hairColor: c })}
                />
                <ForgeSwatchRow
                  label="Yeux"
                  colors={EYE_PALETTE}
                  selected={brute.appearance.eyeColor ?? '#1B120C'}
                  onSelect={(c) => updateAppearance({ eyeColor: c })}
                />
                <ForgeSwatchRow
                  label="Tunique"
                  colors={OUTFIT_PRIMARY_PALETTE}
                  selected={brute.appearance.primaryColor}
                  onSelect={(c) => updateAppearance({ primaryColor: c })}
                />
                <ForgeSwatchRow
                  label="Bordure"
                  colors={OUTFIT_SECONDARY_PALETTE}
                  selected={brute.appearance.secondaryColor}
                  onSelect={(c) => updateAppearance({ secondaryColor: c })}
                />
              </div>
            </>
          )}

          {/* Maîtrise : jauge de carrière sur 20 rangs et 4 paliers (Niv. 1 -> 75). */}
          {activeTab === 'mastery' && (() => {
            const prog = getMasteryProgress(getMasteryXp(brute));
            const bonus = getWeaponMasteryBonuses(brute, brute.favoriteWeapon ?? brute.weapons[0] ?? null);
            const drillCost = getMasteryDrillCost(prog.rank);
            const maxDrillRank = getMaxDrillRankForLevel(brute.level);
            const drillCapped = !prog.isMax && prog.rank >= maxDrillRank;
            const nextDrillLvl = getNextDrillUnlockLevel(prog.rank);
            const canDrill = !prog.isMax && !drillCapped && brute.gold >= drillCost;
            const classId = brute.originId ?? 'gladiateur';
            const active: string[] = [`+${Math.round((bonus.damageMult - 1) * 1000) / 10} % de dégâts d’arme`];
            active.push(...pointLines(bonus, 1));
            if (bonus.postureBonus > 0) active.push(`+${bonus.postureBonus} Posture`);
            return (
              <div className="space-y-3" data-testid="weapon-mastery-panel">
                <div className="rounded-xl p-4 bg-[#FAF1E2] border border-[#2A1C14]/25 space-y-3" data-testid="mastery-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#1E130D]">Maîtrise du combat</h3>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold border"
                        style={{
                          backgroundColor: '#1E130D',
                          borderColor: prog.tier.color,
                          color: prog.tier.color,
                        }}
                      >
                        {prog.tier.label}
                      </span>
                    </div>
                    <span className="font-mono-num text-sm font-extrabold text-[#7C2D12]">
                      Rang {prog.rank}/{MAX_MASTERY_RANK}
                    </span>
                  </div>
                  <p className="text-xs text-[#5E4736] leading-snug">
                    Une progression de longue haleine du niveau 1 au niveau 75. Chaque rang : {describeMasteryPerRank(classId)}.
                  </p>
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#6E5440] mb-1">
                      <span>
                        {prog.isMax
                          ? 'Grand Maître Légendaire atteint !'
                          : `Prochain rang à ${prog.nextThreshold.toLocaleString('fr-FR')} XP`}
                      </span>
                      <span className="font-mono-num">{prog.xp.toLocaleString('fr-FR')} XP</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#DFC9A1] border border-[#2A1C14]/30 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${prog.pct}%`, backgroundColor: prog.tier.color === '#A8A29E' ? '#7C2D12' : prog.tier.color }}
                      />
                    </div>
                  </div>
                  <p className="text-xs font-bold text-[#15803D] leading-relaxed">Acquis : {active.join(' · ')}</p>

                  {/* 4 Paliers de carrière (R.5 / R.10 / R.15 / R.20) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {MASTERY_TIERS.map((tier) => {
                      const unlocked = prog.rank >= tier.milestoneRank;
                      return (
                        <div
                          key={tier.id}
                          className={`rounded-lg border px-2.5 py-2 text-xs ${
                            unlocked
                              ? 'bg-[#1E130D] text-[#FAF1E2]'
                              : 'bg-[#1B1410] border-[#33261D] text-[#A8957D]'
                          }`}
                          style={{ borderColor: unlocked ? tier.color : undefined }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-display font-extrabold"
                              style={{ color: unlocked ? tier.color : '#C9B59C' }}
                            >
                              {tier.label}
                            </span>
                            <span className="text-[10px] font-extrabold">
                              {unlocked ? 'Actif' : `Rang ${tier.milestoneRank}`}
                            </span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${unlocked ? 'text-[#E6D5BE]' : 'text-[#A8957D]'}`}>
                            {tier.milestoneBonusLabel}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#6E5440]">
                      Entraînement à l’or plafonné au Rang {maxDrillRank}/{MAX_MASTERY_RANK} à votre niveau (niveau {brute.level}).
                    </span>
                    <button
                      type="button"
                      disabled={!canDrill}
                      onClick={handleDrillMastery}
                      className={`shrink-0 min-h-[40px] px-3 rounded-lg font-display text-xs font-extrabold border inline-flex items-center gap-1.5 whitespace-nowrap ${
                        prog.isMax
                          ? 'bg-[#30241C] text-[#B7A48B] border-[#3A2C22] cursor-default'
                          : canDrill
                          ? 'comic-btn bg-[#241A15] hover:bg-[#382921] text-[#FAF1E2] cursor-pointer'
                          : 'bg-[#30241C] text-[#B7A48B] border-[#3A2C22] cursor-not-allowed'
                      }`}
                    >
                      {prog.isMax ? (
                        <span>Rang maximal</span>
                      ) : drillCapped ? (
                        <span>Niveau {nextDrillLvl} requis</span>
                      ) : (
                        <>
                          <Dumbbell className="w-3.5 h-3.5 text-[#FACC15]" />
                          <span>S’entraîner · {drillCost.toLocaleString('fr-FR')} or</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 2: FORGE +3 (Équiper et Renforcer vos Armes & Stuff possédés uniquement!) */}
          {activeTab === 'renfort' && (
            <div className="lg:h-full">
              {/* Section B: Owned Stuff Forging (+3), Gem Socketing, Runic Enchanting & Dismantling */}
              <ForgeCraftingPanel
                brute={brute}
                onUpdateBrute={(updated) => {
                  swingTimerRef.current = 0.45;
                  onUpdateBrute(updated);
                }}
                onToggleGear={handleToggleGear}
                onUpgradeGear={handleUpgradeGear}
                onGoShop={onGoShop}
                onFeedback={setFeedbackToast}
              />
            </div>
          )}

          {activeTab === 'pets' && <PetKennel variant="page" brute={brute} onUpdateBrute={onUpdateBrute} />}

          {activeTab === 'camp' && (
            <TrainingCamp
              brute={brute}
              onUpdateBrute={onUpdateBrute}
              onFeedback={setFeedbackToast}
              onClickSound={() => soundEngine.playClick()}
              onTrained={() => {
                soundEngine.playCoin();
                swingTimerRef.current = 0.52;
              }}
            />
          )}
          </div>
          )}
        </section>
      </div>
    </main>
  );
};

const ForgeSwatchRow: React.FC<{
  label: string;
  colors: string[];
  selected: string;
  onSelect: (color: string) => void;
}> = ({ label, colors, selected, onSelect }) => (
  <div>
    <span className="block text-xs font-extrabold text-[#4A3525] mb-1.5">{label}</span>
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onSelect(c)}
          aria-label={`${label} ${c}`}
          className={`w-7 h-7 rounded-lg border cursor-pointer transition-transform ${
            selected === c
              ? 'border-[#1E130D] scale-110 ring-2 ring-[#D94126]'
              : 'border-[#2A1C14]/40'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  </div>
);
