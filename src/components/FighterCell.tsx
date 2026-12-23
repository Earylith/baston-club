import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Crown,
  Flame,
  Gift,
  Hammer,
  PawPrint,
  Plus,
  Share2,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  CELL_COURTYARD_BG,
  CELL_COURTYARD_GROUND_RATIO,
  GEAR,
  LEAGUES,
  PETS,
  SKILLS,
  STARTER_ORIGINS,
  WEAPONS,
} from '../game/catalog';
import {
  COMBAT_CLASSES,
  computePowerRating,
  getBruteCombatClass,
  MAX_LEVEL,
  RARITY_META,
} from '../game/balance';
import { describeRecord, slotLabel } from '../game/describe';
import {
  computeEffectiveStats,
  getLeagueForLevel,
  getXpForNextLevel,
} from '../game/bruteGenerator';
import { computeActiveGearSets } from '../game/gearSets';
import {
  canClaimDailyChest,
  CHEST_TIER_ORDER,
  CHEST_TIERS,
  DAILY_STREAK_PLAN,
  getChestInventory,
  getChestPityProgress,
  getDailyStreakDayPlan,
  getNextDailyStreak,
  VICTORY_CHEST_WINS_TARGET,
} from '../game/dailyChest';
import { drawPet, FighterPose, PetPose } from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import {
  getQuestCurrentValue,
  getQuestsForBrute,
  isQuestClaimable,
} from '../game/quests';
import { soundEngine } from '../game/soundEngine';
import { computeStageGroundLayout, poserDecor } from '../game/stageLayout';
import {
  CharacterSlot,
  getUnlockedRosterSlots,
  MAX_ROSTER_SLOTS,
  THIRD_SLOT_UNLOCK_LEVEL,
} from '../game/storage';
import {
  Brute,
  BuildClassId,
  DailyChestState,
  FureurState,
  GearSlot,
  QuestProgress,
  Rarity,
  WeaponId,
} from '../game/types';
import { FUREUR_CONFIG } from '../game/fureur';
import { BrutePortraitSvg, GearIconSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FullCombatStatsPanel } from './FullCombatStatsPanel';
import { FureurBadge } from './FureurBadge';
import { GameGuideModal, GuideTab } from './GameGuideModal';
import { FirstFightHint } from './Training';
import { PetKennel, PetLevelTrack } from './PetKennel';
import { computeFullCombatStats } from '../game/combatStats';
import { buildChallengeUrl, checkPseudoAvailability, DEFAULT_ELO, formatPseudo, formatPseudoLive, getLadderTier, publishBruteSnapshot } from '../game/pvpService';
import { STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import { getMaxPetLevelForBrute, getPetLevel, getPetStage, getPetUpgradeCost, MAX_PET_LEVEL, PET_STAGE_LABELS } from '../game/pets';
import { ajusterToile, screenDpr } from '../game/renderQuality';
import { Btn, Panel, PanelTitle } from './kit';

interface FighterCellProps {
  brute: Brute;
  roster: CharacterSlot[];
  activeCharacterId: string;
  questProgress: QuestProgress;
  dailyChest: DailyChestState;
  fureur?: FureurState;
  nowTick?: number;
  onUpdateBrute: (updated: Brute) => void;
  onSwitchCharacter: (targetId: string) => void;
  onCreateCharacter: (name: string, classId: BuildClassId) => void;
  onDeleteCharacter: (targetId: string) => void;
  onClaimQuest: (questId: string) => void;
  onOpenDailyChest: () => void;
  onOpenVictoryChest: () => void;
  onOpenColoredChest: (rarity: Rarity) => void;
  onOpenForge: () => void;
  onOpenShop: () => void;
  onGoArena: () => void;
  onOpenLadder?: () => void;
  onQuickFight: () => void;
  onOpenLevelUp?: () => void;
  /** il sort du combat guidé : on lui montre où trouver son premier adversaire */
  firstFightHint?: boolean;
  onCloseFirstFightHint?: () => void;
  onReplayTraining?: () => void;
  /** niveaux gagnés et pas encore pris : on peut tous les rattraper d'ici */
  pendingLevels?: number;
}

type CellInfoTab = 'stats' | 'stuff' | 'spells' | 'pets';

/** Défis affichés d'office dans le bloc Progression ; les autres se déplient. */
const QUESTS_SHOWN = 4;

type QuestFilter = 'all' | 'class' | 'general';

const CELL_INFO_TABS: { id: CellInfoTab; label: string }[] = [
  { id: 'stats', label: 'Stats' },
  { id: 'stuff', label: 'Équipement' },
  { id: 'spells', label: 'Sorts' },
  { id: 'pets', label: 'Familiers' },
];

export const FighterCell: React.FC<FighterCellProps> = ({
  brute,
  roster,
  activeCharacterId,
  questProgress,
  dailyChest,
  fureur,
  nowTick = Date.now(),
  onUpdateBrute,
  onSwitchCharacter,
  onCreateCharacter,
  onDeleteCharacter,
  onClaimQuest,
  onOpenDailyChest,
  onOpenVictoryChest,
  onOpenColoredChest,
  onOpenForge,
  onOpenShop,
  onGoArena,
  onOpenLadder,
  onQuickFight,
  onOpenLevelUp,
  firstFightHint = false,
  onCloseFirstFightHint,
  onReplayTraining,
  pendingLevels = 0,
}) => {
  const [previewWeaponIdx, setPreviewWeaponIdx] = useState(0);
  const [infoTab, setInfoTab] = useState<CellInfoTab>('stats');
  const [showAllQuests, setShowAllQuests] = useState(false);
  const [questFilter, setQuestFilter] = useState<QuestFilter>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [createNameError, setCreateNameError] = useState<string | null>(null);
  const [creatingChar, setCreatingChar] = useState(false);
  const [selectedStatKey, setSelectedStatKey] = useState<string | null>(null);
  const [showPets, setShowPets] = useState(false);
  const [showFullStats, setShowFullStats] = useState(false);
  const [newClassId, setNewClassId] = useState<BuildClassId>('arcaniste');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flexTimerRef = useRef(0);

  const bruteRef = useRef(brute);
  bruteRef.current = brute;
  const weaponIdxRef = useRef(previewWeaponIdx);
  weaponIdxRef.current = previewWeaponIdx;

  // Quand l'arme principale (favoriteWeapon) ou l'arsenal change (ex. montée de niveau, forge),
  // affiche immédiatement la nouvelle arme équipée dans la Cellule sans recharger la page !
  useEffect(() => {
    setPreviewWeaponIdx(0);
    weaponIdxRef.current = 0;
    flexTimerRef.current = 0.42;
  }, [brute.favoriteWeapon, brute.weapons.length, brute.id]);

  const effectiveStats = computeEffectiveStats(brute);
  const fullCombatStats = computeFullCombatStats(brute);
  const powerRating = computePowerRating(brute);
  const combatClass = getBruteCombatClass(brute);
  const league = getLeagueForLevel(brute.level);
  const isMaxLevel = brute.level >= MAX_LEVEL;
  const xpNeeded = getXpForNextLevel(brute.level);
  const xpPct = isMaxLevel ? 100 : Math.min(100, Math.round((brute.xp / Math.max(1, xpNeeded)) * 100));
  const canLevelUp = !isMaxLevel && brute.xp >= xpNeeded;

  const dailyReady = canClaimDailyChest(dailyChest);
  const nextDailyStreak = getNextDailyStreak(dailyChest);
  const displayStreakDay = dailyReady
    ? ((nextDailyStreak - 1) % 7) + 1
    : dailyChest.streak > 0
    ? ((dailyChest.streak - 1) % 7) + 1
    : 1;
  const victoryPct = Math.min(
    100,
    Math.round((dailyChest.victoryWinsProgress / VICTORY_CHEST_WINS_TARGET) * 100)
  );

  // Défis applicables au combattant (généraux + défis exclusifs à sa classe)
  const availableQuests = getQuestsForBrute(brute);
  const claimedAvailableCount = availableQuests.filter((q) =>
    questProgress.claimedQuestIds.includes(q.id)
  ).length;
  const classQuestsRemaining = availableQuests.filter(
    (q) => Boolean(q.classId) && !questProgress.claimedQuestIds.includes(q.id)
  );
  const classQuestsClaimable = classQuestsRemaining.some((q) =>
    isQuestClaimable(q, brute, questProgress)
  );
  const generalQuestsRemaining = availableQuests.filter(
    (q) => !q.classId && !questProgress.claimedQuestIds.includes(q.id)
  );

  const questRatio = (q: (typeof availableQuests)[number]) =>
    Math.min(1, getQuestCurrentValue(brute, questProgress, q.metric) / Math.max(1, q.target));
  const filteredUnclaimedQuests = availableQuests.filter((q) => {
    if (questProgress.claimedQuestIds.includes(q.id)) return false;
    if (questFilter === 'class') return Boolean(q.classId);
    if (questFilter === 'general') return !q.classId;
    return true;
  });
  const sortedQuests = filteredUnclaimedQuests.sort((a, b) => {
    const ac = isQuestClaimable(a, brute, questProgress) ? 0 : 1;
    const bc = isQuestClaimable(b, brute, questProgress) ? 0 : 1;
    return ac - bc || questRatio(b) - questRatio(a);
  });
  const visibleQuests = showAllQuests ? sortedQuests : sortedQuests.slice(0, QUESTS_SHOWN);
  const nextLeague = LEAGUES.find((l) => l.minLevel > brute.level) ?? null;

  // Live Courtyard Fighter Showcase Canvas (locked onto courtyard cobblestones)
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
    let cachedH = 260;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedW = Math.max(1, Math.round(rect.width || 360));
      cachedH = Math.max(1, Math.round(rect.height || 260));
      ajusterToile(canvas, ctx, cachedW, cachedH, screenDpr());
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
      if (flexTimerRef.current > 0) {
        flexTimerRef.current = Math.max(0, flexTimerRef.current - dt);
      }

      const w = cachedW;
      const h = cachedH;

      const layout = computeStageGroundLayout({
        canvasW: w,
        canvasH: h,
        imgGroundRatio: CELL_COURTYARD_GROUND_RATIO,
        targetGroundRatio: 0.76,
      });

      if (bgLoaded) {
        poserDecor(ctx, bgImg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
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

      // les pieds restent au-dessus de la barre de niveau posée en bas de la scène
      const groundY = Math.min(layout.screenGroundY, h - 66);
      const flexP = flexTimerRef.current > 0 ? Math.sin((flexTimerRef.current / 0.55) * Math.PI) : 0;
      const activeBrute = bruteRef.current;
      const fav =
        activeBrute.favoriteWeapon && activeBrute.weapons.includes(activeBrute.favoriteWeapon)
          ? activeBrute.favoriteWeapon
          : activeBrute.weapons[0] ?? null;
      const orderedWeapons = fav
        ? [fav, ...activeBrute.weapons.filter((w) => w !== fav)]
        : activeBrute.weapons;
      const previewWeapon: WeaponId | null =
        orderedWeapons.length > 0
          ? orderedWeapons[weaponIdxRef.current % orderedWeapons.length]
          : null;

      // grand écran : le personnage prend plus de place, son arme et son familier tiennent encore dans la scène
      const stageScale = Math.min(w / 275, h / 255) * 1.04;

      if (activeBrute.pets.length > 0) {
        const petId = activeBrute.pets[0];
        // la même pose d'une image à l'autre : c'est elle qui porte la respiration et les gestes de l'animal
        if (!petPose || petShown !== petId) {
          petShown = petId;
          petPose = { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, t };
        }
        petPose.x = w * 0.5 - 84 * stageScale;
        petPose.t = t;
        petPose.stage = getPetStage(getPetLevel(activeBrute, petId));
        petPose.howl = flexP > 0.05;
        drawPet(ctx, petId, petPose, groundY + 2, stageScale * 0.66);
      }

      const pose: FighterPose = {
        x: w * 0.5 + (activeBrute.pets.length > 0 ? 22 * stageScale : 0),
        y: flexP * 20,
        facing: 1,
        scaleX: 1 + flexP * 0.08,
        scaleY: 1 - flexP * 0.05,
        bodyLean: flexP * 0.16,
        walkCycle: 0,
        armSwing: -0.35 - flexP * 1.9,
        offArmAngle: 0.25 - flexP * 0.6,
        breath: t * 3.4,
        expression: flexP > 0.2 ? 'fierce' : 'idle',
        hitFlash: 0,
        furieAura: flexP * 0.65,
        netted: false,
        koAngle: 0,
        capeWave: t * 4.5,
        classId: getBruteCombatClass(activeBrute).id,
        classCharges: 0,
      };

      const upgTier = previewWeapon ? activeBrute.weaponUpgrades?.[previewWeapon] ?? 0 : 0;
      drawBruteFrontInk(
        ctx,
        pose,
        activeBrute.appearance,
        previewWeapon,
        groundY,
        stageScale,
        activeBrute.equippedGear,
        upgTier
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const triggerFlex = () => {
    flexTimerRef.current = 0.55;
    if (brute.weapons.length > 1) {
      setPreviewWeaponIdx((i) => (i + 1) % brute.weapons.length);
    }
    soundEngine.playWhoosh(false);
  };

  const chestInv = getChestInventory(dailyChest);
  const ownedChestTiers = CHEST_TIER_ORDER.filter((rarity) => chestInv[rarity] > 0);
  const chestPity = getChestPityProgress(dailyChest);

  // Onglets de la fiche : flèches gauche/droite, Début, Fin.
  const handleInfoTabKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const ids = CELL_INFO_TABS.map((t) => t.id);
    const i = ids.indexOf(infoTab);
    let next = i;
    if (e.key === 'ArrowRight') next = (i + 1) % ids.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + ids.length) % ids.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ids.length - 1;
    else return;
    e.preventDefault();
    setInfoTab(ids[next]);
    document.getElementById(`cell-tab-${ids[next]}`)?.focus();
  };

  const activePet = brute.pets[0];
  const petLevel = activePet ? getPetLevel(brute, activePet) : 1;
  const petCap = getMaxPetLevelForBrute(brute.level);
  const petCost = getPetUpgradeCost(petLevel);
  const petReady = !!activePet && petLevel < petCap && brute.gold >= petCost.gold && (brute.shards ?? 0) >= petCost.shards;
  const openPets = () => {
    soundEngine.playClick();
    setShowPets(true);
  };

  const handleConfirmCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingChar) return;
    const cleaned = formatPseudo(newName);
    if (cleaned.length < 2) {
      setCreateNameError('Choisissez un pseudo unique (2 à 12 caractères).');
      return;
    }
    setNewName(cleaned);
    setCreatingChar(true);
    setCreateNameError(null);
    const check = await checkPseudoAvailability(cleaned, {
      localRoster: roster.map((s) => ({ id: s.brute.id, name: s.brute.name })),
    });
    setCreatingChar(false);
    if (!check.available) {
      setCreateNameError(check.reason ?? 'Ce pseudo est déjà pris.');
      return;
    }
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onCreateCharacter(cleaned, newClassId);
    setNewName('');
    setCreateNameError(null);
    setShowCreateModal(false);
  };

  const statList: { k: string; label: string; short: string; v: number; c: string; hint?: string }[] = [
    { k: 'hp', label: 'PV', short: 'PV', v: effectiveStats.hp, c: '#E05A44', hint: STAT_GUIDE_BY_KEY.hp.summary },
    { k: 'str', label: 'Force', short: 'FOR', v: effectiveStats.strength, c: '#E8A33A', hint: STAT_GUIDE_BY_KEY.strength.summary },
    { k: 'agi', label: 'Agilité', short: 'AGI', v: effectiveStats.agility, c: '#4CB672', hint: STAT_GUIDE_BY_KEY.agility.summary },
    { k: 'spd', label: 'Rapidité', short: 'VIT', v: effectiveStats.speed, c: '#4A9AD8', hint: STAT_GUIDE_BY_KEY.speed.summary },
    {
      k: 'int',
      label: 'Intelligence',
      short: 'INT',
      v: effectiveStats.intelligence ?? 0,
      c: '#9B7BF0',
      hint: STAT_GUIDE_BY_KEY.intelligence.summary,
    },
  ];
  const completedDays = dailyReady ? dailyChest.streak % 7 : ((dailyChest.streak - 1) % 7) + 1;
  const todayPlan = getDailyStreakDayPlan(displayStreakDay);
  const nextTomorrowDay = (displayStreakDay % 7) + 1;
  const tomorrowPlan = getDailyStreakDayPlan(nextTomorrowDay);
  const [selectedStreakDay, setSelectedStreakDay] = useState<number>(displayStreakDay);
  const inspectedDayPlan = getDailyStreakDayPlan(selectedStreakDay);
  const msUntilTomorrow = (() => {
    const d = new Date(nowTick);
    const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, nextMidnight.getTime() - nowTick);
  })();
  const resetHours = Math.floor(msUntilTomorrow / 3_600_000);
  const resetMins = Math.floor((msUntilTomorrow % 3_600_000) / 60_000);
  const resetCountdown = `${resetHours}h ${String(resetMins).padStart(2, '0')}m`;
  const [rosterOpen, setRosterOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [challengeToast, setChallengeToast] = useState<string | null>(null);
  const [claimedQuestToast, setClaimedQuestToast] = useState<{
    title: string;
    gold: number;
    xp: number;
    shards: number;
  } | null>(null);

  const handleClaimQuestWithFeedback = (q: (typeof availableQuests)[number]) => {
    onClaimQuest(q.id);
    setClaimedQuestToast({
      title: q.title,
      gold: q.rewardGold,
      xp: q.rewardXp,
      shards: q.rewardShards ?? 0,
    });
    window.setTimeout(() => {
      setClaimedQuestToast((prev) => (prev?.title === q.title ? null : prev));
    }, 4500);
  };

  const handleShareChallenge = async () => {
    soundEngine.playClick();
    const url = buildChallengeUrl(brute.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 2600);
    } catch {
      window.prompt('Partagez ce lien de défi à vos amis :', url);
    }
    const published = await publishBruteSnapshot(brute);
    setChallengeToast(
      published
        ? 'Lien de défi copié ! Partagez-le à vos amis pour qu’ils affrontent ce combattant.'
        : 'Lien copié ! Connectez votre compte (bouton Compte) pour que votre ami puisse vous affronter en ligne.'
    );
    window.setTimeout(() => setChallengeToast(null), 5000);
  };

  return (
    <main
      data-testid="cell-view"
      className="w-full max-w-[1280px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 lg:pt-5 pb-20 lg:pb-5 lg:h-dvh flex flex-col gap-3 lg:gap-4"
    >
      {/* En-tête : la brute active, et le sélecteur de brutes */}
      {challengeToast && (
        <div
          role="status"
          className="rounded-xl bg-[#261B14] border border-[#E8B54A]/50 px-3.5 py-2 text-xs text-[#FEF08A] flex items-center justify-between gap-2 shrink-0"
        >
          <span>{challengeToast}</span>
          <button
            type="button"
            onClick={() => setChallengeToast(null)}
            className="text-[#A8957D] hover:text-[#FAF1E2] font-bold cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <header className="relative flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
        <div className="min-w-0 flex-1 basis-[170px]">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl lg:text-2xl font-extrabold tracking-tight text-[#F3E9D8] leading-tight">{brute.name}</h1>
            {onOpenLadder && (() => {
              const elo = brute.elo ?? DEFAULT_ELO;
              const tier = getLadderTier(elo);
              return (
                <button
                  type="button"
                  data-testid="cell-ladder-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenLadder();
                  }}
                  title="Ouvrir le classement des 50 premiers"
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold transition-colors hover:brightness-110 cursor-pointer"
                  style={{
                    borderColor: `${tier.color}66`,
                    color: tier.color,
                    backgroundColor: `${tier.color}18`,
                  }}
                >
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span>{tier.label} · {elo} ELO</span>
                  <ChevronRight className="h-3 w-3 shrink-0 text-[#FAF1E2]/70" aria-hidden="true" />
                </button>
              );
            })()}
          </div>
          <p className="text-xs lg:text-sm text-[#A8957D] leading-snug mt-0.5">
            <span style={{ color: combatClass.auraColor }}>{combatClass.name}</span> · niveau {brute.level} · {league.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleShareChallenge}
            data-testid="cell-share-challenge-btn"
            title="Copier un lien pour défier un ami"
            className="h-10 px-3 rounded-full bg-[#211813] border border-[#E8B54A]/45 hover:border-[#E8B54A] flex items-center gap-1.5 text-xs font-bold text-[#FEF08A] cursor-pointer"
          >
            {copiedChallenge ? (
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <Share2 className="w-3.5 h-3.5 text-[#E8B54A]" />
            )}
            <span className="hidden sm:inline">{copiedChallenge ? 'Lien copié !' : 'Défier un ami'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setGuideTab('classes');
            }}
            data-testid="cell-guide-btn"
            title="Guide détaillé des 5 classes et des 5 statistiques"
            className="h-10 px-3 rounded-full bg-[#211813] border border-[#33261D] hover:border-[#5A4535] flex items-center gap-1.5 text-xs font-semibold text-[#E6D5BE] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="hidden md:inline">Guide</span>
          </button>

          <div className="sm:relative" data-testid="roster-bar">
          <button
            type="button"
            aria-expanded={rosterOpen}
            onClick={() => {
              soundEngine.playClick();
              setRosterOpen((o) => !o);
              setConfirmDeleteId(null);
            }}
            className="h-10 pl-1.5 pr-3 rounded-full bg-[#211813] border border-[#33261D] hover:border-[#5A4535] flex items-center gap-2 cursor-pointer"
          >
            <span className="flex -space-x-2">
              {roster.slice(0, 3).map((s) => (
                <span key={s.id} className="rounded-full ring-2 ring-[#211813] overflow-hidden">
                  <BrutePortraitSvg appearance={s.brute.appearance} equippedGear={s.brute.equippedGear} size={28} />
                </span>
              ))}
            </span>
            <span className="text-sm font-semibold text-[#F3E9D8]">Mes brutes</span>
            <span className="text-xs text-[#958169] font-mono-num">
              {roster.length}/{getUnlockedRosterSlots(roster)}
            </span>
          </button>
          {rosterOpen && (
            <div className="absolute inset-x-0 top-full z-40 mt-1.5 rounded-xl sm:inset-x-auto sm:right-0 sm:top-12 sm:mt-0 sm:w-72 bg-[#211813] border border-[#33261D] shadow-xl shadow-black/50 p-1.5">
              {roster.map((slot) => {
                const isActive = slot.id === activeCharacterId;
                const sc = getBruteCombatClass(slot.brute);
                return (
                  <div key={slot.id} className={`flex items-center gap-1 rounded-lg ${isActive ? 'bg-[#2A1F18]' : 'hover:bg-[#2A1F18]'}`}>
                    <button
                      type="button"
                      data-testid={`roster-slot-${slot.id}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setRosterOpen(false);
                        onSwitchCharacter(slot.id);
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2.5 p-2 text-left cursor-pointer"
                    >
                      <BrutePortraitSvg appearance={slot.brute.appearance} equippedGear={slot.brute.equippedGear} size={34} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#F3E9D8] break-words leading-snug">{slot.brute.name}</span>
                        <span className="block text-xs text-[#A8957D] break-words leading-snug">
                          <span style={{ color: sc.auraColor }}>{sc.name}</span> · niveau {slot.brute.level}
                        </span>
                      </span>
                      {isActive && <Check className="w-4 h-4 text-[#E2553A] ml-auto shrink-0" />}
                    </button>
                    {roster.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Supprimer ${slot.brute.name}`}
                        title={confirmDeleteId === slot.id ? 'Cliquer encore pour confirmer' : 'Supprimer'}
                        onClick={() => {
                          soundEngine.playClick();
                          if (confirmDeleteId === slot.id) {
                            onDeleteCharacter(slot.id);
                            setConfirmDeleteId(null);
                          } else setConfirmDeleteId(slot.id);
                        }}
                        className={`mr-1.5 h-8 px-2 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                          confirmDeleteId === slot.id ? 'bg-[#B91C1C] text-white' : 'text-[#958169] hover:text-[#F87171]'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {confirmDeleteId === slot.id && 'Confirmer'}
                      </button>
                    )}
                  </div>
                );
              })}
              {roster.length < getUnlockedRosterSlots(roster) ? (
                <button
                  type="button"
                  data-testid="add-character-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    const used = new Set(roster.map((s) => getBruteCombatClass(s.brute).id));
                    setNewClassId(STARTER_ORIGINS.find((o) => !used.has(o.id))?.id ?? 'arcaniste');
                    setNewName('');
                    setRosterOpen(false);
                    setShowCreateModal(true);
                  }}
                  className="mt-1 w-full h-10 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold text-[#E8B54A] hover:bg-[#2A1F18] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Nouvelle brute
                </button>
              ) : roster.length < MAX_ROSTER_SLOTS ? (
                <div
                  data-testid="locked-third-slot"
                  className="mt-1 w-full rounded-lg border border-dashed border-[#3B2B1E] bg-[#18110D] px-2.5 py-2 text-center text-[11px] font-semibold text-[#9A8670]"
                >
                  3e personnage débloqué au <span className="text-[#E8B54A]">niveau {THIRD_SLOT_UNLOCK_LEVEL}</span>{' '}
                  <span className="font-mono-num">(votre plus haut niveau : {Math.max(1, ...roster.map((s) => s.brute.level))})</span>
                </div>
              ) : null}
            </div>
          )}
          </div>
        </div>
      </header>

      {/* Rappel du coffre du jour sur téléphone ; sur ordinateur, sa carte est déjà à l'écran */}
      {dailyReady && (
        <div
          data-testid="daily-streak-hero-banner"
          className="lg:hidden rounded-xl border border-[#E8B54A]/70 bg-[#2A1F12] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: `${CHEST_TIERS[todayPlan.rarity].hex}26`,
                borderColor: `${CHEST_TIERS[todayPlan.rarity].hex}99`,
              }}
            >
              {displayStreakDay === 7 ? (
                <Crown className="w-5 h-5 text-[#FACC15]" />
              ) : (
                <Gift className="w-5 h-5" style={{ color: CHEST_TIERS[todayPlan.rarity].glowHex }} />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-[#FEF08A] leading-tight">
                Défi Quotidien · Jour {displayStreakDay}/7 prêt !{' '}
                <span style={{ color: CHEST_TIERS[todayPlan.rarity].glowHex }}>
                  {CHEST_TIERS[todayPlan.rarity].name}
                </span>
              </p>
              <p className="text-[11px] text-[#E6D5BE] leading-snug">
                Revenez chaque jour (24h) pour grimper jusqu’au <strong className="text-[#FACC15]">Coffre Solaire Légendaire</strong> (Jour 7) !
              </p>
            </div>
          </div>
          <Btn kind="gold" size="sm" onClick={onOpenDailyChest} data-testid="open-daily-chest-banner-btn">
            <Gift className="w-4 h-4" />
            Ouvrir Jour {displayStreakDay}
          </Btn>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)] gap-3 lg:gap-4">
        {/* La scène et l'action principale */}
        <section className="min-h-0 flex flex-col gap-3">
          <div className="relative h-[clamp(230px,34dvh,300px)] sm:h-[340px] lg:h-auto lg:flex-1 lg:min-h-[300px] rounded-xl overflow-hidden border border-[#33261D] bg-[#D9B684]">
            <canvas ref={canvasRef} onClick={triggerFlex} data-testid="cell-canvas" className="absolute inset-0 w-full h-full cursor-pointer" />
            <button
              type="button"
              data-testid="cell-pet-chip"
              onClick={openPets}
              className="absolute left-3 top-3 min-h-[44px] min-w-[44px] justify-center rounded-lg bg-[#18120E]/85 hover:bg-[#241B15] border border-[#5A4535] p-1.5 sm:pl-2 sm:pr-3 inline-flex items-center gap-2 text-xs font-bold text-[#F3E9D8] cursor-pointer"
            >
              {activePet ? <PetIconSvg petId={activePet} size={30} stage={getPetStage(petLevel)} /> : <PawPrint className="w-4 h-4 text-[#E8B54A]" />}
              {petReady && (
                <span aria-hidden className="sm:hidden absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#18120E] bg-[#E8B54A] text-[#1E130D]">
                  <ArrowUp className="h-3 w-3" strokeWidth={3.5} />
                </span>
              )}
              {/* sur téléphone, l'image suffit : l'étiquette cacherait l'arme levée */}
              <span className="sr-only sm:not-sr-only text-left leading-tight">
                <span className="block">{activePet ? PETS[activePet].name : 'Aucun familier'}</span>
                <span className="block text-[11px] font-semibold text-[#E8B54A]">
                  {activePet ? (petReady ? 'Entraînement possible' : `Niveau ${petLevel}`) : 'En choisir un'}
                </span>
              </span>
            </button>
            <div className="absolute left-3 right-3 bottom-3 rounded-lg bg-[#18120E]/80 px-3 py-2">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-[#F3E9D8]">{isMaxLevel ? 'Niveau maximum' : `Niveau ${brute.level}`}</span>
                <span className="font-mono-num text-[#C9B59C]">
                  {isMaxLevel ? '' : pendingLevels > 0 ? `+${pendingLevels} à prendre` : `${brute.xp} / ${xpNeeded} XP`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#120C09] overflow-hidden">
                <div className="h-full rounded-full bg-[#E8B54A] transition-all duration-300" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          {canLevelUp && onOpenLevelUp && (
            <Btn kind="gold" size="lg" block onClick={onOpenLevelUp} className="shrink-0" data-testid="cell-levelup">
              <Sparkles className="w-5 h-5" />
              {pendingLevels > 1
                ? `${pendingLevels} niveaux à prendre : du ${brute.level + 1} au ${brute.level + pendingLevels}`
                : 'Nouveau niveau : choisir une amélioration'}
            </Btn>
          )}

          {fureur && (
            <div className="flex items-center justify-between gap-2 shrink-0">
              <FureurBadge fureur={fureur} now={nowTick} />
              <span className="text-xs text-[#A8957D]">+1 toutes les 24 min, +{FUREUR_CONFIG.levelUpBonus} par niveau</span>
            </div>
          )}

          {firstFightHint && onCloseFirstFightHint && <FirstFightHint onClose={onCloseFirstFightHint} />}

          <div className="grid grid-cols-[1fr_auto] gap-2 shrink-0">
            <Btn kind="primary" size="lg" block onClick={onGoArena} data-testid="cell-fight" className={firstFightHint ? 'lesson-go' : ''}>
              <Swords className="w-5 h-5" />
              Combattre
            </Btn>
            <Btn
              kind="ghost"
              size="lg"
              disabled={Boolean(fureur && fureur.current < FUREUR_CONFIG.fightCost)}
              onClick={onQuickFight}
              title={
                fureur && fureur.current < FUREUR_CONFIG.fightCost
                  ? 'Fureur épuisée'
                  : 'Un adversaire de votre niveau, tout de suite'
              }
            >
              <Zap className="w-5 h-5 text-[#E2553A]" />
              Duel rapide
            </Btn>
          </div>
        </section>

        {/* Fiche, récompenses, défis */}
        <section className="min-h-0 flex flex-col gap-3 lg:overflow-y-auto lg:pr-1">
          {/* SÉRIE QUOTIDIENNE 7 JOURS — Carte héroïque mise en avant */}
          <Panel
            testId="daily-streak-road"
            className={`p-4 shrink-0 border ${
              dailyReady
                ? 'border-[#E8B54A]/70 bg-[#241B12]'
                : 'border-[#3B2C20]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#F97316] shrink-0" />
                <h2 className="font-display text-sm font-extrabold text-[#FAF1E2] tracking-tight">
                  Défi Quotidien · Route 7 Jours
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#18120E] border border-[#E8B54A]/45 px-2.5 py-0.5 text-[11px] font-mono-num font-extrabold text-[#FACC15]">
                {dailyChest.streak > 0 ? `Série : ${dailyChest.streak} jour${dailyChest.streak > 1 ? 's' : ''}` : 'Jour 1/7'}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-[#D6C2A5] leading-snug">
              Connectez-vous <strong className="text-[#FEF08A]">1 fois toutes les 24h</strong> pour ouvrir un coffre de plus en plus puissant.{' '}
              <span className="text-[#9A8670]">Jour 7 = Coffre Solaire Légendaire + 50 Éclats + 5 Fureur !</span>
            </p>

            {/* Grille des 7 jours cliquables */}
            <div className="mt-3 grid grid-cols-7 gap-1" aria-label={`Série quotidienne : jour ${displayStreakDay} sur 7`}>
              {DAILY_STREAK_PLAN.map((plan) => {
                const tier = CHEST_TIERS[plan.rarity];
                const done = plan.day <= completedDays;
                const isToday = dailyReady && plan.day === displayStreakDay;
                const isSelected = selectedStreakDay === plan.day;
                const isDay7 = plan.day === 7;
                return (
                  <button
                    key={plan.day}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedStreakDay(plan.day);
                    }}
                    title={`Jour ${plan.day} : ${tier.name}${plan.bonusShards ? ` + ${plan.bonusShards} Éclats` : ''}${plan.bonusFureur ? ` + ${plan.bonusFureur} Fureur` : ''}`}
                    className={`relative rounded-xl border px-1 py-2 flex flex-col items-center justify-between gap-1 transition-all cursor-pointer ${
                      isToday
                        ? 'bg-[#3A2810] border-[#FACC15] ring-2 ring-[#FACC15]/50 scale-[1.03]'
                        : done
                        ? 'bg-[#162319] border-[#4ADE80]/55'
                        : isDay7
                        ? 'bg-[#2C1F0E] border-[#FACC15]/60 hover:border-[#FACC15]'
                        : isSelected
                        ? 'bg-[#2A1F18] border-[#E8B54A]/70'
                        : 'bg-[#18120E] border-[#33261D] hover:border-[#5A4535]'
                    }`}
                  >
                    <span className="font-mono-num text-[10px] font-extrabold leading-none text-[#E6D5BE]">
                      Jour {plan.day}
                    </span>
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${tier.hex}26` }}
                    >
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                      ) : isDay7 ? (
                        <Crown className="w-3.5 h-3.5 text-[#FACC15]" />
                      ) : (
                        <Gift className="w-3.5 h-3.5" style={{ color: tier.glowHex }} />
                      )}
                    </span>
                    <span
                      className="text-[9.5px] font-extrabold leading-none text-center whitespace-nowrap"
                      style={{ color: done ? '#86EFAC' : tier.glowHex }}
                    >
                      {plan.rarity === 'legendaire'
                        ? 'Or'
                        : plan.rarity === 'epique'
                        ? 'Violet'
                        : plan.rarity === 'rare'
                        ? 'Bleu'
                        : plan.rarity === 'peu_commun'
                        ? 'Vert'
                        : 'Fer'}
                    </span>
                    {plan.bonusFureur > 0 && !done && (
                      <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-extrabold leading-none text-[#FDBA74]">
                        +{plan.bonusFureur}
                        <Flame className="h-2.5 w-2.5" aria-label="Fureur" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Détail du jour sélectionné */}
            <div className="mt-2.5 rounded-lg bg-[#18120E] border border-[#33261D] px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="font-bold text-[#F3E9D8]">
                Jour {inspectedDayPlan.day} :{' '}
                <span style={{ color: CHEST_TIERS[inspectedDayPlan.rarity].glowHex }}>
                  {CHEST_TIERS[inspectedDayPlan.rarity].name}
                </span>
              </span>
              <span className="font-mono-num font-bold text-[#A8957D]">
                {inspectedDayPlan.bonusShards > 0 && (
                  <span className="text-[#7DD3FC]">+{inspectedDayPlan.bonusShards} Éclats</span>
                )}
                {inspectedDayPlan.bonusShards > 0 && inspectedDayPlan.bonusFureur > 0 && ' · '}
                {inspectedDayPlan.bonusFureur > 0 && (
                  <span className="text-[#FB923C]">+{inspectedDayPlan.bonusFureur} Fureur</span>
                )}
                {inspectedDayPlan.bonusShards === 0 && inspectedDayPlan.bonusFureur === 0 && 'Coffre quotidien'}
              </span>
            </div>

            {/* Bouton d'action ou compte à rebours jusqu'à demain */}
            <div className="mt-3">
              {dailyReady ? (
                <Btn
                  kind="gold"
                  size="md"
                  block
                  onClick={onOpenDailyChest}
                  data-testid="open-daily-chest-btn"
                  className="h-auto min-h-[42px] py-2 flex-wrap text-center leading-snug"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>
                    Réclamer Jour {displayStreakDay} · {CHEST_TIERS[todayPlan.rarity].shortName}
                    {todayPlan.bonusFureur > 0
                      ? ` (+${todayPlan.bonusFureur} Fureur)`
                      : todayPlan.bonusShards > 0
                      ? ` (+${todayPlan.bonusShards} Éclats)`
                      : ''}
                  </span>
                </Btn>
              ) : (
                <div
                  data-testid="daily-chest-claimed"
                  className="rounded-xl bg-[#142318] border border-[#4ADE80]/45 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="font-bold text-[#4ADE80] flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" />
                    Jour {displayStreakDay} réclamé !
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-[#D6C2A5] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#E8B54A]" />
                    Jour {nextTomorrowDay} ({CHEST_TIERS[tomorrowPlan.rarity].shortName}) dans {resetCountdown}
                  </span>
                </div>
              )}
            </div>
          </Panel>

          <Panel className="p-4 shrink-0" testId="cell-stats">
            <PanelTitle
              right={
                <span className="text-xs font-mono-num text-[#A8957D]">
                  IP <span className="text-[#F3E9D8] font-semibold">{powerRating}</span> · {describeRecord(brute.wins, brute.losses)}
                </span>
              }
            >
              Caractéristiques
            </PanelTitle>
            <div className="mt-3 grid grid-cols-[repeat(5,auto)] gap-1 sm:gap-1.5">
              {statList.map((s) => {
                const picked = selectedStatKey === s.k;
                return (
                  <button
                    key={s.k}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => setSelectedStatKey(picked ? null : s.k)}
                    className={`rounded-lg px-1 py-2 text-center transition-colors cursor-pointer border ${
                      picked ? 'bg-[#2A1F18] border-[#E8B54A]/70' : 'bg-[#18120E] border-transparent hover:border-[#3D2E24]'
                    }`}
                  >
                    <p className="font-mono-num text-sm sm:text-base font-bold" style={{ color: s.c }}>
                      {s.v}
                    </p>
                    <p className="text-[11px] text-[#A8957D] whitespace-nowrap">{s.label}</p>
                  </button>
                );
              })}
            </div>
            {selectedStatKey && (() => {
              const info = statList.find((x) => x.k === selectedStatKey);
              return info ? (
                <p className="mt-2 rounded-lg bg-[#18120E] border border-[#33261D] px-2.5 py-1.5 text-xs text-[#C8B092]">
                  <span className="font-bold text-[#F3E9D8]">{info.label} :</span> {info.hint}
                </p>
              ) : null;
            })()}

            {/* Aperçu rapide des taux clés (Esquive, Parade, Contre, Critique) + panneau dépliable complet */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center" data-testid="cell-combat-rates-summary">
              {[
                { label: 'Esquive', val: `${Math.round(fullCombatStats.dodgeChance * 100)} %`, color: '#4ADE80' },
                { label: 'Parade', val: `${Math.round(fullCombatStats.blockChance * 100)} %`, color: '#38BDF8' },
                { label: 'Contre', val: `${Math.round(fullCombatStats.counterChance * 100)} %`, color: '#F59E0B' },
                { label: 'Critique', val: `${Math.round(fullCombatStats.critChance * 100)} %`, color: '#FACC15' },
              ].map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowFullStats((v) => !v);
                  }}
                  className="rounded-lg bg-[#18120E] border border-[#2D221A] hover:border-[#4E3B2B] px-1.5 py-1.5 cursor-pointer transition-colors"
                >
                  <div className="font-mono-num text-xs sm:text-sm font-extrabold" style={{ color: r.color }}>
                    {r.val}
                  </div>
                  <div className="text-[11px] font-semibold text-[#9A8670]">{r.label}</div>
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="cell-toggle-full-stats"
              aria-expanded={showFullStats}
              onClick={() => {
                soundEngine.playClick();
                setShowFullStats((v) => !v);
              }}
              className="mt-2 w-full min-h-[34px] rounded-lg border border-[#3A2B20] bg-[#18120E] hover:border-[#E8B54A]/65 px-3 py-1.5 text-xs font-bold text-[#E6D5BE] hover:text-[#FEF08A] flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>
                {showFullStats ? 'Masquer les statistiques complètes' : 'Voir toutes les statistiques'}
              </span>
              {showFullStats ? (
                <ChevronUp className="w-4 h-4 text-[#E8B54A] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#E8B54A] shrink-0" />
              )}
            </button>

            {showFullStats && (
              <div className="mt-3 pt-3 border-t border-[#33261D]">
                <FullCombatStatsPanel brute={brute} compact />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGuideTab('classes');
              }}
              className="mt-3 w-full text-left rounded-lg hover:bg-[#2A1F18] -mx-1 px-1 py-1 cursor-pointer"
            >
              <p className="text-sm font-semibold text-[#F3E9D8]">
                {combatClass.passiveName} <span className="text-[#958169] font-normal">· passif de classe · Voir le guide</span>
              </p>
              <p className="text-xs text-[#A8957D] leading-snug">{combatClass.passiveDesc}</p>
            </button>
          </Panel>

          <Panel className="p-4 shrink-0" testId="cell-pet">
            <PanelTitle>Familier</PanelTitle>
            {activePet ? (
              <>
                <button
                  type="button"
                  data-testid="cell-pet-open"
                  onClick={openPets}
                  className="mt-3 w-full flex items-center gap-3 text-left rounded-lg cursor-pointer group"
                >
                  <PetIconSvg petId={activePet} size={60} stage={getPetStage(petLevel)} />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-bold text-[#F3E9D8] leading-tight">{PETS[activePet].name}</span>
                    <span className="block text-xs text-[#A8957D] leading-tight">
                      Niveau {petLevel} sur {MAX_PET_LEVEL} · {PET_STAGE_LABELS[getPetStage(petLevel)]}
                    </span>
                    <span className="block pt-0.5">
                      <PetLevelTrack level={petLevel} cap={petCap} compact />
                    </span>
                  </span>
                </button>
                <Btn kind={petReady ? 'gold' : 'ghost'} block onClick={openPets} data-testid="cell-pet-train" className="mt-3">
                  <PawPrint className="w-4 h-4" />
                  {petReady ? `Entraîner au niveau ${petLevel + 1}` : 'Voir mes familiers'}
                </Btn>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-[#C9B59C] leading-snug">
                  Un familier attaque avec vous et prend des coups à votre place. Vous n’en avez pas encore.
                </p>
                <Btn kind="gold" block onClick={openPets} data-testid="cell-pet-train" className="mt-3">
                  <PawPrint className="w-4 h-4" />
                  Choisir un familier
                </Btn>
              </>
            )}
          </Panel>

          <Panel className="p-4 shrink-0">
            <PanelTitle>Coffres &amp; Butin</PanelTitle>
            <div className="mt-3 flex items-center gap-3">
              <Trophy className="w-5 h-5 text-[#E8B54A] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#F3E9D8]">Coffre de victoire</p>
                  <span className="text-xs font-mono-num text-[#A8957D]">
                    {dailyChest.victoryWinsProgress}/{VICTORY_CHEST_WINS_TARGET}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-[#33261D] overflow-hidden">
                  <div className="h-full bg-[#E8B54A] rounded-full" style={{ width: `${victoryPct}%` }} />
                </div>
              </div>
              {dailyChest.victoryChestsReady > 0 && (
                <Btn kind="primary" size="sm" onClick={onOpenVictoryChest} data-testid="open-victory-chest-btn">
                  Ouvrir ×{dailyChest.victoryChestsReady}
                </Btn>
              )}
            </div>
            {ownedChestTiers.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5" data-testid="colored-chest-reserve">
                {ownedChestTiers.map((rarity) => {
                  const tier = CHEST_TIERS[rarity];
                  return (
                    <button
                      key={rarity}
                      type="button"
                      data-testid={`open-chest-${rarity}`}
                      onClick={() => onOpenColoredChest(rarity)}
                      aria-label={`Ouvrir un coffre ${tier.shortName} (${chestInv[rarity]} en réserve)`}
                      className="h-8 px-2.5 rounded-full border flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-[#2A1F18]"
                      style={{ borderColor: `${tier.hex}88`, color: tier.glowHex }}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {tier.shortName}
                      <span className="font-mono-num text-[#F3E9D8]">×{chestInv[rarity]}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-3 pt-2.5 border-t border-[#33261D]">
              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className={chestPity.nextIsGuaranteed ? 'font-bold text-[#FACC15]' : 'text-[#A8957D]'}>
                  {chestPity.nextIsGuaranteed
                    ? 'Prochain coffre : amélioration garantie'
                    : 'Jauge de Chance (amélioration garantie)'}
                </span>
                <span className="font-mono-num font-bold text-[#E8B54A]">
                  {chestPity.current}/{chestPity.target}
                </span>
              </div>
              <div className="mt-1 h-1 rounded-full bg-[#33261D] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round((chestPity.current / chestPity.target) * 100)}%`,
                    backgroundColor: chestPity.nextIsGuaranteed ? '#FACC15' : '#C084FC',
                  }}
                />
              </div>
            </div>
          </Panel>

          <Panel className="p-4 shrink-0" testId="cell-progression">
            <PanelTitle
              right={
                <span className="text-xs font-mono-num text-[#A8957D]">
                  {claimedAvailableCount}/{availableQuests.length}
                </span>
              }
            >
              Défis
            </PanelTitle>
            <p className="mt-1 text-xs text-[#958169]">
              {nextLeague ? `Prochaine ligue : ${nextLeague.name}, niveau ${nextLeague.minLevel}` : 'Ligue maximale atteinte'}
            </p>
            {claimedQuestToast && (
              <div
                role="status"
                data-testid="quest-claimed-toast"
                className="mt-2.5 rounded-xl border border-[#4ADE80]/70 bg-[#14261B] px-3 py-2.5 shadow-lg animate-pop"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4ADE80] flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    Défi réclamé : {claimedQuestToast.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setClaimedQuestToast(null)}
                    aria-label="Fermer"
                    className="text-[#86EFAC] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono-num font-extrabold">
                  <span className="rounded-md bg-[#E8B54A]/20 border border-[#E8B54A]/45 px-2 py-0.5 text-[#FACC15]">
                    +{claimedQuestToast.gold} Or
                  </span>
                  {claimedQuestToast.xp > 0 && (
                    <span className="rounded-md bg-[#4ADE80]/20 border border-[#4ADE80]/45 px-2 py-0.5 text-[#86EFAC]">
                      +{claimedQuestToast.xp} XP
                    </span>
                  )}
                  {claimedQuestToast.shards > 0 && (
                    <span className="rounded-md bg-[#38BDF8]/20 border border-[#38BDF8]/45 px-2 py-0.5 text-[#7DD3FC]">
                      +{claimedQuestToast.shards} Éclats
                    </span>
                  )}
                </div>
              </div>
            )}
            <div className="mt-2.5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrer les défis">
              {(
                [
                  {
                    id: 'all' as const,
                    label: `Tous (${classQuestsRemaining.length + generalQuestsRemaining.length})`,
                    dot: false,
                  },
                  {
                    id: 'class' as const,
                    label: `${combatClass.name} (${classQuestsRemaining.length})`,
                    dot: classQuestsClaimable,
                  },
                  {
                    id: 'general' as const,
                    label: `Généraux (${generalQuestsRemaining.length})`,
                    dot: false,
                  },
                ]
              ).map((tab) => {
                const active = questFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      soundEngine.playClick();
                      setQuestFilter(tab.id);
                      setShowAllQuests(false);
                    }}
                    className={`relative px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E8B54A] text-[#1A130F]'
                        : 'bg-[#2A2018] text-[#B8A58E] hover:text-[#F3E9D8]'
                    }`}
                  >
                    {tab.label}
                    {tab.dot && !active && (
                      <span
                        aria-hidden="true"
                        className="inline-block ml-1.5 w-1.5 h-1.5 rounded-full bg-[#4ADE80] align-middle"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 space-y-3">
              {visibleQuests.length === 0 ? (
                <p className="text-sm text-[#4ADE80]">
                  {questFilter === 'class'
                    ? `Tous les défis ${combatClass.name} sont accomplis !`
                    : 'Tous les défis de cette catégorie sont accomplis !'}
                </p>
              ) : (
                visibleQuests.map((q) => {
                  const cur = Math.min(q.target, getQuestCurrentValue(brute, questProgress, q.metric));
                  const claimable = isQuestClaimable(q, brute, questProgress);
                  const isClassQuest = Boolean(q.classId);
                  return (
                    <div key={q.id} className="flex items-center gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <p className="text-sm font-semibold text-[#F3E9D8] leading-snug" title={q.description}>
                              {q.title}
                            </p>
                            {isClassQuest ? (
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold leading-none shrink-0"
                                style={{
                                  backgroundColor: `${combatClass.accentColor}24`,
                                  color: combatClass.accentColor,
                                  border: `1px solid ${combatClass.accentColor}55`,
                                }}
                              >
                                {q.tierLabel ?? combatClass.name}
                              </span>
                            ) : q.tierLabel ? (
                              <span className="px-1.5 py-0.5 rounded bg-[#2D221A] text-[10px] font-semibold text-[#A8957D] leading-none shrink-0">
                                {q.tierLabel}
                              </span>
                            ) : null}
                          </div>
                          <span className="text-xs font-mono-num text-[#A8957D] shrink-0">
                            {cur.toLocaleString('fr-FR')}/{q.target.toLocaleString('fr-FR')}
                          </span>
                        </div>
                        <p className="text-xs text-[#9A8670] leading-snug mt-0.5">{q.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num font-bold">
                          <span className="rounded bg-[#E8B54A]/15 px-1.5 py-0.5 text-[#FACC15]">
                            +{q.rewardGold} Or
                          </span>
                          {q.rewardXp > 0 && (
                            <span className="rounded bg-[#4ADE80]/15 px-1.5 py-0.5 text-[#86EFAC]">
                              +{q.rewardXp} XP
                            </span>
                          )}
                          {q.rewardShards ? (
                            <span className="rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[#7DD3FC]">
                              +{q.rewardShards} Éclats
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1.5 h-1 rounded-full bg-[#33261D] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round((cur / q.target) * 100)}%`,
                              backgroundColor: claimable ? '#4ADE80' : isClassQuest ? combatClass.accentColor : '#E8B54A',
                            }}
                          />
                        </div>
                      </div>
                      {claimable && (
                        <Btn kind="gold" size="sm" onClick={() => handleClaimQuestWithFeedback(q)}>
                          Réclamer
                        </Btn>
                      )}
                    </div>
                  );
                })
              )}
              {sortedQuests.length > QUESTS_SHOWN && (
                <Btn
                  kind="quiet"
                  size="sm"
                  block
                  aria-expanded={showAllQuests}
                  onClick={() => {
                    soundEngine.playClick();
                    setShowAllQuests((v) => !v);
                  }}
                >
                  {showAllQuests ? 'Afficher moins' : `Voir les ${sortedQuests.length} défis`}
                </Btn>
              )}
            </div>
          </Panel>
        </section>
      </div>

      {/* Create New Character / Class Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Créer une nouvelle Brute"
          data-testid="create-character-modal"
          className="fixed inset-0 z-50 bg-[#120C09]/85 flex items-center justify-center p-3 sm:p-4"
        >
          <form
            onSubmit={handleConfirmCreate}
            className="w-full max-w-lg rounded-2xl parchment-panel max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1E130D]">
                    Recruter une Nouvelle Brute ({roster.length}/{getUnlockedRosterSlots(roster)})
                  </h2>
                  <p className="text-xs text-[#5E4736] mt-0.5">
                    Gardez toutes vos classes dans votre camp et basculez d’une Brute à l’autre librement !
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Fermer"
                  className="p-1.5 rounded-lg text-[#5E4736] hover:text-[#1E130D] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="new-char-name"
                  className="block text-xs font-extrabold text-[#4A3525] mb-1"
                >
                  Nom du combattant
                </label>
                <input
                  id="new-char-name"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(formatPseudoLive(e.target.value));
                    if (createNameError) setCreateNameError(null);
                  }}
                  placeholder={`Ex. ${COMBAT_CLASSES[newClassId].name}`}
                  maxLength={12}
                  className="w-full min-h-[40px] rounded-xl bg-[#FFFDF8] border border-[#2A1C14] px-3 text-sm font-bold text-[#1E130D] focus:outline-none focus:ring-2 focus:ring-[#D94126]"
                />
                {createNameError && (
                  <p className="mt-1 text-xs font-bold text-[#F87171]">{createNameError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-extrabold text-[#4A3525]">
                  Choisissez sa Classe (mécanique unique)
                </span>
                <div className="space-y-1.5">
                  {STARTER_ORIGINS.map((origin) => {
                    const cls = COMBAT_CLASSES[origin.id];
                    const selected = newClassId === origin.id;
                    return (
                      <button
                        key={origin.id}
                        type="button"
                        data-testid={`create-class-${origin.id}`}
                        onClick={() => setNewClassId(origin.id)}
                        className={`w-full rounded-xl p-2.5 border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
                          selected
                            ? 'bg-[#241A15] text-[#FAF1E2] border-[#E6A229]'
                            : 'bg-[#FAF1E2] text-[#1E130D] border-[#2A1C14]/25 hover:border-[#D94126]'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#E8D2AC] border border-[#2A1C14] flex items-center justify-center shrink-0 mt-0.5">
                          <WeaponIconSvg weaponId={origin.weapon} size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-sm font-extrabold">
                              {cls.name} · {cls.resourceName}
                            </span>
                            <span
                              className={`text-[10px] font-bold shrink-0 ${
                                selected ? 'text-[#FACC15]' : 'text-[#7C2D12]'
                              }`}
                            >
                              {cls.specialName}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] leading-snug mt-0.5 ${
                              selected ? 'text-[#E6D5BE]' : 'text-[#5E4736]'
                            }`}
                          >
                            {cls.passiveDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 py-3 bg-[#1A130F] border-t border-[#33261D]">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="comic-btn min-h-[42px] px-4 rounded-xl bg-[#FAF1E2] text-[#241811] font-display text-xs font-extrabold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                data-testid="confirm-create-character-btn"
                className="comic-btn min-h-[42px] px-4 rounded-xl bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] font-display text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                Recruter dans le Camp
              </button>
            </div>
          </form>
        </div>
      )}

      {showPets && <PetKennel variant="sheet" brute={brute} onUpdateBrute={onUpdateBrute} onClose={() => setShowPets(false)} />}

      {guideTab && (
        <GameGuideModal
          initialTab={guideTab}
          highlightClassId={combatClass.id}
          level={brute.level}
          onReplayTraining={onReplayTraining}
          onClose={() => setGuideTab(null)}
        />
      )}
    </main>
  );
};

const StatMeter: React.FC<{ label: string; value: number; max: number; color: string; hint?: string; wide?: boolean }> = ({
  label,
  value,
  max,
  color,
  hint,
  wide,
}) => {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className={wide ? 'col-span-2' : undefined} title={hint}>
      <div className="flex items-baseline justify-between mb-1 gap-2">
        <span className="text-xs font-semibold text-[#4A3525] break-words leading-snug">{label}</span>
        <span className="font-mono-num text-sm font-bold text-[#1E130D]">{value}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#DFC9A1] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};
