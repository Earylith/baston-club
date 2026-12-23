// Les dessins : chaque arme et chaque pièce a le sien, vu de face dans la Cellule et de profil en combat.
// Rien n'est tracé pour de vrai : un faux canevas note les formes demandées et suit le repère.
import assert from 'node:assert/strict';
import test from 'node:test';
import { GEAR_LIST, WEAPON_LIST } from '../catalog';
import type { BruteAppearance, EquippedGear, GearDef, GearSlot, WeaponId } from '../types';
import type { FighterPose } from './pose';

/* ---------- faux canevas ---------- */
type N6 = [number, number, number, number, number, number];
class Matrice {
  a = 1;
  b = 0;
  c = 0;
  d = 1;
  e = 0;
  f = 0;
  constructor(v?: number[]) {
    if (v) [this.a, this.b, this.c, this.d, this.e, this.f] = v;
  }
  get six(): N6 {
    return [this.a, this.b, this.c, this.d, this.e, this.f];
  }
  multiply(o: Matrice) {
    return new Matrice([
      this.a * o.a + this.c * o.b, this.b * o.a + this.d * o.b,
      this.a * o.c + this.c * o.d, this.b * o.c + this.d * o.d,
      this.a * o.e + this.c * o.f + this.e, this.b * o.e + this.d * o.f + this.f,
    ]);
  }
  translate(x = 0, y = 0) {
    return this.multiply(new Matrice([1, 0, 0, 1, x, y]));
  }
  scale(x = 1, y = x) {
    return this.multiply(new Matrice([x, 0, 0, y, 0, 0]));
  }
  rotate(deg = 0) {
    const [k, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    return this.multiply(new Matrice([k, s, -s, k, 0, 0]));
  }
  transformPoint(p: { x: number; y: number }) {
    return { x: this.a * p.x + this.c * p.y + this.e, y: this.b * p.x + this.d * p.y + this.f };
  }
}
class Point {
  constructor(public x = 0, public y = 0) {}
}
/** Un tracé, réduit à son écriture : deux tracés identiques s'écrivent pareil. */
class Trace {
  ecrit = '';
  constructor(d?: string | Trace) {
    if (d) this.ecrit = typeof d === 'string' ? d : d.ecrit;
  }
  addPath(p: Trace, m?: Matrice) {
    this.ecrit += `[${p.ecrit}${m ? m.six.map((v) => v.toFixed(2)).join(' ') : ''}]`;
  }
}
for (const k of ['moveTo', 'lineTo', 'arc', 'ellipse', 'closePath', 'bezierCurveTo', 'quadraticCurveTo', 'rect', 'arcTo', 'roundRect']) {
  (Trace.prototype as unknown as Record<string, unknown>)[k] = function (this: Trace, ...n: number[]) {
    this.ecrit += k[0] + n.map((v) => Number(v).toFixed(1)).join(' ');
  };
}
Object.assign(globalThis, { Path2D: Trace, DOMMatrix: Matrice, DOMPoint: Point });

class Toile {
  canvas = { width: 400, height: 500 };
  repere = new Matrice();
  pile: Matrice[] = [];
  formes = new Set<string>();
  save() {
    this.pile.push(this.repere);
  }
  restore() {
    this.repere = this.pile.pop() ?? this.repere;
  }
  translate(x: number, y: number) {
    this.repere = this.repere.translate(x, y);
  }
  scale(x: number, y: number) {
    this.repere = this.repere.scale(x, y);
  }
  rotate(a: number) {
    this.repere = this.repere.rotate((a * 180) / Math.PI);
  }
  transform(...v: number[]) {
    this.repere = this.repere.multiply(new Matrice(v));
  }
  setTransform(v: number | Matrice, ...r: number[]) {
    this.repere = typeof v === 'number' ? new Matrice([v, ...r]) : v;
  }
  getTransform() {
    return this.repere;
  }
  fill(p?: Trace) {
    if (p?.ecrit) this.formes.add(p.ecrit);
  }
  stroke(p?: Trace) {
    if (p?.ecrit) this.formes.add(p.ecrit);
  }
  isPointInPath() {
    return false;
  }
}
for (const k of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'bezierCurveTo', 'quadraticCurveTo', 'clip', 'fillRect', 'clearRect', 'drawImage', 'setLineDash']) {
  (Toile.prototype as unknown as Record<string, unknown>)[k] = () => undefined;
}

/* ---------- le combattant dessiné ---------- */
const APPARENCE = {
  skinColor: '#E0A878', hairStyle: 'spiky', hairColor: '#1F1A17', outfitStyle: 'gladiator', primaryColor: '#C8372A', secondaryColor: '#2E5FB8',
  accessory: 'none', build: 'balanced', beardStyle: 'none', warPaint: 'none', eyeColor: '#5A3820',
} as unknown as BruteAppearance;
const POSE = {
  x: 100, y: 0, facing: 1, scaleX: 1, scaleY: 1, bodyLean: 0, walkCycle: 0, armSwing: -0.35, offArmAngle: 0, breath: 1.2, expression: 'idle',
  hitFlash: 0, furieAura: 0, netted: false, koAngle: 0, capeWave: 1.4, classCharges: 0, classId: 'gladiateur',
} as unknown as FighterPose;
type Vue = 'face' | 'profil';
const charger = async () => {
  const [{ drawBruteInk }, { drawBruteFrontInk }] = await Promise.all([import('./fighter'), import('./front')]);
  Math.random = () => 0.4;
  /** Toutes les formes d'un combattant qui porte ceci. */
  const dessiner = (vue: Vue, arme: WeaponId | null, gear: EquippedGear) => {
    const t = new Toile();
    (vue === 'face' ? drawBruteFrontInk : drawBruteInk)(t as unknown as CanvasRenderingContext2D, { ...POSE }, { ...APPARENCE }, arme, 300, 1.25, gear, 0);
    assert.equal(t.pile.length, 0, 'autant de restore que de save');
    assert.deepEqual(t.repere.six, [1, 0, 0, 1, 0, 0], 'le repère est rendu tel quel');
    return t.formes;
  };
  const nus = { face: dessiner('face', null, {}), profil: dessiner('profil', null, {}) };
  /** Les formes que cet objet ajoute au combattant sans rien. */
  const apport = (vue: Vue, arme: WeaponId | null, gear: EquippedGear) => [...dessiner(vue, arme, gear)].filter((d) => !nus[vue].has(d));
  return { apport };
};
let outils: ReturnType<typeof charger> | null = null;
const pret = () => (outils ??= charger());

/* ---------- les contrôles ---------- */
test('chaque arme a son propre dessin, avec une place connue', async () => {
  const { WEAPON_ART, cadreArme } = await import('./weaponArt');
  for (const w of WEAPON_LIST) {
    assert.ok(WEAPON_ART[w.id], `${w.id} : pas de dessin`);
    const c = cadreArme(w.id);
    assert.ok(c && [c.x0, c.y0, c.x1, c.y1].every(Number.isFinite) && c.x1 > c.x0 && c.y1 > c.y0, `${w.id} : ${JSON.stringify(c)}`);
  }
});

test('chaque pièce de tenue a son propre dessin', async () => {
  const [porte, epaules, casques, gants, amulettes, boucliers] = await Promise.all([
    import('./tenues/porte'), import('./tenues/epaules'), import('./tenues/casques'), import('./tenues/gants'), import('./tenues/amulettes'), import('./tenues/boucliers'),
  ]);
  const dessinee: Record<GearSlot, (id: string) => boolean> = {
    armor: porte.armureDessinee,
    shoulders: epaules.epauleDessinee,
    helm: casques.casqueDessine,
    gloves: gants.gantDessine,
    amulet: amulettes.amuletteDessinee,
    shield: boucliers.mainGaucheDessinee,
  };
  const sans = GEAR_LIST.filter((g) => !dessinee[g.slot](g.id)).map((g) => g.id);
  assert.deepEqual(sans, []);
});

test('chaque pièce se voit de face dans la Cellule et de profil en combat, par deux dessins différents', async () => {
  const { apport } = await pret();
  const vues = (g: GearDef) => (['face', 'profil'] as const).map((v) => apport(v, null, { [g.slot]: g.id }));
  const vus = new Map<string, string>();
  const pareilles: string[] = [];
  const copies: string[] = [];
  for (const g of GEAR_LIST) {
    const [face, profil] = vues(g);
    assert.ok(face.length >= 3, `${g.id} de face : ${face.length} forme(s)`);
    assert.ok(profil.length >= 3, `${g.id} de profil : ${profil.length} forme(s)`);
    // une dague de main gauche est la même lame des deux côtés, comme les armes
    if (g.offhand !== 'blade' && face.length === profil.length && face.every((d) => profil.includes(d))) pareilles.push(g.id);
    for (const [vue, formes] of [['face', face], ['profil', profil]] as const) {
      const cle = `${g.slot}|${vue}|${formes.sort().join('|')}`;
      if (vus.has(cle)) copies.push(`${g.id} = ${vus.get(cle)} (${vue})`);
      else vus.set(cle, g.id);
    }
  }
  assert.deepEqual(pareilles, [], 'le même dessin de face et de profil');
  assert.deepEqual(copies, [], 'deux pièces au même dessin');
});

test('chaque arme se voit en main, de face comme de profil', async () => {
  const { apport } = await pret();
  for (const w of WEAPON_LIST) {
    for (const vue of ['face', 'profil'] as const) {
      const n = apport(vue, w.id, {}).length;
      assert.ok(n >= 3, `${w.id} ${vue} : ${n} forme(s)`);
    }
  }
});

test('affichage allégé : une figure rend le repère comme elle l’a trouvé', async () => {
  const { drawFinished } = await import('./finish');
  const t = new Toile();
  t.translate(40, 60);
  const avant = t.repere.six;
  let apres: N6 | null = null;
  const o = { unit: 1, groundY: 100, box: { x0: 0, y0: 0, x1: 80, y1: 100 } };
  drawFinished(t as unknown as CanvasRenderingContext2D, o, (c) => c.translate(500, 500), () => (apres = t.repere.six));
  assert.deepEqual(t.repere.six, avant);
  assert.deepEqual(apres, avant, 'ce qui se pose par-dessus tombe au bon endroit');
});
