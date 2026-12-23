import { getBruteCombatClass } from './balance';
import { pointLines } from './points';
import { Brute, BruteStats, BuildClassId } from './types';

export type TalentTier = 1 | 2 | 3 | 4 | 5;

export const TALENT_TIER_LEVELS: Record<TalentTier, number> = {
  1: 1,
  2: 10,
  3: 22,
  4: 38,
  5: 55,
};

export const TALENT_TIERS: TalentTier[] = [1, 2, 3, 4, 5];

export interface TalentNodeDef {
  id: string;
  classId: BuildClassId;
  branchIndex: 0 | 1;
  tier: TalentTier;
  name: string;
  effectLabel: string;
  description: string;
  statBonuses?: Partial<BruteStats>;
  meleeDmgMult?: number;
  rangedDmgMult?: number;
  spellDmgMult?: number;
  critBonus?: number;
  critDamageBonus?: number;
  dodgeBonus?: number;
  blockBonus?: number;
  counterBonus?: number;
  damageReduction?: number;
  lifestealRatio?: number;
  reflectRatio?: number;
  postureBonus?: number;
  startingRage?: number;
  rageGainBonus?: number;
  guardBreakBonus?: number;
  spellResist?: number;
  rangedArmorPierce?: number;
  startingClassCharges?: number;
  startingGuard?: boolean;
  startingManaShieldRatio?: number;
  startingVenomTurns?: number;
  startingHunterMarks?: number;
  lowHpDmgBonus?: number;
  dotDamageMult?: number;
}

export interface TalentBranchDef {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
}

export interface ClassTalentTreeDef {
  classId: BuildClassId;
  branches: [TalentBranchDef, TalentBranchDef];
  nodes: TalentNodeDef[];
}

const RAW_TREES: Record<BuildClassId, Omit<ClassTalentTreeDef, 'nodes'> & { nodes: Omit<TalentNodeDef, 'effectLabel'>[] }> = {
  gladiateur: {
    classId: 'gladiateur',
    branches: [
      {
        id: 'bastion',
        name: 'Bastion Impérial',
        subtitle: 'Parade, épines et résistance absolue',
        accentColor: '#F59E0B',
      },
      {
        id: 'duelliste',
        name: 'Duelliste d’Arène',
        subtitle: 'Ripostes éclair, précision et brise-garde',
        accentColor: '#E11D48',
      },
    ],
    nodes: [
      {
        id: 'glad_b1',
        classId: 'gladiateur',
        branchIndex: 0,
        tier: 1,
        name: 'Peau de Bronze',
        description: 'Renforce immédiatement votre garde et votre endurance.',
        statBonuses: { hp: 24 },
        blockBonus: 0.05,
        postureBonus: 10,
      },
      {
        id: 'glad_d1',
        classId: 'gladiateur',
        branchIndex: 1,
        tier: 1,
        name: 'Estocade Vive',
        description: 'Accélère vos enchaînements et vos contre-attaques.',
        statBonuses: { strength: 2, speed: 2 },
        counterBonus: 0.04,
      },
      {
        id: 'glad_b2',
        classId: 'gladiateur',
        branchIndex: 0,
        tier: 2,
        name: 'Bouclier d’Épines',
        description: 'Chaque assaut adverse se brise sur votre pavois.',
        statBonuses: { hp: 26 },
        reflectRatio: 0.06,
        damageReduction: 0.03,
      },
      {
        id: 'glad_d2',
        classId: 'gladiateur',
        branchIndex: 1,
        tier: 2,
        name: 'Fente Critique',
        description: 'Ouvre des brèches dans les armures lourdes.',
        critBonus: 0.04,
        meleeDmgMult: 0.06,
        guardBreakBonus: 0.1,
      },
      {
        id: 'glad_b3',
        classId: 'gladiateur',
        branchIndex: 0,
        tier: 3,
        name: 'Rempart Anti-Magie',
        description: 'Dévie les projectiles arcaniques avec votre bouclier.',
        statBonuses: { hp: 34 },
        spellResist: 0.08,
        postureBonus: 14,
      },
      {
        id: 'glad_d3',
        classId: 'gladiateur',
        branchIndex: 1,
        tier: 3,
        name: 'Maître de la Riposte',
        description: 'Transforme chaque parade en contre mortel.',
        statBonuses: { agility: 4 },
        counterBonus: 0.07,
        critDamageBonus: 0.12,
      },
      {
        id: 'glad_b4',
        classId: 'gladiateur',
        branchIndex: 0,
        tier: 4,
        name: 'Forteresse Vivante',
        description: 'Vous rend quasiment inébranlable sur le sable.',
        statBonuses: { hp: 50 },
        damageReduction: 0.04,
        blockBonus: 0.05,
      },
      {
        id: 'glad_d4',
        classId: 'gladiateur',
        branchIndex: 1,
        tier: 4,
        name: 'Sang du Champion',
        description: 'La ferveur du public nourrit vos coups décisifs.',
        statBonuses: { strength: 5 },
        lifestealRatio: 0.05,
        startingRage: 14,
      },
      {
        id: 'glad_b5',
        classId: 'gladiateur',
        branchIndex: 0,
        tier: 5,
        name: 'Garde Prétorienne',
        description: 'Démarre chaque combat en posture de fer prête à charger.',
        statBonuses: { hp: 90 },
        startingGuard: true,
        startingClassCharges: 1,
      },
      {
        id: 'glad_d5',
        classId: 'gladiateur',
        branchIndex: 1,
        tier: 5,
        name: 'Fureur du Colisée',
        description: 'Transforme le Gladiateur en bourreau impitoyable.',
        meleeDmgMult: 0.1,
        critBonus: 0.06,
        startingClassCharges: 1,
      },
    ],
  },

  berserker: {
    classId: 'berserker',
    branches: [
      {
        id: 'sanguinaire',
        name: 'Colosse Sanguinaire',
        subtitle: 'Vol de vie, rage explosive et survie sous 50 % PV',
        accentColor: '#EF4444',
      },
      {
        id: 'destructeur',
        name: 'Destructeur',
        subtitle: 'Brise-garde massif, saignements et coups écrasants',
        accentColor: '#F97316',
      },
    ],
    nodes: [
      {
        id: 'berk_s1',
        classId: 'berserker',
        branchIndex: 0,
        tier: 1,
        name: 'Soif Vitale',
        description: 'Chaque entaille vous régénère dans la mêlée.',
        statBonuses: { hp: 14 },
        lifestealRatio: 0.04,
        startingRage: 8,
      },
      {
        id: 'berk_d1',
        classId: 'berserker',
        branchIndex: 1,
        tier: 1,
        name: 'Brise-Bouclier',
        description: 'Fend les défenses et fait voler la posture ennemie.',
        statBonuses: { strength: 3 },
        guardBreakBonus: 0.12,
      },
      {
        id: 'berk_s2',
        classId: 'berserker',
        branchIndex: 0,
        tier: 2,
        name: 'Rage Déchaînée',
        description: 'Plus vous êtes blessé, plus vous frappez fort.',
        statBonuses: { hp: 24 },
        rageGainBonus: 0.15,
        lowHpDmgBonus: 0.08,
      },
      {
        id: 'berk_d2',
        classId: 'berserker',
        branchIndex: 1,
        tier: 2,
        name: 'Lame Saignante',
        description: 'Amplifie gravement vos hémorragies et brûlures.',
        meleeDmgMult: 0.06,
        dotDamageMult: 0.2,
      },
      {
        id: 'berk_s3',
        classId: 'berserker',
        branchIndex: 0,
        tier: 3,
        name: 'Cœur Indomptable',
        description: 'Encaisse la magie et reste debout dans la tempête.',
        statBonuses: { hp: 42 },
        lifestealRatio: 0.05,
        spellResist: 0.06,
      },
      {
        id: 'berk_d3',
        classId: 'berserker',
        branchIndex: 1,
        tier: 3,
        name: 'Impact Sismique',
        description: 'Vos frappes critiques écrasent tout sur leur passage.',
        statBonuses: { strength: 5 },
        critBonus: 0.05,
        critDamageBonus: 0.14,
      },
      {
        id: 'berk_s4',
        classId: 'berserker',
        branchIndex: 0,
        tier: 4,
        name: 'Bain de Sang',
        description: 'Renverse les duels désespérés en un éclair.',
        statBonuses: { hp: 48 },
        lifestealRatio: 0.06,
        lowHpDmgBonus: 0.12,
      },
      {
        id: 'berk_d4',
        classId: 'berserker',
        branchIndex: 1,
        tier: 4,
        name: 'Cataclysme',
        description: 'Aucune posture ne résiste à votre assaut.',
        statBonuses: { strength: 8 },
        meleeDmgMult: 0.1,
        guardBreakBonus: 0.15,
      },
      {
        id: 'berk_s5',
        classId: 'berserker',
        branchIndex: 0,
        tier: 5,
        name: 'Avatar de Frénésie',
        description: 'Entre directement en transe sanguinaire dès le Tour 1.',
        statBonuses: { hp: 45 },
        startingClassCharges: 2,
        startingRage: 15,
      },
      {
        id: 'berk_d5',
        classId: 'berserker',
        branchIndex: 1,
        tier: 5,
        name: 'Bourreau des Titans',
        description: 'Puissance de frappe ultime du seigneur de guerre.',
        meleeDmgMult: 0.12,
        critBonus: 0.08,
        startingClassCharges: 1,
      },
    ],
  },

  archer: {
    classId: 'archer',
    branches: [
      {
        id: 'tireur',
        name: 'Tireur d’Élite',
        subtitle: 'Tirs perforants, critiques mortels et marques',
        accentColor: '#10B981',
      },
      {
        id: 'trappeur',
        name: 'Trappeur Sylvestre',
        subtitle: 'Esquive acrobatique, rapidité et venin',
        accentColor: '#06B6D4',
      },
    ],
    nodes: [
      {
        id: 'arch_t1',
        classId: 'archer',
        branchIndex: 0,
        tier: 1,
        name: 'Œil Perçant',
        description: 'Trouve le défaut de chaque bouclier adverse.',
        statBonuses: { agility: 3 },
        critBonus: 0.06,
        rangedArmorPierce: 0.1,
      },
      {
        id: 'arch_s1',
        classId: 'archer',
        branchIndex: 1,
        tier: 1,
        name: 'Pas du Vent',
        description: 'Glisse hors de portée des frappes de mêlée.',
        statBonuses: { speed: 2, hp: 12 },
        dodgeBonus: 0.04,
      },
      {
        id: 'arch_t2',
        classId: 'archer',
        branchIndex: 0,
        tier: 2,
        name: 'Pointes Barbelées',
        description: 'Chaque flèche critique inflige des blessures profondes.',
        rangedDmgMult: 0.07,
        critDamageBonus: 0.1,
      },
      {
        id: 'arch_s2',
        classId: 'archer',
        branchIndex: 1,
        tier: 2,
        name: 'Flèches Empoisonnées',
        description: 'Submerge la cible sous le poison et le saignement.',
        statBonuses: { agility: 3 },
        dotDamageMult: 0.2,
        dodgeBonus: 0.04,
      },
      {
        id: 'arch_t3',
        classId: 'archer',
        branchIndex: 0,
        tier: 3,
        name: 'Tir Chirurgical',
        description: 'Traverse presque totalement les défenses adverses.',
        statBonuses: { agility: 6, hp: 16 },
        rangedArmorPierce: 0.14,
        critBonus: 0.07,
      },
      {
        id: 'arch_s3',
        classId: 'archer',
        branchIndex: 1,
        tier: 3,
        name: 'Réflexes de Lynx',
        description: 'Décoche une riposte instantanée en pleine esquive.',
        statBonuses: { speed: 4, hp: 28 },
        counterBonus: 0.06,
      },
      {
        id: 'arch_t4',
        classId: 'archer',
        branchIndex: 0,
        tier: 4,
        name: 'Arc des Cimes',
        description: 'Fait pleuvoir des tirs d’une puissance létale.',
        statBonuses: { agility: 6 },
        rangedDmgMult: 0.09,
        critDamageBonus: 0.12,
      },
      {
        id: 'arch_s4',
        classId: 'archer',
        branchIndex: 1,
        tier: 4,
        name: 'Ombre de la Forêt',
        description: 'Intouchable et endurant sur les longs duels.',
        statBonuses: { speed: 5 },
        dodgeBonus: 0.05,
        lifestealRatio: 0.05,
      },
      {
        id: 'arch_t5',
        classId: 'archer',
        branchIndex: 0,
        tier: 5,
        name: 'Marque du Prédateur',
        description: 'Verrouille votre proie avant même la première flèche.',
        startingHunterMarks: 1,
        rangedDmgMult: 0.1,
        critBonus: 0.05,
      },
      {
        id: 'arch_s5',
        classId: 'archer',
        branchIndex: 1,
        tier: 5,
        name: 'Tempête Sylvestre',
        description: 'Empoisonne vos flèches dès le départ et esquive tout.',
        statBonuses: { hp: 40 },
        startingVenomTurns: 2,
        startingClassCharges: 1,
        dodgeBonus: 0.06,
      },
    ],
  },

  arcaniste: {
    classId: 'arcaniste',
    branches: [
      {
        id: 'pyromancien',
        name: 'Pyromancien',
        subtitle: 'Explosion de sorts, brûlures et furie arcanique',
        accentColor: '#F97316',
      },
      {
        id: 'chronomancien',
        name: 'Chronomancien',
        subtitle: 'Barrière de Mana, résistance et contrôle du tempo',
        accentColor: '#A855F7',
      },
    ],
    nodes: [
      {
        id: 'arc_p1',
        classId: 'arcaniste',
        branchIndex: 0,
        tier: 1,
        name: 'Étincelle Vive',
        description: 'Amplifie vos flammes et accélère votre Furie.',
        statBonuses: { speed: 2 },
        spellDmgMult: 0.1,
        startingRage: 15,
      },
      {
        id: 'arc_c1',
        classId: 'arcaniste',
        branchIndex: 1,
        tier: 1,
        name: 'Voile Astral',
        description: 'Vous enveloppe d’un bouclier arcanique dès le Tour 1.',
        statBonuses: { hp: 18 },
        startingManaShieldRatio: 0.08,
        spellResist: 0.05,
      },
      {
        id: 'arc_p2',
        classId: 'arcaniste',
        branchIndex: 0,
        tier: 2,
        name: 'Brasier Persistant',
        description: 'Vos brûlures consument l’adversaire tour après tour.',
        critBonus: 0.06,
        dotDamageMult: 0.3,
      },
      {
        id: 'arc_c2',
        classId: 'arcaniste',
        branchIndex: 1,
        tier: 2,
        name: 'Distorsion Temporelle',
        description: 'Plie le temps pour esquiver les assauts ennemis.',
        statBonuses: { speed: 4 },
        dodgeBonus: 0.04,
        postureBonus: 10,
      },
      {
        id: 'arc_p3',
        classId: 'arcaniste',
        branchIndex: 0,
        tier: 3,
        name: 'Supernova',
        description: 'Vos météores et boules de feu deviennent cataclysmiques.',
        spellDmgMult: 0.13,
        critDamageBonus: 0.14,
        startingRage: 20,
      },
      {
        id: 'arc_c3',
        classId: 'arcaniste',
        branchIndex: 1,
        tier: 3,
        name: 'Égide du Savoir',
        description: 'Convertit l’énergie des arcanes en vitalité pure.',
        statBonuses: { hp: 36 },
        damageReduction: 0.04,
        lifestealRatio: 0.06,
      },
      {
        id: 'arc_p4',
        classId: 'arcaniste',
        branchIndex: 0,
        tier: 4,
        name: 'Cœur Solaire',
        description: 'Enchaîne les incantations et les Furies sans relâche.',
        statBonuses: { speed: 6 },
        spellDmgMult: 0.09,
        rageGainBonus: 0.16,
      },
      {
        id: 'arc_c4',
        classId: 'arcaniste',
        branchIndex: 1,
        tier: 4,
        name: 'Paradoxe Astral',
        description: 'Renvoie la force des coups reçus contre l’attaquant.',
        statBonuses: { hp: 46 },
        spellResist: 0.08,
        reflectRatio: 0.06,
      },
      {
        id: 'arc_p5',
        classId: 'arcaniste',
        branchIndex: 0,
        tier: 5,
        name: 'Cataclysme Cosmique',
        description: 'Charge votre Surcharge Cosmique presque instantanément.',
        startingClassCharges: 1,
        spellDmgMult: 0.16,
        critBonus: 0.06,
      },
      {
        id: 'arc_c5',
        classId: 'arcaniste',
        branchIndex: 1,
        tier: 5,
        name: 'Maître du Temps',
        description: 'Une forteresse arcanique presque impossible à percer.',
        statBonuses: { hp: 45 },
        startingManaShieldRatio: 0.12,
        startingClassCharges: 1,
      },
    ],
  },

  assassin: {
    classId: 'assassin',
    branches: [
      {
        id: 'vipere',
        name: 'Lame de la Vipère',
        subtitle: 'Venin mortel, saignement et critiques dévastateurs',
        accentColor: '#84CC16',
      },
      {
        id: 'fantome',
        name: 'Fantôme d’Éclipse',
        subtitle: 'Esquive extrême, tempo et Points d’Ombre rapides',
        accentColor: '#38BDF8',
      },
    ],
    nodes: [
      {
        id: 'ass_v1',
        classId: 'assassin',
        branchIndex: 0,
        tier: 1,
        name: 'Lames Enduites',
        description: 'Vos armes empoisonnent la cible dès le début du combat.',
        statBonuses: { agility: 2 },
        startingVenomTurns: 2,
        dotDamageMult: 0.15,
      },
      {
        id: 'ass_f1',
        classId: 'assassin',
        branchIndex: 1,
        tier: 1,
        name: 'Pas Fantôme',
        description: 'Frappe dans l’angle mort avant que l’ennemi ne réagisse.',
        statBonuses: { speed: 3 },
        dodgeBonus: 0.05,
        critBonus: 0.06,
      },
      {
        id: 'ass_v2',
        classId: 'assassin',
        branchIndex: 0,
        tier: 2,
        name: 'Venin Corrosif',
        description: 'Vos poisons rongent les armures et amplifient vos crits.',
        meleeDmgMult: 0.06,
        critDamageBonus: 0.12,
        dotDamageMult: 0.2,
      },
      {
        id: 'ass_f2',
        classId: 'assassin',
        branchIndex: 1,
        tier: 2,
        name: 'Danse des Lames',
        description: 'Chaque esquive ouvre une contre-entaille éclair.',
        statBonuses: { agility: 4 },
        counterBonus: 0.06,
        dodgeBonus: 0.04,
      },
      {
        id: 'ass_v3',
        classId: 'assassin',
        branchIndex: 0,
        tier: 3,
        name: 'Sang Noir',
        description: 'Draine la force vitale des cibles empoisonnées.',
        statBonuses: { hp: 30 },
        lifestealRatio: 0.06,
        critBonus: 0.05,
      },
      {
        id: 'ass_f3',
        classId: 'assassin',
        branchIndex: 1,
        tier: 3,
        name: 'Mirage Nocturne',
        description: 'Disparaît dans les ombres face aux sorts adverses.',
        statBonuses: { speed: 5 },
        dodgeBonus: 0.05,
        spellResist: 0.08,
      },
      {
        id: 'ass_v4',
        classId: 'assassin',
        branchIndex: 0,
        tier: 4,
        name: 'Coup de Grâce',
        description: 'Perce les gardes pour porter des coups mortels.',
        statBonuses: { agility: 6 },
        critDamageBonus: 0.16,
        guardBreakBonus: 0.1,
      },
      {
        id: 'ass_f4',
        classId: 'assassin',
        branchIndex: 1,
        tier: 4,
        name: 'Vitesse d’Éclipse',
        description: 'Déchaîne une tempête de coups critiques.',
        statBonuses: { speed: 6 },
        meleeDmgMult: 0.08,
        startingRage: 14,
      },
      {
        id: 'ass_v5',
        classId: 'assassin',
        branchIndex: 0,
        tier: 5,
        name: 'Seigneur des Poisons',
        description: 'Transforme chaque attaque en condamnation fatale.',
        startingVenomTurns: 3,
        startingClassCharges: 1,
        dotDamageMult: 0.25,
      },
      {
        id: 'ass_f5',
        classId: 'assassin',
        branchIndex: 1,
        tier: 5,
        name: 'Spectre Suprême',
        description: 'Prêt à déclencher Éviscération Fantôme dès le Tour 1.',
        statBonuses: { hp: 38 },
        startingClassCharges: 1,
        critBonus: 0.06,
        dodgeBonus: 0.05,
      },
    ],
  },
};

/** Remise au prix de la règle des points (voir points.ts) des bonus écrits avant elle. */
const TALENT_PRICE: Partial<Record<keyof TalentNodeDef, number>> = {
  damageReduction: 1.3,
  blockBonus: 1.8,
  counterBonus: 1.8,
  critBonus: 1.8,
  critDamageBonus: 1.4,
  dodgeBonus: 1.6,
  lifestealRatio: 1.6,
  reflectRatio: 1.3,
  spellDmgMult: 1.3,
};
const CHARGE_LABEL: Record<BuildClassId, string> = {
  gladiateur: 'Bastion',
  berserker: 'Frénésie',
  archer: 'Marque',
  arcaniste: 'Orbe',
  assassin: 'Ombre',
};
const pc = (v: number) => `${Math.round(v * 100)} %`;

/** Ce qu'un talent apporte, écrit depuis ses valeurs. */
function describeTalent(n: Omit<TalentNodeDef, 'effectLabel'>): string {
  const out: string[] = [];
  if (n.startingGuard) out.push('Débute en Garde');
  if (n.startingClassCharges) out.push(`+${n.startingClassCharges} ${CHARGE_LABEL[n.classId]} au départ`);
  if (n.startingHunterMarks) out.push(`pose ${n.startingHunterMarks} Marque${n.startingHunterMarks > 1 ? 's' : ''} au premier tour`);
  if (n.startingVenomTurns) out.push(`lames empoisonnées ${n.startingVenomTurns} tours`);
  if (n.startingManaShieldRatio) out.push(`barrière de ${pc(n.startingManaShieldRatio)} des PV au départ`);
  const s = n.statBonuses ?? {};
  if (s.hp) out.push(`+${s.hp} PV`);
  if (s.strength) out.push(`+${s.strength} Force`);
  if (s.agility) out.push(`+${s.agility} Agilité`);
  if (s.speed) out.push(`+${s.speed} Rapidité`);
  if (s.intelligence) out.push(`+${s.intelligence} Intelligence`);
  if (n.meleeDmgMult) out.push(`+${pc(n.meleeDmgMult)} de dégâts en mêlée`);
  if (n.rangedDmgMult) out.push(`+${pc(n.rangedDmgMult)} de dégâts à distance`);
  if (n.dotDamageMult) out.push(`+${pc(n.dotDamageMult)} de dégâts pour brûlures, poisons et saignements`);
  if (n.lowHpDmgBonus) out.push(`+${pc(n.lowHpDmgBonus)} de dégâts sous 50 % de ses PV`);
  out.push(...pointLines({ ...n, spellBoost: n.spellDmgMult }));
  if (n.guardBreakBonus) out.push(`+${pc(n.guardBreakBonus)} Brise-Garde`);
  if (n.rangedArmorPierce) out.push(`perce ${pc(n.rangedArmorPierce)} des parades au tir`);
  if (n.spellResist) out.push(`${pc(n.spellResist)} de dégâts de sorts en moins`);
  if (n.postureBonus) out.push(`+${n.postureBonus} Posture`);
  if (n.startingRage) out.push(`+${n.startingRage} Furie au départ`);
  if (n.rageGainBonus) out.push(`+${pc(n.rageGainBonus)} gain de Furie`);
  const t = out.join(' · ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function readyTalent(raw: Omit<TalentNodeDef, 'effectLabel'>): TalentNodeDef {
  const n: Omit<TalentNodeDef, 'effectLabel'> & Record<string, unknown> = { ...raw };
  for (const [k, m] of Object.entries(TALENT_PRICE)) {
    const v = n[k];
    if (typeof v === 'number' && v) n[k] = Math.round(v * m * 100) / 100;
  }
  return { ...n, effectLabel: describeTalent(n) };
}

export const CLASS_TALENT_TREES: Record<BuildClassId, ClassTalentTreeDef> = Object.fromEntries(
  Object.values(RAW_TREES).map((t) => [t.classId, { ...t, nodes: t.nodes.map(readyTalent) }])
) as Record<BuildClassId, ClassTalentTreeDef>;

export interface AggregatedTalentBonuses {
  statBonuses: BruteStats;
  meleeDmgMult: number;
  rangedDmgMult: number;
  spellDmgMult: number;
  critBonus: number;
  critDamageBonus: number;
  dodgeBonus: number;
  blockBonus: number;
  counterBonus: number;
  damageReduction: number;
  lifestealRatio: number;
  reflectRatio: number;
  postureBonus: number;
  startingRage: number;
  rageGainBonus: number;
  guardBreakBonus: number;
  spellResist: number;
  rangedArmorPierce: number;
  startingClassCharges: number;
  startingGuard: boolean;
  startingManaShieldRatio: number;
  startingVenomTurns: number;
  startingHunterMarks: number;
  lowHpDmgBonus: number;
  dotDamageMult: number;
  selectedCount: number;
  ipBonus: number;
  dominantBranchName: string | null;
  dominantBranchColor: string | null;
}

export function getClassTalentTree(classId: BuildClassId): ClassTalentTreeDef {
  return CLASS_TALENT_TREES[classId] ?? CLASS_TALENT_TREES.gladiateur;
}

export function getUnlockedTalentTiers(level: number): TalentTier[] {
  return TALENT_TIERS.filter((tier) => level >= TALENT_TIER_LEVELS[tier]);
}

/** Talents possédés : la liste acquise à la montée de niveau, ou l'ancien choix par palier. */
export function getOwnedTalentIds(brute: Pick<Brute, 'talents' | 'selectedTalents'>): string[] {
  if (brute.talents) return brute.talents;
  return Object.values(brute.selectedTalents ?? {}).filter(Boolean) as string[];
}

/**
 * Talents que la montée de niveau peut proposer : les deux voies du plus ancien palier atteint
 * où aucun talent n'a encore été pris (un talent par palier).
 */
export function getAvailableTalents(brute: Brute, level = brute.level): TalentNodeDef[] {
  const tree = getClassTalentTree(getBruteCombatClass(brute).id);
  const owned = new Set(getOwnedTalentIds(brute));
  const takenTiers = new Set(tree.nodes.filter((n) => owned.has(n.id)).map((n) => n.tier));
  const open = TALENT_TIERS.filter((tier) => level >= TALENT_TIER_LEVELS[tier] && !takenTiers.has(tier));
  if (open.length === 0) return [];
  return tree.nodes.filter((n) => n.tier === open[0]);
}

/** Prix pour échanger un talent contre l'autre du même palier. */
export function getTalentSwapCost(brute: Pick<Brute, 'level'>): number {
  return 60 + brute.level * 10;
}

/** Échange le talent pris à ce palier contre l'autre voie. Un palier encore vide se prend à la montée de niveau. */
export function swapTalent(brute: Brute, nodeId: string): Brute | null {
  const tree = getClassTalentTree(getBruteCombatClass(brute).id);
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return null;
  const owned = getOwnedTalentIds(brute);
  const current = tree.nodes.find((n) => n.tier === node.tier && owned.includes(n.id));
  const cost = getTalentSwapCost(brute);
  if (!current || current.id === node.id || brute.gold < cost) return null;
  return {
    ...brute,
    gold: brute.gold - cost,
    talents: owned.map((id) => (id === current.id ? node.id : id)),
    selectedTalents: undefined,
  };
}

export function computeTalentBonuses(brute: Brute): AggregatedTalentBonuses {
  const res: AggregatedTalentBonuses = {
    statBonuses: { hp: 0, strength: 0, agility: 0, speed: 0, intelligence: 0 },
    meleeDmgMult: 0,
    rangedDmgMult: 0,
    spellDmgMult: 0,
    critBonus: 0,
    critDamageBonus: 0,
    dodgeBonus: 0,
    blockBonus: 0,
    counterBonus: 0,
    damageReduction: 0,
    lifestealRatio: 0,
    reflectRatio: 0,
    postureBonus: 0,
    startingRage: 0,
    rageGainBonus: 0,
    guardBreakBonus: 0,
    spellResist: 0,
    rangedArmorPierce: 0,
    startingClassCharges: 0,
    startingGuard: false,
    startingManaShieldRatio: 0,
    startingVenomTurns: 0,
    startingHunterMarks: 0,
    lowHpDmgBonus: 0,
    dotDamageMult: 0,
    selectedCount: 0,
    ipBonus: 0,
    dominantBranchName: null,
    dominantBranchColor: null,
  };

  const owned = getOwnedTalentIds(brute);
  if (owned.length === 0) return res;

  const cls = getBruteCombatClass(brute);
  const tree = getClassTalentTree(cls.id);
  let branch0Count = 0;
  let branch1Count = 0;

  for (const nodeId of owned) {
    const node = tree.nodes.find((n) => n.id === nodeId);
    if (!node || brute.level < TALENT_TIER_LEVELS[node.tier]) continue;

    res.selectedCount += 1;
    res.ipBonus += 22;
    if (node.branchIndex === 0) branch0Count += 1;
    else branch1Count += 1;

    if (node.statBonuses) {
      res.statBonuses.hp += node.statBonuses.hp ?? 0;
      res.statBonuses.strength += node.statBonuses.strength ?? 0;
      res.statBonuses.agility += node.statBonuses.agility ?? 0;
      res.statBonuses.speed += node.statBonuses.speed ?? 0;
      res.statBonuses.intelligence += node.statBonuses.intelligence ?? 0;
    }
    res.meleeDmgMult += node.meleeDmgMult ?? 0;
    res.rangedDmgMult += node.rangedDmgMult ?? 0;
    res.spellDmgMult += node.spellDmgMult ?? 0;
    res.critBonus += node.critBonus ?? 0;
    res.critDamageBonus += node.critDamageBonus ?? 0;
    res.dodgeBonus += node.dodgeBonus ?? 0;
    res.blockBonus += node.blockBonus ?? 0;
    res.counterBonus += node.counterBonus ?? 0;
    res.damageReduction += node.damageReduction ?? 0;
    res.lifestealRatio += node.lifestealRatio ?? 0;
    res.reflectRatio += node.reflectRatio ?? 0;
    res.postureBonus += node.postureBonus ?? 0;
    res.startingRage += node.startingRage ?? 0;
    res.rageGainBonus += node.rageGainBonus ?? 0;
    res.guardBreakBonus += node.guardBreakBonus ?? 0;
    res.spellResist += node.spellResist ?? 0;
    res.rangedArmorPierce += node.rangedArmorPierce ?? 0;
    res.startingClassCharges += node.startingClassCharges ?? 0;
    if (node.startingGuard) res.startingGuard = true;
    res.startingManaShieldRatio += node.startingManaShieldRatio ?? 0;
    res.startingVenomTurns += node.startingVenomTurns ?? 0;
    res.startingHunterMarks += node.startingHunterMarks ?? 0;
    res.lowHpDmgBonus += node.lowHpDmgBonus ?? 0;
    res.dotDamageMult += node.dotDamageMult ?? 0;
  }
  // Les valeurs entières restent entières.
  for (const key of ['hp', 'strength', 'agility', 'speed'] as const) res.statBonuses[key] = Math.round(res.statBonuses[key]);
  res.postureBonus = Math.round(res.postureBonus);
  res.startingRage = Math.round(res.startingRage);
  res.startingClassCharges = Math.round(res.startingClassCharges);
  res.startingVenomTurns = Math.round(res.startingVenomTurns);
  res.startingHunterMarks = Math.round(res.startingHunterMarks);

  if (res.selectedCount > 0) {
    if (branch0Count > branch1Count) {
      res.dominantBranchName = tree.branches[0].name;
      res.dominantBranchColor = tree.branches[0].accentColor;
    } else if (branch1Count > branch0Count) {
      res.dominantBranchName = tree.branches[1].name;
      res.dominantBranchColor = tree.branches[1].accentColor;
    } else {
      res.dominantBranchName = `${cls.name} Hybride`;
      res.dominantBranchColor = cls.accentColor;
    }
  }

  return res;
}

export function pickRivalTalents(
  classId: BuildClassId,
  level: number,
  rng: () => number
): Partial<Record<TalentTier, string>> {
  const tree = getClassTalentTree(classId);
  const preferredBranch: 0 | 1 = rng() < 0.5 ? 0 : 1;
  const result: Partial<Record<TalentTier, string>> = {};
  for (const tier of getUnlockedTalentTiers(level)) {
    const branchPick: 0 | 1 = rng() < 0.8 ? preferredBranch : preferredBranch === 0 ? 1 : 0;
    const node = tree.nodes.find((n) => n.tier === tier && n.branchIndex === branchPick);
    if (node) result[tier] = node.id;
  }
  return result;
}

/** Retrouve un talent (et sa voie) par son identifiant. */
export function findTalentNode(id: string): { node: TalentNodeDef; branch: TalentBranchDef } | null {
  for (const tree of Object.values(CLASS_TALENT_TREES)) {
    const node = tree.nodes.find((n) => n.id === id);
    if (node) return { node, branch: tree.branches[node.branchIndex] };
  }
  return null;
}
