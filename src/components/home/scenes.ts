import { BattleDirector } from '../../game/battleDirector';
import { createBossBrute, generateRivalBrute } from '../../game/bruteGenerator';
import { BOSSES } from '../../game/catalog';
import { drawBrute, drawPet } from '../../game/fighterArt';
import { drawBruteFrontInk } from '../../game/ink/front';
import type { FighterPose, PetPose } from '../../game/ink/pose';
import type { ArenaId, Brute, CombatEvent, PetId } from '../../game/types';
import type { Painter, SceneId, Stage } from './InkCanvas';
import { Look, lookOf, still } from './showcase';

/** Ce qu'il faut pour dessiner quelqu'un. */
export type Figure = Pick<Look, 'appearance' | 'weapon' | 'gear' | 'classId'>;

/** Hauteur d'un combattant avec son casque et le haut de son arme, en unités du dessin. */
export const TALL = 156;
/** Largeur qu'il prend de face, arme comprise. */
export const WIDE = 128;
const INK = '#1B120C';

interface FigureOpts {
  x: number;
  ground: number;
  scale: number;
  front?: boolean;
  facing?: 1 | -1;
  pose?: Partial<FighterPose>;
}

export function figure(ctx: CanvasRenderingContext2D, f: Figure, o: FigureOpts): void {
  const pose = still({ x: o.x, facing: o.facing ?? 1, classId: f.classId, ...o.pose });
  (o.front ? drawBruteFrontInk : drawBrute)(ctx, pose, f.appearance, f.weapon, o.ground, o.scale, f.gear, 0);
}

export function beast(ctx: CanvasRenderingContext2D, id: PetId, x: number, ground: number, scale: number, stage: number, more: Partial<PetPose> = {}): void {
  const pose: PetPose = { x, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, t: 1.3, stage, ...more };
  drawPet(ctx, id, pose, ground, scale);
}

/** Dessine en ombre chinoise : un aplat, et un mince filet de lumière d'un côté. On devine, on ne voit pas. */
export function shadow(s: Pick<Stage, 'ctx' | 'w' | 'h'>, tone: string, rim: string, draw: (g: CanvasRenderingContext2D) => void): void {
  const k = s.ctx.getTransform().a || 1;
  const shape = document.createElement('canvas');
  shape.width = Math.round(s.w * k);
  shape.height = Math.round(s.h * k);
  const g = shape.getContext('2d');
  if (!g) return;
  g.scale(k, k);
  draw(g);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = rim;
  g.fillRect(0, 0, s.w, s.h);
  s.ctx.drawImage(shape, -2.4, -1.6, s.w, s.h);
  g.fillStyle = tone;
  g.fillRect(0, 0, s.w, s.h);
  s.ctx.drawImage(shape, 0, 0, s.w, s.h);
  shape.width = shape.height = 0;
}

/** Un combattant de vitrine, prêt à se battre pour de vrai. */
function toBrute(f: Figure, buildId: string, seed: number, level: number): Brute {
  const b = generateRivalBrute('Vitrine', level, seed, f.classId, buildId, 2);
  return {
    ...b,
    weapons: [f.weapon, ...b.weapons.filter((x) => x !== f.weapon)],
    favoriteWeapon: f.weapon,
    equippedGear: { ...f.gear },
    appearance: f.appearance,
    pets: [],
  };
}

export interface FreezeOpts {
  left: [Figure, string];
  right: [Figure, string];
  level: number;
  arena: ArenaId;
  seed: number;
  /** l'action à figer, et la combientième */
  when: (e: CombatEvent) => boolean;
  rank?: number;
  /** images passées après le début de l'action */
  after: number;
  /** hauteur gardée libre en haut (un cartouche) */
  inset?: number;
}

/** Un instant d'un vrai combat, joué par le moteur du jeu puis figé. */
export const freeze = (o: FreezeOpts): Painter =>
  function* ({ ctx, w, h }: Stage) {
    const make = () => {
      const d = new BattleDirector(toBrute(...o.left, o.seed, o.level), toBrute(...o.right, o.seed + 50, o.level), o.arena, o.seed * 7 + 1, () => {}, () => {});
      d.silent = true;
      d.poster = { margin: 90, close: true };
      return d;
    };
    let fight = make();
    let found = -1;
    let seen = 0;
    let inside = false;
    // premier passage sans dessiner : à quelle image l'action voulue commence-t-elle ?
    for (let f = 0; f < 60 * 80 && found < 0; f++) {
      fight.update(1 / 60, 1, false, 'auto');
      const e = fight.playing;
      const now = !!e && o.when(e);
      if (now && !inside && ++seen === (o.rank ?? 1)) found = f;
      inside = now;
      if (f % 30 === 0) yield;
    }
    fight = make();
    for (let tries = 0; !fight.sceneReady && tries < 90; tries++) yield;
    const last = Math.max(0, found) + o.after;
    for (let f = 0; f <= last; f++) {
      fight.update(1 / 60, 1, false, 'auto');
      // les traînées et la caméra se construisent sur les dernières images
      if (f > last - 16) {
        fight.render(ctx, w, h, o.inset ?? 0);
        yield;
      } else if (f % 30 === 0) yield;
    }
  };

/** Des combattants de face, alignés ; ceux que `hidden` désigne restent dans l'ombre. */
export const lineup =
  (o: {
    figures: (() => Figure)[];
    scene?: SceneId;
    tone?: string;
    foot: number;
    head?: number;
    at?: number;
    zoom?: number;
    hidden?: (i: number) => boolean;
    ink?: string;
    rim?: string;
    /** taille de chacun, de gauche à droite */
    sizes?: number[];
  }): Painter =>
  function* (s: Stage) {
    const { ctx, w, h, backdrop } = s;
    const ground = h - o.foot;
    if (o.scene) backdrop(o.scene, ground - 4, o.at, o.zoom);
    else if (o.tone) {
      ctx.fillStyle = o.tone;
      ctx.fillRect(0, 0, w, h);
    }
    yield;
    const col = w / o.figures.length;
    const scale = Math.min((ground - (o.head ?? 10)) / TALL, col / WIDE);
    for (let i = 0; i < o.figures.length; i++) {
      const at: FigureOpts = { x: col * (i + 0.5), ground, scale: scale * (o.sizes?.[i] ?? 1), front: true, pose: { breath: 1.2 + i * 0.7, capeWave: 1 + i } };
      const who = o.figures[i]();
      if (o.hidden?.(i)) shadow(s, o.ink ?? INK, o.rim ?? '#E8B54A', (g) => figure(g, who, at));
      else figure(ctx, who, at);
      yield;
    }
  };

/** Un champion, de face. */
export const champion = (id: string) => (): Figure => {
  const b = createBossBrute(BOSSES.find((x) => x.id === id) ?? BOSSES[0]);
  return { appearance: b.appearance, weapon: b.weapons[0], gear: b.equippedGear ?? {}, classId: b.originId as Look['classId'] };
};

export const voie = (buildId: string) => (): Figure => lookOf(buildId);
