import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Coins, Minus, Plus } from 'lucide-react';
import { getBruteCombatClass, getMaxTrainingForLevel, getRemainingTrainingForLevel } from '../game/balance';
import { getTrainingCost, LEGACY_HP_PER_POINT, LEVEL_UP_TUNING, planTraining, TrainStat } from '../game/bruteGenerator';
import { BUILD_CRAFT, buildOf, BuildDef, getClassBuilds } from '../game/builds';
import { WEAPONS } from '../game/catalog';
import { describeStatGain, StatGain } from '../game/combatStats';
import { ENCHANTS, GEMS } from '../game/crafting';
import { deNom } from '../game/describe';
import { CLASS_GUIDE_BY_ID } from '../game/gameGuide';
import { PROPERTIES } from '../game/properties';
import {
  applyRespec,
  getRespecCost,
  getSpentPoints,
  RESPEC_STATS,
  splitHpPoints,
  StatPoints,
  statsWithPoints,
  suggestPoints,
  sumPoints,
} from '../game/respec';
import { getStatAffinity } from '../game/statAffinity';
import { THEMES } from '../game/themeGear';
import { Brute, BruteStats, WeaponDef } from '../game/types';
import { getShowStatHints, setShowStatHints } from '../game/uiPrefs';
import { WeaponAffinity } from './Affinity';
import { WeaponIconSvg } from './BrutePortraitSvg';
import { STAT_COLOR } from './FullCombatStatsPanel';
import { Btn, Chip } from './kit';

/**
 * Entraînement : c'est ici qu'on construit son combattant. La voie donne une direction, les séances
 * ajoutent des points contre de l'or, et la redistribution permet de tout reprendre.
 * Chaque chiffre affiché vient de la fiche de combat du joueur (describeStatGain) : ce que l'écran
 * annonce est ce que le combat applique.
 */
const LABEL: Record<TrainStat, string> = {
  hp: 'Points de vie',
  strength: 'Force',
  agility: 'Agilité',
  speed: 'Rapidité',
  intelligence: 'Intelligence',
};
const SHORT: Record<TrainStat, string> = { ...LABEL, hp: 'PV' };
const BATCHES = [1, 5, 10] as const;

interface TrainingCampProps {
  brute: Brute;
  onUpdateBrute: (updated: Brute) => void;
  onFeedback: (msg: string) => void;
  /** petit coup donné par le combattant de la scène, avec le bruit des pièces */
  onTrained: () => void;
  onClickSound: () => void;
}

/** « Dégâts par coup 45,2 → 45,9 », une ligne par valeur de la fiche qui bouge. */
const Gains: React.FC<{ gains: StatGain[]; className?: string }> = ({ gains, className = '' }) => (
  <ul className={`flex flex-wrap gap-x-4 gap-y-0.5 text-xs leading-snug text-[#A8957D] ${className}`}>
    {gains.map((g) => (
      <li key={g.key}>
        {g.label}{' '}
        <span className="whitespace-nowrap font-mono-num">
          <span className="text-[#C9B59C]">{g.before}</span> →{' '}
          <strong className={g.better ? 'text-[#4CC38A]' : 'text-[#F87171]'}>{g.after}</strong>
        </span>
      </li>
    ))}
  </ul>
);

const Title: React.FC<{ children: React.ReactNode; right?: React.ReactNode }> = ({ children, right }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
    <h2 className="font-display text-base font-extrabold text-[#F3E9D8]">{children}</h2>
    {right && <p className="text-xs text-[#A8957D] leading-snug">{right}</p>}
  </div>
);

/* ---------- la voie ---------- */

const VoieDetail: React.FC<{ voie: BuildDef; brute: Brute }> = ({ voie, brute }) => {
  const armes = useMemo(
    () => (Object.values(WEAPONS) as WeaponDef[]).filter((w) => w.build === voie.id).sort((a, b) => (a.minLevel ?? 1) - (b.minLevel ?? 1)),
    [voie.id]
  );
  const craft = BUILD_CRAFT[voie.id];
  const facts: [string, string][] = [
    ['À monter en priorité', voie.main.map((s) => SHORT[s]).join(' et ')],
    ['Ensembles à thème', voie.sets.map((s) => THEMES[s]?.name).filter(Boolean).join(', ')],
    ['Propriétés à chercher', voie.props.map((p) => PROPERTIES[p].name).join(', ')],
    ['Gemmes et runes', [...craft.gems.map((g) => GEMS[g].name), ...craft.runes.map((r) => ENCHANTS[r].name)].join(', ')],
  ];
  return (
    <div data-testid="voie-detail" className="rounded-xl border border-[#33261D] bg-[#211813] p-3.5 space-y-3">
      <p className="text-[13px] leading-relaxed text-[#E6D5BE]">{voie.plan}</p>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] font-semibold text-[#A8957D]">{k}</dt>
            <dd className="text-[13px] font-semibold leading-snug text-[#F3E9D8]">{v}</dd>
          </div>
        ))}
      </dl>
      {armes.length > 0 ? (
        <div>
          <p className="text-[11px] font-semibold text-[#A8957D]">Ses quatre armes, à l’arsenal et en Boutique</p>
          <ul className="mt-1.5 grid grid-cols-2 gap-1.5 md:grid-cols-4">
            {armes.map((w) => {
              const mine = brute.weapons.includes(w.id);
              return (
                <li key={w.id} className="flex flex-col gap-1.5 rounded-lg bg-[#18120E] p-2">
                  <span className="flex items-center gap-2">
                    <WeaponIconSvg weaponId={w.id} size={44} />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold leading-tight text-[#F3E9D8]">{w.name}</span>
                      <span className={`block text-[11px] ${mine ? 'text-[#4CC38A]' : 'text-[#958169]'}`}>
                        {mine ? 'Possédée' : `Niveau ${w.minLevel ?? 1}`}
                      </span>
                    </span>
                  </span>
                  <WeaponAffinity weapon={w} />
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-xs leading-snug text-[#A8957D]">
          Ses armes sont celles de la classe : {CLASS_GUIDE_BY_ID[voie.classId].weaponStyle.toLowerCase()}.
        </p>
      )}
    </div>
  );
};

/* ---------- l'écran ---------- */

export const TrainingCamp: React.FC<TrainingCampProps> = ({ brute, onUpdateBrute, onFeedback, onTrained, onClickSound }) => {
  const classId = getBruteCombatClass(brute).id;
  const voies = useMemo(() => getClassBuilds(classId), [classId]);
  const voie = buildOf(classId, brute.build);

  const remaining = getRemainingTrainingForLevel(brute);
  const max = getMaxTrainingForLevel(brute.level);
  const [batch, setBatch] = useState<(typeof BATCHES)[number]>(1);
  const [hints, setHints] = useState(() => getShowStatHints());

  const spent = useMemo(() => getSpentPoints(brute), [brute]);
  const total = sumPoints(spent);
  const [draft, setDraft] = useState<StatPoints | null>(null);
  const redistributionRef = useRef<HTMLElement | null>(null);
  useEffect(() => setDraft(null), [brute.id, brute.level, brute.stats]);

  /** les points placés s'éloignent-ils de la voie choisie ? */
  const offTrack = useMemo(() => {
    if (total < 12) return false;
    const wish = suggestPoints(brute, brute.build, total);
    return RESPEC_STATS.reduce((n, k) => n + Math.abs(wish[k] - spent[k]), 0) / (2 * total) > 0.34;
  }, [brute, spent, total]);

  const pickVoie = (b: BuildDef) => {
    onClickSound();
    if (b.id === voie.id) return;
    onUpdateBrute({ ...brute, build: b.id });
    onFeedback(`Voie choisie : ${b.name}`);
  };
  const openDraft = (points: StatPoints) => {
    onClickSound();
    setDraft(points);
    window.setTimeout(() => redistributionRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  };

  const rows = useMemo(
    () =>
      RESPEC_STATS.map((key) => {
        const plan = planTraining(brute, key, batch);
        const unit = key === 'hp' ? LEVEL_UP_TUNING.trainHpPerPoint : 1;
        const gain = plan.gain || unit;
        return {
          key,
          aff: getStatAffinity(classId, key, brute.build),
          plan,
          gain,
          cost: plan.cost || getTrainingCost(key, brute.stats[key], classId),
          gains: describeStatGain(brute, { [key]: gain }),
        };
      }),
    [brute, batch, classId]
  );
  const held = brute.favoriteWeapon && brute.weapons.includes(brute.favoriteWeapon) ? WEAPONS[brute.favoriteWeapon] : null;

  return (
    <div data-testid="training-camp" className="space-y-6">
      {/* 1. la voie */}
      <section className="space-y-2.5">
        <Title right="Gratuit : vous en changez quand vous voulez.">Votre voie</Title>
        <div role="radiogroup" aria-label="Voie" className="grid grid-cols-2 gap-2 xl:grid-cols-4">
          {voies.map((b) => {
            const on = b.id === voie.id;
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-testid={`voie-${b.id}`}
                onClick={() => pickVoie(b)}
                className={`relative rounded-xl border px-3 py-2.5 text-left cursor-pointer transition-colors ${
                  on ? 'border-[#E8B54A] bg-[#2A1F18]' : 'border-[#33261D] bg-[#1B1410] hover:border-[#5A4535]'
                }`}
              >
                <span className={`block pr-5 font-display text-[15px] font-extrabold leading-tight ${on ? 'text-[#FFFBF2]' : 'text-[#E6D5BE]'}`}>
                  {b.name}
                </span>
                <span className={`mt-0.5 block text-xs leading-snug ${on ? 'text-[#E8B54A]' : 'text-[#A8957D]'}`}>{b.tagline}</span>
                {on && <Check className="absolute right-2.5 top-3 h-4 w-4 text-[#E8B54A]" strokeWidth={3} aria-hidden />}
              </button>
            );
          })}
        </div>
        <VoieDetail voie={voie} brute={brute} />
        <p className="text-xs leading-snug text-[#A8957D]">
          La voie oriente les points donnés à chaque niveau, ajoute 1 point à l’entraînement {deNom(SHORT[voie.main[0]])} et{' '}
          {deNom(SHORT[voie.main[1]])} quand vous montez de niveau, et fait sortir plus souvent les objets qui lui vont. Elle n’interdit
          rien.
        </p>
        {offTrack && !draft && (
          <div data-testid="voie-decalage" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#5A4535] bg-[#2A1F18] px-3.5 py-2.5">
            <p className="min-w-0 flex-1 basis-[220px] text-[13px] leading-snug text-[#E6D5BE]">
              Vos points ne suivent pas encore la voie {voie.name}.
            </p>
            <Btn size="sm" kind="gold" onClick={() => openDraft(suggestPoints(brute, brute.build, total))}>
              Voir la répartition conseillée
            </Btn>
          </div>
        )}
      </section>

      {/* 2. les séances */}
      <section className="space-y-2.5">
        <Title
          right={
            <>
              <span className="font-mono-num font-semibold text-[#F3E9D8]">{remaining}</span> à faire sur{' '}
              <span className="font-mono-num">{max}</span>, 2 de plus à chaque niveau
            </>
          }
        >
          Séances d’entraînement
        </Title>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Séances à la fois" className="flex flex-wrap items-center gap-1.5">
            {BATCHES.map((n) => (
              <Chip key={n} active={batch === n} onClick={() => { onClickSound(); setBatch(n); }}>
                {n === 1 ? '1 séance' : `${n} d’un coup`}
              </Chip>
            ))}
          </div>
          <button
            type="button"
            data-testid="toggle-camp-stat-hints"
            onClick={() => {
              onClickSound();
              setHints((h) => {
                setShowStatHints(!h);
                return !h;
              });
            }}
            className="min-h-8 cursor-pointer px-1 text-xs font-semibold text-[#C9B59C] underline underline-offset-4 hover:text-[#F3E9D8]"
          >
            {hints ? 'Masquer les conseils' : 'Afficher les conseils'}
          </button>
        </div>
        {held && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8957D]">
            <span>
              En main, <span className="font-semibold text-[#E6D5BE]">{held.name}</span> tire ses dégâts de :
            </span>
            <WeaponAffinity weapon={held} />
          </div>
        )}
        <ul className="overflow-hidden rounded-xl border border-[#33261D] bg-[#211813]">
          {rows.map((r, idx) => {
            const ok = r.plan.sessions > 0;
            return (
              <li key={r.key} className={`px-3.5 py-3 ${idx % 2 ? 'bg-[#1C1511]' : ''}`}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-bold text-[#F3E9D8]">{LABEL[r.key]}</span>
                      <span className="font-mono-num text-lg font-extrabold leading-none" style={{ color: STAT_COLOR[r.key] }}>
                        {brute.stats[r.key]}
                      </span>
                      <span className="text-[11px] font-bold" style={{ color: r.aff.color }}>{r.aff.badge}</span>
                    </p>
                    {hints && <p className="mt-0.5 text-xs leading-snug text-[#C9B59C]">{r.aff.buildTip}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={!ok}
                    data-testid={`train-${r.key}`}
                    onClick={() => {
                      onUpdateBrute(r.plan.brute);
                      onTrained();
                      onFeedback(`${SHORT[r.key]} +${r.plan.gain}`);
                    }}
                    className={`inline-flex min-h-[40px] min-w-[124px] shrink-0 items-center justify-between gap-2 rounded-lg border px-3 text-[13px] font-bold ${
                      ok
                        ? 'cursor-pointer border-[#4A3828] bg-[#2A1F18] text-[#F3E9D8] hover:bg-[#33261D] active:translate-y-px'
                        : 'cursor-not-allowed border-[#2A1F18] bg-transparent text-[#958169]'
                    }`}
                  >
                    {remaining === 0 ? (
                      <span className="w-full text-center">Complet</span>
                    ) : (
                      <>
                        <span className={ok ? 'text-[#4CC38A]' : ''}>+{r.gain}{r.key === 'hp' ? ' PV' : ''}</span>
                        <span className={`inline-flex items-center gap-1 font-mono-num ${ok ? 'text-[#E8B54A]' : ''}`}>
                          <Coins className="h-3.5 w-3.5" />
                          {r.cost.toLocaleString('fr-FR')}
                        </span>
                      </>
                    )}
                  </button>
                </div>
                <Gains gains={r.gains} className="mt-1.5" />
              </li>
            );
          })}
        </ul>
        {remaining === 0 && (
          <p className="text-xs text-[#A8957D]">Toutes les séances de ce niveau sont faites. Le prochain niveau en apporte 2.</p>
        )}
      </section>

      {/* 3. reprendre ses points */}
      {total > 0 && (
        <section ref={redistributionRef} data-testid="redistribution" className="space-y-2.5 pb-2">
          <Title right={<><span className="font-mono-num font-semibold text-[#F3E9D8]">{total}</span> points placés par vos niveaux et vos séances</>}>
            Redistribuer vos points
          </Title>
          {draft ? (
            <Redistribution
              brute={brute}
              voie={voie}
              total={total}
              spent={spent}
              draft={draft}
              onDraft={setDraft}
              onCancel={() => { onClickSound(); setDraft(null); }}
              onApply={(b) => {
                setDraft(null);
                onUpdateBrute(b);
                onTrained();
                onFeedback('Points redistribués');
              }}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#33261D] bg-[#211813] px-3.5 py-3">
              <p className="min-w-0 flex-1 basis-[240px] text-[13px] leading-snug text-[#C9B59C]">
                Reprenez tous vos points et replacez-les comme vous voulez : aucun n’est perdu.{' '}
                {getRespecCost(brute) === 0
                  ? 'La première fois est gratuite.'
                  : `Cela coûte ${getRespecCost(brute).toLocaleString('fr-FR')} or.`}
              </p>
              <Btn data-testid="redistribution-open" onClick={() => openDraft(spent)}>Redistribuer</Btn>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

/* ---------- la redistribution ---------- */

const Redistribution: React.FC<{
  brute: Brute;
  voie: BuildDef;
  total: number;
  spent: StatPoints;
  draft: StatPoints;
  onDraft: (p: StatPoints) => void;
  onCancel: () => void;
  onApply: (b: Brute) => void;
}> = ({ brute, voie, total, spent, draft, onDraft, onCancel, onApply }) => {
  const left = total - sumPoints(draft);
  const next = useMemo(() => statsWithPoints(brute, draft), [brute, draft]);
  const gains = useMemo(() => {
    const delta: Partial<BruteStats> = {};
    for (const k of RESPEC_STATS) delta[k] = next[k] - brute.stats[k];
    return describeStatGain(brute, delta);
  }, [brute, next]);
  const cost = getRespecCost(brute);
  const oldHpPoints = splitHpPoints(brute).old;
  const changed = RESPEC_STATS.some((k) => draft[k] !== spent[k]);
  const set = (k: TrainStat, v: number) =>
    onDraft({ ...draft, [k]: Math.max(0, Math.min(draft[k] + left, Math.round(v))) });
  const step = 'grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#4A3828] bg-[#2A1F18] text-[#F3E9D8] disabled:border-[#2A1F18] disabled:bg-transparent disabled:text-[#5A4535] enabled:cursor-pointer enabled:hover:bg-[#33261D]';

  const block =
    left > 0
      ? `Encore ${left} point${left > 1 ? 's' : ''} à placer`
      : !changed
        ? 'Rien n’a changé'
        : brute.gold < cost
          ? `Il manque ${(cost - brute.gold).toLocaleString('fr-FR')} or`
          : null;

  return (
    <div className="space-y-3 rounded-xl border border-[#5A4535] bg-[#211813] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Chip onClick={() => onDraft(suggestPoints(brute, brute.build, total))}>Répartir pour la voie {voie.name}</Chip>
        <Chip onClick={() => onDraft({ hp: 0, strength: 0, agility: 0, speed: 0, intelligence: 0 })}>Tout reprendre</Chip>
        <Chip onClick={() => onDraft({ ...spent })}>Remettre comme avant</Chip>
      </div>
      <p aria-live="polite" className={`text-[13px] font-semibold ${left > 0 ? 'text-[#E8B54A]' : 'text-[#A8957D]'}`}>
        <span className="font-mono-num">{left}</span> point{left > 1 ? 's' : ''} à placer
      </p>
      <ul className="space-y-2.5">
        {RESPEC_STATS.map((k) => {
          const diff = next[k] - brute.stats[k];
          return (
            <li key={k} className="grid grid-cols-1 gap-1 sm:grid-cols-[170px_minmax(0,1fr)] sm:items-center sm:gap-3">
              <p className="flex items-baseline justify-between gap-2 sm:justify-start">
                <span className="text-[13px] font-bold text-[#F3E9D8]">{LABEL[k]}</span>
                <span className="font-mono-num text-[13px] font-bold" style={{ color: STAT_COLOR[k] }}>
                  {next[k]}
                  {diff !== 0 && (
                    <span className={`ml-1.5 text-xs ${diff > 0 ? 'text-[#4CC38A]' : 'text-[#F87171]'}`}>
                      {diff > 0 ? '+' : '−'}{Math.abs(diff)}
                    </span>
                  )}
                </span>
              </p>
              <div className="flex items-center gap-2">
                <button type="button" aria-label={`Retirer un point : ${LABEL[k]}`} disabled={draft[k] <= 0} onClick={() => set(k, draft[k] - 1)} className={step}>
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={total}
                  value={draft[k]}
                  aria-label={`Points en ${LABEL[k]}`}
                  data-testid={`redistribution-${k}`}
                  onChange={(e) => set(k, Number(e.target.value))}
                  className="h-10 min-w-0 flex-1 cursor-pointer"
                  style={{ accentColor: STAT_COLOR[k] }}
                />
                <button type="button" aria-label={`Ajouter un point : ${LABEL[k]}`} disabled={left <= 0} onClick={() => set(k, draft[k] + 1)} className={step}>
                  <Plus className="h-4 w-4" />
                </button>
                <span className="w-9 text-right font-mono-num text-sm font-bold text-[#F3E9D8]">{draft[k]}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {oldHpPoints > 0 && (
        <p className="text-xs leading-snug text-[#A8957D]">
          Vos {oldHpPoints} premiers points de vie datent d’avant la mise à jour : ils valent {LEGACY_HP_PER_POINT} PV chacun au lieu de{' '}
          {LEVEL_UP_TUNING.trainHpPerPoint}, tant qu’ils restent en PV.
        </p>
      )}
      {changed && gains.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-[#A8957D]">Ce que votre fiche devient{left > 0 ? ' avant les derniers points' : ''}</p>
          <Gains gains={gains} className="mt-1" />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Btn kind="quiet" onClick={onCancel}>Annuler</Btn>
        <Btn
          kind="primary"
          data-testid="redistribution-apply"
          disabled={block !== null}
          onClick={() => {
            const out = applyRespec(brute, draft);
            if (out) onApply(out);
          }}
        >
          {block ?? (cost === 0 ? 'Appliquer, gratuit' : `Appliquer pour ${cost.toLocaleString('fr-FR')} or`)}
        </Btn>
      </div>
    </div>
  );
};
