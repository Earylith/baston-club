import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Gift, Lock, Music, Play, RefreshCw, RotateCcw, Sparkles, Swords, Trophy, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { GEAR, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { getBruteCombatClass, getItemMinLevel, MAX_LEVEL, RARITY_META } from '../game/balance';
import {
  getArsenalRerollCost,
  getLevelBaseGrowth,
  getTrainingPoints,
  getXpForNextLevel,
  makeTrainingChoice,
  TRAIN_STATS,
} from '../game/bruteGenerator';
import { describeGearBonuses, qualityLabel, slotLabel } from '../game/describe';
import { CHEST_TIERS } from '../game/dailyChest';
import { getGearSetForItem } from '../game/gearSets';
import { soundEngine } from '../game/soundEngine';
import { findTalentNode } from '../game/talents';
import { getMasteryProgress, getMasteryRankFromXp, getMasteryXp } from '../game/weaponMastery';
import { getRematchLockStatus } from '../game/antiFarm';
import { getStatAffinity } from '../game/statAffinity';
import { scalingList } from '../game/attributes';
import { buildOf } from '../game/builds';
import { describeStatGain } from '../game/combatStats';
import { getShowStatHints, setShowStatHints } from '../game/uiPrefs';
import { tellFight } from '../game/fightStory';
import { Brute, CombatSummary, FureurState, LevelUpChoice, Rarity } from '../game/types';
import { formatFureurCountdown, FUREUR_CONFIG, getMsUntilNextFureur } from '../game/fureur';
import { PropertyLines, weaponBuildName } from './Affinity';
import { FightCurve } from './FightCurve';
import { GearIconSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { forgedProps, WeaponHit } from './ItemFacts';
import { SpellGlyph } from './kit';

interface PauseModalProps {
  muted: boolean;
  musicMuted: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onResume: () => void;
  onQuit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  musicMuted,
  onToggleMute,
  onToggleMusic,
  onResume,
  onQuit,
}) => {
  const toggleRow =
    'flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl bg-[#E8D2AC] px-4 text-left font-display text-sm font-bold text-[#241811] cursor-pointer';
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
    >
      <div className="parchment-panel w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl p-5 sm:p-6 text-center space-y-5">
        <div>
          <h2 id="pause-title" className="font-display text-2xl font-extrabold text-[#1E130D]">
            Combat en Pause
          </h2>
          <p className="text-sm text-[#5E4736] mt-1">
            Reprenez votre souffle avant le prochain échange.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2" role="group" aria-label="Son">
          <button type="button" role="switch" aria-checked={!muted} onClick={onToggleMute} className={toggleRow}>
            <span className="inline-flex items-center gap-2">
              {muted ? <VolumeX className="h-4 w-4 text-[#B91C1C]" /> : <Volume2 className="h-4 w-4" />}
              Son
            </span>
            <span className="text-xs font-extrabold">{muted ? 'Coupé' : 'Activé'}</span>
          </button>
          <button type="button" role="switch" aria-checked={!musicMuted} onClick={onToggleMusic} className={toggleRow}>
            <span className="inline-flex items-center gap-2">
              <Music className={`h-4 w-4 ${musicMuted ? 'text-[#8E7964]' : ''}`} />
              Musique
            </span>
            <span className="text-xs font-extrabold">{musicMuted ? 'Coupée' : 'Activée'}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="comic-btn min-h-[48px] w-full rounded-xl bg-[#D94126] text-[#FFF8EE] font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Reprendre</span>
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="comic-btn min-h-[46px] w-full rounded-xl bg-[#E8D2AC] text-[#241811] font-display text-sm font-bold cursor-pointer"
          >
            Quitter vers l’Arène
          </button>
        </div>
      </div>
    </div>
  );
};

interface ResultModalProps {
  player: Brute;
  opponent: Brute;
  summary: CombatSummary;
  fureur?: FureurState;
  nowTick?: number;
  requiresAccountToLevelUp?: boolean;
  /** niveaux gagnés et pas encore pris */
  pendingLevels?: number;
  /** adversaire suivant du combat rapide (null : recherche en cours) */
  quickOpponent?: Brute | null;
  onQuickNext?: () => void;
  onRematch: () => void;
  onBackToArena: () => void;
  onOpenLevelUp: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  player,
  opponent,
  summary,
  fureur,
  nowTick = Date.now(),
  requiresAccountToLevelUp = false,
  pendingLevels = 0,
  quickOpponent = null,
  onQuickNext,
  onRematch,
  onBackToArena,
  onOpenLevelUp,
}) => {
  const hasFureurForRematch = !fureur || fureur.current >= FUREUR_CONFIG.fightCost;
  const rematchLock = getRematchLockStatus(player, opponent);
  const canRematch = hasFureurForRematch && !rematchLock.locked;
  const rematchWait = fureur && !hasFureurForRematch ? formatFureurCountdown(getMsUntilNextFureur(fureur, nowTick)) : null;
  const won = summary.winner === 'left';
  const film = summary.film ?? [];
  const tale = tellFight(film, won, opponent.name, summary.totalTurns);
  // battu de peu, ou après avoir mené : la revanche passe au premier plan
  const soClose = !won && (tale.mood === 'narrow' || tale.mood === 'comeback');
  const isMaxLevel = player.level >= MAX_LEVEL;
  const xpNeeded = getXpForNextLevel(player.level);
  const canLevelUp = !isMaxLevel && player.xp >= xpNeeded;
  // Maîtrise : la jauge du joueur est déjà à jour quand la fenêtre s'ouvre.
  const masteryGain = summary.masteryXpGained ?? 0;
  const masteryXp = getMasteryXp(player);
  const mastery = getMasteryProgress(masteryXp);
  // Écart de niveau : on dit pourquoi les gains sont plus bas ou plus hauts que d’habitude.
  const gapMult = summary.levelGapMult;
  const gapNote =
    gapMult === undefined || gapMult === 1
      ? null
      : gapMult <= 0
      ? 'Adversaire 5 niveaux ou plus sous le vôtre : ni XP, ni or, ni maîtrise.'
      : gapMult < 1
      ? `Adversaire d’un niveau inférieur : gains −${Math.round((1 - gapMult) * 100)} %.`
      : `Adversaire d’un niveau supérieur : gains +${Math.round((gapMult - 1) * 100)} %.`;
  const masteryRankUp = mastery.rank > getMasteryRankFromXp(Math.max(0, masteryXp - masteryGain));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 sm:p-4"
    >
      <div className="parchment-panel relative w-full max-w-md max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden">
        {/* Bouton fermer toujours visible en haut à droite */}
        <button
          type="button"
          onClick={onBackToArena}
          aria-label="Fermer et retourner à l'arène"
          data-testid="result-close-btn"
          className="absolute right-3 top-3 z-10 h-10 w-10 rounded-xl bg-[#30241C] hover:bg-[#3D2E24] border border-[#4A382C] text-[#F3E9D8] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Corps scrollable sur mobile */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-5 pb-4 space-y-4">
          <div className="text-center pr-6 sm:pr-0">
            <div
              className={`mx-auto w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-[#1E130D] flex items-center justify-center mb-2.5 ${
                won ? 'bg-[#E6A229] text-[#1E130D]' : 'bg-[#3D2E26] text-[#F4E8D1]'
              }`}
            >
              {won ? <Trophy className="w-6 h-6 sm:w-7 sm:h-7" /> : <Award className="w-6 h-6 sm:w-7 sm:h-7" />}
            </div>
            <h2 id="result-title" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E130D]">
              {tale.title}
            </h2>
            <p data-testid="result-tale" className="text-xs sm:text-sm font-medium text-[#5E4736] mt-1 [text-wrap:balance]">
              {tale.line}
            </p>
          </div>

          <FightCurve film={film} me={player.name} foe={opponent.name} />

          {/* 4 Clean Tabular Stat Tiles (2x2 on small phones, 4 cols on sm+) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-[#EAD8B7] border border-[#2A1C14]/30 py-2 px-1.5">
              <p className="text-[11px] font-bold text-[#6E5440]">Dégâts</p>
              <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#1E130D] mt-0.5">
                {summary.playerDamageDealt}
              </p>
            </div>
            <div className="rounded-xl bg-[#EAD8B7] border border-[#2A1C14]/30 py-2 px-1.5">
              <p className="text-[11px] font-bold text-[#6E5440]">Critiques</p>
              <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#B9321A] mt-0.5">
                {summary.playerCrits}
              </p>
            </div>
            <div className="rounded-xl bg-[#EAD8B7] border border-[#2A1C14]/30 py-2 px-1.5">
              <p className="text-[11px] font-bold text-[#6E5440]">XP</p>
              <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#15803D] mt-0.5">
                +{summary.xpEarned}
              </p>
            </div>
            <div className="rounded-xl bg-[#EAD8B7] border border-[#2A1C14]/30 py-2 px-1.5">
              <p className="text-[11px] font-bold text-[#6E5440]">Or</p>
              <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#B45309] mt-0.5">
                +{summary.goldEarned}
              </p>
            </div>
          </div>

          {/* Détail tactique & Éclats d'Acier gagnés */}
          <div
            data-testid="result-tactical-breakdown"
            className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-[#4A3525]"
          >
            <span className="rounded-lg bg-[#30241C] border border-[#3A2C22] px-2 py-1 font-mono-num text-[#D9C7AC]">
              Subis : {summary.opponentDamageDealt}
            </span>
            <span className="rounded-lg bg-[#30241C] border border-[#3A2C22] px-2 py-1 font-mono-num text-[#D9C7AC]">
              Esquives : {summary.playerDodges}
            </span>
            {(summary.playerPerfectParries ?? 0) > 0 && (
              <span className="rounded-lg bg-[#3A2A10] border border-[#6B4C18] px-2 py-1 font-mono-num text-[#FFD36B]">
                Parades parfaites : {summary.playerPerfectParries}
              </span>
            )}
            {(summary.playerPostureBreaks ?? 0) > 0 && (
              <span className="rounded-lg bg-[#3A1512] border border-[#6E2A22] px-2 py-1 font-mono-num text-[#FCA5A5]">
                Postures brisées : {summary.playerPostureBreaks}
              </span>
            )}
            {won && (summary.bossShardsWon ? summary.bossShardsWon > 0 : (summary.levelGapMult ?? 1) > 0) && (
              <span className="rounded-lg bg-[#14263A] border border-[#24496B] px-2 py-1 font-mono-num text-[#7DD3FC]">
                +{summary.bossShardsWon ?? (opponent.bossId ? 18 : 5)} Éclats d’Acier
              </span>
            )}
            {summary.eloDelta !== undefined && (
              <span
                data-testid="result-elo-delta"
                className={`rounded-lg border px-2 py-1 font-mono-num ${
                  summary.eloDelta >= 0
                    ? 'bg-[#16291C] border-[#24502F] text-[#4ADE80]'
                    : 'bg-[#3A1512] border-[#6E2A22] text-[#FCA5A5]'
                }`}
              >
                {summary.eloDelta >= 0 ? `+${summary.eloDelta}` : `−${Math.abs(summary.eloDelta)}`} ELO
              </span>
            )}
          </div>

          {summary.streakBonusGold && summary.streakBonusGold > 0 ? (
            <p className="text-center text-xs font-extrabold text-[#15803D] font-mono-num">
              Dont +{summary.streakBonusGold} Or de Bonus de Série !
            </p>
          ) : null}

          {gapNote && (
            <p data-testid="result-gap" className="text-center text-xs font-semibold text-[#6E5440]">{gapNote}</p>
          )}

          {masteryGain > 0 && (
            <div data-testid="result-mastery">
              <div className="flex items-center justify-between text-xs font-bold text-[#4A3525] mb-1">
                <span>
                  Maîtrise · Rang {mastery.rank}
                  {masteryRankUp && <span className="ml-1.5 text-[#15803D]">Nouveau rang !</span>}
                </span>
                <span className="font-mono-num">
                  +{masteryGain} XP{mastery.isMax ? ' · rang maximal' : ` · ${mastery.xp} / ${mastery.nextThreshold}`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#DFC9A1] border border-[#2A1C14]/40 overflow-hidden">
                <div className="h-full bg-[#D94126] transition-all duration-500" style={{ width: `${mastery.pct}%` }} />
              </div>
            </div>
          )}

          {/* Boss PvE Exclusive Victory Callout (Sceau Permanent + Coffre + Fureur + Arme) */}
          {(summary.bossSealLabel || summary.bossLootLabel || summary.bossChestRarity) && (
            <div className="rounded-xl bg-[#241A15] border-2 border-[#E6A229] px-3.5 py-2.5 text-center space-y-1.5">
              <p className="text-[11px] font-extrabold text-[#FACC15] tracking-wide uppercase">
                {summary.bossHeroic ? 'Champion héroïque vaincu' : 'Champion vaincu'}
              </p>
              {summary.bossSealLabel && (
                <p className="font-display text-xs sm:text-sm font-extrabold text-[#4ADE80]">
                  {summary.bossSealLabel}
                </p>
              )}
              {summary.bossLootLabel && (
                <p className="font-display text-xs sm:text-sm font-extrabold text-[#FAF1E2]">
                  {summary.bossLootLabel}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5 text-[11px] font-mono-num font-bold">
                {summary.bossChestRarity && (
                  <span
                    className="rounded-md border px-2 py-0.5"
                    style={{
                      borderColor: `${CHEST_TIERS[summary.bossChestRarity].hex}88`,
                      color: CHEST_TIERS[summary.bossChestRarity].glowHex,
                    }}
                  >
                    {CHEST_TIERS[summary.bossChestRarity].name} ajouté en réserve
                  </span>
                )}
                {summary.bossFureurWon && summary.bossFureurWon > 0 ? (
                  <span className="rounded-md bg-[#F97316]/20 border border-[#F97316]/50 px-2 py-0.5 text-[#FDBA74]">
                    +{summary.bossFureurWon} Fureur offerte
                  </span>
                ) : null}
              </div>
            </div>
          )}

          {/* XP Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#4A3525] mb-1">
              <span>Niveau {player.level} / {MAX_LEVEL}</span>
              <span className="font-mono-num">
                {isMaxLevel
                  ? 'NIVEAU MAX'
                  : pendingLevels > 0
                  ? `${pendingLevels} niveau${pendingLevels > 1 ? 'x' : ''} à prendre`
                  : `${player.xp} / ${xpNeeded} XP`}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#DFC9A1] border border-[#2A1C14]/40 overflow-hidden">
              <div
                className="h-full bg-[#E6A229] transition-all duration-500"
                style={{
                  width: `${isMaxLevel ? 100 : Math.min(100, Math.round((player.xp / Math.max(1, xpNeeded)) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Pied de modale fixe : boutons TOUJOURS accessibles sur mobile ! */}
        <div className="shrink-0 border-t border-[#33261D] bg-[#1A130F] px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
          {canLevelUp && (
            <button
              type="button"
              data-testid="result-levelup-btn"
              onClick={onOpenLevelUp}
              className="comic-btn min-h-[46px] w-full rounded-xl bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] font-display text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>
                {requiresAccountToLevelUp
                  ? `Créer un compte (niveau ${player.level + 1})`
                  : pendingLevels > 1
                  ? `Prendre vos ${pendingLevels} niveaux`
                  : `Monter au Niveau ${player.level + 1} !`}
              </span>
            </button>
          )}
          {onQuickNext && (
            <button
              type="button"
              data-testid="result-quick-btn"
              disabled={!hasFureurForRematch || !quickOpponent}
              onClick={onQuickNext}
              className={`min-h-[52px] w-full rounded-xl font-display px-3 flex items-center justify-center gap-2.5 ${
                hasFureurForRematch && quickOpponent
                  ? 'comic-btn bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] cursor-pointer'
                  : 'bg-[#30241C] text-[#B7A48B] border border-[#3A2C22] cursor-not-allowed'
              }`}
            >
              <Zap className="w-5 h-5 shrink-0" />
              <span className="text-left leading-tight">
                <span className="block text-base font-extrabold">Combat rapide</span>
                <span className="block text-[11px] font-bold opacity-90">
                  {!hasFureurForRematch
                    ? `Plus de Fureur${rematchWait ? `, prochain point dans ${rematchWait}` : ''}`
                    : quickOpponent
                    ? `${quickOpponent.name}, ${getBruteCombatClass(quickOpponent).name} niveau ${quickOpponent.level}`
                    : 'Recherche d’un adversaire'}
                </span>
              </span>
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-start="true"
              disabled={!canRematch}
              onClick={onRematch}
              title={rematchLock.locked ? rematchLock.reason : undefined}
              className={`min-h-[46px] rounded-xl font-display text-sm font-extrabold flex items-center justify-center gap-1.5 px-2 ${
                canRematch
                  ? soClose
                    ? 'comic-btn bg-[#E6A229] hover:bg-[#F3B43D] text-[#1E130D] cursor-pointer'
                    : onQuickNext
                    ? 'comic-btn bg-[#3A2C22] hover:bg-[#4A382C] text-[#FAF1E2] cursor-pointer'
                    : 'comic-btn bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] cursor-pointer'
                  : 'bg-[#30241C] text-[#B7A48B] border border-[#3A2C22] cursor-not-allowed'
              }`}
            >
              {rematchLock.locked ? <Lock className="w-4 h-4 shrink-0" /> : <RotateCcw className="w-4 h-4 shrink-0" />}
              <span className="break-words leading-snug">
                {rematchLock.locked
                  ? 'Déjà battu 2 fois'
                  : rematchWait
                  ? `Fureur ${rematchWait}`
                  : 'Revanche'}
              </span>
            </button>
            <button
              type="button"
              onClick={onBackToArena}
              className="comic-btn min-h-[46px] rounded-xl bg-[#3A2C22] hover:bg-[#4A382C] text-[#FAF1E2] font-display text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>Arène</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LevelUpModalProps {
  brute: Brute;
  nextLevel: number;
  /** position dans la série quand plusieurs niveaux attendent */
  run?: { index: number; total: number };
  /** ferme la fenêtre : les niveaux restants attendent dans la Cellule */
  onLater?: () => void;
  choices: LevelUpChoice[];
  onPick: (choice: LevelUpChoice) => void;
  /** relance payante des cartes d'arsenal (une par niveau) */
  onReroll?: () => void;
}

const STAT_SHORT: Record<string, string> = {
  hp: 'PV',
  strength: 'Force',
  agility: 'Agilité',
  speed: 'Rapidité',
  intelligence: 'Intelligence',
};

const formatDeltas = (d: Partial<Record<string, number>>) =>
  Object.entries(d)
    .filter(([, v]) => v)
    .map(([k, v]) => `+${v} ${STAT_SHORT[k] ?? k}`)
    .join(' · ');

const RARITY_ORDER: Record<Rarity, number> = { commun: 0, peu_commun: 1, rare: 2, epique: 3, legendaire: 4 };

/** Une carte d'arsenal : posée face cachée, elle se retourne seule (ou d'un clic). */
const ArsenalCard: React.FC<{
  choice: LevelUpChoice;
  brute: Brute;
  revealed: boolean;
  onReveal: () => void;
  onPick: (choice: LevelUpChoice) => void;
}> = ({ choice, brute, revealed, onReveal, onPick }) => {
  const classId = getBruteCombatClass(brute).id;
  const rarity: Rarity = choice.rarity ?? 'commun';
  const meta = RARITY_META[rarity];
  const weapon = choice.weapon ? WEAPONS[choice.weapon] : null;
  const gear = choice.gear ? GEAR[choice.gear] : null;
  const skill = choice.skill ? SKILLS[choice.skill] : null;
  const pet = choice.pet ? PETS[choice.pet] : null;
  const isMysteryChest = Boolean(choice.bonusChestRarity);
  const isTreasure = Boolean(choice.bonusGold || choice.bonusFureur) && !weapon && !gear && !skill && !pet && !isMysteryChest;
  const kind = weapon
    ? choice.duplicate
      ? 'Arme améliorée'
      : 'Arme'
    : gear
      ? slotLabel(gear.slot, classId, gear)
      : pet
        ? 'Familier'
        : isMysteryChest
          ? 'Coffre Mystère'
          : isTreasure
            ? 'Trésor Surprise'
            : skill?.kind === 'active'
              ? classId === 'arcaniste'
                ? 'Sort'
                : 'Technique'
              : 'Passif';
  const quality = weapon ? qualityLabel(choice.quality ?? 0) : null;
  const itemLevel = weapon ? getItemMinLevel(weapon) : gear ? getItemMinLevel(gear) : 0;
  const set = gear ? getGearSetForItem(gear.id) : null;
  const gearBonusTier = choice.gearUpgradeBonus ?? 0;
  return (
    <div className="flip-card" data-testid="levelup-arsenal" data-revealed={revealed ? 'true' : 'false'}>
      <div className={`flip-inner ${revealed ? '' : 'is-hidden'}`}>
        <button
          type="button"
          tabIndex={revealed ? 0 : -1}
          aria-hidden={!revealed}
          disabled={!revealed}
          onClick={() => onPick(choice)}
          className="flip-face comic-btn relative w-full h-full text-left rounded-2xl bg-[#FAF1E2] hover:bg-[#FFFBF2] overflow-hidden flex flex-col cursor-pointer disabled:opacity-100"
        >
          <span
            className="flex items-center justify-between gap-2 px-3.5 py-1.5 text-[11px] font-extrabold text-[#1E130D] border-b-[2.5px] border-[#1E130D]"
            style={{ backgroundColor: meta.hex, color: '#1E130D' }}
          >
            <span className="tracking-wide">{meta.label}</span>
            <span>Arsenal · {kind}</span>
          </span>
          <span className="flex flex-col gap-2 p-3.5 flex-1">
            <span className="flex items-center gap-3">
              <span className="w-16 h-16 rounded-xl border border-[#3A2C22] bg-[#18120E] flex items-center justify-center shrink-0">
                {weapon && <WeaponIconSvg weaponId={weapon.id} size={54} />}
                {gear && <GearIconSvg slot={gear.slot} gearId={gear.id} size={54} />}
                {pet && <PetIconSvg petId={pet.id} size={50} />}
                {isMysteryChest && <Gift className="w-7 h-7 text-[#E8B54A]" />}
                {isTreasure && <Trophy className="w-7 h-7 text-[#E8B54A]" />}
                {skill && <SpellGlyph skill={skill} size={52} />}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-extrabold text-[#1E130D] leading-tight">{choice.title}</span>
                {weapon && <WeaponHit brute={brute} weaponId={weapon.id} quality={choice.quality ?? 0} />}
                {weapon && (
                  <span className="block text-xs text-[#C9B59C]">
                    Affinités : <strong className="text-[#E6D5BE]">{scalingList(weapon).map((a) => `${a.label} ${a.grade}`).join(', ')}</strong>
                    {weaponBuildName(weapon) ? ` (voie ${weaponBuildName(weapon)})` : ''}
                  </span>
                )}
                {pet && (
                  <span className="block font-mono-num text-xs font-bold text-[#7C2D12]">
                    {pet.hp} PV · {pet.minDmg}–{pet.maxDmg} dégâts
                  </span>
                )}
                {gear && set && <span className="block text-xs font-bold text-[#7C2D12]">{set.name}</span>}
                {isTreasure && (
                  <span className="block font-mono-num text-xs font-bold text-[#15803D]">
                    +{choice.bonusGold ?? 0} Or · +{choice.shards ?? 0} Éclats · +{choice.bonusFureur ?? 0} Fureur
                  </span>
                )}
                {isMysteryChest && (
                  <span className="block font-mono-num text-xs font-bold text-[#7C2D12]">
                    +1 Coffre en réserve{choice.shards ? ` · +${choice.shards} Éclats` : ''}
                  </span>
                )}
              </span>
            </span>

            {quality && (choice.quality ?? 0) !== 0 && (
              <span
                className="self-start rounded-md border border-[#1E130D] px-2 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: quality.isBad ? '#3F352E' : quality.color,
                  color: quality.isBad ? '#F5E6D3' : '#1E130D',
                }}
              >
                Qualité {quality.label} · {quality.bonus}
              </span>
            )}

            {gear && gearBonusTier > 0 && (
              <span className="self-start rounded-md border border-[#1E130D] bg-[#FACC15] px-2 py-0.5 text-[11px] font-extrabold text-[#1E130D]">
                {gearBonusTier >= 2 ? 'Déjà forgé +2' : 'Déjà forgé +1'}
              </span>
            )}

            {gear && (
              <span className="font-mono-num text-xs font-bold text-[#15803D] leading-relaxed">
                {describeGearBonuses(gear, gearBonusTier, classId).join(' · ')}
              </span>
            )}

            {(weapon || gear) && <PropertyLines props={weapon ? weapon.props : forgedProps(gear?.props, gearBonusTier)} />}

            <span className="text-xs text-[#5E4736] leading-relaxed">{choice.subtitle}</span>

            {choice.isFind && (
              <span className="mt-auto text-[11px] font-bold text-[#7C2D12]">
                Objet de niveau {itemLevel}, trouvé avant l’heure : il sert tout de suite.
              </span>
            )}
          </span>

          {(choice.isFind || choice.isJackpot) && revealed && (
            <span
              className="stamp-in absolute right-2.5 bottom-2.5 rounded-md border px-2 py-0.5 font-display text-xs font-extrabold bg-[#FAF1E2]"
              style={{
                borderColor: choice.isJackpot ? '#B45309' : '#B9321A',
                color: choice.isJackpot ? '#B45309' : '#B9321A',
              }}
            >
              {choice.isJackpot ? 'JACKPOT !' : 'TROUVAILLE'}
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={revealed ? -1 : 0}
          aria-hidden={revealed}
          aria-label="Carte d’arsenal face cachée : la retourner"
          onClick={onReveal}
          className="flip-face flip-back w-full rounded-2xl bg-[#241A15] border border-[#1E130D] flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          <span className="font-display text-4xl font-extrabold text-[#E6A229] leading-none">?</span>
          <span className="text-[11px] font-extrabold tracking-wide text-[#C8B092]">Arsenal</span>
        </button>
      </div>
    </div>
  );
};

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  brute,
  nextLevel,
  run,
  choices,
  onPick: onPickNow,
  onReroll,
  onLater,
}) => {
  // Les fenêtres s'enchaînent au même endroit : un double appui ne doit pas choisir aussi le niveau suivant.
  const openedAt = useRef(Date.now());
  const onPick = (choice: LevelUpChoice) => {
    if (Date.now() - openedAt.current < 450) return;
    onPickNow(choice);
  };
  const base = getLevelBaseGrowth(brute, nextLevel);
  const pts = getTrainingPoints(nextLevel);
  const voie = buildOf(getBruteCombatClass(brute).id, brute.build);
  /** chaque séance possible, avec ce qu'elle change vraiment sur la fiche de ce combattant */
  const trainings = useMemo(() => {
    const classId = getBruteCombatClass(brute).id;
    return TRAIN_STATS.map((s) => {
      const choice = makeTrainingChoice(nextLevel, s.stat, classId, brute.build);
      return { ...s, choice, aff: getStatAffinity(classId, s.stat, brute.build), gains: describeStatGain(brute, choice.statDeltas) };
    });
  }, [brute, nextLevel]);
  const others = choices.filter((c) => c.kind !== 'train');
  const talents = others.filter((c) => c.kind === 'talent');
  const arsenal = useMemo(() => choices.filter((c) => c.kind === 'arsenal'), [choices]);
  const arsenalKey = arsenal.map((c) => c.id).join('|');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [showStatHints, setShowStatHintsState] = useState<boolean>(() => getShowStatHints());
  const toggleStatHints = () => {
    soundEngine.playClick();
    setShowStatHintsState((prev) => {
      const next = !prev;
      setShowStatHints(next);
      return next;
    });
  };

  // Les cartes d'arsenal se retournent l'une après l'autre ; plus l'objet est rare, plus il se fait attendre.
  useEffect(() => {
    setRevealed({});
    const timers: number[] = [];
    let delay = 520;
    arsenal.forEach((c) => {
      const order = RARITY_ORDER[c.rarity ?? 'commun'];
      delay += 300 + order * 110;
      timers.push(
        window.setTimeout(() => {
          setRevealed((prev) => (prev[c.id] ? prev : { ...prev, [c.id]: true }));
          if (order >= 3 || c.isFind || (c.quality ?? 0) >= 2) soundEngine.playRelicPickup();
          else soundEngine.playCardFlip();
        }, delay)
      );
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arsenalKey]);

  const rerollCost = getArsenalRerollCost(brute);
  const rerollUsed = brute.rerollLevel === nextLevel;
  const rerollShort = Math.max(0, rerollCost - brute.gold);
  const cardBtn =
    'comic-btn text-left rounded-2xl bg-[#FAF1E2] hover:bg-[#FFFBF2] p-4 flex flex-col gap-2 cursor-pointer min-h-[44px]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="levelup-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 p-2.5 sm:p-4 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto"
    >
      <div className="parchment-panel w-full max-w-2xl rounded-2xl p-4 sm:p-6 space-y-4 my-auto lg:max-w-4xl">
        <div className="text-center">
          <p className="text-xs font-extrabold text-[#B9321A] tracking-wide">
            Niveau {nextLevel} / {MAX_LEVEL}
          </p>
          {run && run.total > 1 && (
            <p data-testid="levelup-run" className="mt-1.5 inline-flex items-center gap-2 rounded-full bg-[#241A15] px-3 py-1 text-xs font-extrabold text-[#FACC15]">
              Niveau {run.index} sur {run.total} à prendre
            </p>
          )}
          <h2 id="levelup-title" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E130D] mt-1">
            Un niveau, un choix
          </h2>
          <p className="text-xs sm:text-sm text-[#5E4736] mt-1">
            Acquis d’office :{' '}
            <span className="font-mono-num font-bold text-[#15803D]">
              {formatDeltas(base)} · +{FUREUR_CONFIG.levelUpBonus} Fureur
            </span>
          </p>
          <p className="mt-0.5 text-xs text-[#A8957D]">Les points et les talents se reprennent plus tard, à l’Atelier.</p>
        </div>

        {/* Entraînement : les 5 caractéristiques libres avec affinités de classe */}
        <section className="rounded-2xl bg-[#241A15] p-3.5 sm:p-4 text-[#FAF1E2] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold">Entraînement</h3>
              <span className="block text-xs text-[#C8B092] leading-snug">
                Voie {voie.name} : <strong className="text-[#4ADE80]">1 point de plus</strong> dans ses deux caractéristiques
              </span>
            </div>
            <button
              type="button"
              onClick={toggleStatHints}
              data-testid="toggle-levelup-stat-hints"
              className="rounded-full border border-[#4A3828] bg-[#18110D] hover:border-[#E8B54A] px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] cursor-pointer shrink-0"
            >
              {showStatHints ? 'Masquer les effets' : 'Afficher les effets'}
            </button>
          </div>
          <div className={`grid gap-2 ${showStatHints ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-5'}`}>
            {trainings.map((s) => {
              const { aff, choice: c } = s;
              const statGain = c.statDeltas[s.stat] ?? pts;
              const gain = s.stat === 'hp' ? `+${c.statDeltas.hp} PV` : `+${statGain}`;
              const now = brute.stats[s.stat];
              const after = now + (s.stat === 'hp' ? c.statDeltas.hp ?? 0 : statGain);
              return (
                <button
                  key={s.stat}
                  type="button"
                  data-testid={`levelup-train-${s.stat}`}
                  title={aff.buildTip}
                  onClick={() => onPick(c)}
                  className={`min-h-[64px] rounded-xl bg-[#2A1F18] hover:bg-[#33261D] text-[#F3E9D8] px-2.5 py-2 text-left flex cursor-pointer active:translate-y-[2px] transition-transform border-2 ${
                    showStatHints ? 'flex-row gap-2.5 sm:flex-col sm:gap-0' : 'flex-col'
                  } ${aff.tier === 'optimal' ? 'border-[#15803D]' : 'border-transparent'} ${
                    !showStatHints && s.stat === 'hp' ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  <span className={`flex flex-col ${showStatHints ? 'w-[92px] shrink-0 sm:w-auto' : ''}`}>
                    <span className="font-display text-sm font-extrabold leading-tight">{s.label}</span>
                    <span className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 font-mono-num text-[13px] font-bold text-[#4ADE80]">
                      {gain}
                      <span className="whitespace-nowrap text-[11px] font-semibold text-[#A8957D]">
                        {now} → {after}
                      </span>
                    </span>
                    <span className="mt-1 text-[11px] font-bold leading-tight" style={{ color: aff.color }}>
                      {aff.badge}
                    </span>
                  </span>
                  {showStatHints && (
                    <span className="min-w-0 flex-1 space-y-1 text-[11px] leading-snug text-[#C9B59C] sm:mt-1.5 sm:flex-none">
                      {s.gains.slice(0, 4).map((g) => (
                        <span key={g.key} className="block">
                          {g.label}{' '}
                          <span className="whitespace-nowrap font-mono-num">
                            {g.before} → <strong className="text-[#4ADE80]">{g.after}</strong>
                          </span>
                        </span>
                      ))}
                      <span className="block pt-0.5 text-[#A8957D]">{aff.buildTip}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {others.length > 0 && <p className="text-center text-[11px] font-bold text-[#8A6F55] tracking-wide">OU</p>}

        <div className={`grid grid-cols-1 gap-3 ${others.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {talents.map((choice) => {
            const found = choice.talentId ? findTalentNode(choice.talentId) : null;
            const color = found?.branch.accentColor ?? '#B9321A';
            return (
              <button key={choice.id} type="button" data-testid="levelup-talent" onClick={() => onPick(choice)} className={cardBtn}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold" style={{ color }}>
                    Talent · Palier {found?.node.tier} · {found?.branch.name}
                  </span>
                  <Sparkles className="w-4 h-4 shrink-0" style={{ color }} />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#1E130D] leading-tight">{choice.title}</h3>
                {found && <p className="font-mono-num text-xs font-bold text-[#7C2D12]">{found.node.effectLabel}</p>}
                <p className="text-xs text-[#5E4736] leading-relaxed">{choice.subtitle}</p>
                {talents.length > 1 && (
                  <p className="text-[11px] text-[#8A6F55] mt-auto">Un seul talent par palier. L’Atelier permet de l’échanger plus tard.</p>
                )}
              </button>
            );
          })}

          {arsenal.map((choice) => (
            <ArsenalCard
              key={choice.id}
              choice={choice}
              brute={brute}
              revealed={Boolean(revealed[choice.id])}
              onReveal={() => {
                soundEngine.playCardFlip();
                setRevealed((prev) => ({ ...prev, [choice.id]: true }));
              }}
              onPick={onPick}
            />
          ))}
        </div>

        {onReroll && arsenal.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl bg-[#EAD8B7] px-3.5 py-2.5">
            <p className="text-xs text-[#4A3525] leading-snug">
              {rerollUsed
                ? 'Relance déjà utilisée pour ce niveau.'
                : rerollShort > 0
                  ? `Relancer l’arsenal coûte ${rerollCost} or : il vous en manque ${rerollShort}.`
                  : 'L’arsenal ne vous plaît pas ? Une relance par niveau, de nouvelles cartes au hasard.'}
            </p>
            <button
              type="button"
              data-testid="levelup-reroll"
              disabled={rerollUsed || rerollShort > 0}
              onClick={onReroll}
              className="comic-btn shrink-0 min-h-[44px] px-4 rounded-xl bg-[#241A15] text-[#FAF1E2] font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="font-mono-num">Relancer · {rerollCost} or</span>
            </button>
          </div>
        )}

        {onLater && (
          <div className="text-center">
            <button
              type="button"
              data-testid="levelup-later"
              onClick={onLater}
              className="min-h-[40px] px-4 font-display text-sm font-bold text-[#5E4736] underline underline-offset-4 cursor-pointer"
            >
              Choisir plus tard, dans la Cellule
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
