// Armes en main. Le dessin de chacune est dans l'arsenal (weaponArt.ts) ; ici, comment on la tient.
// Repère de l'arme : la main en (0,0), la lame ou la tête vers -y, le pommeau vers +y.
import { WEAPONS } from '../catalog';
import type { WeaponId } from '../types';
import { ink, INK, P, shp, sparkleAt, sparkleSize, V2 } from './core';
import type { DC } from './dc';
import { RAW } from './palette';
import type { GripFamily } from './rig';
import { ARCS, POINTES } from './arsenal/arcs';
import { type Cadre, etendue, reunir } from './etendue';
import { matiere, pp } from './forge';
import { cadreArme, peindreArme, WEAPON_ART } from './weaponArt';

export interface WeaponModel {
  fam: GripFamily;
  /** la main éloignée tient aussi le manche */
  twoHand?: boolean;
  /** distance de la seconde main, le long du manche (vers +y) */
  grip2?: number;
  /** distance de la pointe (vers -y) : traînée, sorts */
  tip: number;
  /** point de la lame qui borde la traînée */
  mid: number;
  /** couleur de la traînée */
  slash: string;
  /** l'arme pique plus qu'elle ne taille */
  estoc?: boolean;
  draw: (dc: DC, tier: number) => void;
  /** l'autre main d'une paire */
  drawOff?: (dc: DC, tier: number) => void;
}

/** L'anneau d'or d'une arme renforcée à la Forge. */
const tierRing = (dc: DC, tier: number, y = -7) => {
  if (tier >= 1) shp(dc.ctx, P(`M-4.4 ${y - 2.2} L4.4 ${y - 2.2} L4.4 ${y + 2.2} L-4.4 ${y + 2.2} Z`), dc.m(RAW.gold), { d: 0.6, rim: 0.6, lw: 1.2 });
};
/** Le dessin d'une arme : le sien, sinon celui de son modèle d'origine, sinon une épée large. */
const dessinDe = (id: WeaponId): string => [id, WEAPONS[id]?.visualKey].find((k) => k && WEAPON_ART[k]) ?? 'epee_large';

/** Gantelets et cestes : dessinés sur les poings, à la place de la main. */
export function drawFistWeapon(dc: DC, weaponId: WeaponId, far: boolean) {
  peindreArme(dc, WEAPON_ART[weaponId] ? weaponId : 'gantelets_titan', far);
}

/* ---------- arcs (tenus dans la main éloignée) ---------- */
/** Arc dans la main éloignée (repère de l'arc : poignée en 0,0, branches haut et bas, ventre vers +x). */
export function drawBow(dc: DC, weaponId: WeaponId, pull: V2 | null) {
  const ctx = dc.ctx;
  const id = ARCS[weaponId] ? weaponId : 'arc_court';
  const { corde: k, fleche: f } = ARCS[id];
  const string = new Path2D();
  string.moveTo(k.x, k.y);
  if (pull) string.lineTo(pull.x, pull.y);
  string.lineTo(k.x, -k.y);
  ink(ctx, string, (k.w ?? 1.5) + 1.6, INK);
  ink(ctx, string, k.w ?? 1.5, k.m ?? '#F4EBDA');
  peindreArme(dc, id);
  if (!pull) return;
  // flèche encochée
  const m = (r: string) => dc.m(matiere(r, {}));
  const arrow = new Path2D();
  arrow.moveTo(pull.x, pull.y);
  arrow.lineTo(24, 0);
  ink(ctx, arrow, 3.6, INK);
  ink(ctx, arrow, 1.7, m(f.hampe).b);
  shp(ctx, pp(POINTES[f.p]), m(f.tete), { d: 1, rim: 0.8, lw: 1.6 });
  ctx.save();
  ctx.translate(pull.x, pull.y);
  ctx.rotate(Math.atan2(-pull.y, 24 - pull.x));
  shp(ctx, pp('M2 -1 L-2 -5 L9 -5 L14 -1 Z M2 1 L-2 5 L9 5 L14 1 Z'), m(f.plume), { d: 0.7, rim: 0.5, lw: 1.3 });
  ctx.restore();
}

const ART = new Map<WeaponId, WeaponModel>();
export function modelOf(weaponId: WeaponId | null | undefined): WeaponModel | null {
  if (!weaponId) return null;
  let m = ART.get(weaponId);
  if (!m) {
    const id = dessinDe(weaponId);
    const { fam, twoHand, grip2, tip, mid, slash, estoc, off } = WEAPON_ART[id]!;
    m = {
      fam, twoHand, grip2, tip, mid, slash, estoc,
      draw: (dc, tier) => { peindreArme(dc, id); tierRing(dc, tier); },
      drawOff: (dc, tier) => { peindreArme(dc, id, false, true); if (!off) tierRing(dc, tier); },
    };
    ART.set(weaponId, m);
  }
  return m;
}
/** Place prise par l'arme autour de la main (`off` : celle de l'autre main). Ce qui se balance compte dans tous les sens. */
export function etendueArme(dc: DC, weaponId: WeaponId, off = false): Cadre {
  const m = modelOf(weaponId)!;
  const c = etendue(`arme|${weaponId}|${off ? 1 : 0}`, dc, { x0: -40, y0: m.tip - 12, x1: 40, y1: 46 }, (d) => {
    if (m.fam === 'bow') drawBow(d, weaponId, null);
    else if (m.fam === 'fist') drawFistWeapon(d, weaponId, false);
    else if (off && m.drawOff) m.drawOff(d, 0);
    else m.draw(d, 0);
  }, () => {
    const k = ARCS[weaponId]?.corde;
    return m.fam === 'bow' && !k ? null : reunir(cadreArme(weaponId, off), ...(k ? [{ x0: k.x - 3, y0: -Math.abs(k.y) - 3, x1: k.x + 3, y1: Math.abs(k.y) + 3 }] : []));
  });
  const p = WEAPON_ART[weaponId]?.pend;
  if (!p) return c;
  const r = p.l + 26;
  return { x0: Math.min(c.x0, p.x - r), y0: Math.min(c.y0, p.y - r), x1: Math.max(c.x1, p.x + r), y1: Math.max(c.y1, p.y + r) };
}
export function weaponSparkle(dc: DC, weaponId: WeaponId | null | undefined, tier: number) {
  if (!weaponId) return;
  const r = WEAPONS[weaponId]?.rarity;
  const m = modelOf(weaponId);
  if (!m) return;
  if (r === 'legendaire' || tier >= 3) sparkleAt(dc.ctx, 4, m.tip * 0.7, sparkleSize(dc.t, 500, 9, dc.fixedSpark));
}
