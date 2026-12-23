import { applyEffect, GearEffect, RARITY_COLOR, round2, SLOT_WEIGHT } from './gearRecipes';
import type { PropertyId, PropertyMap } from './properties';
import type { BruteStats, GearDef, GearId, GearSlot, Rarity } from './types';

/**
 * Ensembles à thème : ouverts à toutes les classes, ils portent un style de combat au lieu d'un
 * métier. Cinq pièces chacun (jamais la main gauche), et leurs paliers sont à 2 et 4 pièces : on les
 * mélange donc entre eux ou avec la panoplie de sa classe (2 + 2 + 2, ou 4 + 2).
 *
 * S'y ajoutent des pièces uniques, hors ensemble : un peu moins de caractéristiques qu'une pièce
 * ordinaire de leur niveau, mais une propriété très forte.
 */
export type ThemeId =
  | 'bourreau' | 'titan' | 'danse_lame' | 'tempete' | 'fleau' | 'lame_sort' | 'immortel' | 'dompteur';

type ThemeSlot = Exclude<GearSlot, 'shield'>;
type StatKey = 'strength' | 'agility' | 'speed' | 'intelligence';

export interface ThemeAge {
  age: 1 | 2 | 3 | 4;
  roman: string;
  rarity: Rarity;
  /** niveau de la première pièce */
  level: number;
  hp: number;
  points: number;
  sec: number;
  price: number;
  /** grandeur des propriétés uniques, des PV et des points des paliers */
  prop: number;
  flat: number;
  pct: number;
}

/** Quatre âges : de quoi construire son personnage à tout moment, pas seulement à la fin. */
export const THEME_AGES: ThemeAge[] = [
  { age: 1, roman: 'I', rarity: 'rare', level: 6, hp: 32, points: 5.5, sec: 0.092, price: 380, prop: 0.6, flat: 0.7, pct: 0.6 },
  { age: 2, roman: 'II', rarity: 'epique', level: 18, hp: 50, points: 9.5, sec: 0.132, price: 780, prop: 0.8, flat: 1.6, pct: 0.85 },
  { age: 3, roman: 'III', rarity: 'epique', level: 35, hp: 68, points: 14, sec: 0.16, price: 1240, prop: 0.95, flat: 2.6, pct: 1.05 },
  { age: 4, roman: 'IV', rarity: 'legendaire', level: 54, hp: 95, points: 20.5, sec: 0.19, price: 2060, prop: 1.1, flat: 3.6, pct: 1.3 },
];
/** Les pièces d'un âge arrivent une à une. */
const SLOT_STEP: Record<ThemeSlot, number> = { gloves: 0, shoulders: 1, helm: 3, amulet: 4, armor: 6 };
const THEME_SLOTS: ThemeSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet'];

interface SlotSpec {
  noun: string;
  text: string;
  effects: [GearEffect, GearEffect];
  props: PropertyMap;
}

export interface ThemeTier {
  requiredPieces: 2 | 4;
  /** PV et caractéristiques, multipliés par l'âge */
  stats?: Partial<BruteStats>;
  /** bonus en part (critique, esquive…), multipliés par l'âge */
  pct?: Partial<Record<'critBonus' | 'critDamageBonus' | 'dodgeBonus' | 'counterBonus' | 'blockBonus' | 'spellBoost' | 'damageReduction' | 'lifestealRatio' | 'spellResist' | 'rageGainBonus', number>>;
  posture?: number;
  props: PropertyMap;
}

export interface ThemeSpec {
  id: ThemeId;
  /** nom court, le même à tous les âges */
  name: string;
  /** « du Bourreau »… un par âge */
  ages: [string, string, string, string];
  focus: string;
  accent: string;
  glow: string;
  /** répartition des points, et multiplicateurs de PV et de points */
  stats: Partial<Record<StatKey, number>>;
  hpMult: number;
  ptsMult: number;
  /** décalage de niveau, pour que les ensembles n'arrivent pas tous le même jour */
  shift: number;
  slots: Record<ThemeSlot, SlotSpec>;
  tiers: [ThemeTier, ThemeTier];
  passive: string;
  /** matière et garniture à chaque âge */
  palette: [string, string][];
}

export const THEME_LIST: ThemeSpec[] = [
  {
    id: 'bourreau', name: 'Bourreau', focus: 'Force, critiques et mise à mort',
    ages: ['de l’Exécuteur', 'du Bourreau', 'de l’Échafaud', 'du Dernier Jugement'],
    accent: '#B4232C', glow: '#E5484D', passive: 'Sentence', shift: 0,
    stats: { strength: 0.7, agility: 0.3 }, hpMult: 1.05, ptsMult: 1.18,
    slots: {
      helm: { noun: 'Cagoule', text: 'Deux trous pour les yeux. Le reste n’est pas nécessaire.', effects: ['critDmg', 'crit'], props: { execution: 0.05 } },
      shoulders: { noun: 'Épaulières', text: 'Du cuir bouilli, bordé de fer : la hache y repose entre deux sentences.', effects: ['critDmg', 'posture'], props: { cogneur: 0.05 } },
      armor: { noun: 'Tablier', text: 'Un tablier de cuir épais, sanglé sur la chair. Il se lave bien.', effects: ['dr', 'critDmg'], props: { dernier_rempart: 0.03 } },
      gloves: { noun: 'Gants', text: 'Des gants longs, usés à la paume.', effects: ['crit', 'critDmg'], props: { point_faible: 0.1 } },
      amulet: { noun: 'Chaîne', text: 'Une chaîne et sa petite hache d’argent : un souvenir par maillon.', effects: ['critDmg', 'lifesteal'], props: { execution: 0.05 } },
    },
    tiers: [
      { requiredPieces: 2, pct: { critDamageBonus: 0.12 }, props: { execution: 0.16 } },
      { requiredPieces: 4, stats: { strength: 4 }, props: { execution: 0.18, point_faible: 0.35 } },
    ],
    palette: [['#4A332A', 'iron'], ['#3A2222', 'steel'], ['#2A1C20', 'darkiron'], ['#1E1518', 'crimsonSteel']],
  },
  {
    id: 'titan', name: 'Titan', focus: 'Force, posture et coups lourds',
    ages: ['du Carrier', 'du Briseur', 'du Titan', 'de l’Enclume-Monde'],
    accent: '#A8703A', glow: '#D79A55', passive: 'Poids du monde', shift: 1,
    stats: { strength: 1 }, hpMult: 1.22, ptsMult: 0.82,
    slots: {
      helm: { noun: 'Heaume', text: 'Une cloche de fer, fendue d’une croix.', effects: ['dr', 'posture'], props: { briseur: 0.06 } },
      shoulders: { noun: 'Pavés', text: 'Deux blocs rivetés aux épaules. Le mur, c’est lui.', effects: ['posture', 'block'], props: { briseur: 0.06 } },
      armor: { noun: 'Plates', text: 'Des plaques larges, boulonnées comme une porte de forteresse.', effects: ['dr', 'posture'], props: { dernier_rempart: 0.04 } },
      gloves: { noun: 'Gantelets', text: 'Des mains de forge, plus lourdes qu’un marteau.', effects: ['posture', 'critDmg'], props: { cogneur: 0.06 } },
      amulet: { noun: 'Maillon', text: 'Un maillon de la chaîne qui retenait un titan. Elle a cédé.', effects: ['startRage', 'posture'], props: { poids: 0.002 } },
    },
    tiers: [
      { requiredPieces: 2, stats: { hp: 24 }, posture: 12, props: { briseur: 0.2 } },
      { requiredPieces: 4, stats: { strength: 4 }, props: { cogneur: 0.2, poids: 0.005 } },
    ],
    palette: [['#8A7F70', 'leather'], ['iron', 'bronze'], ['darkiron', 'copper'], ['#5B5F6E', 'fire']],
  },
  {
    id: 'danse_lame', name: 'Danse-Lame', focus: 'Agilité, esquive et contres',
    ages: ['du Bretteur', 'du Danse-Lame', 'du Maître d’escrime', 'de la Valse fantôme'],
    accent: '#2E8F86', glow: '#5CC6BB', passive: 'Contre-pied', shift: 0,
    stats: { agility: 0.7, speed: 0.3 }, hpMult: 1.1, ptsMult: 1.28,
    slots: {
      helm: { noun: 'Feutre', text: 'Un chapeau à large bord : l’adversaire ne voit pas le regard.', effects: ['counter', 'dodge'], props: { riposte: 0.08 } },
      shoulders: { noun: 'Cape', text: 'Une demi-cape jetée sur l’épaule. Elle trompe l’œil.', effects: ['dodge', 'counter'], props: { contretemps: 0.1 } },
      armor: { noun: 'Pourpoint', text: 'Coupé pour la fente : rien ne tire, rien n’accroche.', effects: ['dodge', 'counter'], props: { contretemps: 0.08 } },
      gloves: { noun: 'Gants', text: 'Des gants à crispin, une manchette pour dévier la pointe.', effects: ['counter', 'crit'], props: { riposte: 0.1 } },
      amulet: { noun: 'Broche', text: 'Deux lames croisées : la règle, c’est de ne pas toucher le sol.', effects: ['dodge', 'crit'], props: { contretemps: 0.08 } },
    },
    tiers: [
      { requiredPieces: 2, pct: { counterBonus: 0.1 }, props: { riposte: 0.45 } },
      { requiredPieces: 4, stats: { agility: 4 }, pct: { dodgeBonus: 0.08 }, props: { contretemps: 0.5 } },
    ],
    palette: [['#5C4634', 'brass'], ['#1F5A58', 'silver'], ['#22344F', 'gold'], ['#D9DEE6', 'jade']],
  },
  {
    id: 'tempete', name: 'Tempête', focus: 'Rapidité, enchaînements et élan',
    ages: ['de la Bourrasque', 'de l’Orage', 'de la Tempête', 'de l’Œil du cyclone'],
    accent: '#3C78C8', glow: '#7FB6F2', passive: 'Montée du vent', shift: 2,
    stats: { speed: 0.7, agility: 0.3 }, hpMult: 1.08, ptsMult: 1.24,
    slots: {
      helm: { noun: 'Coiffe', text: 'Deux ailerons de métal fendent l’air de chaque côté.', effects: ['crit', 'regen'], props: { elan: 0.006 } },
      shoulders: { noun: 'Ailettes', text: 'Des plumes d’acier, serrées comme des tuiles.', effects: ['dodge', 'regen'], props: { rafale: 0.05 } },
      armor: { noun: 'Veste', text: 'Cousue d’un seul fil, ouverte sur les flancs.', effects: ['dodge', 'crit'], props: { canalisation: 1 } },
      gloves: { noun: 'Bracelets', text: 'Trois anneaux gravés d’éclairs à chaque poignet.', effects: ['crit', 'regen'], props: { rafale: 0.06 } },
      amulet: { noun: 'Girouette', text: 'Elle tourne toujours un instant avant le vent.', effects: ['regen', 'startRage'], props: { elan: 0.006 } },
    },
    tiers: [
      { requiredPieces: 2, pct: { critBonus: 0.08 }, props: { rafale: 0.28 } },
      { requiredPieces: 4, stats: { speed: 4 }, props: { elan: 0.045 } },
    ],
    palette: [['#6C7F92', 'leather'], ['#2F4E7A', 'silver'], ['#27506E', 'brass'], ['#C9D8E6', 'cobalt']],
  },
  {
    id: 'fleau', name: 'Fléau', focus: 'Intelligence, états et siphon',
    ages: ['du Marais', 'des Miasmes', 'du Fléau', 'de la Peste noire'],
    accent: '#5F8A2C', glow: '#9CC552', passive: 'Épidémie', shift: 1,
    stats: { intelligence: 0.65, agility: 0.35 }, hpMult: 0.95, ptsMult: 1.03,
    slots: {
      helm: { noun: 'Masque', text: 'Un long bec bourré d’herbes. Il protège celui qui le porte.', effects: ['regen', 'spell'], props: { contagion: 0.07 } },
      shoulders: { noun: 'Pèlerine', text: 'Un col de cuir ciré : rien ne s’y accroche, tout y coule.', effects: ['spell', 'lifesteal'], props: { acharnement: 0.04 } },
      armor: { noun: 'Manteau', text: 'Long, noir, boutonné jusqu’au cou. On change de trottoir.', effects: ['dr', 'regen'], props: { tenacite: 0.05 } },
      gloves: { noun: 'Gants', text: 'Des gants huilés, des fioles à la place des bagues.', effects: ['lifesteal', 'spell'], props: { contagion: 0.07 } },
      amulet: { noun: 'Encensoir', text: 'Il fume sans feu.', effects: ['regen', 'lifesteal'], props: { siphon: 0.05 } },
    },
    tiers: [
      { requiredPieces: 2, stats: { intelligence: 3 }, props: { contagion: 0.2 } },
      { requiredPieces: 4, stats: { hp: 20 }, props: { siphon: 0.2, acharnement: 0.12 } },
    ],
    palette: [['#5A5F3C', 'leather'], ['#3E4A34', 'brass'], ['#2E2F2C', 'emeraldSteel'], ['#1C1D20', 'jade']],
  },
  {
    id: 'lame_sort', name: 'Lame-sort', focus: 'Intelligence et Force, en alternance',
    ages: ['de l’Adepte', 'du Lame-sort', 'de l’Oracle de guerre', 'du Premier Mage'],
    accent: '#6B57C9', glow: '#A797F0', passive: 'Geste et parole', shift: 2,
    stats: { intelligence: 0.5, strength: 0.5 }, hpMult: 1.1, ptsMult: 1.24,
    slots: {
      helm: { noun: 'Diadème', text: 'Un bandeau d’acier, une formule gravée côté peau.', effects: ['spell', 'regen'], props: { resonance: 0.06 } },
      shoulders: { noun: 'Mantelet', text: 'L’épaule de l’épée est en plates, celle du sort en soie.', effects: ['spell', 'counter'], props: { lame_sort: 0.08 } },
      armor: { noun: 'Tabard', text: 'Un tabard de cérémonie par-dessus une cuirasse de guerre.', effects: ['dr', 'spell'], props: { economie: 0.03 } },
      gloves: { noun: 'Gantelets', text: 'La main droite frappe, la gauche écrit.', effects: ['spell', 'crit'], props: { lame_sort: 0.08 } },
      amulet: { noun: 'Sceau', text: 'Il s’ouvre à la parole et se ferme au coup.', effects: ['regen', 'spell'], props: { canalisation: 1 } },
    },
    tiers: [
      { requiredPieces: 2, stats: { intelligence: 2, strength: 2 }, props: { canalisation: 4 } },
      { requiredPieces: 4, stats: { intelligence: 2, strength: 2 }, props: { lame_sort: 0.5, resonance: 0.26 } },
    ],
    palette: [['#5E6076', 'leather'], ['#46407E', 'steel'], ['#2C3A78', 'gold'], ['#E4DFF2', 'amethyst']],
  },
  {
    id: 'immortel', name: 'Immortel', focus: 'PV, récupération et second souffle',
    ages: ['du Roc', 'du Vieux Chêne', 'de l’Immortel', 'de la Montagne vivante'],
    accent: '#4E7D57', glow: '#86BF8E', passive: 'Racines', shift: 3,
    stats: { strength: 0.5, intelligence: 0.5 }, hpMult: 1.18, ptsMult: 0.6,
    slots: {
      helm: { noun: 'Casque', text: 'Taillé dans une souche : les cernes n’ont pas fini de pousser.', effects: ['dr', 'lifesteal'], props: { tenacite: 0.05 } },
      shoulders: { noun: 'Écorces', text: 'Des plaques d’écorce, plus dures que le fer qu’elles recouvrent.', effects: ['dr', 'posture'], props: { dernier_rempart: 0.02 } },
      armor: { noun: 'Carapace', text: 'Elle se referme sur les coups comme l’eau sur une pierre.', effects: ['dr', 'block'], props: { barriere: 0.02 } },
      gloves: { noun: 'Brassards', text: 'Des racines serrées autour des avant-bras.', effects: ['lifesteal', 'block'], props: { recuperation: 0.002 } },
      amulet: { noun: 'Graine', text: 'Elle germe à la chaleur du sang.', effects: ['lifesteal', 'posture'], props: { regain: 0.03 } },
    },
    tiers: [
      { requiredPieces: 2, stats: { hp: 14 }, props: { recuperation: 0.004 } },
      { requiredPieces: 4, stats: { hp: 14 }, props: { dernier_rempart: 0.08, regain: 0.06 } },
    ],
    palette: [['#7C7A70', 'leather'], ['#6A4E30', 'jade'], ['#4B5D48', 'bronze'], ['#5E6B66', 'emeraldSteel']],
  },
  {
    id: 'dompteur', name: 'Dompteur', focus: 'Familier, Furie et endurance',
    ages: ['du Dresseur', 'du Dompteur', 'du Maître des bêtes', 'du Roi des fauves'],
    accent: '#A9763A', glow: '#D9A766', passive: 'Meute', shift: 3,
    stats: { agility: 0.5, speed: 0.5 }, hpMult: 1.15, ptsMult: 1.0,
    slots: {
      helm: { noun: 'Coiffe', text: 'La gueule ouverte d’un loup, les crocs sur le front.', effects: ['rageGain', 'dodge'], props: { dompteur: 0.08 } },
      shoulders: { noun: 'Fourrure', text: 'Une peau entière sur les épaules, la tête d’un côté, la queue de l’autre.', effects: ['dodge', 'rageGain'], props: { tenacite: 0.05 } },
      armor: { noun: 'Harnais', text: 'Des sangles, des anneaux, des marques de griffes.', effects: ['dr', 'dodge'], props: { regain: 0.03 } },
      gloves: { noun: 'Manchettes', text: 'Du cuir triple : elles ont servi de jouet.', effects: ['rageGain', 'crit'], props: { dompteur: 0.08 } },
      amulet: { noun: 'Sifflet', text: 'Un son que seul l’animal entend.', effects: ['rageGain', 'startRage'], props: { dompteur: 0.08 } },
    },
    tiers: [
      { requiredPieces: 2, stats: { hp: 20 }, props: { dompteur: 0.25 } },
      { requiredPieces: 4, stats: { agility: 2, speed: 2 }, props: { dompteur: 0.3, tenacite: 0.15 } },
    ],
    palette: [['#7A5A3A', 'fur'], ['#5E3F28', 'bone'], ['#4A3A2C', 'copper'], ['#3A2C24', 'gold']],
  },
];

export const THEMES: Record<string, ThemeSpec> = Object.fromEntries(THEME_LIST.map((t) => [t.id, t]));

/** Valeur d'une propriété à un âge donné : arrondie selon son unité. */
function scaleProps(props: PropertyMap, mult: number): PropertyMap {
  const out: PropertyMap = {};
  for (const id of Object.keys(props) as PropertyId[]) {
    const v = props[id]!;
    const x = v * mult;
    if (v >= 1) out[id] = Math.max(1, Math.round(x));
    else if (v < 0.04) out[id] = Math.max(0.001, Math.round(x * 1000) / 1000);
    else out[id] = Math.max(0.02, round2(x));
  }
  return out;
}

function splitPoints(total: number, share: Partial<Record<StatKey, number>>): Partial<BruteStats> {
  const out: Partial<BruteStats> = {};
  const keys = Object.keys(share) as StatKey[];
  let left = total;
  keys.forEach((k, i) => {
    const v = i === keys.length - 1 ? left : Math.min(left, Math.max(1, Math.round(total * (share[k] ?? 0))));
    if (v > 0) out[k] = v;
    left -= v;
  });
  return out;
}

export const themePieceId = (theme: string, slot: string, age: number): GearId => `th_${theme}_${slot}_${age}`;

function buildThemePieces(): Record<GearId, GearDef> {
  const out: Record<GearId, GearDef> = {};
  for (const t of THEME_LIST) {
    for (const a of THEME_AGES) {
      for (const slot of THEME_SLOTS) {
        const s = t.slots[slot];
        const w = SLOT_WEIGHT[slot];
        const [mat, trim] = t.palette[a.age - 1];
        const g: GearDef = {
          id: themePieceId(t.id, slot, a.age),
          name: `${s.noun} ${t.ages[a.age - 1]}`,
          slot,
          rarity: a.rarity,
          minLevel: a.level + SLOT_STEP[slot] + t.shift,
          price: Math.round((a.price * w.price) / 5) * 5,
          description: s.text,
          accentColor: RARITY_COLOR[a.rarity],
          statBonuses: {
            hp: Math.round((a.hp * w.hp * t.hpMult) / 2) * 2,
            ...splitPoints(Math.max(1, Math.round(a.points * w.pts * t.ptsMult)), t.stats),
          },
          theme: t.id,
          tier: a.age,
          look: `th_${t.id}_${slot}`,
          lookMat: mat,
          lookTrim: trim,
          props: scaleProps(s.props, a.prop),
        };
        applyEffect(g, s.effects[0], a.sec * w.pts);
        applyEffect(g, s.effects[1], a.sec * w.pts * 0.65);
        out[g.id] = g;
      }
    }
  }
  return out;
}

export const THEME_GEAR = buildThemePieces();

/** Un palier d'ensemble à un âge donné, prêt pour gearSets.ts. */
export function themeTierBonus(t: ThemeTier, a: ThemeAge) {
  const st: Partial<BruteStats> = {};
  if (t.stats) {
    for (const k of Object.keys(t.stats) as (keyof BruteStats)[]) {
      const v = (t.stats[k] ?? 0) * a.flat;
      st[k] = k === 'hp' ? Math.round(v / 2) * 2 : Math.max(1, Math.round(v));
    }
  }
  const pct: Record<string, number> = {};
  for (const [k, v] of Object.entries(t.pct ?? {})) pct[k] = Math.max(0.01, round2((v ?? 0) * a.pct));
  return {
    requiredPieces: t.requiredPieces,
    ...(t.stats ? { statBonuses: st } : {}),
    ...pct,
    ...(t.posture ? { postureBonus: Math.round(t.posture * a.pct) } : {}),
    props: scaleProps(t.props, a.prop),
  };
}

/* ============================================================================
 * Pièces uniques
 * ========================================================================== */

interface UniqueSpec {
  id: GearId;
  name: string;
  slot: ThemeSlot;
  level: number;
  text: string;
  stats: Partial<Record<StatKey, number>>;
  props: PropertyMap;
  /** effets habituels en plus, écrits directement */
  extra?: Partial<GearDef>;
  /** part des PV d'une pièce normale */
  hp?: number;
  mat: [string, string];
}

const UNIQUES: UniqueSpec[] = [
  { id: 'u_poigne_lutteur', name: 'Poigne du Lutteur', slot: 'gloves', level: 24, stats: { agility: 0.5, strength: 0.5 }, props: { riposte: 0.75 }, mat: ['#7A4A30', 'bronze'],
    text: 'Des bandes durcies au sel. On attrape le bras, on rend le coup.' },
  { id: 'u_gants_prestidigitateur', name: 'Gants du Prestidigitateur', slot: 'gloves', level: 26, stats: { intelligence: 0.6, speed: 0.4 }, props: { lame_sort: 0.6 }, mat: ['#E8E2CF', 'amethyst'],
    text: 'Regardez bien la main gauche.' },
  { id: 'u_coeur_colosse', name: 'Cœur de Colosse', slot: 'amulet', level: 28, stats: { strength: 1 }, hp: 1.3, props: { poids: 0.016 }, mat: ['copper', 'fire'],
    text: 'Gros comme un poing, lourd comme un homme.' },
  { id: 'u_cape_contretemps', name: 'Cape du Contretemps', slot: 'shoulders', level: 30, stats: { agility: 0.6, speed: 0.4 }, props: { contretemps: 0.75 }, mat: ['#2E2B3C', 'silver'],
    text: 'Le coup passe là où il était.' },
  { id: 'u_masque_fanatique', name: 'Masque du Fanatique', slot: 'helm', level: 32, stats: { strength: 1 }, props: { sang_bouillant: 0.36 }, mat: ['#7A1F1A', 'bone'],
    text: 'Le sourire est peint par-dessus la douleur.' },
  { id: 'u_sablier_fendu', name: 'Sablier Fendu', slot: 'amulet', level: 34, stats: { speed: 0.5, intelligence: 0.5 }, props: { economie: 0.24, canalisation: 5 }, mat: ['brass', 'sunGold'],
    text: 'Il perd son sable, jamais son temps.' },
  { id: 'u_crane_loup_garou', name: 'Crâne du Loup-Garou', slot: 'helm', level: 36, stats: { agility: 0.5, speed: 0.5 }, props: { dompteur: 0.7 }, mat: ['bone', 'fur'],
    text: 'Le familier baisse la tête quand il le voit.' },
  { id: 'u_plastron_dernier_carre', name: 'Plastron du Dernier Carré', slot: 'armor', level: 38, stats: { strength: 1 }, hp: 1.1, props: { dernier_rempart: 0.17, regain: 0.13 }, mat: ['iron', 'brass'],
    text: 'Quarante entailles, toutes devant.' },
  { id: 'u_epaules_rancune', name: 'Épaulières de la Rancune', slot: 'shoulders', level: 40, stats: { strength: 0.6, agility: 0.4 }, hp: 1.1, props: { represailles: 0.58 }, mat: ['iron', 'crimsonSteel'],
    text: 'Une encoche par coup reçu. Il vient de commencer la seconde épaule.' },
  { id: 'u_cloche_felee', name: 'Cloche Fêlée', slot: 'amulet', level: 42, stats: { strength: 0.5, intelligence: 0.5 }, props: { surcharge: 0.4 }, mat: ['bronze', 'brass'],
    text: 'Fendue au premier coup. Depuis, elle sonne plus fort.' },
  { id: 'u_fiole_eternelle', name: 'Fiole Éternelle', slot: 'amulet', level: 44, stats: { intelligence: 1 }, props: { contagion: 0.38, siphon: 0.25 }, mat: ['jade', 'silver'],
    text: 'On la vide, elle se remplit.' },
  { id: 'u_griffes_vampire', name: 'Griffes du Vampire', slot: 'gloves', level: 46, stats: { agility: 0.5, strength: 0.5 }, props: { execution: 0.3 }, extra: { lifestealRatio: 0.12 }, mat: ['#3A1A22', 'silver'],
    text: 'Elles s’allongent à l’odeur du sang.' },
  { id: 'u_fers_rompus', name: 'Fers Rompus', slot: 'gloves', level: 48, stats: { strength: 1 }, props: { dechainement: 0.32 }, extra: { rageGainBonus: 0.12 }, mat: ['iron', 'cloth'],
    text: 'Les maillons pendent encore. Le geôlier, lui, court toujours.' },
  { id: 'u_couronne_usurpateur', name: 'Couronne de l’Usurpateur', slot: 'helm', level: 50, stats: { strength: 0.5, intelligence: 0.5 }, props: { surcharge: 0.48 }, mat: ['gold', 'gemR'],
    text: 'Elle n’a jamais été à sa taille. Il la porte quand même.' },
  { id: 'u_oeil_cyclone', name: 'Œil du Cyclone', slot: 'amulet', level: 52, stats: { speed: 1 }, props: { elan: 0.045, rafale: 0.36 }, mat: ['cobalt', 'silver'],
    text: 'Au centre, il ne se passe rien. Autour, plus rien ne tient.' },
  { id: 'u_cuirasse_vide', name: 'Cuirasse du Vide', slot: 'armor', level: 54, stats: { intelligence: 0.6, agility: 0.4 }, props: { barriere: 0.08, tenacite: 0.16 }, mat: ['obsidian', 'amethyst'],
    text: 'Les coups y entrent. On ne les revoit pas.' },
  { id: 'u_ailes_fer', name: 'Ailes de Fer', slot: 'shoulders', level: 56, stats: { speed: 0.5, strength: 0.5 }, props: { premier_sang: 0.3 }, mat: ['steel', 'gold'],
    text: 'Il fond sur sa proie avant le premier gong.' },
];

/** Part des PV et des points d'une pièce ordinaire du même niveau. */
const UNIQUE_SHARE = 0.9;

function uniqueRef(level: number) {
  // une pièce de ce niveau, entre deux âges
  const a = THEME_AGES;
  for (let i = a.length - 1; i > 0; i--) {
    const lo = a[i - 1].level + 3;
    const hi = a[i].level + 3;
    if (level >= lo) {
      const k = Math.min(1, (level - lo) / (hi - lo));
      const mix = (x: number, y: number) => x + (y - x) * k;
      return { hp: mix(a[i - 1].hp, a[i].hp), points: mix(a[i - 1].points, a[i].points), price: mix(a[i - 1].price, a[i].price) };
    }
  }
  return a[0];
}

export const UNIQUE_GEAR: Record<GearId, GearDef> = Object.fromEntries(
  UNIQUES.map((u) => {
    const ref = uniqueRef(u.level);
    const w = SLOT_WEIGHT[u.slot];
    const g: GearDef = {
      id: u.id,
      name: u.name,
      slot: u.slot,
      // aucun objet légendaire avant le niveau 38
      rarity: u.level < 38 ? 'epique' : 'legendaire',
      minLevel: u.level,
      price: Math.round((ref.price * w.price * 1.35) / 5) * 5,
      description: u.text,
      accentColor: RARITY_COLOR[u.level < 38 ? 'epique' : 'legendaire'],
      statBonuses: {
        hp: Math.round((ref.hp * w.hp * UNIQUE_SHARE * (u.hp ?? 1)) / 2) * 2,
        ...splitPoints(Math.max(1, Math.round(ref.points * w.pts * UNIQUE_SHARE)), u.stats),
      },
      unique: true,
      look: u.id,
      lookMat: u.mat[0],
      lookTrim: u.mat[1],
      props: u.props,
      ...u.extra,
    };
    return [u.id, g];
  })
);
