// Ce que partagent les pièces d'équipement : les matières de chaque ensemble et le passage de face à profil.
import type { MatRaw } from '../core';
import type { Pal, Pt } from '../forge';
import { RAW, RawKey, rawOf } from '../palette';

const brut = (k: string): MatRaw => (k in RAW ? RAW[k as RawKey] : rawOf(k));
/** M matière, T garniture, A accent (pierre, couleur vive), C cuir ou étoffe, F fourrure ou parement. */
const E = (M: string, T: string, A: string, C: string, F = 'fur'): Pal => ({ M: brut(M), T: brut(T), A: brut(A), C: brut(C), F: brut(F) });

/** Matières des ensembles : le rang de chaque classe (t1 à t7) et les panoplies (v1 à v5). */
export const ENSEMBLES: Record<string, Pal> = {
  glad_t1: E('iron', 'brass', '#A9281F', 'leather', 'cloth'),
  glad_t2: E('bronze', 'brass', '#2C7A8C', 'leather', 'rope'),
  glad_t4: E('bronze', 'gold', 'plume', 'darkLeather', 'white'),
  glad_t5: E('silver', 'gold', 'plumeP', '#3A2F4A', 'white'),
  glad_t6: E('gold', 'white', 'gemR', '#7A2E6E', 'white'),
  glad_t7: E('sunGold', 'white', 'gemB', '#2E5FB8', 'white'),
  glad_v1: E('iron', 'copper', '#8A4B2E', 'leather', 'cloth'),
  glad_v2: E('steel', 'silver', 'cobalt', '#2B4C86', 'white'),
  glad_v3: E('mithril', 'silver', 'gemB', '#3E6E92', 'white'),
  glad_v4: E('roseGold', 'white', 'gemB', '#7E3B4A', 'plumeW'),
  glad_v4b: E('cobalt', 'sunGold', 'gemY', 'white', 'white'),
  glad_v5: E('sunGold', 'white', 'gemR', '#B5451E', 'white'),
  bers_t1: E('leather', 'brass', '#A9281F', 'darkLeather', 'fur'),
  bers_t2: E('darkLeather', 'bone', '#8E2A22', 'leather', 'furDark'),
  bers_t3: E('#7A4530', 'iron', '#C98A3A', 'darkLeather', 'furDark'),
  bers_t4: E('#8A241E', 'darkiron', 'gemR', 'darkLeather', 'furDark'),
  bers_t5: E('darkiron', 'bone', 'ice', '#33475C', 'furWhite'),
  bers_t6: E('#9A2E26', 'gold', 'gemR', 'darkLeather', 'furDark'),
  bers_t7: E('obsidian', 'gold', 'gemR', '#4A181C', 'furDark'),
  bers_v1: E('copper', 'bone', '#7A2E1E', 'leather', 'fur'),
  bers_v2: E('iron', 'steel', 'gemB', 'darkLeather', 'furWhite'),
  bers_v3: E('crimsonSteel', 'brass', 'fire', 'darkLeather', 'leather'),
  bers_v4: E('crimsonSteel', 'sunGold', 'gemY', '#5C1814', 'dragon'),
  bers_v4b: E('obsidian', 'darkiron', 'fire', '#3A2420', 'ash'),
  bers_v5: E('crimsonSteel', 'sunGold', 'fire', '#5C1814', 'gemY'),
  rod_t1: E('#6E7F3A', 'leather', '#C9A23A', 'darkLeather', 'fur'),
  rod_t2: E('#7A4E2C', 'hood', 'jade', 'leather', 'fur'),
  rod_t3: E('#4F6B3A', 'leather', '#B5702E', 'darkLeather', 'fur'),
  rod_t4: E('#8A6542', 'silver', '#C8A060', 'darkLeather', 'plumeW'),
  rod_t5: E('#3E5A46', 'leather', '#B8482E', 'darkLeather', 'fur'),
  rod_t6: E('#2F4F3E', 'silver', 'jade', '#1F3328', 'furDark'),
  rod_t7: E('#E8E2CF', 'gold', 'gemB', '#8FA3B8', 'white'),
  rod_v1: E('leather', 'copper', '#4E6B5A', 'darkLeather', 'fur'),
  rod_v2: E('emeraldSteel', 'brass', 'gemG', '#23523A', 'leather'),
  rod_v3: E('#CFE0EC', 'silver', 'frostCrystal', '#6C8FA8', 'furWhite'),
  rod_v4: E('emeraldSteel', 'silver', 'ice', '#23402F', 'furWhite'),
  rod_v4b: E('roseGold', 'emeraldSteel', 'gemY', '#5A3A2E', 'plumeW'),
  rod_v5: E('mithril', 'sunGold', 'frostCrystal', '#2C5E7A', 'white'),
  arca_t1: E('#7F6E55', 'leather', 'gemB', 'rope', 'cloth'),
  arca_t2: E('#3F4E8C', 'silver', 'gemB', '#28335F', 'cloth'),
  arca_t3: E('#2B3566', 'silver', 'gemY', '#1B2246', 'white'),
  arca_t4: E('#6B3FA0', 'gold', 'gemP', '#432870', 'white'),
  arca_t5: E('#1F4A72', 'gold', 'gemY', '#142A45', 'white'),
  arca_t6: E('#472670', 'gold', 'gemB', '#20113A', 'white'),
  arca_t7: E('#EDE6D8', 'gold', 'gemP', '#B9A8D8', 'white'),
  arca_v1: E('cloth', 'copper', '#2E4A6B', 'leather', 'bone'),
  arca_v2: E('cobalt', 'silver', 'gemB', '#1F3E73', 'white'),
  arca_v3: E('amethyst', 'silver', 'gemP', '#4B2A78', 'white'),
  arca_v4: E('#352A52', 'sunGold', 'gemB', '#171126', 'white'),
  arca_v4b: E('#7A48B8', 'frostCrystal', 'ice', '#43256E', 'white'),
  arca_v5: E('sunGold', 'white', 'frostCrystal', '#D98E2B', 'white'),
  assa_t1: E('#5A4C40', 'leather', '#8A2E22', 'darkLeather', 'rope'),
  assa_t2: E('#3A364C', 'silver', 'gemB', '#23202F', 'cloth'),
  assa_t3: E('#54303E', 'brass', 'gemG', '#2C1A22', 'bone'),
  assa_t4: E('#5A2E2E', 'silver', 'gemR', '#2E1818', 'bone'),
  assa_t5: E('#364252', 'silver', '#8CA6CC', '#1F2731', 'white'),
  assa_t6: E('#2A2438', 'gold', 'gemP', '#15111E', 'white'),
  assa_t7: E('#211D2C', 'voidSteel', 'gemP', '#100D17', 'white'),
  assa_v1: E('darkLeather', 'iron', '#7A2E22', 'leather', 'rope'),
  assa_v2: E('jade', 'brass', 'gemG', '#1F2A28', 'bone'),
  assa_v3: E('crimsonSteel', 'gold', 'gemY', 'voidSteel', 'bone'),
  assa_v4: E('#33294C', 'sunGold', 'plume', '#1A1528', 'bone'),
  assa_v4b: E('#5E3188', 'silver', '#E07AB8', 'voidSteel', 'bone'),
  assa_v5: E('voidSteel', 'gold', 'gemP', '#1A1330', 'bone'),
  // ensembles à thème : un jeu de matières par âge
  th_bourreau_1: E('#5A3E32', 'iron', '#B4232C', 'darkLeather', 'cloth'),
  th_bourreau_2: E('#4A2A2A', 'steel', '#B4232C', '#2C1818', 'cloth'),
  th_bourreau_3: E('#33232A', 'darkiron', '#C22A33', '#1E1418', 'bone'),
  th_bourreau_4: E('#241A1F', 'crimsonSteel', 'gemR', '#140E11', 'gold'),
  th_titan_1: E('#8A7F70', 'leather', 'iron', 'darkLeather', 'rope'),
  th_titan_2: E('iron', 'bronze', 'brass', 'leather', 'rope'),
  th_titan_3: E('darkiron', 'copper', 'gemY', 'darkLeather', 'steel'),
  th_titan_4: E('#5B5F6E', 'copper', 'fire', '#2E303A', 'steel'),
  th_danse_lame_1: E('#6E5138', 'brass', 'plume', '#3E2C20', 'cloth'),
  th_danse_lame_2: E('#1F5A58', 'silver', 'white', '#143B3A', 'cloth'),
  th_danse_lame_3: E('#22344F', 'gold', 'plume', '#141F31', 'white'),
  th_danse_lame_4: E('#D9DEE6', 'jade', 'gemG', '#7E8EA6', 'white'),
  th_tempete_1: E('#6C7F92', 'leather', 'iron', '#46525F', 'plumeW'),
  th_tempete_2: E('#2F4E7A', 'silver', 'gemY', '#1D3150', 'steel'),
  th_tempete_3: E('#27506E', 'brass', 'gemY', '#173246', 'steel'),
  th_tempete_4: E('#C9D8E6', 'cobalt', 'gemB', '#5E7FA6', 'white'),
  th_fleau_1: E('#5A5F3C', 'leather', '#8FB03A', '#3A3E26', 'bone'),
  th_fleau_2: E('#3E4A34', 'brass', '#9CC552', '#28301F', 'bone'),
  th_fleau_3: E('#33352F', 'emeraldSteel', '#9CC552', '#1E1F1B', 'bone'),
  th_fleau_4: E('#24262A', 'jade', '#B6E05A', '#131416', 'bone'),
  th_lame_sort_1: E('#5E6076', 'leather', 'gemB', '#3E4056', 'steel'),
  th_lame_sort_2: E('#4A4488', 'steel', 'gemB', '#2E2A58', 'steel'),
  th_lame_sort_3: E('#2C3A78', 'gold', 'gemY', '#1A2450', 'steel'),
  th_lame_sort_4: E('#E4DFF2', 'amethyst', 'gemP', '#8C78C4', 'silver'),
  th_immortel_1: E('#7C7A70', 'leather', '#6E8A4A', '#4E4C44', 'rope'),
  th_immortel_2: E('#6A4E30', 'jade', 'hood', '#42301D', 'rope'),
  th_immortel_3: E('#5E7058', 'bronze', 'gemG', '#3A4836', 'hood'),
  th_immortel_4: E('#5E6B66', 'emeraldSteel', 'gemG', '#38423F', 'hood'),
  th_dompteur_1: E('#7A5A3A', 'leather', '#C98A3A', '#4E3824', 'fur'),
  th_dompteur_2: E('#5E3F28', 'bone', '#B5451E', '#3A2618', 'fur'),
  th_dompteur_3: E('#4A3A2C', 'copper', '#C8703D', '#2C2219', 'furDark'),
  th_dompteur_4: E('#3A2C24', 'gold', 'gemY', '#221914', '#C98E3A'),
};
const NEUTRE = E('iron', 'brass', 'gemR', 'leather', 'fur');

/** « glad_helm_v4b_epi » → « glad_v4b » ; « th_titan_helm_3 » → « th_titan_3 ». */
export function cleEnsemble(id: string): string | null {
  let m = /^(glad|bers|rod|arca|assa)_[a-z]+_(t\d|v\db?)(_|$)/.exec(id);
  if (m) return `${m[1]}_${m[2]}`;
  m = /^th_(.+)_(helm|shoulders|armor|gloves|amulet)_(\d)$/.exec(id);
  return m ? `th_${m[1]}_${m[3]}` : null;
}
/** Pièce d'un ensemble à thème : son thème et son âge. */
export function themeDe(id: string): { theme: string; age: number } | null {
  const m = /^th_(.+)_(helm|shoulders|armor|gloves|amulet)_(\d)$/.exec(id);
  return m ? { theme: m[1], age: Number(m[3]) } : null;
}
/** Matières propres aux pièces nommées du catalogue. */
export const PROPRES: Record<string, Pal> = {
  // armures
  cuirasse_cloutee: E('leather', 'iron', '#A9281F', 'darkLeather', 'cloth'),
  brigandine_fer: E('#2F7D4E', 'brass', 'gemG', 'leather', 'iron'),
  cotte_argent: E('silver', 'leather', '#7A2E22', 'darkLeather', 'cloth'),
  carapace_obsidienne: E('obsidian', 'gemP', 'gemP', '#241D33', 'bone'),
  lorica_gladiateur: E('iron', 'brass', '#A9281F', 'leather', 'cloth'),
  armure_pantheon: E('gold', 'white', 'gemR', '#C9BFA6', 'white'),
  armure_valkyrie: E('silver', 'gold', 'gemB', '#2E5FB8', 'plumeW'),
  armure_olympe: E('sunGold', 'white', 'gemB', '#2E5FB8', 'white'),
  manteau_pyro: E('#B8402A', '#F2A03A', 'fire', '#6E1F14', 'gemY'),
  plastron_azur: E('#4D8DC4', 'silver', 'gemB', '#2C5B8A', 'white'),
  robe_etoiles: E('#2B3566', 'silver', 'gemY', '#1B2246', 'white'),
  robe_archimage: E('#EDE6D8', 'gold', 'gemP', '#6B3FA0', 'white'),
  tunique_brousse: E('#6E7F3A', 'leather', '#C9A23A', 'darkLeather', 'hood'),
  justaucorps_chasseur: E('#7A4E2C', 'bone', '#4F6B3A', 'darkLeather', 'fur'),
  tunique_nuit: E('#3A364C', 'silver', 'gemB', '#23202F', 'cloth'),
  manteau_spectre: E('#4A4A58', '#26252F', 'ice', '#2B2A36', 'bone'),
  harnais_berserker: E('darkLeather', 'iron', 'bone', 'leather', 'furDark'),
  plastron_colosse: E('darkiron', 'gold', 'gemR', '#8F2119', 'bone'),
};
export function palDe(id: string): Pal {
  const k = cleEnsemble(id);
  return PROPRES[id] ?? (k ? ENSEMBLES[k] : undefined) ?? NEUTRE;
}
export const propre = E;

/* ================= Du buste de face au buste de profil ================= */
/** Contour du buste vu de face, et le même en combat (trois quarts). */
export const BUSTE = 'M-25 6 C-26 -10 -30 -26 -32 -40 C-33 -53 -28 -62 -18 -65 L-8 -67.5 C-4 -61 4 -61 8 -67.5 L18 -65 C28 -62 33 -53 32 -40 C30 -26 26 -10 25 6 Z';
const BUSTE_PROFIL = 'M-20 6 C-22 -10 -26 -28 -27.5 -42 C-28.5 -53 -22.5 -61.5 -12.5 -64.5 L-4 -66.5 C1 -60 12 -60 18 -66.5 C29 -65.5 36.5 -59 37.5 -48 C38.5 -38 34.5 -30 31.5 -24 C28.5 -18 27.5 -8 26.5 6 Z';

/** Bords gauche et droit d'un contour, ligne par ligne. */
function bords(d: string): { y0: number; l: number[]; r: number[] } {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const cmd = d.match(/[MLCZ]/g) ?? [];
  const pts: Pt[] = [];
  let i = 0;
  let [cx, cy] = [0, 0];
  for (const c of cmd) {
    if (c === 'M' || c === 'L') {
      const [x, y] = [n[i], n[i + 1]];
      i += 2;
      for (let k = 1; k <= 12; k++) pts.push([cx + ((x - cx) * k) / 12, cy + ((y - cy) * k) / 12]);
      if (c === 'M') pts.length = 0;
      pts.push([x, y]);
      [cx, cy] = [x, y];
    } else if (c === 'C') {
      const p = n.slice(i, i + 6);
      i += 6;
      for (let k = 1; k <= 40; k++) {
        const t = k / 40;
        const u = 1 - t;
        pts.push([
          u * u * u * cx + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t * t * t * p[4],
          u * u * u * cy + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t * t * t * p[5],
        ]);
      }
      [cx, cy] = [p[4], p[5]];
    }
  }
  const [y0, y1] = [-67, 6];
  const l: number[] = [];
  const r: number[] = [];
  for (let y = y0; y <= y1; y++) {
    let [a, b] = [Infinity, -Infinity];
    for (const [px, py] of pts) if (Math.abs(py - y) <= 1.1) [a, b] = [Math.min(a, px), Math.max(b, px)];
    l.push(Number.isFinite(a) ? a : l[l.length - 1] ?? 0);
    r.push(Number.isFinite(b) ? b : r[r.length - 1] ?? 0);
  }
  return { y0, l, r };
}
let BORDS: { f: ReturnType<typeof bords>; p: ReturnType<typeof bords> } | null = null;
/** Milieu de la poitrine vue de trois quarts : le cou, puis le sternum, plus en avant. */
const AXE: Pt[] = [[-68, 7], [-61, 7.4], [-54, 11], [-46, 15], [-38, 17.2], [-20, 18], [6, 16]];
const axe = (y: number) => {
  if (y <= AXE[0][0]) return AXE[0][1];
  for (let i = 1; i < AXE.length; i++) if (y <= AXE[i][0]) return AXE[i - 1][1] + ((AXE[i][1] - AXE[i - 1][1]) * (y - AXE[i - 1][0])) / (AXE[i][0] - AXE[i - 1][0]);
  return AXE[AXE.length - 1][1];
};
/** Un point du buste de face, à sa place sur le buste de profil. */
export function profil(x: number, y: number): Pt {
  BORDS ??= { f: bords(BUSTE), p: bords(BUSTE_PROFIL) };
  const i = Math.max(0, Math.min(73, y + 67));
  const at = (t: number[]) => {
    const k = Math.floor(i);
    return t[k] + ((t[Math.min(73, k + 1)] ?? t[k]) - t[k]) * (i - k);
  };
  const w = at(BORDS.f.r);
  const pl = at(BORDS.p.l);
  const pr = at(BORDS.p.r);
  const c = axe(y);
  const b = (pr - pl) / (2 * w);
  const q = ((pr + pl) / 2 - c) / (w * w);
  const u = Math.max(-w, Math.min(w, x));
  // hors du buste (fourrure, col, pointes) : on prolonge sans déformer
  return [c + b * u + q * u * u + (x - u) * 0.9, y];
}
/** Vignette : une carrure plus fière, la taille marquée. */
export function carrure(x: number, y: number): Pt {
  const K: Pt[] = [[-74, 1], [-62, 1.04], [-46, 1.09], [-32, 1.02], [-18, 0.9], [-6, 0.83], [6, 0.86], [40, 1]];
  let k = K[0][1];
  if (y >= K[K.length - 1][0]) k = K[K.length - 1][1];
  else for (let i = 1; i < K.length; i++) if (y <= K[i][0]) {
    k = K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * Math.max(0, y - K[i - 1][0])) / (K[i][0] - K[i - 1][0]);
    break;
  }
  return [x * k, y];
}
