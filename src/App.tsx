import { useCallback, useEffect, useMemo, useLayoutEffect, useRef, useState } from 'react';
import { Coins, Gem, User, X } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { ArenaLobby } from './components/ArenaLobby';
import { AuthModal } from './components/AuthModal';
import { LevelUpModal, PauseModal, ResultModal } from './components/BattleModals';
import { BattleView } from './components/BattleView';
import { BottomNav, SideNav } from './components/BottomNav';
import { CharacterCreator } from './components/CharacterCreator';
import { ChestModal } from './components/ChestModal';
import { ControlCenterView } from './components/ControlCenterView';
import { DojoView } from './components/DojoView';
import { FureurBadge } from './components/FureurBadge';
import { FighterCell } from './components/FighterCell';
import { FighterProfileModal } from './components/FighterProfileModal';
import { ForgeStudio } from './components/ForgeStudio';
import { HistoryView } from './components/HistoryView';
import { LostFightersModal } from './components/LostFightersModal';
import { PreBattleModal } from './components/PreBattleModal';
import { ShopView } from './components/ShopView';
import { TitleScreen } from './components/TitleScreen';
import { TrainingDone } from './components/Training';
import { applyDevLevelParam, clearDevLevelParam } from './game/devTools';
import { BOSSES, CONSUMABLE_LIST, GEAR, SKILL_LIST, STARTER_ORIGINS, WEAPON_LIST } from './game/catalog';
import { canClassUseItem, COMBAT_CLASSES, getBruteCombatClass, MAX_LEVEL } from './game/balance';
import {
  applyBossLoot,
  applyLevelUpChoice,
  countPendingLevelUps,
  generateArenaOpponents,
  getBoardSeed,
  generateLevelUpChoices,
  getXpForNextLevel,
  rerollArsenal,
  rollBossLoot,
} from './game/bruteGenerator';
import { BUILDS } from './game/builds';
import {
  awardColoredChest,
  canClaimDailyChest,
  CHEST_TIERS,
  getChestInventory,
  getChestShopPrice,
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
import { applyEloDelta, computeEloDelta, DEFAULT_ELO, ELO_REV } from './game/elo';
import { asTrainee, createTrainingPartner, trainingReward } from './game/training';
import {
  fetchFighterById,
  fetchMatchmakingOpponents,
  formatPseudo,
  isFirebaseConfigured,
  publishBruteSnapshot,
  recordPvpDefense,
  releasePseudo,
  reservePseudo,
  snapshotToBrute,
} from './game/pvpService';
import {
  AuthUserState,
  GUEST_MAX_LEVEL,
  hasPermanentAccount,
  requiresAccountForNextLevel,
} from './game/authService';
import { rebuildLostFighter } from './game/cloudSave';
import { withRoster } from './game/accountSave';
import { useAccountSync } from './game/useAccountSync';
import {
  AdminGlobalConfig,
  applyAdminGiftToSave,
  DEFAULT_ADMIN_CONFIG,
  fetchAdminGlobalConfig,
  isAdminUser,
  LocalGodAction,
  logGlobalBattle,
  subscribePendingAdminGifts,
} from './game/adminService';
import { MASTERY_RANK_XP, MAX_MASTERY_RANK } from './game/weaponMastery';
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
  MAX_ROSTER_SLOTS,
  resetActiveCharacter,
  SaveData,
  saveGameData,
  stampChange,
  switchActiveCharacter,
  syncActiveSlot,
} from './game/storage';
import { canFightOpponent, getRematchLockStatus, recordOpponentWin } from './game/antiFarm';
import { getRematchPlayerId, opponentRef, rebuildOpponent } from './game/rematch';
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

/** Sans service de comptes (partie locale), pas de palier invité : il n'y aurait aucun compte à créer. */
const ACCOUNTS_ONLINE = isFirebaseConfigured();

export default function App() {
  const [save, setSaveState] = useState<SaveData>(() => applyDevLevelParam(loadSaveData()));
  const saveRef = useRef(save);
  /** Remplace la partie telle quelle : chargement, connexion, copie d'un autre appareil. */
  const replaceSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSaveState(next);
  }, []);
  /** Fait évoluer la partie. Appliqué tout de suite : deux actions rapprochées s'enchaînent sur la bonne version. */
  const setSave = useCallback((action: SaveData | ((prev: SaveData) => SaveData)) => {
    const prev = saveRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    if (next === prev) return;
    const stamped = stampChange(prev, next, Date.now());
    saveRef.current = stamped;
    setSaveState(stamped);
  }, []);
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('defi')) {
        return save.onboarded === false ? 'onboarding' : 'arena';
      }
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
  /** combat guidé en cours : hors classement, sans Fureur ni journal ; seul le premier rapporte (`rewarded`) */
  const [training, setTraining] = useState<{
    hero: Brute;
    partner: Brute;
    rewarded: boolean;
    over: boolean;
    gain: { xp: number; gold: number } | null;
  } | null>(null);
  /** de retour du combat guidé : la Cellule montre où trouver le premier vrai adversaire */
  const [firstFightHint, setFirstFightHint] = useState(false);
  const [levelUpChoices, setLevelUpChoices] = useState<LevelUpChoice[] | null>(null);
  /** niveaux pris d'affilée : « 2 sur 5 » */
  const [levelUpRun, setLevelUpRun] = useState<{ index: number; total: number }>({ index: 1, total: 1 });
  /** prochain adversaire du combat rapide (null : recherche en cours) */
  const [quickOpponent, setQuickOpponent] = useState<Brute | null>(null);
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
  const [loadingChallenge, setLoadingChallenge] = useState<boolean>(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [pendingSponsorId, setPendingSponsorId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('parrain');
    return raw ? raw.trim().slice(0, 80) : null;
  });
  const [sponsorMaster, setSponsorMaster] = useState<{ id: string; name: string; level: number } | null>(null);
  const [authModalReason, setAuthModalReason] = useState<'level5' | 'manual' | 'login' | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [pendingLevelUpAfterAuth, setPendingLevelUpAfterAuth] = useState(false);
  const [adminConfig, setAdminConfig] = useState<AdminGlobalConfig>(DEFAULT_ADMIN_CONFIG);
  const [dismissedAnnouncementAt, setDismissedAnnouncementAt] = useState<number>(0);
  const [adminGiftBanner, setAdminGiftBanner] = useState<string | null>(null);
  const [showLostFighters, setShowLostFighters] = useState(false);
  const handledChallengeRef = useRef<string | null>(null);
  const handledSponsorRef = useRef<string | null>(null);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  // chaque écran s'ouvre par le haut, même quand on quitte l'accueil depuis le bas de la page
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen]);
  /** pseudo choisi à l'inscription, appliqué une fois le combattant rattaché au compte */
  const chosenPseudoRef = useRef<string | null>(null);
  const adoptedGuestRef = useRef(false);

  const applyChosenPseudo = useCallback(() => {
    const pseudo = formatPseudo(chosenPseudoRef.current ?? '');
    if (!adoptedGuestRef.current || pseudo.length < 2) return;
    chosenPseudoRef.current = null;
    const hero = saveRef.current.player;
    if (hero.name === pseudo) return;
    void releasePseudo(hero.name, hero.id);
    void reservePseudo(pseudo, hero.id);
    setSave((prev) => syncActiveSlot({ ...prev, player: { ...prev.player, name: pseudo } }));
  }, [setSave]);

  /** Une autre partie s'affiche : on quitte le combat et les fenêtres de l'ancienne. */
  const leaveCurrentGame = useCallback(() => {
    setActiveOpponent(null);
    setPendingBattle(null);
    setBattleSummary(null);
    setLevelUpChoices(null);
    setActiveChestReveal(null);
    setTraining(null);
    setPaused(false);
    setShowAccountModal(false);
  }, []);

  // Connexion, partie du compte, enregistrement en ligne (voir useAccountSync.ts et accountSave.ts)
  const account = useAccountSync({
    save,
    saveRef,
    replaceSave,
    isBusy: () => screenRef.current === 'battle',
    onOpened: ({ previousHeroId, adoptedGuest }) => {
      adoptedGuestRef.current = adoptedGuest;
      if (adoptedGuest) applyChosenPseudo();
      if (previousHeroId !== saveRef.current.player.id) {
        leaveCurrentGame();
        setPendingLevelUpAfterAuth(false);
        if (screenRef.current !== 'title') setScreen('cell');
      } else if (screenRef.current === 'onboarding') {
        setScreen('cell');
      }
    },
    onEmpty: () => {
      adoptedGuestRef.current = false;
      leaveCurrentGame();
      setPendingLevelUpAfterAuth(false);
      if (screenRef.current !== 'title') setScreen('onboarding');
    },
    onSignedOut: () => {
      adoptedGuestRef.current = false;
      chosenPseudoRef.current = null;
      leaveCurrentGame();
      setScreen('title');
    },
  });
  const authUser = account.authUser;
  const isAdmin = isAdminUser(authUser);
  /** compte connecté ET sa partie à l'écran : on peut publier, recevoir un cadeau, enregistrer */
  const accountReady = hasPermanentAccount(authUser) && account.owned;

  // Charge l'annonce globale & multiplicateurs d'événement publiés depuis le Centre de contrôle
  useEffect(() => {
    void fetchAdminGlobalConfig().then((cfg) => setAdminConfig(cfg));
  }, []);

  // Écoute en temps réel la boîte aux cadeaux admin (users/{uid}/gifts) : réception instantanée sans écrasement !
  useEffect(() => {
    if (!authUser || !accountReady) return;
    return subscribePendingAdminGifts(authUser.uid, (gift) => {
      soundEngine.unlock();
      soundEngine.playQuestClaim();
      let receivedLabel = '';
      setSave((prev) => {
        const { next, summaryParts } = applyAdminGiftToSave(prev, gift, Date.now());
        receivedLabel = summaryParts.join(' · ');
        return next;
      });
      const msgText = gift.message ? ` « ${gift.message} »` : '';
      setAdminGiftBanner(
        `Cadeau reçu${receivedLabel ? ` : ${receivedLabel}` : ''} !${msgText}`
      );
      window.setTimeout(() => setAdminGiftBanner(null), 7000);
    });
  }, [accountReady, authUser, setSave]);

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
  }, [save.fureur.current, save.fureur.max, setSave]);

  // Sync mute & music preferences with procedural SoundEngine
  useEffect(() => {
    soundEngine.syncAudioSettings(save.muted, save.musicMuted);
  }, [save.muted, save.musicMuted]);

  // Switch procedural soundtrack dynamically (Boss anthem vs Arena Battle vs Courtyard Hub)
  useEffect(() => {
    if (screen === 'battle') {
      soundEngine.setMusicTheme(!training && activeOpponent?.bossId ? 'boss' : 'battle');
    } else if (screen === 'title') {
      soundEngine.setMusicTheme('none');
    } else {
      soundEngine.setMusicTheme('hub');
    }
  }, [screen, activeOpponent, Boolean(training)]);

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
    if (save.onboarded === false || !account.owned) return;
    // plusieurs changements de suite (équiper trois pièces) ne font qu'un envoi ; quitter la page envoie aussitôt
    let done = false;
    const publish = () => {
      if (done) return;
      done = true;
      void publishBruteSnapshot(save.player);
    };
    const timer = window.setTimeout(publish, 4000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') publish();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [account.owned, save.onboarded, save.player]);

  // Résolution automatique des liens de défi direct (?defi=<fighterId>)
  useEffect(() => {
    if (!pendingChallengeId) return;
    if (handledChallengeRef.current === pendingChallengeId) return;
    handledChallengeRef.current = pendingChallengeId;
    const targetId = pendingChallengeId;
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('defi');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    setLoadingChallenge(true);
    setChallengeError(null);
    void fetchFighterById(targetId)
      .then((rec) => {
        setPendingChallengeId(null);
        setLoadingChallenge(false);
        if (!rec) {
          setChallengeError(
            'Défi introuvable : demandez à votre ami de connecter son compte (bouton Compte) puis de renvoyer son lien.'
          );
          return;
        }
        const targetBrute = snapshotToBrute(rec);
        setDirectChallengeTarget(targetBrute);
        setScreen((prev) => {
          if (save.onboarded === false) return 'onboarding';
          return prev === 'title' ? 'arena' : prev;
        });
      })
      .catch(() => {
        setPendingChallengeId(null);
        setLoadingChallenge(false);
        setChallengeError('Impossible de charger le lien de défi pour le moment. Réessayez.');
      });
  }, [pendingChallengeId, save.onboarded]);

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
    setSave((prev) => {
      const next = createCharacterInRoster(prev, name, classId);
      if (!next) return prev;
      void reservePseudo(next.player.name, next.player.id);
      return next;
    });
  }, []);

  const handleDeleteCharacter = useCallback((targetId: string) => {
    setSave((prev) => {
      const target = prev.roster.find((s) => s.id === targetId);
      if (target) {
        void releasePseudo(target.brute.name, target.brute.id);
      }
      return deleteCharacterFromRoster(prev, targetId);
    });
  }, []);

  const handleOpenResetModal = useCallback(() => {
    setResetName(save.player.name || 'Kaelen');
    setResetClassId(save.player.originId ?? 'gladiateur');
    setShowResetModal(true);
  }, [save.player.name, save.player.originId]);

  const handleConfirmReset = useCallback(() => {
    const cleaned = formatPseudo(resetName) || 'Kaelen';
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    const old = saveRef.current.player;
    const fresh = resetActiveCharacter(saveRef.current, resetClassId, cleaned);
    void releasePseudo(old.name, old.id).then(() => reservePseudo(fresh.player.name, fresh.player.id));
    setSave(fresh);
    setBattleSummary(null);
    setLevelUpChoices(null);
    setActiveChestReveal(null);
    setShowResetModal(false);
    setScreen('forge');
  }, [resetClassId, resetName, setSave]);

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
      setFirstFightHint(false);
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

  /** Revanche depuis le Journal : un vrai joueur est relu en ligne, un bot ou un champion est refait tel qu'il était. */
  const handleJournalRematch = useCallback(
    async (rec: FightRecord) => {
      const playerId = getRematchPlayerId(rec);
      if (!playerId) {
        const { opponent, arenaId } = rebuildOpponent(rec, save.player);
        startBattleAgainst(opponent, arenaId);
        return;
      }
      setChallengeError(null);
      const found = await fetchFighterById(playerId);
      const opponent = found && snapshotToBrute(found);
      const lock = opponent && getRematchLockStatus(save.player, opponent);
      if (!opponent) setChallengeError(`${rec.opponentName} est introuvable pour le moment. Réessayez un peu plus tard.`);
      else if (lock?.locked) setChallengeError(`${opponent.name} : ${lock.reason}.`);
      else startBattleAgainst(opponent);
    },
    [save.player, startBattleAgainst]
  );

  /** noms des derniers adversaires, du plus récent au plus ancien : l'arène et le duel rapide évitent de les reproposer */
  const recentOpponents = useMemo(() => save.history.map((h) => h.opponentName), [save.history]);

  const handleQuickFight = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const candidates = generateArenaOpponents(save.player.level, Date.now(), getBoardSeed(save.player), recentOpponents);
    startBattleAgainst(candidates[1]);
  }, [recentOpponents, save.player, startBattleAgainst]);

  /** classe et voie choisies sur l'accueil, reprises par l'écran de création */
  const [startWith, setStartWith] = useState<{ classId: BuildClassId; build?: string }>();

  const handleStartFromTitle = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setScreen(save.onboarded === false ? 'onboarding' : 'cell');
  }, [save.onboarded]);

  /** Combat guidé : juste après la création (il rapporte un niveau), ou rejoué depuis le guide. */
  const startTraining = useCallback((hero: Brute, rewarded: boolean) => {
    soundEngine.unlock();
    setTraining({ hero: asTrainee(hero), partner: createTrainingPartner(), rewarded, over: false, gain: null });
    setScreen('battle');
  }, []);

  const handleTrainingWon = useCallback(() => {
    if (!training || training.over) return;
    const gain = training.rewarded ? trainingReward(saveRef.current.player) : null;
    if (gain) {
      setSave((prev) =>
        syncActiveSlot({ ...prev, player: { ...prev.player, xp: prev.player.xp + gain.xp, gold: prev.player.gold + gain.gold } })
      );
    }
    setTraining({ ...training, over: true, gain });
  }, [setSave, training]);

  const leaveTraining = useCallback(() => {
    setFirstFightHint(Boolean(training?.rewarded));
    setTraining(null);
    setLevelUpChoices(null);
    setScreen('cell');
  }, [training]);

  const handleCompleteOnboarding = useCallback(
    (name: string, classId: BuildClassId, appearance: BruteAppearance, build: string) => {
      let fresh = createCustomizedSave(name, classId, appearance, {
        muted: save.muted,
        musicMuted: save.musicMuted,
        combatMode: save.combatMode,
        speedMultiplier: save.speedMultiplier,
      });
      if (BUILDS[build]?.classId === classId) fresh = syncActiveSlot({ ...fresh, player: { ...fresh.player, build } });
      const owner = saveRef.current;
      if (owner.ownerUid) fresh = { ...fresh, ownerUid: owner.ownerUid, deletedIds: owner.deletedIds };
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
        void registerOrSyncPadawan(sponsorMaster.id, boostedPlayer);
        setSponsorMaster(null);
      }
      void reservePseudo(fresh.player.name, fresh.player.id);
      saveGameData(fresh);
      setSave(fresh);
      startTraining(fresh.player, true);
    },
    [save.combatMode, save.musicMuted, save.muted, save.speedMultiplier, sponsorMaster, startTraining]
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
      const isHeroicBoss = Boolean(bossDef && opp?.bossHeroic);
      const isFirstBossClear = Boolean(
        won && bossDef && !isHeroicBoss && !save.player.defeatedBosses.includes(bossDef.id)
      );
      const isFirstHeroicClear = Boolean(
        won && bossDef && isHeroicBoss && !(save.player.defeatedHeroicBosses ?? []).includes(bossDef.id)
      );

      // Butin du champion : arme exclusive sur 1ère victoire normale (ou upgrade en Héroïque si améliorable)
      const bossLoot = (isFirstBossClear || isFirstHeroicClear) && bossDef ? rollBossLoot(save.player, bossDef) : null;
      if (bossLoot) {
        bossLootLabel = bossLoot.isUpgrade ? bossLoot.label : `Nouvelle arme : ${bossLoot.label}`;
      }

      const eventXpMult = adminConfig.xpMult > 1 ? adminConfig.xpMult : 1;
      const eventGoldMult = adminConfig.goldMult > 1 ? adminConfig.goldMult : 1;
      const boostedXp = Math.round(rawSummary.xpEarned * eventXpMult);
      const boostedBaseGold = Math.round(rawSummary.goldEarned * eventGoldMult);

      const nextStreakPreview = won ? save.player.streak + 1 : 0;
      const streakBonusGold = won ? computeStreakGoldBonus(boostedBaseGold, nextStreakPreview) : 0;

      // Calcul ELO PvP asynchrone (hors Boss et hors adversaires trop faibles rapportant 0)
      const isRankedPvp = !bossDef && (rawSummary.levelGapMult ?? 1) > 0;
      const playerElo = save.player.elo ?? DEFAULT_ELO;
      const oppElo = opp?.onlineElo ?? opp?.elo ?? DEFAULT_ELO;
      const eloDelta = isRankedPvp ? computeEloDelta(playerElo, oppElo, won, opp?.level) : undefined;

      const finalSummary: CombatSummary = {
        ...rawSummary,
        xpEarned: boostedXp,
        goldEarned: boostedBaseGold + streakBonusGold,
        streakBonusGold,
        eloDelta,
        bossDefeatedId: (isFirstBossClear || isFirstHeroicClear) && bossDef ? bossDef.id : undefined,
        bossLootLabel,
      };

      setBattleSummary(finalSummary);
      setPaused(false);

      // Enregistre le combat dans le flux global admin (Centre de contrôle)
      if (opp) {
        void logGlobalBattle({
          player: save.player,
          opponent: opp,
          won,
          mode: save.combatMode,
          arenaId: rawSummary.arenaId,
          damageDealt: rawSummary.playerDamageDealt,
          eloDelta: eloDelta ?? 0,
          uid: authUser?.uid ?? null,
        });
      }

      // Enregistre le combat dans le journal de défenses PvP du défenseur
      if (opp && !bossDef) {
        void recordPvpDefense({
          defender: opp,
          attacker: save.player,
          attackerWon: won,
          damageDealtByAttacker: rawSummary.playerDamageDealt,
        });
      }

      setSave((prev) => {
        const nextStreak = won ? prev.player.streak + 1 : 0;
        const nextDefeatedBosses = [...prev.player.defeatedBosses];
        const nextDefeatedHeroicBosses = [...(prev.player.defeatedHeroicBosses ?? [])];
        const firstClear = Boolean(won && bossDef && !isHeroicBoss && !nextDefeatedBosses.includes(bossDef.id));
        const firstHeroic = Boolean(won && bossDef && isHeroicBoss && !nextDefeatedHeroicBosses.includes(bossDef.id));
        if (won && bossDef && firstClear) nextDefeatedBosses.push(bossDef.id);
        if (won && bossDef && firstHeroic) nextDefeatedHeroicBosses.push(bossDef.id);

        const shardsWon = won
          ? bossDef
            ? finalSummary.bossShardsWon ?? 18
            : (finalSummary.levelGapMult ?? 1) > 0
            ? 5
            : 0
          : 0;
        const baseUpdatedPlayer: Brute = {
          ...prev.player,
          xp: prev.player.xp + finalSummary.xpEarned,
          gold: prev.player.gold + finalSummary.goldEarned,
          shards: (prev.player.shards ?? 0) + shardsWon,
          elo:
            eloDelta !== undefined
              ? applyEloDelta(prev.player.elo ?? DEFAULT_ELO, eloDelta)
              : prev.player.elo ?? DEFAULT_ELO,
          eloRev: ELO_REV,
          wins: prev.player.wins + (won ? 1 : 0),
          losses: prev.player.losses + (won ? 0 : 1),
          streak: nextStreak,
          bestStreak: Math.max(prev.player.bestStreak, nextStreak),
          defeatedBosses: nextDefeatedBosses,
          defeatedHeroicBosses: nextDefeatedHeroicBosses,
        };
        const loot = (firstClear || firstHeroic) && bossDef ? rollBossLoot(prev.player, bossDef) : null;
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
              ...opponentRef(opp),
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
        if (won && bossDef && finalSummary.bossChestRarity) {
          nextDailyChest = awardColoredChest(nextDailyChest, finalSummary.bossChestRarity, 1);
        } else if (won && !bossDef && nextStreak > 0 && nextStreak % 3 === 0) {
          nextDailyChest = awardColoredChest(nextDailyChest, 'peu_commun', 1);
        }

        const nextFureur =
          won && bossDef && finalSummary.bossFureurWon
            ? grantFureur(prev.fureur, finalSummary.bossFureurWon, Date.now())
            : prev.fureur;

        return syncActiveSlot({
          ...prev,
          player: updatedPlayer,
          questProgress: updatedQuestProgress,
          dailyChest: nextDailyChest,
          fureur: nextFureur,
          history: newRecord ? [newRecord, ...prev.history].slice(0, 30) : prev.history,
        });
      });
    },
    [activeOpponent, save.player, save.combatMode, adminConfig.xpMult, adminConfig.goldMult, authUser?.uid]
  );

  const handleLocalGodAction = useCallback(
    (action: LocalGodAction) => {
      if (!isAdmin) return;
      const now = Date.now();
      if (action.type === 'open_chest_now') {
        soundEngine.unlock();
        const result = openColoredChest(save.player, save.dailyChest, action.rarity, {
          consumeFromInventory: false,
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
          subtitle: 'Ouvert en Mode Dieu',
          isMythic: result.chestRarity === 'legendaire',
          chestRarity: result.chestRarity,
          upgradedFrom: result.upgradedFrom,
          pityTriggered: result.pityTriggered,
          rewards: result.rewards,
        });
        return;
      }
      setSave((prev) => {
        if (action.type === 'gold') {
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, gold: Math.max(0, prev.player.gold + action.amount) },
          });
        }
        if (action.type === 'shards') {
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, shards: Math.max(0, (prev.player.shards ?? 0) + action.amount) },
          });
        }
        if (action.type === 'fureur') {
          return syncActiveSlot({
            ...prev,
            fureur: grantFureur(prev.fureur, action.amount, now),
          });
        }
        if (action.type === 'chest') {
          const qty = Math.max(1, action.count ?? 1);
          return syncActiveSlot({
            ...prev,
            dailyChest: awardColoredChest(prev.dailyChest, action.rarity, qty),
          });
        }
        if (action.type === 'all_chests') {
          let nextChest = prev.dailyChest;
          for (const r of ['commun', 'peu_commun', 'rare', 'epique', 'legendaire'] as Rarity[]) {
            nextChest = awardColoredChest(nextChest, r, 1);
          }
          nextChest = {
            ...nextChest,
            victoryChestsReady: (nextChest.victoryChestsReady ?? 0) + 1,
          };
          return syncActiveSlot({ ...prev, dailyChest: nextChest });
        }
        if (action.type === 'reset_daily_chest') {
          return syncActiveSlot({
            ...prev,
            dailyChest: { ...prev.dailyChest, lastClaimDate: null },
          });
        }
        if (action.type === 'set_level') {
          const targetLv = Math.max(1, Math.min(MAX_LEVEL, action.level));
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, level: targetLv, xp: 0 },
          });
        }
        if (action.type === 'set_elo') {
          const targetElo = Math.max(600, Math.min(4500, Math.round(action.elo)));
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, elo: targetElo, eloRev: ELO_REV },
          });
        }
        if (action.type === 'boost_stats') {
          const d = action.statDelta ?? 0;
          const hpD = action.hp ?? 0;
          return syncActiveSlot({
            ...prev,
            player: {
              ...prev.player,
              stats: {
                hp: prev.player.stats.hp + hpD,
                strength: prev.player.stats.strength + d,
                agility: prev.player.stats.agility + d,
                speed: prev.player.stats.speed + d,
                intelligence: (prev.player.stats.intelligence ?? 5) + d,
              },
            },
          });
        }
        if (action.type === 'max_mastery') {
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, masteryXp: MASTERY_RANK_XP[MAX_MASTERY_RANK - 1] },
          });
        }
        if (action.type === 'unlock_pets_alpha') {
          return syncActiveSlot({
            ...prev,
            player: {
              ...prev.player,
              pets: ['ours', 'loup', 'chien'],
              petLevels: { chien: 10, loup: 10, ours: 10 },
            },
          });
        }
        if (action.type === 'unlock_class_spells') {
          const cid = getBruteCombatClass(prev.player).id;
          const classSkillIds = SKILL_LIST.filter((s) => canClassUseItem(s, cid)).map((s) => s.id);
          const merged = Array.from(new Set([...prev.player.skills, ...classSkillIds]));
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, skills: merged },
          });
        }
        if (action.type === 'unlock_class_weapons') {
          const cid = getBruteCombatClass(prev.player).id;
          const classWepIds = WEAPON_LIST.filter((w) => canClassUseItem(w, cid)).map((w) => w.id);
          const merged = Array.from(new Set([...prev.player.weapons, ...classWepIds]));
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, weapons: merged },
          });
        }
        if (action.type === 'fill_potions') {
          const full: Record<string, number> = {};
          for (const c of CONSUMABLE_LIST) full[c.id] = 5;
          return syncActiveSlot({
            ...prev,
            player: { ...prev.player, consumables: full },
          });
        }
        if (action.type === 'switch_class') {
          const clsDef = COMBAT_CLASSES[action.classId];
          return syncActiveSlot({
            ...prev,
            player: {
              ...prev.player,
              originId: action.classId,
              archetype: clsDef.name,
            },
          });
        }
        return syncActiveSlot({
          ...prev,
          player: { ...prev.player, rematchWinLocks: {} },
        });
      });
    },
    [isAdmin, save.dailyChest, save.player]
  );

  const handleOpenDailyChest = useCallback(() => {
    soundEngine.unlock();
    const result = openDailyChest(save.player, save.dailyChest);
    if (!result) return;
    soundEngine.playQuestClaim();
    const now = Date.now();
    setNowTick(now);
    setSave((prev) =>
      syncActiveSlot({
        ...prev,
        player: result.brute,
        dailyChest: result.state,
        fureur: result.bonusFureur > 0 ? grantFureur(prev.fureur, result.bonusFureur, now) : prev.fureur,
      })
    );
    const cycleDay = ((result.state.streak - 1) % 7) + 1;
    setActiveChestReveal({
      openId: Date.now() + Math.random(),
      title: result.isMythicDay
        ? 'Jour 7 : le Coffre Solaire'
        : `Coffre du jour ${cycleDay}`,
      subtitle: result.isMythicDay
        ? `Sept jours de suite : un coffre légendaire, ${result.bonusShards} Éclats et ${result.bonusFureur} Fureur.`
        : 'Revenez demain : les coffres montent en rang jusqu’au septième jour.',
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
      subtitle: `Gagné avec ${VICTORY_CHEST_WINS_TARGET} victoires en Arène.`,
      isMythic: result.chestRarity === 'legendaire',
      chestRarity: result.chestRarity,
      upgradedFrom: result.upgradedFrom,
      pityTriggered: result.pityTriggered,
      source: { kind: 'victory' },
      rewards: result.rewards,
    });
  }, [save.player, save.dailyChest]);

  /** Porter une pièce trouvée, ou prendre l'arme en main, sans quitter la fenêtre du coffre. */
  const handleEquipReward = useCallback((reward: ChestReward) => {
    setSave((prev) => {
      const p = prev.player;
      const gear = reward.gearId ? GEAR[reward.gearId] : null;
      const player: Brute = gear
        ? { ...p, equippedGear: { ...(p.equippedGear ?? {}), [gear.slot]: gear.id } }
        : reward.weaponId && p.weapons.includes(reward.weaponId)
          ? { ...p, favoriteWeapon: reward.weaponId }
          : p;
      return syncActiveSlot({ ...prev, player });
    });
  }, []);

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

  /** Niveaux que ce joueur peut prendre maintenant (sans compte, on s'arrête au palier invité). */
  const countAvailableLevels = useCallback(
    (brute: Brute) => countPendingLevelUps(brute, !ACCOUNTS_ONLINE || hasPermanentAccount(authUser) ? MAX_LEVEL : GUEST_MAX_LEVEL),
    [authUser]
  );

  const handleOpenLevelUp = useCallback(() => {
    if (save.player.level >= MAX_LEVEL) return;
    if (save.player.xp < getXpForNextLevel(save.player.level)) return;
    soundEngine.playClick();
    if (ACCOUNTS_ONLINE && requiresAccountForNextLevel(save.player.level, authUser)) {
      setPendingLevelUpAfterAuth(true);
      setAuthModalReason('level5');
      return;
    }
    setLevelUpRun({ index: 1, total: Math.max(1, countAvailableLevels(save.player)) });
    setLevelUpChoices(generateLevelUpChoices(save.player));
  }, [save.player, authUser, countAvailableLevels]);

  const handleAuthSuccess = useCallback(
    (_user: AuthUserState, chosenPseudo?: string) => {
      setAuthModalReason(null);
      // La suite se joue à l'ouverture du compte : on ne renomme jamais un personnage avant de savoir à qui il est.
      chosenPseudoRef.current = chosenPseudo ?? null;
      applyChosenPseudo();
    },
    [applyChosenPseudo]
  );

  // Le compte créé au palier invité est ouvert : on reprend la montée de niveau là où elle s'était arrêtée.
  useEffect(() => {
    if (!pendingLevelUpAfterAuth || !accountReady) return;
    setPendingLevelUpAfterAuth(false);
    const hero = saveRef.current.player;
    const total = countPendingLevelUps(hero);
    if (total === 0) return;
    setLevelUpRun({ index: 1, total });
    setLevelUpChoices(generateLevelUpChoices(hero));
  }, [accountReady, pendingLevelUpAfterAuth]);

  const handleSignOut = useCallback(() => {
    soundEngine.playClick();
    void account.signOut();
  }, [account.signOut]);

  /** Changer de compte : la partie en cours est enregistrée, puis la fenêtre de connexion se rouvre. */
  const handleSwitchAccount = useCallback(() => {
    soundEngine.playClick();
    void account.signOut().then(() => setAuthModalReason('login'));
  }, [account.signOut]);

  const handlePickLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      soundEngine.playVictory();
      const now = Date.now();
      setNowTick(now);
      setSave((prev) => {
        const nextDailyChest = choice.bonusChestRarity
          ? {
              ...prev.dailyChest,
              chestInventory: {
                ...(prev.dailyChest.chestInventory ?? { commun: 0, peu_commun: 0, rare: 0, epique: 0, legendaire: 0 }),
                [choice.bonusChestRarity]:
                  (prev.dailyChest.chestInventory?.[choice.bonusChestRarity] ?? 0) + 1,
              },
            }
          : prev.dailyChest;
        return syncActiveSlot({
          ...prev,
          player: applyLevelUpChoice(prev.player, choice),
          dailyChest: nextDailyChest,
          fureur: grantFureur(prev.fureur, FUREUR_CONFIG.levelUpBonus + (choice.bonusFureur ?? 0), now),
        });
      });
      // Encore des niveaux en attente : la fenêtre suivante s'ouvre tout de suite.
      const hero = saveRef.current.player;
      const left = countAvailableLevels(hero);
      if (left > 0) {
        setLevelUpRun((run) => ({ index: run.index + 1, total: Math.max(run.total, run.index + left) }));
        setLevelUpChoices(generateLevelUpChoices(hero));
        return;
      }
      setLevelUpChoices(null);
      if (training) leaveTraining();
      else if (screen === 'battle') {
        setBattleSummary(null);
        setScreen('cell');
      }
    },
    [countAvailableLevels, leaveTraining, screen, setSave, training]
  );

  /** « Plus tard » : les niveaux restants attendent dans la Cellule. */
  const handleLaterLevelUp = useCallback(() => {
    soundEngine.playClick();
    setLevelUpChoices(null);
  }, []);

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

  useEffect(() => {
    if (!battleSummary) {
      setQuickOpponent(null);
      return;
    }
    let cancelled = false;
    const player = saveRef.current.player;
    const lastId = activeOpponent?.id;
    const nonce = Math.floor(Date.now() / 1000) % 9973;
    const recent = [activeOpponent?.name ?? '', ...saveRef.current.history.map((h) => h.opponentName)];
    const lately = new Set(recent.slice(0, 4).map((name) => name.toLowerCase()));
    // un vrai joueur d'abord, sauf s'il sort d'un des derniers combats : un bot inédit vaut mieux que toujours le même
    const rank = (o: Brute) => (!o.isRealPlayer ? 1 : lately.has(o.name.toLowerCase()) ? 2 : 0);
    const pickFrom = (list: Brute[]) =>
      list
        .filter((o) => o.id !== lastId && o.name !== activeOpponent?.name && canFightOpponent(player, o))
        .sort((a, b) => rank(a) - rank(b) || Math.abs(a.level - player.level) - Math.abs(b.level - player.level))[0] ?? null;
    const fallback = () => {
      for (let i = 0; i < 12; i++) {
        const found = pickFrom(generateArenaOpponents(player.level, nonce + i, getBoardSeed(player), recent));
        if (found) return found;
      }
      return null;
    };
    // Pas de réponse rapide du serveur : une doublure de son niveau, pour ne pas casser le rythme.
    const timer = window.setTimeout(() => {
      if (!cancelled) setQuickOpponent((prev) => prev ?? fallback());
    }, 1500);
    void fetchMatchmakingOpponents(player, nonce, { recent }).then(
      (res) => {
        if (!cancelled) setQuickOpponent((prev) => prev ?? pickFrom(res.opponents) ?? fallback());
      },
      () => {
        if (!cancelled) setQuickOpponent((prev) => prev ?? fallback());
      }
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeOpponent, battleSummary]);

  const handleQuickNext = useCallback(() => {
    if (!quickOpponent) return;
    soundEngine.playClick();
    launchBattleNow(quickOpponent);
  }, [launchBattleNow, quickOpponent]);

  /** Remet un personnage retrouvé dans la partie ; `replacedIds` laissent leur place. */
  const handleRecoverFighters = useCallback(
    (recoverIds: string[], replacedIds: string[]) => {
      const slots = account.lostFighters.filter((r) => recoverIds.includes(r.id)).map(rebuildLostFighter);
      if (slots.length === 0) return;
      soundEngine.playVictory();
      setSave((prev) => {
        const synced = syncActiveSlot(prev);
        const kept = prev.onboarded === false ? [] : synced.roster.filter((s) => !replacedIds.includes(s.id));
        const roster = [...slots, ...kept].slice(0, MAX_ROSTER_SLOTS);
        return {
          ...withRoster(synced, roster, slots[0].id),
          onboarded: true,
          deletedIds: [...(synced.deletedIds ?? []), ...replacedIds].slice(-40),
        };
      });
      account.dismissLostFighters();
      setShowLostFighters(false);
      setScreen('cell');
    },
    [account.dismissLostFighters, account.lostFighters, setSave]
  );

  const handleBackToArena = useCallback(() => {
    soundEngine.playClick();
    setBattleSummary(null);
    setPaused(false);
    setScreen('arena');
  }, []);

  const authModal = authModalReason && (
    <AuthModal
      defaultPseudo={save.onboarded === false ? '' : save.player.name}
      currentFighterId={save.onboarded === false ? undefined : save.player.id}
      reason={authModalReason === 'login' ? 'manual' : authModalReason}
      initialMode={authModalReason === 'login' ? 'login' : 'signup'}
      onSuccess={handleAuthSuccess}
      onClose={() => {
        setAuthModalReason(null);
        setPendingLevelUpAfterAuth(false);
      }}
    />
  );

  /** Compte connecté : ce qui s'affiche par-dessus n'importe quel écran. */
  const accountLayer = (
    <>
      {authModal}
      {account.status === 'opening' && !account.owned && hasPermanentAccount(authUser) && save.ownerUid !== authUser?.uid && (
        <div
          role="status"
          data-testid="account-opening"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
        >
          <div className="parchment-panel rounded-2xl px-6 py-5 text-center">
            <p className="font-display text-lg font-extrabold text-[#1E130D]">Ouverture de votre compte</p>
            <p className="mt-1 text-xs text-[#5E4736]">On va chercher vos personnages.</p>
          </div>
        </div>
      )}
      {(showLostFighters || (save.onboarded === false && accountReady)) && account.lostFighters.length > 0 && (
        <LostFightersModal
          lost={account.lostFighters}
          roster={save.onboarded === false ? [] : save.roster}
          accountUid={authUser?.uid ?? ''}
          onRecover={handleRecoverFighters}
          onClose={() => {
            account.dismissLostFighters();
            setShowLostFighters(false);
          }}
        />
      )}
    </>
  );

  if (screen === 'title') {
    return (
      <>
      <TitleScreen
        playerBrute={save.player}
        isFirstVisit={save.onboarded === false}
        onOpenAuth={hasPermanentAccount(authUser) ? undefined : () => setAuthModalReason('login')}
        onStart={handleStartFromTitle}
        onOpenCreator={() => {
          soundEngine.unlock();
          soundEngine.playClick();
          setScreen(save.onboarded === false ? 'onboarding' : 'forge');
        }}
        onCreateAs={(classId, build) => {
          soundEngine.unlock();
          soundEngine.playClick();
          setStartWith({ classId, build });
          setScreen('onboarding');
        }}
        onQuickFight={() => {
          if (save.onboarded === false) {
            soundEngine.unlock();
            soundEngine.playClick();
            setScreen('onboarding');
            return;
          }
          // la fenêtre d'avant-combat s'ouvre par-dessus la Cellule : l'accueil ne la montre pas
          setScreen('cell');
          handleQuickFight();
        }}
      />
      {accountLayer}
      </>
    );
  }

  if (screen === 'onboarding') {
    return (
      <>
        <CharacterCreator
          initialClassId={startWith?.classId}
          initialBuildId={startWith?.build}
          sponsorMaster={sponsorMaster}
          pendingChallenge={
            directChallengeTarget
              ? {
                  name: directChallengeTarget.name,
                  level: directChallengeTarget.level,
                }
              : null
          }
          onComplete={handleCompleteOnboarding}
          onBackToTitle={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
          onOpenAuth={hasPermanentAccount(authUser) ? undefined : () => setAuthModalReason('login')}
        />
        {accountLayer}
      </>
    );
  }

  if (screen === 'battle' && training) {
    return (
      <>
        <BattleView
          player={training.hero}
          opponent={training.partner}
          arenaId="colosseum"
          battleSeed={1}
          paused={false}
          isFinished={training.over}
          muted={save.muted}
          musicMuted={save.musicMuted}
          combatMode="manual"
          speedMultiplier={1}
          onTogglePause={() => undefined}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleCombatMode={() => undefined}
          onToggleSpeed={() => undefined}
          onConsumeItem={() => undefined}
          onBattleComplete={handleTrainingWon}
          training
          onSkipTraining={leaveTraining}
        />

        {training.over && !levelUpChoices && (
          <TrainingDone
            player={training.hero}
            reward={training.gain}
            nextLevel={save.player.level + 1}
            onContinue={() => {
              if (training.gain) {
                handleOpenLevelUp();
                return;
              }
              soundEngine.playClick();
              leaveTraining();
            }}
          />
        )}

        {accountLayer}

        {levelUpChoices && (
          <LevelUpModal
            key={save.player.level}
            brute={save.player}
            nextLevel={save.player.level + 1}
            run={levelUpRun}
            choices={levelUpChoices}
            onPick={handlePickLevelUp}
            onReroll={handleRerollLevelUp}
            onLater={() => {
              soundEngine.playClick();
              leaveTraining();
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
            requiresAccountToLevelUp={ACCOUNTS_ONLINE && requiresAccountForNextLevel(save.player.level, authUser)}
            pendingLevels={countPendingLevelUps(save.player)}
            quickOpponent={quickOpponent}
            onQuickNext={handleQuickNext}
            onRematch={handleRematch}
            onBackToArena={handleBackToArena}
            onOpenLevelUp={handleOpenLevelUp}
          />
        )}

        {accountLayer}

        {levelUpChoices && (
          <LevelUpModal
            key={save.player.level}
            brute={save.player}
            nextLevel={save.player.level + 1}
            run={levelUpRun}
            choices={levelUpChoices}
            onPick={handlePickLevelUp}
            onReroll={handleRerollLevelUp}
            onLater={handleLaterLevelUp}
          />
        )}
      </>
    );
  }

  const pendingLevels = countPendingLevelUps(save.player);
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
          pendingLevels={pendingLevels}
          isAdmin={isAdmin}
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
            className="text-left font-display font-bold text-[#F3E9D8] cursor-pointer break-words leading-snug"
          >
            {save.player.name}{' '}
            <span className="font-mono-num text-[11px] font-normal text-[#9A8670] whitespace-nowrap">niveau {save.player.level}</span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <span className="inline-flex items-center gap-1 font-semibold text-[#E8B54A]">
              <Coins aria-hidden className="w-3.5 h-3.5" />
              {save.player.gold.toLocaleString('fr-FR')}
              <span className="sr-only"> or</span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#7DD3FC]">
              <Gem aria-hidden className="w-3.5 h-3.5" />
              {(save.player.shards ?? 0).toLocaleString('fr-FR')}
              <span className="sr-only"> éclats</span>
            </span>
            <FureurBadge fureur={save.fureur} now={nowTick} compact className="!px-2 !py-0.5 !text-[11px]" />
            <button
              type="button"
              data-testid="mobile-account-btn"
              onClick={() =>
                hasPermanentAccount(authUser)
                  ? setShowAccountModal(true)
                  : setAuthModalReason('manual')
              }
              aria-label={hasPermanentAccount(authUser) ? 'Mon compte' : 'Se connecter'}
              className={`inline-flex min-h-[28px] items-center rounded-md border px-2 py-0.5 font-sans text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                hasPermanentAccount(authUser)
                  ? 'border-[#15803D]/60 bg-[#14532D]/50 text-[#4ADE80]'
                  : 'border-[#E8B54A]/60 bg-[#2A1D14] text-[#FEF08A]'
              }`}
            >
              {hasPermanentAccount(authUser) ? <User className="h-4 w-4" aria-hidden="true" /> : 'Connexion'}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 lg:h-dvh lg:overflow-y-auto">
        {(adminConfig.announcement || adminConfig.xpMult > 1 || adminConfig.goldMult > 1) &&
          dismissedAnnouncementAt !== adminConfig.updatedAt && (
            <div
              role="status"
              data-testid="global-admin-banner"
              className={`border-b px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                adminConfig.announcementKind === 'warning'
                  ? 'border-[#EF4444]/60 bg-[#3B1513] text-[#FECACA]'
                  : adminConfig.announcementKind === 'event'
                  ? 'border-[#FACC15]/60 bg-[#33220E] text-[#FEF08A]'
                  : 'border-[#38BDF8]/50 bg-[#122536] text-[#BAE6FD]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                {adminConfig.announcement && <span>{adminConfig.announcement}</span>}
                {adminConfig.xpMult > 1 && (
                  <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[#4ADE80]">
                    XP ×{adminConfig.xpMult}
                  </span>
                )}
                {adminConfig.goldMult > 1 && (
                  <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[#FACC15]">
                    Or ×{adminConfig.goldMult}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDismissedAnnouncementAt(adminConfig.updatedAt)}
                className="shrink-0 font-bold opacity-80 hover:opacity-100 cursor-pointer px-1"
                aria-label="Fermer l'annonce"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        {account.status === 'offline' && (
          <div role="status" data-testid="account-offline" className="bg-[#3B1513] px-3 py-2 text-xs font-semibold text-[#FECACA]">
            Votre compte ne répond pas. Votre progression est gardée sur cet appareil, l’enregistrement en ligne reprendra tout seul.
          </div>
        )}
        {account.lostFighters.length > 0 && (
          <div
            role="status"
            data-testid="lost-fighters-banner"
            className="flex flex-wrap items-center justify-between gap-2 bg-[#33220E] px-3 py-2 text-xs text-[#FEF08A]"
          >
            <span className="font-semibold">
              {account.lostFighters.length > 1
                ? `${account.lostFighters.length} personnages de ce compte ont été retrouvés : ${account.lostFighters.map((r) => r.name).join(', ')}.`
                : `Un personnage de ce compte a été retrouvé : ${account.lostFighters[0].name}, niveau ${account.lostFighters[0].level}.`}
            </span>
            <button
              type="button"
              onClick={() => setShowLostFighters(true)}
              className="comic-btn min-h-[34px] rounded-lg bg-[#E6A229] px-3 font-display text-xs font-extrabold text-[#1E130D] cursor-pointer"
            >
              Voir
            </button>
          </div>
        )}
        {save.player.notice && (
          <div
            role="status"
            data-testid="update-notice"
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-[#2A1D14] px-3 py-2 lg:px-6 text-xs text-[#F3E9D8]"
          >
            <p className="flex-1 basis-64 leading-snug">{save.player.notice}</p>
            <button
              type="button"
              onClick={handleDismissNotice}
              className="comic-btn min-h-[34px] rounded-lg bg-[#E6A229] px-3 font-display text-xs font-extrabold text-[#1E130D] cursor-pointer"
            >
              Compris
            </button>
          </div>
        )}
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
            firstFightHint={firstFightHint}
            onCloseFirstFightHint={() => setFirstFightHint(false)}
            onReplayTraining={() => startTraining(save.player, false)}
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
            pendingLevels={pendingLevels}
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
            recentOpponents={recentOpponents}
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

        {screen === 'history' && (
          <HistoryView
            player={save.player}
            history={save.history}
            canFight={save.fureur.current >= FUREUR_CONFIG.fightCost}
            onRematch={handleJournalRematch}
            onGoArena={() => {
              soundEngine.playClick();
              setArenaInitialTab('rivals');
              setScreen('arena');
            }}
          />
        )}

        {screen === 'admin' && isAdmin && (
          <ControlCenterView
            adminEmail={authUser?.email ?? ''}
            currentPlayer={save.player}
            liveConfig={adminConfig}
            onConfigUpdated={setAdminConfig}
            onLocalGodAction={handleLocalGodAction}
            onChallengeFighter={startBattleAgainst}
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
          pendingLevels={pendingLevels}
          isAdmin={isAdmin}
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
          key={save.player.level}
          brute={save.player}
          nextLevel={save.player.level + 1}
          run={levelUpRun}
          choices={levelUpChoices}
          onPick={handlePickLevelUp}
          onReroll={handleRerollLevelUp}
          onLater={handleLaterLevelUp}
        />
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
          `Ouvrir le suivant (${nextCount})`;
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
            brute={save.player}
            onEquip={handleEquipReward}
            nextCount={nextCount}
            nextLabel={nextLabel}
            onOpenNext={onOpenNext}
            onClose={() => setActiveChestReveal(null)}
          />
        );
      })()}

      {accountLayer}

      {showAccountModal && authUser && hasPermanentAccount(authUser) && (
        <AccountModal
          authUser={authUser}
          playerName={save.player.name}
          playerLevel={save.player.level}
          status={account.status}
          roster={save.roster}
          onSignOut={handleSignOut}
          onSwitchAccount={handleSwitchAccount}
          onClose={() => setShowAccountModal(false)}
        />
      )}

      {adminGiftBanner && (
        <div
          role="status"
          data-testid="admin-gift-banner"
          className="fixed inset-x-0 top-14 lg:top-4 z-50 flex justify-center px-3"
        >
          <div className="max-w-lg w-full rounded-xl border-2 border-[#FACC15] bg-[#2D1F0D]/95 px-4 py-3 text-xs sm:text-sm font-bold text-[#FEF08A] shadow-2xl flex items-center justify-between gap-3">
            <span>{adminGiftBanner}</span>
            <button
              type="button"
              onClick={() => setAdminGiftBanner(null)}
              className="shrink-0 rounded-lg bg-[#4A3315] px-2.5 py-1 text-xs font-extrabold text-white cursor-pointer"
            >
              Super !
            </button>
          </div>
        </div>
      )}

      {loadingChallenge && (
        <div
          role="status"
          className="fixed inset-x-0 top-14 lg:top-4 z-50 flex justify-center px-3 pointer-events-none"
        >
          <div className="rounded-xl border border-[#E8B54A]/60 bg-[#1B130E]/95 px-4 py-2 text-xs font-bold text-[#FEF08A] shadow-xl">
            Chargement du défi…
          </div>
        </div>
      )}

      {challengeError && (
        <div
          role="alert"
          data-testid="challenge-error-banner"
          className="fixed inset-x-0 bottom-[76px] lg:bottom-4 z-50 flex justify-center px-3"
        >
          <div className="max-w-lg w-full rounded-xl border border-[#EF4444]/60 bg-[#251311] px-4 py-3 text-xs text-[#FECACA] shadow-2xl flex items-start gap-3">
            <p className="flex-1 leading-snug">{challengeError}</p>
            <button
              type="button"
              onClick={() => setChallengeError(null)}
              className="shrink-0 rounded-lg bg-[#3A1E1B] px-2.5 py-1 font-bold text-[#FFF8EE] cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {directChallengeTarget && (
        <FighterProfileModal
          fighter={directChallengeTarget}
          isSelf={directChallengeTarget.id === save.player.id}
          isDirectChallenge
          hasFureur={save.fureur.current >= FUREUR_CONFIG.fightCost}
          lockReason={
            directChallengeTarget.id === save.player.id
              ? null
              : getRematchLockStatus(save.player, directChallengeTarget).reason
          }
          onChallenge={
            directChallengeTarget.id === save.player.id
              ? undefined
              : (target) => {
                  setDirectChallengeTarget(null);
                  soundEngine.playClick();
                  startBattleAgainst(target);
                }
          }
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
                  Nouvelle Brute (Remise à zéro · niveau 1)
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

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 py-3 bg-[#1A130F] border-t border-[#33261D]">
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
                Créer à zéro (niveau 1)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
