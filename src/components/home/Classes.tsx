import React, { useMemo, useState } from 'react';
import { Swords } from 'lucide-react';
import { COMBAT_CLASSES, COMBAT_CLASS_LIST } from '../../game/balance';
import { standardBuild } from '../../game/builds';
import { CLASS_GUIDE_BY_ID } from '../../game/gameGuide';
import type { BuildClassId } from '../../game/types';
import { InkCanvas, Painter, SceneId } from './InkCanvas';
import { LiveCanvas } from './LiveCanvas';
import { TALL, WIDE, figure, shadow, voie } from './scenes';
import { showOff } from './showOff';

const GROUND: Record<BuildClassId, { scene: SceneId; at: number }> = {
  gladiateur: { scene: 'colosseum', at: 0.36 },
  berserker: { scene: 'canyon', at: 0.52 },
  archer: { scene: 'canyon', at: 0.16 },
  arcaniste: { scene: 'dojo', at: 0.24 },
  assassin: { scene: 'dojo', at: 0.72 },
};

/** Le visage de la classe, cadré sur le buste, pour les onglets. */
const bust =
  (classId: BuildClassId): Painter =>
  function* ({ ctx, w, h }) {
    const scale = Math.min(w / 92, h / 74);
    figure(ctx, voie(standardBuild(classId).id)(), { x: w / 2, ground: h + 62 * scale, scale, front: true });
    yield;
  };

/** Une voie : la première se montre, les autres restent en ombres chinoises. */
const card =
  (buildId: string, hidden: boolean, color: string): Painter =>
  function* (s) {
    const { ctx, w, h } = s;
    ctx.fillStyle = hidden ? '#33261D' : color;
    ctx.fillRect(0, 0, w, h);
    const ground = h - 12;
    const at = { x: w / 2, ground, scale: Math.min((ground - 8) / TALL, w / WIDE), front: true };
    if (hidden) shadow(s, '#140D09', '#E8B54A', (g) => figure(g, voie(buildId)(), at));
    else figure(ctx, voie(buildId)(), at);
    yield;
  };

interface ClassesProps {
  /** premier passage : le bouton mène à la création, classe déjà choisie */
  onCreate?: (classId: BuildClassId) => void;
}

/** Les cinq classes, une à la fois. On montre leur caractère ; leurs voies se devinent. */
export const Classes: React.FC<ClassesProps> = ({ onCreate }) => {
  const [active, setActive] = useState<BuildClassId>('gladiateur');
  const guide = CLASS_GUIDE_BY_ID[active];
  const color = COMBAT_CLASSES[active].auraColor;
  const tabs = useMemo(() => COMBAT_CLASS_LIST.map((c) => ({ id: c.id, name: c.name, color: c.auraColor, paint: bust(c.id) })), []);
  const cards = useMemo(() => guide.builds.map((b, i) => ({ b, hidden: i > 0, paint: card(b.id, i > 0, color) })), [guide, color]);
  const live = useMemo(() => showOff(standardBuild(active).id, GROUND[active]), [active]);

  return (
    <section id="classes" className="scroll-mt-14 bg-[#18120E]">
      <div className="mx-auto max-w-[1264px] px-4 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-20">
        <h2 className="poster text-[44px] text-[#FAF1E2] sm:text-6xl lg:text-[76px]">Qui serez-vous ?</h2>
        <p className="mt-3 max-w-[60ch] text-balance text-base font-medium leading-relaxed text-[#C9B59C] sm:text-lg">
          Cinq classes, et quatre voies pour jouer chacune. Deux gladiateurs ne se battent pas de la même façon.
        </p>

        <div role="tablist" aria-label="Classes" className="mt-8 grid grid-cols-5 gap-1.5 sm:gap-3">
          {tabs.map((c) => {
            const on = c.id === active;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="classe-choisie"
                onClick={() => setActive(c.id)}
                className="group min-w-0 cursor-pointer overflow-hidden rounded-xl border-[3px] text-center transition-colors"
                style={{ borderColor: on ? c.color : '#33261D', backgroundColor: on ? c.color : '#2A1F18' }}
              >
                <span className="block h-[62px] sm:h-[110px]">
                  <InkCanvas paint={c.paint} />
                </span>
                <span className={`block py-1.5 font-display text-[10px] font-extrabold leading-tight min-[24.3rem]:text-[11px] sm:py-2 sm:text-base ${on ? 'bg-[#1B120C] text-[#FAF1E2]' : 'bg-[#1B120C] text-[#C9B59C] group-hover:text-[#FAF1E2]'}`}>
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>

        <div id="classe-choisie" role="tabpanel" className="mt-4 grid gap-6 sm:mt-6 lg:grid-cols-12 lg:gap-10">
          <div className="h-[340px] overflow-hidden rounded-2xl border-[3px] border-[#33261D] sm:h-[420px] lg:col-span-5 lg:h-[500px]">
            <LiveCanvas draw={live} version={active} scenes={[GROUND[active].scene]} label={`${guide.name} en garde, puis en pleine attaque`} />
          </div>

          <div className="min-w-0 lg:col-span-7">
            <h3 className="poster text-[34px] sm:text-5xl" style={{ color }}>
              {guide.name}
            </h3>
            <p className="mt-2 text-lg font-semibold leading-snug text-[#FAF1E2] sm:text-xl">{guide.tagline}</p>
            <p className="mt-1.5 text-sm font-medium text-[#C9B59C] sm:text-base">{guide.weaponStyle}</p>

            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {cards.map(({ b, hidden, paint }) => (
                <li key={b.id} className="min-w-0 overflow-hidden rounded-xl bg-[#211813]">
                  <div className="h-[150px] sm:h-[190px]">
                    <InkCanvas paint={paint} version={b.id} label={hidden ? `${b.name}, dans l’ombre` : b.name} />
                  </div>
                  <div className="px-3 pb-3 pt-2.5">
                    <p className="poster text-xl leading-tight text-[#FAF1E2]">{b.name}</p>
                    <p className="mt-0.5 text-xs font-semibold leading-snug text-[#C9B59C]">{b.tagline}</p>
                  </div>
                </li>
              ))}
            </ul>

            {onCreate && (
              <button
                type="button"
                onClick={() => onCreate(active)}
                className="comic-btn mt-5 inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[#D94126] px-6 font-display text-lg font-extrabold text-[#FFF8EE] hover:bg-[#EA4C30] sm:w-auto"
              >
                <Swords className="h-5 w-5 shrink-0" />
                Créer mon {guide.name.toLowerCase()}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
