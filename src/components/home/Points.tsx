import React, { useMemo, useState } from 'react';
import { Dices, Minus, Plus, Swords } from 'lucide-react';
import { COMBAT_CLASSES } from '../../game/balance';
import { QUIZ_KEYS, QUIZ_POINTS, Spread, StatKey, buildFor, neighbours } from '../../game/buildQuiz';
import { STAT_GUIDE_BY_KEY } from '../../game/gameGuide';
import type { BuildClassId } from '../../game/types';
import { LiveCanvas } from './LiveCanvas';
import { showOff } from './showOff';

/** Teintes lisibles sur le papier de la fiche. */
const TONE: Record<StatKey, string> = { hp: '#C8372D', strength: '#CC6A12', agility: '#2B8049', speed: '#1F6FA8', intelligence: '#7447B5' };
const START: Spread = { hp: 1, strength: 1, agility: 4, speed: 3, intelligence: 1 };
const placed = (s: Spread) => QUIZ_KEYS.reduce((a, k) => a + s[k], 0);

/** Met une caractéristique à cette valeur ; s'il manque des points, ils viennent de la plus haute des autres. */
function withValue(s: Spread, k: StatKey, value: number): Spread {
  const next = { ...s, [k]: Math.max(0, Math.min(QUIZ_POINTS, value)) };
  for (let over = placed(next) - QUIZ_POINTS; over > 0; over--) {
    const from = QUIZ_KEYS.filter((x) => x !== k).reduce((a, x) => (next[x] > next[a] ? x : a));
    next[from]--;
  }
  return next;
}

/** Une répartition au hasard, qui donne une autre voie que la précédente. */
function roll(s: Spread): Spread {
  const own = buildFor(s).id;
  for (let tries = 0; tries < 40; tries++) {
    const pull = QUIZ_KEYS.map(() => Math.random() ** 2 + 0.05);
    const sum = pull.reduce((a, x) => a + x, 0);
    const next: Spread = { hp: 0, strength: 0, agility: 0, speed: 0, intelligence: 0 };
    for (let i = 0; i < QUIZ_POINTS; i++) {
      let r = Math.random() * sum;
      const at = pull.findIndex((x) => (r -= x) < 0);
      next[QUIZ_KEYS[at < 0 ? 0 : at]]++;
    }
    if (buildFor(next).id !== own) return next;
  }
  return s;
}

const Row: React.FC<{ stat: StatKey; value: number; onChange: (v: number) => void }> = ({ stat, value, onChange }) => {
  const guide = STAT_GUIDE_BY_KEY[stat];
  const name = stat === 'hp' ? 'Points de vie' : guide.label;
  const step = 'comic-btn flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#1B120C] text-[#F6D588] hover:bg-[#33261D] disabled:cursor-default disabled:opacity-30';
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="poster text-[24px] sm:text-[27px]" style={{ color: TONE[stat] }}>
          {name}
        </h3>
        <span className="poster text-[24px] tabular-nums sm:text-[27px]">{value}</span>
      </div>
      <p className="mt-0.5 text-[13px] font-semibold leading-snug sm:text-sm">{guide.summary}</p>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" className={step} onClick={() => onChange(value - 1)} disabled={value === 0} aria-label={`Un point de moins : ${name}`}>
          <Minus className="h-5 w-5" strokeWidth={3} />
        </button>
        <div
          role="slider"
          tabIndex={0}
          aria-label={name}
          aria-valuemin={0}
          aria-valuemax={QUIZ_POINTS}
          aria-valuenow={value}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            onChange(value + d);
          }}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            onChange(Math.ceil(((e.clientX - box.left) / box.width) * QUIZ_POINTS));
          }}
          className="grid h-11 min-w-0 flex-1 cursor-pointer grid-cols-10 items-center gap-[3px] rounded-sm sm:gap-1"
        >
          {Array.from({ length: QUIZ_POINTS }, (_, i) => (
            <span key={i} className="h-6 border-2 border-[#1B120C] sm:h-7" style={{ backgroundColor: i < value ? TONE[stat] : '#E4CFA4' }} />
          ))}
        </div>
        <button type="button" className={step} onClick={() => onChange(value + 1)} disabled={value === QUIZ_POINTS} aria-label={`Un point de plus : ${name}`}>
          <Plus className="h-5 w-5" strokeWidth={3} />
        </button>
      </div>
    </li>
  );
};

interface PointsProps {
  /** premier passage : le bouton mène à la création, classe et voie déjà choisies */
  onCreate?: (classId: BuildClassId, build: string) => void;
}

/** Dix points à répartir : on essaie, et la page montre le combattant que cela donne. */
export const Points: React.FC<PointsProps> = ({ onCreate }) => {
  const [spread, setSpread] = useState<Spread>(START);
  const build = useMemo(() => buildFor(spread), [spread]);
  const near = useMemo(() => neighbours(spread), [spread]);
  const cls = COMBAT_CLASSES[build.classId];
  const live = useMemo(() => showOff(build.id, { tone: cls.auraColor }), [build.id, cls.auraColor]);
  const free = QUIZ_POINTS - placed(spread);

  return (
    <section id="style" className="scroll-mt-14 bg-[#21453F]">
      <div className="mx-auto max-w-[1264px] px-4 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-20">
        <div className="grid gap-x-12 gap-y-3 lg:grid-cols-[1.15fr_1fr] lg:items-end">
          <h2 className="poster text-[44px] text-[#FAF1E2] sm:text-6xl lg:text-[76px]">Dix points. Où les mettez-vous ?</h2>
          <p className="max-w-[56ch] text-base font-medium leading-relaxed text-[#DCE7DC] sm:text-lg lg:pb-1.5">
            Cinq caractéristiques, utiles à toutes les classes. C’est leur mélange qui décide de votre façon de gagner. Essayez : la fiche vous dit quel combattant vous seriez.
          </p>
        </div>

        <div className="mt-8 border-4 border-[#1B120C] bg-[#F3E3C3] text-[#1B120C] lg:mt-12 lg:grid lg:grid-cols-[7fr_5fr] lg:grid-rows-[auto_1fr]">
          {/* le résultat : il reste sous les yeux pendant qu'on touche aux points, sur téléphone aussi */}
          <div className="sticky top-[57px] z-10 flex border-b-4 border-[#1B120C] bg-[#1B120C] lg:static lg:col-start-2 lg:row-start-1 lg:block lg:border-b-0 lg:border-l-4 short:static">
            <div className="h-[136px] w-[128px] shrink-0 sm:h-[180px] sm:w-[200px] lg:h-[330px] lg:w-full">
              <LiveCanvas draw={live} version={build.id} label={`${build.name}, ${cls.name}`} />
            </div>
            <div className="flex min-w-0 flex-col justify-center px-4 py-2 text-[#FAF1E2] lg:px-7 lg:pb-0 lg:pt-5" aria-live="polite">
              <p className="text-[13px] font-bold text-[#C9B59C] sm:text-sm">Vous seriez</p>
              <p className="poster text-[31px] sm:text-[44px] lg:text-[56px]" style={{ color: cls.auraColor }}>
                {build.name}
              </p>
              <p className="mt-1 text-[13px] font-bold leading-snug sm:text-base">
                {cls.name}. {build.tagline}.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-7 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:p-9">
            <ul className="space-y-5 lg:space-y-6">
              {QUIZ_KEYS.map((k) => (
                <Row key={k} stat={k} value={spread[k]} onChange={(v) => setSpread((s) => withValue(s, k, v))} />
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:mt-7">
              <p className="min-w-0 flex-1 text-sm font-bold leading-snug">
                {free > 0 ? `Il vous reste ${free} point${free > 1 ? 's' : ''} à placer.` : 'Vos dix points sont placés : en ajouter un ici en retire un ailleurs.'}
              </p>
              <button
                type="button"
                onClick={() => setSpread(roll)}
                className="comic-btn flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#1B120C] px-4 font-display text-sm font-bold text-[#F6D588] hover:bg-[#33261D]"
              >
                <Dices className="h-5 w-5 shrink-0" />
                Au hasard
              </button>
            </div>
          </div>

          <div className="border-t-4 border-[#1B120C] bg-[#1B120C] px-4 pb-5 pt-4 text-[#FAF1E2] sm:px-7 lg:col-start-2 lg:row-start-2 lg:border-l-4 lg:border-t-0 lg:pb-7 lg:pt-3">
            <p className="text-[15px] font-medium leading-relaxed text-[#E6D5BE] lg:min-h-[4.9em]">{build.plan}</p>
            <p className="mt-4 text-[13px] font-bold text-[#C9B59C] sm:text-sm">Vous n’étiez pas loin de</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {near.map((n) => (
                <button
                  key={n.build.id}
                  type="button"
                  onClick={() => setSpread(n.spread)}
                  className="comic-btn flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#33261D] px-3 text-sm font-bold hover:bg-[#453427]"
                >
                  <span className="h-3 w-3 shrink-0" style={{ backgroundColor: COMBAT_CLASSES[n.build.classId].auraColor }} />
                  {n.build.name}
                </button>
              ))}
            </div>
            {onCreate && (
              <button
                type="button"
                onClick={() => onCreate(build.classId, build.id)}
                className="comic-btn mt-5 flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[#D94126] px-5 font-display text-lg font-extrabold text-[#FFF8EE] hover:bg-[#EA4C30]"
              >
                <Swords className="h-5 w-5 shrink-0" />
                Créer ce combattant
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
