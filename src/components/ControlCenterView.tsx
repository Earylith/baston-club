import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Coins,
  Crown,
  Edit3,
  Eye,
  Flame,
  Gift,
  Megaphone,
  Radio,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  AdminAccountSummary,
  AdminDashboardSnapshot,
  adminDeleteBattleLog,
  adminDeleteFighter,
  AdminGlobalConfig,
  adminGrantToAccount,
  adminUpdateFighter,
  DEFAULT_ADMIN_CONFIG,
  fetchAdminDashboardData,
  GlobalBattleLog,
  saveAdminGlobalConfig,
} from '../game/adminService';
import { COMBAT_CLASSES, getBruteCombatClass } from '../game/balance';
import { ARENAS } from '../game/catalog';
import { DEFAULT_ELO, getLadderTier, OnlineFighterRecord, snapshotToBrute } from '../game/pvpService';
import { Brute, BuildClassId, Rarity } from '../game/types';
import { BrutePortraitSvg } from './BrutePortraitSvg';
import { FighterProfileModal } from './FighterProfileModal';
import { Btn, Panel, PanelTitle, Screen, ScreenHeader, Tabs, TabDef } from './kit';

interface ControlCenterViewProps {
  adminEmail: string;
  currentPlayer: Brute;
  liveConfig: AdminGlobalConfig;
  onConfigUpdated: (cfg: AdminGlobalConfig) => void;
  onLocalGodAction: (
    action:
      | { type: 'gold'; amount: number }
      | { type: 'shards'; amount: number }
      | { type: 'fureur'; amount: number }
      | { type: 'all_chests' }
      | { type: 'set_level'; level: number }
      | { type: 'clear_antifarm' }
  ) => void;
  onChallengeFighter: (fighter: Brute) => void;
}

type ControlTab = 'overview' | 'battles' | 'players' | 'broadcast' | 'godmode';
type BattleFilter = 'all' | 'pvp' | 'boss' | 'bot' | 'manual' | 'auto';
type PlayersSubView = 'fighters' | 'accounts';

const CLASS_ORDER: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];

function formatAgo(ts: number): string {
  if (!ts) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `Il y a ${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Il y a ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Il y a ${hrs} h`;
  return `Il y a ${Math.floor(hrs / 24)} j`;
}

export const ControlCenterView: React.FC<ControlCenterViewProps> = ({
  adminEmail,
  currentPlayer,
  liveConfig,
  onConfigUpdated,
  onLocalGodAction,
  onChallengeFighter,
}) => {
  const [tab, setTab] = useState<ControlTab>('overview');
  const [data, setData] = useState<AdminDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoLive, setAutoLive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Battles filter
  const [battleFilter, setBattleFilter] = useState<BattleFilter>('all');
  const [battleSearch, setBattleSearch] = useState('');

  // Players & Accounts
  const [playersSub, setPlayersSub] = useState<PlayersSubView>('fighters');
  const [playerSearch, setPlayerSearch] = useState('');
  const [inspectedFighter, setInspectedFighter] = useState<Brute | null>(null);
  const [editingFighter, setEditingFighter] = useState<OnlineFighterRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editLevel, setEditLevel] = useState(1);
  const [editElo, setEditElo] = useState(1000);
  const [editWins, setEditWins] = useState(0);
  const [editLosses, setEditLosses] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Broadcast & Events form
  const [announcement, setAnnouncement] = useState(liveConfig.announcement);
  const [announcementKind, setAnnouncementKind] = useState<AdminGlobalConfig['announcementKind']>(
    liveConfig.announcementKind
  );
  const [xpMult, setXpMult] = useState<AdminGlobalConfig['xpMult']>(liveConfig.xpMult);
  const [goldMult, setGoldMult] = useState<AdminGlobalConfig['goldMult']>(liveConfig.goldMult);
  const [savingConfig, setSavingConfig] = useState(false);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const snap = await fetchAdminDashboardData();
      setData(snap);
      setAnnouncement(snap.config.announcement);
      setAnnouncementKind(snap.config.announcementKind);
      setXpMult(snap.config.xpMult);
      setGoldMult(snap.config.goldMult);
      onConfigUpdated(snap.config);
    } catch (e) {
      setErrorMsg(
        e instanceof Error
          ? e.message
          : 'Impossible de lire Firestore (vérifiez que les règles admin sont déployées).'
      );
    } finally {
      setLoading(false);
    }
  }, [onConfigUpdated]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!autoLive) return;
    const id = window.setInterval(() => {
      void refresh();
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoLive, refresh]);

  const accounts = data?.accounts ?? [];
  const fighters = data?.fighters ?? [];
  const battles = data?.battles ?? [];

  const stats = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const activeAccounts24h = accounts.filter((a) => now - a.updatedAt <= dayMs).length;
    const activeFighters24h = fighters.filter((f) => now - f.updatedAt <= dayMs).length;
    const battles24h = battles.filter((b) => now - b.timestamp <= dayMs).length;
    const pvpBattles = battles.filter((b) => b.isPvp).length;
    const bossBattles = battles.filter((b) => b.isBoss).length;
    const manualBattles = battles.filter((b) => b.mode === 'manual').length;
    const winsCount = battles.filter((b) => b.won).length;
    const avgLevel =
      fighters.length > 0
        ? (fighters.reduce((s, f) => s + f.level, 0) / fighters.length).toFixed(1)
        : '—';
    const maxLevel = fighters.reduce((m, f) => Math.max(m, f.level), 0);
    const maxElo = fighters.reduce((m, f) => Math.max(m, f.elo ?? DEFAULT_ELO), 0);

    const byClass: Record<BuildClassId, number> = {
      gladiateur: 0,
      berserker: 0,
      archer: 0,
      arcaniste: 0,
      assassin: 0,
    };
    for (const f of fighters) {
      const cid = getBruteCombatClass({ originId: f.originId }).id;
      byClass[cid] = (byClass[cid] ?? 0) + 1;
    }

    return {
      activeAccounts24h,
      activeFighters24h,
      battles24h,
      pvpBattles,
      bossBattles,
      manualBattles,
      winRate: battles.length > 0 ? Math.round((winsCount / battles.length) * 100) : 0,
      manualPct: battles.length > 0 ? Math.round((manualBattles / battles.length) * 100) : 0,
      pvpPct: battles.length > 0 ? Math.round((pvpBattles / battles.length) * 100) : 0,
      avgLevel,
      maxLevel,
      maxElo,
      byClass,
    };
  }, [accounts, fighters, battles]);

  const filteredBattles = useMemo(() => {
    const q = battleSearch.trim().toLowerCase();
    return battles.filter((b) => {
      if (battleFilter === 'pvp' && !b.isPvp) return false;
      if (battleFilter === 'boss' && !b.isBoss) return false;
      if (battleFilter === 'bot' && (b.isPvp || b.isBoss)) return false;
      if (battleFilter === 'manual' && b.mode !== 'manual') return false;
      if (battleFilter === 'auto' && b.mode !== 'auto') return false;
      if (q) {
        return (
          b.attackerName.toLowerCase().includes(q) ||
          b.opponentName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [battles, battleFilter, battleSearch]);

  const filteredFighters = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return fighters;
    return fighters.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.ownerUid.toLowerCase().includes(q)
    );
  }, [fighters, playerSearch]);

  const filteredAccounts = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.activeName.toLowerCase().includes(q) ||
        (a.email ?? '').toLowerCase().includes(q) ||
        (a.displayName ?? '').toLowerCase().includes(q) ||
        a.uid.toLowerCase().includes(q)
    );
  }, [accounts, playerSearch]);

  const openEditor = (f: OnlineFighterRecord) => {
    setEditingFighter(f);
    setEditName(f.name);
    setEditLevel(f.level);
    setEditElo(f.elo ?? DEFAULT_ELO);
    setEditWins(f.wins);
    setEditLosses(f.losses);
  };

  const handleSaveFighterEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFighter) return;
    setBusyId(editingFighter.id);
    const ok = await adminUpdateFighter(editingFighter.id, {
      name: editName,
      level: editLevel,
      elo: editElo,
      wins: editWins,
      losses: editLosses,
    });
    setBusyId(null);
    if (ok) {
      flash(`Combattant « ${editName} » mis à jour sur Firestore.`);
      setEditingFighter(null);
      void refresh();
    } else {
      flash('Erreur : impossible de modifier ce combattant.');
    }
  };

  const handleDeleteFighter = async (id: string, name: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setBusyId(id);
    const ok = await adminDeleteFighter(id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (ok) {
      flash(`Combattant « ${name} » supprimé du Ladder.`);
      void refresh();
    } else {
      flash('Erreur lors de la suppression.');
    }
  };

  const handleGrant = async (
    acc: AdminAccountSummary,
    grant: { gold?: number; shards?: number; fureur?: number; chestRarity?: Rarity },
    label: string
  ) => {
    setBusyId(acc.uid);
    const ok = await adminGrantToAccount(acc.uid, grant);
    setBusyId(null);
    if (ok) {
      flash(`${label} envoyé sur le compte Cloud de ${acc.activeName} !`);
      void refresh();
    } else {
      flash('Erreur : impossible de modifier ce compte.');
    }
  };

  const handleSaveBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    const payload = {
      announcement: announcement.trim(),
      announcementKind,
      xpMult,
      goldMult,
    };
    const ok = await saveAdminGlobalConfig(payload);
    setSavingConfig(false);
    if (ok) {
      onConfigUpdated({ ...payload, updatedAt: Date.now() });
      flash('Configuration globale publiée en direct pour tous les joueurs !');
    } else {
      flash('Erreur lors de la publication sur Firestore.');
    }
  };

  const handleClearBroadcast = async () => {
    setSavingConfig(true);
    const ok = await saveAdminGlobalConfig({
      announcement: '',
      announcementKind: 'info',
      xpMult: 1,
      goldMult: 1,
    });
    setSavingConfig(false);
    if (ok) {
      setAnnouncement('');
      setAnnouncementKind('info');
      setXpMult(1);
      setGoldMult(1);
      onConfigUpdated(DEFAULT_ADMIN_CONFIG);
      flash('Annonce retirée et multiplicateurs remis à ×1.');
    }
  };

  const tabs: TabDef<ControlTab>[] = [
    { id: 'overview', label: 'Vue globale' },
    { id: 'battles', label: `Combats (${battles.length})` },
    { id: 'players', label: `Joueurs (${fighters.length})` },
    { id: 'broadcast', label: 'Annonces & Events' },
    { id: 'godmode', label: 'Mode Dieu' },
  ];

  const renderBattleRow = (b: GlobalBattleLog, allowDelete = false) => {
    const atkCls = COMBAT_CLASSES[b.attackerClassId] ?? COMBAT_CLASSES.gladiateur;
    const oppCls = COMBAT_CLASSES[b.opponentClassId] ?? COMBAT_CLASSES.gladiateur;
    const arenaName = ARENAS[b.arenaId]?.name ?? b.arenaId;
    return (
      <div
        key={b.id}
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#33261D] bg-[#18110D] px-3 py-2 text-xs"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                b.won ? 'bg-[#14532D] text-[#4ADE80]' : 'bg-[#7F1D1D] text-[#FCA5A5]'
              }`}
            >
              {b.won ? 'VICTOIRE' : 'DÉFAITE'}
            </span>
            <span className="font-bold text-[#FAF1E2]">{b.attackerName}</span>
            <span className="text-[10px] font-bold" style={{ color: atkCls.accentColor }}>
              {atkCls.name} N.{b.attackerLevel}
            </span>
            <span className="text-[#7A6753]">vs</span>
            <span className="font-bold text-[#E6D5BE]">{b.opponentName}</span>
            <span className="text-[10px]" style={{ color: oppCls.accentColor }}>
              {b.isBoss ? '👑 Boss' : b.isPvp ? '🌐 PvP' : '🤖 Bot'} N.{b.opponentLevel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9A8670] font-mono-num">
            <span>{b.mode === 'manual' ? '🎮 Manuel' : '⚡ Auto'}</span>
            <span>· {arenaName}</span>
            <span>· {b.damageDealt.toLocaleString('fr-FR')} dég.</span>
            {b.eloDelta !== 0 && (
              <span className={b.eloDelta > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                · {b.eloDelta > 0 ? `+${b.eloDelta}` : b.eloDelta} ELO
              </span>
            )}
            <span>· {formatAgo(b.timestamp)}</span>
          </div>
        </div>
        {allowDelete && (
          <button
            type="button"
            title="Supprimer ce log"
            onClick={async () => {
              const ok = await adminDeleteBattleLog(b.id);
              if (ok) void refresh();
            }}
            className="p-1.5 rounded-lg text-[#7A6753] hover:text-[#F87171] hover:bg-[#2A1715] cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <Screen testId="control-center-view">
      <ScreenHeader
        title="Centre de contrôle"
        subtitle={`Mode Dieu · ${adminEmail}${data ? ` · synchro ${formatAgo(data.fetchedAt)}` : ''}`}
        right={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoLive((v) => !v)}
              className={`h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                autoLive
                  ? 'border-[#4ADE80]/60 bg-[#14532D]/40 text-[#4ADE80]'
                  : 'border-[#33261D] bg-[#211813] text-[#A8957D] hover:text-[#FAF1E2]'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${autoLive ? 'animate-pulse' : ''}`} />
              <span>{autoLive ? 'Live 15s ON' : 'Live 15s'}</span>
            </button>
            <Btn kind="gold" size="sm" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </Btn>
          </div>
        }
      />

      {toast && (
        <div
          role="status"
          className="rounded-xl border border-[#4ADE80]/50 bg-[#143321] px-3.5 py-2 text-xs font-semibold text-[#BBF7D0] flex items-center justify-between gap-2"
        >
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer font-bold">
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/60 bg-[#2B1412] px-3.5 py-2.5 text-xs text-[#FECACA]"
        >
          ⚠️ {errorMsg}
        </div>
      )}

      <Tabs value={tab} onChange={setTab} tabs={tabs} />

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pb-6">
        {/* ================= TAB 1: OVERVIEW ================= */}
        {tab === 'overview' && (
          <div className="space-y-4">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <KpiCard
                icon={<Users className="w-4 h-4 text-[#38BDF8]" />}
                label="Comptes inscrits"
                value={String(accounts.length)}
                sub={`${stats.activeAccounts24h} actif(s) sur 24h`}
                accent="#38BDF8"
              />
              <KpiCard
                icon={<Shield className="w-4 h-4 text-[#E8B54A]" />}
                label="Combattants PvP"
                value={String(fighters.length)}
                sub={`Niv. moy ${stats.avgLevel} · Max ${stats.maxLevel}`}
                accent="#E8B54A"
              />
              <KpiCard
                icon={<Swords className="w-4 h-4 text-[#F2876A]" />}
                label="Combats tracés"
                value={String(battles.length)}
                sub={`${stats.battles24h} / 24h · ${stats.pvpPct}% PvP`}
                accent="#F2876A"
              />
              <KpiCard
                icon={<Trophy className="w-4 h-4 text-[#C084FC]" />}
                label="Record ELO · Mode"
                value={stats.maxElo ? `${stats.maxElo}` : '—'}
                sub={`${stats.manualPct}% Manuel · ${stats.winRate}% V`}
                accent="#C084FC"
              />
            </div>

            {/* Active Live Event Banner preview */}
            {(liveConfig.announcement || liveConfig.xpMult > 1 || liveConfig.goldMult > 1) && (
              <Panel className="p-3.5 border-[#E8B54A]/50 bg-[#261B12]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FEF08A]">
                    <Megaphone className="w-4 h-4 shrink-0" />
                    <span>
                      En direct :{' '}
                      {liveConfig.announcement || 'Événement bonus actif'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-num">
                    <span className="px-2 py-0.5 rounded bg-[#140F0B] text-[#4ADE80] font-bold">
                      XP ×{liveConfig.xpMult}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#140F0B] text-[#FACC15] font-bold">
                      Or ×{liveConfig.goldMult}
                    </span>
                  </div>
                </div>
              </Panel>
            )}

            {/* Class Distribution + Top 5 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Panel className="p-4 space-y-3">
                <PanelTitle right={<span className="text-xs font-mono-num text-[#9A8670]">{fighters.length} persos</span>}>
                  Répartition des classes
                </PanelTitle>
                <div className="space-y-2.5">
                  {CLASS_ORDER.map((cid) => {
                    const cls = COMBAT_CLASSES[cid];
                    const count = stats.byClass[cid] ?? 0;
                    const pct = fighters.length > 0 ? Math.round((count / fighters.length) * 100) : 0;
                    return (
                      <div key={cid} className="space-y-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-bold" style={{ color: cls.accentColor }}>
                            {cls.name}
                          </span>
                          <span className="font-mono-num text-[#C8B092]">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#2E2219] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: cls.accentColor }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel className="p-4 space-y-3">
                <PanelTitle
                  right={
                    <button
                      type="button"
                      onClick={() => setTab('players')}
                      className="text-xs font-bold text-[#E8B54A] hover:underline cursor-pointer"
                    >
                      Tout gérer →
                    </button>
                  }
                >
                  Top 5 Ladder Live
                </PanelTitle>
                {fighters.length === 0 ? (
                  <p className="text-xs text-[#9A8670]">Aucun combattant publié.</p>
                ) : (
                  <div className="space-y-2">
                    {fighters.slice(0, 5).map((f, idx) => {
                      const tier = getLadderTier(f.elo);
                      const cls = getBruteCombatClass({ originId: f.originId });
                      return (
                        <div
                          key={f.id}
                          className="flex items-center gap-2.5 rounded-xl bg-[#18110D] border border-[#2E2219] p-2"
                        >
                          <span className="w-6 text-center font-mono-num text-xs font-extrabold text-[#E8B54A]">
                            #{idx + 1}
                          </span>
                          <BrutePortraitSvg
                            appearance={f.snapshot.appearance}
                            equippedGear={f.snapshot.equippedGear}
                            size={34}
                            className="shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#FAF1E2] truncate">{f.name}</p>
                            <p className="text-[11px] text-[#9A8670] font-mono-num">
                              <span style={{ color: cls.accentColor }}>{cls.name}</span> · N.{f.level} ·{' '}
                              <span style={{ color: tier.color }}>{f.elo} ELO</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedFighter(snapshotToBrute(f))}
                            className="p-1.5 rounded-lg border border-[#33261D] text-[#C8B092] hover:text-[#FEF08A] cursor-pointer"
                            title="Inspecter"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </div>

            {/* Latest 6 Battles */}
            <Panel className="p-4 space-y-3">
              <PanelTitle
                right={
                  <button
                    type="button"
                    onClick={() => setTab('battles')}
                    className="text-xs font-bold text-[#E8B54A] hover:underline cursor-pointer"
                  >
                    Voir le flux complet →
                  </button>
                }
              >
                Derniers combats en direct
              </PanelTitle>
              {battles.length === 0 ? (
                <p className="text-xs text-[#9A8670]">
                  Aucun combat enregistré depuis l’activation du suivi global. Dès qu’un joueur termine un duel, il apparaîtra ici en direct !
                </p>
              ) : (
                <div className="space-y-2">{battles.slice(0, 6).map((b) => renderBattleRow(b))}</div>
              )}
            </Panel>
          </div>
        )}

        {/* ================= TAB 2: LIVE BATTLES ================= */}
        {tab === 'battles' && (
          <Panel className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'pvp', label: '🌐 PvP' },
                    { id: 'boss', label: '👑 Boss' },
                    { id: 'bot', label: '🤖 Bots' },
                    { id: 'manual', label: '🎮 Manuel' },
                    { id: 'auto', label: '⚡ Auto' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBattleFilter(f.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      battleFilter === f.id
                        ? 'bg-[#E8B54A] text-[#1A120D]'
                        : 'bg-[#2A2018] text-[#B8A58E] hover:text-[#FAF1E2]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B5A48]" />
                <input
                  value={battleSearch}
                  onChange={(e) => setBattleSearch(e.target.value)}
                  placeholder="Filtrer par joueur…"
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] pl-8 pr-3 text-xs text-[#FAF1E2] focus:outline-none focus:border-[#E8B54A]"
                />
              </div>
            </div>

            {filteredBattles.length === 0 ? (
              <p className="text-xs text-[#9A8670] py-6 text-center">
                Aucun combat correspondant à ce filtre.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredBattles.map((b) => renderBattleRow(b, true))}
              </div>
            )}
          </Panel>
        )}

        {/* ================= TAB 3: PLAYERS & ACCOUNTS ================= */}
        {tab === 'players' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-[#140F0B] border border-[#33261D] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setPlayersSub('fighters')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    playersSub === 'fighters'
                      ? 'bg-[#E8B54A] text-[#1A120D]'
                      : 'text-[#A8957D] hover:text-[#FAF1E2]'
                  }`}
                >
                  Combattants PvP ({fighters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlayersSub('accounts')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    playersSub === 'accounts'
                      ? 'bg-[#E8B54A] text-[#1A120D]'
                      : 'text-[#A8957D] hover:text-[#FAF1E2]'
                  }`}
                >
                  Comptes créés ({accounts.length})
                </button>
              </div>

              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B5A48]" />
                <input
                  value={playerSearch}
                  onChange={(e) => setPlayerSearch(e.target.value)}
                  placeholder="Rechercher pseudo, email, UID…"
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] pl-8 pr-3 text-xs text-[#FAF1E2] focus:outline-none focus:border-[#E8B54A]"
                />
              </div>
            </div>

            {playersSub === 'fighters' ? (
              <div className="space-y-2">
                {filteredFighters.map((f) => {
                  const cls = getBruteCombatClass({ originId: f.originId });
                  const tier = getLadderTier(f.elo);
                  const isConfirming = confirmDeleteId === f.id;
                  return (
                    <div
                      key={f.id}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-xl border border-[#33261D] bg-[#211813] p-2.5"
                    >
                      <BrutePortraitSvg
                        appearance={f.snapshot.appearance}
                        equippedGear={f.snapshot.equippedGear}
                        size={40}
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1 basis-[170px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#FAF1E2]">{f.name}</span>
                          <span className="text-[11px] font-bold" style={{ color: cls.accentColor }}>
                            {cls.name}
                          </span>
                          <span className="font-mono-num text-[11px] font-bold" style={{ color: tier.color }}>
                            {f.elo} ELO
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9A8670] font-mono-num">
                          Niv. {f.level} · IP {f.powerRating} · {f.wins}V/{f.losses}D · {formatAgo(f.updatedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 ml-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectedFighter(snapshotToBrute(f))}
                          title="Inspecter / Défier"
                          className="h-8 w-8 rounded-lg border border-[#33261D] bg-[#140F0B] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(f)}
                          title="Éditer (Mode Dieu)"
                          className="h-8 w-8 rounded-lg border border-[#33261D] bg-[#140F0B] hover:border-[#38BDF8] text-[#C8B092] hover:text-[#38BDF8] flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === f.id}
                          onClick={() => void handleDeleteFighter(f.id, f.name)}
                          title={isConfirming ? 'Cliquer encore pour supprimer' : 'Supprimer du Ladder'}
                          className={`h-8 px-2 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                            isConfirming
                              ? 'border-[#EF4444] bg-[#7F1D1D] text-white'
                              : 'border-[#33261D] bg-[#140F0B] text-[#9A8670] hover:text-[#F87171]'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {isConfirming && <span>Confirmer</span>}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredFighters.length === 0 && (
                  <p className="text-xs text-[#9A8670] py-6 text-center">Aucun combattant trouvé.</p>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredAccounts.map((acc) => (
                  <div
                    key={acc.uid}
                    className="rounded-xl border border-[#33261D] bg-[#211813] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-extrabold text-[#FAF1E2]">
                            {acc.activeName}
                          </span>
                          {acc.email && (
                            <span className="text-xs text-[#38BDF8] font-medium break-all">
                              {acc.email}
                            </span>
                          )}
                          {acc.provider && (
                            <span className="rounded bg-[#2A2018] px-1.5 py-0.5 text-[10px] uppercase font-bold text-[#A8957D]">
                              {acc.provider}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9A8670] font-mono-num mt-0.5">
                          UID {acc.uid.slice(0, 12)}… · {acc.rosterCount} perso(s) · Niv. max {acc.maxLevel} · {acc.totalWins} V · {acc.gold} or · {acc.shards} écl. · {formatAgo(acc.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2E2219]">
                      <span className="text-[10px] font-bold uppercase text-[#9A8670] mr-1">
                        Offrir :
                      </span>
                      <button
                        type="button"
                        disabled={busyId === acc.uid}
                        onClick={() => void handleGrant(acc, { gold: 500 }, '+500 Or')}
                        className="px-2.5 py-1 rounded-lg bg-[#2A2018] hover:bg-[#3A2B1F] border border-[#E8B54A]/40 text-[11px] font-bold text-[#FACC15] cursor-pointer"
                      >
                        +500 Or
                      </button>
                      <button
                        type="button"
                        disabled={busyId === acc.uid}
                        onClick={() => void handleGrant(acc, { shards: 50 }, '+50 Éclats')}
                        className="px-2.5 py-1 rounded-lg bg-[#2A2018] hover:bg-[#3A2B1F] border border-[#38BDF8]/40 text-[11px] font-bold text-[#7DD3FC] cursor-pointer"
                      >
                        +50 Éclats
                      </button>
                      <button
                        type="button"
                        disabled={busyId === acc.uid}
                        onClick={() => void handleGrant(acc, { fureur: 10 }, '+10 Fureur')}
                        className="px-2.5 py-1 rounded-lg bg-[#2A2018] hover:bg-[#3A2B1F] border border-[#FB923C]/40 text-[11px] font-bold text-[#FDBA74] cursor-pointer"
                      >
                        +10 Fureur
                      </button>
                      <button
                        type="button"
                        disabled={busyId === acc.uid}
                        onClick={() =>
                          void handleGrant(acc, { chestRarity: 'legendaire' }, '1 Coffre Légendaire')
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#2A2018] hover:bg-[#3A2B1F] border border-[#FACC15]/60 text-[11px] font-bold text-[#FEF08A] cursor-pointer"
                      >
                        +1 Coffre Légendaire
                      </button>
                    </div>
                  </div>
                ))}
                {filteredAccounts.length === 0 && (
                  <p className="text-xs text-[#9A8670] py-6 text-center">Aucun compte trouvé.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 4: BROADCAST & LIVE EVENTS ================= */}
        {tab === 'broadcast' && (
          <Panel className="p-4 max-w-2xl space-y-4">
            <PanelTitle>Annonce globale &amp; Événements en direct</PanelTitle>
            <p className="text-xs text-[#A8957D]">
              Toute modification publiée ici s’applique en direct à tous les joueurs (bandeau en haut du jeu + bonus XP / Or à chaque victoire).
            </p>

            <form onSubmit={handleSaveBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#E8B54A] mb-1.5">
                  Message global (laisser vide pour masquer le bandeau)
                </label>
                <textarea
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  maxLength={240}
                  rows={2}
                  placeholder="Ex : Week-end Double XP & Or actif jusqu’à dimanche soir !"
                  className="w-full rounded-xl bg-[#140F0B] border border-[#33261D] focus:border-[#E8B54A] p-3 text-sm text-[#FAF1E2] outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-[#E8B54A] mb-1.5">Style du bandeau</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'info', label: 'Info (Bleu)' },
                      { id: 'event', label: 'Événement (Or)' },
                      { id: 'warning', label: 'Alerte (Rouge)' },
                    ] as const
                  ).map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setAnnouncementKind(k.id)}
                      className={`h-10 rounded-xl border text-xs font-bold cursor-pointer ${
                        announcementKind === k.id
                          ? 'border-[#FACC15] bg-[#2D1F15] text-[#FEF08A]'
                          : 'border-[#33261D] bg-[#140F0B] text-[#A8957D]'
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-bold text-[#4ADE80] mb-1.5">
                    Multiplicateur XP global
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([1, 1.5, 2, 3] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setXpMult(m)}
                        className={`h-10 rounded-xl border font-mono-num text-xs font-extrabold cursor-pointer ${
                          xpMult === m
                            ? 'border-[#4ADE80] bg-[#14532D] text-[#BBF7D0]'
                            : 'border-[#33261D] bg-[#140F0B] text-[#A8957D]'
                        }`}
                      >
                        ×{m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#FACC15] mb-1.5">
                    Multiplicateur Or global
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([1, 1.5, 2] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setGoldMult(m)}
                        className={`h-10 rounded-xl border font-mono-num text-xs font-extrabold cursor-pointer ${
                          goldMult === m
                            ? 'border-[#FACC15] bg-[#3A280A] text-[#FEF08A]'
                            : 'border-[#33261D] bg-[#140F0B] text-[#A8957D]'
                        }`}
                      >
                        ×{m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Btn kind="gold" type="submit" disabled={savingConfig}>
                  <Check className="w-4 h-4" />
                  {savingConfig ? 'Publication…' : 'Publier en direct'}
                </Btn>
                <Btn kind="quiet" type="button" onClick={handleClearBroadcast} disabled={savingConfig}>
                  Tout réinitialiser (×1)
                </Btn>
              </div>
            </form>
          </Panel>
        )}

        {/* ================= TAB 5: GOD MODE SANDBOX ================= */}
        {tab === 'godmode' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <Panel className="p-4 space-y-3">
              <PanelTitle>Ressources instantanées ({currentPlayer.name})</PanelTitle>
              <p className="text-xs text-[#A8957D]">
                Injecte des ressources directement sur ton combattant actif pour tester la boutique, la forge ou les animations de coffres.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Btn
                  kind="gold"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'gold', amount: 1000 });
                    flash('+1 000 Or ajoutés !');
                  }}
                >
                  <Coins className="w-4 h-4" /> +1 000 Or
                </Btn>
                <Btn
                  kind="gold"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'gold', amount: 10000 });
                    flash('+10 000 Or ajoutés !');
                  }}
                >
                  <Coins className="w-4 h-4" /> +10 000 Or
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'shards', amount: 100 });
                    flash('+100 Éclats d’Acier ajoutés !');
                  }}
                >
                  <Sparkles className="w-4 h-4 text-[#7DD3FC]" /> +100 Éclats
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'fureur', amount: 15 });
                    flash('+15 Fureur ajoutée !');
                  }}
                >
                  <Flame className="w-4 h-4 text-[#FB923C]" /> +15 Fureur
                </Btn>
                <Btn
                  kind="primary"
                  size="sm"
                  className="col-span-2"
                  onClick={() => {
                    onLocalGodAction({ type: 'all_chests' });
                    flash('+1 coffre de chaque rareté ajouté en réserve !');
                  }}
                >
                  <Gift className="w-4 h-4" /> +1 Coffre de chaque rareté (5 coffres)
                </Btn>
              </div>
            </Panel>

            <Panel className="p-4 space-y-3">
              <PanelTitle>Saut de niveau &amp; Outils de test</PanelTitle>
              <p className="text-xs text-[#A8957D]">
                Niveau actuel : <strong className="text-[#FAF1E2]">{currentPlayer.level}</strong> · Permet de tester instantanément l’équilibrage et les défis jusqu’au Niv. 75.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[currentPlayer.level + 1, 12, 25, 40, 55, 75].map((lv, i) => {
                  const target = Math.min(75, lv);
                  return (
                    <Btn
                      key={`${target}-${i}`}
                      kind={target === 75 ? 'gold' : 'ghost'}
                      size="sm"
                      onClick={() => {
                        onLocalGodAction({ type: 'set_level', level: target });
                        flash(`Combattant passé au niveau ${target} !`);
                      }}
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      {i === 0 ? '+1 Niv.' : `Niv. ${target}`}
                    </Btn>
                  );
                })}
              </div>
              <Btn
                kind="quiet"
                size="sm"
                block
                onClick={() => {
                  onLocalGodAction({ type: 'clear_antifarm' });
                  flash('Verrou anti-farm réinitialisé pour ce personnage.');
                }}
              >
                <Activity className="w-4 h-4" /> Réinitialiser le verrou anti-farm
              </Btn>
            </Panel>
          </div>
        )}
      </div>

      {/* Inspect Modal */}
      {inspectedFighter && (
        <FighterProfileModal
          fighter={inspectedFighter}
          isSelf={inspectedFighter.id === currentPlayer.id}
          hasFureur
          onChallenge={
            inspectedFighter.id === currentPlayer.id
              ? undefined
              : (f) => {
                  setInspectedFighter(null);
                  onChallengeFighter(f);
                }
          }
          onClose={() => setInspectedFighter(null)}
        />
      )}

      {/* God Mode Fighter Edit Modal */}
      {editingFighter && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3"
          onClick={() => setEditingFighter(null)}
        >
          <form
            onSubmit={handleSaveFighterEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E8B54A]/60 bg-[#1E1510] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-[#FEF08A] flex items-center gap-2">
                <Crown className="w-4 h-4" /> Éditer {editingFighter.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFighter(null)}
                className="p-1 text-[#9A8670] hover:text-[#FAF1E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-[#C8B092] mb-1">Pseudo</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={24}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#C8B092] mb-1">Niveau (1–75)</label>
                  <input
                    type="number"
                    min={1}
                    max={75}
                    value={editLevel}
                    onChange={(e) => setEditLevel(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#C8B092] mb-1">ELO (600–4500)</label>
                  <input
                    type="number"
                    min={600}
                    max={4500}
                    value={editElo}
                    onChange={(e) => setEditElo(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#C8B092] mb-1">Victoires</label>
                  <input
                    type="number"
                    min={0}
                    value={editWins}
                    onChange={(e) => setEditWins(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#C8B092] mb-1">Défaites</label>
                  <input
                    type="number"
                    min={0}
                    value={editLosses}
                    onChange={(e) => setEditLosses(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2] font-mono-num"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Btn kind="quiet" size="sm" type="button" onClick={() => setEditingFighter(null)}>
                Annuler
              </Btn>
              <Btn kind="gold" size="sm" type="submit" disabled={busyId === editingFighter.id}>
                Enregistrer
              </Btn>
            </div>
          </form>
        </div>
      )}
    </Screen>
  );
};

const KpiCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent: string;
}> = ({ icon, label, value, sub, accent }) => (
  <div className="rounded-xl border border-[#33261D] bg-[#211813] p-3 space-y-1">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold text-[#9A8670]">{label}</span>
      {icon}
    </div>
    <p className="font-display text-2xl font-extrabold font-mono-num" style={{ color: accent }}>
      {value}
    </p>
    <p className="text-[11px] text-[#A8957D] leading-snug">{sub}</p>
  </div>
);
