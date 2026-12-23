// Les casques, un par un. Chaque composition se lit dans les deux vues : de face (Cellule) et de profil (combat).
// Lettres des matières : M matière, T garniture, A accent, C cuir ou étoffe, F fourrure ou parement (voir commun.ts).
import type { MatRaw } from '../core';
import type { DC } from '../dc';
import { type Cadre, reunir } from '../etendue';
import { cadreDe, clou, eclair, Etabli, immobile, etoile, etoileD, gemme, matiere, Op, ov, Pal, peindre, plume, pose, rond, runes } from '../forge';
import {
  aigrette, ailes, becRapace, bois, bol, bordFourrure, brasier, cagoule, capuche, cercle, chapeau, cimier, cornes, cristaux, demiMasque, domino, embleme,
  ferme, fondCapuche, gueule, K, lauriers, lisereFeuilles, masque, oreilles, pendants, pierre, pointes, pts, rayons, S, souche, surFront, veines, voile,
} from './casque-formes';
import { palDe, propre, themeDe } from './commun';
import { cordon, sigle } from './sigles';

export interface Casque {
  /** cheveux visibles : tous, la nuque seulement, aucun */
  ch?: 'full' | 'nape' | 'none';
  /** oreilles visibles */
  or?: boolean;
  /** ce qu'il cache du visage */
  couvre?: 'bouche' | 'visage';
  /** une mèche dépasse sur le front, de face */
  frange?: boolean;
  g: (k: K) => void;
  /** derrière la tête : cimier, voile, corne du fond */
  dos?: (k: K) => void;
  pal?: Pal;
  /** rubans qui flottent en combat : matière, hauteur de l'attache */
  rubans?: [string, number];
}
type Port = Omit<Casque, 'g' | 'dos' | 'pal' | 'rubans'>;
/** Casque ouvert, oreilles à l'air. */
const NU: Port = { ch: 'nape', or: true };
/** Casque ouvert, garde-joues. */
const JOUES: Port = { ch: 'nape', or: false };
const CLOS: Port = { ch: 'none', or: false, couvre: 'visage' };
const CAPU: Port = { ch: 'none', or: false, frange: true };
const VOILE: Port = { ch: 'none', or: false, couvre: 'bouche' };
const TETE: Port = { ch: 'full', or: true };
const MASQ: Port = { ch: 'full', or: true, couvre: 'bouche' };
const FACE: Port = { ch: 'full', or: true, couvre: 'visage' };

/** Le même dessin, décalé ou tourné. */
const dans = (k: K, x: number, y: number, rot: number, s: number, g: (h: K) => void) => k.e.at(x, y, rot, s, s, (e) => g({ ...k, e }));
/** Petites étoiles semées sur une étoffe, selon la vue. */
const semis = (k: K, F: [number, number, number][], P: [number, number, number][], m: string) => (k.f ? F : P).forEach(([x, y, r]) => etoile(k.e, x, y, r, m));

export const CASQUES: Record<string, Casque> = {
  /* ---------- gladiateur ---------- */
  heaume_gladiateur: { ...NU, pal: propre('bronze', 'brass', 'plume', 'leather', 'bone'), dos: (k) => cimier(k, 'brosse', 'A', 'T'), g: (k) => bol(k, 'M', { arete: 'T', bord: 'T', rivets: 'M', nuque: 'M*0.9' }) },
  glad_helm_t1: { ...JOUES, g: (k) => { bol(k, 'M', { joues: 'C', nasal: 'M*0.9', bord: 'M*0.84', rivets: 'T' }); } },
  glad_helm_v1_com: { ...CLOS, g: (k) => { ferme(k, 'barbute', 'M', 'T'); k.e.l(k.f ? 'M-18 -74 L-10 -70 M14 -78 L20 -70 M-24 -58 L-18 -60' : 'M-10 -72 L-2 -70 M14 -78 L20 -70 M-24 -40 L-18 -36', 1.6); } },
  casque_spartiate: { ...CLOS, pal: propre('bronzeD', 'bronze', 'plume', 'leather', 'bone'), dos: (k) => cimier(k, 'crin', 'A', 'M'), g: (k) => ferme(k, 'corinthe', 'M', 'T') },
  glad_helm_v2_unc: { ...CLOS, dos: (k) => cimier(k, 'queue', 'A', 'T'), g: (k) => ferme(k, 'heaume', 'M', 'T') },
  diademe_titan: { ...TETE, pal: propre('gold', 'sunGold', 'gemY', '#7E3B1E', 'white'), g: (k) => { pointes(k, 'T', 22, 7); cercle(k, 'M', 9); if (k.f) k.e.duo((g) => sigle(g, 'soleil', 27, -54, 0.5, 'M', 'A')); else sigle(k.e, 'soleil', -4, -65, 0.56, 'M', 'A'); pierre(k, 'A', 6.4, 9); } },
  glad_helm_v3_rar: { ...CLOS, dos: (k) => cimier(k, 'lame', 'T'), g: (k) => { ferme(k, 'corinthe', 'M', 'T'); if (k.f) k.e.duo((g) => g.l('M-12 -58 C-18 -66 -20 -74 -17 -82', 1.6, 'T.l')); else k.e.l('M-24 -52 C-14 -64 0 -70 16 -70', 1.8, 'T.l'); pierre(k, 'A', 5.4, 7.6, -5); } },
  glad_helm_v4_epi: { ...JOUES, dos: (k) => ailes(k, 'F', { loin: true, s: 1.24 }), g: (k) => { bol(k, 'M', { joues: 'M', bord: 'T', nasal: 'T', nuque: 'M*0.9' }); ailes(k, 'F', { s: 1.24 }); pierre(k, 'A', 4.8, 6.4); } },
  heaume_obsidienne: { ...CLOS, pal: propre('obsidian', 'gemP', 'gemP', '#241D33', 'bone'), dos: (k) => cimier(k, 'lame', 'A'), g: (k) => { ferme(k, 'bec', 'M', 'T', '#D9B8FF'); k.e.l(k.f ? 'M-14 -84 L-20 -66 L-15 -56 M14 -84 L20 -66 L15 -56' : 'M-4 -92 L-10 -72 L-2 -58 M-10 -72 L-26 -62', 1.8, 'A.l'); } },
  glad_helm_v4b_epi: { ...CLOS, g: (k) => { ferme(k, 'heaume', 'M', 'T'); dans(k, 0, k.f ? -27 : -24, 0, 1, (h) => pointes(h, 'T', 17, 5, { boule: 'A' })); if (k.f) S(k.e, 'M-39 -84 C-20 -90 20 -90 39 -84 L39 -77 C20 -83 -20 -83 -39 -77 Z', 'T', { d: 1.8 }); else S(k.e, 'M-34 -80 C-10 -92 20 -92 42 -84 L41 -77 C20 -85 -10 -84 -34 -73 Z', 'T', { d: 1.8 }); } },
  glad_helm_t6: { ...JOUES, dos: (k) => cimier(k, 'transverse', 'C', 'M'), g: (k) => { bol(k, 'M', { joues: 'M', bord: 'M*1.12', nuque: 'M*0.9' }); lauriers(k, 'T'); pierre(k, 'A', 4.6, 5.6, 1); } },
  glad_helm_v5_leg: { ...CLOS, dos: (k) => rayons(k, 'M', 34, 11), g: (k) => { ferme(k, 'corinthe', 'M', 'T'); embleme(k, 'soleil', 0.92, 'T', 'A', -1); } },
  couronne_fer: { ...TETE, pal: propre('darkiron', 'iron', 'amethyst', 'darkLeather', 'bone'), g: (k) => { pointes(k, 'M', 19, 5); cercle(k, 'M', 10); for (const t of [-0.72, -0.36, 0.36, 0.72]) { const [x, y] = surFront(k, t); clou(k.e, x, y, 2, 'T'); } pierre(k, 'A', 5, 6.4); } },
  couronne_olympe: { ...TETE, rubans: ['white', -60], pal: propre('gold', 'sunGold', 'gemB', '#2E5FB8', 'white'), g: (k) => { cercle(k, 'M', 4.6); lauriers(k, 'M'); if (k.f) k.e.duo((g) => plume(g, -34, -56, -34, 30, 'F')); else { plume(k.e, -10, -62, -74, 34, 'F'); plume(k.e, -8, -66, -52, 30, 'F'); } pierre(k, 'A', 5.6, 7.6); } },

  /* ---------- berserker ---------- */
  heaume_tempete: { ...JOUES, pal: propre('cobalt', 'silver', 'gemY', '#23406E', 'white'), dos: (k) => cimier(k, 'lame', 'T'), g: (k) => { bol(k, 'M', { joues: 'M', nasal: 'T', bord: 'T', nuque: 'M*0.9' }); if (k.f) { eclair(k.e, -17, -72, -14, 0.78, 'A'); eclair(k.e, 17, -72, 14, 0.78, 'A'); } else { eclair(k.e, 2, -73, 24, 0.94, 'A'); eclair(k.e, -20, -67, 34, 0.66, 'A'); } } },
  bers_helm_t1: { ...NU, dos: (k) => cornes(k, 'courtes', 'bone', { loin: true }), g: (k) => { bol(k, 'M', { arete: 'T' }); cornes(k, 'courtes', 'bone'); bordFourrure(k, 'F', true); } },
  bers_helm_v1_com: { ...JOUES, g: (k) => { bol(k, 'M', { pointu: true, nasal: 'T', joues: 'F', nuque: 'F*0.9', arete: 'M*0.8' }); bordFourrure(k, 'F', true); } },
  casque_cornes: { ...NU, pal: propre('darkiron', 'iron', 'bone', 'darkLeather', 'fur'), dos: (k) => cornes(k, 'taureau', 'A', { loin: true }), g: (k) => { bol(k, 'M', { arete: 'T', nasal: 'T' }); cornes(k, 'taureau', 'A'); bordFourrure(k, 'F', true); } },
  bers_helm_v2_unc: { ...CAPU, g: (k) => { gueule(k, 'loup', '#7F848C', { clair: '#B9BEC4', oeil: 'A' }); } },
  bers_helm_t3: { ...CAPU, g: (k) => { gueule(k, 'ours', 'M', { oeil: 'A' }); if (k.f) k.e.duo((g) => clou(g, -30, -89, 3.4, 'T')); else clou(k.e, -14, -91, 3.4, 'T'); } },
  masque_dragon: { ...CLOS, pal: propre('dragon', 'gold', 'gemY', '#5C1814', 'bone'), dos: (k) => cornes(k, 'dragon', 'T', { loin: true, s: 1.12 }), g: (k) => { ferme(k, 'bec', 'M', 'T', '#FFD86A'); cornes(k, 'dragon', 'T', { s: 1.12 }); if (k.f) { k.e.duo((g) => S(g, 'M-29 -42 C-20 -48 -10 -46 -2 -36 L-6 -34 C-12 -40 -20 -42 -28 -38 Z', 'T', { d: 1.4 })); k.e.l('M-8 -84 L0 -78 L8 -84 M-12 -74 L0 -66 L12 -74 M-10 -62 L0 -56 L10 -62', 1.5); } else { S(k.e, 'M12 -53 C22 -59 36 -57 44 -48 L41 -44.6 C33 -51 22 -52 13 -47.6 Z', 'T', { d: 1.4 }); k.e.l('M4 -92 L8 -82 L18 -84 M-8 -84 L-4 -73 L8 -76 M-22 -74 L-16 -62 L-4 -66', 1.5); } } },
  bers_helm_v3_rar: { ...CLOS, g: (k) => { ferme(k, 'grille', 'M', 'T', '#FFB347'); embleme(k, 'enclume', 0.76, 'T', 'darkiron', -4); } },
  bers_helm_t5: { ...JOUES, g: (k) => { bol(k, 'M', { nasal: 'T', joues: 'M', nuque: 'M*0.86', arete: 'T' }); cristaux(k, 'A', 36, 7); bordFourrure(k, 'F', true); } },
  bers_helm_v4_epi: { ...CAPU, g: (k) => { gueule(k, 'dragon', 'M', { clair: 'M*1.16', oeil: 'A' }); } },
  bers_helm_v4b_epi: { ...JOUES, dos: (k) => brasier(k, 'fire', 'gemY', 1.05), g: (k) => { bol(k, 'M', { joues: 'M', nasal: 'M*1.2', nuque: 'M*0.86' }); veines(k, 'A', 2.2); if (k.f) S(k.e, 'M-22 -86 L-12 -94 L-4 -88 L5 -95 L13 -88 L23 -85 L19 -78 L8 -82 L-2 -79 L-12 -82 Z', 'T', { d: 2 }); else S(k.e, 'M-26 -78 L-14 -90 L-5 -84 L6 -93 L15 -86 L27 -84 L24 -76 L10 -80 L-2 -77 L-14 -74 Z', 'T', { d: 2 }); } },
  heaume_warlord: { ...CLOS, pal: propre('darkiron', 'gold', 'plume', '#8F2119', 'furDark'), dos: (k) => cimier(k, 'crin', 'A', 'T'), g: (k) => { ferme(k, 'barbute', 'M', 'T'); cornes(k, 'belier', 'bone'); embleme(k, 'crane', 0.7, 'T', 'gemR', -2); } },
  bers_helm_v5_leg: { ...CLOS, dos: (k) => { cornes(k, 'taureau', '#3A1712', { loin: true, s: 1.08 }); brasier(k, 'fire', 'gemY', 1.12); }, g: (k) => { ferme(k, 'corinthe', 'M', 'T', '#FFC24A'); veines(k, 'A', 2); cornes(k, 'taureau', '#3A1712', { s: 1.08 }); } },
  bers_helm_t7: { ...CLOS, dos: (k) => cornes(k, 'dragon', 'M', { loin: true, s: 1.2 }), g: (k) => { ferme(k, 'corinthe', 'M', 'T', '#FF5A4A'); cristaux(k, 'A', 34, 5); cornes(k, 'dragon', 'M', { s: 1.2 }); bordFourrure(k, 'F', true); } },

  /* ---------- rôdeur ---------- */
  casque_pisteur: { ...JOUES, pal: propre('#55703A', 'leather', 'plumeW', 'darkLeather', 'fur'), dos: (k) => aigrette(k, 'A', 42), g: (k) => { bol(k, 'M', { joues: 'C', bord: 'T', nuque: 'C' }); k.e.l(k.f ? 'M0 -92 L0 -58 M-18 -86 C-22 -76 -23 -66 -23 -58 M18 -86 C22 -76 23 -66 23 -58' : 'M4 -87 C6 -78 6 -70 5 -64 M-16 -78 C-18 -70 -18 -62 -16 -57', 1.3); clou(k.e, k.f ? 31 : -12, k.f ? -52 : -58, 3.4, 'brass'); } },
  rod_helm_v1_com: { ...CAPU, dos: (k) => fondCapuche(k, 'C'), g: (k) => { capuche(k, 'M', 'C', { bord: 'T' }); } },
  capuche_sylvestre: { ...CAPU, pal: propre('hood', 'hoodIn', '#7FA83E', '#4A3420', 'fur'), dos: (k) => fondCapuche(k, 'T'), g: (k) => { capuche(k, 'M', 'T'); lisereFeuilles(k, 'A'); } },
  rod_helm_v2_unc: { ...CAPU, dos: (k) => fondCapuche(k, 'C*0.6'), g: (k) => { capuche(k, 'C', 'C*0.6', { bord: 'T' }); dans(k, 0, k.f ? -8 : -7, 0, 1.08, (h) => { cercle(h, 'M', 9); pierre(h, 'A', 5.4, 7.4); }); } },
  rod_helm_t3: { ...VOILE, dos: (k) => fondCapuche(k, 'C'), g: (k) => {
    capuche(k, 'M', 'C', { masque: 'A' });
    if (k.f) { S(k.e, 'M-34 -66 L-20 -82 L-12 -70 L-26 -56 Z', 'T', { d: 1.6 }); k.e.l('M-33 -70 L-29 -74 M-26 -78 L-22 -82 M-16 -80 L-13 -75 M-15 -66 L-19 -62 M-23 -58 L-28 -56', 1.6, 'cloth.b'); } else { S(k.e, 'M-24 -72 L-8 -82 L0 -68 L-15 -57 Z', 'T', { d: 1.6 }); k.e.l('M-22 -75 L-17 -78 M-12 -81 L-6 -82 M-5 -78 L-2 -73 M-2 -65 L-7 -61 M-12 -57 L-17 -59', 1.6, 'cloth.b'); }
  } },
  rod_helm_v3_rar: { ...CAPU, dos: (k) => fondCapuche(k, 'C'), g: (k) => { capuche(k, 'M', 'C', { fourrure: 'F' }); embleme(k, 'flocon', 0.78, 'A', 'A', k.f ? -14 : -8); } },
  rod_helm_t4: { ...CAPU, dos: (k) => { fondCapuche(k, 'C'); if (!k.f) for (const [r, l] of [[-86, 32], [-66, 36]]) plume(k.e, -30, -76, r, l, 'F'); }, g: (k) => { capuche(k, 'M', 'C', { bord: 'C', pointe: false }); if (k.f) k.e.duo((g) => { for (const [x, y, r, l] of [[-34, -70, -56, 34], [-29, -82, -36, 32]] as const) plume(g, x, y, r, l, 'F'); }); becRapace(k, 'T'); if (k.f) k.e.duo((g) => g.s(rond(-18, -72, 4.4), 'A', { d: 1, lw: 1.6, wo: 0.4 }).l('M-18 -72 L-17.9 -72', 3, 'ink')); else k.e.s(rond(14, -74, 5), 'A', { d: 1, lw: 1.6, wo: 0.4 }).l('M15 -74 L15.1 -74', 3.4, 'ink'); } },
  rod_helm_t5: { ...CAPU, dos: (k) => { fondCapuche(k, 'C'); oreilles(k, 'loup', 'F*0.8', true); }, g: (k) => { capuche(k, 'M', 'C', { fourrure: 'F' }); oreilles(k, 'loup', 'F*0.8'); k.e.at(k.f ? 0 : 6, k.f ? -80 : -78, k.f ? 0 : -8, 0.72, 0.72, (g) => sigle(g, 'griffures', 0, 0, 1, 'A')); } },
  rod_helm_v4_epi: {
    ...CAPU,
    g: (k) => {
      gueule(k, 'loup', 'furWhite', { clair: '#FFFFFF', oeil: 'A' });
      // diadème des traqueurs du Nord, et la crinière tressée dans des anneaux
      if (k.f) {
        cordon(k.e, 'M-27 -87 C-14 -78 14 -78 27 -87', 2.6, 'M'); gemme(k.e, 0, -80, 5, 7.4, 'A');
        for (const s of [-1, 1]) { cordon(k.e, `M${s * 37} -34 C${s * 32} -22 ${s * 41} -12 ${s * 36} 2`, 5, 'F'); S(k.e, `M${s * 36 - 5} -2 L${s * 36 + 5} -2 L${s * 36 + 5} 4 L${s * 36 - 5} 4 Z`, 'M', { d: 1.2, lw: 1.7 }); }
      } else {
        cordon(k.e, 'M-22 -90 C-8 -80 6 -84 14 -91', 2.6, 'M'); gemme(k.e, 3, -87, 4.4, 6.6, 'A');
        cordon(k.e, 'M-22 -48 C-30 -36 -20 -24 -27 -8', 5, 'F'); S(k.e, 'M-32 -12 L-22 -12 L-22 -6 L-32 -6 Z', 'M', { d: 1.2, lw: 1.7 });
      }
    },
  },
  rod_helm_v4b_epi: { ...CAPU, g: (k) => { gueule(k, 'aigle', '#7A4E30', { oeil: 'white' }); if (k.f) S(k.e, 'M-41 -50 C-22 -58 -14 -52 -10 -50 L-12 -45 C-20 -50 -30 -50 -40 -44 Z M41 -50 C22 -58 14 -52 10 -50 L12 -45 C20 -50 30 -50 40 -44 Z', 'M', { d: 1.4 }); else cordon(k.e, 'M-8 -56 C-16 -46 -15 -32 -10 -16', 2.4, 'M'); } },
  rod_helm_t6: { ...VOILE, dos: (k) => { bois(k, 'bone', true, 1.12); fondCapuche(k, 'C'); }, g: (k) => { capuche(k, 'M', 'C', { bord: 'T', masque: 'C', pointe: false }); bois(k, 'bone', false, 1.12); pierre(k, 'A', 4.8, 6.6, k.f ? -14 : -10); } },
  rod_helm_v5_leg: { ...CAPU, dos: (k) => fondCapuche(k, 'C*0.6'), g: (k) => { capuche(k, 'C', 'C*0.6', { bord: 'T' }); dans(k, 0, k.f ? -9 : -8, 0, 1.08, (h) => { cristaux(h, 'A', 34, 7); cercle(h, 'M', 8); }); embleme(k, 'etoile', 0.62, 'T', 'A', k.f ? 0 : 2); } },
  rod_helm_t7: { ...CAPU, dos: (k) => fondCapuche(k, 'C'), g: (k) => { capuche(k, 'M', 'C', { bord: 'T' }); dans(k, k.f ? 0 : 26, k.f ? -62 : -68, 0, 1, (h) => { h.e.at(0, 0, 0, k.f ? 1 : 0.6, 1, (g) => S(g, 'M-3 4 C-19 0 -28 -15 -25 -36 C-19 -20 -11 -11 0 -9 C11 -11 19 -20 25 -36 C28 -15 19 0 3 4 Z', 'T', { d: 2.2 })); gemme(h.e, 0, -2, k.f ? 4.6 : 3.8, 6.4, 'A'); }); } },

  /* ---------- arcaniste ---------- */
  arca_helm_t1: { ...TETE, g: (k) => { cercle(k, 'M', 6.4); if (k.f) k.e.l('M-30 -54 L-26 -50 M-22 -57 L-18 -52 M22 -57 L18 -52 M30 -54 L26 -50', 1.4); else k.e.l('M-24 -61 L-20 -55 M-12 -64 L-8 -59 M2 -66 L6 -60 M14 -66 L18 -61', 1.4); pierre(k, 'A', 4.8, 6); } },
  arca_helm_v1_com: { ...NU, g: (k) => { chapeau(k, 'beret', 'A', 'M'); if (k.f) plume(k.e, 27, -54, 26, 54, 'F'); else plume(k.e, 6, -60, -46, 60, 'F'); const [x, y] = surFront(k, 0.5); clou(k.e, x, y + 1, 3.2, 'T'); } },
  couronne_arcanes: { ...TETE, pal: propre('gold', 'gold', 'gemB', '#28335F', 'white'), g: (k) => { cristaux(k, 'A', 28, 5); cercle(k, 'M', 6.4); for (const t of [-0.56, 0.56]) { const [x, y] = surFront(k, t); clou(k.e, x, y, 2.6, 'A'); } } },
  arca_helm_v2_unc: { ...NU, g: (k) => { chapeau(k, 'pointu', 'M', 'T', { doublure: 'C' }); gemme(k.e, k.f ? 0 : 24, k.f ? -51 : -61, k.f ? 5.4 : 4.6, 6.6, 'A'); } },
  arca_helm_t3: { ...TETE, g: (k) => { for (const [t, r, h] of [[-0.62, 8, 12], [0.62, 8, 12], [0, 12, 18]] as const) { const [x, y] = surFront(k, k.f ? t : t * 0.9 + 0.1); k.e.l(`M${x} ${y} L${x} ${y - h}`, 2.6, 'ink').l(`M${x} ${y} L${x} ${y - h}`, 1, 'T.l'); k.e.at(x, y - h, 0, k.f || t ? 1 : 0.8, 1, (g) => g.s(etoileD(5, r, r * 0.44), 'T', { d: 1.4, rim: 0.9, lw: 1.7, wo: 0.6 })); } cercle(k, 'T', 5.6); pierre(k, 'A', 3.8, 5); } },
  arca_helm_v3_rar: { ...NU, g: (k) => { chapeau(k, 'feutre', 'M', 'T', { doublure: 'C' }); dans(k, 0, k.f ? 2 : -2, 0, 0.94, (h) => cristaux(h, 'A', 27, 5)); } },
  arca_helm_t4: { ...TETE, dos: (k) => voile(k, 'M', 'T'), g: (k) => { pointes(k, 'T', 12, 5); cercle(k, 'T', 6.4); embleme(k, 'etoile', 0.92, 'T', 'A', -5); } },
  arca_helm_t5: { ...TETE, g: (k) => { cercle(k, 'T', 6.4); if (k.f) k.e.duo((g) => { sigle(g, 'lune', 25, -61, 0.5, 'T', 'A'); }); else sigle(k.e, 'lune', -6, -72, 0.56, 'T', 'A'); embleme(k, 'zodiaque', 1.04, 'T', 'A', -5); for (const t of [-0.8, -0.5, 0.5, 0.8]) { const [x, y] = surFront(k, t); clou(k.e, x, y + 6, 2, 'gemB'); } } },
  arca_helm_v4_epi: { ...NU, g: (k) => { chapeau(k, 'pointu', 'M', 'T', { doublure: 'C' }); semis(k, [[-14, -72, 4.4], [6, -92, 3.6], [16, -66, 3.4], [-2, -110, 3], [-44, -43, 2.6], [44, -42, 2.6]], [[-8, -76, 4.4], [-28, -96, 3.8], [14, -72, 3.4], [-40, -114, 3], [-42, -47, 2.6], [48, -53, 2.6]], 'T'); if (k.f) sigle(k.e, 'orbite', 0, -52, 0.62, 'T', 'A'); else sigle(k.e, 'orbite', 22, -62, 0.56, 'T', 'A'); } },
  arca_helm_v4b_epi: { ...NU, g: (k) => { chapeau(k, 'mitre', 'M', 'T'); if (k.f) sigle(k.e, 'oeil', 0, -78, 0.98, 'T', 'A'); else k.e.at(20, -84, 14, 0.76, 1, (g) => sigle(g, 'oeil', 0, 0, 1, 'T', 'A')); } },
  couronne_archimage: { ...TETE, pal: propre('gold', 'sunGold', 'gemP', '#6B3FA0', 'white'), g: (k) => { pointes(k, 'M', 22, 7, { boule: 'A' }); cercle(k, 'T', 7); if (k.f) k.e.at(0, -80, 0, 1, 1, (g) => { g.s(etoileD(8, 17, 6.6), 'T', { d: 2.2, rim: 1.3, lw: 2 }); gemme(g, 0, 0, 4.6, 6, 'A'); }); else k.e.at(27, -86, 6, 0.8, 1, (g) => { g.s(etoileD(8, 17, 6.6), 'T', { d: 2.2, rim: 1.3, lw: 2 }); gemme(g, 0, 0, 4.6, 6, 'A'); }); } },
  arca_helm_v5_leg: { ...NU, dos: (k) => { if (k.f) k.e.duo((g) => plume(g, -30, -58, -44, 40, 'A')); else { plume(k.e, -26, -58, -74, 42, 'A'); plume(k.e, -20, -62, -52, 38, 'A*0.86'); } }, g: (k) => { chapeau(k, 'pointu', 'M', 'T', { doublure: 'C' }); if (k.f) { sigle(k.e, 'soleil', 0, -56, 0.84, 'T', 'A'); semis(k, [[2, -88, 4], [12, -106, 3]], [], 'T'); } else { k.e.at(22, -64, 8, 0.76, 0.86, (g) => sigle(g, 'soleil', 0, 0, 1, 'T', 'A')); semis(k, [], [[-14, -88, 4], [-34, -106, 3]], 'T'); } } },
  arca_helm_t7: { ...TETE, dos: (k) => voile(k, 'F', 'T'), g: (k) => { cercle(k, 'T', 5.6); pendants(k, 'A', 5, 7); if (k.f) k.e.at(0, -66, 0, 1.12, 1.12, (g) => { sigle(g, 'infini', 0, 0, 1, 'T'); gemme(g, 0, 0, 3.6, 5.4, 'A'); }); else k.e.at(27, -73, 6, 0.8, 1.1, (g) => { sigle(g, 'infini', 0, 0, 1, 'T'); gemme(g, 0, 0, 3.6, 5.4, 'A'); }); } },

  /* ---------- assassin ---------- */
  capuche_ombre: { ...VOILE, pal: propre('#3A4A70', '#1E2536', 'gemB', '#222B42', 'bone'), dos: (k) => fondCapuche(k, 'T'), g: (k) => capuche(k, 'M', 'T', { masque: 'C' }) },
  masque_spectre: { ...CLOS, pal: propre('#53427A', '#1D1730', 'gemP', '#2E2740', 'bone'), dos: (k) => fondCapuche(k, 'T'), g: (k) => { masque(k, 'lisse', 'F', 'A', '#D8B4FE'); k.e.l(k.f ? 'M0 -52 L0 -40 M-4 -47 L4 -47 M-14 -18 L-14 -6 M14 -18 L14 -6' : 'M34 -60 L35 -50 M30 -55 L39 -56 M24 -32 L23 -14', 2.2, 'A.b'); capuche(k, 'M', 'T', { bord: 'C' }); } },
  assa_helm_t1: { ...MASQ, rubans: ['A', -31], g: (k) => { demiMasque(k, 'A', { attache: 'A*0.84' }); if (k.f) semis(k, [[-15, -4, 0.1]], [], 'A'); k.e.l(k.f ? 'M-24 -17 L-23.9 -17 M-10 -13 L-9.9 -13 M10 -13 L10.1 -13 M24 -17 L24.1 -17 M-16 -7 L-15.9 -7 M16 -7 L16.1 -7 M0 -5 L0.1 -5' : 'M8 -29 L8.1 -29 M20 -28 L20.1 -28 M13 -19 L13.1 -19 M26 -18 L26.1 -18 M8 -11 L8.1 -11 M20 -8 L20.1 -8', 2.6, 'cloth.b'); } },
  assa_helm_v1_com: { ...MASQ, g: (k) => { demiMasque(k, 'M', { attache: 'C', plis: false }); if (k.f) { S(k.e, 'M-10 -17 L10 -17 L8 -2 L-8 -2 Z', 'T', { d: 1.6 }); k.e.l('M-5 -14 L-4.4 -5 M0 -14 L0 -5 M5 -14 L4.4 -5', 2, 'ink'); pts(k.e, [[-27, -17], [27, -17], [-20, -5], [20, -5]], 2, 'T'); } else { S(k.e, 'M27 -29 L40 -28 L38 -12 L28 -11 Z', 'T', { d: 1.6 }); k.e.l('M30.6 -26 L31 -14 M34 -26 L34 -14 M37.4 -25.6 L36.6 -14.6', 1.7, 'ink'); pts(k.e, [[6, -30], [17, -30], [5, -16], [16, -8]], 2, 'T'); } } },
  masque_assassin: { ...FACE, rubans: ['T', -46], pal: propre('#EFE7D8', '#B8323A', 'gemR', '#3C2A2E', 'bone'), g: (k) => masque(k, 'renard', 'M', 'T') },
  assa_helm_v2_unc: { ...FACE, g: (k) => { masque(k, 'lisse', 'M', 'T', '#D6FFB0'); if (k.f) { cordon(k.e, 'M-31 -53 C-15 -60 15 -60 31 -53', 2.6, 'T'); k.e.l('M-9 -5 C-4 -2 4 -2 9 -5 M-3 -16 C-1.4 -13.6 1.4 -13.6 3 -16', 1.7, 'ink'); } else { cordon(k.e, 'M3 -63 C16 -69 34 -67 41 -57', 2.6, 'T'); k.e.l('M31 -15 C34 -14 37 -14.6 40 -16.6 M41 -30 C40 -28 41 -26.6 43 -26.6', 1.7, 'ink'); } embleme(k, 'serpent', 0.8, 'M*1.12', 'A', k.f ? 0 : 2); } },
  assa_helm_v3_rar: { ...FACE, dos: (k) => cornes(k, 'demon', 'T', { loin: true, s: 0.8 }), g: (k) => { dans(k, 0, k.f ? 16 : 10, 0, 1, (h) => cornes(h, 'demon', 'T', { s: 0.8 })); masque(k, 'oni', 'M', 'C'); } },
  assa_helm_t4: { ...CLOS, dos: (k) => fondCapuche(k, 'C'), g: (k) => { masque(k, 'crane', 'F', 'T', '#FF7A66'); capuche(k, 'M', 'C', { bord: 'T' }); } },
  assa_helm_t5: { ...FACE, rubans: ['T', -46], g: (k) => { masque(k, 'lisse', 'C', 'T', undefined, 'T'); if (k.f) { k.e.l('M0 -56 L0 8', 1.7, 'ink'); sigle(k.e, 'lune', 0, -63, 0.72, 'T', 'A'); } else { k.e.l('M16 -67 L12 -46 L18 -30 L12 -2', 1.7, 'ink'); k.e.at(26, -70, 10, 0.72, 0.8, (g) => sigle(g, 'lune', 0, 0, 1, 'T', 'A')); } } },
  assa_helm_v4_epi: { ...VOILE, g: (k) => { bol(k, 'M', { nuque: 'M*1.2', bord: 'T', arete: 'T' }); demiMasque(k, 'A', { plis: true }); if (k.f) { k.e.duo((g) => { S(g, 'M-39 -46 L-54 -36 L-50 -14 L-36 -20 Z', 'M*1.2', { d: 2.4 }); cordon(g, 'M-52 -28 L-37 -34', 1.8, 'T'); }); } else { cordon(k.e, 'M-46 -31 C-36 -25 -26 -23 -18 -25', 1.8, 'T'); } cornes(k, 'lune', 'T', { s: 1 }); sigle(k.e, 'mon', k.f ? 0 : 29, k.f ? -62 : -67, k.f ? 0.62 : 0.5, 'T'); } },
  assa_helm_v4b_epi: { ...FACE, g: (k) => { masque(k, 'lisse', 'C', 'T', '#F0A8D8'); if (k.f) { sigle(k.e, 'lotus', 0, -64, 1.16, 'M*1.2', 'A'); k.e.duo((g) => { sigle(g, 'lotus', 31, -52, 0.62, 'M', 'A', 34); g.l('M9 -12 C13 -4 13 2 9 7', 1.8, 'A.b'); }); } else { k.e.at(24, -72, 12, 0.94, 1.1, (g) => sigle(g, 'lotus', 0, 0, 1, 'M*1.2', 'A')); sigle(k.e, 'lotus', 0, -54, 0.72, 'M', 'A', -22); k.e.l('M27 -31 C24 -22 22 -14 24 -6', 1.8, 'A.b'); } } },
  capuche_eclipse: { ...VOILE, pal: propre('#2F2842', 'gold', 'gemP', '#17121F', 'white'), dos: (k) => fondCapuche(k, 'C'), g: (k) => { capuche(k, 'M', 'C', { bord: 'T', masque: 'C' }); k.e.at(k.f ? 0 : 20, k.f ? -76 : -79, 0, k.f ? 1 : 0.84, 1, (g) => { g.s(etoileD(12, 17, 12.6), 'T', { d: 2, rim: 1.2, lw: 1.9 }); g.s(rond(0, 0, 11), 'T*1.1', { d: 1.2, rim: 0.8, lw: 1.4, wo: 0.4 }); g.s(rond(1.8, -1, 9.4), 'C', { d: 1.4, rim: 0.4, lw: 1.3, wo: 0.3 }); }); } },
  assa_helm_v5_leg: { ...FACE, dos: (k) => { cimier(k, 'queue', 'F'); cornes(k, 'demon', 'T', { loin: true, s: 1.06 }); }, g: (k) => { dans(k, 0, k.f ? 14 : 8, 0, 1, (h) => cornes(h, 'demon', 'T', { s: 1.06 })); masque(k, 'oni', 'M', 'T', '#C58BFF'); pierre(k, 'A', 4.6, 6.4, k.f ? 6 : 6); } },
  assa_helm_t7: { ...CLOS, dos: (k) => fondCapuche(k, 'C'), g: (k) => { masque(k, 'lisse', 'M*0.7', 'A', '#C58BFF'); k.e.l(k.f ? 'M4 -54 L-2 -40 L3 -20 L-2 -8 L1 4 M-2 -40 L-12 -44 M3 -20 L14 -14' : 'M30 -64 L26 -54 M24 -34 L29 -24 L25 -12 L28 -3 M29 -24 L39 -20', 1.8, 'A.l'); capuche(k, 'C*1.5', 'C', { pointe: false }); dans(k, 0, k.f ? -16 : -14, 0, 1.06, (h) => cristaux(h, 'A', 30, 5)); } },

  /* ---------- toutes classes ---------- */
  u_masque_fanatique: { ...FACE, rubans: ['F', -48], pal: propre('#7A1F1A', 'bone', 'gemR', 'leather', 'rope'), g: (k) => { masque(k, 'fanatique', 'M', 'T', '#FFD0A0'); if (k.f) { cordon(k.e, 'M-34 -46 L-39 -50 M34 -46 L39 -50', 2.6, 'F'); pts(k.e, [[-25, -57], [26, -56], [-24, -7], [23, -6]], 2, 'iron'); } else { cordon(k.e, 'M0 -44 L-30 -48', 2.8, 'F'); pts(k.e, [[8, -58], [33, -59], [8, -6], [28, -4]], 2, 'iron'); } } },
  u_crane_loup_garou: { ...CAPU, pal: propre('bone', 'fur', 'gemR', 'darkLeather', 'furDark'), g: (k) => gueule(k, 'crane', 'F', { os: 'M', oeil: 'A', croc: 'M*1.1' }) },
  u_couronne_usurpateur: { ...TETE, pal: propre('gold', 'sunGold', 'gemR', '#6E1420', 'white'), g: (k) => {
    // posée de travers, une pointe brisée, le velours déchiré qui dépasse
    dans(k, k.f ? 3 : 2, k.f ? -4 : -3, k.f ? -8 : -6, 1, (h) => {
      h.e.at(0, k.f ? -57 : -64, 0, 1, 1, (g) => g.s(k.f ? 'M-33 2 C-34 -16 -20 -26 -2 -24 L4 -17 L11 -25 C27 -20 34 -10 33 2 Z' : 'M-32 5 C-34 -14 -18 -24 2 -23 L8 -16 L15 -23 C32 -18 38 -8 36 3 Z', 'C', { d: 4, rim: 1.6, lw: 2.1 }));
      pointes(h, 'M', 26, 5, { boule: 'A', brisee: 3 });
      cercle(h, 'M', 9);
      for (const t of [-0.7, -0.36, 0.4, 0.74]) { const [a, b] = surFront(h, t); gemme(h.e, a, b, 2.6, 3.2, t < 0 ? 'gemB' : 'A'); }
      pierre(h, 'A', 5.6, 7);
      h.e.l(k.f ? 'M12 -62 L16 -57 L13 -52' : 'M12 -70 L15 -64 L12 -59', 1.6, 'ink');
    });
  } },
};

/* ================= Ensembles à thème ================= */
export const THEMES_CASQUES: Record<string, (age: number) => Casque> = {
  bourreau: (a) => ({
    ...CLOS,
    dos: a === 4 ? (k) => cornes(k, 'courtes', 'T', { loin: true, s: 1.1 }) : undefined,
    g: (k) => {
      cagoule(k, a === 1 ? 'M' : a === 2 ? '#5C2F2C' : a === 3 ? '#3D2A33' : '#2A1F26', { fil: a <= 2 ? 'F' : undefined, bande: a >= 2 ? 'T' : undefined, lueur: a === 4 ? '#FF6A5A' : undefined });
      if (a === 1) cordon(k.e, k.f ? 'M-41 4 C-20 11 20 11 41 4' : 'M-40 2 C-20 9 18 10 36 2', 2.8, 'F');
      if (a === 3) { const P: [number, number][] = k.f ? [[-30, -70], [-10, -78], [10, -78], [30, -70]] : [[-28, -68], [-8, -78], [12, -80], [32, -72]]; P.forEach(([x, y]) => k.e.at(x, y, k.f ? x * 0.7 : x * 0.9 - 6, 1, 1, (g) => S(g, 'M-3.6 2 L0 -13 L3.6 2 Z', 'T', { d: 1.2 }))); }
      if (a >= 3) k.e.at(k.f ? 0 : 34, k.f ? -10 : -13, 0, k.f ? 1 : 0.66, 1, (g) => sigle(g, 'croix', 0, 0, 0.62, 'A'));
      if (a === 4) { cornes(k, 'courtes', 'T', { s: 1.1 }); embleme(k, 'crane', 0.78, 'F', 'A', k.f ? 12 : 14); }
    },
  }),
  titan: (a) => ({
    ...CLOS,
    dos: (k) => { if (a >= 2) cornes(k, 'taureau', a === 4 ? 'C' : 'T', { loin: true, s: 0.7 + a * 0.1 }); if (a === 4) brasier(k, 'fire', 'gemY', 0.92); },
    g: (k) => {
      ferme(k, 'cloche', 'M', 'T', a === 4 ? '#FFB04A' : a === 3 ? '#FFE07A' : undefined);
      if (k.f) pts(k.e, [[-37, -20], [-37, -42], [37, -20], [37, -42], [-24, -72], [24, -72]], a === 1 ? 2.2 : 2.6, 'T');
      else pts(k.e, [[-32, -18], [-32, -40], [-22, -66], [0, -20], [0, -42], [4, -70]], a === 1 ? 2.2 : 2.6, 'T');
      if (a >= 2) cornes(k, 'taureau', a === 4 ? 'C' : 'T', { s: 0.7 + a * 0.1 });
      if (a >= 3) k.f ? S(k.e, 'M-38 -62 C-20 -69 20 -69 38 -62 L39 -55 C20 -61 -20 -61 -39 -55 Z', 'T', { d: 1.8 }) : S(k.e, 'M-37 -62 C-14 -70 24 -70 45 -62 L46.4 -55 C24 -62 -14 -62 -38.6 -54 Z', 'T', { d: 1.8 });
      if (a === 4) veines(k, 'A', 2);
    },
  }),
  danse_lame: (a) => ({
    ...NU, ch: 'nape',
    dos: (k) => { voile2(k, a); aigrette(k, a === 1 ? 'A' : a === 2 ? 'A' : a === 3 ? 'A' : 'white', 36 + a * 6, k.f ? 30 : -58, k.f ? -66 : -72); if (a >= 3) aigrette(k, a === 3 ? 'white' : 'A', 34 + a * 4, k.f ? 54 : -80, k.f ? -62 : -66); },
    g: (k) => {
      if (a === 3) domino(k, 'C', 'T');
      chapeau(k, 'feutre', 'M', a === 1 ? 'C' : 'T', { doublure: 'C' });
      if (a >= 2) cordon(k.e, k.f ? 'M-70 -58 C-60 -42 -30 -34 0 -34 C34 -34 64 -48 72 -69' : 'M-64 -58 C-50 -42 -18 -46 8 -45 C38 -43 68 -52 74 -72', 1.8, 'T');
      const [x, y] = k.f ? [26, -57] : [2, -67];
      if (a <= 2) clou(k.e, x, y, 4, a === 1 ? 'T' : 'M*1.4'); else sigle(k.e, 'glaives', x, y, 0.6, 'steel', 'T');
    },
  }),
  tempete: (a) => ({
    ...(a >= 3 ? JOUES : NU),
    dos: (k) => { ailes(k, a === 1 ? 'A' : a === 4 ? 'white' : 'F', { loin: true, s: 0.76 + a * 0.13, y: -60 }); if (a >= 3) cimier(k, 'lame', 'T'); },
    g: (k) => {
      bol(k, 'M', { bord: 'T', nuque: a >= 2 ? 'M*0.9' : undefined, joues: a >= 3 ? 'M' : undefined, nasal: a === 2 ? 'T' : undefined, arete: a === 1 ? 'C' : undefined });
      ailes(k, a === 1 ? 'A' : a === 4 ? 'white' : 'F', { s: 0.76 + a * 0.13, y: -60 });
      if (a === 2 || a === 3) eclair(k.e, k.f ? 0 : 24, k.f ? -70 : -74, k.f ? 0 : 14, k.f ? 0.9 : 0.76, 'A');
      if (a === 4) embleme(k, 'oeil', 0.92, 'T', 'A', k.f ? 2 : 2);
      if (a === 1) pts(k.e, k.f ? [[-20, -52], [0, -54], [20, -52]] : [[-14, -57], [6, -61], [26, -60]], 1.8, 'A');
    },
  }),
  fleau: (a) => ({
    ...(a === 1 || a === 3 ? CLOS : { ...FACE, ch: 'nape' as const, or: false }),
    dos: (k) => { if (a === 1 || a === 3) fondCapuche(k, 'C'); },
    g: (k) => {
      const lueur = a === 4 ? '#B6E05A' : a === 3 ? '#CFE88A' : undefined;
      if (a === 1) { masque(k, 'bec', 'M*1.2', 'T', lueur); capuche(k, 'C', 'C*0.6', { pointe: false }); }
      if (a === 2) { masque(k, 'bec', 'F', 'T', lueur); dans(k, k.f ? 0 : -3, k.f ? -8 : -10, k.f ? 0 : -3, 1, (h) => chapeau(h, 'plague', 'C', 'T')); }
      if (a === 3) { masque(k, 'bec', 'M', 'T', lueur); capuche(k, 'C', 'C*0.6', { bord: 'T' }); if (k.f) k.e.duo((g) => fiole(g, 34, -10)); else fiole(k.e, -20, -14); }
      if (a === 4) { masque(k, 'bec', 'M*1.2', 'T', lueur); dans(k, k.f ? 0 : -3, k.f ? -8 : -10, k.f ? 0 : -3, 1, (h) => { chapeau(h, 'plague', 'C*1.2', 'T'); if (h.f) sigle(h.e, 'crane', 0, -57, 0.66, 'F', 'A'); else sigle(h.e, 'crane', 22, -66, 0.6, 'F', 'A'); if (h.f) plume(h.e, 30, -60, 26, 46, 'A'); else plume(h.e, -14, -62, -58, 46, 'A'); }); }
    },
  }),
  lame_sort: (a) => ({
    ...TETE,
    dos: (k) => { if (a >= 3) voile(k, 'C', 'T'); },
    g: (k) => {
      // lames d'acier et cristaux en alternance ; au milieu, une pointe moitié lame, moitié cristal
      const n = a - 1;
      for (let j = n; j >= 0; j--) for (const s of j ? [-1, 1] : [1]) {
        const [x, y] = surFront(k, k.f ? s * j * 0.27 : 0.76 + (s > 0 ? j * 0.1 : -j * 0.32));
        if (!k.f && s > 0 && j > 1) continue;
        const h = (15 + a * 4) * (1 - j * 0.2);
        const w = 5 - j * 0.4;
        k.e.at(x, y + 2, (k.f ? s * j * 9 : s > 0 ? 6 + j * 8 : -j * 13), 1, 1, (g) => {
          const lame = j % 2 === 1;
          S(g, `M${-w} 0 L${-w * 0.86} ${-h * 0.62} L0 ${-h} L${w * 0.86} ${-h * 0.62} L${w} 0 Z`, lame ? 'steel' : 'A', { d: 1.6, over: lame ? [ov(`M${-w} 0 L${-w * 0.86} ${-h * 0.62} L0 ${-h} L0 0 Z`, 'l', 0.6)] : j ? [ov(`M${-w} 0 L${-w * 0.86} ${-h * 0.62} L0 ${-h} L${-w * 0.2} 0 Z`, 'l', 0.5)] : [ov(`M${-w - 1} 1 L${-w - 1} ${-h} L0 ${-h - 1} L0 1 Z`, 'b', 1, 'steel'), ov(`M${-w - 1} 1 L${-w - 1} ${-h} L${-w * 0.5} ${-h} L${-w * 0.5} 1 Z`, 'l', 0.6, 'steel')] });
          if (!j) g.l(`M0 ${-h} L0 0`, 1.2);
        });
      }
      cercle(k, a === 1 ? 'steel' : a === 4 ? 'T' : 'T', 11);
      if (k.f) for (const [x, y, i] of [[-28, -53.6, 0], [-17, -56, 1], [17, -56, 2], [28, -53.6, 3]] as const) runes(k.e, x, y, y, 1, 0.78, 'A.l', i);
      else for (const [x, y, i] of [[-22, -62, 0], [-8, -65.6, 1], [6, -67, 2], [19, -66, 3]] as const) runes(k.e, x, y, y, 1, 0.78, 'A.l', i);
      if (a >= 2) pierre(k, 'A', 5 + a * 0.4, 7 + a * 0.6); else pierre(k, 'steel', 5, 7);
    },
  }),
  immortel: (a) => ({
    ...JOUES,
    dos: (k) => { if (a >= 3) bois(k, a === 4 ? 'T' : 'M', true, 0.7 + a * 0.06); },
    g: (k) => {
      souche(k, 'M', a === 4 ? 'T' : a === 1 ? 'M*1.5' : 'M*1.6', { pousse: a === 1 ? undefined : a === 2 ? 'T' : 'A', n: a, fer: a >= 3 ? 'T' : undefined });
      if (a >= 3) dans(k, 0, 0, 0, 1, (h) => bois(h, a === 4 ? 'T' : 'M', false, 0.7 + a * 0.06));
      if (a === 1) cordon(k.e, k.f ? 'M-41 -60 C-20 -53 20 -53 41 -60' : 'M-41 -62 C-18 -54 22 -54 45 -62', 3, 'F');
      if (a === 4) pierre(k, 'A', 6, 8.4, k.f ? -2 : 3);
      if (a === 2) embleme(k, 'chene', 0.7, 'T', 'T', k.f ? 0 : 6);
    },
  }),
  dompteur: (a) => ({
    ...CAPU,
    g: (k) => {
      gueule(k, 'loup', a === 1 ? '#A98253' : a === 2 ? '#6E4A2E' : a === 3 ? '#35302F' : '#C98E3A', { oeil: a === 4 ? 'white' : a === 3 ? 'gemR' : 'gemY', clair: a === 1 ? '#D9BE8F' : a === 2 ? '#A37C54' : a === 3 ? '#5E5550' : undefined });
      // la peau du débutant : une pièce de cuir recousue, une cicatrice
      if (a === 1) k.e.at(k.f ? 19 : -21, k.f ? -82 : -66, k.f ? 24 : -14, 1, 1, (g) => { S(g, 'M-9 -7 L8 -9 L10 6 L-7 8 Z', 'leather', { d: 1.5, lw: 1.8 }); g.l('M-11 -4 L-6.6 -3 M-10 3 L-5.4 3.4 M-4 -10.4 L-3.6 -5.4 M4 -11 L4.6 -6 M7 -3.4 L12 -4 M7.4 2.4 L12.4 2 M-2.4 4.4 L-2 9.6 M5 3.6 L5.4 8.8', 1.7, 'rope.l'); });
      if (a === 2) for (const [x, y, r] of (k.f ? [[-41, -20, -160], [-46, -14, 176], [41, -20, 160], [46, -14, -176]] : [[-32, -10, 176], [-40, -8, -166], [-25, -8, 164]]) as [number, number, number][]) plume(k.e, x, y, r, 27, x % 2 ? 'white' : 'A');
      if (a === 3) k.e.l(k.f ? 'M-30 -86 L-22 -72 M-25 -88 L-17 -74' : 'M-4 -88 L4 -72 M2 -90 L10 -75', 2.4, 'A.b');
      if (a === 3) { if (k.f) cordon(k.e, 'M33 -104 C38 -106 41 -101 37 -98', 2, 'T'); else cordon(k.e, 'M-22 -104 C-28 -106 -30 -100 -25 -98', 2, 'T'); }
      if (a === 4) dans(k, 0, k.f ? -26 : -24, 0, 0.94, (h) => { pointes(h, 'T', 16, 5, { boule: 'gemR' }); cercle(h, 'T', 7); });
    },
  }),
};
/** Un pan d'étoffe sous le feutre des derniers âges. */
function voile2(k: K, a: number) {
  if (a === 4) voile(k, 'F', 'T');
}
/** Fiole suspendue. */
function fiole(e: Etabli, x: number, y: number) {
  cordon(e, `M${x} ${y - 12} L${x} ${y}`, 1.6, 'rope');
  S(e, `M${x - 3} ${y} L${x + 3} ${y} L${x + 3} ${y + 4} C${x + 8} ${y + 7} ${x + 7} ${y + 16} ${x} ${y + 16} C${x - 7} ${y + 16} ${x - 8} ${y + 7} ${x - 3} ${y + 4} Z`, 'A', { d: 1.6 });
}

/* ================= Port ================= */
const SPECS = new Map<string, Casque>();
/** La composition d'un casque ; une pièce inconnue prend le heaume de gladiateur. */
export function casqueDe(id: string | null | undefined): Casque | null {
  if (!id) return null;
  let c = SPECS.get(id);
  if (!c) {
    const th = themeDe(id);
    c = CASQUES[id] ?? (th ? THEMES_CASQUES[th.theme]?.(th.age) : undefined) ?? CASQUES.heaume_gladiateur;
    SPECS.set(id, c);
  }
  return c;
}
/** Ce casque a-t-il son propre dessin ? */
export const casqueDessine = (id: string) => id in CASQUES || !!THEMES_CASQUES[themeDe(id)?.theme ?? ''];
export const palCasque = (id: string): Pal => casqueDe(id)?.pal ?? palDe(id);

const LISTES = new Map<string, () => Op[]>();
function couche(id: string, vue: 'face' | 'profil', c: 'dos' | 'devant'): Op[] | null {
  const k = casqueDe(id);
  const g = c === 'dos' ? k?.dos : k?.g;
  if (!g) return null;
  const cle = `${id}|${vue}|${c}`;
  let f = LISTES.get(cle);
  if (!f) LISTES.set(cle, (f = pose((e) => g({ e, f: vue === 'face' }))));
  return f();
}
/** Peint une couche du casque : `dos` (derrière la tête) ou `devant`. */
export function dessineCasque(dc: DC, id: string, vue: 'face' | 'profil', c: 'dos' | 'devant') {
  const ops = couche(id, vue, c);
  if (ops) peindre(dc, ops, palCasque(id));
}
/** Rien ne s'y balance (panache, crinière…) : la tête entière tient alors dans un seul calque. */
export const casqueFige = (id: string, vue: 'face' | 'profil') => immobile(couche(id, vue, 'devant') ?? []);
export const cadreCasque = (id: string, vue: 'face' | 'profil'): Cadre | null => reunir(...(['dos', 'devant'] as const).map((c) => couche(id, vue, c)).filter((o) => o?.length).map((o) => cadreDe(o!)));
/** Matière des rubans qui flottent derrière la tête, en combat. */
export const rubansDe = (id: string): { raw: MatRaw; y: number } | null => {
  const r = casqueDe(id)?.rubans;
  return r ? { raw: matiere(r[0], palCasque(id)), y: r[1] } : null;
};

/** Tête de couture, sombre et sans traits : le support des vignettes. */
const TETE_BOIS = 'M-35 -44 C-36 -66 -22 -80 0 -80 C22 -80 36 -66 35 -44 C35.6 -28 31 -14 20 -4 C12 2 -12 2 -20 -4 C-31 -14 -35.6 -28 -35 -44 Z';
let SOCLE: (() => Op[]) | null = null;
/** Vignette : le casque vu de face, posé sur une tête de bois. */
export function vignetteCasque(dc: DC, id: string) {
  dessineCasque(dc, id, 'face', 'dos');
  SOCLE ??= pose((e) => {
    e.s('M-12 -10 L-13 14 C-7 19 7 19 13 14 L12 -10 Z', '#4A3F40', { d: 4, rim: 1.2, lw: 2.2 });
    e.s(TETE_BOIS, '#5A4C4C', { d: 6, rim: 1.8, lw: 2.4, over: [ov('M-27 -46 C-26 -62 -16 -72 -4 -74 C-14 -64 -18 -52 -17 -36 C-22 -36 -27 -40 -27 -46 Z', 'l', 0.35)] });
    e.l('M-4 -14 C-1 -11 1 -11 4 -14 M0 -36 L0 -18', 1.4);
  });
  peindre(dc, SOCLE(), {});
  dessineCasque(dc, id, 'face', 'devant');
}
