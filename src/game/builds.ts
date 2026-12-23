import type { WeaponScaling } from './attributes';
import type { PropertyId } from './properties';
import type { BuildClassId, EnchantId, GemId } from './types';

/**
 * Voies : quatre façons de construire chaque classe. La première est la voie classique ; les trois
 * autres misent sur une caractéristique que la classe négligeait, avec des armes faites pour elle
 * (buildWeapons.ts) et des ensembles ouverts à toutes les classes (themeGear.ts).
 *
 * Choisir une voie ne coûte rien et n'interdit rien. Elle décide seulement :
 *  - où vont les points donnés d'office à chaque niveau (weights) ;
 *  - les deux caractéristiques qui reçoivent un point de plus à l'entraînement de montée de niveau ;
 *  - les objets que l'arsenal propose un peu plus souvent.
 * Les rivaux de l'arène en suivent une aussi.
 */
export type BuildId = string;
export type CoreStat = 'strength' | 'agility' | 'speed' | 'intelligence';
export type BuildStat = CoreStat | 'hp';

export interface BuildDef {
  id: BuildId;
  classId: BuildClassId;
  name: string;
  /** en quelques mots : sur quoi elle mise */
  tagline: string;
  /** comment elle se joue */
  plan: string;
  /** répartition des points de caractéristique */
  weights: Record<CoreStat, number>;
  /** part des entraînements qu'un combattant type met en PV */
  hpShare: number;
  /** les deux caractéristiques qui reçoivent +1 à l'entraînement de montée de niveau */
  main: [BuildStat, BuildStat];
  /** affinité de ses armes (absente : les armes habituelles de la classe) */
  scaling?: WeaponScaling;
  /** ensembles à thème conseillés */
  sets: string[];
  /** propriétés à rechercher */
  props: PropertyId[];
  standard?: boolean;
}

const B = (
  classId: BuildClassId,
  key: string,
  name: string,
  tagline: string,
  plan: string,
  w: [number, number, number, number],
  hpShare: number,
  main: [BuildStat, BuildStat],
  scaling: WeaponScaling | undefined,
  sets: string[],
  props: PropertyId[]
): BuildDef => ({
  id: `${classId}_${key}`,
  classId,
  name,
  tagline,
  plan,
  weights: { strength: w[0], agility: w[1], speed: w[2], intelligence: w[3] },
  hpShare,
  main,
  scaling,
  sets,
  props,
  standard: !scaling,
});

export const BUILD_LIST: BuildDef[] = [
  /* ---------- Gladiateur ---------- */
  B('gladiateur', 'rempart', 'Rempart', 'Force et PV',
    'Le gladiateur classique : bouclier levé, il pare, charge ses Bastions et frappe fort.',
    [1.5, 1.0, 0.9, 0.46], 0.2, ['strength', 'hp'], undefined, ['titan', 'immortel'], ['represailles', 'briseur', 'dernier_rempart']),
  B('gladiateur', 'duelliste', 'Duelliste', 'Agilité et contres',
    'Rapière en main, il esquive, contre et place des critiques. Chaque attaque ratée contre lui se paie.',
    [0.9, 1.9, 1.0, 0.4], 0.2, ['agility', 'speed'], { agility: 0.74, strength: 0.08 }, ['danse_lame'], ['riposte', 'contretemps', 'point_faible']),
  B('gladiateur', 'paladin', 'Paladin', 'Intelligence et techniques',
    'Ses techniques frappent plus fort, ses soins aussi. Il alterne technique et coup d’arme béni.',
    [1.0, 0.7, 0.8, 1.7], 0.2, ['intelligence', 'hp'], { intelligence: 0.74, strength: 0.1 }, ['lame_sort'], ['lame_sort', 'resonance', 'surcharge']),
  B('gladiateur', 'colosse', 'Colosse', 'PV avant tout',
    'Ses PV font ses dégâts. Il encaisse tout, use l’adversaire et gagne les combats longs.',
    [1.2, 0.8, 0.8, 0.6], 0.36, ['hp', 'strength'], { hp: 0.14, strength: 0.42 }, ['immortel', 'titan'], ['poids', 'dernier_rempart', 'recuperation']),

  /* ---------- Berserker ---------- */
  B('berserker', 'ravageur', 'Ravageur', 'Force et Furie',
    'Le berserker classique : des coups énormes, une garde brisée, et la Frénésie qui le soigne.',
    [1.7, 0.8, 0.9, 0.4], 0.2, ['strength', 'hp'], undefined, ['bourreau', 'titan'], ['cogneur', 'sang_bouillant', 'dechainement']),
  B('berserker', 'ecorcheur', 'Écorcheur', 'Agilité et enchaînements',
    'Une lame dans chaque main : il frappe deux ou trois fois par tour et achève ce qui saigne.',
    [0.8, 1.7, 1.3, 0.3], 0.2, ['agility', 'speed'], { agility: 0.56, speed: 0.22, strength: 0.04 }, ['tempete', 'danse_lame'], ['rafale', 'acharnement', 'elan']),
  B('berserker', 'chaman', 'Chaman', 'Intelligence et états',
    'Ses armes gravées brûlent et empoisonnent. Les esprits font le reste, tour après tour.',
    [0.9, 0.6, 0.8, 1.8], 0.2, ['intelligence', 'hp'], { intelligence: 0.74, strength: 0.1 }, ['fleau', 'lame_sort'], ['contagion', 'siphon', 'surcharge']),
  B('berserker', 'ogre', 'Ogre', 'PV et rage',
    'Plus il est blessé, plus il cogne. Ses PV pèsent dans chaque coup.',
    [1.3, 0.6, 0.8, 0.5], 0.28, ['hp', 'strength'], { hp: 0.14, strength: 0.44 }, ['titan', 'immortel'], ['poids', 'sang_bouillant', 'cogneur']),

  /* ---------- Rôdeur ---------- */
  B('archer', 'tireur', 'Tireur', 'Agilité et Rapidité',
    'Le rôdeur classique : il marque sa cible, l’évite et la crible de flèches critiques.',
    [0.8, 1.6, 1.1, 0.47], 0.2, ['agility', 'speed'], undefined, ['tempete', 'danse_lame'], ['elan', 'premier_sang', 'contretemps']),
  B('archer', 'arbaletrier', 'Arbalétrier', 'Force et perce-armure',
    'Peu de tirs, mais chacun traverse la garde et entame la posture.',
    [1.8, 1.0, 0.7, 0.4], 0.2, ['strength', 'agility'], { strength: 0.72, agility: 0.08 }, ['bourreau', 'titan'], ['point_faible', 'cogneur', 'execution']),
  B('archer', 'arcanique', 'Chasseur arcanique', 'Intelligence et pièges',
    'Ses flèches portent des runes : elles brûlent, gèlent, empoisonnent, et ses pièges tiennent mieux.',
    [0.5, 1.0, 0.9, 1.7], 0.2, ['intelligence', 'agility'], { intelligence: 0.6, agility: 0.16 }, ['fleau', 'lame_sort'], ['contagion', 'lame_sort', 'acharnement']),
  B('archer', 'meute', 'Meneur de meute', 'Familier et PV',
    'Le familier fait une bonne part du travail ; il tient bon derrière, et tire quand la proie saigne.',
    [0.7, 1.35, 0.95, 0.7], 0.26, ['agility', 'hp'], { agility: 0.46, hp: 0.05, intelligence: 0.1 }, ['dompteur'], ['dompteur', 'acharnement', 'regain']),

  /* ---------- Arcaniste ---------- */
  B('arcaniste', 'elementaliste', 'Élémentaliste', 'Intelligence pure',
    'L’arcaniste classique : des sorts puissants, une barrière de mana, et les Orbes qui montent.',
    [0.4, 0.95, 1.0, 1.85], 0.2, ['intelligence', 'speed'], undefined, ['fleau', 'lame_sort'], ['surcharge', 'economie', 'contagion']),
  B('arcaniste', 'mage_guerre', 'Mage de guerre', 'Force et Intelligence',
    'Il va au contact, une lame gravée à la main : chaque sort charge le coup suivant, chaque coup rend du mana.',
    [1.5, 0.7, 0.7, 1.4], 0.2, ['strength', 'intelligence'], { strength: 0.8, intelligence: 0.1 }, ['lame_sort', 'bourreau'], ['lame_sort', 'canalisation', 'resonance']),
  B('arcaniste', 'chronomage', 'Chronomage', 'Rapidité et Intelligence',
    'Il joue plus souvent que les autres et ses sorts coûtent moins cher : il noie l’adversaire sous les tours.',
    [0.4, 0.8, 1.9, 1.2], 0.2, ['speed', 'intelligence'], { speed: 0.48, intelligence: 0.34 }, ['tempete'], ['economie', 'elan', 'canalisation']),
  B('arcaniste', 'mage_sang', 'Mage de sang', 'PV et Intelligence',
    'Ses PV nourrissent ses sorts, et les plaies qu’il ouvre le soignent.',
    [0.55, 0.8, 0.9, 1.3], 0.18, ['hp', 'intelligence'], { intelligence: 0.4, hp: 0.14 }, ['fleau', 'immortel'], ['siphon', 'barriere', 'regain']),

  /* ---------- Assassin ---------- */
  B('assassin', 'ombre', 'Ombre', 'Agilité et Rapidité',
    'L’assassin classique : il se dérobe, enchaîne et vise les points vitaux.',
    [0.9, 1.55, 1.25, 0.5], 0.2, ['agility', 'speed'], undefined, ['danse_lame', 'tempete'], ['contretemps', 'rafale', 'point_faible']),
  B('assassin', 'boucher', 'Boucher', 'Force et exécution',
    'Une grande lame plutôt que deux petites : il attend que la cible faiblisse et l’achève.',
    [1.9, 1.0, 0.9, 0.4], 0.2, ['strength', 'agility'], { strength: 0.74, agility: 0.08 }, ['bourreau'], ['execution', 'cogneur', 'point_faible']),
  B('assassin', 'empoisonneur', 'Empoisonneur', 'Intelligence et poisons',
    'Ses poisons font l’essentiel des dégâts et le soignent. Il gagne du temps, le poison fait le reste.',
    [0.6, 1.1, 0.95, 1.6], 0.18, ['intelligence', 'agility'], { intelligence: 0.6, agility: 0.16 }, ['fleau'], ['contagion', 'siphon', 'acharnement']),
  B('assassin', 'vent', 'Lame de vent', 'Rapidité pure',
    'Personne n’agit aussi souvent que lui. Chaque coup qui touche rend le suivant plus fort.',
    [0.5, 1.1, 1.8, 0.4], 0.2, ['speed', 'agility'], { speed: 0.66, agility: 0.1 }, ['tempete'], ['elan', 'rafale', 'canalisation']),
];

/**
 * Réglage fin de chaque voie : par combien l'affinité de ses quatre armes (niveaux 7, 21, 39 et 57 environ) est
 * multipliée pour que la voie gagne autant que la voie classique de sa classe.
 * Trouvé par simulation : tools/equilibrage/regler-voies.ts.
 */
export const BUILD_POWER: Record<BuildId, [number, number, number, number]> = {
  gladiateur_duelliste: [1.54, 1.69, 1.81, 1.27],
  gladiateur_paladin: [1.09, 1.23, 1.34, 0.57],
  gladiateur_colosse: [1.34, 1.57, 1.6, 0.96],
  berserker_ecorcheur: [2.33, 2.6, 2.6, 1.92],
  berserker_chaman: [1.72, 2.6, 2.16, 1.71],
  berserker_ogre: [1.47, 1.67, 1.19, 1.17],
  archer_arbaletrier: [1.25, 1.7, 1.27, 1.03],
  archer_arcanique: [0.92, 0.93, 0.57, 0.35],
  archer_meute: [1.78, 2.01, 1.07, 1.46],
  arcaniste_mage_guerre: [1.96, 2.07, 1.87, 1.31],
  arcaniste_chronomage: [2, 1.62, 1.43, 1.03],
  arcaniste_mage_sang: [2.51, 2.22, 1.65, 0.85],
  assassin_boucher: [0.94, 1.2, 1.02, 0.91],
  assassin_empoisonneur: [1.21, 0.81, 0.39, 0.49],
  assassin_vent: [0.96, 0.85, 0.72, 0.69],
};

/** Gemmes et runes qui vont avec chaque voie, la meilleure d'abord. */
export const BUILD_CRAFT: Record<BuildId, { gems: [GemId, GemId]; runes: [EnchantId, EnchantId] }> = {
  gladiateur_rempart: { gems: ['saphir_rempart', 'rubis_furie'], runes: ['rune_breche', 'rune_epines'] },
  gladiateur_duelliste: { gems: ['perle_riposte', 'emeraude_vent'], runes: ['rune_ombre', 'rune_foudre'] },
  gladiateur_paladin: { gems: ['diamant_esprit', 'saphir_rempart'], runes: ['rune_lame_sort', 'rune_sagesse'] },
  gladiateur_colosse: { gems: ['saphir_rempart', 'onyx_vampire'], runes: ['rune_breche', 'rune_colosse'] },
  berserker_ravageur: { gems: ['rubis_furie', 'topaze_execution'], runes: ['rune_lame_sort', 'rune_breche'] },
  berserker_ecorcheur: { gems: ['opale_elan', 'emeraude_vent'], runes: ['rune_ombre', 'rune_foudre'] },
  berserker_chaman: { gems: ['jade_contagion', 'diamant_esprit'], runes: ['rune_siphon', 'rune_sagesse'] },
  berserker_ogre: { gems: ['saphir_rempart', 'onyx_vampire'], runes: ['rune_lame_sort', 'rune_colosse'] },
  archer_tireur: { gems: ['emeraude_vent', 'topaze_execution'], runes: ['rune_ombre', 'rune_foudre'] },
  archer_arbaletrier: { gems: ['rubis_furie', 'grenat_execution'], runes: ['rune_breche', 'rune_lame'] },
  archer_arcanique: { gems: ['jade_contagion', 'diamant_esprit'], runes: ['rune_sagesse', 'rune_siphon'] },
  archer_meute: { gems: ['ambre_fauve', 'saphir_rempart'], runes: ['rune_titan', 'rune_ombre'] },
  arcaniste_elementaliste: { gems: ['diamant_esprit', 'amethyste_arcane'], runes: ['rune_sagesse', 'rune_surcharge'] },
  arcaniste_mage_guerre: { gems: ['diamant_esprit', 'rubis_furie'], runes: ['rune_lame_sort', 'rune_lame'] },
  arcaniste_chronomage: { gems: ['amethyste_arcane', 'opale_elan'], runes: ['rune_foudre', 'rune_surcharge'] },
  arcaniste_mage_sang: { gems: ['onyx_vampire', 'jade_contagion'], runes: ['rune_siphon', 'rune_titan'] },
  assassin_ombre: { gems: ['emeraude_vent', 'topaze_execution'], runes: ['rune_ombre', 'rune_foudre'] },
  assassin_boucher: { gems: ['grenat_execution', 'rubis_furie'], runes: ['rune_lame', 'rune_breche'] },
  assassin_empoisonneur: { gems: ['jade_contagion', 'diamant_esprit'], runes: ['rune_siphon', 'rune_sagesse'] },
  assassin_vent: { gems: ['amethyste_arcane', 'opale_elan'], runes: ['rune_surcharge', 'rune_foudre'] },
};

export const BUILDS: Record<BuildId, BuildDef> = Object.fromEntries(BUILD_LIST.map((b) => [b.id, b]));

export function getClassBuilds(classId: BuildClassId): BuildDef[] {
  return BUILD_LIST.filter((b) => b.classId === classId);
}

/** Voie classique d'une classe. */
export function standardBuild(classId: BuildClassId): BuildDef {
  return getClassBuilds(classId)[0];
}

/** La voie d'un combattant : celle qu'il a choisie si elle est de sa classe, sinon la classique. */
export function buildOf(classId: BuildClassId, id?: BuildId | null): BuildDef {
  const b = id ? BUILDS[id] : undefined;
  return b && b.classId === classId ? b : standardBuild(classId);
}
