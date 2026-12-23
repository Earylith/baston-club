import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Crown,
  Eye,
  Gift,
  RefreshCw,
  Share2,
  Sparkles,
  Swords,
  UserPlus,
  Users,
} from 'lucide-react';
import { getBruteCombatClass } from '../game/balance';
import {
  buildReferralUrl,
  countClaimableDojoRewards,
  DOJO_MILESTONES,
  DojoMilestone,
  fetchPadawans,
  getDojoRank,
  getMilestoneClaimKey,
  MAX_LEVEL_TO_JOIN_MASTER,
  MAX_REWARDED_PADAWANS,
  PADAWAN_WELCOME_BONUS,
  PadawanRecord,
  parseMasterIdFromInput,
} from '../game/dojoService';
import {
  fetchFighterById,
  OnlineFighterRecord,
  publishBruteSnapshot,
  snapshotToBrute,
} from '../game/pvpService';
import { soundEngine } from '../game/soundEngine';
import { Brute, FureurState } from '../game/types';
import { FUREUR_CONFIG } from '../game/fureur';
import { BrutePortraitSvg } from './BrutePortraitSvg';
import { FighterProfileModal } from './FighterProfileModal';
import { Btn, Screen, ScreenHeader } from './kit';

interface DojoViewProps {
  player: Brute;
  fureur: FureurState;
  pendingSponsor?: { id: string; name: string; level: number } | null;
  onDismissPendingSponsor?: () => void;
  onJoinMaster: (masterId: string, masterName: string) => void;
  onClaimMilestone: (padawanId: string, milestone: DojoMilestone) => void;
  onChallenge: (opponent: Brute) => void;
}

export const DojoView: React.FC<DojoViewProps> = ({
  player,
  fureur,
  pendingSponsor = null,
  onDismissPendingSponsor,
  onJoinMaster,
  onClaimMilestone,
  onChallenge,
}) => {
  const [padawans, setPadawans] = useState<PadawanRecord[]>([]);
  const [loadingPadawans, setLoadingPadawans] = useState(false);
  const [masterRecord, setMasterRecord] = useState<OnlineFighterRecord | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [inspectedFighter, setInspectedFighter] = useState<Brute | null>(null);

  const referralUrl = useMemo(() => buildReferralUrl(player.id), [player.id]);
  const claimedKeys = player.claimedDojoRewards ?? [];
  const claimedSet = useMemo(() => new Set(claimedKeys), [claimedKeys]);
  const dojoRank = useMemo(() => getDojoRank(padawans.length), [padawans.length]);
  const totalPadawanLevels = useMemo(
    () => padawans.reduce((sum, p) => sum + p.padawanLevel, 0),
    [padawans]
  );
  const claimableCount = useMemo(
    () => countClaimableDojoRewards(padawans, claimedKeys),
    [padawans, claimedKeys]
  );
  const canFight = fureur.current >= FUREUR_CONFIG.fightCost;

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    setLoadingPadawans(true);
    void fetchPadawans(player.id).then((list) => {
      if (cancelled) return;
      setPadawans(list);
      setLoadingPadawans(false);
    });
    return () => {
      cancelled = true;
    };
  }, [player.id, refreshNonce]);

  useEffect(() => {
    if (!player.masterId) {
      setMasterRecord(null);
      return;
    }
    let cancelled = false;
    void fetchFighterById(player.masterId).then((rec) => {
      if (!cancelled) setMasterRecord(rec);
    });
    return () => {
      cancelled = true;
    };
  }, [player.masterId, refreshNonce]);

  const handleCopyReferral = async () => {
    soundEngine.playClick();
    const published = await publishBruteSnapshot(player);
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedLink(true);
      setToast(
        published
          ? 'Lien de parrainage copié ! Partagez-le pour recruter des Padawans.'
          : 'Lien copié ! Pensez à connecter votre compte (bouton Compte) pour que vos amis puissent vous retrouver en ligne.'
      );
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      window.prompt('Copiez votre lien de parrainage Dojo :', referralUrl);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    const parsedId = parseMasterIdFromInput(joinInput);
    if (!parsedId) {
      setJoinError('Collez un lien de parrainage (?parrain=...) ou un code Maître valide.');
      return;
    }
    if (parsedId === player.id) {
      setJoinError('Vous ne pouvez pas être votre propre Maître !');
      return;
    }
    setJoinBusy(true);
    try {
      const rec = await fetchFighterById(parsedId);
      if (!rec) {
        setJoinError('Aucun Maître trouvé avec ce lien. Demandez-lui de se connecter une fois au jeu.');
        return;
      }
      soundEngine.playQuestClaim();
      onJoinMaster(rec.id, rec.name);
      setMasterRecord(rec);
      setJoinInput('');
      setToast(`Vous avez rejoint le Dojo de ${rec.name} ! +${PADAWAN_WELCOME_BONUS.gold} Or, +${PADAWAN_WELCOME_BONUS.fureur} Fureur & Coffre Rare reçus !`);
    } finally {
      setJoinBusy(false);
    }
  };

  const handleInspectById = async (fighterId: string) => {
    soundEngine.playClick();
    const rec = await fetchFighterById(fighterId);
    if (rec) {
      setInspectedFighter(snapshotToBrute(rec));
    } else {
      setToast('Profil du combattant pas encore synchronisé en ligne.');
    }
  };

  return (
    <Screen testId="dojo-view">
      <ScreenHeader
        title={`Dojo de ${player.name}`}
        subtitle={`${dojoRank.label} · ${padawans.length} Padawan${padawans.length > 1 ? 's' : ''} · ${totalPadawanLevels} niveaux cumulés`}
        right={
          <div className="flex items-center gap-2">
            <Btn
              kind="gold"
              size="sm"
              onClick={handleCopyReferral}
              data-testid="copy-referral-btn"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedLink ? 'Lien copié !' : 'Parrainer un ami'}</span>
            </Btn>
            <Btn
              kind="ghost"
              size="sm"
              onClick={() => {
                soundEngine.playClick();
                setRefreshNonce((n) => n + 1);
              }}
              title="Actualiser le Dojo"
            >
              <RefreshCw className="w-4 h-4" />
            </Btn>
          </div>
        }
      />

      {toast && (
        <div className="rounded-xl border border-[#4ADE80]/50 bg-[#14532D]/40 px-3.5 py-2 text-xs sm:text-sm font-bold text-[#86EFAC]">
          {toast}
        </div>
      )}

      {pendingSponsor && !player.masterId && player.level <= MAX_LEVEL_TO_JOIN_MASTER && (
        <div
          data-testid="dojo-pending-sponsor-card"
          className="rounded-2xl border-2 border-[#FACC15]/70 bg-gradient-to-r from-[#2D1F12] via-[#3A2714] to-[#2D1F12] p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0 flex-1 basis-[220px]">
            <p className="font-display text-sm sm:text-base font-extrabold text-[#FEF08A]">
              Invitation de Maître {pendingSponsor.name} (niveau {pendingSponsor.level}) !
            </p>
            <p className="text-xs text-[#E6D5BE]">
              Rejoignez son Dojo pour recevoir immédiatement <strong>+{PADAWAN_WELCOME_BONUS.gold} Or, +{PADAWAN_WELCOME_BONUS.fureur} Fureur et 1 Coffre Rare</strong> !
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Btn
              kind="gold"
              size="sm"
              onClick={() => {
                soundEngine.playQuestClaim();
                onJoinMaster(pendingSponsor.id, pendingSponsor.name);
                onDismissPendingSponsor?.();
                setToast(
                  `Vous avez rejoint le Dojo de ${pendingSponsor.name} ! +${PADAWAN_WELCOME_BONUS.gold} Or, +${PADAWAN_WELCOME_BONUS.fureur} Fureur & Coffre Rare reçus !`
                );
              }}
            >
              <UserPlus className="w-4 h-4" />
              Rejoindre son Dojo
            </Btn>
            {onDismissPendingSponsor && (
              <Btn kind="ghost" size="sm" onClick={onDismissPendingSponsor}>
                Ignorer
              </Btn>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 lg:overflow-y-auto space-y-4 pb-4">
        {/* Carte Parrainage & Prestige du Dojo */}
        <section className="rounded-2xl border border-[#E8B54A]/45 bg-gradient-to-br from-[#281C14] to-[#1B130E] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E8B54A]/40 bg-[#18110D] px-2.5 py-0.5 text-[11px] font-extrabold" style={{ color: dojoRank.color }}>
                <Crown className="w-3.5 h-3.5" />
                {dojoRank.label}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#FAF1E2]">
                Recrutez vos Padawans &amp; gagnez des récompenses
              </h2>
              <p className="text-xs sm:text-sm text-[#C8B092] leading-relaxed">
                Partagez votre lien de Dojo : chaque ami qui crée son combattant via votre lien démarre avec{' '}
                <strong className="text-[#FEF08A]">+{PADAWAN_WELCOME_BONUS.gold} Or, +{PADAWAN_WELCOME_BONUS.fureur} Fureur et 1 Coffre Rare</strong>,
                et vous débloquez des récompenses à chacun de ses paliers de niveau !
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#33261D] bg-[#16100C] px-3.5 py-2.5 shrink-0">
              <div className="text-center">
                <div className="font-mono-num text-lg font-extrabold text-[#FAF1E2]">{padawans.length}</div>
                <div className="text-[10px] font-bold text-[#9A8670]">Padawans</div>
              </div>
              <div className="h-8 w-px bg-[#33261D]" />
              <div className="text-center">
                <div className="font-mono-num text-lg font-extrabold text-[#FACC15]">{claimableCount}</div>
                <div className="text-[10px] font-bold text-[#9A8670]">À réclamer</div>
              </div>
            </div>
          </div>

          {/* Barre de lien copiable */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 min-w-0 rounded-xl border border-[#3E2C1F] bg-[#140F0B] px-3 py-2.5 font-mono-num text-xs text-[#E6D5BE] break-all select-all">
              {referralUrl}
            </div>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="comic-btn min-h-[42px] shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D94126] hover:bg-[#E84D31] px-4 font-display text-xs sm:text-sm font-extrabold text-[#FFF8EE] cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'Lien copié !' : 'Copier mon lien Dojo'}
            </button>
          </div>

          {/* Rappel des 4 paliers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DOJO_MILESTONES.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#33261D] bg-[#16100C] p-2.5 text-center space-y-0.5"
              >
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#E8B54A]">
                  {m.label} · niveau {m.minLevel}
                </div>
                <div className="text-xs font-bold text-[#FAF1E2]">
                  +{m.gold} or
                  {m.fureur > 0 ? ` · +${m.fureur} Fureur` : ''}
                  {m.shards > 0 ? ` · +${m.shards} éclats` : ''}
                </div>
                {m.chestRarity && (
                  <div className="text-[10px] font-semibold text-[#7DD3FC]">
                    +1 Coffre {m.chestRarity.replace('_', ' ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Section Mon Maître */}
        <section className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#E8B54A]" />
            <h3 className="font-display text-base font-extrabold text-[#FAF1E2]">
              Mon Maître de Dojo
            </h3>
          </div>

          {player.masterId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3E2C1F] bg-[#16100C] p-3">
              <div className="flex items-center gap-3 min-w-0">
                {masterRecord ? (
                  <BrutePortraitSvg
                    appearance={masterRecord.snapshot.appearance}
                    equippedGear={masterRecord.snapshot.equippedGear}
                    size={48}
                    className="shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-xl bg-[#241A14] border border-[#3E2C1F] flex items-center justify-center shrink-0">
                    <Crown className="w-6 h-6 text-[#E8B54A]" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-display text-sm sm:text-base font-extrabold text-[#FAF1E2] leading-tight">
                    Maître {masterRecord?.name ?? player.masterName ?? 'Inconnu'}
                  </div>
                  <p className="text-xs text-[#A8957D] font-mono-num leading-snug mt-0.5">
                    {masterRecord
                      ? `${getBruteCombatClass({ originId: masterRecord.originId }).name} · niveau ${masterRecord.level} · ${masterRecord.elo} ELO`
                      : 'Votre progression débloque automatiquement ses récompenses de Dojo !'}
                  </p>
                </div>
              </div>

              {masterRecord && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectedFighter(snapshotToBrute(masterRecord));
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#3E2C1F] bg-[#241A14] hover:border-[#E8B54A] px-3 text-xs font-bold text-[#E6D5BE] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspecter
                  </button>
                  <Btn
                    kind="primary"
                    size="sm"
                    disabled={!canFight}
                    onClick={() => {
                      soundEngine.playClick();
                      onChallenge(snapshotToBrute(masterRecord));
                    }}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Défier le Maître
                  </Btn>
                </div>
              )}
            </div>
          ) : player.level <= MAX_LEVEL_TO_JOIN_MASTER ? (
            <form onSubmit={handleJoinSubmit} className="space-y-2.5">
              <p className="text-xs text-[#C8B092]">
                Un ami joue déjà à Baston Club ? Collez son lien de parrainage (jusqu’au niveau {MAX_LEVEL_TO_JOIN_MASTER}) pour devenir son Padawan et recevoir{' '}
                <strong className="text-[#FEF08A]">+{PADAWAN_WELCOME_BONUS.gold} Or, +{PADAWAN_WELCOME_BONUS.fureur} Fureur et 1 Coffre Rare</strong> !
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  placeholder="Collez le lien ?parrain=... ou le code du Maître"
                  className="flex-1 min-h-[42px] rounded-xl border border-[#3E2C1F] bg-[#140F0B] px-3 text-xs sm:text-sm text-[#FAF1E2] placeholder:text-[#958169] focus:border-[#E8B54A] outline-none"
                />
                <Btn kind="gold" size="sm" type="submit" disabled={joinBusy}>
                  <UserPlus className="w-4 h-4" />
                  {joinBusy ? 'Recherche…' : 'Rejoindre le Dojo'}
                </Btn>
              </div>
              {joinError && <p className="text-xs font-bold text-[#F87171]">{joinError}</p>}
            </form>
          ) : (
            <p className="text-xs text-[#9A8670]">
              Vous êtes désormais un guerrier indépendant (niveau {player.level}). Recrutez vos propres Padawans ci-dessous !
            </p>
          )}
        </section>

        {/* Section Mes Padawans */}
        <section className="rounded-2xl border border-[#33261D] bg-[#211813] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#38BDF8]" />
              <h3 className="font-display text-base font-extrabold text-[#FAF1E2]">
                Mes Padawans ({padawans.length})
              </h3>
            </div>
            <span className="text-[11px] text-[#9A8670]">
              Récompenses actives jusqu’à {MAX_REWARDED_PADAWANS} Padawans
            </span>
          </div>

          {loadingPadawans ? (
            <p className="text-sm text-[#A8957D] py-6 text-center">Chargement du Dojo…</p>
          ) : padawans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#3E2C1F] bg-[#16100C] p-6 text-center space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-[#E8B54A]/70" />
              <p className="font-display text-sm font-bold text-[#E6D5BE]">
                Votre Dojo attend son premier Padawan
              </p>
              <p className="text-xs text-[#9A8670] max-w-md mx-auto">
                Envoyez votre lien de parrainage à un ami sur Discord ou WhatsApp : dès qu’il crée sa brute, il apparaît ici et vous gagnez des récompenses à chaque palier !
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {padawans.map((p, idx) => {
                const cls = getBruteCombatClass({ originId: p.padawanClassId });
                const withinRewardCap = idx < MAX_REWARDED_PADAWANS;
                return (
                  <article
                    key={p.padawanId}
                    className="rounded-xl border border-[#33261D] bg-[#16100C] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {p.padawanAppearance ? (
                          <BrutePortraitSvg
                            appearance={p.padawanAppearance}
                            equippedGear={p.padawanEquippedGear}
                            size={44}
                            className="shrink-0"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-lg bg-[#241A14] border border-[#3E2C1F] flex items-center justify-center shrink-0">
                            <Users className="w-5 h-5 text-[#9A8670]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="font-display text-sm font-extrabold text-[#FAF1E2] leading-snug break-words">
                              {p.padawanName}
                            </h4>
                            <span
                              className="rounded bg-[#241A14] px-1.5 py-0.5 text-[10px] font-bold shrink-0"
                              style={{ color: cls.auraColor }}
                            >
                              {cls.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A8957D] font-mono-num">
                            Niveau {p.padawanLevel} · {p.padawanElo} ELO · {p.padawanWins} V
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleInspectById(p.padawanId)}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#33261D] bg-[#211813] hover:border-[#E8B54A] px-2.5 text-[11px] font-bold text-[#E6D5BE] cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Voir / Défier
                      </button>
                    </div>

                    {/* Paliers de récompenses pour ce Padawan */}
                    {withinRewardCap && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {DOJO_MILESTONES.map((m) => {
                          const key = getMilestoneClaimKey(p.padawanId, m.id);
                          const claimed = claimedSet.has(key);
                          const unlocked = p.padawanLevel >= m.minLevel;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              disabled={!unlocked || claimed}
                              onClick={() => {
                                soundEngine.playQuestClaim();
                                onClaimMilestone(p.padawanId, m);
                                setToast(
                                  `Récompense ${m.label} (${p.padawanName}) réclamée : +${m.gold} Or${
                                    m.fureur > 0 ? `, +${m.fureur} Fureur` : ''
                                  }${m.shards > 0 ? `, +${m.shards} Éclats` : ''}${
                                    m.chestRarity ? ` & +1 Coffre` : ''
                                  } !`
                                );
                              }}
                              className={`rounded-lg border px-2 py-2 text-left transition-colors ${
                                claimed
                                  ? 'border-[#15803D]/40 bg-[#14532D]/25 text-[#86EFAC] cursor-default'
                                  : unlocked
                                  ? 'border-[#FACC15] bg-[#362614] hover:bg-[#4A3319] text-[#FEF08A] cursor-pointer animate-pulse'
                                  : 'border-[#2B2018] bg-[#1C140F] text-[#958169] cursor-not-allowed'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-extrabold">
                                <span>{m.label} (niveau {m.minLevel})</span>
                                {claimed ? (
                                  <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                                ) : unlocked ? (
                                  <Gift className="w-3.5 h-3.5 text-[#FACC15]" />
                                ) : null}
                              </div>
                              <div className="text-[10px] font-semibold mt-0.5 leading-tight">
                                {claimed
                                  ? 'Réclamé'
                                  : unlocked
                                  ? `Réclamer +${m.gold} Or`
                                  : `+${m.gold} Or${m.fureur ? ` · +${m.fureur}F` : ''}`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {inspectedFighter && (
        <FighterProfileModal
          fighter={inspectedFighter}
          viewerBrute={player}
          isSelf={inspectedFighter.id === player.id}
          hasFureur={canFight}
          onChallenge={(target) => {
            setInspectedFighter(null);
            soundEngine.playClick();
            onChallenge(target);
          }}
          onClose={() => setInspectedFighter(null)}
        />
      )}
    </Screen>
  );
};
