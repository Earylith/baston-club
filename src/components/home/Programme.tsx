import React, { useEffect, useState } from 'react';
import { MAX_LEVEL } from '../../game/balance';
import { BUILD_LIST } from '../../game/builds';
import { BOSSES, GEAR_LIST, PETS, SKILL_LIST, WEAPON_LIST } from '../../game/catalog';
import { ENCHANT_LIST, GEM_LIST } from '../../game/crafting';
import { CHEST_TIERS } from '../../game/dailyChest';
import { LADDER_TIERS } from '../../game/elo';
import { GEAR_SET_LIST } from '../../game/gearSets';
import { weaponIconUrl } from '../../game/ink/icons';
import { BrutePortraitSvg } from '../BrutePortraitSvg';
import { ChestArt } from '../ChestModal';
import { whenFree } from '../../game/ink/file';
import { InkCanvas, Painter } from './InkCanvas';
import { beast, freeze, shadow, voie } from './scenes';

/** Le même loup à quatre âges. Le dernier se devine. */
const pack: Painter = function* (s) {
  const { ctx, w, h, backdrop } = s;
  const ground = h - 34;
  backdrop('canyon', ground - 6, 0.62, 1.15);
  yield;
  const k = Math.min(w / 470, (ground - 20) / 175);
  const ages: [x: number, size: number][] = [
    [0.105, 0.74],
    [0.28, 0.9],
    [0.49, 1.05],
    [0.735, 1.18],
  ];
  for (let i = ages.length - 1; i >= 0; i--) {
    const [x, size] = ages[i];
    if (i === 3) shadow(s, '#1B120C', '#F6D588', (g) => beast(g, 'loup', w * x, ground, k * size, i, { biteOpen: 0.5 }));
    else beast(ctx, 'loup', w * x, ground, k * size, i, { t: 1 + i });
    yield;
  }
};

const clash = freeze({
  left: [voie('gladiateur_paladin')(), 'gladiateur_paladin'],
  right: [voie('assassin_empoisonneur')(), 'assassin_empoisonneur'],
  level: 34,
  arena: 'colosseum',
  seed: 22,
  when: (e) => e.actor === 'left' && !!e.damage && !e.isDodged && !e.isBlocked && e.type !== 'pet_attack',
  after: 34,
  inset: 10,
});

const actives = SKILL_LIST.filter((s) => s.kind === 'active').length;
/** Tout ce que contient le jeu, compté dans son propre catalogue. */
const CONTENTS: [count: number, what: string][] = [
  [MAX_LEVEL, 'niveaux'],
  [BUILD_LIST.length, 'voies'],
  [actives, 'techniques'],
  [SKILL_LIST.length - actives, 'passifs'],
  [WEAPON_LIST.length, 'armes'],
  [GEAR_LIST.length, 'pièces d’équipement'],
  [GEAR_SET_LIST.length, 'ensembles'],
  [GEAR_LIST.filter((g) => g.unique).length, 'pièces uniques'],
  [GEM_LIST.length, 'gemmes'],
  [ENCHANT_LIST.length, 'runes'],
  [Object.keys(PETS).length, 'familiers'],
  [BOSSES.length, 'champions'],
  [LADDER_TIERS.length, 'ligues'],
];

const forgeTool = () => weaponIconUrl('marteau_foi', 180);
const Drawn: React.FC<{ icon: () => string }> = ({ icon }) => {
  const [url, setUrl] = useState('');
  useEffect(() => whenFree(() => setUrl(icon())), [icon]);
  return url ? <img src={url} alt="" className="h-full w-auto object-contain" draggable={false} /> : null;
};

/** Cinq paliers, deux talents à chacun : un chemin possible parmi trente-deux. */
const TalentPath: React.FC = () => {
  const taken = [0, 1, 1, 0, 1];
  const x = (i: number) => 16 + i * 29;
  const y = (b: number) => (b === 0 ? 24 : 72);
  return (
    <svg viewBox="0 0 148 96" className="h-full w-auto" aria-hidden="true" stroke="#1B120C" strokeLinejoin="round" strokeLinecap="round">
      <path d={taken.map((b, i) => `${i ? 'L' : 'M'}${x(i)} ${y(b)}`).join(' ')} fill="none" strokeWidth="9" />
      <path d={taken.map((b, i) => `${i ? 'L' : 'M'}${x(i)} ${y(b)}`).join(' ')} fill="none" stroke="#E8B54A" strokeWidth="4" />
      {taken.map((b, i) =>
        [0, 1].map((k) => <rect key={`${i}${k}`} x={x(i) - 10} y={y(k) - 10} width="20" height="20" fill={k === b ? '#D94126' : '#E4CFA4'} strokeWidth="3.4" />)
      )}
    </svg>
  );
};

const Faces: React.FC<{ who: string[] }> = ({ who }) => (
  <div className="flex h-full items-center">
    {who.map((id, i) => {
      const f = voie(id)();
      return <BrutePortraitSvg key={id} appearance={f.appearance} equippedGear={f.gear} size={76} className={`shrink-0 !h-[42px] !w-[42px] lg:!h-[70px] lg:!w-[70px] ${i ? '-ml-4 lg:ml-1' : ''}`} />;
    })}
  </div>
);

const Lead: React.FC<{ title: string; text: string; className: string; children: React.ReactNode }> = ({ title, text, className, children }) => (
  <li className={`min-w-0 ${className}`}>
    <div className="case h-[230px] sm:h-[300px] lg:h-[340px]">
      <div className="case-in bg-[#C9A06A]">{children}</div>
    </div>
    <h3 className="poster mt-4 text-[27px] sm:text-[34px]">{title}</h3>
    <p className="mt-1.5 max-w-[62ch] text-[15px] font-medium leading-relaxed sm:text-base">{text}</p>
  </li>
);

const Brief: React.FC<{ title: string; text: string; children: React.ReactNode }> = ({ title, text, children }) => (
  <li className="flex min-w-0 items-start gap-4 lg:block">
    <div className="flex h-[72px] w-[92px] shrink-0 items-center justify-center lg:h-[92px] lg:w-full lg:justify-start">{children}</div>
    <div className="min-w-0">
      <h3 className="poster text-[23px] lg:mt-3 lg:text-[25px]">{title}</h3>
      <p className="mt-1 text-sm font-medium leading-relaxed">{text}</p>
    </div>
  </li>
);

/** Le programme complet : ce qu'on trouve dans le jeu, sans entrer dans le détail. */
export const Programme: React.FC = () => (
  <section id="programme" className="scroll-mt-14 bg-[#F3E3C3] text-[#1B120C]">
    <div className="mx-auto max-w-[1264px] px-4 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-20">
      <h2 className="poster text-[44px] sm:text-6xl lg:text-[76px]">Tout ce qui vous attend</h2>

      <ul className="mt-8 grid gap-x-8 gap-y-9 lg:mt-11 lg:grid-cols-12">
        <Lead
          className="lg:col-span-7"
          title="Une arène, des joueurs"
          text="Choisissez un adversaire à votre portée ou visez plus haut : battre plus fort que soi rapporte davantage. Et si un combat vous reste en travers, prenez votre revanche."
        >
          <InkCanvas paint={clash} scenes={['colosseum']} label="Un paladin contre l’attaque d’un empoisonneur et le désarme" />
        </Lead>
        <Lead className="lg:col-span-5" title="Un familier à vos côtés" text="Molosse, loup ou ours : il se bat avec vous, gagne dix niveaux et change d’allure en grandissant.">
          <InkCanvas paint={pack} scenes={['canyon']} label="Un loup à trois âges ; le quatrième reste dans l’ombre" />
        </Lead>
      </ul>

      <p className="poster mt-11 text-[31px] leading-[1.12] sm:text-[42px] lg:mt-16 lg:text-[56px]" style={{ textWrap: 'pretty' }}>
        {CONTENTS.map(([count, what], i) => (
          <React.Fragment key={what}>
            <span className="whitespace-nowrap">
              <span className="text-[#C2341C]">{count}</span> {what}
              {i < CONTENTS.length - 1 ? ',' : '.'}
            </span>{' '}
          </React.Fragment>
        ))}
      </p>

      <ul className="mt-11 grid gap-x-7 gap-y-7 lg:mt-16 lg:grid-cols-5">
        <Brief title="Des talents" text="Cinq fois dans sa vie, votre combattant choisit entre deux talents.">
          <TalentPath />
        </Brief>
        <Brief title="Une forge" text="Renforcez vos pièces, sertissez des gemmes, gravez des runes.">
          <Drawn icon={forgeTool} />
        </Brief>
        <Brief title="Un coffre par jour" text="Revenez chaque jour : il s’améliore, jusqu’au septième.">
          <span className="block w-[82px] lg:w-[106px] [&>svg]:h-auto [&>svg]:w-full">
            <ChestArt tier={CHEST_TIERS.legendaire} cracks={0} open={false} width={106} />
          </span>
        </Brief>
        <Brief title="Un dojo" text="Invitez un ami : il devient votre élève, et ses progrès vous rapportent.">
          <Faces who={['arcaniste_elementaliste', 'gladiateur_rempart']} />
        </Brief>
        <Brief title="Trois combattants" text="De quoi essayer plusieurs classes avec un seul compte.">
          <Faces who={['berserker_ravageur', 'archer_tireur', 'assassin_ombre']} />
        </Brief>
      </ul>
    </div>
  </section>
);
