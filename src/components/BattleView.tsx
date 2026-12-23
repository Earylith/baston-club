import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  ChevronsRight,
  ChevronsUp,
  Crosshair,
  Droplet,
  FastForward,
  Flame,
  FlaskConical,
  FlaskRound,
  Gamepad2,
  Gem,
  Grid3x3,
  MicOff,
  Music,
  Pause,
  PawPrint,
  Pointer,
  RefreshCw,
  ScrollText,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  ShieldOff,
  SkipForward,
  Skull,
  Snowflake,
  Sparkles,
  Star,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { COMBAT_CLASSES, CombatClassDef, getBruteCombatClass } from '../game/balance';
import { STORY } from '../game/fightStory';
import { STANCE_GUIDE } from '../game/gameGuide';
import { ARENAS, CONSUMABLES, CONSUMABLE_LIST, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { BattleDirector, BattleHudSnapshot } from '../game/battleDirector';
import { soundEngine } from '../game/soundEngine';
import { fightTip, getLesson, TrainingSession } from '../game/training';
import { RESOURCE, RESOURCE_META, reservePower, resourceKindOf } from '../game/spells';
import {
  ArenaId,
  Brute,
  CombatMode,
  CombatStance,
  CombatSummary,
  ConsumableId,
  EnemyIntent,
  ManualAction,
  ResourceKind,
  StatusSnapshot,
  WeaponId,
} from '../game/types';
import { BrutePortraitSvg, FlaskIcon, WeaponIconSvg } from './BrutePortraitSvg';
import { useIsDesktop, useMedia } from './kit';
import { LessonPanel } from './Training';
import { AdaptiveQuality, ajusterToile } from '../game/renderQuality';

interface BattleViewProps {
  player: Brute;
  opponent: Brute;
  arenaId: ArenaId;
  battleSeed: number;
  paused: boolean;
  isFinished: boolean;
  muted: boolean;
  musicMuted: boolean;
  combatMode: CombatMode;
  speedMultiplier: 1 | 2 | 3;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleCombatMode: () => void;
  onToggleSpeed: () => void;
  onConsumeItem: (id: ConsumableId) => void;
  onBattleComplete: (summary: CombatSummary) => void;
  /** combat guidé, juste après la création : une consigne à la fois, un seul bouton allumé */
  training?: boolean;
  onSkipTraining?: () => void;
}

const EMPTY_STATUS: StatusSnapshot = {
  burnTurns: 0,
  bleedTurns: 0,
  poisonTurns: 0,
  frostTurns: 0,
  venomCoatTurns: 0,
  manaShieldHp: 0,
  classCharges: 0,
  classMaxCharges: 3,
  hunterMarks: 0,
  guardActive: false,
  stunned: false,
  netted: false,
  exposed: false,
  empowered: false,
  evading: false,
  vulnerable: false,
  aegis: false,
  resource: 0,
  resourceKind: 'energy',
};

const DEFAULT_INTENT: EnemyIntent = {
  kind: 'strike',
  label: 'Frappe',
  detail: 'Attaque standard',
};

type IconType = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

/** Une icône par sorte d’action ; la couleur dit le sens, le fond reste neutre. */
const ACTION_META: Record<ManualAction['kind'], { Icon: IconType; color: string }> = {
  attack: { Icon: Swords, color: '#FCA5A5' },
  heavy: { Icon: Zap, color: '#FDBA74' },
  guard: { Icon: Shield, color: '#93C5FD' },
  feint: { Icon: Wind, color: '#67E8F9' },
  swap_weapon: { Icon: RefreshCw, color: '#86EFAC' },
  spell: { Icon: Sparkles, color: '#D8B4FE' },
  class_special: { Icon: Flame, color: '#FDE68A' },
  furie: { Icon: Flame, color: '#FDBA74' },
  grab_relic: { Icon: Gem, color: '#FDE68A' },
  use_item: { Icon: FlaskConical, color: '#86EFAC' },
};

const INTENT_META: Record<EnemyIntent['kind'], { Icon: IconType; color: string }> = {
  strike: { Icon: Swords, color: '#FDE68A' },
  heavy: { Icon: Zap, color: '#FCA5A5' },
  guard: { Icon: Shield, color: '#93C5FD' },
  spell: { Icon: Sparkles, color: '#D8B4FE' },
};

const STANCES = STANCE_GUIDE;

/** État en cours : une icône et ses tours restants ; le mot s'ajoute quand il y a la place, et se lit toujours au survol. */
type StatusChip = { label: string; Icon: IconType; color: string; turns?: number; note?: string };

function renderStatusSummary(s: StatusSnapshot): StatusChip[] {
  const items: StatusChip[] = [];
  const add = (label: string, Icon: IconType, color: string, turns?: number, note?: string) => items.push({ label, Icon, color, turns, note });
  if (s.stunned) add('Étourdi', Star, '#FACC15');
  if (s.aegis) add('Égide', ShieldCheck, '#FDE68A');
  else if (s.guardActive) add('Garde', Shield, '#FDE047');
  if (s.evading) add('Esquive+', Wind, '#67E8F9');
  if (s.empowered) add('Affûté +35 %', ChevronsUp, '#FACC15');
  if (s.venomCoatTurns > 0) add('Venin', FlaskRound, '#4ADE80', s.venomCoatTurns);
  if (s.unstoppable) add('Inarrêtable', ChevronsRight, '#FDE68A');
  if (s.exposed) add('Exposé', ShieldOff, '#22D3EE');
  if (s.vulnerable) add('Vulnérable', ShieldAlert, '#FCA5A5');
  if (s.burnTurns > 0) add('Brûlure', Flame, '#FB923C', s.burnTurns, 'soins réduits de moitié');
  if (s.bleedTurns > 0) add('Saignement', Droplet, '#F87171', s.bleedTurns);
  if (s.poisonTurns > 0) add('Poison', Skull, '#4ADE80', s.poisonTurns);
  if (s.frostTurns > 0) add('Givre', Snowflake, '#7DD3FC', s.frostTurns);
  if (s.netted) add('Piégé', Grid3x3, '#7DD3FC');
  if (s.silenced) add('Silence', MicOff, '#A5B4FC');
  if (s.marked) add('Marqué', Crosshair, '#FCA5A5');
  return items;
}

/** Texte sombre ou clair selon la couleur de fond, pour rester lisible. */
function readableTextOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  // contraste réel du blanc sur cette couleur ; en dessous de 3,6, l'encre se lit mieux
  const f = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  return 1.05 / (lum + 0.05) >= 3.6 ? '#FFFFFF' : '#1E130D';
}

/** Couleur de classe éclaircie si elle est trop sombre pour un fond noir. */
function accentOnDark(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  if (lum >= 0.4) return hex;
  const mix = c.map((v) => Math.round(v + (255 - v) * 0.4));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

/** Jauge sur une ligne : intitulé (une icône sur téléphone), barre, valeur. */
const Gauge: React.FC<{
  label: string;
  Icon?: IconType;
  value: number;
  max: number;
  color: string;
  valueColor?: string;
  mirrored: boolean;
  title: string;
  valueText: string;
  /** effet du niveau de la jauge, écrit après la valeur : « +14 % » */
  note?: string;
  className?: string;
  testId?: string;
}> = ({ label, Icon, value, max, color, valueColor, mirrored, title, valueText, note, className = '', testId }) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      title={title}
      data-testid={testId}
      className={`flex min-w-0 items-center gap-1.5 text-[10px] font-bold leading-none sm:text-[11px] ${mirrored ? 'flex-row-reverse' : ''} ${className}`}
    >
      <span className="shrink-0 text-[#C8B092]">
        {Icon && <Icon className="h-2.5 w-2.5 sm:hidden short:block" style={{ color }} />}
        <span className={Icon ? 'hidden sm:inline short:hidden' : ''}>{label}</span>
      </span>
      <span className={`flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#0F0A07] ${mirrored ? 'justify-end' : ''}`}>
        <span className="h-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: color }} />
      </span>
      <span className="shrink-0 font-mono-num" style={{ color: valueColor ?? '#F3E9D8' }}>
        {valueText}
        {note && <span className="text-[#A8957D]"> {note}</span>}
      </span>
    </div>
  );
};

/** « +14 % » : ce que la réserve ajoute ou retire aux sorts et techniques lancés maintenant. */
function reserveNote(resource: number): string {
  const v = Math.round((reservePower(resource) - 1) * 100);
  return `${v < 0 ? '−' : '+'}${Math.abs(v)} %`;
}

interface FighterHudProps {
  side: 'left' | 'right';
  brute: Brute;
  classDef: CombatClassDef;
  hp: number;
  maxHp: number;
  manaShield: number;
  rage: number;
  posture: number;
  maxPosture: number;
  charges: number;
  maxCharges: number;
  resource: number;
  resourceKind: ResourceKind;
  weaponId: WeaponId | null;
  petHp: number;
  petMaxHp: number;
  statuses: StatusChip[];
  /** place pour écrire les états en toutes lettres et nommer l'arme */
  roomy: boolean;
  /** combat guidé : ni Furie ni Posture, on ne montre que ce que la leçon explique */
  simple?: boolean;
  children?: React.ReactNode;
}

const CHIP = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md sm:h-5 sm:bg-[#140D09]/85 sm:px-1.5';

/** Bandeau d’un combattant : vie, ressource, Furie et Posture ; dessous, sur une ligne, charges, arme, familier et états. */
const FighterHud: React.FC<FighterHudProps> = (p) => {
  const right = p.side === 'right';
  const anchor = right ? 'right-0' : 'left-0';
  const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
  const shieldPct = Math.min(100, Math.round((p.manaShield / Math.max(1, p.maxHp)) * 100));
  // il ne tient plus qu'à un fil : sa barre bat, comme le cœur qu'on entend
  const brink = hpPct > 0 && hpPct <= STORY.brink;
  const rageFull = p.rage >= 100;
  const upgrade = p.weaponId ? p.brute.weaponUpgrades?.[p.weaponId] ?? 0 : 0;
  const res = RESOURCE_META[p.resourceKind];
  // Ce qui ne tient pas sur la ligne se résume en « +2 » : rien n'est coupé au milieu d'un mot.
  const max = p.roomy ? 6 : p.petMaxHp > 0 ? 3 : 4;
  const shown = p.statuses.length > max ? p.statuses.slice(0, max - 1) : p.statuses;
  const hidden = p.statuses.slice(shown.length);
  const words = p.roomy && p.statuses.length <= (p.children ? 1 : 3);
  return (
    <div className="min-w-0">
      <div
        data-hud-panel
        className={`flex items-center gap-2 px-1 sm:pointer-events-auto sm:rounded-xl sm:bg-[#140D09]/85 sm:px-2.5 sm:py-1.5 ${right ? 'flex-row-reverse' : ''}`}
      >
        <BrutePortraitSvg
          appearance={p.brute.appearance}
          equippedGear={p.brute.equippedGear}
          size={44}
          className="hidden shrink-0 md:block short:hidden"
        />
        <div className="min-w-0 flex-1">
          <div className={`flex items-baseline justify-between gap-1.5 ${right ? 'flex-row-reverse' : ''}`}>
            <div className={`flex min-w-0 flex-wrap items-baseline gap-x-1.5 short:flex-1 ${right ? 'flex-row-reverse' : ''}`}>
              <span className={`min-w-0 break-words font-display text-xs font-extrabold leading-tight text-[#FAF1E2] sm:text-[15px] short:text-[13px] ${right ? 'text-right' : ''}`}>
                {p.brute.name}
              </span>
              <span className="hidden text-[11px] font-bold sm:inline" style={{ color: accentOnDark(p.classDef.accentColor) }}>
                {p.classDef.name}
              </span>
            </div>
            <span className={`shrink-0 font-mono-num text-[11px] font-bold leading-none sm:text-sm ${brink ? 'text-[#FCA5A5]' : 'text-[#FAF1E2]'}`}>
              {p.hp}
              <span className="hidden sm:inline short:hidden">/{p.maxHp}</span>
              {p.manaShield > 0 && <span className="ml-1 text-[#7DD3FC]">+{p.manaShield}</span>}
            </span>
          </div>

          <div
            role="meter"
            aria-label={`Points de vie de ${p.brute.name}`}
            aria-valuemin={0}
            aria-valuemax={p.maxHp}
            aria-valuenow={p.hp}
            className="relative mt-0.5 h-2.5 overflow-hidden rounded-full bg-[#0F0A07] sm:h-3"
          >
            <div
              className={`absolute inset-y-0 ${anchor} bg-[#FACC15]/80 transition-[width] duration-700 ease-out`}
              style={{ width: `${hpPct}%` }}
            />
            <div
              className={`absolute inset-y-0 ${anchor} transition-[width] duration-150 ${brink ? 'animate-pulse' : ''}`}
              style={{ width: `${hpPct}%`, backgroundColor: right ? '#2C6EB5' : '#D94126' }}
            />
            {p.manaShield > 0 && (
              <div className={`absolute inset-y-0 ${anchor} bg-[#38BDF8]/60`} style={{ width: `${shieldPct}%` }} />
            )}
          </div>

          <div className={`mt-1 grid grid-cols-2 gap-x-2.5 gap-y-1 sm:mt-1.5 sm:gap-x-3 short:mt-1 short:grid-cols-2 ${p.simple ? 'sm:grid-cols-1' : 'sm:grid-cols-3'}`}>
            {/* Mana (arcaniste) ou Énergie : ce que coûtent les sorts et les techniques. */}
            <Gauge
              testId={`${p.side}-resource`}
              className="col-span-2 sm:col-span-1 short:col-span-2"
              label={res.label}
              value={p.resource}
              max={RESOURCE.max}
              color={res.color}
              valueColor={p.resourceKind === 'mana' ? '#7DB4FF' : res.color}
              mirrored={right}
              title={`${res.label} : paie les ${p.resourceKind === 'mana' ? 'sorts' : 'techniques'} et remonte à chaque tour. Plus il en reste au moment du lancer, plus ils frappent fort : −20 % à sec, +20 % au maximum.`}
              valueText={`${Math.round(p.resource)}`}
              note={p.simple ? undefined : reserveNote(p.resource)}
            />
            {!p.simple && (
              <>
            <Gauge
              label="Furie"
              Icon={Flame}
              value={p.rage}
              max={100}
              color={rageFull ? '#F97316' : '#D9691E'}
              valueColor={rageFull ? '#FB923C' : undefined}
              mirrored={right}
              title={
                rageFull
                  ? 'Furie pleine : coup dévastateur au prochain tour'
                  : 'Furie : se remplit en frappant et en encaissant'
              }
              valueText={rageFull ? 'pleine' : `${Math.round(p.rage)} %`}
            />
            <Gauge
              label="Posture"
              Icon={ShieldHalf}
              value={p.posture}
              max={p.maxPosture}
              color="#D6C2A0"
              mirrored={right}
              title="Posture : à zéro, le combattant est étourdi un tour"
              valueText={`${Math.round(p.posture)}`}
            />
              </>
            )}
          </div>
        </div>
      </div>

      <div
        className={`mt-1 flex h-[18px] items-center gap-x-2 gap-y-1 px-1 text-[11px] font-bold sm:pointer-events-auto sm:h-auto sm:min-h-5 sm:flex-wrap sm:gap-x-1 sm:px-0 ${
          right ? 'flex-row-reverse' : ''
        }`}
      >
        <span
          data-testid={`${p.side}-class-resource`}
          title={`${p.classDef.resourceName} : ${p.charges}/${p.maxCharges}`}
          aria-label={`${p.classDef.resourceName} : ${p.charges} sur ${p.maxCharges}`}
          className={CHIP}
        >
          <span className="hidden text-[#FAF1E2] sm:inline">{p.classDef.resourceShort}</span>
          {Array.from({ length: p.maxCharges }).map((_, i) => (
            <span
              key={i}
              className="h-[7px] w-[7px] rounded-full"
              style={{ backgroundColor: i < p.charges ? accentOnDark(p.classDef.accentColor) : '#4A382C' }}
            />
          ))}
        </span>
        {p.roomy && (
          <span className={`${CHIP} text-[#FAF1E2]`}>
            {p.weaponId ? (
              <>
                <WeaponIconSvg weaponId={p.weaponId} size={12} />
                {WEAPONS[p.weaponId]?.name ?? p.weaponId}
                {upgrade > 0 ? ` +${upgrade}` : ''}
              </>
            ) : (
              'Mains nues'
            )}
          </span>
        )}
        {p.petMaxHp > 0 && (
          <span
            className={`${CHIP} font-mono-num ${p.petHp > 0 ? 'text-[#FCD34D]' : 'text-[#8E7964]'}`}
            title={p.petHp > 0 ? `Familier : ${p.petHp}/${p.petMaxHp} PV` : 'Familier hors de combat'}
          >
            <PawPrint className="h-3 w-3 shrink-0" />
            {p.petHp > 0 ? (
              <>
                {p.petHp}
                <span className="-ml-1 hidden sm:inline">/{p.petMaxHp}</span>
              </>
            ) : (
              'K.O.'
            )}
          </span>
        )}
        {shown.map((st) => (
          <span
            key={st.label}
            className={CHIP}
            style={{ color: st.color }}
            title={st.turns ? `${st.label} : encore ${st.turns} tour${st.turns > 1 ? 's' : ''}${st.note ? `, ${st.note}` : ''}` : st.label}
            aria-label={st.label}
          >
            <st.Icon className="h-3 w-3 shrink-0" />
            {words && st.label}
            {st.turns ? <span className="font-mono-num">{st.turns}</span> : null}
          </span>
        ))}
        {hidden.length > 0 && (
          <span className={`${CHIP} text-[#FAF1E2]`} title={hidden.map((h) => h.label).join(', ')}>
            +{hidden.length}
          </span>
        )}
        {p.children}
      </div>
    </div>
  );
};

export const BattleView: React.FC<BattleViewProps> = ({
  player,
  opponent,
  arenaId,
  battleSeed,
  paused,
  isFinished,
  muted,
  musicMuted,
  combatMode,
  speedMultiplier,
  onTogglePause,
  onToggleMute,
  onToggleMusic,
  onToggleCombatMode,
  onToggleSpeed,
  onConsumeItem,
  onBattleComplete,
  training = false,
  onSkipTraining,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const directorRef = useRef<BattleDirector | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  /** écran large : les bandeaux de vie sont posés sur la scène */
  const wideRef = useRef(false);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const finishedRef = useRef(isFinished);
  finishedRef.current = isFinished;
  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;
  const combatModeRef = useRef(combatMode);
  combatModeRef.current = combatMode;
  const onCompleteRef = useRef(onBattleComplete);
  onCompleteRef.current = onBattleComplete;
  const onConsumeRef = useRef(onConsumeItem);
  onConsumeRef.current = onConsumeItem;
  const playerRef = useRef(player);
  playerRef.current = player;
  const opponentRef = useRef(opponent);
  opponentRef.current = opponent;

  const [hud, setHud] = useState<BattleHudSnapshot>(() => ({
    leftHp: player.stats.hp,
    leftMaxHp: player.stats.hp,
    rightHp: opponent.stats.hp,
    rightMaxHp: opponent.stats.hp,
    leftPetHp: player.pets[0] ? PETS[player.pets[0]].hp : 0,
    leftPetMaxHp: player.pets[0] ? PETS[player.pets[0]].hp : 0,
    rightPetHp: opponent.pets[0] ? PETS[opponent.pets[0]].hp : 0,
    rightPetMaxHp: opponent.pets[0] ? PETS[opponent.pets[0]].hp : 0,
    leftRage: 20,
    rightRage: 20,
    leftPosture: 100,
    leftMaxPosture: 100,
    rightPosture: 100,
    rightMaxPosture: 100,
    leftClassId: getBruteCombatClass(player).id,
    rightClassId: getBruteCombatClass(opponent).id,
    leftClassCharges: 0,
    leftClassMaxCharges: getBruteCombatClass(player).maxCharges,
    rightClassCharges: 0,
    rightClassMaxCharges: getBruteCombatClass(opponent).maxCharges,
    leftManaShield: 0,
    rightManaShield: 0,
    playerStance: 'balanced',
    playerConduct: 'ia',
    consumables: { ...(player.consumables ?? {}) },
    itemUsedThisTurn: false,
    comboStreak: 0,
    rightIntent: DEFAULT_INTENT,
    activeRelic: null,
    canExecute: false,
    parryWindowOpen: false,
    parryWindowProgress: 0,
    parryLocked: false,
    recentEvents: [],
    leftWeapon: null,
    rightWeapon: null,
    leftStatus: { ...EMPTY_STATUS, resourceKind: resourceKindOf(getBruteCombatClass(player).id) },
    rightStatus: { ...EMPTY_STATUS, resourceKind: resourceKindOf(getBruteCombatClass(opponent).id) },
    awaitingManualInput: false,
    manualActions: [],
    lastMessage: 'Le duel commence !',
    turn: 0,
  }));

  const hudRef = useRef(hud);
  hudRef.current = hud;

  // La scène occupe la place entre les bandeaux et la console. Sur grand écran, les bandeaux flottent sur le ciel :
  // on mesure ce qu'ils couvrent et la caméra cadre les combattants, entiers, en dessous.
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const director = new BattleDirector(
      playerRef.current,
      opponentRef.current,
      arenaId,
      battleSeed,
      (snap) => setHud(snap),
      () => {
        onCompleteRef.current(director.session.getSummary());
      },
      training ? new TrainingSession(playerRef.current) : undefined
    );
    directorRef.current = director;

    let cachedW = Math.max(1, stageEl.clientWidth);
    let cachedH = Math.max(1, stageEl.clientHeight);
    let dirtyWhileIdle = true;
    let topInset = 0;
    const measureInset = () => {
      const panels = wideRef.current ? headerRef.current?.querySelectorAll('[data-hud-panel]') : null;
      const top = stageEl.getBoundingClientRect().top;
      topInset = 0;
      // bas du bandeau, plus la ligne des états juste dessous
      panels?.forEach((el) => (topInset = Math.max(topInset, el.getBoundingClientRect().bottom - top + 26)));
    };

    const quality = new AdaptiveQuality();
    const resize = () => {
      cachedW = Math.max(1, stageEl.clientWidth);
      cachedH = Math.max(1, stageEl.clientHeight);
      measureInset();
      ajusterToile(canvas, ctx, cachedW, cachedH, quality.densite());
      // Redimensionner vide le canevas : on redessine tout de suite, sinon une image noire passe à l'écran.
      director.render(ctx, cachedW, cachedH, topInset);
      dirtyWhileIdle = true;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stageEl);
    if (headerRef.current) ro.observe(headerRef.current);
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderTime = 0;

    const frame = (now: number) => {
      const frozen = pausedRef.current || finishedRef.current;
      const minFrameMs = 13;

      if (!frozen) {
        if (now - lastRenderTime >= minFrameMs) {
          const rawDt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          lastRenderTime = now;
          const debut = performance.now();
          director.update(rawDt, speedRef.current, false, combatModeRef.current);
          director.render(ctx, cachedW, cachedH, topInset);
          dirtyWhileIdle = true;
          if (quality.frame(now, 16.7, performance.now() - debut)) resize();
        }
      } else {
        lastTime = now;
        quality.resetClock();
        if (dirtyWhileIdle) {
          director.render(ctx, cachedW, cachedH, topInset);
          dirtyWhileIdle = false;
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      directorRef.current = null;
    };
  }, [arenaId, battleSeed, training]);

  /** Dans le combat guidé, appuyer trop tôt ne verrouille pas la parade. */
  const parry = () => {
    if (training && !hudRef.current.parryWindowOpen) return;
    directorRef.current?.attemptActiveParry();
  };

  const [showLog, setShowLog] = useState(false);
  const [showIntentTip, setShowIntentTip] = useState(false);

  // Keyboard shortcuts: Space/R Active Parry (or Space/F Furie/Exécution), 1-7 Manual Actions, E Relic, P/Esc Pause, M Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      soundEngine.unlock();
      if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        onTogglePause();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        onToggleMute();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        parry();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (hudRef.current.parryWindowOpen) {
          parry();
        } else {
          directorRef.current?.triggerFurieNow();
        }
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        directorRef.current?.triggerFurieNow();
      } else if (
        e.code === 'KeyQ' &&
        combatModeRef.current === 'manual' &&
        hudRef.current.awaitingManualInput
      ) {
        const clsAct = hudRef.current.manualActions.find((a) => a.kind === 'class_special' && !a.disabled);
        if (clsAct) {
          e.preventDefault();
          soundEngine.playClick();
          directorRef.current?.performManualAction(clsAct);
        }
      } else if (
        e.code === 'KeyE' &&
        combatModeRef.current === 'manual' &&
        hudRef.current.awaitingManualInput
      ) {
        const relicAct = hudRef.current.manualActions.find((a) => a.kind === 'grab_relic' && !a.disabled);
        if (relicAct) {
          e.preventDefault();
          soundEngine.playClick();
          directorRef.current?.performManualAction(relicAct);
        }
      } else if (
        combatModeRef.current === 'manual' &&
        hudRef.current.awaitingManualInput &&
        e.code.startsWith('Digit')
      ) {
        const num = e.code.replace('Digit', '');
        const match = hudRef.current.manualActions.find((a) => a.hotkey === num && !a.disabled);
        if (match) {
          e.preventDefault();
          soundEngine.playClick();
          directorRef.current?.performManualAction(match);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onTogglePause, onToggleMute]);

  const handleManualAction = (action: ManualAction, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    if (!hud.awaitingManualInput || action.disabled) return;
    soundEngine.playClick();
    directorRef.current?.performManualAction(action);
  };

  // En Auto, toucher la posture déjà imposée rend le choix au combattant.
  const handleStanceSelect = (stance: CombatStance, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    directorRef.current?.setPlayerStance(!manual && hud.playerConduct === stance ? 'ia' : stance);
  };

  const handleUseConsumable = (id: ConsumableId, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    if (!hud.awaitingManualInput || hud.itemUsedThisTurn) return;
    directorRef.current?.usePlayerConsumable(id, (usedId) => onConsumeRef.current(usedId));
  };

  const handleParryClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    parry();
  };

  const handleFurieClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    directorRef.current?.triggerFurieNow();
  };

  const handleSkipClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.playClick();
    directorRef.current?.skipToEnd();
  };

  const executeReady = hud.canExecute && !paused;
  const furieReady = (hud.leftRage >= 100 || executeReady) && !paused;
  const leftStatuses = renderStatusSummary(hud.leftStatus);
  const rightStatuses = renderStatusSummary(hud.rightStatus);
  const arenaDef = ARENAS[arenaId];
  const availableConsumables = CONSUMABLE_LIST.filter((c) => (hud.consumables[c.id] ?? 0) > 0);
  const leftClassDef = COMBAT_CLASSES[hud.leftClassId];
  const rightClassDef = COMBAT_CLASSES[hud.rightClassId];
  const manual = combatMode === 'manual';
  const myTurn = manual && hud.awaitingManualInput && !isFinished;
  /** trois premiers vrais combats : un conseil à chaque tour, à la place de « Choisissez votre action ! » */
  const isNewPlayer = !training && player.wins + player.losses < 3;
  const tip =
    myTurn && isNewPlayer
      ? fightTip({
          firstTurn: hud.turn <= 1,
          hpPct: (hud.leftHp / Math.max(1, hud.leftMaxHp)) * 100,
          canHeal: (hud.consumables.potion_soin ?? 0) > 0 && !hud.itemUsedThisTurn,
          actions: hud.manualActions,
          foeGuarding: hud.rightStatus.guardActive,
          intent: hud.rightIntent,
        })
      : null;
  /* Combat guidé : la leçon suit les gestes déjà faits. */
  const guided = training ? (directorRef.current?.session as TrainingSession | undefined) : undefined;
  const lessonId = !guided || isFinished ? null : hud.parryWindowOpen ? 'parry' : hud.awaitingManualInput ? guided.move : null;
  const lessonsDone = guided ? guided.step + (guided.parried ? 1 : 0) : 0;
  const showIntent = training ? (guided?.step ?? 0) >= 2 : true;
  const pointAtIntent = lessonId === 'guard';
  /** en Auto, le combattant choisit sa posture tant qu'on ne lui en impose pas une */
  const freeStance = !manual && hud.playerConduct === 'ia';
  const shownStance = manual || freeStance ? hud.playerStance : (hud.playerConduct as CombatStance);
  const stanceDef = STANCES.find((s) => s.id === shownStance) ?? STANCES[0];
  const foeStance = hud.rightStatus.stance;
  const foeStanceDef = foeStance && foeStance !== 'balanced' ? STANCES.find((s) => s.id === foeStance) : undefined;
  const intentMeta = INTENT_META[hud.rightIntent.kind] ?? INTENT_META.strike;
  const IntentIcon = intentMeta.Icon;
  const wide = useMedia('(min-width: 40rem)');
  const roomy = useIsDesktop();
  wideRef.current = wide;
  /*
   * Hors ordinateur, tout doit tenir sans défiler : la première technique passe avant le coup spécial,
   * et l'arme (ou la relique à saisir) rejoint les potions tant qu'il y reste de la place.
   */
  const isPickup = (a: ManualAction) => a.kind === 'swap_weapon' || a.kind === 'grab_relic';
  const compactDeck = manual && !training && !roomy;
  const besidePotions =
    compactDeck && availableConsumables.length > 0 && availableConsumables.length < 3 ? hud.manualActions.find(isPickup) : undefined;
  const firstSpellId = hud.manualActions.find((a) => a.kind === 'spell')?.id;
  const deckRank = (a: ManualAction): number => {
    if (a.kind === 'spell') return a.id === firstSpellId ? 1 : 4;
    if (a.kind === 'class_special') return 2;
    // une relique ne reste pas toujours là : elle passe devant les autres techniques
    if (a.kind === 'grab_relic') return 3;
    return a.kind === 'swap_weapon' ? 5 : 0;
  };
  const deck = compactDeck
    ? hud.manualActions.filter((a) => a !== besidePotions).sort((a, b) => deckRank(a) - deckRank(b))
    : hud.manualActions;
  const toolBtn =
    'inline-flex min-h-[34px] min-w-[34px] items-center justify-center gap-1 rounded-lg bg-[#2A1E17] px-2 text-[#FAF1E2] transition-colors hover:bg-[#3A2A20] cursor-pointer';

  const modeSwitch = (
    <button
      type="button"
      tabIndex={-1}
      role="switch"
      aria-checked={!manual}
      data-testid="toggle-combat-mode"
      onClick={(e) => {
        e.currentTarget.blur();
        soundEngine.unlock();
        onToggleCombatMode();
      }}
      aria-label={`Mode de combat : ${manual ? 'manuel' : 'automatique'}. Toucher pour changer.`}
      className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center rounded-lg bg-[#241913] p-0.5 font-display text-[11px] font-extrabold sm:text-xs"
    >
      <span
        className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 sm:px-2.5 ${
          manual ? 'bg-[#E6A229] text-[#1E130D]' : 'text-[#C8B092]'
        }`}
      >
        <Gamepad2 className="h-3.5 w-3.5" />
        Manuel
      </span>
      <span
        className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 sm:px-2.5 ${
          manual ? 'text-[#C8B092]' : 'bg-[#E6A229] text-[#1E130D]'
        }`}
      >
        <Bot className="h-3.5 w-3.5" />
        Auto
      </span>
    </button>
  );

  const soundBtn = (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onToggleMute();
      }}
      aria-label={muted ? 'Activer le son' : 'Couper le son'}
      title={muted ? 'Activer le son' : 'Couper le son'}
      className={toolBtn}
    >
      {muted ? <VolumeX className="h-4 w-4 text-[#F87171]" /> : <Volume2 className="h-4 w-4" />}
    </button>
  );

  const lessonTools = (
    <div className="flex shrink-0 items-center gap-1.5">
      {soundBtn}
      <button
        type="button"
        data-testid="training-skip"
        onClick={(e) => {
          e.currentTarget.blur();
          soundEngine.playClick();
          onSkipTraining?.();
        }}
        className={`${toolBtn} px-3 font-display text-xs font-bold`}
      >
        <SkipForward className="h-3.5 w-3.5" />
        Passer le tuto
      </button>
    </div>
  );

  const tools = (
    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleSpeed();
        }}
        aria-label={`Vitesse ${speedMultiplier}×. Toucher pour changer.`}
        title="Vitesse du combat"
        className={`${toolBtn} font-mono-num text-xs font-bold`}
      >
        <FastForward className="h-3.5 w-3.5 text-[#E6A229]" />
        {speedMultiplier}×
      </button>
      {wide && (
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.unlock();
            onToggleMusic();
          }}
          aria-label={musicMuted ? 'Activer la musique' : 'Couper la musique'}
          title={musicMuted ? 'Activer la musique' : 'Couper la musique'}
          className={toolBtn}
        >
          <Music className={`h-4 w-4 ${musicMuted || muted ? 'text-[#7A624B]' : 'text-[#FACC15]'}`} />
        </button>
      )}
      {soundBtn}
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          onTogglePause();
        }}
        aria-label="Mettre en pause"
        title="Pause"
        className={toolBtn}
      >
        <Pause className="h-4 w-4" />
      </button>
      <button
        type="button"
        tabIndex={-1}
        onClick={handleSkipClick}
        aria-label="Passer le combat"
        title="Passer le combat"
        className={`${toolBtn} font-display text-xs font-bold`}
      >
        <SkipForward className="h-3.5 w-3.5" />
        <span className="hidden sm:inline short:hidden">Passer</span>
      </button>
    </div>
  );

  /** Un bouton d'action, dans la grille ou à côté des potions. */
  const actionButton = (action: ManualAction) => {
    const isReady = hud.awaitingManualInput && !action.disabled && !paused;
    const special = action.kind === 'class_special';
    const lit = training && isReady;
    const filled = isReady && (lit || special || action.kind === 'attack');
    const fill = lit ? '#FACC15' : special ? leftClassDef.accentColor : '#D94126';
    const { Icon, color } = ACTION_META[action.kind] ?? ACTION_META.spell;
    const spellDef = action.kind === 'spell' && action.skillId ? SKILLS[action.skillId] : undefined;
    const label = special ? leftClassDef.specialName : spellDef?.name ?? action.label;
    const sub = action.sublabel;
    // Coût du sort : pastille à la couleur de la ressource, rouge s'il en manque.
    const cost = action.kind === 'spell' ? action.cost ?? 0 : 0;
    const short = cost > 0 && action.affordable === false;
    const myRes = RESOURCE_META[hud.leftStatus.resourceKind];
    const costChip = (where: string) => (
      <span
        data-testid="spell-cost"
        title={`Coûte ${cost} ${myRes.label}`}
        className={`shrink-0 rounded px-1 font-mono-num text-[10px] font-bold leading-[15px] ${where}`}
        style={costStyle}
      >
        {cost}
      </span>
    );
    const costStyle: React.CSSProperties = short
      ? { backgroundColor: '#3A1512', color: '#FCA5A5' }
      : isReady
      ? { backgroundColor: myRes.color, color: hud.leftStatus.resourceKind === 'mana' ? '#FFFFFF' : '#1E130D' }
      : { backgroundColor: '#2A1E17', color: '#8B7663' };
    return (
      <button
        key={action.id}
        type="button"
        tabIndex={-1}
        disabled={!isReady}
        title={spellDef?.description ?? (special ? leftClassDef.specialDesc : undefined)}
        onClick={(e) => handleManualAction(action, e)}
        data-lit={lit || undefined}
        className={`relative flex min-h-[42px] min-w-0 flex-col justify-center gap-0.5 rounded-lg px-2 py-1 text-left transition-[transform,background-color] duration-100 active:translate-y-px sm:min-h-[44px] ${
          training && special ? 'col-span-2 sm:col-span-1 short:col-span-2' : ''
        } ${lit ? 'lesson-go' : ''} ${
          !isReady
            ? 'cursor-not-allowed bg-[#1F1611] text-[#7A6552]'
            : filled
            ? 'cursor-pointer'
            : 'cursor-pointer bg-[#33251C] text-[#FAF1E2] hover:bg-[#443125]'
        }`}
        style={filled ? { backgroundColor: fill, color: readableTextOn(fill) } : undefined}
      >
        {lit && <Pointer aria-hidden className={`lesson-hand absolute bottom-1 right-2 h-[18px] w-[18px] ${cost > 0 ? 'short:bottom-auto short:top-1.5' : ''}`} />}
        <span className="flex w-full items-start gap-1.5 font-display text-[12px] font-extrabold leading-tight sm:text-[13px]">
          <Icon className="mt-px h-3.5 w-3.5 shrink-0" style={isReady && !filled ? { color } : undefined} />
          <span className="min-w-0 break-words">{label}</span>
          {cost > 0 && costChip('ml-auto short:hidden')}
          <kbd
            className={`hidden shrink-0 font-mono-num text-[10px] font-bold opacity-70 lg:inline ${cost > 0 ? '' : 'ml-auto'}`}
          >
            {action.hotkey}
          </kbd>
        </span>
        <span className="flex w-full items-end justify-between gap-1.5">
          <span className={`min-w-0 text-[10px] font-semibold leading-tight sm:text-[11px] ${short ? 'text-[#FCA5A5]' : 'opacity-85'}`}>
            {sub}
          </span>
          {cost > 0 && costChip('hidden short:inline')}
        </span>
      </button>
    );
  };

  /** Sa posture, quand elle change quelque chose : elle tient jusqu'à son prochain tour. */
  const foeStanceChip = !isFinished && foeStanceDef && (
    <span
      data-testid="enemy-stance"
      title={`Posture ${foeStanceDef.label} : ${foeStanceDef.effect}`}
      className="pointer-events-auto inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#140D09]/90 px-1.5 text-[11px] font-bold sm:h-5 sm:px-2"
      style={{ color: foeStance === 'aggressive' ? '#FCA5A5' : '#93C5FD' }}
    >
      {foeStance === 'aggressive' ? <ChevronsUp className="h-3 w-3 shrink-0" /> : <ShieldHalf className="h-3 w-3 shrink-0" />}
      {foeStanceDef.label}
    </span>
  );

  /** Ce que l'adversaire prépare : dans son bandeau, ou en haut de la scène sur téléphone. */
  const intentChip = !isFinished && showIntent && (
    <div className={`pointer-events-auto relative inline-block shrink-0 ${pointAtIntent ? 'lesson-go' : ''}`}>
      <button
        type="button"
        tabIndex={-1}
        data-testid="enemy-intent"
        onClick={(e) => {
          e.currentTarget.blur();
          setShowIntentTip((v) => !v);
        }}
        aria-expanded={showIntentTip}
        aria-label={`L’adversaire prépare : ${hud.rightIntent.label}`}
        className={`inline-flex h-[22px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[11px] font-bold sm:h-5 sm:px-2 ${
          pointAtIntent ? 'bg-[#FACC15]' : 'bg-[#140D09]/90'
        }`}
        style={{ color: pointAtIntent ? '#1E130D' : intentMeta.color }}
      >
        <IntentIcon className="h-3 w-3 shrink-0" />
        {roomy && <span>Prépare :</span>}
        {hud.rightIntent.label}
      </button>
      {showIntentTip && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-[#4A372B] bg-[#160F0B] p-2 text-left text-[11px] font-semibold leading-snug text-[#F3E9D8]"
        >
          {hud.rightIntent.detail}
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-30 flex select-none flex-col overflow-hidden bg-[#1A110C] short:flex-row">
      {/* Bandeaux de vie : au-dessus de la scène sur téléphone ; posés sur le ciel sinon, et la caméra cadre les combattants dessous. */}
      <div
        ref={headerRef}
        className="relative z-20 shrink-0 bg-[#140D09] p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:bg-transparent sm:px-3 sm:pt-2 short:right-[19rem]"
      >
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-2 items-start gap-1.5 sm:grid-cols-[minmax(0,34rem)_minmax(0,34rem)] sm:justify-between sm:gap-4">
            <FighterHud
              side="left"
              brute={player}
              classDef={leftClassDef}
              hp={hud.leftHp}
              maxHp={hud.leftMaxHp}
              manaShield={hud.leftManaShield}
              rage={hud.leftRage}
              posture={hud.leftPosture}
              maxPosture={hud.leftMaxPosture}
              charges={hud.leftClassCharges}
              maxCharges={hud.leftClassMaxCharges}
              resource={hud.leftStatus.resource}
              resourceKind={hud.leftStatus.resourceKind}
              weaponId={hud.leftWeapon}
              petHp={hud.leftPetHp}
              petMaxHp={hud.leftPetMaxHp}
              statuses={leftStatuses}
              roomy={roomy}
              simple={training}
            >
              {wide && hud.comboStreak >= 2 && <span className={`${CHIP} text-[#FACC15]`}>Combo ×{hud.comboStreak}</span>}
            </FighterHud>

            <FighterHud
              side="right"
              brute={opponent}
              classDef={rightClassDef}
              hp={hud.rightHp}
              maxHp={hud.rightMaxHp}
              manaShield={hud.rightManaShield}
              rage={hud.rightRage}
              posture={hud.rightPosture}
              maxPosture={hud.rightMaxPosture}
              charges={hud.rightClassCharges}
              maxCharges={hud.rightClassMaxCharges}
              resource={hud.rightStatus.resource}
              resourceKind={hud.rightStatus.resourceKind}
              weaponId={hud.rightWeapon}
              petHp={hud.rightPetHp}
              petMaxHp={hud.rightPetMaxHp}
              statuses={rightStatuses}
              roomy={roomy}
              simple={training}
            >
              {wide && intentChip}
              {wide && foeStanceChip}
            </FighterHud>
          </div>

          {!wide && (
            <div className="mt-1 flex items-center justify-between gap-1.5">
              {training ? <span className="px-1 font-display text-[13px] font-extrabold text-[#E8B54A]">Combat d’entraînement</span> : modeSwitch}
              {training ? lessonTools : tools}
            </div>
          )}
        </div>
      </div>

      {/* Scène */}
      <div
        ref={stageRef}
        data-testid="battle-stage"
        className="relative min-h-[clamp(9.5rem,26dvh,13rem)] w-full flex-1 overflow-hidden short:h-full short:min-h-0 short:w-auto"
      >
        <canvas ref={canvasRef} data-testid="battle-canvas" className="block h-full w-full" />

        {!wide && (
          <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-1">
            {foeStanceChip}
            {manual && intentChip}
          </div>
        )}

        {/* Parade parfaite : réflexe proposé pendant le coup adverse avec jauge de timing. */}
        {hud.parryWindowOpen && !paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center px-3">
            <button
              type="button"
              tabIndex={-1}
              data-testid="active-parry-btn"
              onClick={handleParryClick}
              className={`pointer-events-auto comic-btn relative flex min-h-[46px] cursor-pointer items-center gap-2 overflow-hidden rounded-xl bg-[#FACC15] px-6 font-display text-sm font-extrabold text-[#1E130D] hover:bg-[#FDE047] sm:text-base ${
                training ? 'lesson-go' : ''
              }`}
            >
              <Shield className="h-5 w-5 shrink-0" />
              <span>Parade parfaite !</span>
              <span className="hidden font-mono-num text-xs opacity-80 sm:inline short:hidden">[Espace / R]</span>
              {!training && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-1.5 bg-[#1E130D]/75 transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.parryWindowProgress * 100)}%` }}
                />
              )}
            </button>
          </div>
        )}

        {/* Journal de combat dépliable */}
        {showLog && (
          <div
            data-testid="battle-log-drawer"
            className="absolute inset-x-2 bottom-2 z-20 mx-auto flex max-h-[calc(100%-1rem)] max-w-2xl flex-col rounded-xl border border-[#4A372B] bg-[#160F0B] p-3"
          >
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <span className="font-display text-sm font-extrabold text-[#E8B54A]">
                Journal du combat ({hud.recentEvents.length})
              </span>
              <button
                type="button"
                onClick={() => setShowLog(false)}
                className="cursor-pointer rounded-md bg-[#2A1F18] px-2.5 py-1 text-xs font-bold text-[#F3E9D8] hover:bg-[#3A2B21]"
              >
                Fermer
              </button>
            </div>
            <div className="max-h-48 min-h-0 space-y-1 overflow-y-auto pr-1 text-xs">
              {hud.recentEvents.length === 0 ? (
                <p className="text-[#8E7964]">Aucun échange pour l’instant.</p>
              ) : (
                [...hud.recentEvents].reverse().map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-baseline gap-2 rounded px-2 py-1 ${
                      ev.isPerfectParry
                        ? 'bg-[#3B2E10] text-[#FEF08A]'
                        : ev.actor === 'left'
                        ? 'bg-[#221914] text-[#F3E9D8]'
                        : 'bg-[#261614] text-[#FCA5A5]'
                    }`}
                  >
                    <span className="shrink-0 font-mono-num text-[11px] font-bold opacity-65">T{ev.turn}</span>
                    <span className="leading-snug">
                      {ev.message}
                      {ev.isCrit && !ev.isPerfectParry && (
                        <span className="ml-1.5 rounded bg-[#B9321A] px-1 py-0.5 text-[10px] font-extrabold text-white">
                          Critique
                        </span>
                      )}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Console d’actions, sous la scène (à côté sur un téléphone couché). */}
      <div
        data-testid="battle-command-console"
        className="flex min-h-0 shrink flex-col border-t-2 border-[#4A372B] bg-[#1B120D] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-3 sm:pt-2 short:h-full short:w-[19rem] short:shrink-0 short:overflow-y-auto short:border-l-2 short:border-t-0 short:px-2"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-col gap-1.5 sm:gap-2 short:gap-1 squat:gap-1">
          {training ? (
          <div className="flex shrink-0 items-start gap-2 short:flex-col-reverse short:items-stretch">
            <LessonPanel lesson={lessonId ? getLesson(lessonId, player) : null} done={lessonsDone} message={hud.lastMessage === 'Choisissez votre action !' ? '' : hud.lastMessage} />
            {wide && (
              <div className="flex shrink-0 items-center justify-between">
                <span className="hidden font-display text-[13px] font-extrabold text-[#E8B54A] short:inline">Entraînement</span>
                {lessonTools}
              </div>
            )}
          </div>
          ) : (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:flex-nowrap lg:gap-2 short:gap-1">
            {wide && <div className="order-1">{modeSwitch}</div>}
            {wide && <div className="order-2 ml-auto lg:order-3 lg:ml-0 short:ml-0">{tools}</div>}
            <div
              className={`order-3 flex min-w-0 basis-full items-center gap-2 rounded-lg bg-[#241913] px-2.5 py-1 lg:order-2 lg:flex-1 lg:basis-0 ${
                isNewPlayer && manual ? 'min-h-[42px]' : 'min-h-[34px]'
              }`}
            >
              {myTurn && (
                <span className="shrink-0 rounded bg-[#FACC15] px-1.5 py-0.5 font-display text-[11px] font-extrabold text-[#1E130D]">
                  À vous
                </span>
              )}
              <p aria-live="polite" className="min-w-0 flex-1 text-xs font-semibold leading-snug text-[#FAF1E2] sm:text-[13px] short:text-[11px]">
                {tip ? tip.text : hud.lastMessage}
              </p>
              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-battle-log"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowLog((v) => !v);
                }}
                aria-expanded={showLog}
                aria-label="Afficher le journal du combat"
                className={`-mr-1 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition-colors ${
                  showLog ? 'bg-[#4A3521] text-[#FEF08A]' : 'bg-[#1B120D] text-[#C8B092] hover:text-[#FAF1E2]'
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
                <span className="hidden sm:inline short:hidden">Journal</span>
              </button>
            </div>
          </div>
          )}

          {!training && (
          <div className="flex shrink-0 flex-wrap items-stretch gap-1.5 sm:gap-2 lg:flex-nowrap short:gap-1 squat:gap-1">
            <div
              role="radiogroup"
              aria-label="Posture de combat"
              data-testid="stance-selector"
              className="order-1 grid min-w-0 flex-1 basis-0 grid-cols-3 gap-0.5 rounded-lg bg-[#241913] p-0.5"
            >
              {STANCES.map((st) => {
                const active = shownStance === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={-1}
                    title={`Posture ${st.label.toLowerCase()} : ${st.effect}`}
                    onClick={(e) => handleStanceSelect(st.id, e)}
                    className={`min-h-[34px] cursor-pointer rounded-md px-1 font-display text-[11px] font-extrabold transition-colors sm:text-xs short:px-0 short:text-[11px] short:tracking-tight ${
                      active
                        ? freeStance
                          ? 'bg-[#4A3521] text-[#FDE68A]'
                          : 'bg-[#E6A229] text-[#1E130D]'
                        : 'text-[#C8B092] hover:bg-[#2F2119] hover:text-[#FAF1E2]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="furie-button"
              disabled={!furieReady}
              onClick={handleFurieClick}
              aria-label={
                executeReady ? 'Exécution' : furieReady ? 'Déclencher la Furie' : `Furie à ${hud.leftRage} %`
              }
              className={`relative order-2 flex w-[104px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg px-2 py-0.5 font-display font-extrabold sm:w-[136px] lg:order-3 short:w-[92px] ${
                executeReady
                  ? 'cursor-pointer bg-[#B91C1C] text-white hover:bg-[#DC2626]'
                  : furieReady
                  ? 'cursor-pointer bg-[#F97316] text-[#1C0F07] hover:bg-[#FB923C]'
                  : 'cursor-default bg-[#241913] text-[#FAF1E2]'
              }`}
            >
              {!furieReady && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#9A3412]/70 transition-[width] duration-200"
                  style={{ width: `${Math.min(100, Math.max(0, hud.leftRage))}%` }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5 text-xs leading-tight sm:text-[13px]">
                {executeReady ? (
                  <Skull className="h-3.5 w-3.5 text-[#FEF08A]" />
                ) : (
                  <Flame className={`h-3.5 w-3.5 ${furieReady ? '' : 'text-[#F59E0B]'}`} />
                )}
                {executeReady ? 'Exécution' : furieReady ? 'Furie !' : 'Furie'}
              </span>
              <span
                className={`relative z-10 font-mono-num text-[11px] leading-tight ${
                  furieReady && !executeReady ? '' : 'text-[#FDE68A]'
                }`}
              >
                {executeReady ? 'achève la cible' : furieReady ? 'prête' : `${hud.leftRage} %`}
              </span>
            </button>

            {availableConsumables.length > 0 && (
              <div
                data-testid="manual-consumables-bar"
                className={`order-3 basis-full items-stretch gap-1.5 lg:order-2 lg:basis-auto ${
                  besidePotions ? `grid ${availableConsumables.length === 1 ? 'grid-cols-2' : 'grid-cols-3'}` : 'flex short:flex-wrap'
                }`}
              >
                {availableConsumables.map((item) => {
                  const qty = hud.consumables[item.id] ?? 0;
                  const canUse = hud.awaitingManualInput && !hud.itemUsedThisTurn && !paused;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      tabIndex={-1}
                      disabled={!canUse}
                      data-testid={`use-${item.id}`}
                      aria-label={`${CONSUMABLES[item.id].name}, il en reste ${qty}`}
                      title={`${CONSUMABLES[item.id].name} : ${CONSUMABLES[item.id].description} (action libre, ne coûte pas le tour)`}
                      onClick={(e) => handleUseConsumable(item.id, e)}
                      className={`flex min-h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 py-1 font-display text-[12px] font-extrabold short:gap-0.5 short:px-0.5 short:text-[11px] lg:flex-none lg:px-3 ${
                        canUse
                          ? 'cursor-pointer bg-[#3A2A20] text-[#FAF1E2] hover:bg-[#4A372B] active:translate-y-px'
                          : 'cursor-not-allowed bg-[#241913] text-[#A08C76]'
                      }`}
                    >
                      <FlaskIcon id={item.id} size={26} className={canUse ? '' : 'opacity-60'} />
                      <span className="xl:hidden">{item.shortName}</span>
                      <span className="hidden xl:inline">{CONSUMABLES[item.id].name}</span>
                      <span className="shrink-0 font-mono-num text-[11px]" style={{ color: canUse ? item.accentColor : undefined }}>
                        ×{qty}
                      </span>
                    </button>
                  );
                })}
                {besidePotions && actionButton(besidePotions)}
              </div>
            )}
          </div>
          )}

          {/* Ce que font la posture choisie et l'arène */}
          {!training && (
          <div className="hidden shrink-0 flex-wrap justify-between gap-x-8 px-1 text-[11px] leading-snug text-[#C8B092] sm:flex short:hidden">
            <p>
              <strong className="text-[#FAF1E2]">Posture {stanceDef.label.toLowerCase()} :</strong> {stanceDef.effect}
            </p>
            <p>
              <strong className="text-[#FDE68A]">{arenaDef.effectName} :</strong> {arenaDef.effectDesc}
            </p>
          </div>
          )}

          {manual ? (
            <div
              data-testid="manual-command-deck"
              className={`grid min-h-[88px] flex-1 auto-rows-min grid-cols-2 gap-1.5 pb-1 transition-opacity duration-150 sm:min-h-0 sm:pb-0 short:grid-cols-2 short:gap-y-1 squat:gap-y-1 squat:pb-0 ${
                training ? 'sm:grid-cols-5' : 'overflow-y-auto overscroll-contain sm:grid-cols-4 sm:overflow-visible lg:grid-cols-6 short:overflow-visible'
              } ${
                hud.awaitingManualInput ? 'opacity-100' : 'opacity-60'
              }`}
            >
              {deck.map(actionButton)}
            </div>
          ) : (
            <p className="shrink-0 px-1 pb-0.5 text-[11px] leading-snug text-[#C8B092]">
              {freeStance ? (
                <>Votre combattant se bat seul et choisit sa posture. Touchez-en une pour la lui imposer.</>
              ) : (
                <>
                  Votre combattant se bat seul, en posture <strong className="text-[#FAF1E2]">{stanceDef.label}</strong>. Touchez-la
                  encore pour lui rendre le choix.
                </>
              )}
              {availableConsumables.length > 0 && ' Les potions se boivent en mode Manuel.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
