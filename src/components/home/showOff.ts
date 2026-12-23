import { BUILDS } from '../../game/builds';
import { drawArrow, drawFireball } from '../../game/fighterArt';
import { WEAPONS } from '../../game/catalog';
import type { SceneId } from './InkCanvas';
import type { LivePainter } from './LiveCanvas';
import { TALL, figure, voie } from './scenes';

const FACE_S = 2.5;
const MOVE_S = 1.05;
const TURN_S = 0.13;
const LOOP_S = FACE_S + MOVE_S;

/** Le geste d'une voie quand elle se tourne de profil : elle tire, elle lance un sort, ou elle frappe. */
function moveOf(buildId: string): 'arrow' | 'fireball' | 'heavy_attack' | 'attack' {
  const { classId } = BUILDS[buildId];
  if (WEAPONS[voie(buildId)().weapon]?.bow) return 'arrow';
  if (classId === 'arcaniste') return buildId === 'arcaniste_mage_guerre' ? 'attack' : 'fireball';
  return classId === 'berserker' ? 'heavy_attack' : 'attack';
}

/** De face, elle respire ; puis elle se tourne et porte un coup, et recommence. Sur un décor, ou sur un aplat. */
export function showOff(buildId: string, floor: { scene: SceneId; at: number } | { tone: string }): LivePainter {
  const look = voie(buildId)();
  const move = moveOf(buildId);
  return ({ ctx, w, h, backdrop }, t) => {
    const ground = h - ('scene' in floor ? 34 : 18);
    if ('scene' in floor) backdrop(floor.scene, ground - 6, floor.at, 1.12);
    else {
      ctx.fillStyle = floor.tone;
      ctx.fillRect(0, 0, w, h);
    }
    const scale = Math.min((ground - 24) / TALL, w / 164);
    const c = t % LOOP_S;
    const front = c < FACE_S;
    // la figurine pivote : elle s'amincit, puis s'ouvre de l'autre côté
    const edge = front ? Math.min(c, FACE_S - c) : Math.min(c - FACE_S, LOOP_S - c);
    const turn = t < TURN_S && front ? 1 : Math.max(0.08, Math.min(1, edge / TURN_S));
    // à son arrivée, elle s'écrase un peu puis se redresse
    const pop = Math.exp(-t * 11) * Math.cos(t * 26);
    const p = front ? 0 : (c - FACE_S) / MOVE_S;
    const x = front ? w * 0.5 : w * (0.44 + 0.05 * Math.sin(Math.min(1, p * 1.4) * Math.PI));
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(turn * (1 + pop * 0.08), 1 - pop * 0.1);
    ctx.translate(0, -ground);
    figure(ctx, look, {
      x: 0,
      ground,
      scale,
      front,
      pose: {
        breath: t * 3.4,
        capeWave: t * 4.5,
        expression: front ? 'idle' : 'fierce',
        ...(front ? {} : { act: move, actP: Math.min(0.999, p), actSeed: 1 + Math.floor(t / LOOP_S) * 2, actBig: true }),
      },
    });
    ctx.restore();
    if (!front && p > 0.4 && (move === 'arrow' || move === 'fireball')) {
      ctx.save();
      ctx.translate(x + (30 + (p - 0.4) * 520) * scale, ground - 78 * scale);
      ctx.scale(scale, scale);
      if (move === 'arrow') drawArrow(ctx, 0, 0, 1);
      else drawFireball(ctx, 0, 0, 19, 1);
      ctx.restore();
    }
  };
}
