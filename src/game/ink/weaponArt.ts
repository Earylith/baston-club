// L'arsenal : un dessin propre à chaque arme (voir `arsenal/`), préparé au premier affichage.
import type { WeaponId } from '../types';
import type { DC } from './dc';
import { ink, INK } from './core';
import type { Cadre } from './etendue';
import { cadreDe, matiere, Op, Pal, peindre, pose } from './forge';
import type { Dessin } from './arsenal/commun';
import { ARCS } from './arsenal/arcs';
import { BATONS } from './arsenal/batons';
import { DIVERS } from './arsenal/divers';
import { HACHES } from './arsenal/haches';
import { HASTS } from './arsenal/hasts';
import { LAMES } from './arsenal/lames';
import { MASSES, POINGS } from './arsenal/masses';
import { TIRS } from './arsenal/tirs';

export const WEAPON_ART: Partial<Record<WeaponId, Dessin>> & Record<string, Dessin | undefined> = {
  ...LAMES, ...HACHES, ...MASSES, ...POINGS, ...HASTS, ...ARCS, ...TIRS, ...BATONS, ...DIVERS,
};

const PAL: Pal = {};
interface Pret {
  ops: () => Op[];
  pend?: () => Op[];
  off?: () => Op[];
}
const PRETS = new Map<string, Pret>();
const pret = (id: string, d: Dessin): Pret => {
  let p = PRETS.get(id);
  if (!p) PRETS.set(id, (p = { ops: pose(d.g), pend: d.pend ? pose(d.pend.g) : undefined, off: d.off ? pose(d.off) : undefined }));
  return p;
};
/** Peint l'arme, la main en (0,0) et la pointe vers -y. `off` : l'autre main d'une paire. */
export function peindreArme(dc: DC, id: string, far = false, off = false) {
  const d = WEAPON_ART[id];
  if (!d) return;
  const p = pret(id, d);
  if (off && p.off) return peindre(dc, p.off(), PAL, far);
  peindre(dc, p.ops(), PAL, far);
  if (d.pend && p.pend) balancier(dc, d.pend, p.pend(), far);
}
/** Place prise par l'arme, sans ce qui se balance au bout d'une chaîne. */
export function cadreArme(id: string, off = false): Cadre | null {
  const d = WEAPON_ART[id];
  if (!d) return null;
  const p = pret(id, d);
  return cadreDe(off && p.off ? p.off() : p.ops());
}
/** Ce qui pend au bout d'une chaîne : tiré vers le bas de l'écran, et par les gestes. */
function balancier(dc: DC, b: NonNullable<Dessin['pend']>, ops: Op[], far: boolean) {
  const c = dc.ctx;
  const T = c.getTransform();
  const det = T.a * T.d - T.b * T.c || 1;
  const gx = -T.c / det;
  const gy = T.a / det;
  const n = Math.hypot(gx, gy) || 1;
  const a = (b.libre ? Math.atan2(gx, -gy) : 1.25 * (gx / n)) + dc.crest * 0.8;
  const ex = b.x + Math.sin(a) * b.l;
  const ey = b.y - Math.cos(a) * b.l;
  const r = b.r ?? 2.6;
  const N = Math.max(2, Math.round(b.l / (r * 1.8)));
  const m = (far ? dc.mf : dc.m)(matiere(b.chaine ?? 'iron', PAL));
  const p = new Path2D();
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const [x, y] = [b.x + (ex - b.x) * u, b.y + (ey - b.y) * u];
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, Math.PI * 2);
  }
  ink(c, p, r * 0.95 + 1.4, INK);
  ink(c, p, r * 0.7, m.b);
  ink(c, p, r * 0.24, m.l);
  c.save();
  c.translate(ex, ey);
  c.rotate(a);
  peindre(dc, ops, PAL, far);
  c.restore();
}
