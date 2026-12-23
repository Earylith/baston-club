import React from 'react';
import { BOSSES } from '../../game/catalog';
import { InkCanvas, Painter } from './InkCanvas';
import { champion, figure, shadow } from './scenes';

/** La place de chacun des huit : [de gauche à droite, recul, taille]. Les plus proches sont aux deux bouts. */
type Place = [x: number, back: number, size: number];
const WIDE_ROW: Place[] = [
  [0.352, 58, 0.72],
  [0.648, 58, 0.72],
  [0.262, 40, 0.8],
  [0.738, 40, 0.8],
  [0.165, 20, 0.9],
  [0.835, 20, 0.9],
  [0.062, 0, 1.02],
  [0.938, 0, 1.02],
];
const TWO_ROWS: Place[] = [
  [0.36, 86, 0.66],
  [0.64, 86, 0.66],
  [0.12, 80, 0.7],
  [0.88, 80, 0.7],
  [0.25, 44, 0.8],
  [0.75, 44, 0.8],
  [0.02, 24, 0.9],
  [0.98, 24, 0.9],
];

/** Gorgon à la lumière des braseros ; les huit autres attendent dans le noir. */
const wall: Painter = function* (s) {
  const { ctx, w, h, backdrop } = s;
  const wide = w > 860;
  const ground = h - (wide ? 34 : 26);
  backdrop('dojo', ground - (wide ? 40 : 60), wide ? 0.5 : 0.52, wide ? 1 : 1.05);
  yield;
  const scale = wide ? Math.min(h * 0.43, 330) / 150 : Math.min(h * 0.44, w * 0.62) / 150;
  const others = BOSSES.slice(1);
  const places = wide ? WIDE_ROW : TWO_ROWS;
  for (let i = 0; i < others.length; i++) {
    const [x, back, size] = places[i];
    const who = champion(others[i].id)();
    shadow(s, '#0F0C18', '#8E7BC4', (g) => figure(g, who, { x: w * x, ground: ground - back * (wide ? 1 : scale * 0.5), scale: scale * size, front: true, pose: { breath: i, capeWave: i } }));
    yield;
  }
  figure(ctx, champion(BOSSES[0].id)(), { x: w * 0.5, ground, scale: scale * (wide ? 1.08 : 1.02), front: true, pose: { breath: 1.4 } });
};

/** Les neuf champions : le premier se montre, les autres se devinent. */
export const Champions: React.FC = () => (
  <section id="champions" className="relative isolate scroll-mt-14 overflow-hidden bg-[#1C1930]">
    <div className="absolute inset-0 -z-10">
      <InkCanvas paint={wall} scenes={['dojo']} label={`${BOSSES[0].name} dans la lumière ; derrière, les ombres des huit autres champions`} />
    </div>
    <div className="mx-auto flex min-h-[640px] max-w-[1264px] flex-col px-4 pb-10 pt-12 text-center sm:px-8 lg:min-h-[760px] lg:pt-16">
      <h2 className="poster mx-auto max-w-[14ch] text-[44px] text-[#FAF1E2] sm:text-6xl lg:max-w-none lg:text-[76px]">En PvE, neuf champions vous attendent</h2>
      <p className="mx-auto mt-4 max-w-[62ch] text-balance text-base font-semibold leading-relaxed text-[#EADFF5] sm:text-lg">
        Ici, pas d’autres joueurs : c’est vous contre le jeu, un champion après l’autre. À la moitié de leurs PV, ils changent de façon de se battre. {BOSSES[0].name} ouvre le bal, à la portée des débutants.
      </p>
    </div>
  </section>
);
