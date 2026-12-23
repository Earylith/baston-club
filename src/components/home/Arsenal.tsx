import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GEAR_LIST, WEAPON_LIST } from '../../game/catalog';
import { gearIconUrl, weaponIconUrl } from '../../game/ink/icons';
import type { BruteAppearance, WeaponId } from '../../game/types';
import { useMedia } from '../kit';
import { whenFree } from '../../game/ink/file';
import { LiveCanvas, LivePainter } from './LiveCanvas';
import { figure } from './scenes';
import { gearOfSet } from './showcase';

/* ---------- le combattant qui se change ---------- */

const FACE = {
  skinColor: '#CE8F62',
  hairStyle: 'spiky',
  hairColor: '#5B321C',
  outfitStyle: 'gladiator',
  primaryColor: '#C83E25',
  secondaryColor: '#E6B85C',
  accessory: 'none',
  build: 'balanced',
  beardStyle: 'goatee',
  warPaint: 'none',
  eyeColor: '#5A3820',
} as BruteAppearance;
/** Du premier jour au milieu du chemin. Les plus belles tenues ne sont pas montrées. */
const OUTFITS: [weapon: WeaponId, set: string | null][] = [
  ['epee_large', null],
  ['glaive_arene', 'glad_v1'],
  ['spatha_centurion', 'glad_v2'],
  ['rapiere_maitre', 'th_danse_lame_2'],
  ['lame_consacree', 'glad_v3'],
  ['belier_poing', 'th_titan_2'],
  ['trident_poseidon', 'th_immortel_2'],
  ['hallebarde_imperiale', 'glad_v4'],
];
const CHANGE_S = 1.7;
const STRIKE_S = 0.62;

/** À gauche de face, à droite de profil : la même tenue, au même instant. */
const wardrobe: LivePainter = ({ ctx, w, h }, t) => {
  const n = Math.floor(t / CHANGE_S);
  const since = t - n * CHANGE_S;
  const [weapon, set] = OUTFITS[n % OUTFITS.length];
  const who = { appearance: FACE, weapon, gear: set ? gearOfSet(set) : {}, classId: 'gladiateur' as const };
  const ground = h - 8;
  const scale = Math.min((ground - 6) / 158, w / 252);
  // il s'écrase un peu en enfilant la tenue, puis se redresse
  const pop = n === 0 ? 0 : Math.exp(-since * 11) * Math.cos(since * 26);
  const wide = 1 + pop * 0.09;
  const tall = 1 - pop * 0.12;
  const place = (x: number, draw: () => void) => {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(wide, tall);
    ctx.translate(0, -ground);
    draw();
    ctx.restore();
  };
  const breath = t * 3.2;
  place(w * 0.265, () => figure(ctx, who, { x: 0, ground, scale, front: true, pose: { breath, capeWave: t * 4 } }));
  const p = Math.min(1, since / STRIKE_S);
  place(w * 0.7, () =>
    figure(ctx, who, {
      x: 0,
      ground,
      scale,
      pose: { breath, capeWave: t * 4, expression: 'fierce', ...(n > 0 && p < 1 ? { act: 'attack', actP: p, actSeed: 3 + n } : {}) },
    })
  );
};

/* ---------- les objets qui défilent ---------- */

interface Item {
  id: string;
  icon: () => string;
  /** les pièces légendaires restent dans l'ombre */
  hidden: boolean;
}

/** Des objets pris de loin en loin dans tout le catalogue : une arme, une pièce, une arme… Toujours les mêmes. */
function pick(count: number, from: number, px: number): Item[] {
  const far = <T,>(list: T[], i: number, shift: number) => list[Math.floor(((i + shift) * list.length * 2) / count) % list.length];
  return Array.from({ length: count }, (_, i): Item => {
    if (i % 2 === 0) {
      const weapon = far(WEAPON_LIST, i / 2, from);
      return { id: weapon.id, hidden: weapon.rarity === 'legendaire', icon: () => weaponIconUrl(weapon.id, px) };
    }
    const gear = far(GEAR_LIST, (i - 1) / 2, from + 0.37);
    return { id: gear.id, hidden: gear.rarity === 'legendaire', icon: () => gearIconUrl(gear.slot, gear.id, px) };
  });
}

/** La même image, remplie d'encre. */
async function inkOf(url: string): Promise<string> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return url;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#1B120C';
  g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

const ItemIcon: React.FC<{ item: Item }> = ({ item }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let gone = false;
    const show = (u: string) => {
      if (!gone) setUrl(u);
    };
    const cancel = whenFree(() => {
      const drawn = item.icon();
      if (item.hidden) void inkOf(drawn).then(show);
      else show(drawn);
    });
    return () => {
      gone = true;
      cancel();
    };
  }, [item]);
  return (
    <span className="flex h-[64px] w-[64px] shrink-0 items-center justify-center lg:h-[88px] lg:w-[88px]">
      {url && <img src={url} alt="" className="h-full w-full object-contain" draggable={false} />}
    </span>
  );
};

const Band: React.FC<{ items: Item[]; near: boolean; running: boolean; reverse?: boolean; tour: number }> = ({ items, near, running, reverse = false, tour }) => (
  <div className="h-[64px] overflow-hidden lg:h-[88px]" aria-hidden>
    {near && (
      <div className={`home-band flex w-max ${running ? 'is-running' : ''} ${reverse ? 'is-reverse' : ''}`} style={{ '--tour': `${tour}s` } as React.CSSProperties}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex gap-4 pr-4 lg:gap-6 lg:pr-6">
            {items.map((it) => (
              <ItemIcon key={it.id} item={it} />
            ))}
          </div>
        ))}
      </div>
    )}
  </div>
);

/** L'arsenal : chaque objet se voit sur le combattant. Les plus rares restent en ombres chinoises. */
export const Arsenal: React.FC = () => {
  const wide = useMedia('(min-width: 64rem)');
  const bands = useMemo(() => (wide ? [pick(28, 0, 88), pick(28, 0.5, 88)] : [pick(12, 0, 64), pick(12, 0.5, 64)]), [wide]);
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const early = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' });
    const now = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    early.observe(el);
    now.observe(el);
    return () => {
      early.disconnect();
      now.disconnect();
    };
  }, []);

  return (
    <section id="arsenal" className="scroll-mt-14 bg-[#E8B54A] text-[#1B120C]">
      <div className="mx-auto grid max-w-[1264px] items-end gap-x-10 px-4 pt-12 sm:px-8 lg:grid-cols-12 lg:pt-20">
        <div className="lg:col-span-6 lg:pb-14">
          <h2 className="poster text-[44px] sm:text-6xl lg:text-[76px]">{WEAPON_LIST.length + GEAR_LIST.length} objets, et chacun se voit</h2>
          <p className="mt-4 max-w-[52ch] text-base font-semibold leading-relaxed sm:text-lg">
            Une arme, un casque, une paire de gants : tout ce que vous trouvez, votre combattant le porte, de face dans sa cellule comme de profil dans l’arène.
          </p>
          <p className="mt-3 max-w-[52ch] text-base font-semibold leading-relaxed sm:text-lg">
            Gemmes, runes, ensembles, pièces uniques : à vous de trouver les mélanges qui gagnent.
          </p>
        </div>
        <div className="mt-4 h-[230px] sm:h-[300px] lg:col-span-6 lg:mt-0 lg:h-[380px]">
          <LiveCanvas draw={wardrobe} still={CHANGE_S * 4 + 1.2} label="Le même gladiateur, de face et de profil, change de tenue et d’arme" />
        </div>
      </div>

      <div ref={ref} className="border-y-4 border-[#1B120C] bg-[#F3E3C3] py-5 lg:py-7">
        <div className="space-y-4 lg:space-y-6">
          <Band items={bands[0]} near={near} running={seen} tour={wide ? 96 : 40} />
          <Band items={bands[1]} near={near} running={seen} reverse tour={wide ? 118 : 48} />
        </div>
      </div>
      <p className="mx-auto max-w-[1264px] px-4 py-6 text-center text-sm font-bold sm:px-8 sm:text-base lg:py-8">
        Les pièces légendaires restent dans l’ombre. À vous de les trouver.
      </p>
    </section>
  );
};
