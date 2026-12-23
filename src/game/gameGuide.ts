import { share } from './attributes';
import { BIG_HIT, BLOCKED_SHARE, BURN_HEAL_SHARE, COMBAT_CAPS, COMBAT_CLASSES, DOT_TICK_RATIO, HP_STACK, NO_SHIELD_BONUS_LABEL } from './balance';
import { BUILD_LIST, BuildDef, getClassBuilds, standardBuild } from './builds';
import { RESERVE_POWER } from './spells';
import { STANCES } from './stances';
import { BruteStats, BuildClassId, CombatStance } from './types';

/**
 * Le guide du jeu. Tout ce qui se chiffre est lu dans le moteur (classes, voies, règle des points,
 * réserve, forge…) : un réglage d'équilibrage met donc le guide à jour tout seul.
 */

export interface StatGuideEntry {
  key: keyof BruteStats;
  short: string;
  label: string;
  color: string;
  summary: string;
  effects: string[];
  /** les voies qui en vivent */
  bestFor: string;
}

/** Voies dont c'est la première caractéristique. */
const buildsLivingOn = (key: keyof BruteStats): string =>
  `Voies ${BUILD_LIST.filter((b) => b.main[0] === key)
    .map((b) => b.name)
    .join(', ')}`;

const pct = (v: number) => `${(Math.round(v * 1000) / 10).toLocaleString('fr-FR')} %`;

export const STAT_GUIDE: readonly StatGuideEntry[] = [
  {
    key: 'hp',
    short: 'PV',
    label: 'Points de vie',
    color: '#F87171',
    summary: 'L’endurance : ce que vous encaissez avant de tomber.',
    effects: [
      'Une séance d’entraînement donne 4 PV, contre 1 point ailleurs.',
      `À haut niveau, au-delà de ${pct(HP_STACK.from)} des PV habituels de votre classe, un PV de plus ne compte que pour moitié.`,
      'Les soins et les barrières rendent une part de vos PV : plus vous en avez, plus ils rendent.',
      'Avec les armes de leurs voies, les PV font aussi les dégâts.',
    ],
    bestFor: buildsLivingOn('hp'),
  },
  {
    key: 'strength',
    short: 'Force',
    label: 'Force',
    color: '#FB923C',
    summary: 'L’impact : tous vos coups d’arme frappent plus fort, lame, flèche ou bâton.',
    effects: [
      'Plus de dégâts pour les coups d’arme et pour les coups critiques.',
      'La Posture adverse se vide plus vite.',
      'Votre parade retient une plus grande part du coup.',
    ],
    bestFor: buildsLivingOn('strength'),
  },
  {
    key: 'agility',
    short: 'Agilité',
    label: 'Agilité',
    color: '#4ADE80',
    summary: 'La finesse : critiques, esquives, contres et précision.',
    effects: [
      'Plus de coups critiques, d’esquives et de contres.',
      'La précision retire une part de l’esquive, de la parade et des résistances aux sorts de l’adversaire.',
    ],
    bestFor: buildsLivingOn('agility'),
  },
  {
    key: 'speed',
    short: 'Rapidité',
    label: 'Rapidité',
    color: '#38BDF8',
    summary: 'Le rythme : vous jouez plus souvent, et le premier.',
    effects: [
      'Plus de tours que l’adversaire : plus de coups, de techniques et de charges.',
      'Plus d’enchaînements, donc un coup de plus dans la foulée.',
      'De l’avance au premier tour, et un peu de précision.',
    ],
    bestFor: buildsLivingOn('speed'),
  },
  {
    key: 'intelligence',
    short: 'Intelligence',
    label: 'Intelligence',
    color: '#C084FC',
    summary: 'L’esprit : techniques, sorts, poisons, soins et résistances, dans toutes les classes.',
    effects: [
      'Sorts, techniques et spécial de classe plus puissants.',
      'Vos brûlures, poisons et saignements font plus mal, vos soins et barrières rendent plus.',
      'Plus d’énergie ou de mana à chaque tour.',
      'Vous résistez mieux aux sorts, aux étourdissements, aux pièges, aux silences et aux désarmements.',
    ],
    bestFor: buildsLivingOn('intelligence'),
  },
];

export const STAT_GUIDE_BY_KEY: Record<keyof BruteStats, StatGuideEntry> = Object.fromEntries(
  STAT_GUIDE.map((s) => [s.key, s])
) as Record<keyof BruteStats, StatGuideEntry>;

export interface ClassGuideEntry {
  id: BuildClassId;
  name: string;
  tagline: string;
  accentColor: string;
  weaponStyle: string;
  offhandAdvice: string;
  resourceName: string;
  howToCharge: string;
  passiveName: string;
  passiveDetail: string;
  ultimateName: string;
  ultimateDetail: string;
  keyStats: (keyof BruteStats)[];
  strengths: string[];
  weaknesses: string[];
  /** ses quatre voies, la classique en premier */
  builds: BuildDef[];
}

type ClassText = Pick<
  ClassGuideEntry,
  'tagline' | 'weaponStyle' | 'offhandAdvice' | 'resourceName' | 'howToCharge' | 'strengths' | 'weaknesses'
>;

const CLASS_TEXT: Record<BuildClassId, ClassText> = {
  gladiateur: {
    tagline: 'Il encaisse derrière son bouclier, puis rend chaque coup.',
    weaponStyle: 'Épées, lances et masses d’armes',
    offhandAdvice: `Un bouclier pour parer, flèches comprises. Sans bouclier : ${NO_SHIELD_BONUS_LABEL}.`,
    resourceName: 'Bastions',
    howToCharge: 'Chaque coup qui touche, chaque parade et chaque Garde levée en donne un.',
    strengths: ['Encaisse longtemps', 'Punit les attaques par ses contres', 'Étourdit'],
    weaknesses: ['Peu de dégâts d’un coup', 'Craint les brise-gardes'],
  },
  berserker: {
    tagline: 'Des armes énormes, des gardes brisées, et du sang qui le soigne.',
    weaponStyle: 'Haches, marteaux et espadons',
    offhandAdvice: `Un trophée à la ceinture, les deux mains libres : ${NO_SHIELD_BONUS_LABEL}.`,
    resourceName: 'Frénésie',
    howToCharge: 'Chaque coup donné ou reçu en ajoute une. Chaque charge : +5 % de dégâts et +5 Vol de vie.',
    strengths: ['Gros coups, garde brisée', 'Se soigne en frappant', 'Plus dangereux à chaque échange'],
    weaknesses: ['Esquive et pare peu', 'Craint le givre et les étourdissements'],
  },
  archer: {
    tagline: 'Il marque sa cible, l’évite et la crible de loin.',
    weaponStyle: 'Arcs, arbalètes et armes de jet',
    offhandAdvice: `Un carquois dans le dos, les deux mains à l’arc : ${NO_SHIELD_BONUS_LABEL}.`,
    resourceName: 'Marques',
    howToCharge: 'Chaque tir qui touche et chaque esquive en pose une sur la cible.',
    strengths: ['Frappe de loin', 'Traverse une partie des parades', 'Difficile à toucher'],
    weaknesses: ['Peu de PV', 'Un bouclier arrête ses flèches'],
  },
  arcaniste: {
    tagline: 'Feu, givre et foudre, derrière une barrière de mana.',
    weaponStyle: 'Bâtons, sceptres, orbes et grimoires',
    offhandAdvice: `Un grimoire à la ceinture, les mains libres : ${NO_SHIELD_BONUS_LABEL}.`,
    resourceName: 'Orbes',
    howToCharge: 'Chaque sort et chaque tir de bâton en charge un. Chaque Orbe : +4 % aux sorts.',
    strengths: ['Un sort pour chaque situation', 'Se protège par une barrière', 'Ralentit et étourdit'],
    weaknesses: ['Peu de PV', 'À court de mana, ses sorts faiblissent'],
  },
  assassin: {
    tagline: 'Dagues, critiques et poisons : il frappe le premier, et souvent.',
    weaponStyle: 'Dagues, griffes, sabres et lames de jet',
    offhandAdvice: `Une main-gauche pour contrer, sans bouclier : ${NO_SHIELD_BONUS_LABEL}.`,
    resourceName: 'Points d’Ombre',
    howToCharge: 'Chaque frappe rapide, critique, feinte ou esquive en donne un.',
    strengths: ['Joue souvent le premier', 'Critiques et enchaînements', 'Poisons et saignements'],
    weaknesses: ['Peu de PV', 'Craint les contres et les parades'],
  },
};

export const CLASS_GUIDE: readonly ClassGuideEntry[] = (Object.keys(CLASS_TEXT) as BuildClassId[]).map((id) => {
  const c = COMBAT_CLASSES[id];
  return {
    id,
    name: c.name,
    accentColor: c.accentColor,
    passiveName: c.passiveName,
    passiveDetail: c.passiveDesc,
    ultimateName: `${c.specialName} (dès ${c.specialThreshold} charges, ${c.maxCharges} au plus)`,
    ultimateDetail: c.specialDesc,
    keyStats: standardBuild(id).main,
    builds: getClassBuilds(id),
    ...CLASS_TEXT[id],
  };
});

export const CLASS_GUIDE_BY_ID: Record<BuildClassId, ClassGuideEntry> = Object.fromEntries(
  CLASS_GUIDE.map((c) => [c.id, c])
) as Record<BuildClassId, ClassGuideEntry>;

/* ---------- règles ---------- */


/** La règle des points, en quelques repères. */
export const POINT_SCALE: readonly { points: number; value: string }[] = [25, 50, 100, 200, 300].map((p) => ({
  points: p,
  value: `${Math.round(share(p / 100) * 100)} %`,
}));

export const STANCE_GUIDE: readonly { id: CombatStance; label: string; effect: string }[] = [
  { id: 'balanced', label: 'Équilibrée', effect: 'dégâts normaux, donnés et reçus.' },
  { id: 'aggressive', label: 'Offensive', effect: `${pct(STANCES.aggressive.dealt - 1)} de dégâts en plus, donnés et reçus.` },
  {
    id: 'defensive',
    label: 'Défensive',
    effect: `${pct(1 - STANCES.defensive.dealt)} de dégâts en moins, donnés et reçus, et la jauge de Posture remonte plus vite.`,
  },
];

/** Comment s'en servir. */
export const STANCE_RULES: readonly string[] = [
  'La règle vaut pour tous les dégâts : coups d’arme, techniques, spécial et Furie. Aucune ne gagne si on la garde tout le combat : c’est le moment qui compte.',
  'Une posture prise tient jusqu’à votre prochain tour. Frapper en Offensive, c’est aussi encaisser la réponse en Offensive.',
  'La posture de l’adversaire s’affiche près de son bandeau : en Offensive, il prend cher ; en Défensive, mieux vaut préparer la suite.',
];

export interface RuleEntry {
  title: string;
  color: string;
  lines: string[];
}

export const COMBAT_GUIDE: readonly RuleEntry[] = [
  {
    title: 'Posture',
    color: '#FDE68A',
    lines: [
      'Chaque coup l’entame. À zéro, la cible perd son tour, et le coup suivant lui fait 35 % de dégâts en plus.',
      `Elle remonte de ${STANCES.balanced.postureRegen} à chaque tour, de ${STANCES.defensive.postureRegen} en Défensive. Tant qu’une barrière de mana tient, elle ne baisse pas.`,
    ],
  },
  {
    title: 'Garde et Parade',
    color: '#93C5FD',
    lines: [
      `Une Garde levée arrête ${pct(COMBAT_CAPS.maxGuardBlockChance)} des coups d’arme et répond presque toujours par un contre.`,
      `Elle retient aussi ${pct(1 - BLOCKED_SHARE.spell)} d’une technique ou d’une Furie. Le Brise-Garde, les spéciaux de classe et les techniques qui l’annoncent passent au travers.`,
      `Un coup paré passe encore pour ${pct(BLOCKED_SHARE.shield)} avec un bouclier, ${pct(BLOCKED_SHARE.weapon)} avec une arme seule. La Force réduit cette part.`,
      'Parade parfaite : touchez au bon moment, et 85 % du coup est annulé, avec 30 de Furie et une riposte.',
    ],
  },
  {
    title: 'Furie',
    color: '#FB923C',
    lines: [
      'La jauge monte à chaque coup donné ou reçu. Pleine, elle part en un coup énorme, toujours critique, nourri par votre meilleure caractéristique.',
      'Exécution : à 50 de Furie, quand le rival est sous 25 % de ses PV, il tombe d’un coup.',
    ],
  },
  {
    title: 'Coups énormes',
    color: '#F87171',
    lines: [
      `Au-delà de ${pct(BIG_HIT.from)} des PV max de la cible, le surplus d’un coup ne compte que pour moitié.`,
      `Un coup n’enlève jamais plus de ${pct(BIG_HIT.most)} des PV max : personne ne tombe d’un seul coup en pleine forme.`,
    ],
  },
  {
    title: 'Énergie, mana et réserve',
    color: '#EAB308',
    lines: [
      `Une technique lancée réserve pleine fait ${pct(RESERVE_POWER.full - 1)} de dégâts en plus ; à sec, ${pct(1 - RESERVE_POWER.empty)} en moins.`,
      'Garder de la réserve, ou la recharger vite, vaut donc autant que lancer tout de suite.',
    ],
  },
  {
    title: 'Précision',
    color: '#4ADE80',
    lines: [
      'Elle retire une part de l’esquive, de la parade et des résistances aux sorts de l’adversaire. L’Agilité la donne surtout, la Rapidité et la Force un peu.',
    ],
  },
  {
    title: 'États',
    color: '#C084FC',
    lines: [
      `Brûlure et Saignement retirent environ ${pct(DOT_TICK_RATIO.burn)} des PV d’un combattant ordinaire par tour, le Poison ${pct(DOT_TICK_RATIO.poison)}. L’Intelligence de celui qui les pose les renforce.`,
      `Un combattant qui brûle ne reçoit plus que ${pct(BURN_HEAL_SHARE)} de ses soins : potions, vol de vie, techniques. C’est la réponse à ceux qui se soignent beaucoup.`,
      'Givre : la cible agit 15 % moins vite et frappe 20 % moins fort.',
      'Étourdi : un tour perdu. Piégé : ni esquive ni contre. Silence : plus de techniques. Désarmé : l’arme tombe, il en tire une autre.',
    ],
  },
  {
    title: 'Familier',
    color: '#C9A15A',
    lines: ['Il attaque de son côté et prend parfois un coup à votre place. Il se renforce à l’Atelier, onglet Familiers.'],
  },
];

/** Ce qui fait la valeur d'un objet, dans l'ordre où on le lit sur sa fiche. */
export const ITEM_RULES: readonly RuleEntry[] = [
  {
    title: 'Affinités',
    color: '#E8B54A',
    lines: [
      'Chaque arme tire ses dégâts d’une ou deux caractéristiques, notées de D à S. Une arme S en Agilité dans les mains d’un combattant agile bat une arme plus chère qui lit la Force.',
      'Techniques, spécial et Furie se portent avec l’arme tenue : ses dégâts, sa forge, sa qualité et ses affinités y comptent aussi.',
    ],
  },
  {
    title: 'Ensembles',
    color: '#4ADE80',
    lines: [
      'Les panoplies de classe donnent leurs bonus à 2, 4 et 5 pièces. Les ensembles à thème, ouverts à toutes les classes, à 2 et 4 pièces.',
      'Six emplacements : quatre pièces d’un ensemble et deux d’un autre, ou une panoplie et une pièce unique, à vous de voir.',
    ],
  },
  {
    title: 'Forge, gemmes et runes',
    color: '#5BA3E0',
    lines: [
      `Chaque niveau de forge ajoute ${pct(COMBAT_CAPS.weaponDamageBonusPerTier)} aux dégâts d’une arme, ${pct(COMBAT_CAPS.gearStatBonusPerTier)} aux caractéristiques d’une pièce et ${pct(COMBAT_CAPS.propertyBonusPerTier)} à ses propriétés, jusqu’à +${COMBAT_CAPS.maxUpgradeTier}.`,
      'Une gemme et une rune par pièce. Elles se remplacent quand vous voulez.',
    ],
  },
];
