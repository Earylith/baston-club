import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { ArenaLobby } from './components/ArenaLobby';
import { AuthModal } from './components/AuthModal';
import { LevelUpModal, PauseModal, ResultModal } from './components/BattleModals';
import { BattleView } from './components/BattleView';
import { BottomNav, SideNav } from './components/BottomNav';
import { CharacterCreator } from './components/CharacterCreator';
import { ChestModal } from './components/ChestModal';
import { DojoView } from './components/DojoView';
import { FureurBadge } from './components/FureurBadge';
import { FighterCell } from './components/FighterCell';
import { FighterProfileModal } from './components/FighterProfileModal';
import { ForgeStudio } from './components/ForgeStudio';
import { HistoryView } from './components/HistoryView';
import { MiniGameRewardPayload, MiniGamesView } from './components/MiniGamesView';
import { PreBattleModal } from './components/PreBattleModal';
import { ShopView } from './components/ShopView';
import { TitleScreen } from './components/TitleScreen';
import { applyDevLevelParam, clearDevLevelParam } from './game/devTools';
import { BOSSES, STARTER_ORIGINS } from './game/catalog';
import { COMBAT_CLASSES, MAX_LEVEL } from './game/balance';
import {
  applyBossLoot,
  applyLevelUpChoice,
  generateArenaOpponents,
  generateLevelUpChoices,
  getXpForNextLevel,
  rerollArsenal,
  rollBossLoot,
} from './game/bruteGenerator';
import {
  awardColoredChest,
  canClaimDailyChest,
  CHEST_TIERS,
  getChestInventory,
  getChestShopPrice,
  getLocalDateKey,
  getTotalStoredChests,
  openColoredChest,
  openDailyChest,
  openVictoryChest,
  VICTORY_CHEST_WINS_TARGET,
} from './game/dailyChest';
import {
  consumeFureur,
  FUREUR_CONFIG,
  grantFureur,
  syncFureur,
} from './game/fureur';
import {
  applyEloDelta,
  computeEloDelta,
  DEFAULT_ELO,
  fetchFighterById,
  publishBruteSnapshot,
  recordPvpDefense,
  snapshotToBrute,
} from './game/pvpService';
import {
  AuthUserState,
  hasPermanentAccount,
  requiresAccountForNextLevel,
  signOutAccount,
  subscribeAuthState,
} from './game/authService';
import { loadCloudSaveData, pickRicherSave, saveCloudSaveData } from './game/cloudSave';
import {
  DojoMilestone,
  getMilestoneClaimKey,
  PADAWAN_WELCOME_BONUS,
  registerOrSyncPadawan,
} from './game/dojoService';
import { claimQuestReward, computeStreakGoldBonus } from './game/quests';
import { soundEngine } from './game/soundEngine';
import {
  createCharacterInRoster,
  createCustomizedSave,
  deleteCharacterFromRoster,
  loadSaveData,
  resetSaveData,
  SaveData,
  saveGameData,
  switchActiveCharacter,
  syncActiveSlot,
} from './game/storage';
import { canFightOpponent, getRematchLockStatus, recordOpponentWin } from './game/antiFarm';
import { applyMasteryXpGains } from './game/weaponMastery';
import {
  AppScreen,
  ArenaId,
  Brute,
  BruteAppearance,
  BuildClassId,
  ChestReward,
  CombatSummary,
  ConsumableId,
  FightRecord,
  LevelUpChoice,
  Rarity,
} from './game/types';
import { WeaponIconSvg } from './components/BrutePortraitSvg';

interface ActiveChestReveal {
  openId: number;
  title: string;
  subtitle: string;
  isMythic?: boolean;
  chestRarity?: Rarity;
  upgradedFrom?: Rarity;
  pityTriggered?: boolean;
  source?: { kind: 'victory' } | { kind: 'colored'; rarity: Rarity };
  rewards: ChestReward[];
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => applyDevLevelParam(loadSaveData()));
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'cell';
    }
    return 'title';
  });

  const [activeOpponent, setActiveOpponent] = useState<Brute | null>(null);
  const [pendingBattle, setPendingBattle] = useState<{ opponent: Brute; arenaOverride?: ArenaId } | null>(null);
  const [arenaInitialTab, setArenaInitialTab] = useState<'rivals' | 'ladder' | 'defenses'>('rivals');
  const [battleArenaId, setBattleArenaId] = useState<ArenaId>(() => loadSaveData().selectedArena);
  const [battleSeed, setBattleSeed] = useState<number>(1);
  const [paused, setPaused] = useState(false);
  const [battleSummary, setBattleSummary] = useState<CombatSummary | null>(null);
  const [levelUpChoices, setLevelUpChoices] = useState<LevelUpChoice[] | null>(null);
  const [activeChestReveal, setActiveChestReveal] = useState<ActiveChestReveal | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetName, setResetName] = useState('Kaelen');
  const [resetClassId, setResetClassId] = useState<BuildClassId>('gladiateur');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('defi');
    return raw ? raw.trim().slice(0, 80) : null;
  });
  const [directChallengeTarget, setDirectChallengeTarget] = useState<Brute | null>(null);
  const [pendingSponsorId, setPendingSponsorId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('parrain');
    return raw ? raw.trim().slice(0, 80) : null;
  });
  const [sponsorMaster, setSponsorMaster] = useState<{ id: string; name: string; level: number } | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserState | null>(null);
  const [authModalReason, setAuthModalReason] = useState<'level5' | 'manual' | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [pendingLevelUpAfterAuth, setPendingLevelUpAfterAuth] = useState(false);
  const handledChallengeRef = useRef<string | null>(null);
  const handledSponsorRef = useRef<string | null>(null);

  // Écoute de l'état de connexion Firebase (Google / Email) + restauration Cloud multi-appareils
  useEffect(() => {
    return subscribeAuthState((user) => {
      setAuthUser(user);
      if (user && !user.isAnonymous) {
        void loadCloudSaveData(user.uid).then((cloud) => {
          if (!cloud) return;
          const hydratedCloud: SaveData = { ...cloud, onboarded: true };
          setSave((local) => {
            if (local.onboarded === false) return hydratedCloud;
            return pickRicherSave(local, hydratedCloud);
          });
          setScreen((prev) => (prev === 'onboarding' ? 'cell' : prev));
        });
      }
    });
  }, []);

  // Sauvegarde Cloud automatique dans Firestore users/{uid} quand connecté (multi-appareils PC <-> Mobile)
  useEffect(() => {
    if (!authUser || authUser.isAnonymous) return;
    const uid = authUser.uid;
    const timer = window.setTimeout(() => {
      void saveCloudSaveData(uid, save);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [authUser, save]);

  // Recharge passive de la Fureur (1 point toutes les 24 min = 10 combats / 4h)
  useEffect(() => {
    if (save.fureur.current >= save.fureur.max) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setSave((prev) => {
        const synced = syncFureur(prev.fureur, now);
        if (
          synced.current === prev.fureur.current &&
          synced.lastRechargeAt === prev.fureur.lastRechargeAt
        ) {
          return prev;
        }
        return syncActiveSlot({ ...prev, fureur: synced });
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [save.fureur.current, save.fureur.max]);

  // Sync mute & music preferences with procedural SoundEngine
  useEffect(() => {
    soundEngine.syncAudioSettings(save.muted, save.musicMuted);
  }, [save.muted, save.musicMuted]);

  // Switch procedural soundtrack dynamically (Boss anthem vs Arena Battle vs Courtyard Hub)
  useEffect(() => {
    if (screen === 'battle') {
      soundEngine.setMusicTheme(activeOpponent?.bossId ? 'boss' : 'battle');
    } else if (screen === 'title') {
      soundEngine.setMusicTheme('none');
    } else {
      soundEngine.setMusicTheme('hub');
    }
  }, [screen, activeOpponent]);

  // Unlock Web Audio on first user pointer/key gesture anywhere in the app
  useEffect(() => {
    const unlockOnce = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Persist save changes to localStorage (only once first character is created)
  useEffect(() => {
    if (save.onboarded === false) return;
    saveGameData(save);
  }, [save]);

  // Synchronise automatiquement le snapshot PvP du combattant actif (Firestore + cache local)
  useEffect(() => {
    if (save.onboarded === false) return;
    const timer = window.setTimeout(() => {
      void publishBruteSnapshot(save.player);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [save.onboarded, save.player, authUser]);

  // Résolution automatique des liens de défi direct (?defi=<fighterId>)
  useEffect(() => {
    if (!pendingChallengeId) return;
    if (save.onboarded === false) {
      if (screen === 'title') setScreen('onboarding');
      return;
    }
    if (handledChallengeRef.current === pendingChallengeId) return;
    handledChallengeRef.current = pendingChallengeId;
    const targetId = pendingChallengeId;
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('defi');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    void fetchFighterById(targetId).then((rec) => {
      setPendingChallengeId(null);
      if (!rec) return;
      const targetBrute = snapshotToBrute(rec);
      if (targetBrute.id === save.player.id) return;
      setDirectChallengeTarget(targetBrute);
      setScreen((prev) => (prev === 'title' ? 'arena' : prev));
    });
  }, [pendingChallengeId, save.onboarded, save.player.id, screen]);

  // Résolution des liens de parrainage Dojo (?parrain=<masterId>)
  useEffect(() => {
    if (!pendingSponsorId) return;
    if (handledSponsorRef.current === pendingSponsorId) return;
    handledSponsorRef.current = pendingSponsorId;
    const masterId = pendingSponsorId;
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('parrain');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    void fetchFighterById(masterId).then((rec) => {
      setPendingSponsorId(null);
      if (!rec) return;
      if (rec.id === save.player.id) return;
      setSponsorMaster({ id: rec.id, name: rec.name, level: rec.level });
      if (save.onboarded === false) {
        setScreen('onboarding');
      } else if (!save.player.masterId && save.player.level <= 5) {
        setScreen('dojo');
      }
    });
  }, [pendingSponsorId, save.onboarded, save.player.id, save.player.level, save.player.masterId]);

  // Synchronise automatiquement la progression du Padawan dans le Dojo de son Maître
  useEffect(() => {
    if (save.onboarded === false || !save.player.masterId) return;
    const timer = window.setTimeout(() => {
      void registerOrSyncPadawan(save.player.masterId!, save.player);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [save.onboarded, save.player]);

  // Outil de test local : le paramètre ?niveau= ne se rejoue pas au rechargement
  useEffect(() => {
    clearDevLevelParam();
  }, []);

  // Mirror game state machine to document.body.dataset.state & data-screen
  useEffect(() => {
    let bodyState: 'title' | 'playing' | 'paused' | 'gameover' = 'playing';
    if (screen === 'title') {
      bodyState = 'title';
    } else if (screen === 'battle') {
      if (battleSummary) bodyState = 'gameover';
      else if (paused) bodyState = 'paused';
      else bodyState = 'playing';
    } else {
      bodyState = 'playing';
    }
    document.body.dataset.state = bodyState;
    document.body.dataset.screen = screen;
  }, [screen, paused, battleSummary]);

  const handleUpdateBrute = useCallback((updated: Brute) => {
    setSave((prev) => syncActiveSlot({ ...prev, player: updated }));
  }, []);

  const handleSwitchCharacter = useCallback((targetId: string) => {
    setSave((prev) => switchActiveCharacter(prev, targetId));
  }, []);

  const handleCreateCharacter = useCallback((name: string, classId: BuildClassId) => {
    setSave((prev) => createCharacterInRoster(prev, name, classId) ?? prev);
  }, []);

  const handleDeleteCharacter = useCallback((targetId: string) => {
    setSave((prev) => deleteCharacterFromRoster(prev, targetId));
  }, []);

  const handleOpenResetModal = useCallback(() => {
    setResetName(save.player.name || 'Kaelen');
    setResetClassId(save.player.originId ?? 'gladiateur');
    setShowResetModal(true);
  }, [save.player.name, save.player.originId]);

  const handleConfirmReset = useCallback(() => {
    const cleaned = resetName.trim().slice(0, 18) || 'Kaelen';
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    const fresh = resetSaveData(resetClassId, cleaned, {
      muted: save.muted,
      musicMuted: save.musicMuted,
      combatMode: save.combatMode,
      speedMultiplier: save.speedMultiplier,
    });
    setSave(fresh);
    setBattleSummary(null);
    setLevelUpChoices(null);
    setActiveChestReveal(null);
    setShowResetModal(false);
    setScreen('forge');
  }, [resetClassId, resetName, save.combatMode, save.musicMuted, save.muted, save.speedMultiplier]);

  const handleConsumeItem = useCallback((id: ConsumableId) => {
    setSave((prev) => {
      const current = prev.player.consumables?.[id] ?? 0;
      if (current <= 0) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          consumables: {
            ...(prev.player.consumables ?? {}),
            [id]: current - 1,
          },
        },
      };
    });
  }, []);

  const handleSelectArena = useCallback((arenaId: ArenaId) => {
    setSave((prev) => ({ ...prev, selectedArena: arenaId }));
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.syncAudioSettings(nextMuted, prev.musicMuted);
      if (!nextMuted) soundEngine.playClick();
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => {
      const nextMusicMuted = !prev.musicMuted;
      soundEngine.syncAudioSettings(prev.muted, nextMusicMuted);
      soundEngine.playClick();
      return { ...prev, musicMuted: nextMusicMuted };
    });
  }, []);

  const handleToggleCombatMode = useCallback(() => {
    soundEngine.playClick();
    setSave((prev) => ({
      ...prev,
      combatMode: prev.combatMode === 'manual' ? 'auto' : 'manual',
    }));
  }, []);

  const handleToggleSpeed = useCallback(() => {
    soundEngine.playClick();
    setSave((prev) => ({
      ...prev,
      speedMultiplier: prev.speedMultiplier === 1 ? 2 : prev.speedMultiplier === 2 ? 3 : 1,
    }));
  }, []);

  const launchBattleNow = useCallback(
    (opponent: Brute, arenaOverride?: ArenaId) => {
      if (!canFightOpponent(save.player, opponent)) return;
      const now = Date.now();
      const nextFureur = consumeFureur(save.fureur, FUREUR_CONFIG.fightCost, now);
      if (!nextFureur) return;
      soundEngine.unlock();
      setNowTick(now);
      setSave((prev) => {
        const consumed = consumeFureur(prev.fureur, FUREUR_CONFIG.fightCost, now);
        return consumed ? syncActiveSlot({ ...prev, fureur: consumed }) : prev;
      });
      const randomArenas: ArenaId[] = ['colosseum', 'canyon', 'dojo'];
      const pickedArena =
        arenaOverride ?? randomArenas[Math.floor(Math.random() * randomArenas.length)];
      setActiveOpponent(opponent);
      setBattleArenaId(pickedArena);
      setBattleSeed((now % 10000000) + Math.floor(Math.random() * 9999));
      setPaused(false);
      setBattleSummary(null);
      setScreen('battle');
    },
    [save.fureur, save.player]
  );

  const startBattleAgainst = useCallback(
    (opponent: Brute, arenaOverride?: ArenaId) => {
      if (save.fureur.current < FUREUR_CONFIG.fightCost) return;
      if (!canFightOpponent(save.player, opponent)) return;
      soundEngine.unlock();
      soundEngine.playClick();
      setPendingBattle({ opponent, arenaOverride });
    },
    [save.fureur.current, save.player]
  );

  const handleConfirmPreBattle = useCallback(
    (loadout: { favoriteWeapon: string | null; equippedSpells: string[]; petsOrder: Brute['pets'] }) => {
      if (!pendingBattle) return;
      const target = pendingBattle;
      setPendingBattle(null);
      setSave((prev) =>
        syncActiveSlot({
          ...prev,
          player: {
            ...prev.player,
            favoriteWeapon: loadout.favoriteWeapon,
            equippedSpells: loadout.equippedSpells,
            pets: loadout.petsOrder,
          },
        })
      );
      launchBattleNow(target.opponent, target.arenaOverride);
    },
    [pendingBattle, launchBattleNow]
  );

  const handleQuickFight = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const candidates = generateArenaOpponents(save.player.level, Math.floor(Date.now() / 1000) % 97);
    startBattleAgainst(candidates[1]);
  }, [save.player.level, startBattleAgainst]);

  const handleStartFromTitle = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setScreen(save.onboarded === false ? 'onboarding' : 'cell');
  }, [save.onboarded]);

  const handleCompleteOnboarding = useCallback(
    (name: string, classId: BuildClassId, appearance: BruteAppearance) => {
      let fresh = createCustomizedSave(name, classId, appearance, {
        muted: save.muted,
        musicMuted: save.musicMuted,
        combatMode: save.combatMode,
        speedMultiplier: save.speedMultiplier,
      });
      if (sponsorMaster && sponsorMaster.id !== fresh.player.id) {
        const boostedPlayer: Brute = {
          ...fresh.player,
          masterId: sponsorMaster.id,
          masterName: sponsorMaster.name,
          gold: fresh.player.gold + PADAWAN_WELCOME_BONUS.gold,
        };
        const boostedChest = awardColoredChest(fresh.dailyChest, PADAWAN_WELCOME_BONUS.chestRarity, 1);
        const boostedFureur = grantFureur(fresh.fureur, PADAWAN_WELCOME_BONUS.fureur, Date.now());
        fresh = syncActiveSlot({
          ...fresh,
          player: boostedPlayer,
          dailyChest: boostedChest,
          fureur: boostedFureur,
        });
        saveGameData(fresh);
        void registerOrSyncPadawan(sponsorMaster.id, boostedPlayer);
        setSponsorMaster(null);
      }
      setSave(fresh);
      setScreen('cell');
    },
    [save.combatMode, save.musicMuted, save.muted, save.speedMultiplier, sponsorMaster]
  );

  const handleJoinMaster = useCallback((masterId: string, masterName: string) => {
    setSave((prev) => {
      if (prev.player.masterId || masterId === prev.player.id) return prev;
      const updatedPlayer: Brute = {
        ...prev.player,
        masterId,
        masterName,
        gold: prev.player.gold + PADAWAN_WELCOME_BONUS.gold,
      };
      const updatedChest = awardColoredChest(prev.dailyChest, PADAWAN_WELCOME_BONUS.chestRarity, 1);
      const updatedFureur = grantFureur(prev.fureur, PADAWAN_WELCOME_BONUS.fureur, Date.now());
      void registerOrSyncPadawan(masterId, updatedPlayer);
      return syncActiveSlot({
        ...prev,
        player: updatedPlayer,
        dailyChest: updatedChest,
        fureur: updatedFureur,
      });
    });
  }, []);

  const handleClaimDojoMilestone = useCallback((padawanId: string, milestone: DojoMilestone) => {
    const key = getMilestoneClaimKey(padawanId, milestone.id);
    setSave((prev) => {
      const existing = prev.player.claimedDojoRewards ?? [];
      if (existing.includes(key)) return prev;
      const updatedPlayer: Brute = {
        ...prev.player,
        gold: prev.player.gold + milestone.gold,
        shards: (prev.player.shards ?? 0) + milestone.shards,
        claimedDojoRewards: [...existing, key],
      };
      const updatedFureur =
        milestone.fureur > 0 ? grantFureur(prev.fureur, milestone.fureur, Date.now()) : prev.fureur;
      const updatedChest = milestone.chestRarity
        ? awardColoredChest(prev.dailyChest, milestone.chestRarity, 1)
        : prev.dailyChest;
      return syncActiveSlot({
        ...prev,
        player: updatedPlayer,
        fureur: updatedFureur,
        dailyChest: updatedChest,
      });
    });
  }, []);

  const handleBattleComplete = useCallback(
    (rawSummary: CombatSummary) => {
      const won = rawSummary.winner === 'left';
      const opp = activeOpponent;
      let bossLootLabel: string | undefined;

      // Determine Boss first-clear rewards before storing summary
      const bossDef = opp?.bossId ? BOSSES.find((b) => b.id === opp.bossId) : undefined;
      const isFirstBossClear = Boolean(
        won && bossDef && !save.player.defeatedBosses.includes(bossDef.id)
      );

      // Butin du champion : une arme de la classe du joueur, de belle qualité (le tirage est fixé par le duo joueur + champion).
      const bossLoot = isFirstBossClear && bossDef ? rollBossLoot(save.player, bossDef) : null;
      if (bossLoot) {
        bossLootLabel = bossLoot.isUpgrade ? bossLoot.label : `Nouvelle arme : ${bossLoot.label}`;
      }

      const nextStreakPreview = won ? save.player.streak + 1 : 0;
      const streakBonusGold = won ? computeStreakGoldBonus(rawSummary.goldEarned, nextStreakPreview) : 0;

      // Calcul ELO PvP asynchrone (hors Boss et hors adversaires trop faibles rapportant 0)
      const isRankedPvp = !bossDef && (rawSummary.levelGapMult ?? 1) > 0;
      const playerElo = save.player.elo ?? DEFAULT_ELO;
      const oppElo = opp?.onlineElo ?? opp?.elo ?? DEFAULT_ELO;
      const eloDelta = isRankedPvp ? computeEloDelta(playerElo, oppElo, won) : undefined;

      const finalSummary: CombatSummary = {
        ...rawSummary,
        goldEarned: rawSummary.goldEarned + streakBonusGold,
        streakBonusGold,
        eloDelta,
        bossDefeatedId: isFirstBossClear && bossDef ? bossDef.id : undefined,
        bossLootLabel,
      };

      setBattleSummary(finalSummary);
      setPaused(false);

      // Enregistre le combat dans le journal de défenses PvP du défenseur
      if (opp && !bossDef) {
        void recordPvpDefense({
          defender: opp,
          attacker: save.player,
          attackerWon: won,
          attackerEloDelta: eloDelta ?? 0,
          damageDealtByAttacker: rawSummary.playerDamageDealt,
        });
      }

      setSave((prev) => {
        const nextStreak = won ? prev.player.streak + 1 : 0;
        const nextDefeatedBosses = [...prev.player.defeatedBosses];
        const firstClear = Boolean(won && bossDef && !nextDefeatedBosses.includes(bossDef.id));
        if (won && bossDef && firstClear) nextDefeatedBosses.push(bossDef.id);

        const shardsWon = won ? (bossDef ? 18 : 5) : 0;
        const baseUpdatedPlayer: Brute = {
          ...prev.player,
          xp: prev.player.xp + finalSummary.xpEarned,
          gold: prev.player.gold + finalSummary.goldEarned,
          shards: (prev.player.shards ?? 0) + shardsWon,
          elo:
            eloDelta !== undefined
              ? applyEloDelta(prev.player.elo ?? DEFAULT_ELO, eloDelta)
              : prev.player.elo ?? DEFAULT_ELO,
          wins: prev.player.wins + (won ? 1 : 0),
          losses: prev.player.losses + (won ? 0 : 1),
          streak: nextStreak,
          bestStreak: Math.max(prev.player.bestStreak, nextStreak),
          defeatedBosses: nextDefeatedBosses,
        };
        const loot = firstClear && bossDef ? rollBossLoot(prev.player, bossDef) : null;
        const lootedPlayer = loot ? applyBossLoot(baseUpdatedPlayer, loot) : baseUpdatedPlayer;
        const masteryPlayer = finalSummary.masteryXpGained
          ? applyMasteryXpGains(lootedPlayer, finalSummary.masteryXpGained)
          : lootedPlayer;
        const updatedPlayer = won && opp && !bossDef ? recordOpponentWin(masteryPlayer, opp) : masteryPlayer;

        const updatedQuestProgress = {
          ...prev.questProgress,
          manualWins:
            prev.questProgress.manualWins + (won && prev.combatMode === 'manual' ? 1 : 0),
          totalCrits: prev.questProgress.totalCrits + finalSummary.playerCrits,
          perfectParries:
            (prev.questProgress.perfectParries ?? 0) + (finalSummary.playerPerfectParries ?? 0),
          postureBreaks:
            (prev.questProgress.postureBreaks ?? 0) + (finalSummary.playerPostureBreaks ?? 0),
          totalDamage:
            (prev.questProgress.totalDamage ?? 0) + Math.max(0, Math.round(finalSummary.playerDamageDealt)),
          totalDodges:
            (prev.questProgress.totalDodges ?? 0) + Math.max(0, finalSummary.playerDodges ?? 0),
        };

        const newRecord: FightRecord | null = opp
          ? {
              id: `fight_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
              timestamp: Date.now(),
              opponentName: opp.name,
              opponentLevel: opp.level,
              opponentAppearance: opp.appearance,
              arenaId: finalSummary.arenaId,
              won,
              damageDealt: finalSummary.playerDamageDealt,
              crits: finalSummary.playerCrits,
              xpEarned: finalSummary.xpEarned,
              goldEarned: finalSummary.goldEarned,
              wasBoss: Boolean(opp.bossId),
            }
          : null;

        const nextVictoryWinsRaw =
          (prev.dailyChest?.victoryWinsProgress ?? 0) + (won ? 1 : 0);
        const earnedVictoryChest = nextVictoryWinsRaw >= VICTORY_CHEST_WINS_TARGET;
        let nextDailyChest = {
          ...prev.dailyChest,
          victoryWinsProgress: earnedVictoryChest
            ? nextVictoryWinsRaw - VICTORY_CHEST_WINS_TARGET
            : nextVictoryWinsRaw,
          victoryChestsReady:
            (prev.dailyChest?.victoryChestsReady ?? 0) + (earnedVictoryChest ? 1 : 0),
        };
        if (won && bossDef) {
          const bossChestRarity: Rarity = bossDef.level >= 24 ? 'epique' : 'rare';
          nextDailyChest = awardColoredChest(nextDailyChest, bossChestRarity, 1);
        } else if (won && nextStreak > 0 && nextStreak % 3 === 0) {
          nextDailyChest = awardColoredChest(nextDailyChest, 'peu_commun', 1);
        }

        return syncActiveSlot({
          ...prev,
          player: updatedPlayer,
          questProgress: updatedQuestProgress,
          dailyChest: nextDailyChest,
          history: newRecord ? [newRecord, ...prev.history].slice(0, 30) : prev.history,
        });
      });
    },
    [activeOpponent, save.player]
  );

  const handleOpenDailyChest = useCallback(() => {
    soundEngine.unlock();
    const result = openDailyChest(save.player, save.dailyChest);
    if (!result) return;
    soundEngine.playQuestClaim();
    setSave((prev) =>
      syncActiveSlot({
        ...prev,
        player: result.brute,
        dailyChest: result.state,
      })
    );
    const cycleDay = ((result.state.streak - 1) % 7) + 1;
    setActiveChestReveal({
      openId: Date.now() + Math.random(),
      title: result.isMythicDay
        ? 'Coffre Mythique · Jour 7'
        : `Coffre Journalier · Jour ${cycleDay}/7`,
      subtitle: result.isMythicDay
        ? 'Série de 7 jours atteinte ! Butin Épique ou Légendaire garanti.'
        : 'Butin quotidien de votre Brute — revenez demain pour monter votre série !',
      isMythic: result.isMythicDay,
      chestRarity: result.chestRarity,
      upgradedFrom: result.upgradedFrom,
      pityTriggered: result.pityTriggered,
      rewards: result.rewards,
    });
  }, [save.player, save.dailyChest]);

  const handleOpenVictoryChest = useCallback(() => {
    soundEngine.unlock();
    const result = openVictoryChest(save.player, save.dailyChest);
    if (!result) return;
    soundEngine.playQuestClaim();
    setSave((prev) =>
      syncActiveSlot({
        ...prev,
        player: result.brute,
        dailyChest: result.state,
      })
    );
    setActiveChestReveal({
      openId: Date.now() + Math.random(),
      title: 'Coffre de Gladiateur',
      subtitle: `Récompense gagnée après ${VICTORY_CHEST_WINS_TARGET} victoires en Arène !`,
      isMythic: result.chestRarity === 'legendaire',
      chestRarity: result.chestRarity,
      upgradedFrom: result.upgradedFrom,
      pityTriggered: result.pityTriggered,
      source: { kind: 'victory' },
      rewards: result.rewards,
    });
  }, [save.player, save.dailyChest]);

  const handleOpenColoredChest = useCallback(
    (rarity: Rarity) => {
      soundEngine.unlock();
      const result = openColoredChest(save.player, save.dailyChest, rarity, {
        consumeFromInventory: true,
      });
      if (!result) return;
      soundEngine.playQuestClaim();
      setSave((prev) =>
        syncActiveSlot({
          ...prev,
          player: result.brute,
          dailyChest: result.state,
        })
      );
      const tier = CHEST_TIERS[result.chestRarity];
      setActiveChestReveal({
        openId: Date.now() + Math.random(),
        title: tier.name,
        subtitle: tier.subtitle,
        isMythic: result.chestRarity === 'legendaire',
        chestRarity: result.chestRarity,
        upgradedFrom: result.upgradedFrom,
        pityTriggered: result.pityTriggered,
        source: { kind: 'colored', rarity },
        rewards: result.rewards,
      });
    },
    [save.player, save.dailyChest]
  );

  const handleBuyColoredChest = useCallback(
    (rarity: Rarity) => {
      const tier = CHEST_TIERS[rarity];
      const price = getChestShopPrice(rarity, save.player.level);
      if (!tier || save.player.gold < price) return;
      soundEngine.unlock();
      const spentBrute: Brute = { ...save.player, gold: save.player.gold - price };
      const result = openColoredChest(spentBrute, save.dailyChest, rarity, {
        consumeFromInventory: false,
        isShopPurchase: true,
      });
      if (!result) return;
      soundEngine.playQuestClaim();
      setSave((prev) =>
        syncActiveSlot({
          ...prev,
          player: result.brute,
          dailyChest: result.state,
        })
      );
      const finalTier = CHEST_TIERS[result.chestRarity];
      setActiveChestReveal({
        openId: Date.now() + Math.random(),
        title: finalTier.name,
        subtitle: finalTier.subtitle,
        isMythic: result.chestRarity === 'legendaire',
        chestRarity: result.chestRarity,
        upgradedFrom: result.upgradedFrom,
        pityTriggered: result.pityTriggered,
        rewards: result.rewards,
      });
    },
    [save.player, save.dailyChest]
  );

  const handleBuyFureurGold = useCallback((amount: number, goldCost: number) => {
    if (amount <= 0 || goldCost <= 0) return;
    const now = Date.now();
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    setNowTick(now);
    setSave((prev) => {
      if (prev.player.gold < goldCost) return prev;
      return syncActiveSlot({
        ...prev,
        player: { ...prev.player, gold: prev.player.gold - goldCost },
        fureur: grantFureur(prev.fureur, amount, now),
      });
    });
  }, []);

  const handleMiniGameReward = useCallback((payload: MiniGameRewardPayload) => {
    setSave((prev) => {
      const today = getLocalDateKey();
      const curStats = prev.minigameStats;
      const sameDay = curStats.lastPlayDate === today;
      const nextStats = {
        lastPlayDate: today,
        playsToday: (sameDay ? curStats.playsToday : 0) + (payload.rewarded ? 1 : 0),
        totalWins: curStats.totalWins + (payload.score > 0 ? 1 : 0),
        bestAnvilScore:
          payload.game === 'anvil'
            ? Math.max(curStats.bestAnvilScore, payload.score)
            : curStats.bestAnvilScore,
        bestTargetScore:
          payload.game === 'targets'
            ? Math.max(curStats.bestTargetScore, payload.score)
            : curStats.bestTargetScore,
        bestDiceScore:
          payload.game === 'dice'
            ? Math.max(curStats.bestDiceScore, payload.score)
            : curStats.bestDiceScore,
      };

      if (!payload.rewarded) {
        return syncActiveSlot({ ...prev, minigameStats: nextStats });
      }

      let nextPlayer: Brute = {
        ...prev.player,
        gold: prev.player.gold + payload.gold,
      };
      if (payload.masteryXp && payload.masteryXp > 0) {
        nextPlayer = applyMasteryXpGains(nextPlayer, payload.masteryXp);
      }
      if (payload.consumableId) {
        const curQty = nextPlayer.consumables?.[payload.consumableId] ?? 0;
        nextPlayer = {
          ...nextPlayer,
          consumables: {
            ...(nextPlayer.consumables ?? {}),
            [payload.consumableId]: Math.min(5, curQty + 1),
          },
        };
      }
      const nextChestState = payload.chestRarity
        ? awardColoredChest(prev.dailyChest, payload.chestRarity, 1)
        : prev.dailyChest;

      return syncActiveSlot({
        ...prev,
        player: nextPlayer,
        dailyChest: nextChestState,
        minigameStats: nextStats,
      });
    });
  }, []);

  const handleClaimQuest = useCallback((questId: string) => {
    setSave((prev) => {
      const claimed = claimQuestReward(questId, prev.player, prev.questProgress);
      if (!claimed) return prev;
      soundEngine.playQuestClaim();
      return syncActiveSlot({
        ...prev,
        player: claimed.brute,
        questProgress: claimed.progress,
      });
    });
  }, []);

  const handleOpenLevelUp = useCallback(() => {
    if (save.player.level >= MAX_LEVEL) return;
    if (save.player.xp < getXpForNextLevel(save.player.level)) return;
    soundEngine.playClick();
    if (requiresAccountForNextLevel(save.player.level, authUser)) {
      setPendingLevelUpAfterAuth(true);
      setAuthModalReason('level5');
      return;
    }
    setLevelUpChoices(generateLevelUpChoices(save.player));
  }, [save.player, authUser]);

  const handleAuthSuccess = useCallback(
    (user: AuthUserState, chosenPseudo?: string) => {
      setAuthUser(user);
      setAuthModalReason(null);
      let updatedBrute = save.player;
      if (chosenPseudo && chosenPseudo.trim().length >= 2) {
        updatedBrute = { ...save.player, name: chosenPseudo.trim().slice(0, 18) };
        setSave((prev) => syncActiveSlot({ ...prev, player: updatedBrute }));
      }
      void publishBruteSnapshot(updatedBrute);
      if (pendingLevelUpAfterAuth) {
        setPendingLevelUpAfterAuth(false);
        if (updatedBrute.level < MAX_LEVEL && updatedBrute.xp >= getXpForNextLevel(updatedBrute.level)) {
          setLevelUpChoices(generateLevelUpChoices(updatedBrute));
        }
      }
    },
    [pendingLevelUpAfterAuth, save.player]
  );

  const handleSignOut = useCallback(() => {
    soundEngine.playClick();
    void signOutAccount();
  }, []);

  const handlePickLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      soundEngine.playVictory();
      const now = Date.now();
      setNowTick(now);
      setSave((prev) =>
        syncActiveSlot({
          ...prev,
          player: applyLevelUpChoice(prev.player, choice),
          fureur: grantFureur(prev.fureur, FUREUR_CONFIG.levelUpBonus, now),
        })
      );
      setLevelUpChoices(null);
      if (screen === 'battle') {
        setBattleSummary(null);
        setScreen('cell');
      }
    },
    [screen]
  );

  // Relance payante des cartes d'arsenal : une seule par montée de niveau.
  const handleRerollLevelUp = useCallback(() => {
    const paid = rerollArsenal(save.player);
    if (!paid) return;
    soundEngine.playClick();
    setSave((prev) => syncActiveSlot({ ...prev, player: paid }));
    setLevelUpChoices(generateLevelUpChoices(paid));
  }, [save.player]);

  const handleDismissNotice = useCallback(() => {
    setSave((prev) => syncActiveSlot({ ...prev, player: { ...prev.player, notice: undefined } }));
  }, []);

  const handleRematch = useCallback(() => {
    if (!activeOpponent) return;
    soundEngine.playClick();
    launchBattleNow(activeOpponent, activeOpponent.bossId ? battleArenaId : undefined);
  }, [activeOpponent, battleArenaId, launchBattleNow]);

  const handleBackToArena = useCallback(() => {
    soundEngine.playClick();
    setBattleSummary(null);
    setPaused(false);
    setScreen('arena');
  }, []);

  if (screen === 'title') {
    return (
      <TitleScreen
        playerBrute={save.player}
        isFirstVisit={save.onboarded === false}
        onStart={handleStartFromTitle}
        onOpenCreator={() => {
          soundEngine.unlock();
          soundEngine.playClick();
          setScreen(save.onboarded === false ? 'onboarding' : 'forge');
        }}
        onQuickFight={() => {
          if (save.onboarded === false) {
            soundEngine.unlock();
            soundEngine.playClick();
            setScreen('onboarding');
            return;
          }
          handleQuickFight();
        }}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <>
        <CharacterCreator
          sponsorMaster={sponsorMaster}
          onComplete={handleCompleteOnboarding}
          onBackToTitle={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
          onOpenAuth={() => setAuthModalReason('manual')}
        />
        {authModalReason && (
          <AuthModal
            defaultPseudo=""
            reason={authModalReason}
            onSuccess={handleAuthSuccess}
            onClose={() => {
              setAuthModalReason(null);
              setPendingLevelUpAfterAuth(false);
            }}
          />
        )}
      </>
    );
  }

  if (screen === 'battle' && activeOpponent) {
    return (
      <>
        <BattleView
          player={save.player}
          opponent={activeOpponent}
          arenaId={battleArenaId}
          battleSeed={battleSeed}
          paused={paused}
          isFinished={Boolean(battleSummary)}
          muted={save.muted}
          musicMuted={save.musicMuted}
          combatMode={save.combatMode}
          speedMultiplier={save.speedMultiplier}
          onTogglePause={() => {
            if (!battleSummary) setPaused((p) => !p);
          }}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleCombatMode={handleToggleCombatMode}
          onToggleSpeed={handleToggleSpeed}
          onConsumeItem={handleConsumeItem}
          onBattleComplete={handleBattleComplete}
        />

        {paused && !battleSummary && (
          <PauseModal
            muted={save.muted}
            musicMuted={save.musicMuted}
            onToggleMute={handleToggleMute}
            onToggleMusic={handleToggleMusic}
            onResume={() => {
              soundEngine.playClick();
              setPaused(false);
            }}
            onQuit={handleBackToArena}
          />
        )}

        {battleSummary && !levelUpChoices && (
          <ResultModal
            player={save.player}
            opponent={activeOpponent}
            summary={battleSummary}
            fureur={save.fureur}
            nowTick={nowTick}
            requiresAccountToLevelUp={requiresAccountForNextLevel(save.player.level, authUser)}
            onRematch={handleRematch}
            onBackToArena={handleBackToArena}
            onOpenLevelUp={handleOpenLevelUp}
          />
        )}

        {authModalReason && (
          <AuthModal
            defaultPseudo={save.player.name}
            reason={authModalReason}
            onSuccess={handleAuthSuccess}
            onClose={() => {
              setAuthModalReason(null);
              setPendingLevelUpAfterAuth(false);
            }}
          />
        )}

        {levelUpChoices && (
          <LevelUpModal
            brute={save.player}
            nextLevel={save.player.level + 1}
            choices={levelUpChoices}
            onPick={handlePickLevelUp}
            onReroll={handleRerollLevelUp}
          />
        )}
      </>
    );
  }

  const chestReady =
    canClaimDailyChest(save.dailyChest) ||
    save.dailyChest.victoryChestsReady > 0 ||
    getTotalStoredChests(save.dailyChest) > 0;

  return (
    <div className="min-h-dvh bg-[#18120E] text-[#F3E9D8] flex flex-col lg:pl-60">
      <div className="hidden lg:block">
        <SideNav
          player={save.player}
          fureur={save.fureur}
          nowTick={nowTick}
          authUser={authUser}
          onOpenAuth={() =>
            hasPermanentAccount(authUser) ? setShowAccountModal(true) : setAuthModalReason('manual')
          }
          onSignOut={() => setShowAccountModal(true)}
          activeScreen={screen}
          activeArenaTab={arenaInitialTab}
          muted={save.muted}
          musicMuted={save.musicMuted}
          chestReady={chestReady}
          onNavigate={(target) => {
            if (target === 'ladder') {
              setArenaInitialTab('ladder');
              setScreen('arena');
            } else {
              if (target === 'arena') setArenaInitialTab('rivals');
              setScreen(target);
            }
          }}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
        />
      </div>

      {/* Bandeau de ressources permanent sur mobile (Or + Éclats + Fureur + Compte) */}
      <header
        data-testid="mobile-resource-bar"
        className="lg:hidden sticky top-0 z-30 border-b border-[#2C211A] bg-[#140F0B]/95 backdrop-blur-xs px-2.5 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-mono-num">
          <button
            type="button"
            onClick={() => setScreen('cell')}
            className="text-left font-display font-bold text-[#F3E9D8] cursor-pointer whitespace-nowrap"
          >
            {save.player.name}{' '}
            <span className="font-mono-num text-[11px] font-normal text-[#9A8670]">Niv.{save.player.level}</span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <span className="font-semibold text-[#E8B54A]">{save.player.gold} or</span>
            <span className="font-semibold text-[#7DD3FC]">{save.player.shards ?? 0} écl.</span>
            <FureurBadge fureur={save.fureur} now={nowTick} compact className="!px-2 !py-0.5 !text-[11px]" />
            <button
              type="button"
              data-testid="mobile-account-btn"
              onClick={() =>
                hasPermanentAccount(authUser)
                  ? setShowAccountModal(true)
                  : setAuthModalReason('manual')
              }
              className={`rounded-md border px-2 py-0.5 font-sans text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                hasPermanentAccount(authUser)
                  ? 'border-[#15803D]/60 bg-[#14532D]/50 text-[#4ADE80]'
                  : 'border-[#E8B54A]/60 bg-[#2A1D14] text-[#FEF08A]'
              }`}
            >
              {hasPermanentAccount(authUser) ? '✓ Compte' : 'Compte'}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 lg:h-dvh lg:overflow-y-auto">
        {screen === 'cell' && (
          <FighterCell
            brute={save.player}
            roster={save.roster}
            activeCharacterId={save.activeCharacterId}
            questProgress={save.questProgress}
            dailyChest={save.dailyChest}
            fureur={save.fureur}
            nowTick={nowTick}
            onUpdateBrute={handleUpdateBrute}
            onSwitchCharacter={handleSwitchCharacter}
            onCreateCharacter={handleCreateCharacter}
            onDeleteCharacter={handleDeleteCharacter}
            onClaimQuest={handleClaimQuest}
            onOpenDailyChest={handleOpenDailyChest}
            onOpenVictoryChest={handleOpenVictoryChest}
            onOpenColoredChest={handleOpenColoredChest}
            onOpenForge={() => setScreen('forge')}
            onOpenShop={() => setScreen('shop')}
            onGoArena={() => {
              soundEngine.playClick();
              setArenaInitialTab('rivals');
              setScreen('arena');
            }}
            onOpenLadder={() => {
              soundEngine.playClick();
              setArenaInitialTab('ladder');
              setScreen('arena');
            }}
            onQuickFight={handleQuickFight}
            onOpenLevelUp={handleOpenLevelUp}
          />
        )}

        {screen === 'forge' && (
          <ForgeStudio
            brute={save.player}
            onUpdateBrute={handleUpdateBrute}
            onGoShop={() => {
              soundEngine.playClick();
              setScreen('shop');
            }}
            onGoArena={() => {
              soundEngine.playClick();
              setArenaInitialTab('rivals');
              setScreen('arena');
            }}
            onRequestReset={handleOpenResetModal}
          />
        )}

        {screen === 'shop' && (
          <ShopView
            brute={save.player}
            fureur={save.fureur}
            nowTick={nowTick}
            onUpdateBrute={handleUpdateBrute}
            onBuyColoredChest={handleBuyColoredChest}
            onBuyFureurGold={handleBuyFureurGold}
            onGoAtelier={() => {
              soundEngine.playClick();
              setScreen('forge');
            }}
            onGoArena={() => {
              soundEngine.playClick();
              setArenaInitialTab('rivals');
              setScreen('arena');
            }}
          />
        )}

        {screen === 'arena' && (
          <ArenaLobby
            player={save.player}
            selectedArena={save.selectedArena}
            initialTab={arenaInitialTab}
            fureur={save.fureur}
            nowTick={nowTick}
            onSelectArena={handleSelectArena}
            onUpdatePlayer={handleUpdateBrute}
            onChallenge={startBattleAgainst}
          />
        )}

        {screen === 'dojo' && (
          <DojoView
            player={save.player}
            fureur={save.fureur}
            pendingSponsor={sponsorMaster}
            onDismissPendingSponsor={() => setSponsorMaster(null)}
            onJoinMaster={handleJoinMaster}
            onClaimMilestone={handleClaimDojoMilestone}
            onChallenge={startBattleAgainst}
          />
        )}

        {screen === 'minigames' && (
          <MiniGamesView
            brute={save.player}
            stats={save.minigameStats}
            onClaimReward={handleMiniGameReward}
            onGoArena={() => setScreen('arena')}
            onGoCell={() => setScreen('cell')}
          />
        )}

        {screen === 'history' && (
          <HistoryView
            player={save.player}
            history={save.history}
            onRematchRival={startBattleAgainst}
            onGoArena={() => {
              soundEngine.playClick();
              setArenaInitialTab('rivals');
              setScreen('arena');
            }}
          />
        )}
      </div>

      <div className="lg:hidden">
        <BottomNav
          activeScreen={screen}
          activeArenaTab={arenaInitialTab}
          muted={save.muted}
          musicMuted={save.musicMuted}
          chestReady={chestReady}
          onNavigate={(target) => {
            if (target === 'ladder') {
              setArenaInitialTab('ladder');
              setScreen('arena');
            } else {
              if (target === 'arena') setArenaInitialTab('rivals');
              setScreen(target);
            }
          }}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
        />
      </div>

      {levelUpChoices && (
        <LevelUpModal
          brute={save.player}
          nextLevel={save.player.level + 1}
          choices={levelUpChoices}
          onPick={handlePickLevelUp}
          onReroll={handleRerollLevelUp}
        />
      )}

      {save.player.notice && !levelUpChoices && !activeChestReveal && (
        <div
          role="status"
          data-testid="update-notice"
          className="fixed inset-x-0 bottom-[76px] lg:bottom-4 z-40 flex justify-center px-3 pointer-events-none"
        >
          <div className="pointer-events-auto max-w-xl w-full rounded-xl parchment-panel shadow-xl shadow-black/40 px-3.5 py-2.5 flex items-start gap-3">
            <p className="text-xs leading-snug flex-1">{save.player.notice}</p>
            <button
              type="button"
              onClick={handleDismissNotice}
              className="shrink-0 min-h-[32px] px-3 rounded-lg bg-[#241A15] text-[#FAF1E2] font-display text-xs font-extrabold cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}

      {activeChestReveal && (() => {
        const nextVictoryCount =
          activeChestReveal.source?.kind === 'victory' ? save.dailyChest.victoryChestsReady : 0;
        const nextColoredCount =
          activeChestReveal.source?.kind === 'colored'
            ? getChestInventory(save.dailyChest)[activeChestReveal.source.rarity]
            : 0;
        const nextCount = nextVictoryCount || nextColoredCount;
        const onOpenNext =
          activeChestReveal.source?.kind === 'victory' && nextVictoryCount > 0
            ? handleOpenVictoryChest
            : activeChestReveal.source?.kind === 'colored' && nextColoredCount > 0
            ? () => handleOpenColoredChest(activeChestReveal.source!.kind === 'colored' ? activeChestReveal.source!.rarity : 'commun')
            : undefined;
        const nextLabel =
          activeChestReveal.source?.kind === 'colored'
            ? `Ouvrir ${CHEST_TIERS[activeChestReveal.source.rarity].shortName} (×${nextCount})`
            : `Ouvrir suivant (×${nextCount})`;
        return (
          <ChestModal
            key={activeChestReveal.openId}
            title={activeChestReveal.title}
            subtitle={activeChestReveal.subtitle}
            isMythic={activeChestReveal.isMythic}
            chestRarity={activeChestReveal.chestRarity}
            upgradedFrom={activeChestReveal.upgradedFrom}
            pityTriggered={activeChestReveal.pityTriggered}
            rewards={activeChestReveal.rewards}
            nextCount={nextCount}
            nextLabel={nextLabel}
            onOpenNext={onOpenNext}
            onClose={() => setActiveChestReveal(null)}
          />
        );
      })()}

      {authModalReason && (
        <AuthModal
          defaultPseudo={save.player.name}
          reason={authModalReason}
          onSuccess={handleAuthSuccess}
          onClose={() => {
            setAuthModalReason(null);
            setPendingLevelUpAfterAuth(false);
          }}
        />
      )}

      {showAccountModal && authUser && hasPermanentAccount(authUser) && (
        <AccountModal
          authUser={authUser}
          playerName={save.player.name}
          playerLevel={save.player.level}
          onSignOut={handleSignOut}
          onClose={() => setShowAccountModal(false)}
        />
      )}

      {directChallengeTarget && (
        <FighterProfileModal
          fighter={directChallengeTarget}
          isDirectChallenge
          hasFureur={save.fureur.current >= FUREUR_CONFIG.fightCost}
          lockReason={getRematchLockStatus(save.player, directChallengeTarget).reason}
          onChallenge={(target) => {
            setDirectChallengeTarget(null);
            soundEngine.playClick();
            startBattleAgainst(target);
          }}
          onClose={() => setDirectChallengeTarget(null)}
        />
      )}

      {pendingBattle && (
        <PreBattleModal
          player={save.player}
          opponent={pendingBattle.opponent}
          forcedArenaId={pendingBattle.arenaOverride}
          onConfirm={handleConfirmPreBattle}
          onCancel={() => setPendingBattle(null)}
        />
      )}

      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Créer une nouvelle Brute à zéro"
          data-testid="reset-brute-modal"
          className="fixed inset-0 z-50 bg-[#120C09]/85 flex items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-lg rounded-2xl parchment-panel max-h-[88dvh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1E130D]">
                  Nouvelle Brute (Remise à zéro · Niv. 1)
                </h2>
                <p className="text-xs text-[#5E4736] mt-0.5">
                  Repartez au Niveau 1 avec votre classe de combat, votre style (Arc, Magie, Corps-à-corps,
                  Bouclier ou Mains Libres) et 135 Or de départ.
                </p>
              </div>

              <div>
                <label
                  htmlFor="reset-brute-name"
                  className="block text-xs font-extrabold text-[#4A3525] mb-1"
                >
                  Nom de votre Brute
                </label>
                <input
                  id="reset-brute-name"
                  type="text"
                  value={resetName}
                  onChange={(e) => setResetName(e.target.value)}
                  maxLength={18}
                  className="w-full min-h-[40px] rounded-xl bg-[#FFFDF8] border border-[#2A1C14] px-3 text-sm font-bold text-[#1E130D] focus:outline-none focus:ring-2 focus:ring-[#D94126]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-extrabold text-[#4A3525]">
                  Choisissez votre Classe &amp; Style de Combat
                </span>
                <div className="space-y-1.5">
                  {STARTER_ORIGINS.map((origin) => {
                    const cls = COMBAT_CLASSES[origin.id];
                    const selected = resetClassId === origin.id;
                    return (
                      <button
                        key={origin.id}
                        type="button"
                        data-testid={`reset-class-${origin.id}`}
                        onClick={() => setResetClassId(origin.id)}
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
                              {cls.name} · {cls.passiveName}
                            </span>
                            <span
                              className={`text-[10px] font-bold shrink-0 ${
                                selected ? 'text-[#FACC15]' : 'text-[#7C2D12]'
                              }`}
                            >
                              {origin.starterShield ? 'Avec Bouclier' : 'Mains Libres'}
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

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 py-3 bg-[#EBD9BA] border-t-2 border-[#2A1C14]/20">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="comic-btn min-h-[42px] px-4 rounded-xl bg-[#FAF1E2] text-[#241811] font-display text-xs font-extrabold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                data-testid="confirm-reset-brute-btn"
                onClick={handleConfirmReset}
                className="comic-btn min-h-[42px] px-4 rounded-xl bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] font-display text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                Créer à zéro (Niv. 1)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
