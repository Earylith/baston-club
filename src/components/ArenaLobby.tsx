import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  Crown,
  Globe,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import { ARENA_LIST, BOSSES, LEAGUES, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { computeFightRewards, computePowerRating, getBruteCombatClass, getPowerMatchupLabel, RARITY_META } from '../game/balance';
import { computeStreakGoldBonus } from '../game/quests';
import {
  computeEffectiveStats,
  createBossBrute,
  rollBossLoot,
  generateArenaOpponents,
  generateRivalBrute,
  getEquippedActiveSpells,
  getLeagueForLevel,
  MAX_EQUIPPED_SPELLS,
} from '../game/bruteGenerator';
import { soundEngine } from '../game/soundEngine';
import { ArenaId, BossDef, Brute, FureurState, SkillId, WeaponId } from '../game/types';
import { formatFureurCountdown, FUREUR_CONFIG, getMsUntilNextFureur } from '../game/fureur';
import {
  DEFAULT_ELO,
  fetchLeaderboard,
  fetchMatchmakingOpponents,
  getLadderTier,
  OnlineFighterRecord,
  snapshotToBrute,
} from '../game/pvpService';
import { BrutePortraitSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FureurBadge } from './FureurBadge';
import { Btn, PanelTitle, Screen, ScreenHeader, SpellGlyph, TabDef, Tabs, useIsDesktop } from './kit';

interface ArenaLobbyProps {
  player: Brute;
  selectedArena: ArenaId;
  fureur?: FureurState;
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
    return <p className="text-[11px] text-[#6B5A48] truncate">Trop faible pour vous : ne rapporte plus rien</p>;
  }
  const pct = Math.round((mult - 1) * 100);
  return (
    <p className="text-[11px] text-[#A8957D] font-mono-num truncate">
      Victoire : <span className="text-[#E8B54A]">+{xp} XP · +{gold} or</span>
      {pct !== 0 && (
        <span className={pct > 0 ? 'text-[#4ADE80]' : 'text-[#F2876A]'}>
          {' '}· {pct > 0 ? '+' : '−'}{Math.abs(pct)} %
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
  fureur,
  nowTick = Date.now(),
  onSelectArena,
  onUpdatePlayer,
  onChallenge,
}) => {
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');

  const playerPower = useMemo(() => computePowerRating(player), [player]);
  const playerElo = player.elo ?? DEFAULT_ELO;
  const playerTier = useMemo(() => getLadderTier(playerElo), [playerElo]);

  const fallbackOpponents = useMemo(
    () =>
      generateArenaOpponents(player.level, refreshNonce).map((b) => {
        const botElo = Math.max(850, Math.round(playerElo + (b.level - player.level) * 35));
        return { ...b, elo: botElo, onlineElo: botElo, isRealPlayer: false };
      }),
    [player.level, playerElo, refreshNonce]
  );
  const [opponents, setOpponents] = useState<Brute[]>(fallbackOpponents);
  const [realPlayerCount, setRealPlayerCount] = useState(0);
  const [isOnline, setIsOnline] = useState(false);
  const [loadingMatchmaking, setLoadingMatchmaking] = useState(false);

  const [ladderEntries, setLadderEntries] = useState<OnlineFighterRecord[]>([]);
  const [playerRank, setPlayerRank] = useState<number | null>(null);
  const [loadingLadder, setLoadingLadder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingMatchmaking(true);
    setOpponents(fallbackOpponents);
    void fetchMatchmakingOpponents(player, refreshNonce).then((res) => {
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

  useEffect(() => {
    let cancelled = false;
    setLoadingLadder(true);
    void fetchLeaderboard(player, 50).then((res) => {
      if (cancelled) return;
      setLadderEntries(res.entries);
      setPlayerRank(res.playerRank);
      setIsOnline(res.online);
      setLoadingLadder(false);
    });
    return () => {
      cancelled = true;
    };
  }, [player.id, player.level, playerElo, player.wins, player.losses, refreshNonce]);

  const currentLeague = useMemo(() => getLeagueForLevel(player.level), [player.level]);
  const nextLeague = useMemo(
    () => LEAGUES.find((l) => l.minLevel > player.level) ?? null,
    [player.level]
  );

  // Champions (BOSSES est trié par niveau) : le prochain est le premier non vaincu.
  const bossRows = useMemo(
    () =>
      BOSSES.map((boss) => {
        const bossBrute = createBossBrute(boss);
        const power = computePowerRating(bossBrute);
        return {
          boss,
          bossBrute,
          power,
          matchup: getPowerMatchupLabel(playerPower, power),
          defeated: player.defeatedBosses.includes(boss.id),
          loot: rollBossLoot(player, boss)?.label ?? null,
        };
      }),
    [playerPower, player]
  );
  const nextBossRow = bossRows.find((r) => !r.defeated) ?? null;
  const defeatedCount = bossRows.filter((r) => r.defeated).length;

  const selectedArenaDef = ARENA_LIST.find((a) => a.id === selectedArena) ?? ARENA_LIST[0];
  const favoriteWeaponId = player.favoriteWeapon ?? player.weapons[0];
  const favoriteWeapon = favoriteWeaponId ? WEAPONS[favoriteWeaponId] : null;

  const handleRefresh = () => {
    soundEngine.playClick();
    setRefreshNonce((n) => n + 1);
  };

  const handleCustomChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customName.trim();
    if (cleaned.length < 2) {
      setCustomError('Entrez au moins 2 caractères pour défier un rival.');
      return;
    }
    setCustomError('');
    soundEngine.playClick();
    const rival = generateRivalBrute(cleaned, player.level, 0);
    onChallenge(rival);
  };

  const handleChallengeBoss = (boss: BossDef) => {
    soundEngine.playClick();
    onChallenge(createBossBrute(boss), boss.arenaId);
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

  const [view, setView] = useState<'rivals' | 'ladder' | 'champions' | 'name' | 'prep'>('rivals');
  const desktop = useIsDesktop();
  const MATCH_HEX: Record<string, string> = { Favorable: '#4ADE80', 'Équilibré': '#E8B54A', 'Défi': '#F2876A', Redoutable: '#F87171' };
  const canFight = !fureur || fureur.current >= FUREUR_CONFIG.fightCost;
  const nextFureurMs = fureur ? getMsUntilNextFureur(fureur, nowTick) : 0;
  const fightBtn = (label: string, onClick: () => void, aria: string, kind: 'primary' | 'gold' = 'primary') => (
    <Btn
      kind={kind}
      size="sm"
      disabled={!canFight}
      onClick={onClick}
      aria-label={aria}
      title={canFight ? undefined : `Fureur épuisée · +1 dans ${formatFureurCountdown(nextFureurMs)}`}
      className="shrink-0"
    >
      <Swords className="w-4 h-4" />
      {label}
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
                <span className="block px-2 py-1.5 text-[11px] font-semibold text-[#F3E9D8] truncate bg-[#18120E]">{arena.name}</span>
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
          <p className="text-xs text-[#6B5A48]">Aucun pour l’instant : la Boutique et les montées de niveau en donnent.</p>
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
                  <span className={`flex-1 min-w-0 text-sm truncate ${on ? 'text-[#F3E9D8] font-semibold' : 'text-[#A8957D]'}`}>{s.name}</span>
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
            : 'Mode local · configurez Firebase (.env) pour affronter les vrais joueurs'}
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
          <article key={rival.id} className="flex items-center gap-3 p-2.5 sm:p-3 rounded-xl bg-[#211813] border border-[#33261D]">
            <BrutePortraitSvg appearance={rival.appearance} equippedGear={rival.equippedGear} size={48} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-[#F3E9D8] truncate">{rival.name}</h3>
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
              <p className="text-xs text-[#A8957D] truncate font-mono-num">
                {getBruteCombatClass(rival).name} · niv. {rival.level} · IP {rp} · {rivalElo} ELO
              </p>
              <RewardLine xp={gain.xp} gold={gain.gold} mult={gain.mult} />
              <p className="hidden sm:block text-[11px] text-[#6B5A48] font-mono-num truncate">
                {eff.hp} PV · {eff.strength} FOR · {eff.agility} AGI · {eff.speed} RAP
              </p>
            </div>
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
            {fightBtn('Défier', () => {
              soundEngine.playClick();
              onChallenge(rival);
            }, `Défier ${rival.name}`)}
          </article>
        );
      })}
    </div>
  );

  const champions = (
    <div className="space-y-2">
      {bossRows.map(({ boss, bossBrute, power, matchup, defeated, loot }) => {
        const isNext = nextBossRow?.boss.id === boss.id;
        return (
          <article
            key={boss.id}
            className={`flex items-center gap-3 p-2.5 sm:p-3 rounded-xl border ${
              isNext ? 'bg-[#2A1F18] border-[#E8B54A]/60' : 'bg-[#211813] border-[#33261D]'
            } ${defeated ? 'opacity-60' : ''}`}
          >
            <BrutePortraitSvg appearance={bossBrute.appearance} equippedGear={bossBrute.equippedGear} size={48} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-[#F3E9D8] truncate">{boss.name}</h3>
                {isNext && <span className="text-[10px] font-bold uppercase tracking-wide text-[#E8B54A] shrink-0">Prochain</span>}
                {defeated && <span className="text-[11px] font-semibold text-[#4ADE80] shrink-0">Vaincu</span>}
              </div>
              <p className="text-xs text-[#A8957D] truncate">
                niv. {boss.level} · IP {power} · <span style={{ color: MATCH_HEX[matchup.label] }}>{matchup.label}</span>
              </p>
              {defeated ? (
                <RewardLine {...winPreview(player, boss.level)} />
              ) : (
                <p className="text-[11px] text-[#A8957D] font-mono-num truncate">
                  Première victoire : <span className="text-[#E8B54A]">+{boss.rewardXp} XP · +{boss.rewardGold} or</span>
                </p>
              )}
              {loot && !defeated && <p className="text-[11px] text-[#E8B54A]/80 truncate">Butin : {loot}</p>}
            </div>
            {fightBtn(defeated ? 'Rejouer' : 'Défier', () => handleChallengeBoss(boss), `Défier le boss ${boss.name}`, isNext ? 'gold' : 'primary')}
          </article>
        );
      })}
    </div>
  );

  const byName = (
    <form onSubmit={handleCustomChallenge} className="max-w-lg space-y-3">
      <p className="text-sm text-[#A8957D]">Tapez un nom : il devient un rival de votre niveau, toujours le même pour un même nom.</p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B5A48]" />
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Spartacus, Ombre, Titan…"
            maxLength={24}
            className="w-full h-10 rounded-lg bg-[#18120E] border border-[#33261D] pl-9 pr-3 text-sm text-[#F3E9D8] placeholder:text-[#6B5A48] focus:outline-none focus:border-[#E8B54A]"
          />
        </div>
        <Btn kind="primary" type="submit" disabled={!canFight}>
          Défier
        </Btn>
      </div>
      {customError && <p className="text-xs text-[#F87171]">{customError}</p>}
    </form>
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
              {playerRank ? `Rang #${playerRank}` : 'Classé'} · {playerElo} ELO · {player.wins} V / {player.losses} D
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#18120E] border border-[#33261D] px-2.5 py-1 text-[11px] text-[#C8B092]">
          <Globe className={`w-3.5 h-3.5 ${isOnline ? 'text-[#4ADE80]' : 'text-[#A8957D]'}`} />
          {isOnline ? 'Ladder En ligne' : 'Ladder Local'}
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
                className={`flex items-center gap-2.5 sm:gap-3 p-2.5 rounded-xl border ${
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
                <BrutePortraitSvg
                  appearance={entry.snapshot.appearance}
                  equippedGear={entry.snapshot.equippedGear}
                  size={40}
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="text-sm font-semibold text-[#F3E9D8] truncate">{entry.name}</h3>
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
                  <p className="text-[11px] text-[#A8957D] font-mono-num truncate">
                    {getBruteCombatClass({ originId: entry.originId }).name} · niv. {entry.level} · IP {entry.powerRating} · {entry.wins}V/{entry.losses}D
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-num text-sm font-extrabold" style={{ color: tier.color }}>
                    {entry.elo}
                  </p>
                  <p className="text-[10px] font-semibold text-[#9A8670]">{tier.label}</p>
                </div>
                {!isSelf &&
                  fightBtn('Défier', () => {
                    soundEngine.playClick();
                    onChallenge(snapshotToBrute(entry));
                  }, `Défier ${entry.name} au classement`)}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  const tabs: TabDef<'rivals' | 'ladder' | 'champions' | 'name' | 'prep'>[] = [
    { id: 'rivals', label: desktop ? 'Rivaux du jour' : 'Rivaux' },
    { id: 'ladder', label: 'Classement' },
    { id: 'champions', label: `Champions ${defeatedCount}/${BOSSES.length}` },
    { id: 'name', label: 'Par nom' },
  ];
  if (!desktop) tabs.push({ id: 'prep', label: 'Préparer' });
  const current = !desktop || view !== 'prep' ? view : 'rivals';

  return (
    <Screen testId="arena-view">
      <ScreenHeader
        title="Arène"
        subtitle={`${currentLeague.name}${nextLeague ? ` · ligue suivante au niveau ${nextLeague.minLevel}` : ''} · votre IP ${playerPower}`}
        right={
          <div className="flex items-center gap-2">
            {fureur && <FureurBadge fureur={fureur} now={nowTick} compact />}
            <Btn kind="ghost" size="sm" onClick={handleRefresh} title="Tirer six nouveaux rivaux">
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Nouveaux rivaux</span>
            </Btn>
          </div>
        }
      />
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
        <div className="flex-1 min-w-0 min-h-0 lg:overflow-y-auto lg:pr-1 pb-2">
          {current === 'rivals' && rivals}
          {current === 'ladder' && ladder}
          {current === 'champions' && champions}
          {current === 'name' && byName}
          {current === 'prep' && prep}
        </div>
        {desktop && (
          <aside className="w-[320px] xl:w-[340px] shrink-0 min-h-0 overflow-y-auto rounded-xl bg-[#211813] border border-[#33261D] p-4">
            <h2 className="font-display text-base font-bold text-[#F3E9D8] mb-3">Préparation du duel</h2>
            {prep}
          </aside>
        )}
      </div>
    </Screen>
  );
};
