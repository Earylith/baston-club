import React, { useState } from 'react';
import { ChevronDown, Swords, X } from 'lucide-react';
import { GEAR, WEAPON_LIST } from '../game/catalog';
import { CLASS_GUIDE, COMBAT_GUIDE, ITEM_RULES, POINT_SCALE, RuleEntry, STANCE_GUIDE, STANCE_RULES, STAT_GUIDE, STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import type { ClassGuideEntry } from '../game/gameGuide';
import { describeSetTier, GEAR_SET_LIST, GearSetDef } from '../game/gearSets';
import { PROPERTIES, PROPERTY_IDS, PropertyGroup, PropertyId } from '../game/properties';
import { THEME_LIST, UNIQUE_GEAR } from '../game/themeGear';
import { BuildClassId } from '../game/types';
import { PropertyLines } from './Affinity';
import { GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { PanelTitle, TabDef, Tabs } from './kit';

export type GuideTab = 'classes' | 'stats' | 'items' | 'combat';

interface GameGuideModalProps {
  initialTab?: GuideTab;
  highlightClassId?: BuildClassId;
  /** niveau du combattant : les ensembles sont montrés à l'âge qui lui va */
  level?: number;
  /** rejouer le combat guidé du début (absent tant que le personnage n'est pas créé) */
  onReplayTraining?: () => void;
  onClose: () => void;
}

const TABS: TabDef<GuideTab>[] = [
  { id: 'classes', label: 'Classes et voies' },
  { id: 'stats', label: 'Caractéristiques' },
  { id: 'items', label: 'Objets' },
  { id: 'combat', label: 'Combat' },
];

const card = 'rounded-lg border border-[#33261D] bg-[#211813] p-3.5';

const StatTag: React.FC<{ stat: keyof typeof STAT_GUIDE_BY_KEY }> = ({ stat }) => (
  <span className="rounded-md bg-[#18120E] px-2 py-0.5 text-[11px] font-bold" style={{ color: STAT_GUIDE_BY_KEY[stat].color }}>
    {STAT_GUIDE_BY_KEY[stat].short}
  </span>
);

const Rules: React.FC<{ rules: readonly RuleEntry[] }> = ({ rules }) => (
  <div className="grid gap-2.5 md:grid-cols-2">
    {rules.map((r) => (
      <section key={r.title} className={card}>
        <h3 className="font-display text-sm font-extrabold" style={{ color: r.color }}>
          {r.title}
        </h3>
        <div className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#C9B59C]">
          {r.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      </section>
    ))}
  </div>
);

/* ---------- classes ---------- */

/** Une liste écrite comme une phrase : une seule majuscule, un point. */
const sentence = (list: readonly string[]) =>
  `${list.map((x, i) => (i > 0 && /^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ')}.`;

const ClassSheet: React.FC<{ c: ClassGuideEntry; mine: boolean; open: boolean; onToggle: () => void }> = ({ c, mine, open, onToggle }) => (
  <article className={`rounded-lg border ${open ? 'border-[#5A4535]' : 'border-[#33261D]'} bg-[#211813]`}>
    <button
      type="button"
      aria-expanded={open}
      data-testid={`guide-class-${c.id}`}
      onClick={onToggle}
      className="flex w-full cursor-pointer items-center gap-3 p-3.5 text-left"
    >
      <span className="h-10 w-1 shrink-0 rounded-sm" style={{ backgroundColor: c.accentColor }} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <strong className="font-display text-base font-extrabold text-[#F3E9D8]">{c.name}</strong>
          {mine && <span className="text-[11px] font-bold text-[#E8B54A]">Votre classe</span>}
          {c.keyStats.map((k) => (
            <StatTag key={k} stat={k} />
          ))}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-[#C9B59C]">{c.tagline}</span>
      </span>
      <ChevronDown className={`h-5 w-5 shrink-0 text-[#A8957D] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
    </button>

    {open && (
      <div className="space-y-4 px-3.5 pb-4">
        <dl className="grid gap-x-5 gap-y-2.5 text-xs leading-relaxed sm:grid-cols-2">
          {(
            [
              [`Passif : ${c.passiveName}`, c.passiveDetail],
              [`Spécial : ${c.ultimateName}`, c.ultimateDetail],
              [c.resourceName, c.howToCharge],
              ['Armes et main gauche', `${c.weaponStyle}. ${c.offhandAdvice}`],
              ['Ses forces', sentence(c.strengths)],
              ['Ses faiblesses', sentence(c.weaknesses)],
            ] as const
          ).map(([t, d]) => (
            <div key={t}>
              <dt className="font-bold text-[#F3E9D8]">{t}</dt>
              <dd className="text-[#C9B59C]">{d}</dd>
            </div>
          ))}
        </dl>
        <div>
          <PanelTitle>Ses quatre voies</PanelTitle>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {c.builds.map((b) => {
              const armes = WEAPON_LIST.filter((w) => w.build === b.id);
              return (
                <li key={b.id} className="rounded-lg bg-[#18120E] p-3">
                  <p className="font-display text-sm font-extrabold text-[#F3E9D8]">{b.name}</p>
                  <p className="text-xs font-semibold text-[#E8B54A]">{b.tagline}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#C9B59C]">{b.plan}</p>
                  {armes.length > 0 ? (
                    <span className="mt-2 flex flex-wrap gap-1">
                      {armes.map((w) => (
                        <span key={w.id} title={w.name} className="flex h-11 w-11 items-center justify-center rounded-md bg-[#211813]">
                          <WeaponIconSvg weaponId={w.id} size={38} />
                        </span>
                      ))}
                    </span>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-[#A8957D]">Avec les armes de la classe.</p>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-[#A8957D]">
            La voie se choisit à l’Atelier, onglet Entraînement. Elle est gratuite, se change quand vous voulez et n’interdit rien.
          </p>
        </div>
      </div>
    )}
  </article>
);

/* ---------- objets ---------- */

const GROUPS: { id: PropertyGroup; title: string }[] = [
  { id: 'degats', title: 'Propriétés de dégâts' },
  { id: 'survie', title: 'Propriétés de survie' },
  { id: 'ressource', title: 'Propriétés de ressource' },
];
/** « +X % de dégâts contre… (55 % au plus) » */
const propertyRule = (id: PropertyId): string => {
  const p = PROPERTIES[id];
  const cap = p.unit === '%' ? `${(Math.round(p.cap * 1000) / 10).toLocaleString('fr-FR')} %` : `${p.cap}`;
  return `${p.text(p.unit === '%' ? '+X %' : '+X')} (${cap} au plus)`;
};

/** L'ensemble à thème que ce combattant peut porter maintenant. */
function themeSetFor(theme: string, level: number): GearSetDef | undefined {
  const ages = GEAR_SET_LIST.filter((s) => s.theme === theme).sort((a, b) => (a.age ?? 0) - (b.age ?? 0));
  return [...ages].reverse().find((s) => s.levelRange[0] <= level) ?? ages[0];
}

const ItemsTab: React.FC<{ level: number }> = ({ level }) => (
  <div className="space-y-5">
    <Rules rules={ITEM_RULES} />

    <section className="space-y-2">
      <PanelTitle>Ensembles à thème, ouverts à toutes les classes</PanelTitle>
      <ul className="grid gap-2 md:grid-cols-2">
        {THEME_LIST.map((t) => {
          const set = themeSetFor(t.id, level);
          return (
            <li key={t.id} className={card}>
              <p className="font-display text-sm font-extrabold text-[#F3E9D8]">{t.name}</p>
              <p className="text-xs font-semibold text-[#E8B54A]">{t.focus}</p>
              {set && (
                <>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {set.itemIds.slice(0, 5).map((id) => (
                      <span key={id} title={GEAR[id].name} className="flex h-11 w-11 items-center justify-center rounded-md bg-[#18120E]">
                        <GearIconSvg gearId={id} slot={GEAR[id].slot} size={38} />
                      </span>
                    ))}
                  </span>
                  {set.bonuses.map((b) => (
                    <p key={b.requiredPieces} className="mt-1.5 text-xs leading-relaxed text-[#C9B59C]">
                      <strong className="text-[#F3E9D8]">{b.requiredPieces} pièces :</strong> {describeSetTier(b)}
                    </p>
                  ))}
                  <p className="mt-1.5 text-[11px] text-[#A8957D]">
                    Valeurs de l’{set.name.charAt(0).toLowerCase() + set.name.slice(1)}, dès le niveau {set.levelRange[0]}.
                  </p>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>

    <section className="space-y-2">
      <PanelTitle>Pièces uniques</PanelTitle>
      <ul className="grid gap-2 md:grid-cols-2">
        {Object.values(UNIQUE_GEAR)
          .sort((a, b) => (a.minLevel ?? 1) - (b.minLevel ?? 1))
          .map((g) => (
            <li key={g.id} className="flex items-start gap-3 rounded-lg border border-[#33261D] bg-[#211813] p-2.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-[#18120E]">
                <GearIconSvg gearId={g.id} slot={g.slot} size={48} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight text-[#F3E9D8]">{g.name}</span>
                <span className="block text-[11px] text-[#A8957D]">Niveau {g.minLevel ?? 1}</span>
                <PropertyLines props={g.props} className="mt-1" />
              </span>
            </li>
          ))}
      </ul>
    </section>

    {GROUPS.map((grp) => (
      <section key={grp.id} className="space-y-2">
        <PanelTitle>{grp.title}</PanelTitle>
        <ul className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">
          {PROPERTY_IDS.filter((id) => PROPERTIES[id].group === grp.id).map((id) => (
            <li key={id} className="text-xs leading-relaxed text-[#C9B59C]">
              <strong style={{ color: PROPERTIES[id].color }}>{PROPERTIES[id].name}</strong> : {propertyRule(id)}.
              <span className="block text-[#A8957D]">{PROPERTIES[id].tip}</span>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

/* ---------- caractéristiques ---------- */

const StatsTab: React.FC = () => (
  <div className="space-y-5">
    <p className="text-sm leading-relaxed text-[#C9B59C]">
      Toutes les classes peuvent monter les cinq caractéristiques, au même prix. Chacune sert à tout le monde ; les deux de votre voie rapportent{' '}
      <strong className="text-[#4ADE80]">1 point de plus</strong> à chaque niveau.
    </p>
    <div className="grid gap-2.5 md:grid-cols-2">
      {STAT_GUIDE.map((s) => (
        <section key={s.key} className={card}>
          <h3 className="font-display text-base font-extrabold" style={{ color: s.color }}>
            {s.label}
          </h3>
          <p className="mt-0.5 text-xs font-semibold leading-snug text-[#F3E9D8]">{s.summary}</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#C9B59C]">
            {s.effects.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] font-semibold leading-snug text-[#E8B54A]">{s.bestFor}</p>
        </section>
      ))}
    </div>

    <section className={card}>
      <h3 className="font-display text-base font-extrabold text-[#F3E9D8]">La règle des points</h3>
      <p className="mt-1 text-xs leading-relaxed text-[#C9B59C]">
        Critique, Esquive, Contre, Parade, Combo, Dégâts critiques, Vol de vie, Renvoi, Armure et Puissance des sorts s’additionnent en points. Il n’y a pas
        de plafond : chaque point compte, un peu moins que le précédent.
      </p>
      <dl className="mt-3 grid grid-cols-5 gap-1.5 text-center">
        {POINT_SCALE.map((p) => (
          <div key={p.points} className="rounded-md bg-[#18120E] px-1 py-2">
            <dt className="text-[11px] text-[#A8957D]">{p.points} pts</dt>
            <dd className="font-mono-num text-sm font-bold text-[#E8B54A]">{p.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs leading-relaxed text-[#A8957D]">Votre fiche, dans la Cellule, affiche toujours les deux : les points et ce qu’ils donnent.</p>
    </section>
  </div>
);

/* ---------- fenêtre ---------- */

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ initialTab = 'classes', highlightClassId, level = 1, onReplayTraining, onClose }) => {
  const [tab, setTab] = useState<GuideTab>(initialTab);
  const [open, setOpen] = useState<BuildClassId | null>(highlightClassId ?? 'gladiateur');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guide du jeu"
      data-testid="game-guide-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#4A3525] bg-[#18120E] text-[#F3E9D8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 pb-2 pt-3.5">
          <h2 className="mr-auto font-display text-xl font-extrabold">Guide du jeu</h2>
          {onReplayTraining && (
            <button
              type="button"
              data-testid="guide-replay-training"
              onClick={onReplayTraining}
              title="Rejouer le combat guidé du début"
              className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#E6A229] px-3 font-display text-[13px] font-extrabold text-[#1E130D] hover:bg-[#F3B43D]"
            >
              <Swords className="h-4 w-4 shrink-0" aria-hidden />
              Combat guidé
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#A8957D] hover:bg-[#2A1F18] hover:text-[#F3E9D8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <Tabs<GuideTab> tabs={TABS} value={tab} onChange={setTab} className="px-4 max-lg:grid max-lg:grid-cols-2" />
        <div key={tab} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {tab === 'classes' && (
            <div className="space-y-2">
              {CLASS_GUIDE.map((c) => (
                <ClassSheet
                  key={c.id}
                  c={c}
                  mine={highlightClassId === c.id}
                  open={open === c.id}
                  onToggle={() => setOpen((v) => (v === c.id ? null : c.id))}
                />
              ))}
            </div>
          )}
          {tab === 'stats' && <StatsTab />}
          {tab === 'items' && <ItemsTab level={level} />}
          {tab === 'combat' && (
            <div className="space-y-2.5">
              <Rules rules={COMBAT_GUIDE} />
              <section className={card}>
                <h3 className="font-display text-sm font-extrabold text-[#F3E9D8]">Postures de combat</h3>
                <div className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#C9B59C]">
                  {STANCE_GUIDE.map((s) => (
                    <p key={s.id}>
                      <strong className="text-[#F3E9D8]">{s.label}</strong> : {s.effect}
                    </p>
                  ))}
                  {STANCE_RULES.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
