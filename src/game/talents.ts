import { getBruteCombatClass } from './balance';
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

export const CLASS_TALENT_TREES: Record<BuildClassId, ClassTalentTreeDef> = {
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
        effectLabel: '+24 PV · +5 % Parade · +10 Posture',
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
        effectLabel: '+2 Force · +2 Rapidité · +4 % Contre',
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
        effectLabel: '+26 PV · +6 % Renvoi · -3 % dégâts subis',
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
        effectLabel: '+4 % Crit · +6 % Dég. Mêlée · +10 % Brise-Garde',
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
        effectLabel: '+34 PV · +8 % Résist. Sorts · +14 Posture',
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
        effectLabel: '+4 Agilité · +7 % Contre · +12 % Dég. Crit',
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
        effectLabel: '+50 PV · -4 % dégâts subis · +5 % Parade',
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
        effectLabel: '+5 Force · +5 % Vol de vie · +14 Furie initiale',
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
        effectLabel: 'Débute en Garde · +1 Bastion · +90 PV',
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
        effectLabel: '+10 % Dég. Mêlée · +6 % Crit · +1 Bastion',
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
        effectLabel: '+14 PV · +4 % Vol de vie · +8 Furie initiale',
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
        effectLabel: '+3 Force · +12 % Brise-Garde',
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
        effectLabel: '+24 PV · +15 % gain Furie · +8 % dég. sous 50 % PV',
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
        effectLabel: '+6 % Dég. Mêlée · +20 % Dég. Saignement/DoT',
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
        effectLabel: '+42 PV · +5 % Vol de vie · +6 % Résist. Sorts',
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
        effectLabel: '+5 Force · +5 % Crit · +14 % Dég. Crit',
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
        effectLabel: '+48 PV · +6 % Vol de vie · +12 % dég. sous 50 % PV',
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
        effectLabel: '+8 Force · +10 % Dég. Mêlée · +15 % Brise-Garde',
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
        effectLabel: 'Débute avec +2 Frénésie · +15 Furie · +45 PV',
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
        effectLabel: '+12 % Dég. Mêlée · +8 % Crit · +1 Frénésie',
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
        effectLabel: '+3 Agilité · +6 % Crit · +10 % Perce-Parade',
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
        effectLabel: '+2 Rapidité · +4 % Esquive · +12 PV',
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
        effectLabel: '+7 % Dég. Distance · +10 % Dég. Crit',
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
        effectLabel: '+3 Agilité · +20 % Dég. DoT · +4 % Esquive',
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
        effectLabel: '+6 Agilité · +14 % Perce-Parade · +7 % Crit · +16 PV',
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
        effectLabel: '+4 Rapidité · +6 % Contre · +28 PV',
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
        effectLabel: '+6 Agilité · +9 % Dég. Distance · +12 % Dég. Crit',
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
        effectLabel: '+5 Rapidité · +5 % Esquive · +5 % Vol de vie',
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
        effectLabel: 'Pose +1 Marque T1 · +10 % Dég. Distance · +5 % Crit',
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
        effectLabel: 'Venin 2 tours T1 · +6 % Esquive · +1 Marque · +40 PV',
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
        effectLabel: '+2 Rapidité · +10 % Puiss. Sorts · +15 Furie',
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
        effectLabel: '+18 PV · Barrière de Mana 8 % PV · +5 % Résist. Sorts',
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
        effectLabel: '+6 % Crit · +30 % Dég. Brûlure/DoT',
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
        effectLabel: '+4 Rapidité · +4 % Esquive · +10 Posture',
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
        effectLabel: '+13 % Puiss. Sorts · +14 % Dég. Crit · +20 Furie',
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
        effectLabel: '+36 PV · -4 % dégâts subis · +6 % Vol de vie',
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
        effectLabel: '+6 Rapidité · +9 % Puiss. Sorts · +16 % gain Furie',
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
        effectLabel: '+46 PV · +8 % Résist. Sorts · +6 % Renvoi',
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
        effectLabel: '+1 Orbe T1 · +16 % Puiss. Sorts · +6 % Crit',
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
        effectLabel: 'Barrière +12 % PV · +1 Orbe T1 · +45 PV',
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
        effectLabel: 'Venin 2 tours T1 · +2 Agilité · +15 % Dég. DoT',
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
        effectLabel: '+3 Rapidité · +5 % Esquive · +6 % Crit',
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
        effectLabel: '+6 % Dég. Mêlée · +12 % Dég. Crit · +20 % DoT',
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
        effectLabel: '+4 Agilité · +6 % Contre · +4 % Esquive',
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
        effectLabel: '+30 PV · +6 % Vol de vie · +5 % Crit',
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
        effectLabel: '+5 Rapidité · +5 % Esquive · +8 % Résist. Sorts',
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
        effectLabel: '+6 Agilité · +16 % Dég. Crit · +10 % Brise-Garde',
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
        effectLabel: '+6 Rapidité · +8 % Dég. Mêlée · +14 Furie',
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
        effectLabel: 'Venin +3 tours T1 · +1 Ombre · +25 % Dég. DoT',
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
        effectLabel: '+1 Ombre T1 · +6 % Crit · +5 % Esquive · +38 PV',
        description: 'Prêt à déclencher Éviscération Fantôme dès le Tour 1.',
        statBonuses: { hp: 38 },
        startingClassCharges: 1,
        critBonus: 0.06,
        dodgeBonus: 0.05,
      },
    ],
  },
};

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
