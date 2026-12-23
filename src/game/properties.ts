/**
 * Propriétés uniques des objets : ce qui fait la personnalité d'une arme, d'une pièce ou d'un
 * ensemble, et ce que l'on combine pour construire un combattant.
 *
 * Les valeurs s'additionnent entre l'arme tenue, les pièces portées, les ensembles, les gemmes et
 * les runes, jusqu'au plafond de la propriété. Le texte montré au joueur est écrit à partir de la
 * valeur : il ne peut pas dire autre chose que ce que fait le moteur (combatEngine.ts).
 */
export type PropertyId =
  // Dégâts
  | 'execution'
  | 'premier_sang'
  | 'acharnement'
  | 'sang_bouillant'
  | 'elan'
  | 'rafale'
  | 'poids'
  | 'cogneur'
  | 'riposte'
  | 'contretemps'
  | 'represailles'
  | 'lame_sort'
  | 'resonance'
  | 'surcharge'
  | 'dechainement'
  | 'briseur'
  | 'point_faible'
  | 'contagion'
  | 'dompteur'
  // Survie
  | 'dernier_rempart'
  | 'regain'
  | 'barriere'
  | 'tenacite'
  | 'recuperation'
  | 'siphon'
  // Ressource
  | 'canalisation'
  | 'economie';

export type PropertyMap = Partial<Record<PropertyId, number>>;
export type PropertyGroup = 'degats' | 'survie' | 'ressource';

export interface PropertyDef {
  id: PropertyId;
  name: string;
  group: PropertyGroup;
  /** plafond du total, toutes sources confondues */
  cap: number;
  /** « % » : la valeur est une part (0,2 = 20 %) ; « pts » : un nombre de points */
  unit: '%' | 'pts';
  color: string;
  /** phrase complète, avec la valeur déjà écrite */
  text: (v: string) => string;
  /** à qui elle profite : une ligne de conseil */
  tip: string;
}

/** Seuils partagés par le moteur et les textes. */
export const PROPERTY_RULES = {
  executionBelow: 0.4,
  firstBloodAbove: 0.7,
  rampartBelow: 0.4,
  secondWindBelow: 0.3,
  momentumMax: 5,
} as const;

const pct = (r: number) => Math.round(r * 100);

export const PROPERTIES: Record<PropertyId, PropertyDef> = {
  execution: {
    id: 'execution', name: 'Exécution', group: 'degats', cap: 0.55, unit: '%', color: '#E5484D',
    text: (v) => `${v} de dégâts contre une cible sous ${pct(PROPERTY_RULES.executionBelow)} % de ses PV`,
    tip: 'Avec les coups lourds et les techniques qui achèvent.',
  },
  premier_sang: {
    id: 'premier_sang', name: 'Premier sang', group: 'degats', cap: 0.45, unit: '%', color: '#F2555A',
    text: (v) => `${v} de dégâts contre une cible au-dessus de ${pct(PROPERTY_RULES.firstBloodAbove)} % de ses PV`,
    tip: 'Pour prendre l’avantage dès les premiers tours.',
  },
  acharnement: {
    id: 'acharnement', name: 'Acharnement', group: 'degats', cap: 0.4, unit: '%', color: '#DB6B2E',
    text: (v) => `${v} de dégâts contre une cible qui brûle, saigne, est empoisonnée ou gelée`,
    tip: 'Avec toute arme ou technique qui laisse un état sur la cible.',
  },
  sang_bouillant: {
    id: 'sang_bouillant', name: 'Sang bouillant', group: 'degats', cap: 0.6, unit: '%', color: '#D9363E',
    text: (v) => `jusqu’à ${v} de dégâts à mesure que vos PV baissent`,
    tip: 'Pour ceux qui encaissent et gagnent sur la fin.',
  },
  elan: {
    id: 'elan', name: 'Élan', group: 'degats', cap: 0.1, unit: '%', color: '#F0A530',
    text: (v) =>
      `${v} de dégâts d’arme par coup déjà porté, ${PROPERTY_RULES.momentumMax} coups au plus ; une esquive ou une parade adverse remet à zéro`,
    tip: 'Avec la Rapidité et les enchaînements.',
  },
  rafale: {
    id: 'rafale', name: 'Rafale', group: 'degats', cap: 0.8, unit: '%', color: '#F2B84B',
    text: (v) => `${v} de dégâts pour le 2e et le 3e coup d’un enchaînement`,
    tip: 'Avec les armes doubles et les chances d’enchaîner.',
  },
  poids: {
    id: 'poids', name: 'Masse', group: 'degats', cap: 0.03, unit: '%', color: '#B98A5A',
    text: (v) => `chaque coup d’arme ajoute ${v.replace('+', '')} de vos PV max à ses dégâts`,
    tip: 'Transforme les PV en dégâts : le cœur d’un colosse.',
  },
  cogneur: {
    id: 'cogneur', name: 'Cogneur', group: 'degats', cap: 0.4, unit: '%', color: '#C2703D',
    text: (v) => `${v} de dégâts pour vos coups lourds (Brise-Garde)`,
    tip: 'Avec la posture Offensive, qui en porte davantage.',
  },
  riposte: {
    id: 'riposte', name: 'Riposte', group: 'degats', cap: 1.5, unit: '%', color: '#5BA3E0',
    text: (v) => `${v} de dégâts pour vos contres`,
    tip: 'Avec l’Agilité, la Garde et les armes qui contrent.',
  },
  contretemps: {
    id: 'contretemps', name: 'Contretemps', group: 'degats', cap: 1.3, unit: '%', color: '#4DB6AC',
    text: (v) => `après une esquive, votre prochain coup d’arme fait ${v} de dégâts`,
    tip: 'Avec l’Agilité et la Feinte.',
  },
  represailles: {
    id: 'represailles', name: 'Représailles', group: 'degats', cap: 1, unit: '%', color: '#6C8FD6',
    text: (v) => `après une parade, votre prochain coup d’arme fait ${v} de dégâts`,
    tip: 'Avec un bouclier ou la Garde.',
  },
  lame_sort: {
    id: 'lame_sort', name: 'Lame-sort', group: 'degats', cap: 1.2, unit: '%', color: '#8E7BE0',
    text: (v) => `après un sort, une technique ou votre spécial, le prochain coup d’arme fait ${v} de dégâts`,
    tip: 'Alternez technique et coup d’arme.',
  },
  resonance: {
    id: 'resonance', name: 'Résonance', group: 'degats', cap: 0.6, unit: '%', color: '#A37BE8',
    text: (v) => `après un coup d’arme qui touche, votre prochain sort ou votre prochaine technique fait ${v} de dégâts`,
    tip: 'L’autre moitié de Lame-sort : chaque geste nourrit le suivant.',
  },
  surcharge: {
    id: 'surcharge', name: 'Surcharge', group: 'degats', cap: 0.8, unit: '%', color: '#E07BC0',
    text: (v) => `${v} de dégâts pour votre spécial de classe`,
    tip: 'Pour les builds qui remplissent vite leur jauge de classe.',
  },
  dechainement: {
    id: 'dechainement', name: 'Déchaînement', group: 'degats', cap: 0.6, unit: '%', color: '#FF6B4A',
    text: (v) => `${v} de dégâts pour votre Furie`,
    tip: 'Avec les bonus de gain de Furie.',
  },
  briseur: {
    id: 'briseur', name: 'Briseur', group: 'degats', cap: 0.7, unit: '%', color: '#C9A15A',
    text: (v) => `${v} de dégâts de posture : la cible perd son tour quand la sienne est brisée`,
    tip: 'Avec la Force et les armes contondantes.',
  },
  point_faible: {
    id: 'point_faible', name: 'Point faible', group: 'degats', cap: 0.9, unit: '%', color: '#E2C044',
    text: (v) => `vos coups critiques ignorent ${v.replace('+', '')} de la réduction de dégâts adverse`,
    tip: 'La réponse aux combattants très protégés.',
  },
  contagion: {
    id: 'contagion', name: 'Contagion', group: 'degats', cap: 0.8, unit: '%', color: '#7FB342',
    text: (v) => `${v} de dégâts pour vos brûlures, poisons et saignements`,
    tip: 'Avec l’Intelligence, qui les renforce aussi.',
  },
  dompteur: {
    id: 'dompteur', name: 'Dompteur', group: 'degats', cap: 0.75, unit: '%', color: '#A9824F',
    text: (v) => `${v} de dégâts pour votre familier`,
    tip: 'Avec un familier entraîné au chenil.',
  },
  dernier_rempart: {
    id: 'dernier_rempart', name: 'Dernier rempart', group: 'survie', cap: 0.35, unit: '%', color: '#7D93B2',
    text: (v) => `${v.replace('+', '−')} de dégâts reçus quand vous êtes sous ${pct(PROPERTY_RULES.rampartBelow)} % de vos PV`,
    tip: 'Pour tenir assez longtemps et retourner le combat.',
  },
  regain: {
    id: 'regain', name: 'Regain', group: 'survie', cap: 0.3, unit: '%', color: '#4CB782',
    text: (v) => `une fois par combat, sous ${pct(PROPERTY_RULES.secondWindBelow)} % de PV, rend ${v.replace('+', '')} de vos PV max`,
    tip: 'S’ajoute au passif Second Souffle.',
  },
  barriere: {
    id: 'barriere', name: 'Barrière', group: 'survie', cap: 0.22, unit: '%', color: '#5AA9D6',
    text: (v) => `vous commencez le combat avec une barrière de ${v.replace('+', '')} de vos PV max`,
    tip: 'Meilleure avec beaucoup de PV. Tant qu’elle tient, votre Posture ne baisse pas.',
  },
  tenacite: {
    id: 'tenacite', name: 'Ténacité', group: 'survie', cap: 0.45, unit: '%', color: '#8D8FA8',
    text: (v) => `${v} de résistance aux contrôles, et autant de dégâts en moins sur les états que vous subissez`,
    tip: 'Contre les étourdissements, pièges, poisons et brûlures.',
  },
  recuperation: {
    id: 'recuperation', name: 'Récupération', group: 'survie', cap: 0.035, unit: '%', color: '#58B368',
    text: (v) => `rend ${v.replace('+', '')} de vos PV max au début de chacun de vos tours`,
    tip: 'Pour les combats longs et la posture Défensive.',
  },
  siphon: {
    id: 'siphon', name: 'Siphon', group: 'survie', cap: 0.55, unit: '%', color: '#9C4F8B',
    text: (v) => `vos brûlures, poisons et saignements vous rendent ${v.replace('+', '')} de leurs dégâts en PV`,
    tip: 'Fait vivre un build d’états.',
  },
  canalisation: {
    id: 'canalisation', name: 'Canalisation', group: 'ressource', cap: 12, unit: 'pts', color: '#4C8BF5',
    text: (v) => `chaque coup d’arme qui touche rend ${v.replace('+', '')} d’énergie ou de mana`,
    tip: 'Paie les techniques en frappant.',
  },
  economie: {
    id: 'economie', name: 'Économie', group: 'ressource', cap: 0.35, unit: '%', color: '#5E9BD1',
    text: (v) => `vos sorts et techniques coûtent ${v.replace('+', '')} de moins`,
    tip: 'Pour lancer plus souvent les techniques les plus chères.',
  },
};

export const PROPERTY_IDS = Object.keys(PROPERTIES) as PropertyId[];

/** Valeur écrite, avec son signe : « +18 % », « +1,5 % », « +0,35 % », « +4 ». Sous 1 %, deux décimales : on n'arrondit pas ce qu'on annonce. */
export function formatPropertyValue(id: PropertyId, value: number): string {
  const def = PROPERTIES[id];
  const n = def.unit === '%' ? value * 100 : value;
  return `+${n.toLocaleString('fr-FR', { maximumFractionDigits: def.unit === '%' && n < 0.995 ? 2 : 1 })}${def.unit === '%' ? ' %' : ''}`;
}

/** Phrase complète : « +18 % de dégâts contre une cible sous 40 % de ses PV ». */
export function describeProperty(id: PropertyId, value: number): string {
  return PROPERTIES[id].text(formatPropertyValue(id, value));
}

/** « Exécution : +18 % de dégâts contre… » */
export function describePropertyFull(id: PropertyId, value: number): string {
  return `${PROPERTIES[id].name} : ${describeProperty(id, value)}`;
}

/** Les propriétés d'une source, dans l'ordre du catalogue. */
export function listProperties(props: PropertyMap | undefined | null): { id: PropertyId; def: PropertyDef; value: number }[] {
  if (!props) return [];
  return PROPERTY_IDS.filter((id) => (props[id] ?? 0) > 0).map((id) => ({ id, def: PROPERTIES[id], value: props[id]! }));
}

/** Ajoute les propriétés d'une source à un total. */
export function addProperties(into: PropertyMap, from: PropertyMap | undefined | null, mult = 1): void {
  if (!from) return;
  for (const id of Object.keys(from) as PropertyId[]) {
    const v = from[id];
    if (v) into[id] = (into[id] ?? 0) + v * mult;
  }
}

/** Valeur active d'une propriété : pièces, ensembles, gemmes et runes, plus l'arme tenue, sous le plafond. */
export function propertyValue(id: PropertyId, gear: PropertyMap, weapon?: PropertyMap | null): number {
  const total = (gear[id] ?? 0) + (weapon?.[id] ?? 0);
  return total > 0 ? Math.min(PROPERTIES[id].cap, total) : 0;
}
