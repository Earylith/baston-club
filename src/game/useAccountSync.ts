/**
 * Connexion et compte en ligne : ouvre la partie du compte connecté, l'enregistre au fil de l'eau,
 * et rend la partie jouée sans compte quand le joueur se déconnecte.
 * Les décisions (quelle partie afficher, comment rassembler deux copies) sont dans accountSave.ts.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { mergeSaves, openAccount, sameProgress } from './accountSave';
import { AuthUserState, signOutAccount, subscribeAuthState } from './authService';
import { fetchFighterOwners, fetchLostFighters, loadCloudSave, writeCloudSave } from './cloudSave';
import { OnlineFighterRecord } from './pvpService';
import {
  backupSave,
  clearStoredSave,
  createDefaultSave,
  readStoredSave,
  rememberLastAccount,
  SaveData,
  saveGameData,
} from './storage';

/** guest : sans compte · opening : on cherche sa partie · ready : à jour · offline : compte injoignable */
export type AccountStatus = 'guest' | 'opening' | 'ready' | 'offline';

const SAVE_DELAY_MS = 2500;
const RETRY_DELAYS_MS = [6000, 15000, 40000, 90000];
/** au retour sur la page, on relit le compte si la dernière lecture date de plus d'une minute */
const REFRESH_AFTER_MS = 60000;

export interface AccountSyncOptions {
  save: SaveData;
  /** toujours la dernière partie, même entre deux affichages */
  saveRef: MutableRefObject<SaveData>;
  /** remplace la partie affichée (sans la dater comme un changement du joueur) */
  replaceSave: (next: SaveData) => void;
  /** vrai pendant un combat : on ne remplace pas la partie sous les pieds du joueur */
  isBusy: () => boolean;
  onOpened: (info: { previousHeroId: string; adoptedGuest: boolean }) => void;
  /** compte sans personnage : place à la création */
  onEmpty: () => void;
  onSignedOut: (hasGuestSave: boolean) => void;
}

export interface AccountSync {
  authUser: AuthUserState | null;
  status: AccountStatus;
  /** vrai si la partie affichée est bien celle du compte connecté (ou s'il n'y a pas de compte) */
  owned: boolean;
  lostFighters: OnlineFighterRecord[];
  dismissLostFighters: () => void;
  signOut: () => Promise<void>;
}

export function useAccountSync(options: AccountSyncOptions): AccountSync {
  const { save, saveRef } = options;
  const optsRef = useRef(options);
  optsRef.current = options;

  const [authUser, setAuthUser] = useState<AuthUserState | null>(null);
  const [status, setStatus] = useState<AccountStatus>('guest');
  const [lostFighters, setLostFighters] = useState<OnlineFighterRecord[]>([]);
  const [retryTick, setRetryTick] = useState(0);

  const userRef = useRef<AuthUserState | null>(null);
  const statusRef = useRef<AccountStatus>('guest');
  /** version du compte en ligne sur laquelle on travaille */
  const cloudRevRef = useRef(0);
  /** dernière partie connue du serveur : tant que rien n'a changé, rien à envoyer */
  const syncedRef = useRef<SaveData | null>(null);
  const pushRef = useRef<Promise<void> | null>(null);
  /** jeton d'ouverture : la réponse d'une connexion abandonnée ne doit rien écrire */
  const openingRef = useRef(0);
  const attemptRef = useRef(0);
  const lastReadRef = useRef(0);

  const moveTo = useCallback((next: AccountStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const open = useCallback(
    async (user: AuthUserState) => {
      const token = ++openingRef.current;
      const stale = () => openingRef.current !== token;
      moveTo('opening');

      const copies = () => {
        const current = saveRef.current;
        const mine = current.ownerUid === user.uid && current.onboarded !== false;
        const unowned = !current.ownerUid && current.onboarded !== false;
        return {
          device: mine ? current : readStoredSave(user.uid),
          loose: unowned ? current : readStoredSave(null),
        };
      };

      const cloud = await loadCloudSave(user.uid);
      if (stale()) return;
      const before = copies();
      const owners =
        cloud.status !== 'error' && before.loose
          ? await fetchFighterOwners(before.loose.roster.map((s) => s.id))
          : null;
      if (stale()) return;

      // Relu après l'attente : le joueur a pu continuer à jouer pendant ce temps.
      const { device, loose } = copies();
      const opening = openAccount({ uid: user.uid, device, loose, cloud, owners });
      const previous = saveRef.current;

      if (opening.status === 'unreachable') {
        if (opening.save && previous.ownerUid !== user.uid) optsRef.current.replaceSave(opening.save);
        moveTo('offline');
        const delay = RETRY_DELAYS_MS[Math.min(attemptRef.current, RETRY_DELAYS_MS.length - 1)];
        attemptRef.current++;
        window.setTimeout(() => {
          if (!stale() && userRef.current?.uid === user.uid) void open(user);
        }, delay);
        return;
      }

      attemptRef.current = 0;
      lastReadRef.current = Date.now();
      rememberLastAccount(user.uid);

      if (opening.status === 'empty') {
        const lost = await fetchLostFighters(user.uid, null);
        if (stale()) return;
        cloudRevRef.current = 0;
        syncedRef.current = null;
        const prefs = saveRef.current;
        optsRef.current.replaceSave({
          ...createDefaultSave(),
          ownerUid: user.uid,
          muted: prefs.muted,
          musicMuted: prefs.musicMuted,
          combatMode: prefs.combatMode,
          speedMultiplier: prefs.speedMultiplier,
        });
        setLostFighters(lost);
        moveTo('ready');
        optsRef.current.onEmpty();
        return;
      }

      if (loose && opening.guest !== 'keep') {
        backupSave(loose, `rattachée au compte ${user.uid}`);
        if (opening.guest === 'clear') clearStoredSave(null);
        else saveGameData(opening.guest);
      }
      cloudRevRef.current = opening.cloudRev;
      syncedRef.current = cloud.status === 'found' && sameProgress(opening.save, cloud.save) ? opening.save : null;
      saveGameData(opening.save);
      optsRef.current.replaceSave(opening.save);
      moveTo('ready');
      optsRef.current.onOpened({
        previousHeroId: previous.player.id,
        adoptedGuest: cloud.status === 'absent' && !previous.ownerUid,
      });

      const lost = await fetchLostFighters(user.uid, opening.save);
      if (!stale()) setLostFighters(lost);
    },
    [moveTo, saveRef]
  );

  // Connexion, changement de compte, déconnexion
  useEffect(() => {
    return subscribeAuthState((user) => {
      userRef.current = user;
      setAuthUser(user);
      setLostFighters([]);
      attemptRef.current = 0;
      if (user && !user.isAnonymous) {
        void open(user);
        return;
      }
      openingRef.current++;
      cloudRevRef.current = 0;
      syncedRef.current = null;
      moveTo('guest');
      if (saveRef.current.ownerUid) {
        const guest = readStoredSave(null);
        rememberLastAccount(null);
        optsRef.current.replaceSave(guest ?? createDefaultSave());
        optsRef.current.onSignedOut(!!guest);
      }
    });
  }, [moveTo, open, saveRef]);

  /** Envoie la partie en ligne. Jamais deux envois à la fois, jamais la partie d'un autre compte. */
  const push = useCallback(async (): Promise<void> => {
    if (pushRef.current) await pushRef.current;
    const user = userRef.current;
    const data = saveRef.current;
    if (!user || user.isAnonymous || statusRef.current !== 'ready') return;
    if (data.ownerUid !== user.uid || data.onboarded === false || data === syncedRef.current) return;

    const run = (async () => {
      const res = await writeCloudSave(user.uid, data, user, cloudRevRef.current);
      if (userRef.current?.uid !== user.uid) return;
      if (res.status === 'ok') {
        cloudRevRef.current = res.updatedAt;
        syncedRef.current = data;
        lastReadRef.current = Date.now();
      } else if (res.status === 'conflict') {
        // Un autre appareil a joué entre-temps : on rassemble, et l'enregistrement repart tout seul.
        cloudRevRef.current = res.updatedAt;
        optsRef.current.replaceSave({ ...mergeSaves(saveRef.current, res.save), ownerUid: user.uid });
      } else {
        window.setTimeout(() => setRetryTick((t) => t + 1), 15000);
      }
    })();
    pushRef.current = run;
    try {
      await run;
    } finally {
      if (pushRef.current === run) pushRef.current = null;
    }
  }, [saveRef]);

  useEffect(() => {
    if (status !== 'ready' || !authUser || save.ownerUid !== authUser.uid || save.onboarded === false) return;
    if (save === syncedRef.current) return;
    const timer = window.setTimeout(() => void push(), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [authUser, push, retryTick, save, status]);

  // On quitte la page : on envoie ce qui attend. On y revient : on relit ce qu'un autre appareil a joué.
  useEffect(() => {
    const onVisibility = () => {
      const user = userRef.current;
      if (!user || user.isAnonymous) return;
      if (document.visibilityState === 'hidden') {
        void push();
        return;
      }
      if (statusRef.current === 'offline') {
        attemptRef.current = 0;
        void open(user);
        return;
      }
      if (statusRef.current !== 'ready' || Date.now() - lastReadRef.current < REFRESH_AFTER_MS) return;
      if (optsRef.current.isBusy()) return;
      lastReadRef.current = Date.now();
      void loadCloudSave(user.uid).then((cloud) => {
        if (cloud.status !== 'found' || userRef.current?.uid !== user.uid || statusRef.current !== 'ready') return;
        const current = saveRef.current;
        if (cloud.updatedAt === cloudRevRef.current || current.ownerUid !== user.uid || optsRef.current.isBusy()) return;
        const merged = { ...mergeSaves(current, cloud.save), ownerUid: user.uid, onboarded: true };
        cloudRevRef.current = cloud.updatedAt;
        if (sameProgress(merged, cloud.save)) syncedRef.current = merged;
        optsRef.current.replaceSave(merged);
      });
    };
    const onOnline = () => {
      const user = userRef.current;
      if (user && !user.isAnonymous && statusRef.current === 'offline') {
        attemptRef.current = 0;
        void open(user);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [open, push, saveRef]);

  /** Déconnexion : la partie est d'abord envoyée (4 secondes au plus), elle reste aussi sur l'appareil. */
  const signOut = useCallback(async () => {
    const current = saveRef.current;
    if (current.ownerUid && current.onboarded !== false) saveGameData(current);
    await Promise.race([push(), new Promise((resolve) => window.setTimeout(resolve, 4000))]);
    await signOutAccount();
  }, [push, saveRef]);

  return {
    authUser,
    status,
    owned: !authUser || authUser.isAnonymous ? !save.ownerUid : status === 'ready' && save.ownerUid === authUser.uid,
    lostFighters,
    dismissLostFighters: useCallback(() => setLostFighters([]), []),
    signOut,
  };
}
