import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  FastForward,
  Flame,
  FlaskConical,
  Gamepad2,
  Gem,
  Music,
  Pause,
  PawPrint,
  RefreshCw,
  ScrollText,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { COMBAT_CLASSES, CombatClassDef, getBruteCombatClass } from '../game/balance';
import { ARENAS, CONSUMABLES, CONSUMABLE_LIST, PETS, SKILLS, WEAPONS } from '../game/catalog';
import { BattleDirector, BattleHudSnapshot } from '../game/battleDirector';
import { soundEngine } from '../game/soundEngine';
import { RESOURCE, RESOURCE_META, resourceKindOf } from '../game/spells';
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
import { BrutePortraitSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { AdaptiveQuality, screenDpr } from '../game/renderQuality';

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

const STANCES: { id: CombatStance; label: string; effect: string }[] = [
  { id: 'balanced', label: 'Équilibrée', effect: 'ni bonus ni malus.' },
  { id: 'aggressive', label: 'Offensive', effect: '+20 % dégâts, +14 % critique, mais +15 % dégâts subis.' },
  {
    id: 'defensive',
    label: 'Défensive',
    effect: '−20 % dégâts subis, +14 % parade, Posture plus vite rechargée, mais −12 % dégâts.',
  },
];

type StatusChip = { text: string; color: string };

function renderStatusSummary(status: StatusSnapshot): StatusChip[] {
  const items: StatusChip[] = [];
  if (status.aegis) items.push({ text: 'Égide', color: 'text-[#FDE68A]' });
  else if (status.guardActive) items.push({ text: 'Garde', color: 'text-[#FDE047]' });
  if (status.evading) items.push({ text: 'Esquive+', color: 'text-[#67E8F9]' });
  if (status.empowered) items.push({ text: 'Affûté +35 %', color: 'text-[#FACC15]' });
  if (status.venomCoatTurns > 0) items.push({ text: `Venin ${status.venomCoatTurns} t`, color: 'text-[#4ADE80]' });
  if (status.exposed) items.push({ text: 'Exposé', color: 'text-[#22D3EE]' });
  if (status.vulnerable) items.push({ text: 'Vulnérable', color: 'text-[#FCA5A5]' });
  if (status.burnTurns > 0) items.push({ text: `Brûlure ${status.burnTurns} t`, color: 'text-[#FB923C]' });
  if (status.bleedTurns > 0) items.push({ text: `Saignement ${status.bleedTurns} t`, color: 'text-[#FCA5A5]' });
  if (status.poisonTurns > 0) items.push({ text: `Poison ${status.poisonTurns} t`, color: 'text-[#4ADE80]' });
  if (status.frostTurns > 0) items.push({ text: `Givre ${status.frostTurns} t`, color: 'text-[#7DD3FC]' });
  if (status.stunned) items.push({ text: 'Étourdi', color: 'text-[#FACC15]' });
  if (status.netted) items.push({ text: 'Piégé', color: 'text-[#7DD3FC]' });
  if (status.silenced) items.push({ text: 'Silence', color: 'text-[#A5B4FC]' });
  if (status.marked) items.push({ text: 'Marqué', color: 'text-[#FCA5A5]' });
  if (status.unstoppable) items.push({ text: 'Inarrêtable', color: 'text-[#FDE68A]' });
  return items;
}

/** Texte sombre ou clair selon la couleur de fond, pour rester lisible. */
function readableTextOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.55 ? '#1E130D' : '#FFFFFF';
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

const Gauge: React.FC<{
  label: string;
  shortLabel?: string;
  value: number;
  max: number;
  color: string;
  mirrored: boolean;
  title: string;
  valueText: string;
  emphasis?: boolean;
}> = ({ label, shortLabel, value, max, color, mirrored, title, valueText, emphasis = false }) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div className="min-w-0" title={title}>
      <div className={`flex items-baseline justify-between gap-1 leading-none whitespace-nowrap ${mirrored ? 'flex-row-reverse' : ''}`}>
        <span className="text-[10px] font-bold text-[#C8B092]">
          {shortLabel ? (
            <>
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </>
          ) : (
            label
          )}
        </span>
        <span
          className={`font-mono-num text-[10px] font-bold ${emphasis ? '' : 'text-[#C8B092]'}`}
          style={emphasis ? { color } : undefined}
        >
          {valueText}
        </span>
      </div>
      <div className={`mt-0.5 flex h-1.5 overflow-hidden rounded-full bg-[#0F0A07] ${mirrored ? 'justify-end' : ''}`}>
        <div className="h-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
};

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
  children?: React.ReactNode;
}

/** Bandeau d’un combattant : vie, Furie, Posture, ressource de classe, arme et états. */
const FighterHud: React.FC<FighterHudProps> = (p) => {
  const right = p.side === 'right';
  const anchor = right ? 'right-0' : 'left-0';
  const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
  const shieldPct = Math.min(100, Math.round((p.manaShield / Math.max(1, p.maxHp)) * 100));
  const rageFull = p.rage >= 100;
  const upgrade = p.weaponId ? p.brute.weaponUpgrades?.[p.weaponId] ?? 0 : 0;
  const chip = 'inline-flex max-w-full items-center gap-1 rounded-md bg-[#0F0A07]/80 px-1.5 py-0.5';
  const res = RESOURCE_META[p.resourceKind];
  const resPct = Math.max(0, Math.min(100, Math.round((p.resource / RESOURCE.max) * 100)));
  return (
    <div className={`flex items-start gap-2 ${right ? 'flex-row-reverse' : ''}`}>
      <BrutePortraitSvg
        appearance={p.brute.appearance}
        equippedGear={p.brute.equippedGear}
        size={44}
        className="hidden shrink-0 sm:block"
      />
      <div className="min-w-0 flex-1 rounded-lg sm:rounded-xl bg-[#1C130E] sm:bg-[#140D09]/75 px-2 py-1 sm:px-2.5 sm:py-1.5">
        <div className={`flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-1.5 ${right ? 'items-end sm:flex-row-reverse' : 'items-start'}`}>
          <div className={`flex min-w-0 max-w-full items-baseline gap-1.5 ${right ? 'flex-row-reverse' : ''}`}>
            <span className="font-display text-[11px] sm:text-base font-extrabold text-[#FAF1E2] leading-tight break-words">
              {p.brute.name}
            </span>
            <span className="hidden shrink-0 text-[10px] font-bold sm:inline sm:text-[11px]" style={{ color: accentOnDark(p.classDef.accentColor) }}>
              {p.classDef.name}
            </span>
          </div>
          <span className="shrink-0 font-mono-num text-[11px] font-bold text-[#FAF1E2] sm:text-sm leading-none">
            {p.hp}/{p.maxHp}
            {p.manaShield > 0 && <span className="ml-1 text-[#7DD3FC]">+{p.manaShield}</span>}
          </span>
        </div>

        <div
          role="meter"
          aria-label={`Points de vie de ${p.brute.name}`}
          aria-valuemin={0}
          aria-valuemax={p.maxHp}
          aria-valuenow={p.hp}
          className="relative mt-0.5 sm:mt-1 h-2.5 overflow-hidden rounded-full bg-[#0F0A07] sm:h-3.5"
        >
          <div
            className={`absolute inset-y-0 ${anchor} bg-[#FACC15]/80 transition-[width] duration-700 ease-out`}
            style={{ width: `${hpPct}%` }}
          />
          <div
            className={`absolute inset-y-0 ${anchor} transition-[width] duration-150`}
            style={{ width: `${hpPct}%`, backgroundColor: right ? '#2C6EB5' : '#D94126' }}
          />
          {p.manaShield > 0 && (
            <div className={`absolute inset-y-0 ${anchor} bg-[#38BDF8]/60`} style={{ width: `${shieldPct}%` }} />
          )}
        </div>

        {/* Mana (arcaniste) ou Énergie : ce que coûtent les sorts et les techniques. */}
        <div
          role="meter"
          aria-label={`${res.label} de ${p.brute.name}`}
          aria-valuemin={0}
          aria-valuemax={RESOURCE.max}
          aria-valuenow={Math.round(p.resource)}
          data-testid={`${p.side}-resource`}
          title={`${res.label} : paie les ${p.resourceKind === 'mana' ? 'sorts' : 'techniques'}, remonte à chaque tour`}
          className={`mt-1 flex items-center gap-1.5 ${right ? 'flex-row-reverse' : ''}`}
        >
          <div className={`flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#0F0A07] ${right ? 'justify-end' : ''}`}>
            <div className="h-full transition-[width] duration-200" style={{ width: `${resPct}%`, backgroundColor: res.color }} />
          </div>
          <span className="shrink-0 font-mono-num text-[10px] font-bold leading-none" style={{ color: res.color }}>
            <span className="hidden sm:inline">{res.label} </span>
            {Math.round(p.resource)}
          </span>
        </div>

        <div className="mt-1 sm:mt-1.5 grid grid-cols-2 gap-x-2 sm:gap-x-2.5">
          <Gauge
            label="Furie"
            shortLabel="Fur."
            value={p.rage}
            max={100}
            color={rageFull ? '#F97316' : '#B45309'}
            mirrored={right}
            title={
              rageFull
                ? 'Furie pleine : coup dévastateur au prochain tour'
                : 'Furie : se remplit en frappant et en encaissant'
            }
            valueText={rageFull ? 'MAX' : `${Math.round(p.rage)}%`}
            emphasis={rageFull}
          />
          <Gauge
            label="Posture"
            shortLabel="Post."
            value={p.posture}
            max={p.maxPosture}
            color="#D6C2A0"
            mirrored={right}
            title="Posture : à zéro, le combattant est étourdi un tour"
            valueText={`${Math.round(p.posture)}`}
          />
        </div>

        <div
          className={`mt-1 sm:mt-1.5 flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1 text-[10px] font-semibold sm:text-[11px] ${
            right ? 'flex-row-reverse' : ''
          }`}
        >
          <span
            data-testid={`${p.side}-class-resource`}
            title={`${p.classDef.resourceName} : ${p.charges}/${p.maxCharges}`}
            className={`${chip} shrink-0`}
          >
            <span className="font-bold text-[#FAF1E2]">{p.classDef.resourceShort}</span>
            {Array.from({ length: p.maxCharges }).map((_, i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: i < p.charges ? p.classDef.accentColor : '#3A2B22' }}
              />
            ))}
          </span>
          <span className={`hidden sm:inline-flex ${chip.replace('inline-flex ', '')} text-[#FAF1E2]`}>
            {p.weaponId ? (
              <>
                <WeaponIconSvg weaponId={p.weaponId} size={12} />
                <span className="truncate">
                  {WEAPONS[p.weaponId]?.name ?? p.weaponId}
                  {upgrade > 0 ? ` +${upgrade}` : ''}
                </span>
              </>
            ) : (
              <span>Mains nues</span>
            )}
          </span>
          {p.petMaxHp > 0 && (
            <span className={`${chip} shrink-0 font-mono-num text-[#FCD34D]`} title="Points de vie du compagnon">
              <PawPrint className="h-3 w-3" />
              {p.petHp}/{p.petMaxHp}
            </span>
          )}
          {p.statuses.map((st) => (
            <span key={st.text} className={`${chip} shrink-0 font-bold ${st.color}`}>
              {st.text}
            </span>
          ))}
          {p.children}
        </div>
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
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const directorRef = useRef<BattleDirector | null>(null);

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

  // Mount Canvas2D battle simulation sized strictly to the dedicated upper stage container
  // so docked manual controls below NEVER overlap the characters on desktop or mobile!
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
      }
    );
    directorRef.current = director;

    let cachedW = Math.max(1, stageEl.clientWidth);
    let cachedH = Math.max(1, stageEl.clientHeight);
    let dirtyWhileIdle = true;

    const quality = new AdaptiveQuality();
    const resize = () => {
      cachedW = Math.max(1, stageEl.clientWidth);
      cachedH = Math.max(1, stageEl.clientHeight);
      const dpr = screenDpr(quality.cap);
      canvas.width = Math.max(1, Math.floor(cachedW * dpr));
      canvas.height = Math.max(1, Math.floor(cachedH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Redimensionner vide le canevas : on redessine tout de suite, sinon une image noire passe à l'écran.
      director.render(ctx, cachedW, cachedH);
      dirtyWhileIdle = true;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stageEl);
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
          director.update(rawDt, speedRef.current, false, combatModeRef.current);
          director.render(ctx, cachedW, cachedH);
          dirtyWhileIdle = true;
          if (quality.frame(now, 16.7)) resize();
        }
      } else {
        lastTime = now;
        quality.resetClock();
        if (dirtyWhileIdle) {
          director.render(ctx, cachedW, cachedH);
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
  }, [arenaId, battleSeed]);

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
        directorRef.current?.attemptActiveParry();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (hudRef.current.parryWindowOpen) {
          directorRef.current?.attemptActiveParry();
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

  const handleStanceSelect = (stance: CombatStance, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    directorRef.current?.setPlayerStance(stance);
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
    directorRef.current?.attemptActiveParry();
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
  const isNewPlayer = player.wins + player.losses < 3;
  const stanceDef = STANCES.find((s) => s.id === hud.playerStance) ?? STANCES[0];
  const intentMeta = INTENT_META[hud.rightIntent.kind] ?? INTENT_META.strike;
  const IntentIcon = intentMeta.Icon;
  const toolBtn =
    'inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-lg bg-[#140D09]/85 px-2 text-[#FAF1E2] transition-colors hover:bg-[#2A1E17] cursor-pointer';

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#1A110C] overflow-hidden select-none">
      {/* HUD + Barre d'outils : AU-DESSUS du canevas sur mobile (zéro recouvrement des combattants), overlay sur desktop */}
      <div className="relative z-20 shrink-0 border-b border-[#33261D] bg-[#140D09] p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:border-b-0 sm:bg-transparent sm:p-3">
        <div className="mx-auto w-full max-w-6xl">
          <div className="grid grid-cols-2 items-start gap-1.5 sm:gap-6">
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
            >
              {hud.comboStreak >= 2 && (
                <span className="inline-flex shrink-0 items-center rounded-md bg-[#0F0A07]/80 px-1.5 py-0.5 font-bold text-[#FACC15]">
                  Combo ×{hud.comboStreak}
                </span>
              )}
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
            >
              {!isFinished && (
                <div className="pointer-events-auto relative inline-block shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="enemy-intent"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setShowIntentTip((v) => !v);
                    }}
                    aria-expanded={showIntentTip}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0F0A07]/85 px-1.5 sm:px-2 py-0.5 font-bold cursor-pointer border border-white/10 whitespace-nowrap"
                    style={{ color: intentMeta.color }}
                  >
                    <IntentIcon className="h-3 w-3 shrink-0" />
                    <span className="hidden sm:inline">Prépare : </span>
                    {hud.rightIntent.label}
                  </button>
                  {showIntentTip && (
                    <div
                      role="tooltip"
                      className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-[#4A372B] bg-[#160F0B]/95 p-2 text-left text-[11px] leading-snug text-[#F3E9D8] shadow-lg"
                    >
                      {hud.rightIntent.detail}
                    </div>
                  )}
                </div>
              )}
            </FighterHud>
          </div>

          {/* Barre d’outils : mode, vitesse, son, pause, passer. */}
          <div className="pointer-events-auto mt-1 sm:mt-1.5 flex items-center justify-between gap-1.5 sm:gap-2">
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
              className="inline-flex min-h-[32px] sm:min-h-[36px] items-center rounded-lg bg-[#241913] sm:bg-[#140D09]/85 p-0.5 font-display text-[11px] sm:text-xs font-extrabold cursor-pointer"
            >
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 ${
                  manual ? 'bg-[#E6A229] text-[#1E130D]' : 'text-[#C8B092]'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                Manuel
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 ${
                  manual ? 'text-[#C8B092]' : 'bg-[#E6A229] text-[#1E130D]'
                }`}
              >
                <Bot className="h-3.5 w-3.5" />
                Auto
              </span>
            </button>

            <span className="hidden min-w-0 flex-1 items-center gap-1.5 truncate rounded-lg bg-[#140D09]/70 px-2.5 py-1.5 text-xs font-semibold text-[#FDE68A] lg:inline-flex">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
              <span className="truncate">
                {arenaDef.effectName} : {arenaDef.effectDesc}
              </span>
            </span>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleSpeed();
                }}
                aria-label={`Vitesse ${speedMultiplier}×. Toucher pour changer.`}
                className={`${toolBtn} !min-h-[32px] sm:!min-h-[36px] font-mono-num text-xs font-bold`}
              >
                <FastForward className="h-3.5 w-3.5 text-[#E6A229]" />
                {speedMultiplier}×
              </button>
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
                className={`${toolBtn.replace('inline-flex ', '')} hidden sm:inline-flex`}
              >
                <Music className={`h-4 w-4 ${musicMuted || muted ? 'text-[#7A624B]' : 'text-[#FACC15]'}`} />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                title={muted ? 'Activer le son' : 'Couper le son'}
                className={`${toolBtn} !min-h-[32px] !min-w-[32px] sm:!min-h-[36px] sm:!min-w-[36px]`}
              >
                {muted ? <VolumeX className="h-4 w-4 text-[#F87171]" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                aria-label="Mettre en pause"
                title="Pause"
                className={`${toolBtn} !min-h-[32px] !min-w-[32px] sm:!min-h-[36px] sm:!min-w-[36px]`}
              >
                <Pause className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleSkipClick}
                aria-label="Passer le combat"
                title="Passer le combat"
                className={`${toolBtn} !min-h-[32px] !min-w-[32px] sm:!min-h-[36px] font-display text-xs font-bold`}
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Passer</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scène : 100 % dégagée sur mobile entre le HUD en haut et la console d'actions en bas. */}
      <div ref={stageRef} data-testid="battle-stage" className="relative flex-1 min-h-[210px] w-full overflow-hidden">
        <canvas ref={canvasRef} data-testid="battle-canvas" className="block h-full w-full" />

        {/* Parade parfaite : réflexe proposé pendant le coup adverse avec jauge de timing. */}
        {hud.parryWindowOpen && !paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
            <button
              type="button"
              tabIndex={-1}
              data-testid="active-parry-btn"
              onClick={handleParryClick}
              className="pointer-events-auto relative overflow-hidden comic-btn min-h-[50px] px-6 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#1E130D] font-display text-sm sm:text-base font-extrabold flex items-center gap-2 cursor-pointer"
            >
              <Shield className="w-5 h-5 shrink-0" />
              <span>Parade parfaite !</span>
              <span className="hidden sm:inline font-mono-num text-xs opacity-80">[Espace / R]</span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-1.5 bg-[#1E130D]/75 transition-[width] duration-75"
                style={{ width: `${Math.round(hud.parryWindowProgress * 100)}%` }}
              />
            </button>
          </div>
        )}

        {/* Journal de combat dépliable */}
        {showLog && (
          <div
            data-testid="battle-log-drawer"
            className="absolute inset-x-2 bottom-2 z-20 mx-auto max-w-2xl rounded-xl border-2 border-[#4A372B] bg-[#160F0B]/95 p-3 shadow-xl backdrop-blur-xs"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-display text-xs font-extrabold uppercase tracking-wide text-[#E8B54A]">
                Journal du combat ({hud.recentEvents.length})
              </span>
              <button
                type="button"
                onClick={() => setShowLog(false)}
                className="rounded-md bg-[#2A1F18] px-2.5 py-1 text-xs font-bold text-[#F3E9D8] hover:bg-[#3A2B21] cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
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
                    <span className="font-mono-num text-[11px] font-bold opacity-65 shrink-0">T{ev.turn}</span>
                    <span className="leading-snug">
                      {ev.message}
                      {ev.isCrit && !ev.isPerfectParry && (
                        <span className="ml-1.5 rounded bg-[#B9321A] px-1 py-0.5 text-[10px] font-extrabold text-white">
                          CRIT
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

      {/* Console d’actions, sous la scène. */}
      <div
        data-testid="battle-command-console"
        className="shrink-0 border-t-2 border-[#4A372B] bg-[#1B120D] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4"
      >
        <div className="mx-auto w-full max-w-6xl space-y-2">
          <div className="flex min-h-[36px] items-center gap-2 rounded-lg bg-[#241913] px-2.5 py-1.5">
            {myTurn && (
              <span className="shrink-0 rounded bg-[#FACC15] px-1.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wide text-[#1E130D]">
                À vous
              </span>
            )}
            <p aria-live="polite" className="min-w-0 flex-1 line-clamp-2 text-xs font-semibold leading-snug text-[#FAF1E2] sm:text-sm">
              {hud.lastMessage}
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
              className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                showLog
                  ? 'border-[#E8B54A] bg-[#362619] text-[#FEF08A]'
                  : 'border-[#4A372B] bg-[#1B120D] text-[#C8B092] hover:text-[#FAF1E2]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Journal</span>
            </button>
          </div>

          {myTurn && isNewPlayer && (
            <p className="px-1 text-[11px] leading-snug text-[#C8B092]">
              Choisissez une action ci-dessous pour jouer votre tour. En haut, {'«\u00A0Auto\u00A0»'} laisse votre
              combattant se battre seul.
            </p>
          )}

          <div className="flex items-stretch gap-2">
            <div className="min-w-0 flex-1">
              <div
                role="radiogroup"
                aria-label="Posture de combat"
                data-testid="stance-selector"
                className="grid grid-cols-3 gap-0.5 rounded-lg bg-[#241913] p-0.5"
              >
                {STANCES.map((st) => {
                  const active = hud.playerStance === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={-1}
                      title={`Posture ${st.label.toLowerCase()} : ${st.effect}`}
                      onClick={(e) => handleStanceSelect(st.id, e)}
                      className={`min-h-[34px] rounded-md px-1 font-display text-[11px] font-extrabold transition-colors sm:text-xs cursor-pointer ${
                        active
                          ? 'bg-[#E6A229] text-[#1E130D]'
                          : 'text-[#C8B092] hover:bg-[#2F2119] hover:text-[#FAF1E2]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
              <p className="hidden sm:block mt-1 px-0.5 text-[10px] leading-tight text-[#C8B092] sm:text-[11px]">
                <span className="font-bold text-[#FAF1E2]">Posture {stanceDef.label.toLowerCase()} :</span>{' '}
                {stanceDef.effect}
              </p>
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
              className={`relative flex w-[112px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg px-2 py-1 font-display font-extrabold sm:w-[150px] ${
                executeReady
                  ? 'bg-[#B91C1C] text-white hover:bg-[#DC2626] cursor-pointer'
                  : furieReady
                  ? 'bg-[#EA580C] text-white hover:bg-[#F97316] cursor-pointer'
                  : 'bg-[#241913] text-[#FAF1E2] cursor-default'
              }`}
            >
              {!furieReady && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#9A3412]/70 transition-[width] duration-200"
                  style={{ width: `${Math.min(100, Math.max(0, hud.leftRage))}%` }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5 text-xs sm:text-sm">
                {executeReady ? (
                  <Skull className="h-3.5 w-3.5 text-[#FEF08A]" />
                ) : (
                  <Flame className={`h-3.5 w-3.5 ${furieReady ? 'text-[#FEF08A]' : 'text-[#F59E0B]'}`} />
                )}
                {executeReady ? 'Exécution' : furieReady ? 'Furie !' : 'Furie'}
              </span>
              <span className="relative z-10 font-mono-num text-[11px] text-[#FDE68A]">
                {executeReady ? 'achève la cible' : furieReady ? 'prête' : `${hud.leftRage} %`}
              </span>
            </button>
          </div>

          {manual ? (
            <div className="space-y-1.5">
              <div
                data-testid="manual-command-deck"
                className={`grid grid-cols-2 gap-1.5 max-h-[34dvh] overflow-y-auto pb-1.5 sm:max-h-none sm:overflow-visible sm:pb-0 transition-opacity duration-150 sm:grid-cols-4 lg:grid-cols-6 ${
                  hud.awaitingManualInput ? 'opacity-100' : 'opacity-60'
                }`}
              >
                {hud.manualActions.map((action) => {
                  const isReady = hud.awaitingManualInput && !action.disabled && !paused;
                  const special = action.kind === 'class_special';
                  const filled = isReady && (special || action.kind === 'attack');
                  const fill = special ? leftClassDef.accentColor : '#D94126';
                  const { Icon, color } = ACTION_META[action.kind] ?? ACTION_META.spell;
                  const spellDef = action.kind === 'spell' && action.skillId ? SKILLS[action.skillId] : undefined;
                  const label = special ? leftClassDef.specialName : spellDef?.name ?? action.label;
                  const sub = action.sublabel;
                  // Coût du sort : pastille à la couleur de la ressource, rouge s'il en manque.
                  const cost = action.kind === 'spell' ? action.cost ?? 0 : 0;
                  const short = cost > 0 && action.affordable === false;
                  const myRes = RESOURCE_META[hud.leftStatus.resourceKind];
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
                      className={`flex min-h-[42px] sm:min-h-[50px] min-w-0 flex-col justify-center gap-0.5 rounded-lg border px-2 py-1 sm:py-1.5 text-left transition-[transform,background-color,border-color] duration-100 active:translate-y-px ${
                        !isReady
                          ? 'cursor-not-allowed border-[#33261D] bg-[#1F1611] text-[#7A6552]'
                          : filled
                          ? 'cursor-pointer border-transparent shadow-[0_2px_0_#120C09]'
                          : 'cursor-pointer border-[#4A372B] bg-[#2A1E17] text-[#FAF1E2] shadow-[0_2px_0_#120C09] hover:border-[#6B5240] hover:bg-[#33251C]'
                      }`}
                      style={filled ? { backgroundColor: fill, color: readableTextOn(fill) } : undefined}
                    >
                      <span className="flex w-full items-start gap-1.5 font-display text-[12px] font-extrabold leading-tight sm:text-[13px]">
                        <Icon
                          className="mt-px h-3.5 w-3.5 shrink-0"
                          style={isReady && !filled ? { color } : undefined}
                        />
                        <span className="min-w-0 break-words">{label}</span>
                        {cost > 0 && (
                          <span
                            data-testid="spell-cost"
                            title={`Coûte ${cost} ${myRes.label}`}
                            className="ml-auto shrink-0 rounded px-1 font-mono-num text-[10px] font-bold leading-[15px]"
                            style={costStyle}
                          >
                            {cost}
                          </span>
                        )}
                        <kbd
                          className={`hidden shrink-0 font-mono-num text-[10px] font-bold opacity-70 lg:inline ${cost > 0 ? '' : 'ml-auto'}`}
                        >
                          {action.hotkey}
                        </kbd>
                      </span>
                      <span
                        className={`text-[10px] font-semibold leading-tight sm:text-[11px] ${short ? 'text-[#FCA5A5]' : 'opacity-85'}`}
                      >
                        {sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {availableConsumables.length > 0 && (
                <div
                  data-testid="manual-consumables-bar"
                  className="grid grid-cols-3 gap-1.5 pt-0.5 border-t border-[#2E2219]"
                >
                  {availableConsumables.map((item) => {
                    const qty = hud.consumables[item.id] ?? 0;
                    const canUse = hud.awaitingManualInput && !hud.itemUsedThisTurn && !paused;
                    const shortLabel =
                      item.id === 'potion_soin'
                        ? 'Soin'
                        : item.id === 'elixir_furie'
                        ? 'Furie'
                        : 'Venin';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        tabIndex={-1}
                        disabled={!canUse}
                        title={`${CONSUMABLES[item.id].name} : ${CONSUMABLES[item.id].description} (action libre, ne coûte pas le tour)`}
                        onClick={(e) => handleUseConsumable(item.id, e)}
                        className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-dashed px-1.5 py-1 text-[11px] font-bold ${
                          canUse
                            ? 'cursor-pointer border-[#6B5240] bg-[#241913] text-[#FAF1E2] hover:bg-[#2F2119]'
                            : 'cursor-not-allowed border-[#33261D] bg-[#1F1611] text-[#7A6552]'
                        }`}
                      >
                        <FlaskConical className="h-3.5 w-3.5 shrink-0" style={{ color: item.accentColor }} />
                        <span className="sm:hidden">{shortLabel}</span>
                        <span className="hidden sm:inline truncate">{CONSUMABLES[item.id].name}</span>
                        <span className="font-mono-num text-[10px] opacity-80">×{qty}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <p className="px-1 pb-0.5 text-[11px] leading-snug text-[#C8B092]">
              Mode Auto actif : pilotez votre combattant en direct avec les postures ci-dessus (
              <strong className="text-[#FAF1E2]">Offensive</strong> = burst &amp; brise-garde ·{' '}
              <strong className="text-[#FAF1E2]">Défensive</strong> = garde, soins &amp; contres).
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
