// Matières du style encré : une couleur de base donne trois tons (base, ombre, lumière),
// puis l'arène les teinte (ambiance, couleur d'ombre, couleur de la lumière).
import { css, hexRgb, Mat, matFrom, MatRaw, mixRgb, RGB, WHITE } from './core';

export type InkSceneId = 'colosseum' | 'canyon' | 'dojo' | 'cour' | 'neutre';

interface SceneGrade {
  amb: string;
  kb: number;
  shd: string;
  ks: number;
  lit: string;
  kl: number;
}
const SCENES: Record<InkSceneId, SceneGrade> = {
  colosseum: { amb: '#F4D8A8', kb: 0.05, shd: '#6E3A3C', ks: 0.2, lit: '#FFF6DA', kl: 0.3 },
  canyon: { amb: '#F2A469', kb: 0.15, shd: '#7A2C2A', ks: 0.32, lit: '#FFD39A', kl: 0.55 },
  dojo: { amb: '#5E5E90', kb: 0.27, shd: '#24224A', ks: 0.42, lit: '#FFB35A', kl: 0.62 },
  cour: { amb: '#F4D8A8', kb: 0.04, shd: '#6E3A3C', ks: 0.18, lit: '#FFF6DA', kl: 0.3 },
  neutre: { amb: '#FFFFFF', kb: 0, shd: '#6E3A3C', ks: 0.1, lit: '#FFF6DA', kl: 0.2 },
};

let SCENE: InkSceneId = 'cour';
let SCENE_RGB = gradeRgb(SCENES.cour);
function gradeRgb(g: SceneGrade) {
  return { amb: hexRgb(g.amb), shd: hexRgb(g.shd), lit: hexRgb(g.lit), kb: g.kb, ks: g.ks, kl: g.kl };
}
/** Choisit la lumière de l'arène pour tous les dessins qui suivent. */
export function setInkScene(id: InkSceneId | string) {
  const key = (id in SCENES ? id : 'cour') as InkSceneId;
  if (key === SCENE) return;
  SCENE = key;
  SCENE_RGB = gradeRgb(SCENES[key]);
  CACHE.clear();
}
export function inkScene() {
  return SCENE;
}

/** Variante d'affichage : normale, éloignée (côté loin du corps), éclair blanc, suie, gel, poison. */
export interface Variant {
  far?: boolean;
  flash?: number;
  soot?: number;
  frost?: number;
  venom?: number;
}
const SOOT: RGB = [66, 48, 40];
const SOOT_S: RGB = [38, 27, 22];
const FROST: RGB = [190, 228, 250];
const FROST_S: RGB = [110, 160, 200];

const CACHE = new Map<string, Mat>();
/** Matière finale (chaînes CSS) d'une matière brute, teintée par l'arène et la variante. */
export function grade(raw: MatRaw, v: Variant = {}): Mat {
  const key = raw[0].join(',') + '|' + raw[1].join(',') + '|' + raw[2].join(',') + '|' + (v.far ? 1 : 0) + '|' + (v.flash ?? 0).toFixed(2) + '|' + (v.soot ?? 0).toFixed(2) + '|' + (v.frost ?? 0).toFixed(2);
  const hit = CACHE.get(key);
  if (hit) return hit;
  const g = SCENE_RGB;
  let b = mixRgb(raw[0], g.amb, g.kb);
  let s = mixRgb(raw[1], g.shd, g.ks);
  let l = mixRgb(raw[2], g.lit, g.kl);
  if (v.far) {
    b = mixRgb(b, s, 0.3);
    l = mixRgb(l, b, 0.4);
  }
  if (v.frost && v.frost > 0) {
    const q = v.frost * 0.45;
    b = mixRgb(b, FROST, q);
    s = mixRgb(s, FROST_S, q);
    l = mixRgb(l, [240, 250, 255], q);
  }
  if (v.soot && v.soot > 0) {
    const q = v.soot * 0.62;
    b = mixRgb(b, SOOT, q);
    s = mixRgb(s, SOOT_S, q);
    l = mixRgb(l, SOOT, q * 0.8);
  }
  if (v.flash && v.flash > 0) {
    b = mixRgb(b, WHITE, v.flash);
    s = mixRgb(s, WHITE, v.flash);
    l = mixRgb(l, WHITE, v.flash);
  }
  const out = { b: css(b), s: css(s), l: css(l) };
  if (CACHE.size > 4000) CACHE.clear();
  CACHE.set(key, out);
  return out;
}

/* ---------- matières fixes (métaux, cuir, bois, gemmes…) ---------- */
const H = (b: string, s: string, l: string): MatRaw => [hexRgb(b), hexRgb(s), hexRgb(l)];
export const RAW = {
  leather: H('#8D5A33', '#5A381E', '#C58A5A'),
  darkLeather: H('#5E3C27', '#3A2416', '#8A5E40'),
  boot: H('#6B4329', '#432816', '#A06E49'),
  brass: H('#D9A33B', '#986A1D', '#FFE49A'),
  steel: H('#C4CDD6', '#7D8A98', '#FBFDFF'),
  iron: H('#8C959F', '#59616B', '#DCE2E8'),
  darkiron: H('#5F6772', '#3B4149', '#A9B2BC'),
  wood: H('#B67C46', '#7C5029', '#DDA66E'),
  darkwood: H('#7A4E2C', '#4F311A', '#A9764B'),
  eye: H('#FFF8EE', '#E0D2C2', '#FFFFFF'),
  mouth: H('#6A1A14', '#45100C', '#8A2A20'),
  gold: H('#E3AE3C', '#A4701D', '#FFEDA8'),
  bronze: H('#C99039', '#8A5D20', '#F6D58E'),
  bronzeD: H('#D69C3C', '#93601F', '#FFE2A0'),
  silver: H('#D9DEE6', '#929CAA', '#FFFFFF'),
  bone: H('#F0E4C8', '#C4AE87', '#FFFCF0'),
  fur: H('#7B5535', '#4F3421', '#AC7F57'),
  furDark: H('#4E3B2E', '#2F231B', '#7A6250'),
  furWhite: H('#E8E2D6', '#B4AA98', '#FFFFFF'),
  obsidian: H('#3A3346', '#221D2B', '#6E6488'),
  cloth: H('#E9DFC9', '#B8A98C', '#FFF8EA'),
  rope: H('#CDAE78', '#937646', '#F0D9A6'),
  visor: H('#3A2419', '#2A1810', '#4F3424'),
  paint: H('#C8372A', '#8F2119', '#E85A45'),
  white: H('#F7F3EA', '#CFC6B5', '#FFFFFF'),
  gemB: H('#3D8FE2', '#1E5A9F', '#C2E8FF'),
  gemR: H('#D7283A', '#8D1424', '#FF9DA8'),
  gemG: H('#2FA866', '#1A6B3F', '#A6F0C4'),
  gemP: H('#9B5CE0', '#5F3196', '#DCC2FF'),
  gemY: H('#F2C230', '#A87E14', '#FFF0A8'),
  ice: H('#BFE8FA', '#6FB2D6', '#F4FCFF'),
  fire: H('#FF7A2E', '#C2401A', '#FFD27A'),
  plume: H('#C8302A', '#86201B', '#F2715C'),
  dragon: H('#B8322A', '#7E1F19', '#E2675A'),
  plumeP: H('#71399F', '#48236A', '#AA7AD8'),
  plumeW: H('#EDE6D8', '#B9AE98', '#FFFFFF'),
  ribbon: H('#3F72D4', '#26489A', '#8FB6FF'),
  hood: H('#557E3C', '#36552A', '#8DB866'),
  hoodIn: H('#2E4824', '#1F3218', '#4C6C37'),
  mask: H('#4B3B68', '#2F2543', '#7C6AA2'),
  shadowCloth: H('#34314A', '#1E1C2C', '#5A5678'),
  ash: H('#5A514D', '#3C3532', '#7E7570'),
  mithril: H('#CFE8F7', '#7BA2BE', '#FFFFFF'),
  crimsonSteel: H('#A62B2B', '#601418', '#EF7A7A'),
  jade: H('#2FA474', '#186346', '#92F2C8'),
  cobalt: H('#3468B5', '#1B3A6E', '#92C7FF'),
  amethyst: H('#8848C4', '#4B2276', '#DCAEFF'),
  voidSteel: H('#2C2440', '#161124', '#8574B5'),
  sunGold: H('#F5BE38', '#AE7312', '#FFF5B8'),
  emeraldSteel: H('#367D56', '#1D4D34', '#88DAA9'),
  copper: H('#C8703D', '#83431E', '#F7B78A'),
  frostCrystal: H('#82D8FC', '#3486BC', '#F0FAFF'),
  roseGold: H('#DC8D74', '#944F3D', '#FFD4C2'),
  boneDark: H('#C8B494', '#877256', '#F4E6CE'),
};
export type RawKey = keyof typeof RAW;

/** Matière brute d'une couleur quelconque (cache par couleur). */
const FROM = new Map<string, MatRaw>();
export function rawOf(hex: string): MatRaw {
  let m = FROM.get(hex);
  if (!m) {
    m = matFrom(hex);
    FROM.set(hex, m);
  }
  return m;
}
/** Matière d'une couleur, plus foncée (k < 1) ou plus claire (k > 1). */
export function rawShade(hex: string, k: number): MatRaw {
  const key = hex + '@' + k;
  let m = FROM.get(key);
  if (!m) {
    const c = hexRgb(hex);
    const t: RGB = k < 1 ? [c[0] * k, c[1] * k, c[2] * k] : mixRgb(c, [255, 250, 240], Math.min(0.9, k - 1));
    m = matFrom(toHex(t));
    FROM.set(key, m);
  }
  return m;
}
export const toHex = (c: RGB) => '#' + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
