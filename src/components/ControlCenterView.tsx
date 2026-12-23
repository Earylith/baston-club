import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  Coins,
  Crown,
  Edit3,
  Eye,
  Flame,
  FlaskConical,
  Gift,
  Megaphone,
  PawPrint,
  Radio,
  RefreshCw,
  Search,
  Send,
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
  AdminGiftPayload,
  AdminGlobalConfig,
  adminGrantToAccount,
  adminGrantToAllAccounts,
  adminUpdateFighter,
  DEFAULT_ADMIN_CONFIG,
  fetchAdminDashboardData,
  fetchBattlesSince,
  GlobalBattleLog,
  LocalGodAction,
  saveAdminGlobalConfig,
} from '../game/adminService';
import { COMBAT_CLASSES, getBruteCombatClass } from '../game/balance';
import { ARENAS } from '../game/catalog';
import { CHEST_TIER_ORDER, CHEST_TIERS } from '../game/dailyChest';
import {
  DEFAULT_ELO,
  getLadderTier,
  LADDER_TIERS,
  OnlineFighterRecord,
  snapshotToBrute,
} from '../game/pvpService';
import { ArenaId, Brute, BuildClassId, Rarity } from '../game/types';
import { BrutePortraitSvg } from './BrutePortraitSvg';
import { FighterProfileModal } from './FighterProfileModal';
import { Btn, Panel, PanelTitle, Screen, ScreenHeader, Tabs, TabDef } from './kit';

interface ControlCenterViewProps {
  adminEmail: string;
  currentPlayer: Brute;
  liveConfig: AdminGlobalConfig;
  onConfigUpdated: (cfg: AdminGlobalConfig) => void;
  onLocalGodAction: (action: LocalGodAction) => void;
  onChallengeFighter: (fighter: Brute) => void;
}

type ControlTab = 'overview' | 'analytics' | 'battles' | 'players' | 'broadcast' | 'godmode';
type BattleFilter = 'all' | 'pvp' | 'boss' | 'bot' | 'manual' | 'auto';
type PlayersSubView = 'fighters' | 'accounts';

const CLASS_ORDER: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const LEVEL_BANDS: { label: string; min: number; max: number }[] = [
  { label: 'Niv. 1–5', min: 1, max: 5 },
  { label: 'Niv. 6–12', min: 6, max: 12 },
  { label: 'Niv. 13–25', min: 13, max: 25 },
  { label: 'Niv. 26–40', min: 26, max: 40 },
  { label: 'Niv. 41–60', min: 41, max: 60 },
  { label: 'Niv. 61–75', min: 61, max: 75 },
];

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
  const dataRef = useRef(data);
  dataRef.current = data;
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Battles filter
  const [battleFilter, setBattleFilter] = useState<BattleFilter>('all');
  const [battleSearch, setBattleSearch] = useState('');

  // Players & Accounts
  const [playersSub, setPlayersSub] = useState<PlayersSubView>('accounts');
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

  // Custom Gift Modal (single player OR entire server!)
  const [giftTarget, setGiftTarget] = useState<{ mode: 'single'; acc: AdminAccountSummary } | { mode: 'all' } | null>(null);
  const [giftGold, setGiftGold] = useState(500);
  const [giftShards, setGiftShards] = useState(50);
  const [giftFureur, setGiftFureur] = useState(5);
  const [giftChestRarity, setGiftChestRarity] = useState<Rarity | ''>('legendaire');
  const [giftChestCount, setGiftChestCount] = useState(1);
  const [giftLevelDelta, setGiftLevelDelta] = useState(0);
  const [giftMessage, setGiftMessage] = useState('');

  // Local God Mode custom inputs
  const [customGold, setCustomGold] = useState(2500);
  const [customShards, setCustomShards] = useState(200);
  const [customElo, setCustomElo] = useState(currentPlayer.elo ?? DEFAULT_ELO);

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
    window.setTimeout(() => setToast(null), 4000);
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

  // Suivi en direct : seulement les nouveaux combats. Tout relire toutes les 15 s viderait le quota de la base en un quart d'heure.
  useEffect(() => {
    if (!autoLive) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const known = dataRef.current?.battles ?? [];
      void fetchBattlesSince(known[0]?.timestamp ?? Date.now() - 60 * 60 * 1000)
        .then((fresh) => {
          if (!fresh.length) return;
          setData((prev) => {
            if (!prev) return prev;
            const ids = new Set(prev.battles.map((b) => b.id));
            return { ...prev, battles: [...fresh.filter((b) => !ids.has(b.id)), ...prev.battles].slice(0, 400) };
          });
        })
        .catch(() => {
          // coupure passagère : le prochain passage réessaie
        });
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoLive]);

  const accounts = data?.accounts ?? [];
  const fighters = data?.fighters ?? [];
  const battles = data?.battles ?? [];

  const stats = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const weekMs = 7 * dayMs;

    const activeAccounts24h = accounts.filter((a) => now - a.updatedAt <= dayMs).length;
    const activeAccounts7d = accounts.filter((a) => now - a.updatedAt <= weekMs).length;
    const googleAccounts = accounts.filter((a) => a.provider === 'google').length;
    const passwordAccounts = accounts.filter((a) => a.provider === 'password').length;
    const totalGoldInEconomy = accounts.reduce((s, a) => s + a.gold, 0);
    const totalShardsInEconomy = accounts.reduce((s, a) => s + a.shards, 0);

    const activeFighters24h = fighters.filter((f) => now - f.updatedAt <= dayMs).length;
    const battles24h = battles.filter((b) => now - b.timestamp <= dayMs).length;
    const battles7d = battles.filter((b) => now - b.timestamp <= weekMs).length;
    const pvpBattles = battles.filter((b) => b.isPvp).length;
    const bossBattles = battles.filter((b) => b.isBoss).length;
    const botBattles = battles.length - pvpBattles - bossBattles;
    const manualBattles = battles.filter((b) => b.mode === 'manual').length;
    const winsCount = battles.filter((b) => b.won).length;
    const avgDamage =
      battles.length > 0
        ? Math.round(battles.reduce((s, b) => s + b.damageDealt, 0) / battles.length)
        : 0;

    const sortedLevels = [...fighters].map((f) => f.level).sort((a, b) => a - b);
    const medianLevel =
      sortedLevels.length > 0 ? sortedLevels[Math.floor(sortedLevels.length / 2)] : 0;
    const avgLevel =
      fighters.length > 0
        ? (fighters.reduce((s, f) => s + f.level, 0) / fighters.length).toFixed(1)
        : '—';
    const maxLevel = fighters.reduce((m, f) => Math.max(m, f.level), 0);
    const maxElo = fighters.reduce((m, f) => Math.max(m, f.elo ?? DEFAULT_ELO), 0);
    const avgIp =
      fighters.length > 0
        ? Math.round(fighters.reduce((s, f) => s + (f.powerRating ?? 0), 0) / fighters.length)
        : 0;
    const maxIp = fighters.reduce((m, f) => Math.max(m, f.powerRating ?? 0), 0);

    // Répartition des classes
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

    // Taux de victoire live par classe (depuis les combats enregistrés)
    const classPerf: Record<BuildClassId, { played: number; wins: number }> = {
      gladiateur: { played: 0, wins: 0 },
      berserker: { played: 0, wins: 0 },
      archer: { played: 0, wins: 0 },
      arcaniste: { played: 0, wins: 0 },
      assassin: { played: 0, wins: 0 },
    };
    for (const b of battles) {
      const cid = b.attackerClassId;
      if (classPerf[cid]) {
        classPerf[cid].played++;
        if (b.won) classPerf[cid].wins++;
      }
    }

    // Tranches de niveaux
    const levelDistribution = LEVEL_BANDS.map((band) => ({
      ...band,
      count: fighters.filter((f) => f.level >= band.min && f.level <= band.max).length,
    }));

    // Répartition des ligues ELO
    const eloDistribution = LADDER_TIERS.map((tier, idx) => {
      const nextMin = LADDER_TIERS[idx + 1]?.minElo ?? Infinity;
      const count = fighters.filter((f) => {
        const e = f.elo ?? DEFAULT_ELO;
        return e >= tier.minElo && e < nextMin;
      }).length;
      return { ...tier, count };
    });

    // Activité des 7 derniers jours (combats/jour)
    const dailyActivity: { label: string; count: number; pvp: number }[] = [];
    for (let d = 6; d >= 0; d--) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - d);
      const t0 = start.getTime();
      const t1 = t0 + dayMs;
      const dayRows = battles.filter((b) => b.timestamp >= t0 && b.timestamp < t1);
      const label =
        d === 0
          ? 'Auj.'
          : start.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
      dailyActivity.push({
        label,
        count: dayRows.length,
        pvp: dayRows.filter((x) => x.isPvp).length,
      });
    }

    // Arènes les plus jouées
    const arenaCounts: Record<string, number> = {};
    for (const b of battles) {
      arenaCounts[b.arenaId] = (arenaCounts[b.arenaId] ?? 0) + 1;
    }

    const topByIp = [...fighters].sort((a, b) => (b.powerRating ?? 0) - (a.powerRating ?? 0)).slice(0, 5);
    const topByWins = [...fighters].sort((a, b) => (b.wins ?? 0) - (a.wins ?? 0)).slice(0, 5);

    return {
      activeAccounts24h,
      activeAccounts7d,
      googleAccounts,
      passwordAccounts,
      totalGoldInEconomy,
      totalShardsInEconomy,
      activeFighters24h,
      battles24h,
      battles7d,
      pvpBattles,
      bossBattles,
      botBattles,
      manualBattles,
      winRate: battles.length > 0 ? Math.round((winsCount / battles.length) * 100) : 0,
      manualPct: battles.length > 0 ? Math.round((manualBattles / battles.length) * 100) : 0,
      pvpPct: battles.length > 0 ? Math.round((pvpBattles / battles.length) * 100) : 0,
      avgDamage,
      avgLevel,
      medianLevel,
      maxLevel,
      maxElo,
      avgIp,
      maxIp,
      byClass,
      classPerf,
      levelDistribution,
      eloDistribution,
      dailyActivity,
      arenaCounts,
      topByIp,
      topByWins,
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
      flash(`Combattant « ${name} » supprimé du Ladder (pseudo libéré).`);
      void refresh();
    } else {
      flash('Erreur lors de la suppression.');
    }
  };

  const handleGrant = async (
    acc: AdminAccountSummary,
    grant: AdminGiftPayload,
    label: string
  ) => {
    setBusyId(acc.uid);
    const ok = await adminGrantToAccount(acc.uid, grant);
    setBusyId(null);
    if (ok) {
      flash(`🎁 ${label} envoyé en temps réel à ${acc.activeName} !`);
    } else {
      flash('Erreur : impossible d’envoyer ce cadeau (vérifiez la connexion Firestore).');
    }
  };

  const openCustomGift = (target: { mode: 'single'; acc: AdminAccountSummary } | { mode: 'all' }) => {
    setGiftTarget(target);
    setGiftGold(500);
    setGiftShards(50);
    setGiftFureur(5);
    setGiftChestRarity('legendaire');
    setGiftChestCount(1);
    setGiftLevelDelta(0);
    setGiftMessage('');
  };

  const handleSendCustomGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftTarget) return;
    const payload: AdminGiftPayload = {
      gold: giftGold > 0 ? giftGold : undefined,
      shards: giftShards > 0 ? giftShards : undefined,
      fureur: giftFureur > 0 ? giftFureur : undefined,
      chestRarity: giftChestRarity ? giftChestRarity : undefined,
      chestCount: giftChestRarity ? Math.max(1, giftChestCount) : undefined,
      levelDelta: giftLevelDelta > 0 ? giftLevelDelta : undefined,
      message: giftMessage.trim() || undefined,
    };
    if (
      !payload.gold &&
      !payload.shards &&
      !payload.fureur &&
      !payload.chestRarity &&
      !payload.levelDelta
    ) {
      flash('Ajoutez au moins une récompense au cadeau.');
      return;
    }
    if (giftTarget.mode === 'single') {
      setBusyId(giftTarget.acc.uid);
      const ok = await adminGrantToAccount(giftTarget.acc.uid, payload);
      setBusyId(null);
      if (ok) {
        flash(`🎁 Cadeau personnalisé envoyé en temps réel à ${giftTarget.acc.activeName} !`);
        setGiftTarget(null);
      } else {
        flash('Erreur lors de l’envoi du cadeau.');
      }
    } else {
      setBusyId('all');
      const res = await adminGrantToAllAccounts(
        accounts.map((a) => a.uid),
        payload
      );
      setBusyId(null);
      flash(
        `🎁 Cadeau serveur distribué à ${res.sent} compte(s)${res.failed > 0 ? ` (${res.failed} échec)` : ''} !`
      );
      setGiftTarget(null);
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
    { id: 'analytics', label: 'Statistiques' },
    { id: 'battles', label: `Combats (${battles.length})` },
    { id: 'players', label: `Joueurs (${accounts.length})` },
    { id: 'broadcast', label: 'Annonces' },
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
            <span className="text-[#958169]">vs</span>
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
            className="p-1.5 rounded-lg text-[#958169] hover:text-[#F87171] hover:bg-[#2A1715] cursor-pointer shrink-0"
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
              <span>{autoLive ? 'Combats en direct : oui' : 'Combats en direct'}</span>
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
            {/* 6 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              <KpiCard
                icon={<Users className="w-4 h-4 text-[#38BDF8]" />}
                label="Comptes inscrits"
                value={String(accounts.length)}
                sub={`${stats.activeAccounts24h} / 24h · ${stats.activeAccounts7d} / 7j · ${stats.googleAccounts} Google`}
                accent="#38BDF8"
              />
              <KpiCard
                icon={<Shield className="w-4 h-4 text-[#E8B54A]" />}
                label="Combattants PvP"
                value={String(fighters.length)}
                sub={`Niv. moy ${stats.avgLevel} · Méd. ${stats.medianLevel} · Max ${stats.maxLevel}`}
                accent="#E8B54A"
              />
              <KpiCard
                icon={<Swords className="w-4 h-4 text-[#F2876A]" />}
                label="Combats tracés"
                value={String(battles.length)}
                sub={`${stats.battles24h} / 24h · ${stats.pvpPct}% PvP · ${stats.manualPct}% Manuel`}
                accent="#F2876A"
              />
              <KpiCard
                icon={<Trophy className="w-4 h-4 text-[#C084FC]" />}
                label="Record ELO · IP"
                value={stats.maxElo ? `${stats.maxElo}` : '—'}
                sub={`IP moy ${stats.avgIp} · Record IP ${stats.maxIp}`}
                accent="#C084FC"
              />
              <KpiCard
                icon={<Coins className="w-4 h-4 text-[#FACC15]" />}
                label="Économie serveur"
                value={`${stats.totalGoldInEconomy.toLocaleString('fr-FR')} or`}
                sub={`${stats.totalShardsInEconomy.toLocaleString('fr-FR')} éclats en circulation`}
                accent="#FACC15"
              />
              <KpiCard
                icon={<Activity className="w-4 h-4 text-[#4ADE80]" />}
                label="Taux de victoire · Dég."
                value={`${stats.winRate} %`}
                sub={`Moy. ${stats.avgDamage.toLocaleString('fr-FR')} dégâts / duel`}
                accent="#4ADE80"
              />
            </div>

            {/* Active Live Event Banner preview */}
            {(liveConfig.announcement || liveConfig.xpMult > 1 || liveConfig.goldMult > 1) && (
              <Panel className="p-3.5 border-[#E8B54A]/50 bg-[#261B12]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FEF08A]">
                    <Megaphone className="w-4 h-4 shrink-0" />
                    <span>
                      En direct : {liveConfig.announcement || 'Événement bonus actif'}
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
                  Aucun combat enregistré pour le moment. Dès qu’un joueur termine un duel, il apparaîtra ici en direct !
                </p>
              ) : (
                <div className="space-y-2">{battles.slice(0, 6).map((b) => renderBattleRow(b))}</div>
              )}
            </Panel>
          </div>
        )}

        {/* ================= TAB 2: ANALYTICS & BALANCING STATS ================= */}
        {tab === 'analytics' && (
          <div className="space-y-4">
            {/* 7-Day Battle Volume Bar Chart */}
            <Panel className="p-4 space-y-3">
              <PanelTitle
                right={
                  <span className="text-xs font-mono-num text-[#A8957D]">
                    {stats.battles7d} duels sur 7 jours
                  </span>
                }
              >
                Activité quotidienne (7 derniers jours)
              </PanelTitle>
              {(() => {
                const maxDay = Math.max(1, ...stats.dailyActivity.map((d) => d.count));
                return (
                  <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
                    {stats.dailyActivity.map((d, i) => {
                      const hPct = Math.max(6, Math.round((d.count / maxDay) * 100));
                      return (
                        <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
                          <span className="font-mono-num text-[10px] font-bold text-[#FEF08A]">
                            {d.count}
                          </span>
                          <div className="w-full max-w-[36px] flex-1 flex items-end">
                            <div
                              className="w-full rounded-t-md bg-gradient-to-t from-[#D94126] to-[#E8B54A] transition-all"
                              style={{ height: `${hPct}%` }}
                              title={`${d.label} : ${d.count} combats (${d.pvp} PvP)`}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-[#9A8670] capitalize">
                            {d.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </Panel>

            {/* Winrate by Class (Live Telemetry) + Level Pyramid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Panel className="p-4 space-y-3">
                <PanelTitle right={<BarChart3 className="w-4 h-4 text-[#E8B54A]" />}>
                  Winrate réel par classe (live)
                </PanelTitle>
                <div className="space-y-2.5">
                  {CLASS_ORDER.map((cid) => {
                    const cls = COMBAT_CLASSES[cid];
                    const perf = stats.classPerf[cid];
                    const wr = perf.played > 0 ? Math.round((perf.wins / perf.played) * 100) : 0;
                    return (
                      <div key={cid} className="space-y-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-bold" style={{ color: cls.accentColor }}>
                            {cls.name}
                          </span>
                          <span className="font-mono-num text-[#C8B092]">
                            {perf.played > 0 ? `${wr}% (${perf.wins}/${perf.played})` : 'Aucun duel'}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#2E2219] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${wr}%`,
                              backgroundColor:
                                perf.played === 0
                                  ? '#3A2C22'
                                  : wr >= 65
                                  ? '#F87171'
                                  : wr <= 38
                                  ? '#FACC15'
                                  : '#4ADE80',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel className="p-4 space-y-3">
                <PanelTitle right={<span className="text-xs font-mono-num text-[#9A8670]">{fighters.length} persos</span>}>
                  Pyramide des niveaux (1 → 75)
                </PanelTitle>
                <div className="space-y-2">
                  {stats.levelDistribution.map((b) => {
                    const pct = fighters.length > 0 ? Math.round((b.count / fighters.length) * 100) : 0;
                    return (
                      <div key={b.label} className="space-y-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-semibold text-[#E6D5BE]">{b.label}</span>
                          <span className="font-mono-num text-[#A8957D]">
                            {b.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#2E2219] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#38BDF8]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </div>

            {/* ELO Leagues + Arenas & Mode Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Panel className="p-4 space-y-3">
                <PanelTitle>Répartition des Ligues ELO</PanelTitle>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {stats.eloDistribution.map((tier) => (
                    <div
                      key={tier.id}
                      className="rounded-xl border border-[#2E2219] bg-[#16100C] p-2.5 text-center"
                    >
                      <p className="text-[11px] font-bold" style={{ color: tier.color }}>
                        {tier.label}
                      </p>
                      <p className="font-mono-num text-lg font-extrabold text-[#FAF1E2] mt-0.5">
                        {tier.count}
                      </p>
                      <p className="text-[10px] text-[#958169] font-mono-num">{tier.minElo}+</p>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel className="p-4 space-y-3">
                <PanelTitle>Modes, Types &amp; Arènes</PanelTitle>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-[#16100C] border border-[#2E2219] p-2.5">
                    <p className="text-[#9A8670] text-[10px]">PvP Joueurs</p>
                    <p className="font-mono-num text-base font-extrabold text-[#4ADE80]">{stats.pvpBattles}</p>
                  </div>
                  <div className="rounded-xl bg-[#16100C] border border-[#2E2219] p-2.5">
                    <p className="text-[#9A8670] text-[10px]">Bots</p>
                    <p className="font-mono-num text-base font-extrabold text-[#E8B54A]">{stats.botBattles}</p>
                  </div>
                  <div className="rounded-xl bg-[#16100C] border border-[#2E2219] p-2.5">
                    <p className="text-[#9A8670] text-[10px]">Boss</p>
                    <p className="font-mono-num text-base font-extrabold text-[#C084FC]">{stats.bossBattles}</p>
                  </div>
                </div>
                <div className="space-y-1.5 pt-1">
                  {(Object.keys(ARENAS) as ArenaId[]).map((aid) => {
                    const cnt = stats.arenaCounts[aid] ?? 0;
                    const pct = battles.length > 0 ? Math.round((cnt / battles.length) * 100) : 0;
                    return (
                      <div key={aid} className="flex items-center justify-between text-xs">
                        <span className="text-[#C8B092]">{ARENAS[aid].name}</span>
                        <span className="font-mono-num text-[#E8B54A]">
                          {cnt} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </div>

            {/* Top 5 IP & Top 5 Wins */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Panel className="p-4 space-y-2.5">
                <PanelTitle>Top 5 Puissance (IP)</PanelTitle>
                {stats.topByIp.map((f, i) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#16100C] px-2.5 py-2 border border-[#2A1F18]"
                  >
                    <span className="font-bold text-[#FAF1E2] truncate">
                      <span className="text-[#E8B54A] mr-1.5">#{i + 1}</span>
                      {f.name} <span className="text-[#9A8670] font-normal">N.{f.level}</span>
                    </span>
                    <span className="font-mono-num font-extrabold text-[#38BDF8] shrink-0">
                      IP {f.powerRating}
                    </span>
                  </div>
                ))}
              </Panel>

              <Panel className="p-4 space-y-2.5">
                <PanelTitle>Top 5 Victoires</PanelTitle>
                {stats.topByWins.map((f, i) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#16100C] px-2.5 py-2 border border-[#2A1F18]"
                  >
                    <span className="font-bold text-[#FAF1E2] truncate">
                      <span className="text-[#E8B54A] mr-1.5">#{i + 1}</span>
                      {f.name} <span className="text-[#9A8670] font-normal">N.{f.level}</span>
                    </span>
                    <span className="font-mono-num font-extrabold text-[#4ADE80] shrink-0">
                      {f.wins}V / {f.losses}D
                    </span>
                  </div>
                ))}
              </Panel>
            </div>
          </div>
        )}

        {/* ================= TAB 3: LIVE BATTLES ================= */}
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
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#958169]" />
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

        {/* ================= TAB 4: PLAYERS & ACCOUNTS ================= */}
        {tab === 'players' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-[#140F0B] border border-[#33261D] p-1 gap-1">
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
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#958169]" />
                  <input
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    placeholder="Rechercher pseudo, email, UID…"
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] pl-8 pr-3 text-xs text-[#FAF1E2] focus:outline-none focus:border-[#E8B54A]"
                  />
                </div>
                {accounts.length > 0 && (
                  <Btn
                    kind="gold"
                    size="sm"
                    onClick={() => openCustomGift({ mode: 'all' })}
                  >
                    <Gift className="w-3.5 h-3.5" />
                    Cadeau à tous ({accounts.length})
                  </Btn>
                )}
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
                <p className="text-[11px] text-[#A8957D]">
                  ✦ Les cadeaux passent par la boîte temps réel : le joueur les reçoit instantanément en jeu (même s’il est connecté en ce moment) ou dès sa prochaine connexion.
                </p>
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
                          UID {acc.uid.slice(0, 12)}… · {acc.rosterCount} perso(s) · Niv. max {acc.maxLevel} · {acc.totalWins} V · {acc.gold.toLocaleString('fr-FR')} or · {acc.shards} éclats · {formatAgo(acc.updatedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCustomGift({ mode: 'single', acc })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#D94126] hover:bg-[#E84D31] text-[11px] font-extrabold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="w-3 h-3" />
                        Cadeau perso
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2E2219]">
                      <span className="text-[10px] font-bold uppercase text-[#9A8670] mr-1">
                        Envoi 1-clic :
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
                          void handleGrant(acc, { chestRarity: 'legendaire', chestCount: 1 }, '1 Coffre Légendaire')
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

        {/* ================= TAB 5: BROADCAST & LIVE EVENTS ================= */}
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

        {/* ================= TAB 6: GOD MODE SANDBOX ================= */}
        {tab === 'godmode' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* 1. Ressources & Montants personnalisés */}
            <Panel className="p-4 space-y-3">
              <PanelTitle>Ressources instantanées ({currentPlayer.name})</PanelTitle>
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
              </div>

              {/* Montant libre Or & Éclats */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#2E2219]">
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={customGold}
                    onChange={(e) => setCustomGold(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2 text-xs text-[#FAF1E2] font-mono-num"
                  />
                  <Btn
                    kind="gold"
                    size="sm"
                    onClick={() => {
                      onLocalGodAction({ type: 'gold', amount: customGold });
                      flash(`${customGold >= 0 ? '+' : ''}${customGold} Or appliqués.`);
                    }}
                  >
                    Or
                  </Btn>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={customShards}
                    onChange={(e) => setCustomShards(Number(e.target.value))}
                    className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2 text-xs text-[#FAF1E2] font-mono-num"
                  />
                  <Btn
                    kind="ghost"
                    size="sm"
                    onClick={() => {
                      onLocalGodAction({ type: 'shards', amount: customShards });
                      flash(`${customShards >= 0 ? '+' : ''}${customShards} Éclats appliqués.`);
                    }}
                  >
                    Écl.
                  </Btn>
                </div>
              </div>
            </Panel>

            {/* 2. Coffres instantanés & Test d'ouverture */}
            <Panel className="p-4 space-y-3">
              <PanelTitle>Coffres &amp; Ouverture directe</PanelTitle>
              <p className="text-xs text-[#A8957D]">
                Ouvre n’importe quel coffre immédiatement (pour tester l’animation &amp; le butin) ou ajoute-les en réserve.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CHEST_TIER_ORDER.map((r) => {
                  const t = CHEST_TIERS[r];
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onLocalGodAction({ type: 'open_chest_now', rarity: r })}
                      className="h-9 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 bg-[#16100C] hover:bg-[#241A14] cursor-pointer"
                      style={{ borderColor: `${t.hex}88`, color: t.glowHex }}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Ouvrir {t.shortName}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Btn
                  kind="primary"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'all_chests' });
                    flash('+1 coffre de chaque rareté + 1 coffre victoire ajoutés !');
                  }}
                >
                  <Gift className="w-4 h-4" /> +1 de chaque (×6)
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'reset_daily_chest' });
                    flash('Coffre quotidien 24h réinitialisé (prêt à ouvrir) !');
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset coffre 24h
                </Btn>
              </div>
            </Panel>

            {/* 3. Niveau, ELO & Changement de classe */}
            <Panel className="p-4 space-y-3">
              <PanelTitle>Niveau ({currentPlayer.level}), ELO &amp; Classe</PanelTitle>
              <div className="grid grid-cols-4 gap-1.5">
                {[currentPlayer.level + 1, 5, 12, 25, 40, 55, 65, 75].map((lv, i) => {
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
                      {i === 0 ? '+1 Niv.' : `N.${target}`}
                    </Btn>
                  );
                })}
              </div>

              {/* ELO libre */}
              <div className="flex items-center gap-2 pt-1 border-t border-[#2E2219]">
                <input
                  type="number"
                  min={600}
                  max={4500}
                  value={customElo}
                  onChange={(e) => setCustomElo(Number(e.target.value))}
                  className="w-28 h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-xs text-[#FAF1E2] font-mono-num"
                />
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'set_elo', elo: customElo });
                    flash(`ELO fixé à ${customElo} !`);
                  }}
                >
                  <Trophy className="w-3.5 h-3.5 text-[#FACC15]" /> Fixer ELO
                </Btn>
              </div>

              {/* Switch de classe à la volée */}
              <div className="pt-1 border-t border-[#2E2219] space-y-1.5">
                <span className="block text-[11px] font-bold text-[#9A8670]">
                  Changer de classe à la volée :
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CLASS_ORDER.map((cid) => {
                    const c = COMBAT_CLASSES[cid];
                    const active = getBruteCombatClass(currentPlayer).id === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          onLocalGodAction({ type: 'switch_class', classId: cid });
                          flash(`Classe basculée sur ${c.name} !`);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                          active
                            ? 'bg-[#2E2012] border-[#FACC15] text-[#FEF08A]'
                            : 'bg-[#140F0B] border-[#33261D] text-[#C8B092] hover:text-white'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Panel>

            {/* 4. Déblocages massifs & Boosts */}
            <Panel className="p-4 space-y-2.5">
              <PanelTitle>Déblocages &amp; Boosts rapides</PanelTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'boost_stats', hp: 50, statDelta: 5 });
                    flash('+50 PV et +5 dans toutes les stats !');
                  }}
                >
                  <Wand2 className="w-4 h-4 text-[#C084FC]" /> +50 PV &amp; +5 Stats
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'max_mastery' });
                    flash('Maîtrise portée au Rang 10 MAX !');
                  }}
                >
                  <Crown className="w-4 h-4 text-[#FACC15]" /> Maîtrise Rang 10
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'unlock_class_spells' });
                    flash('Tous les sorts de ta classe débloqués !');
                  }}
                >
                  <Sparkles className="w-4 h-4 text-[#C084FC]" /> Tous les sorts
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'unlock_class_weapons' });
                    flash('Toutes les armes de ta classe débloquées !');
                  }}
                >
                  <Swords className="w-4 h-4 text-[#F2876A]" /> Toutes les armes
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'unlock_pets_alpha' });
                    flash('Chien, Loup & Ours débloqués au Niv. 10 Alpha !');
                  }}
                >
                  <PawPrint className="w-4 h-4 text-[#4ADE80]" /> 3 familiers niveau 10
                </Btn>
                <Btn
                  kind="ghost"
                  size="sm"
                  onClick={() => {
                    onLocalGodAction({ type: 'fill_potions' });
                    flash('Sacoche remplie (×5 de chaque potion) !');
                  }}
                >
                  <FlaskConical className="w-4 h-4 text-[#38BDF8]" /> Potions ×5
                </Btn>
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

      {/* Custom Gift Modal (1 joueur ou TOUS les comptes!) */}
      {giftTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3"
          onClick={() => setGiftTarget(null)}
        >
          <form
            onSubmit={handleSendCustomGift}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-[#FACC15]/70 bg-[#1E1510] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-[#FEF08A] flex items-center gap-2">
                <Gift className="w-4 h-4" />
                {giftTarget.mode === 'all'
                  ? `Cadeau global (${accounts.length} comptes)`
                  : `Cadeau pour ${giftTarget.acc.activeName}`}
              </h3>
              <button
                type="button"
                onClick={() => setGiftTarget(null)}
                className="p-1 text-[#9A8670] hover:text-[#FAF1E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-bold text-[#FACC15] mb-1">Or</label>
                <input
                  type="number"
                  min={0}
                  value={giftGold}
                  onChange={(e) => setGiftGold(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-[#FAF1E2] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#7DD3FC] mb-1">Éclats d’Acier</label>
                <input
                  type="number"
                  min={0}
                  value={giftShards}
                  onChange={(e) => setGiftShards(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-[#FAF1E2] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#FB923C] mb-1">Fureur</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={giftFureur}
                  onChange={(e) => setGiftFureur(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-[#FAF1E2] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#4ADE80] mb-1">+ Niveaux</label>
                <input
                  type="number"
                  min={0}
                  max={74}
                  value={giftLevelDelta}
                  onChange={(e) => setGiftLevelDelta(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-[#FAF1E2] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold text-[#E8B54A] mb-1">Coffre</label>
                <select
                  value={giftChestRarity}
                  onChange={(e) => setGiftChestRarity(e.target.value as Rarity | '')}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2 text-[#FAF1E2]"
                >
                  <option value="">Aucun</option>
                  {CHEST_TIER_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {CHEST_TIERS[r].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#E8B54A] mb-1">Quantité coffres</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  disabled={!giftChestRarity}
                  value={giftChestCount}
                  onChange={(e) => setGiftChestCount(Math.max(1, Math.min(10, Number(e.target.value))))}
                  className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-2.5 text-[#FAF1E2] font-mono-num disabled:opacity-40"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-[#C8B092] mb-1">
                Message affiché au joueur (optionnel)
              </label>
              <input
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                maxLength={140}
                placeholder="Ex : Merci pour ton retour sur la bêta !"
                className="w-full h-9 rounded-lg bg-[#140F0B] border border-[#33261D] px-3 text-[#FAF1E2]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Btn kind="quiet" size="sm" type="button" onClick={() => setGiftTarget(null)}>
                Annuler
              </Btn>
              <Btn kind="gold" size="sm" type="submit" disabled={busyId !== null}>
                <Send className="w-3.5 h-3.5" />
                Envoyer en direct
              </Btn>
            </div>
          </form>
        </div>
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
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#E8B54A]/60 bg-[#1E1510] p-4 space-y-3.5"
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
    <p className="font-display text-xl sm:text-2xl font-extrabold font-mono-num truncate" style={{ color: accent }}>
      {value}
    </p>
    <p className="text-[11px] text-[#A8957D] leading-snug">{sub}</p>
  </div>
);
