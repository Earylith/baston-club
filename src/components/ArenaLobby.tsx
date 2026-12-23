import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  Crown,
  Eye,
  Flame,
  Gift,
  Globe,
  Lock,
  RefreshCw,
  Search,
  Share2,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { getRematchLockStatus } from '../game/antiFarm';
import { describeRecord } from '../game/describe';
import { ARENA_LIST, BOSSES, LEAGUES, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { computeFightRewards, computePowerRating, getBruteCombatClass, getPowerMatchupLabel, RARITY_META } from '../game/balance';
import {
  computeChampionSealBonuses,
  getChampionProfile,
  getHeroicBossLevel,
} from '../game/champions';
import { CHEST_TIERS } from '../game/dailyChest';
import { computeStreakGoldBonus } from '../game/quests';
import {
  computeEffectiveStats,
  createBossBrute,
  rollBossLoot,
  generateArenaOpponents,
  getBoardSeed,
  generateRivalBrute,
  getEquippedActiveSpells,
  getLeagueForLevel,
  MAX_EQUIPPED_SPELLS,
} from '../game/bruteGenerator';
import { soundEngine } from '../game/soundEngine';
import { ArenaId, BossDef, Brute, FureurState, SkillId, WeaponId } from '../game/types';
import { formatFureurCountdown, FUREUR_CONFIG, getMsUntilNextFureur } from '../game/fureur';
import {
  buildChallengeUrl,
  DEFAULT_ELO,
  DefenseLogEntry,
  fetchDefenseLog,
  fetchFighterById,
  fetchLeaderboard,
  fetchMatchmakingOpponents,
  getLadderTier,
  OnlineFighterRecord,
  publishBruteSnapshot,
  searchRealFightersByName,
  snapshotToBrute,
} from '../game/pvpService';
import { BrutePortraitSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FighterProfileModal } from './FighterProfileModal';
import { FureurBadge } from './FureurBadge';
import { Btn, PanelTitle, Screen, ScreenHeader, SpellGlyph, TabDef, Tabs } from './kit';

interface ArenaLobbyProps {
  player: Brute;
  selectedArena: ArenaId;
  initialTab?: 'rivals' | 'ladder' | 'defenses';
  fureur?: FureurState;
  /** noms des derniers adversaires, du plus récent au plus ancien : on évite de les reproposer */
  recentOpponents: readonly string[];
  nowTick?: number;
  onSelectArena: (arenaId: ArenaId) => void;
  onUpdatePlayer: (updated: Brute) => void;
  onChallenge: (opponent: Brute, arenaOverride?: ArenaId) => void;
}

/** Ce qu’une victoire rapporte contre un adversaire de ce niveau (bonus de série compris). */
function winPreview(player: Brute, opponentLevel: number) {
  const r = computeFightRewards(player.level, opponentLevel, true, player.streak);
  return { ...r, gold: r.gold + computeStreakGoldBonus(r.gold, player.streak + 1) };
}

/** La ligne des gains : rien, ou XP et or, avec l’écart en pourcentage quand il y en a un. */
const RewardLine: React.FC<{ xp: number; gold: number; mult: number }> = ({ xp, gold, mult }) => {
  if (mult <= 0) {
    return <p className="text-[11px] text-[#958169] leading-snug">Trop faible pour vous : ne rapporte plus rien</p>;
  }
  const pct = Math.round((mult - 1) * 100);
  return (
    <p className="text-[11px] text-[#A8957D] font-mono-num leading-snug">
      Victoire : <span className="text-[#E8B54A]">+{xp}&nbsp;XP · +{gold}&nbsp;or</span>
      {pct !== 0 && (
        <span className={pct > 0 ? 'text-[#4ADE80]' : 'text-[#F2876A]'}>
          &nbsp;· {`${pct > 0 ? '+' : '−'}${Math.abs(pct)}\u00A0%`}
        </span>
      )}
    </p>
  );
};

/** Repli natif (<details>) sans le triangle du navigateur. */
const SUMMARY_RESET = 'list-none [&::-webkit-details-marker]:hidden cursor-pointer select-none';

export const ArenaLobby: React.FC<ArenaLobbyProps> = ({
  player,
  selectedArena,
  initialTab = 'rivals',
  fureur,
  recentOpponents,
  nowTick = Date.now(),
  onSelectArena,
  onUpdatePlayer,
  onChallenge,
}) => {
  const [view, setView] = useState<'rivals' | 'ladder' | 'defenses' | 'champions' | 'name'>(initialTab);
  useEffect(() => {
    setView(initialTab);
  }, [initialTab]);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');
  const [searchResults, setSearchResults] = useState<OnlineFighterRecord[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchDone, setSearchDone] = useState(false);

  const playerPower = useMemo(() => computePowerRating(player), [player]);
  const playerElo = player.elo ?? DEFAULT_ELO;
  const playerTier = useMemo(() => getLadderTier(playerElo), [playerElo]);

  const fallbackOpponents = useMemo(
    () =>
      generateArenaOpponents(player.level, refreshNonce, getBoardSeed(player), recentOpponents).map((b) => ({
        ...b,
        onlineElo: b.elo,
        isRealPlayer: false,
      })),
    // les bots changent après chaque combat, pas quand on s'équipe
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player.id, player.level, player.wins, player.losses, refreshNonce, recentOpponents]
  );
  const [opponents, setOpponents] = useState<Brute[]>(fallbackOpponents);
  const [realPlayerCount, setRealPlayerCount] = useState(0);
  const [isOnline, setIsOnline] = useState(false);
  const [loadingMatchmaking, setLoadingMatchmaking] = useState(false);

  const [ladderEntries, setLadderEntries] = useState<OnlineFighterRecord[]>([]);
  const [playerRank, setPlayerRank] = useState<number | null>(null);
  const [loadingLadder, setLoadingLadder] = useState(false);

  const [defenses, setDefenses] = useState<DefenseLogEntry[]>([]);
  const [loadingDefenses, setLoadingDefenses] = useState(false);
  const [revengeBusyId, setRevengeBusyId] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [inviteHint, setInviteHint] = useState<string | null>(null);
  const [inspectedProfile, setInspectedProfile] = useState<{
    fighter: Brute;
    rank?: number | null;
    isSelf?: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingDefenses(true);
    void fetchDefenseLog(player.id, 20, refreshNonce).then((rows) => {
      if (cancelled) return;
      setDefenses(rows);
      setLoadingDefenses(false);
    });
    return () => {
      cancelled = true;
    };
  }, [player.id, refreshNonce]);

  const handleCopyChallengeLink = async () => {
    soundEngine.playClick();
    const url = buildChallengeUrl(player.id);
    // Copier immédiatement dans le geste utilisateur (indispensable sur mobile Safari/Chrome)
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2600);
    } catch {
      window.prompt('Partagez ce lien de défi à vos amis :', url);
    }
    const published = await publishBruteSnapshot(player);
    setInviteHint(
      published
        ? 'Lien de défi copié ! Envoyez-le à un ami sur Discord ou WhatsApp.'
        : 'Lien copié ! Connectez votre compte (bouton Compte) pour que votre ami puisse vous affronter en ligne.'
    );
    window.setTimeout(() => setInviteHint(null), 5000);
  };

  const handleRevenge = async (entry: DefenseLogEntry) => {
    soundEngine.playClick();
    setRevengeBusyId(entry.id);
    try {
      const fresh = await fetchFighterById(entry.attackerId);
      if (fresh) {
        onChallenge(snapshotToBrute(fresh));
      } else if (entry.attackerRecord) {
        onChallenge(snapshotToBrute(entry.attackerRecord));
      } else {
        onChallenge(generateRivalBrute(entry.attackerName, entry.attackerLevel, 0, entry.attackerClassId));
      }
    } finally {
      setRevengeBusyId(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingMatchmaking(true);
    setOpponents(fallbackOpponents);
    void fetchMatchmakingOpponents(player, refreshNonce, { recent: recentOpponents, reread: refreshNonce > 0 }).then((res) => {
      if (cancelled) return;
      setOpponents(res.opponents);
      setRealPlayerCount(res.realPlayerCount);
      setIsOnline(res.online);
      setLoadingMatchmaking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [player.id, player.level, playerElo, refreshNonce, fallbackOpponents]);

  // le classement n'est lu que si on l'ouvre : c'est la plus grosse lecture de l'arène
  const ladderOpen = view === 'ladder';
  useEffect(() => {
    if (!ladderOpen) return;
    let cancelled = false;
    setLoadingLadder(true);
    void fetchLeaderboard(player, 50, refreshNonce).then((res) => {
      if (cancelled) return;
      setLadderEntries(res.entries);
      setPlayerRank(res.playerRank);
      setIsOnline(res.online);
      setLoadingLadder(false);
    });
    return () => {
      cancelled = true;
    };
  }, [ladderOpen, player.id, player.level, playerElo, player.wins, player.losses, refreshNonce]);

  const currentLeague = useMemo(() => getLeagueForLevel(player.level), [player.level]);
  const nextLeague = useMemo(
    () => LEAGUES.find((l) => l.minLevel > player.level) ?? null,
    [player.level]
  );

  // Champions PvE : chaque boss a son profil (Sceau permanent, Phase 2, stuff iconique) + Mode Héroïque une fois vaincu !
  const championSeals = useMemo(() => computeChampionSealBonuses(player), [player]);
  const bossRows = useMemo(
    () =>
      BOSSES.map((boss) => {
        const defeated = player.defeatedBosses.includes(boss.id);
        const heroicDefeated = (player.defeatedHeroicBosses ?? []).includes(boss.id);
        const profile = getChampionProfile(boss.id);
        const heroicLevel = getHeroicBossLevel(boss, player.level);
        const bossBrute = defeated
          ? createBossBrute(boss, { heroicLevel })
          : createBossBrute(boss);
        const power = computePowerRating(bossBrute);
        return {
          boss,
          profile,
          bossBrute,
          power,
          matchup: getPowerMatchupLabel(playerPower, power),
          defeated,
          heroicDefeated,
          heroicLevel,
          loot: rollBossLoot(player, boss)?.label ?? null,
        };
      }),
    [playerPower, player]
  );
  const nextBossRow = bossRows.find((r) => !r.defeated) ?? null;
  const defeatedCount = bossRows.filter((r) => r.defeated).length;
  const heroicDefeatedCount = bossRows.filter((r) => r.heroicDefeated).length;

  const selectedArenaDef = ARENA_LIST.find((a) => a.id === selectedArena) ?? ARENA_LIST[0];
  const favoriteWeaponId = player.favoriteWeapon ?? player.weapons[0];
  const favoriteWeapon = favoriteWeaponId ? WEAPONS[favoriteWeaponId] : null;

  const handleRefresh = () => {
    soundEngine.playClick();
    setRefreshNonce((n) => n + 1);
  };

  const handleCustomChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customName.trim();
    if (cleaned.length < 2) {
      setCustomError('Entrez au moins 2 caractères pour chercher un vrai joueur.');
      return;
    }
    setCustomError('');
    setSearchLoading(true);
    setSearchDone(false);
    soundEngine.playClick();
    try {
      const { results } = await searchRealFightersByName(cleaned, player.id);
      setSearchResults(results);
      setSearchDone(true);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleChallengeBoss = (boss: BossDef, heroic = false) => {
    soundEngine.playClick();
    const target = heroic
      ? createBossBrute(boss, { heroicLevel: getHeroicBossLevel(boss, player.level) })
      : createBossBrute(boss);
    onChallenge(target, boss.arenaId);
  };

  const ownedActiveSpells = useMemo(
    () => player.skills.filter((sId) => SKILLS[sId]?.kind === 'active'),
    [player.skills]
  );
  const equippedSpells = useMemo(() => getEquippedActiveSpells(player), [player]);
  const playerClass = useMemo(() => getBruteCombatClass(player), [player]);

  const handleTogglePreBattleSpell = (skillId: SkillId) => {
    soundEngine.playClick();
    const isEquipped = equippedSpells.includes(skillId);
    let next: SkillId[];
    if (isEquipped) {
      next = equippedSpells.filter((id) => id !== skillId);
    } else if (equippedSpells.length < MAX_EQUIPPED_SPELLS) {
      next = [...equippedSpells, skillId];
    } else {
      next = [...equippedSpells.slice(1), skillId];
    }
    onUpdatePlayer({ ...player, equippedSpells: next });
  };

  const handleSelectFavoriteWeapon = (weaponId: WeaponId) => {
    soundEngine.playWhoosh(false);
    onUpdatePlayer({ ...player, favoriteWeapon: weaponId });
  };

  const MATCH_HEX: Record<string, string> = { Favorable: '#4ADE80', 'Équilibré': '#E8B54A', 'Défi': '#F2876A', Redoutable: '#F87171' };
  const canFight = !fureur || fureur.current >= FUREUR_CONFIG.fightCost;
  const nextFureurMs = fureur ? getMsUntilNextFureur(fureur, nowTick) : 0;
  const fightBtn = (
    label: string,
    onClick: () => void,
    aria: string,
    kind: 'primary' | 'gold' = 'primary',
    lockReason?: string
  ) => (
    <Btn
      kind={kind}
      size="sm"
      disabled={!canFight || Boolean(lockReason)}
      onClick={onClick}
      aria-label={aria}
      title={
        lockReason
          ? lockReason
          : canFight
          ? undefined
          : `Fureur épuisée · +1 dans ${formatFureurCountdown(nextFureurMs)}`
      }
      className="shrink-0"
    >
      {lockReason ? <Lock className="w-4 h-4 shrink-0" /> : <Swords className="w-4 h-4 shrink-0" />}
      {lockReason ? 'Battu 2 fois' : label}
    </Btn>
  );

  const prep = (
    <div className="space-y-5" data-testid="prebattle-loadout">
      <div className="space-y-2">
        <PanelTitle>Arène</PanelTitle>
        <div className="grid grid-cols-2 gap-2">
          {ARENA_LIST.map((arena) => {
            const sel = arena.id === selectedArena;
            return (
              <button
                key={arena.id}
                type="button"
                aria-pressed={sel}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectArena(arena.id);
                }}
                className={`relative rounded-lg overflow-hidden border text-left cursor-pointer ${sel ? 'border-[#F3E9D8]' : 'border-[#33261D] hover:border-[#5A4535]'}`}
              >
                <img src={arena.imageUrl} alt="" className="w-full h-14 object-cover" />
                <span className="block px-2 py-1.5 text-[11px] font-semibold text-[#F3E9D8] break-words leading-snug bg-[#18120E]">{arena.name}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#A8957D] leading-snug">
          <span className="text-[#E8B54A] font-semibold">{selectedArenaDef.effectName}</span> · {selectedArenaDef.effectDesc}
        </p>
      </div>

      <div className="space-y-2">
        <PanelTitle right={<span className="text-xs font-mono-num text-[#A8957D]">{equippedSpells.length}/{MAX_EQUIPPED_SPELLS}</span>}>
          {playerClass.id === 'arcaniste' ? 'Sorts emportés' : 'Techniques emportées'}
        </PanelTitle>
        {ownedActiveSpells.length === 0 ? (
          <p className="text-xs text-[#958169]">Aucun pour l’instant : la Boutique et les montées de niveau en donnent.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {ownedActiveSpells.map((sId) => {
              const s = SKILLS[sId];
              const on = equippedSpells.includes(sId);
              return (
                <button
                  key={sId}
                  type="button"
                  aria-pressed={on}
                  onClick={() => handleTogglePreBattleSpell(sId)}
                  className={`h-11 rounded-lg px-2 flex items-center gap-2.5 text-left border cursor-pointer ${
                    on ? 'bg-[#2A1F18] border-[#5A4535]' : 'border-transparent hover:bg-[#2A1F18]'
                  }`}
                >
                  <SpellGlyph skill={s} size={28} />
                  <span className={`flex-1 min-w-0 text-sm break-words leading-snug ${on ? 'text-[#F3E9D8] font-semibold' : 'text-[#A8957D]'}`}>{s.name}</span>
                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${on ? 'bg-[#E2553A] border-[#E2553A]' : 'border-[#5A4535]'}`}>
                    {on && <Check className="w-3.5 h-3.5 text-white" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <PanelTitle>Arme en main</PanelTitle>
        <div className="flex flex-wrap gap-1.5">
          {player.weapons.map((wId) => {
            const on = wId === favoriteWeaponId;
            return (
              <button
                key={wId}
                type="button"
                title={WEAPONS[wId].name}
                aria-pressed={on}
                onClick={() => handleSelectFavoriteWeapon(wId)}
                className={`w-11 h-11 rounded-lg flex items-center justify-center border cursor-pointer ${
                  on ? 'bg-[#2A1F18] border-[#F3E9D8]' : 'bg-[#18120E] border-[#33261D] hover:border-[#5A4535]'
                }`}
              >
                <WeaponIconSvg weaponId={wId} size={28} />
              </button>
            );
          })}
        </div>
        {favoriteWeapon && <p className="text-xs text-[#A8957D]">{favoriteWeapon.name}</p>}
      </div>
    </div>
  );

  const rivals = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1C1410] border border-[#33261D] px-3 py-1.5 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[#C8B092]">
          <Globe className={`w-3.5 h-3.5 ${isOnline ? 'text-[#4ADE80]' : 'text-[#A8957D]'}`} />
          {loadingMatchmaking
            ? 'Recherche d’adversaires…'
            : isOnline
            ? realPlayerCount > 0
              ? `En ligne · ${realPlayerCount}/${opponents.length} vrais joueurs`
              : 'En ligne · bots en attente d’autres joueurs de votre niveau'
            : 'Les autres joueurs sont injoignables pour le moment : des bots les remplacent'}
        </span>
        <span className="font-mono-num font-bold" style={{ color: playerTier.color }}>
          {playerTier.label} · {playerElo} ELO
        </span>
      </div>
      {opponents.map((rival) => {
        const eff = computeEffectiveStats(rival);
        const rp = computePowerRating(rival);
        const m = getPowerMatchupLabel(playerPower, rp);
        const gain = winPreview(player, rival.level);
        const rivalElo = rival.onlineElo ?? rival.elo ?? DEFAULT_ELO;
        return (
          <article key={rival.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-[#211813] border border-[#33261D]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setInspectedProfile({ fighter: rival });
              }}
              title={`Voir le profil et l’équipement de ${rival.name}`}
              className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 basis-[200px] text-left rounded-lg hover:bg-[#2A1F18]/60 -m-1 p-1 transition-colors cursor-pointer"
            >
              <BrutePortraitSvg appearance={rival.appearance} equippedGear={rival.equippedGear} size={46} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-[#F3E9D8] leading-snug break-words">{rival.name}</h3>
                  {rival.isRealPlayer ? (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#14532D] px-1.5 py-0.5 text-[10px] font-bold text-[#4ADE80] shrink-0">
                      <User className="w-2.5 h-2.5" />
                      Joueur
                    </span>
                  ) : (
                    <span className="rounded bg-[#2C211A] px-1.5 py-0.5 text-[10px] font-semibold text-[#9A8670] shrink-0">
                      Bot
                    </span>
                  )}
                  <span className="text-[11px] font-semibold shrink-0" style={{ color: MATCH_HEX[m.label] }}>
                    {m.label}
                  </span>
                </div>
                <p className="text-xs text-[#A8957D] leading-snug font-mono-num">
                  {getBruteCombatClass(rival).name}&nbsp;· niveau&nbsp;{rival.level}&nbsp;· IP&nbsp;{rp}&nbsp;· {rivalElo}&nbsp;ELO
                </p>
                <RewardLine xp={gain.xp} gold={gain.gold} mult={gain.mult} />
                <p className="hidden sm:block text-[11px] text-[#958169] font-mono-num break-words leading-snug">
                  {eff.hp} PV · Force {eff.strength} · Agilité {eff.agility} · Rapidité {eff.speed}
                </p>
              </div>
            </button>
            <div className="hidden md:flex items-center gap-1 shrink-0">
              {rival.weapons.slice(0, 3).map((wId) => (
                <span key={wId} title={WEAPONS[wId].name} className="w-8 h-8 rounded-md bg-[#18120E] flex items-center justify-center">
                  <WeaponIconSvg weaponId={wId} size={22} />
                </span>
              ))}
              {rival.pets.slice(0, 1).map((pId) => (
                <span key={pId} title={PETS[pId].name} className="w-8 h-8 rounded-md bg-[#18120E] flex items-center justify-center">
                  <PetIconSvg petId={pId} size={22} />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setInspectedProfile({ fighter: rival });
                }}
                aria-label={`Voir le profil de ${rival.name}`}
                title="Voir l’allure et l’équipement"
                className="h-9 w-9 rounded-lg border border-[#33261D] bg-[#18120E] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
              </button>
              {fightBtn(
                'Défier',
                () => {
                  soundEngine.playClick();
                  onChallenge(rival);
                },
                `Défier ${rival.name}`,
                'primary',
                getRematchLockStatus(player, rival).reason
              )}
            </div>
          </article>
        );
      })}
    </div>
  );

  const champions = (
    <div className="space-y-3" data-testid="arena-champions-pantheon">
      {/* En-tête Panthéon PvE & Sceaux Permanents actifs */}
      <div className="rounded-xl border border-[#E8B54A]/55 bg-gradient-to-br from-[#2B1D12] via-[#221710] to-[#1A120D] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Crown className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[#FAF1E2] leading-tight">
                Panthéon des Champions · Défis PvE d’Élite
              </h2>
              <p className="text-[11px] sm:text-xs text-[#D6C2A5] leading-relaxed">
                Les Champions sont de vrais boss PvE plus coriaces que les rivaux, chacun doté d’une{' '}
                <strong className="text-[#FDBA74]">Phase 2 Enragée à 50 % PV</strong>.
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#C8B092]">
                <span><strong className="text-[#FEF08A]">Sceaux permanents</strong> (actifs aussi contre les joueurs)</span>
                <span><strong className="text-[#7DD3FC]">Éclats et coffres en quantité</strong></span>
                <span><strong className="text-[#E9D5FF]">Mode Héroïque</strong> (champion à votre niveau +2)</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-xs font-extrabold">
            <span className="rounded-full bg-[#18120E] border border-[#E8B54A]/50 px-2.5 py-1 text-[#FACC15]">
              {defeatedCount}/{BOSSES.length} Sceaux
            </span>
            {heroicDefeatedCount > 0 && (
              <span className="rounded-full bg-[#241432] border border-[#C084FC]/55 px-2.5 py-1 text-[#E9D5FF]">
                {heroicDefeatedCount}/{BOSSES.length} Héroïques
              </span>
            )}
          </div>
        </div>

        {championSeals.activeSeals.length > 0 ? (
          <div className="pt-2 border-t border-[#3E2C1F]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#A8957D] mb-1.5">
              Vos Sceaux permanents actifs (PvE + PvP) :
            </p>
            <div className="flex flex-wrap gap-1.5">
              {championSeals.activeSeals.map((s) => (
                <span
                  key={s.bossId}
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold"
                  style={{
                    borderColor: `${s.color}66`,
                    backgroundColor: `${s.color}1A`,
                    color: s.color,
                  }}
                >
                  {s.name} · <span className="text-[#FAF1E2]">{s.desc}</span>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-[#9A8670] italic pt-1 border-t border-[#3E2C1F]">
            Terrassez votre premier Champion ci-dessous pour débloquer votre premier Sceau permanent !
          </p>
        )}
      </div>

      {/* Cartes des 9 Champions PvE */}
      <div className="space-y-2.5">
        {bossRows.map(({ boss, profile, bossBrute, power, matchup, defeated, heroicDefeated, heroicLevel, loot }) => {
          const isNext = nextBossRow?.boss.id === boss.id;
          const isHeroicMode = defeated;
          const accent = profile?.sealColor ?? '#E8B54A';
          const chestRarity = profile
            ? isHeroicMode
              ? heroicDefeated
                ? null
                : profile.heroicClearChest
              : profile.firstClearChest
            : null;
          const chestTier = chestRarity ? CHEST_TIERS[chestRarity] : null;
          const shardsReward = profile
            ? isHeroicMode
              ? heroicDefeated
                ? profile.heroicRepeatShards
                : profile.heroicClearShards
              : profile.firstClearShards
            : 25;
          const fureurReward = profile
            ? isHeroicMode
              ? heroicDefeated
                ? 0
                : profile.heroicClearFureur
              : profile.firstClearFureur
            : 2;
          const arenaName = ARENA_LIST.find((a) => a.id === boss.arenaId)?.name ?? 'Arène';
          const heroicWin = isHeroicMode ? winPreview(player, heroicLevel) : null;

          return (
            <article
              key={boss.id}
              data-testid={`champion-card-${boss.id}`}
              className={`rounded-2xl border p-3 sm:p-3.5 transition-colors space-y-2.5 ${
                isNext
                  ? 'bg-gradient-to-r from-[#2D2014] to-[#231912] border-[#FACC15]/75 shadow-lg shadow-[#FACC15]/10'
                  : isHeroicMode
                  ? 'bg-[#201622]/90 border-[#A855F7]/45'
                  : 'bg-[#211813] border-[#33261D]'
              }`}
              style={{ borderLeftWidth: 4, borderLeftColor: isHeroicMode ? '#C084FC' : accent }}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInspectedProfile({ fighter: bossBrute });
                  }}
                  title={`Inspecter le build de ${bossBrute.name}`}
                  className="shrink-0 cursor-pointer rounded-xl overflow-hidden border border-[#3E2C1F] hover:border-[#FACC15] transition-colors"
                >
                  <BrutePortraitSvg
                    appearance={bossBrute.appearance}
                    equippedGear={bossBrute.equippedGear}
                    size={54}
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-[#FAF1E2] leading-tight">
                      {boss.name}
                    </h3>
                    {isNext && (
                      <span className="rounded-full bg-[#FACC15] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#1A130F]">
                        Prochain défi
                      </span>
                    )}
                    {isHeroicMode && !heroicDefeated && (
                      <span className="rounded-full bg-[#7E22CE] border border-[#C084FC]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#F3E8FF]">
                        Héroïque disponible
                      </span>
                    )}
                    {heroicDefeated && (
                      <span className="rounded-full bg-[#14532D] border border-[#4ADE80]/50 px-2 py-0.5 text-[10px] font-extrabold text-[#86EFAC]">
                        Maîtrisé
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#C8B092] leading-snug mt-0.5">
                    {boss.title} · <span className="text-[#9A8670]">{arenaName}</span>
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num">
                    <span className="font-bold text-[#FAF1E2]">
                      {isHeroicMode ? `Niveau ${heroicLevel}` : `Niveau ${boss.level}`}
                    </span>
                    <span className="text-[#A8957D]">IP {power}</span>
                    <span className="font-extrabold" style={{ color: MATCH_HEX[matchup.label] }}>
                      {matchup.label}
                    </span>
                    <span className="text-[#9A8670]">{getBruteCombatClass(bossBrute).name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectedProfile({ fighter: bossBrute });
                    }}
                    title="Inspecter le build & les sorts du Champion"
                    aria-label={`Inspecter ${boss.name}`}
                    className="h-9 w-9 rounded-lg border border-[#3E2C1F] bg-[#18120E] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {fightBtn(
                    isHeroicMode ? 'Héroïque' : 'Défier',
                    () => handleChallengeBoss(boss, isHeroicMode),
                    `Défier le champion ${boss.name}${isHeroicMode ? ' en mode Héroïque' : ''}`,
                    isNext || (isHeroicMode && !heroicDefeated) ? 'gold' : 'primary'
                  )}
                </div>
              </div>

              {/* Histoire, Mécanique Phase 2 Enragée & Conseil tactique */}
              {profile && (
                <div className="rounded-lg bg-[#16100C] border border-[#35261B] px-2.5 py-2 space-y-1.5 text-[11px]">
                  <p className="text-[#C8B092] italic leading-snug">{profile.lore}</p>
                  <div className="flex items-start gap-1.5">
                    <Flame className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accent }} />
                    <p className="text-[#E6D5BE] leading-snug">
                      <strong className="text-[#FDBA74]">Phase 2 (≤ 50 % PV) · {profile.phase2Name} :</strong>{' '}
                      {profile.phase2Desc}
                    </p>
                  </div>
                  <p className="text-[#A8957D] leading-snug">
                    <strong className="text-[#7DD3FC]">Conseil :</strong> {profile.strategyTip}
                  </p>
                </div>
              )}

              {/* Récompenses exclusives PvE (Sceau Permanent + Éclats + Coffre + Fureur + Arme) */}
              {profile && (
                <div className="rounded-lg bg-[#19130F] border border-[#3B2B1E] px-2.5 py-2 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <span className="font-extrabold flex items-center gap-1" style={{ color: accent }}>
                      <Skull className="w-3.5 h-3.5 shrink-0" />
                      {isHeroicMode
                        ? heroicDefeated
                          ? `${profile.sealName} éveillé : ${profile.sealAwakenedDesc}`
                          : `Éveil Héroïque : ${profile.sealAwakenedDesc}`
                        : `Sceau permanent : ${profile.sealName} (${profile.sealDesc})`}
                    </span>
                    {defeated && !heroicDefeated && (
                      <span className="text-[10px] font-bold text-[#4ADE80]">Sceau actif</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num font-bold">
                    <span className="rounded bg-[#38BDF8]/15 border border-[#38BDF8]/35 px-1.5 py-0.5 text-[#7DD3FC]">
                      +{shardsReward} Éclats
                    </span>
                    {chestTier && (
                      <span
                        className="rounded border px-1.5 py-0.5 flex items-center gap-1"
                        style={{
                          borderColor: `${chestTier.hex}66`,
                          backgroundColor: `${chestTier.hex}1A`,
                          color: chestTier.glowHex,
                        }}
                      >
                        <Gift className="w-3 h-3" />
                        {chestTier.name}
                      </span>
                    )}
                    {fureurReward > 0 && (
                      <span className="rounded bg-[#F97316]/15 border border-[#F97316]/35 px-1.5 py-0.5 text-[#FDBA74] flex items-center gap-0.5">
                        <Zap className="w-3 h-3" />+{fureurReward} Fureur
                      </span>
                    )}
                    {!isHeroicMode ? (
                      <span className="rounded bg-[#E8B54A]/15 px-1.5 py-0.5 text-[#FACC15]">
                        +{boss.rewardXp} XP · +{boss.rewardGold} Or
                      </span>
                    ) : heroicWin ? (
                      <span className="rounded bg-[#E8B54A]/15 px-1.5 py-0.5 text-[#FACC15]">
                        +{heroicDefeated ? heroicWin.xp : Math.round(heroicWin.xp * 1.45)} XP · +{heroicDefeated ? heroicWin.gold : Math.round(heroicWin.gold * 1.35)} Or
                      </span>
                    ) : null}
                    {loot && (!defeated || !heroicDefeated) && (
                      <span className="rounded bg-[#2A1F18] border border-[#E8B54A]/35 px-1.5 py-0.5 text-[#FEF08A]">
                        {loot}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );

  const byName = (
    <div className="max-w-xl space-y-3" data-testid="arena-search-players">
      <form onSubmit={handleCustomChallenge} className="space-y-2.5">
        <p className="text-xs sm:text-sm text-[#A8957D]">
          Recherchez un <strong className="text-[#FAF1E2]">vrai joueur</strong> par son pseudo (le début suffit) ou collez un{' '}
          <strong className="text-[#FEF08A]">lien de défi (?defi=…)</strong>.
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#958169]" />
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Pseudo ou lien de défi (?defi=…)"
              maxLength={140}
              className="w-full h-10 rounded-lg bg-[#18120E] border border-[#33261D] pl-9 pr-3 text-sm text-[#F3E9D8] placeholder:text-[#958169] focus:outline-none focus:border-[#E8B54A]"
            />
          </div>
          <Btn kind="primary" type="submit" disabled={searchLoading}>
            {searchLoading ? 'Recherche…' : 'Chercher'}
          </Btn>
        </div>
        {customError && <p className="text-xs text-[#F87171]">{customError}</p>}
      </form>

      {searchDone && searchResults.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#3E2C1F] bg-[#1B130E] p-5 text-center space-y-1">
          <p className="font-display text-sm font-bold text-[#E6D5BE]">
            Aucun vrai joueur trouvé pour « {customName.trim()} »
          </p>
          <p className="text-xs text-[#9A8670]">
            Vérifiez l’orthographe ou assurez-vous que le joueur a connecté son compte au moins une fois.
          </p>
        </div>
      )}

      {searchResults.length > 0 && (
        <div className="space-y-2">
          {searchResults.map((entry) => {
            const tier = getLadderTier(entry.elo);
            const bruteTarget = snapshotToBrute(entry);
            return (
              <article
                key={entry.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2.5 rounded-xl bg-[#211813] border border-[#33261D]"
              >
                <BrutePortraitSvg
                  appearance={entry.snapshot.appearance}
                  equippedGear={entry.snapshot.equippedGear}
                  size={40}
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1 basis-[170px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#F3E9D8]">{entry.name}</span>
                    <span className="rounded bg-[#14532D] px-1.5 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                      Joueur
                    </span>
                    <span className="font-mono-num text-[11px] font-bold" style={{ color: tier.color }}>
                      {entry.elo} ELO
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8957D] font-mono-num">
                    {getBruteCombatClass({ originId: entry.originId }).name} · niveau&nbsp;{entry.level} · IP&nbsp;{entry.powerRating} · {describeRecord(entry.wins, entry.losses)}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectedProfile({ fighter: bruteTarget });
                    }}
                    title="Inspecter le build"
                    className="h-8 w-8 rounded-lg border border-[#33261D] bg-[#18120E] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  {fightBtn(
                    'Défier',
                    () => {
                      soundEngine.playClick();
                      onChallenge(bruteTarget);
                    },
                    `Défier ${entry.name}`,
                    'primary',
                    getRematchLockStatus(player, bruteTarget).reason
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  const ladder = (
    <div className="space-y-2.5" data-testid="arena-ladder">
      <div className="rounded-xl bg-[#261B14] border border-[#E8B54A]/45 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-6 h-6 shrink-0" style={{ color: playerTier.color }} />
          <div>
            <p className="font-display text-sm font-extrabold text-[#F3E9D8]">
              {player.name} ·{' '}
              <span style={{ color: playerTier.color }}>{playerTier.label}</span>
            </p>
            <p className="text-xs text-[#A8957D] font-mono-num">
              {playerRank ? `Rang #${playerRank}` : 'Classé'} · {playerElo} ELO · {describeRecord(player.wins, player.losses)}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#18120E] border border-[#33261D] px-2.5 py-1 text-[11px] text-[#C8B092]">
          <Globe className={`w-3.5 h-3.5 ${isOnline ? 'text-[#4ADE80]' : 'text-[#A8957D]'}`} />
          {isOnline ? 'Classement en ligne' : 'Classement injoignable pour le moment'}
        </span>
      </div>

      {loadingLadder && ladderEntries.length === 0 ? (
        <p className="text-sm text-[#A8957D] py-6 text-center">Chargement du classement…</p>
      ) : (
        <div className="space-y-1.5">
          {ladderEntries.map((entry, idx) => {
            const rank = idx + 1;
            const isSelf = entry.id === player.id;
            const tier = getLadderTier(entry.elo);
            const rankColor =
              rank === 1 ? '#FACC15' : rank === 2 ? '#CBD5E1' : rank === 3 ? '#F59E0B' : '#9A8670';
            return (
              <article
                key={entry.id}
                className={`flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 p-2.5 rounded-xl border ${
                  isSelf
                    ? 'bg-[#2C1F16] border-[#E8B54A]/70'
                    : 'bg-[#211813] border-[#33261D]'
                }`}
              >
                <span
                  className="w-7 text-center font-mono-num text-sm font-extrabold shrink-0"
                  style={{ color: rankColor }}
                >
                  #{rank}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInspectedProfile({
                      fighter: isSelf ? player : snapshotToBrute(entry),
                      rank,
                      isSelf,
                    });
                  }}
                  className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 basis-[180px] text-left cursor-pointer group"
                  title={`Inspecter le build de ${entry.name}`}
                >
                  <BrutePortraitSvg
                    appearance={entry.snapshot.appearance}
                    equippedGear={entry.snapshot.equippedGear}
                    size={38}
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <h3 className="text-sm font-semibold text-[#F3E9D8] group-hover:text-[#FEF08A] transition-colors leading-snug">
                        {entry.name}
                      </h3>
                      {isSelf ? (
                        <span className="rounded bg-[#E8B54A]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#E8B54A] shrink-0">
                          Vous
                        </span>
                      ) : entry.isRealPlayer ? (
                        <span className="rounded bg-[#14532D] px-1.5 py-0.5 text-[10px] font-bold text-[#4ADE80] shrink-0">
                          Joueur
                        </span>
                      ) : (
                        <span className="rounded bg-[#2C211A] px-1.5 py-0.5 text-[10px] font-semibold text-[#9A8670] shrink-0">
                          Bot
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#A8957D] font-mono-num leading-snug">
                      {getBruteCombatClass({ originId: entry.originId }).name} · niveau&nbsp;{entry.level} · IP&nbsp;{entry.powerRating} · {describeRecord(entry.wins, entry.losses)}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2 ml-auto shrink-0">
                  <div className="text-right">
                    <p className="font-mono-num text-sm font-extrabold" style={{ color: tier.color }}>
                      {entry.elo}
                    </p>
                    <p className="text-[10px] font-semibold text-[#9A8670]">{tier.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectedProfile({
                        fighter: isSelf ? player : snapshotToBrute(entry),
                        rank,
                        isSelf,
                      });
                    }}
                    aria-label={`Voir le profil de ${entry.name}`}
                    title="Inspecter le build"
                    className="h-8 w-8 rounded-lg border border-[#33261D] bg-[#18120E] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  {!isSelf &&
                    fightBtn(
                      'Défier',
                      () => {
                        soundEngine.playClick();
                        onChallenge(snapshotToBrute(entry));
                      },
                      `Défier ${entry.name} au classement`,
                      'primary',
                      getRematchLockStatus(player, snapshotToBrute(entry)).reason
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  const formatAgo = (ts: number) => {
    const mins = Math.max(1, Math.floor((Date.now() - ts) / 60000));
    if (mins < 60) return `Il y a ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Il y a ${hours} h`;
    return `Il y a ${Math.floor(hours / 24)} j`;
  };

  const defensesView = (
    <div className="space-y-2.5" data-testid="arena-defenses">
      <div className="rounded-xl bg-[#261B14] border border-[#3E2C1F] p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-sm font-extrabold text-[#F3E9D8]">
            Journal des Défenses PvP
          </p>
          <p className="text-xs text-[#A8957D]">
            Retrouvez les joueurs qui ont défié votre combattant pendant votre absence et prenez votre revanche !
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyChallengeLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8B54A]/50 bg-[#18120E] hover:bg-[#2A1D14] px-3 py-1.5 text-xs font-bold text-[#FEF08A] cursor-pointer"
        >
          {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#4ADE80]" /> : <Share2 className="w-3.5 h-3.5" />}
          {copiedInvite ? 'Lien copié !' : 'Défier un ami'}
        </button>
      </div>

      {loadingDefenses ? (
        <p className="text-sm text-[#A8957D] py-6 text-center">Chargement des défenses…</p>
      ) : defenses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#3E2C1F] bg-[#1B130E] p-6 text-center space-y-2">
          <Shield className="w-8 h-8 mx-auto text-[#958169]" />
          <p className="font-display text-sm font-bold text-[#E6D5BE]">
            Aucune attaque reçue pour le moment
          </p>
          <p className="text-xs text-[#9A8670] max-w-md mx-auto">
            Partagez votre lien « Défier un ami » sur Discord ou WhatsApp : chaque combat lancé contre votre combattant apparaîtra ici avec un bouton Revanche !
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {defenses.map((d) => {
            const cls = getBruteCombatClass({ originId: d.attackerClassId });
            return (
              <article
                key={d.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-[#211813] border border-[#33261D]"
              >
                {d.attackerRecord ? (
                  <BrutePortraitSvg
                    appearance={d.attackerRecord.snapshot.appearance}
                    equippedGear={d.attackerRecord.snapshot.equippedGear}
                    size={40}
                    className="shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#18120E] border border-[#33261D] flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-[#9A8670]" />
                  </div>
                )}

                <div className="min-w-0 flex-1 basis-[170px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#F3E9D8] leading-snug">{d.attackerName}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                        d.defenderWon
                          ? 'bg-[#14532D] text-[#4ADE80]'
                          : 'bg-[#7F1D1D] text-[#FCA5A5]'
                      }`}
                    >
                      {d.defenderWon ? 'Défense réussie' : 'Défaite'}
                    </span>
                    {d.damageDealtByAttacker > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-[#C9B59C]">
                        {d.damageDealtByAttacker} dégâts reçus
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A8957D] font-mono-num leading-snug mt-0.5">
                    {cls.name} · niveau {d.attackerLevel} · {d.attackerElo} ELO · {formatAgo(d.timestamp)}
                  </p>
                </div>

                <div className="flex items-center gap-2 ml-auto shrink-0">
                  {d.attackerRecord && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setInspectedProfile({ fighter: snapshotToBrute(d.attackerRecord!) });
                      }}
                      title="Inspecter l'attaquant"
                      className="h-8 w-8 rounded-lg border border-[#33261D] bg-[#18120E] hover:border-[#E8B54A] text-[#C8B092] hover:text-[#FEF08A] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {fightBtn(
                    revengeBusyId === d.id ? '…' : 'Revanche',
                    () => {
                      void handleRevenge(d);
                    },
                    `Prendre sa revanche contre ${d.attackerName}`,
                    d.defenderWon ? 'primary' : 'gold'
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  const tabs: TabDef<'rivals' | 'ladder' | 'defenses' | 'champions' | 'name'>[] = [
    { id: 'rivals', label: 'Rivaux' },
    { id: 'ladder', label: 'Classement' },
    { id: 'defenses', label: defenses.length > 0 ? `Défenses (${defenses.length})` : 'Défenses' },
    { id: 'champions', label: `Champions ${defeatedCount}/${BOSSES.length}` },
    { id: 'name', label: 'Par nom' },
  ];
  const current = view;

  return (
    <Screen testId="arena-view">
      <ScreenHeader
        title="Arène"
        subtitle={`${currentLeague.name}${nextLeague ? ` · ligue suivante au niveau ${nextLeague.minLevel}` : ''} · votre IP ${playerPower} · arène aléatoire`}
        right={
          <div className="flex items-center gap-2">
            {fureur && <FureurBadge fureur={fureur} now={nowTick} compact />}
            <Btn
              kind="ghost"
              size="sm"
              onClick={handleCopyChallengeLink}
              title="Copier votre lien de défi pour affronter un ami"
              data-testid="share-challenge-btn"
            >
              {copiedInvite ? <Check className="w-4 h-4 text-[#4ADE80]" /> : <Share2 className="w-4 h-4 text-[#E8B54A]" />}
              <span className="hidden sm:inline">{copiedInvite ? 'Lien copié !' : 'Défier un ami'}</span>
            </Btn>
            <Btn kind="ghost" size="sm" onClick={handleRefresh} title="Tirer six nouveaux rivaux">
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Nouveaux rivaux</span>
            </Btn>
          </div>
        }
      />
      {inviteHint && (
        <div
          role="status"
          className="rounded-xl bg-[#261B14] border border-[#E8B54A]/50 px-3.5 py-2 text-xs text-[#FEF08A] flex items-center justify-between gap-2"
        >
          <span>{inviteHint}</span>
          <button
            type="button"
            onClick={() => setInviteHint(null)}
            className="text-[#A8957D] hover:text-[#FAF1E2] font-bold cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {fureur && !canFight && (
        <div
          data-testid="fureur-empty-banner"
          className="rounded-xl bg-[#2B1612] border border-[#EF4444]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#FCA5A5] flex items-center justify-between gap-2"
        >
          <span>
            Fureur épuisée — recharge automatique toutes les 24 min (10 combats / 4h).
          </span>
          <span className="font-mono-num font-bold text-[#FEF08A] shrink-0">
            +1 dans {formatFureurCountdown(nextFureurMs)}
          </span>
        </div>
      )}
      <Tabs value={current} onChange={(v) => { soundEngine.playClick(); setView(v); }} tabs={tabs} />
      <div className="flex-1 min-h-0 flex gap-4">
        <div className="flex-1 min-h-0 min-w-0 lg:overflow-y-auto lg:pr-1 pb-2">
          {current === 'rivals' && rivals}
          {current === 'ladder' && ladder}
          {current === 'defenses' && defensesView}
          {current === 'champions' && champions}
          {current === 'name' && byName}
        </div>
      </div>

      {inspectedProfile && (
        <FighterProfileModal
          fighter={inspectedProfile.fighter}
          viewerBrute={player}
          rank={inspectedProfile.rank}
          isSelf={inspectedProfile.isSelf}
          hasFureur={canFight}
          lockReason={getRematchLockStatus(player, inspectedProfile.fighter).reason}
          onChallenge={(target) => {
            setInspectedProfile(null);
            soundEngine.playClick();
            onChallenge(target);
          }}
          onClose={() => setInspectedProfile(null)}
        />
      )}
    </Screen>
  );
};
