/**
 * Composants d'interface communs à tous les écrans.
 * Règles : surfaces à plat, filets fins, une seule couleur d'action (rouge), l'or pour la monnaie.
 * Sur ordinateur, un écran tient dans la fenêtre : seules les listes défilent, dans leur cadre.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Coins, Crosshair, FlaskConical, Lock, Shield, Sparkles, Swords, X } from 'lucide-react';
import { CELL_COURTYARD_BG, CELL_COURTYARD_GROUND_RATIO } from '../game/catalog';
import { getBruteCombatClass, RARITY_META } from '../game/balance';
import type { FighterPose } from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import { computeStageGroundLayout } from '../game/stageLayout';
import { screenDpr } from '../game/renderQuality';
import { getSpellSpec } from '../game/spells';
import { Brute, EquippedGear, Rarity, SkillDef, WeaponId } from '../game/types';

export const UI = {
  bg: '#18120E',
  surface: '#211813',
  surface2: '#2A1F18',
  line: '#33261D',
  text: '#F3E9D8',
  muted: '#A8957D',
  faint: '#6B5A48',
  accent: '#E2553A',
  gold: '#E8B54A',
};

/* ---------- écran ---------- */

/** Écran : sur ordinateur, il occupe toute la hauteur et ne défile pas ; sur mobile, il laisse la place à la barre du bas. */
export const Screen: React.FC<{ children: React.ReactNode; className?: string; testId?: string }> = ({
  children,
  className = '',
  testId,
}) => (
  <main
    data-testid={testId}
    className={`w-full max-w-[1280px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 lg:pt-5 pb-20 lg:pb-5 lg:h-dvh flex flex-col gap-3 lg:gap-4 ${className}`}
  >
    {children}
  </main>
);

export const ScreenHeader: React.FC<{ title: string; subtitle?: React.ReactNode; right?: React.ReactNode }> = ({
  title,
  subtitle,
  right,
}) => (
  <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
    <div className="min-w-0 flex-1 basis-[180px]">
      <h1 className="font-display text-xl lg:text-2xl font-extrabold tracking-tight text-[#F3E9D8] leading-tight">
        {title}
      </h1>
      {subtitle && <p className="text-xs lg:text-sm text-[#A8957D] leading-snug mt-0.5">{subtitle}</p>}
    </div>
    {right && <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">{right}</div>}
  </header>
);

export const Gold: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => (
  <span data-testid="shop-gold" className={`inline-flex items-center gap-1.5 font-mono-num font-bold text-[#E8B54A] ${className}`}>
    <Coins className="w-4 h-4" />
    {value.toLocaleString('fr-FR')}
  </span>
);

/* ---------- panneaux ---------- */

export const Panel: React.FC<{ children: React.ReactNode; className?: string; testId?: string }> = ({
  children,
  className = '',
  testId,
}) => (
  <section data-testid={testId} className={`rounded-xl bg-[#211813] border border-[#33261D] ${className}`}>
    {children}
  </section>
);

export const PanelTitle: React.FC<{ children: React.ReactNode; right?: React.ReactNode; className?: string }> = ({
  children,
  right,
  className = '',
}) => (
  <div className={`flex items-center justify-between gap-2 ${className}`}>
    <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A8957D]">{children}</h2>
    {right}
  </div>
);

/* ---------- onglets et filtres ---------- */

export interface TabDef<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className = '',
}: {
  tabs: TabDef<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={`flex gap-5 overflow-x-auto border-b border-[#33261D] shrink-0 no-scrollbar ${className}`}>
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`relative min-h-[42px] -mb-px border-b-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              active ? 'border-[#E2553A] text-[#F3E9D8]' : 'border-transparent text-[#9A8670] hover:text-[#F3E9D8]'
            }`}
          >
            {t.label}
            {!!t.count && (
              <span className={`ml-1.5 text-xs font-mono-num ${active ? 'text-[#E8B54A]' : 'text-[#6B5A48]'}`}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const Chip: React.FC<{
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  title?: string;
}> = ({ active, onClick, children, title }) => (
  <button
    type="button"
    title={title}
    aria-pressed={active}
    onClick={onClick}
    className={`h-8 px-3 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
      active
        ? 'bg-[#F3E9D8] text-[#18120E] border-[#F3E9D8]'
        : 'bg-transparent text-[#C9B59C] border-[#3A2C22] hover:border-[#5A4535] hover:text-[#F3E9D8]'
    }`}
  >
    {children}
  </button>
);

/* ---------- boutons ---------- */

type BtnKind = 'primary' | 'gold' | 'ghost' | 'quiet' | 'danger';
const BTN: Record<BtnKind, string> = {
  primary: 'bg-[#D94126] hover:bg-[#E5503A] text-white',
  gold: 'bg-[#E8B54A] hover:bg-[#F0C25E] text-[#1E130D]',
  ghost: 'bg-[#2A1F18] hover:bg-[#33271F] text-[#F3E9D8] border border-[#3A2C22]',
  quiet: 'bg-transparent hover:bg-[#2A1F18] text-[#C9B59C] hover:text-[#F3E9D8]',
  danger: 'bg-transparent hover:bg-[#3A1A14] text-[#F87171] border border-[#5A2A22]',
};

export const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; size?: 'sm' | 'md' | 'lg'; block?: boolean }
> = ({ kind = 'ghost', size = 'md', block, className = '', children, disabled, ...rest }) => {
  const h = size === 'sm' ? 'h-8 px-3 text-xs' : size === 'lg' ? 'h-12 px-5 text-base' : 'h-10 px-4 text-sm';
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${h} ${block ? 'w-full' : ''} rounded-lg font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
        disabled ? 'bg-[#2A1F18] text-[#6B5A48] cursor-not-allowed border border-[#33261D]' : `${BTN[kind]} cursor-pointer`
      } active:scale-[0.98] ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

/* ---------- objets ---------- */

export const RarityDot: React.FC<{ rarity: Rarity; withLabel?: boolean }> = ({ rarity, withLabel }) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: RARITY_META[rarity].hex }}>
    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: RARITY_META[rarity].hex }} />
    {withLabel && RARITY_META[rarity].label}
  </span>
);

/**
 * Tuile carrée d'un objet : l'icône, un trait de la couleur de la rareté, et un état
 * (équipé, possédé, verrouillé, prix). Sélectionnée, elle prend un contour clair.
 */
export const ItemTile: React.FC<{
  icon: React.ReactNode;
  rarity: Rarity;
  name: string;
  selected?: boolean;
  state?: 'equipped' | 'owned' | 'locked' | 'buy' | 'poor';
  corner?: React.ReactNode;
  footer?: React.ReactNode;
  onClick: () => void;
  testId?: string;
}> = ({ icon, rarity, name, selected, state = 'buy', corner, footer, onClick, testId }) => {
  const hex = RARITY_META[rarity].hex;
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      title={name}
      aria-pressed={selected}
      className={`group relative rounded-lg bg-[#211813] border text-left p-2 pb-1.5 flex flex-col gap-1.5 transition-colors cursor-pointer ${
        selected ? 'border-[#F3E9D8]' : 'border-[#33261D] hover:border-[#5A4535]'
      } ${state === 'locked' ? 'opacity-55' : ''}`}
    >
      <span className="relative aspect-square rounded-md bg-[#18120E] flex items-center justify-center overflow-hidden">
        {icon}
        <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ backgroundColor: hex }} />
        {state === 'equipped' && (
          <span className="absolute top-1 left-1 px-1.5 h-4 rounded bg-[#E8B54A] text-[#1E130D] text-[9px] font-bold uppercase tracking-wide flex items-center">
            Équipé
          </span>
        )}
        {state === 'locked' && <Lock className="absolute top-1 right-1 w-3.5 h-3.5 text-[#A8957D]" />}
        {corner && <span className="absolute top-1 right-1">{corner}</span>}
      </span>
      <span className="text-[11px] font-semibold text-[#F3E9D8] leading-tight line-clamp-2 min-h-[2.2em] break-words">{name}</span>
      {footer && <span className="text-[11px] font-mono-num leading-none">{footer}</span>}
    </button>
  );
};

/** Grille de tuiles qui remplit la largeur. */
export const TileGrid: React.FC<{ children: React.ReactNode; min?: number }> = ({ children, min = 96 }) => {
  const desktop = useIsDesktop();
  const m = desktop ? min : Math.max(80, Math.round(min * 0.74));
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${m}px, 1fr))` }}>
      {children}
    </div>
  );
};

/** Icône d'un sort ou d'une technique : la couleur du sort et le symbole de son école. */
export const SpellGlyph: React.FC<{ skill: SkillDef; size?: number }> = ({ skill, size = 36 }) => {
  const school = getSpellSpec(skill.id)?.school;
  const Ico =
    skill.kind === 'passive' ? Shield : school === 'arcane' ? Sparkles : school === 'ranged' ? Crosshair : school === 'utility' ? FlaskConical : Swords;
  return (
    <span
      className="inline-flex items-center justify-center rounded-lg"
      style={{ width: size, height: size, backgroundColor: `${skill.accentColor}22`, border: `1px solid ${skill.accentColor}66` }}
    >
      <Ico style={{ width: size * 0.5, height: size * 0.5, color: skill.accentColor }} />
    </span>
  );
};

/* ---------- fiche d'objet ---------- */

export function useIsDesktop(): boolean {
  const q = '(min-width: 1024px)';
  const [ok, setOk] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setOk(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return ok;
}

/**
 * Fiche de l'objet choisi. Sur ordinateur, elle occupe la colonne de droite ;
 * sur mobile, elle monte du bas de l'écran et se ferme d'un geste.
 */
export const DetailPane: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  empty?: React.ReactNode;
  desktop: boolean;
  testId?: string;
}> = ({ open, onClose, children, empty, desktop, testId }) => {
  useEffect(() => {
    if (desktop || !open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desktop, open, onClose]);

  if (desktop) {
    return (
      <aside data-testid={testId} className="w-[300px] xl:w-[340px] 2xl:w-[380px] shrink-0 min-h-0 rounded-xl bg-[#211813] border border-[#33261D] flex flex-col overflow-hidden">
        {open ? children : <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-[#6B5A48]">{empty}</div>}
      </aside>
    );
  }
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 bg-black/60 cursor-default" />
      <div
        data-testid={testId}
        className="relative w-full max-h-[86dvh] rounded-t-2xl bg-[#211813] border-t border-[#33261D] flex flex-col overflow-hidden sheet-up"
      >
        <div className="flex justify-center pt-2">
          <span className="w-10 h-1 rounded-full bg-[#3A2C22]" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-[#18120E]/80 text-[#F3E9D8] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        {children}
      </div>
    </div>
  );
};

/** Une ligne « libellé … valeur ». */
export const Row: React.FC<{ label: React.ReactNode; value: React.ReactNode; tone?: 'up' | 'down' | 'gold' }> = ({
  label,
  value,
  tone,
}) => (
  <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
    <span className="text-[#A8957D]">{label}</span>
    <span
      className={`font-mono-num font-semibold text-right ${
        tone === 'up' ? 'text-[#4ADE80]' : tone === 'down' ? 'text-[#F87171]' : tone === 'gold' ? 'text-[#E8B54A]' : 'text-[#F3E9D8]'
      }`}
    >
      {value}
    </span>
  </div>
);

/* ---------- combattant en direct ---------- */

/**
 * Le combattant dessiné dans la cour, avec une arme ou des pièces essayées.
 * `flex` change de valeur pour lui faire prendre la pose.
 */
export const FighterPreview: React.FC<{
  brute: Brute;
  weapon?: WeaponId | null;
  gear?: EquippedGear;
  flex?: number;
  className?: string;
}> = ({ brute, weapon, gear, flex = 0, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const live = useRef({ brute, weapon, gear });
  live.current = { brute, weapon, gear };
  const flexT = useRef(0);
  useEffect(() => {
    if (flex) flexT.current = 0.55;
  }, [flex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const bg = new Image();
    let bgOk = false;
    bg.onload = () => (bgOk = true);
    bg.src = CELL_COURTYARD_BG;
    let W = 320;
    let H = 220;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(160, r.width || 320);
      H = Math.max(120, r.height || 220);
      const dpr = screenDpr();
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let raf = 0;
    let t = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.033);
      last = now;
      t += dt;
      flexT.current = Math.max(0, flexT.current - dt);
      const { brute: b, weapon: w, gear: g } = live.current;
      const layout = computeStageGroundLayout({
        canvasW: W,
        canvasH: H,
        imgGroundRatio: CELL_COURTYARD_GROUND_RATIO,
        targetGroundRatio: 0.86,
      });
      ctx.clearRect(0, 0, W, H);
      if (bgOk) {
        ctx.drawImage(bg, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);
        if (layout.foregroundFloorTop < H) {
          ctx.fillStyle = '#B87A3F';
          ctx.fillRect(0, layout.foregroundFloorTop - 1, W, H - layout.foregroundFloorTop + 2);
        }
      } else {
        ctx.fillStyle = '#2A1F18';
        ctx.fillRect(0, 0, W, H);
      }
      const wid = w ?? b.favoriteWeapon ?? b.weapons[0] ?? null;
      const fp = flexT.current > 0 ? Math.sin((flexT.current / 0.55) * Math.PI) : 0;
      const pose: FighterPose = {
        x: W * 0.5,
        y: fp * 10,
        facing: 1,
        scaleX: 1 + fp * 0.06,
        scaleY: 1 - fp * 0.04,
        bodyLean: 0.04 + Math.sin(t * 1.9) * 0.03 - fp * 0.14,
        walkCycle: 0,
        armSwing: -0.22 + Math.sin(t * 2.4) * 0.08 - fp * 0.85,
        offArmAngle: 0.25 + Math.cos(t * 2.2) * 0.08,
        breath: t * 3.4,
        expression: fp > 0.2 ? 'fierce' : 'idle',
        hitFlash: 0,
        furieAura: fp * 0.55,
        netted: false,
        koAngle: 0,
        capeWave: t * 4.6,
        classId: getBruteCombatClass(b).id,
        classCharges: 0,
      };
      const scale = Math.min(1.25, Math.max(0.7, H / 190));
      drawBruteFrontInk(ctx, pose, b.appearance, wid, layout.screenGroundY, scale, g ?? b.equippedGear, wid ? b.weaponUpgrades?.[wid] ?? 0 : 0);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={`block w-full ${className}`} />;
};
