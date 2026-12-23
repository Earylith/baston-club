import React, { useEffect, useRef, useState } from 'react';
import {
  Crown,
  Ellipsis,
  Hammer,
  LogIn,
  Music,
  ScrollText,
  Shield,
  ShoppingBag,
  Swords,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AuthUserState, GUEST_MAX_LEVEL, hasPermanentAccount } from '../game/authService';
import { soundEngine } from '../game/soundEngine';
import { AppScreen, Brute, FureurState } from '../game/types';
import { computePowerRating, getBruteCombatClass, MAX_LEVEL } from '../game/balance';
import { getXpForNextLevel } from '../game/bruteGenerator';
import { BrutePortraitSvg } from './BrutePortraitSvg';
import { FureurBadge } from './FureurBadge';
import { Logo } from './Logo';

type NavTarget = 'cell' | 'forge' | 'shop' | 'arena' | 'ladder' | 'dojo' | 'history' | 'admin';

interface BottomNavProps {
  activeScreen: AppScreen;
  activeArenaTab?: 'rivals' | 'ladder' | 'defenses';
  muted: boolean;
  musicMuted: boolean;
  chestReady?: boolean;
  /** niveaux gagnés et pas encore pris */
  pendingLevels?: number;
  isAdmin?: boolean;
  onNavigate: (screen: NavTarget) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
}

interface NavTab {
  id: NavTarget;
  label: string;
  hint?: string;
  Icon: React.ComponentType<{ className?: string }>;
  dot?: boolean;
  /** nombre affiché sur l'onglet, à la place du point */
  count?: number;
}

/**
 * Navigation principale.
 * Mobile : quatre onglets (Cellule, Atelier, Arène, Boutique) et un menu « Plus »
 * qui regroupe le Ladder, le Dojo, le Journal, le son et la musique.
 * Ordinateur : les onglets principaux dans la barre latérale.
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  activeArenaTab = 'rivals',
  muted,
  musicMuted,
  chestReady = false,
  pendingLevels = 0,
  isAdmin = false,
  onNavigate,
  onToggleMute,
  onToggleMusic,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  // Le menu « Plus » se ferme au changement d'écran, sur Échap et au toucher hors de la barre.
  useEffect(() => {
    setMoreOpen(false);
  }, [activeScreen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [moreOpen]);

  const go = (id: NavTarget) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setMoreOpen(false);
    onNavigate(id);
  };

  const mainTabs: NavTab[] = [
    { id: 'cell', label: 'Cellule', Icon: Shield, dot: chestReady, count: pendingLevels },
    { id: 'forge', label: 'Atelier', Icon: Hammer },
    { id: 'arena', label: 'Arène', Icon: Swords },
    { id: 'shop', label: 'Boutique', Icon: ShoppingBag },
  ];
  const extraTabs: NavTab[] = [
    { id: 'ladder', label: 'Classement', hint: 'Les 50 meilleurs joueurs', Icon: Trophy },
    { id: 'dojo', label: 'Dojo', hint: 'Maître, Padawans & parrainage', Icon: Users },
    { id: 'history', label: 'Journal', hint: 'Vos derniers combats', Icon: ScrollText },
    ...(isAdmin
      ? [{ id: 'admin' as const, label: 'Centre de contrôle', hint: 'Mode Dieu · Admin', Icon: Crown }]
      : []),
  ];
  const isTabActive = (id: NavTarget) =>
    id === 'ladder'
      ? activeScreen === 'arena' && activeArenaTab === 'ladder'
      : id === 'arena'
      ? activeScreen === 'arena' && activeArenaTab !== 'ladder'
      : activeScreen === id;
  const extraActive = extraTabs.some((t) => isTabActive(t.id));
  const musicOff = musicMuted || muted;

  const tabLook = (active: boolean) =>
    `relative h-full flex-1 flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
      active ? 'text-[#F3E9D8]' : 'text-[#9A8670] hover:text-[#F3E9D8]'
    }`;
  const labelLook = 'text-[11px] font-semibold leading-none whitespace-nowrap';

  const renderTab = (tab: NavTab, display: string) => {
    const active = isTabActive(tab.id);
    return (
      <button
        key={tab.id}
        type="button"
        aria-current={active ? 'page' : undefined}
        onClick={() => go(tab.id)}
        className={`${display} ${tabLook(active)}`}
      >
        {active && <span aria-hidden className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b bg-[#E2553A]" />}
        <span className="relative">
          <tab.Icon className={`w-5 h-5 ${active ? 'text-[#E2553A]' : ''}`} />
          {tab.count ? (
            <span className="absolute -top-2 -right-3 min-w-[17px] h-[17px] rounded-full bg-[#FACC15] px-1 font-mono-num text-[10px] font-extrabold leading-[17px] text-[#1E130D] ring-2 ring-[#201611]">
              {tab.count}
            </span>
          ) : (
            tab.dot && !active && (
              <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#FACC15] ring-2 ring-[#201611]" />
            )
          )}
        </span>
        <span className={labelLook}>{tab.label}</span>
        {tab.count ? <span className="sr-only">(niveaux à prendre)</span> : null}
        {tab.dot && !active && <span className="sr-only">(coffre prêt)</span>}
      </button>
    );
  };

  const menuRow =
    'w-full min-h-[48px] rounded-xl px-3 flex items-center gap-3 text-left transition-colors cursor-pointer';

  return (
    <nav
      ref={navRef}
      aria-label="Navigation principale"
      className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#17110D] border-t border-[#2C211A] px-1 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-full max-w-xl mx-auto flex items-stretch">
        {mainTabs.map((tab) => renderTab(tab, 'flex'))}

        {/* Mobile : menu « Plus » */}
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="nav-plus-menu"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setMoreOpen((o) => !o);
          }}
          className={`flex ${tabLook(extraActive || moreOpen)}`}
        >
          {extraActive && <span aria-hidden className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b bg-[#E2553A]" />}
          <Ellipsis className={`w-5 h-5 ${extraActive ? 'text-[#E2553A]' : ''}`} />
          <span className={labelLook}>Plus</span>
        </button>

      </div>

      {moreOpen && (
        <div
          id="nav-plus-menu"
          className="absolute bottom-full right-2 mb-2 w-64 rounded-2xl bg-[#211813] border border-[#33261D] shadow-xl shadow-black/40 p-1.5 space-y-1"
        >
          {extraTabs.map((tab) => {
            const active = activeScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => go(tab.id)}
                className={`${menuRow} ${
                  active ? 'bg-[#2C211A] text-[#F3E9D8]' : 'text-[#F3E9D8] hover:bg-[#2A1F18]'
                }`}
              >
                <tab.Icon className="w-5 h-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-display text-sm font-bold leading-tight">{tab.label}</span>
                  <span className={`block text-[11px] leading-tight ${active ? 'text-[#C9B59C]' : 'text-[#9A8670]'}`}>
                    {tab.hint}
                  </span>
                </span>
              </button>
            );
          })}

          <div className="h-px bg-[#33261D] mx-2" />

          <button
            type="button"
            role="switch"
            aria-checked={!muted}
            onClick={() => {
              soundEngine.unlock();
              onToggleMute();
            }}
            className={`${menuRow} justify-between text-[#F4E8D1] hover:bg-[#2A1F18]`}
          >
            <span className="flex items-center gap-3">
              {muted ? <VolumeX className="w-5 h-5 text-[#F87171]" /> : <Volume2 className="w-5 h-5" />}
              <span className="font-display text-sm font-bold">Son</span>
            </span>
            <span className={`text-xs font-extrabold ${muted ? 'text-[#F87171]' : 'text-[#4ADE80]'}`}>
              {muted ? 'Coupé' : 'Activé'}
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={!musicMuted}
            onClick={() => {
              soundEngine.unlock();
              onToggleMusic();
            }}
            className={`${menuRow} justify-between text-[#F4E8D1] hover:bg-[#2A1F18]`}
          >
            <span className="flex items-center gap-3">
              <Music className={`w-5 h-5 ${musicOff ? 'text-[#7A624B]' : 'text-[#FACC15]'}`} />
              <span className="font-display text-sm font-bold">Musique</span>
            </span>
            <span className={`text-xs font-extrabold ${musicMuted ? 'text-[#F87171]' : 'text-[#4ADE80]'}`}>
              {musicMuted ? 'Coupée' : 'Activée'}
            </span>
          </button>
        </div>
      )}
    </nav>
  );
};

interface SideNavProps extends BottomNavProps {
  player: Brute;
  fureur?: FureurState;
  nowTick?: number;
  authUser?: AuthUserState | null;
  onOpenAuth?: () => void;
  onSignOut?: () => void;
}

/**
 * Ordinateur : une colonne fixe à gauche. En tête, le combattant (portrait, niveau, expérience, or, éclats, Fureur),
 * puis les six écrans, puis le compte, le son et la musique.
 */
export const SideNav: React.FC<SideNavProps> = ({
  player,
  fureur,
  nowTick = Date.now(),
  authUser = null,
  onOpenAuth,
  onSignOut,
  activeScreen,
  activeArenaTab = 'rivals',
  muted,
  musicMuted,
  chestReady = false,
  pendingLevels = 0,
  isAdmin = false,
  onNavigate,
  onToggleMute,
  onToggleMusic,
}) => {
  const cls = getBruteCombatClass(player);
  const isMax = player.level >= MAX_LEVEL;
  const need = getXpForNextLevel(player.level);
  const pct = isMax ? 100 : Math.max(0, Math.min(100, (player.xp / Math.max(1, need)) * 100));
  const power = computePowerRating(player);
  const tabs: NavTab[] = [
    { id: 'cell', label: 'Cellule', Icon: Shield, dot: chestReady, count: pendingLevels },
    { id: 'forge', label: 'Atelier', Icon: Hammer },
    { id: 'arena', label: 'Arène', Icon: Swords },
    { id: 'ladder', label: 'Classement', Icon: Trophy },
    { id: 'dojo', label: 'Dojo', Icon: Users },
    { id: 'shop', label: 'Boutique', Icon: ShoppingBag },
    { id: 'history', label: 'Journal', Icon: ScrollText },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Centre de contrôle', Icon: Crown }] : []),
  ];
  const go = (id: NavTarget) => {
    soundEngine.unlock();
    soundEngine.playClick();
    onNavigate(id);
  };
  const musicOff = musicMuted || muted;
  const toggle = 'h-10 rounded-lg flex items-center justify-center gap-2 bg-[#1E1611] text-xs font-semibold hover:bg-[#2A1F18] transition-colors cursor-pointer [@media(max-height:760px)]:h-9';

  return (
    <nav
      aria-label="Navigation principale"
      data-testid="side-nav"
      className="fixed inset-y-0 left-0 z-40 w-60 bg-[#140F0B] border-r border-[#2A1F18] flex flex-col"
    >
      <div className="px-5 pt-5 pb-4 [@media(max-height:760px)]:pt-3 [@media(max-height:760px)]:pb-2.5">
        <Logo className="h-auto w-[136px] [@media(max-height:760px)]:w-[106px]" />
      </div>

      <button
        type="button"
        onClick={() => go('cell')}
        className="shrink-0 mx-3 mb-4 rounded-xl bg-[#1E1611] border border-[#2C211A] p-3 text-left hover:border-[#3D2E24] transition-colors cursor-pointer [@media(max-height:760px)]:mb-2 [@media(max-height:760px)]:p-2.5"
      >
        <div className="flex items-center gap-3">
          <BrutePortraitSvg appearance={player.appearance} equippedGear={player.equippedGear} size={44} className="shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#F3E9D8] break-words leading-snug">{player.name}</p>
            <p className="text-xs text-[#9A8670] break-words leading-snug">
              <span style={{ color: cls.auraColor }}>{cls.name}</span> · niveau {player.level}
            </p>
          </div>
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-[#2C211A] overflow-hidden [@media(max-height:760px)]:mt-2">
          <div className="h-full rounded-full bg-[#E8B54A]" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#9A8670] font-mono-num">
          <span>{isMax ? 'Niveau max' : `${player.xp} / ${need} XP`}</span>
          <span>IP {power}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#2C211A] pt-2 text-[11px] font-mono-num">
          <span className="text-[#E8B54A] font-semibold">{player.gold} or</span>
          <span className="text-[#7DD3FC] font-semibold">{player.shards ?? 0} éclats</span>
        </div>
        {fureur && (
          <div className="mt-2">
            <FureurBadge fureur={fureur} now={nowTick} compact className="w-full justify-center" />
          </div>
        )}
      </button>

      <div className="px-3 space-y-0.5 flex-1 min-h-0 overflow-y-auto">
        {tabs.map((tab) => {
          const active =
            tab.id === 'ladder'
              ? activeScreen === 'arena' && activeArenaTab === 'ladder'
              : tab.id === 'arena'
              ? activeScreen === 'arena' && activeArenaTab !== 'ladder'
              : activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => go(tab.id)}
              className={`relative w-full h-11 rounded-lg px-3 flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer [@media(max-height:760px)]:h-9 ${
                active ? 'bg-[#241B15] text-[#F3E9D8]' : 'text-[#B5A089] hover:bg-[#1C1511] hover:text-[#F3E9D8]'
              }`}
            >
              {active && <span aria-hidden className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r bg-[#E2553A]" />}
              <tab.Icon className={`w-[18px] h-[18px] ${active ? 'text-[#E2553A]' : ''}`} />
              <span>{tab.label}</span>
              {tab.count ? (
                <span className="ml-auto rounded-full bg-[#E8B54A] px-2 py-0.5 text-[11px] font-bold leading-none text-[#1B120C]">
                  {tab.count} niveau{tab.count > 1 ? 'x' : ''}
                </span>
              ) : (
                tab.dot && !active && (
                  <span className="ml-auto text-[11px] font-bold text-[#E8B54A]">Coffre prêt</span>
                )
              )}
            </button>
          );
        })}
      </div>

      <div className="shrink-0 px-3 pb-4 pt-3 space-y-1.5 border-t border-[#2A1F18] [@media(max-height:760px)]:pb-2.5 [@media(max-height:760px)]:pt-2">
        {hasPermanentAccount(authUser) ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#1E1611] hover:bg-[#2A1F18] border border-[#15803D]/50 px-2.5 py-2 cursor-pointer transition-colors"
            title="Voir mon compte et ma sauvegarde cloud"
          >
            <span className="inline-flex items-center gap-2 min-w-0 text-xs font-semibold text-[#4ADE80]">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span className="break-words leading-snug">{authUser?.displayName || 'Mon compte'}</span>
            </span>
            <span className="text-[10px] font-bold text-[#9A8670] shrink-0">Compte</span>
          </button>
        ) : (
          onOpenAuth && (
            <button
              type="button"
              data-testid="sidenav-auth-btn"
              onClick={onOpenAuth}
              className="w-full rounded-lg bg-[#2A1D14] hover:bg-[#38271B] border border-[#E8B54A]/50 px-3 py-2 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-[#FEF08A]">
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                Connexion / Compte
              </span>
              <span className="block text-[10px] text-[#A8957D] mt-0.5">
                Invité (jusqu’au niveau {GUEST_MAX_LEVEL})
              </span>
            </button>
          )
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            role="switch"
            aria-checked={!musicMuted}
            title={musicMuted ? 'Musique coupée' : 'Musique activée'}
            onClick={() => {
              soundEngine.unlock();
              onToggleMusic();
            }}
            className={`${toggle} ${musicOff ? 'text-[#958169]' : 'text-[#F3E9D8]'}`}
          >
            <span className="relative inline-flex">
              <Music className={`w-4 h-4 ${musicOff ? '' : 'text-[#E8B54A]'}`} />
              {musicOff && <span aria-hidden className="absolute left-1/2 top-1/2 h-[2px] w-5 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-[#F87171]" />}
            </span>
            Musique
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={!muted}
            title={muted ? 'Son coupé' : 'Son activé'}
            onClick={() => {
              soundEngine.unlock();
              onToggleMute();
            }}
            className={`${toggle} ${muted ? 'text-[#958169]' : 'text-[#F3E9D8]'}`}
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#F87171]" /> : <Volume2 className="w-4 h-4 text-[#E8B54A]" />}
            Son
          </button>
        </div>
      </div>
    </nav>
  );
};
