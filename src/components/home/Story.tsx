import React from 'react';
import { MAX_LEVEL } from '../../game/balance';
import type { BruteAppearance } from '../../game/types';
import { InkCanvas, Painter } from './InkCanvas';
import { Figure, TALL, WIDE, beast, figure, freeze, shadow, voie } from './scenes';
import { gearOfSet } from './showcase';

/** L'héroïne de la planche : la même, de la première à la dernière case. */
const FACE = {
  skinColor: '#E6B185',
  hairStyle: 'braid',
  hairColor: '#C43824',
  outfitStyle: 'nomad',
  primaryColor: '#2E7D4F',
  secondaryColor: '#E6B85C',
  accessory: 'none',
  build: 'agile',
  beardStyle: 'none',
  warPaint: 'none',
  eyeColor: '#2F6B4F',
} as BruteAppearance;
const heroine = (weapon: string, set?: string): Figure => ({ appearance: FACE, weapon, gear: set ? gearOfSet(set) : {}, classId: 'archer' });

/** 1. Une recrue dans la cour, et derrière elle ceux qu'elle aurait pu être. */
const recruit: Painter = function* (s) {
  const { ctx, w, h, backdrop } = s;
  const ground = h - 30;
  backdrop('cour', ground - 6, 0.5, 1.12);
  yield;
  const scale = Math.min((ground - 84) / 126, w / 236);
  const others: [string, number][] = [
    ['gladiateur_colosse', 0.115],
    ['berserker_ravageur', 0.29],
    ['arcaniste_elementaliste', 0.72],
    ['assassin_ombre', 0.885],
  ];
  for (const [id, x] of others) {
    shadow(s, '#3A281E', '#F2C979', (g) => figure(g, voie(id)(), { x: w * x, ground: ground - 14 * scale, scale: scale * 0.72, front: true }));
    yield;
  }
  figure(ctx, heroine('arc_court'), { x: w * 0.5, ground, scale, front: true });
};

/** 3. La même combattante à quatre moments de sa vie ; le dernier reste à découvrir. */
const rise: Painter = function* (s) {
  const { ctx, w, h, backdrop } = s;
  const ground = h - 44;
  backdrop('canyon', ground - 4, 0.42, 1.1);
  yield;
  const col = w / 4;
  const scale = Math.min((ground - 92) / 138, col / 98);
  const steps: [weapon: string, set: string | undefined, size: number, stage: number | null][] = [
    ['arc_court', undefined, 0.84, null],
    ['arc_chasse', 'rod_v2', 0.92, 0],
    ['arc_foudre', 'rod_v4', 1, 2],
    ['arc_cristal_lunaire', 'rod_v5', 1.12, 3],
  ];
  for (let i = 0; i < steps.length; i++) {
    const [weapon, set, size, stage] = steps[i];
    const x = col * (i + 0.5) + (stage === null ? 0 : col * 0.1);
    const paint = (g: CanvasRenderingContext2D) => {
      if (stage !== null) beast(g, 'loup', x - col * 0.34, ground - 3, scale * (0.5 + i * 0.06), stage);
      figure(g, heroine(weapon, set), { x, ground, scale: scale * size, front: true, pose: { breath: 1 + i } });
    };
    if (i === 3) shadow(s, '#1B120C', '#F6D588', paint);
    else paint(ctx);
    yield;
  }
};

/** 4. Trois rivaux sur le podium. */
const podium: Painter = function* ({ ctx, w, h, backdrop }) {
  const floor = h - 20;
  backdrop('colosseum', floor - 10, 0.55, 1.05);
  yield;
  const step = Math.min(w * 0.27, 150);
  const mid = w * 0.5;
  const unit = Math.min(h * 0.1, 40);
  const places: [who: string, x: number, height: number, rank: string, color: string][] = [
    ['berserker_ravageur', mid + step, unit * 1.05, '3', '#C77B3A'],
    ['arcaniste_chronomage', mid - step, unit * 1.7, '2', '#C9D3DE'],
    ['gladiateur_paladin', mid, unit * 2.5, '1', '#E8B54A'],
  ];
  const scale = Math.min((floor - unit * 2.5 - 78) / 140, step / 108);
  for (const [who, x, height, rank, color] of places) {
    const top = floor - height;
    figure(ctx, voie(who)(), { x, ground: top + 3, scale, front: true });
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1B120C';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.rect(x - step / 2 + 2, top, step - 4, height + 30);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(27,18,12,.2)';
    ctx.fillRect(x - step / 2 + 4, top + 2, 9, height + 26);
    ctx.fillStyle = '#1B120C';
    ctx.font = `800 ${Math.round(unit * 0.92)}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(rank, x, top + 5);
    yield;
  }
};

const duel = freeze({
  left: [heroine('arc_chasse', 'rod_v2'), 'archer_tireur'],
  right: [voie('berserker_ogre')(), 'berserker_ogre'],
  level: 12,
  arena: 'colosseum',
  seed: 5,
  when: (e) => e.actor === 'left' && !!e.damage && !e.isDodged && !e.isBlocked && e.type !== 'pet_attack',
  after: 30,
  inset: 60,
});

interface StepProps {
  n: number;
  title: string;
  text: string;
  className: string;
  noteClassName?: string;
  children: React.ReactNode;
}

/** Une case numérotée : la scène, puis son cartouche. */
const Step: React.FC<StepProps> = ({ n, title, text, className, noteClassName = '', children }) => (
  <li className={`case ${className}`}>
    <div className="case-in bg-[#C9A06A]">
      {children}
      <div className={`cartouche absolute left-0 top-0 max-w-[min(390px,94%)] border-l-0 border-t-0 px-3.5 py-2.5 ${noteClassName}`}>
        <h3 className="poster text-[23px] sm:text-[27px]">
          <span className="mr-2 text-[#B9321A]">{n}</span>
          {title}
        </h3>
        <p className="mt-1 text-[13px] font-semibold leading-snug sm:text-sm">{text}</p>
      </div>
    </div>
  </li>
);

/** Le jeu raconté en quatre cases : créer, se battre, progresser, se faire un nom. */
export const Story: React.FC = () => (
  <section id="concept" className="scroll-mt-14 bg-[#F3E3C3] text-[#1B120C]">
    <div className="mx-auto max-w-[1264px] px-4 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-20">
      <div className="grid gap-x-12 gap-y-3 lg:grid-cols-[1.15fr_1fr] lg:items-end">
        <h2 className="poster text-[44px] sm:text-6xl lg:text-[76px]">Votre combattant contre tous les autres</h2>
        <p className="max-w-[56ch] text-base font-medium leading-relaxed sm:text-lg lg:pb-1.5">
          Vous façonnez un combattant, puis vous l’envoyez dans l’arène affronter ceux des autres joueurs : le PvP est le cœur du jeu. Chaque victoire le rend plus fort. Et quand vous fermez la page, les autres peuvent toujours venir le défier.
        </p>
      </div>

      <ol className="mt-9 grid gap-3.5 lg:mt-12 lg:grid-cols-12">
        <Step
          n={1}
          title="Créez-le"
          text="Une classe, un visage, des couleurs, un nom. En une minute, il existe."
          className="h-[330px] lg:col-span-5 lg:h-[430px]"
        >
          <InkCanvas paint={recruit} scenes={['cour']} label="Une jeune archère dans la cour ; derrière elle, les ombres des autres classes" />
        </Step>
        <Step
          n={2}
          title="Envoyez-le se battre"
          text="Prenez les commandes et choisissez chaque coup, ou regardez-le faire. Un combat dure environ une minute."
          className="h-[330px] lg:col-span-7 lg:h-[430px]"
        >
          <InkCanvas paint={duel} scenes={['colosseum']} label="L’archère touche un berserker deux fois plus large qu’elle" />
        </Step>
        <Step
          n={3}
          title="Rendez-le redoutable"
          text="À chaque niveau, un choix : sa force, ses talents, ses armes. C’est vous qui décidez de ce qu’il devient."
          className="h-[350px] lg:col-span-7 lg:h-[450px]"
        >
          <InkCanvas paint={rise} scenes={['canyon']} label="La même archère à quatre moments de sa vie, son loup grandit avec elle ; la dernière reste dans l’ombre" />
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-4 bg-[#1B120C] text-center text-[11px] font-bold text-[#F6D588] sm:text-[13px]">
            {['Niveau 1', 'Niveau 15', 'Niveau 40', `Niveau ${MAX_LEVEL} ?`].map((x) => (
              <span key={x} className="py-1.5">
                {x}
              </span>
            ))}
          </div>
        </Step>
        <Step
          n={4}
          title="Faites-vous un nom"
          text="Sept ligues à gravir, et des rivaux qui viendront vous reprendre votre place."
          className="h-[350px] lg:col-span-5 lg:h-[450px]"
          noteClassName="lg:left-auto lg:right-0 lg:border-l-[3px] lg:border-r-0"
        >
          <InkCanvas paint={podium} scenes={['colosseum']} label="Trois combattants de joueurs sur le podium" />
        </Step>
      </ol>
    </div>
  </section>
);
