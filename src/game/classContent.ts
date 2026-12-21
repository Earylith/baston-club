import { BuildClassId, BruteStats, GearDef, GearId, GearSlot, OffhandKind, Rarity, SkillDef, SkillId, WeaponDef, WeaponId } from './types';
import { describeSpell, SPELL_SPECS } from './spells';
import { buildExpandedGear, EXPANDED_WEAPONS } from './lootExpansion';

/**
 * Ce qui appartient en propre à chaque classe : ses armes, ses sorts et passifs, son équipement.
 * Le catalogue de base est repris tel quel puis réparti ici ; seuls quelques objets de départ
 * (couteau, pièces « de fosse », fiole) restent ouverts à tous.
 */

/** Version des kits de classe. Une sauvegarde plus ancienne est remise d'aplomb au chargement. */
export const KIT_REV = 2;

export const CLASS_IDS: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];

/** Nom des charges de classe, au singulier et au pluriel. */
export const CHARGE_NAMES: Record<BuildClassId, [string, string]> = {
  gladiateur: ['Bastion', 'Bastion'],
  berserker: ['Frénésie', 'Frénésie'],
  archer: ['Marque', 'Marques'],
  arcaniste: ['Orbe', 'Orbes'],
  assassin: ['Point d’Ombre', 'Points d’Ombre'],
};

/* ============================================================================
 * Armes
 * ========================================================================== */

type W = Omit<WeaponDef, 'id' | 'counterBonus' | 'blockBonus' | 'disarmChance' | 'throwable'> &
  Partial<Pick<WeaponDef, 'counterBonus' | 'blockBonus' | 'disarmChance' | 'throwable'>>;

const weapon = (id: WeaponId, w: W): WeaponDef => ({
  counterBonus: 0.08,
  blockBonus: 0.04,
  disarmChance: 0.06,
  throwable: false,
  ...w,
  id,
});

/** Armes ajoutées pour compléter l'échelle de chaque classe. */
export const NEW_WEAPONS: Record<WeaponId, WeaponDef> = {
  /* ---- Rôdeur ---- */
  dards_chasse: weapon('dards_chasse', {
    name: 'Dards de Chasse', type: 'ranged', visualKey: 'shurikens', masteryFamily: 'ranged', minLevel: 2, allowedClasses: ['archer'],
    minDmg: 9, maxDmg: 14, speedBonus: 5, reach: 2.6, comboChance: 0.5, throwable: true,
    rarity: 'peu_commun', price: 95, accentColor: '#22C55E',
    description: 'Dards légers lancés en rafale : peu de dégâts, beaucoup de coups.',
  }),
  javelots_traque: weapon('javelots_traque', {
    name: 'Javelots de Traque', type: 'ranged', visualKey: 'lance', masteryFamily: 'ranged', minLevel: 8, allowedClasses: ['archer'],
    minDmg: 17, maxDmg: 25, speedBonus: 1, reach: 2.6, comboChance: 0.18, throwable: true, inflictsBleed: true, extraPostureDmg: 8,
    rarity: 'rare', price: 185, accentColor: '#38BDF8',
    description: 'Javelots lourds lancés de loin. Ils font saigner et ébranlent la posture.',
  }),
  arbalete_double: weapon('arbalete_double', {
    name: 'Arbalète à Deux Carreaux', type: 'ranged', visualKey: 'arbalete', masteryFamily: 'ranged', minLevel: 14, allowedClasses: ['archer'],
    minDmg: 12, maxDmg: 17, speedBonus: 3, reach: 2.4, comboChance: 0.3, throwable: true, guaranteedDouble: true,
    rarity: 'rare', price: 250, accentColor: '#38BDF8',
    description: 'Deux carreaux à chaque tir, sans exception.',
  }),
  arc_givre: weapon('arc_givre', {
    name: 'Arc de Givre', type: 'ranged', visualKey: 'arc_cristal', masteryFamily: 'ranged', minLevel: 24, allowedClasses: ['archer'],
    minDmg: 22, maxDmg: 32, speedBonus: 4, reach: 2.5, comboChance: 0.28, throwable: true, inflictsFrost: true,
    rarity: 'epique', price: 400, accentColor: '#7DD3FC',
    description: 'Ses flèches gèlent la cible : elle joue moins vite et frappe moins fort.',
  }),
  arc_long_guerre: weapon('arc_long_guerre', {
    name: 'Arc Long de Guerre', type: 'ranged', visualKey: 'arc_composite', masteryFamily: 'ranged', minLevel: 40, allowedClasses: ['archer'],
    minDmg: 26, maxDmg: 38, speedBonus: 1, reach: 2.8, comboChance: 0.2, throwable: true, guardBreak: true,
    rarity: 'epique', price: 600, accentColor: '#C084FC',
    description: 'Lent et puissant : ses flèches traversent la Garde.',
  }),
  arbalete_siege: weapon('arbalete_siege', {
    name: 'Arbalète de Siège', type: 'ranged', visualKey: 'arbalete', masteryFamily: 'ranged', minLevel: 56, allowedClasses: ['archer'],
    minDmg: 30, maxDmg: 43, speedBonus: -1, reach: 2.8, comboChance: 0.14, throwable: true, guardBreak: true, inflictsStun: true, extraPostureDmg: 14,
    rarity: 'legendaire', price: 860, accentColor: '#FACC15',
    description: 'Un carreau qui renverse un cheval : il traverse la Garde et peut étourdir.',
  }),

  /* ---- Arcaniste ---- */
  baguette_givre: weapon('baguette_givre', {
    name: 'Baguette de Givre', type: 'arcane', visualKey: 'sceptre_givre', masteryFamily: 'arcane', minLevel: 2, allowedClasses: ['arcaniste'],
    minDmg: 12, maxDmg: 18, speedBonus: 3, reach: 3, comboChance: 0.24, throwable: true, inflictsFrost: true,
    rarity: 'peu_commun', price: 95, accentColor: '#7DD3FC',
    description: 'Petits éclats de glace qui ralentissent la cible.',
  }),
  orbe_marais: weapon('orbe_marais', {
    name: 'Orbe des Marais', type: 'arcane', visualKey: 'grimoire_feu', masteryFamily: 'arcane', minLevel: 8, allowedClasses: ['arcaniste'],
    minDmg: 16, maxDmg: 24, speedBonus: 2, reach: 3, comboChance: 0.24, throwable: true, inflictsPoison: true,
    rarity: 'rare', price: 185, accentColor: '#84CC16',
    description: 'Orbe de vase : ses tirs empoisonnent.',
  }),
  grimoire_tempete: weapon('grimoire_tempete', {
    name: 'Orbe d’Orage', type: 'arcane', visualKey: 'grimoire_feu', masteryFamily: 'arcane', minLevel: 14, allowedClasses: ['arcaniste'],
    minDmg: 19, maxDmg: 28, speedBonus: 3, reach: 3, comboChance: 0.24, throwable: true, inflictsStun: true,
    rarity: 'rare', price: 250, accentColor: '#38BDF8',
    description: 'Une étincelle peut étourdir la cible.',
  }),
  sceptre_sang: weapon('sceptre_sang', {
    name: 'Sceptre de Sang', type: 'arcane', visualKey: 'sceptre_givre', masteryFamily: 'arcane', minLevel: 26, allowedClasses: ['arcaniste'],
    minDmg: 21, maxDmg: 31, speedBonus: 3, reach: 3, comboChance: 0.26, throwable: true, lifestealRatio: 0.16,
    rarity: 'epique', price: 420, accentColor: '#E11D48',
    description: 'Chaque tir rend au lanceur une part des dégâts.',
  }),
  baton_ombres: weapon('baton_ombres', {
    name: 'Bâton des Ombres', type: 'arcane', visualKey: 'baton_neant', masteryFamily: 'arcane', minLevel: 40, allowedClasses: ['arcaniste'],
    minDmg: 24, maxDmg: 35, speedBonus: 4, reach: 3, comboChance: 0.28, throwable: true, inflictsBleed: true,
    rarity: 'epique', price: 600, accentColor: '#7C3AED',
    description: 'Ses traits d’ombre laissent des plaies qui saignent.',
  }),
  orbe_stellaire: weapon('orbe_stellaire', {
    name: 'Orbe Stellaire', type: 'arcane', visualKey: 'grimoire_feu', masteryFamily: 'arcane', minLevel: 56, allowedClasses: ['arcaniste'],
    minDmg: 26, maxDmg: 38, speedBonus: 4, reach: 3, comboChance: 0.3, throwable: true, inflictsBurn: true,
    rarity: 'legendaire', price: 860, accentColor: '#FACC15',
    description: 'Un morceau d’étoile : ses tirs embrasent.',
  }),
  prisme_infini: weapon('prisme_infini', {
    name: 'Prisme de l’Infini', type: 'arcane', visualKey: 'sceptre_givre', masteryFamily: 'arcane', minLevel: 72, allowedClasses: ['arcaniste'],
    minDmg: 29, maxDmg: 41, speedBonus: 5, reach: 3, comboChance: 0.32, throwable: true, inflictsFrost: true, guardBreak: true,
    rarity: 'legendaire', price: 1200, accentColor: '#FACC15',
    description: 'Ses rayons gèlent la cible et traversent la Garde.',
  }),

  /* ---- Berserker ---- */
  cestes_fauve: weapon('cestes_fauve', {
    name: 'Cestes du Fauve', type: 'blunt', visualKey: 'gantelets_titan', masteryFamily: 'blunt', minLevel: 36, allowedClasses: ['berserker'],
    minDmg: 15, maxDmg: 21, speedBonus: 3, reach: 1.1, comboChance: 0.42, blockBonus: 0.14, counterBonus: 0.16, guaranteedDouble: true, inflictsBleed: true, extraPostureDmg: 12,
    rarity: 'epique', price: 540, accentColor: '#C084FC',
    description: 'Gantelets à griffes : toujours deux coups, et la cible saigne.',
  }),
  hache_orage: weapon('hache_orage', {
    name: 'Hache de l’Orage', type: 'blade', visualKey: 'hache', masteryFamily: 'axe', minLevel: 42, allowedClasses: ['berserker'],
    minDmg: 29, maxDmg: 41, speedBonus: -2, reach: 1.6, comboChance: 0.16, disarmChance: 0.16, inflictsStun: true, inflictsBleed: true,
    rarity: 'legendaire', price: 640, accentColor: '#38BDF8',
    description: 'Elle tombe comme la foudre : la cible saigne, et parfois reste étourdie.',
  }),
  masse_abysse: weapon('masse_abysse', {
    name: 'Masse des Abysses', type: 'blunt', visualKey: 'marteau_tonnerre', masteryFamily: 'blunt', minLevel: 58, allowedClasses: ['berserker'],
    minDmg: 32, maxDmg: 45, speedBonus: -3, reach: 1.6, comboChance: 0.12, disarmChance: 0.2, guardBreak: true, lifestealRatio: 0.1, extraPostureDmg: 22,
    rarity: 'legendaire', price: 900, accentColor: '#7C3AED',
    description: 'Elle brise la Garde et rend au porteur une part des dégâts.',
  }),

  /* ---- Assassin ---- */
  kunais_brume: weapon('kunais_brume', {
    name: 'Kunaïs de Brume', type: 'ranged', visualKey: 'shurikens', masteryFamily: 'ranged', minLevel: 26, allowedClasses: ['assassin'],
    minDmg: 16, maxDmg: 23, speedBonus: 6, reach: 2.8, comboChance: 0.5, throwable: true, inflictsPoison: true,
    rarity: 'epique', price: 420, accentColor: '#84CC16',
    description: 'Lames de jet enduites de poison, lancées par poignées.',
  }),
  wakizashi_sang: weapon('wakizashi_sang', {
    name: 'Wakizashi de Sang', type: 'blade', visualKey: 'katana', masteryFamily: 'blade', minLevel: 40, allowedClasses: ['assassin'],
    minDmg: 23, maxDmg: 33, speedBonus: 5, reach: 1.4, comboChance: 0.4, blockBonus: 0.12, counterBonus: 0.2, disarmChance: 0.12, lifestealRatio: 0.12, inflictsBleed: true,
    rarity: 'epique', price: 610, accentColor: '#E11D48',
    description: 'Lame courte qui boit le sang : elle soigne son porteur et fait saigner.',
  }),
  dagues_lune: weapon('dagues_lune', {
    name: 'Dagues de Lune', type: 'blade', visualKey: 'lames_doubles', masteryFamily: 'blade', minLevel: 56, allowedClasses: ['assassin'],
    minDmg: 22, maxDmg: 31, speedBonus: 6, reach: 1.2, comboChance: 0.5, blockBonus: 0.1, counterBonus: 0.18, disarmChance: 0.12, guaranteedDouble: true, inflictsFrost: true,
    rarity: 'legendaire', price: 880, accentColor: '#7DD3FC',
    description: 'Deux lames froides : toujours deux coups, et la cible gèle.',
  }),
};

/** Classe d'une arme jusque-là ouverte à tous, avec le niveau où elle s'ouvre. */
const WEAPON_HOME: Record<WeaponId, [BuildClassId, number]> = {
  epee_large: ['gladiateur', 1],
  lance: ['gladiateur', 3],
  cimeterre_sable: ['gladiateur', 8],
  bouclier_pique: ['gladiateur', 12],
  trident: ['gladiateur', 14],
  hallebarde: ['gladiateur', 20],
  lance_dragon: ['gladiateur', 24],
  lance_phenix: ['gladiateur', 38],
  lame_immortel: ['gladiateur', 56],
  relique_arene: ['gladiateur', 70],

  massue: ['berserker', 1],
  fleau: ['berserker', 6],
  hache: ['berserker', 12],
  marteau: ['berserker', 14],
  gantelets_titan: ['berserker', 16],
  espadon: ['berserker', 20],
  fleau_stellaire: ['berserker', 24],
  marteau_tonnerre: ['berserker', 26],

  chakram_solaire: ['archer', 12],
  canon_mitraille: ['archer', 20],

  shurikens: ['assassin', 1],
  fouet: ['assassin', 3],
  dagues_venin: ['assassin', 6],
  eventail: ['assassin', 8],
  lames_doubles: ['assassin', 12],
  katana: ['assassin', 14],
  faux_ombre: ['assassin', 16],
  lame_givre: ['assassin', 22],
};

const ITEM_PRICE_MULT: Record<Rarity, number> = {
  commun: 1.55,
  peu_commun: 1.75,
  rare: 1.9,
  epique: 2.05,
  legendaire: 2.1,
};

function calibrateItemPrice(rawPrice: number, rarity: Rarity): number {
  return Math.max(85, Math.round((rawPrice * ITEM_PRICE_MULT[rarity]) / 5) * 5);
}

/** Retouches de rareté/skin des armes de base pour éviter la saturation Légendaire dès le Niv. 20. */
const WEAPON_PATCH: Record<WeaponId, Partial<WeaponDef>> = {
  glaive_arene: { visualKey: 'glaive_romain' },
  cimeterre_sable: { visualKey: 'cimeterre_sable' },
  hallebarde: { rarity: 'epique', accentColor: '#C084FC' },
  espadon: { rarity: 'epique', accentColor: '#C084FC' },
  lame_givre: { rarity: 'epique', accentColor: '#C084FC' },
  canon_mitraille: { rarity: 'epique', accentColor: '#C084FC' },
  sceptre_givre: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  marteau_tonnerre: { rarity: 'epique', accentColor: '#C084FC' },
  lance_dragon: { rarity: 'epique', accentColor: '#C084FC' },
  lance_phenix: { visualKey: 'lance_soleil' },
};

/** Armes de base et armes ajoutées, chacune rendue à sa classe. Le couteau reste à tous. */
export function buildWeapons(base: Record<WeaponId, WeaponDef>): Record<WeaponId, WeaponDef> {
  const out: Record<WeaponId, WeaponDef> = {};
  for (const raw of [...Object.values(base), ...Object.values(NEW_WEAPONS), ...Object.values(EXPANDED_WEAPONS)]) {
    const w: WeaponDef = { ...raw, ...(WEAPON_PATCH[raw.id] ?? {}) };
    const home = WEAPON_HOME[w.id];
    const scaledPrice = calibrateItemPrice(w.price, w.rarity);
    out[w.id] = home
      ? { ...w, allowedClasses: [home[0]], minLevel: home[1], price: scaledPrice }
      : { ...w, price: scaledPrice };
  }
  return out;
}

/* ============================================================================
 * Sorts, techniques et passifs
 * ========================================================================== */

interface ClassSkillPlan {
  /** [sort actif, niveau où il s'ouvre] */
  actives: [SkillId, number][];
  /** [passif, niveau où il s'ouvre] */
  passives: [SkillId, number][];
}

export const SKILL_PLAN: Record<BuildClassId, ClassSkillPlan> = {
  gladiateur: {
    actives: [['charge_bouclier', 1], ['filet', 4], ['coup_pommeau', 7], ['lance_imperiale', 11], ['bouclier_aegis', 15], ['cri_ralliement', 20], ['sentence_arene', 27], ['lancer_bouclier', 35]],
    passives: [['sixieme_sens', 1], ['peau_renforcee', 8], ['mur_acier', 16], ['maitre_armes', 24], ['second_souffle', 34]],
  },
  berserker: {
    actives: [['tourbillon_sang', 1], ['pacte_sang', 4], ['cri_guerre', 7], ['lancer_hache', 11], ['brise_crane', 15], ['seisme', 20], ['decapitation', 27], ['indomptable', 35]],
    passives: [['force_herculeenne', 1], ['soif_sang', 8], ['cuir_tanne', 16], ['vampirisme', 24], ['rage_berserk', 34]],
  },
  archer: {
    actives: [['volee_fleches', 1], ['piege_machoires', 4], ['fleche_venin', 7], ['roulade', 11], ['tir_percant', 15], ['fleche_givre', 20], ['marque_predateur', 27], ['deluge_fleches', 35]],
    passives: [['instinct_chasseur', 1], ['maitre_betes', 8], ['felin', 16], ['oeil_lynx', 24], ['tir_jumele', 34]],
  },
  arcaniste: {
    actives: [['boule_feu', 1], ['barriere_mana', 4], ['nova_givre', 7], ['traits_arcanes', 11], ['meteore_arcanique', 15], ['siphon_vie', 20], ['eclair_celeste', 27], ['distorsion', 35], ['sceau_silence', 42]],
    passives: [['maitrise_arcanes', 1], ['esprit_vif', 8], ['orbe_gardien', 16], ['embrasement', 24], ['echo_arcanique', 34]],
  },
  assassin: {
    actives: [['pas_ombre', 1], ['lancer_dagues', 4], ['bombe_fumigene', 7], ['lame_venimeuse', 11], ['pluie_lames', 15], ['coup_bas', 20], ['marque_mort', 27], ['danse_ombres', 35]],
    passives: [['frappe_eclair', 1], ['ombre_mortelle', 8], ['venin_persistant', 16], ['tornade', 24], ['ombre_fuyante', 34]],
  },
};

/** Sorts ouverts à toutes les classes : [sort, niveau]. */
export const COMMON_ACTIVES: [SkillId, number][] = [['potion_tragique', 6]];

const ACTIVE_NAMES: Record<SkillId, string> = {
  potion_tragique: 'Fiole de Survie',
  charge_bouclier: 'Charge de Bouclier',
  filet: 'Filet du Rétiaire',
  coup_pommeau: 'Coup de Pommeau',
  lance_imperiale: 'Javelot Impérial',
  bouclier_aegis: 'Égide de Fer',
  cri_ralliement: 'Cri de Ralliement',
  sentence_arene: 'Sentence de l’Arène',
  lancer_bouclier: 'Lancer de Bouclier',
  tourbillon_sang: 'Tourbillon Sanguinaire',
  pacte_sang: 'Pacte de Sang',
  cri_guerre: 'Cri de Guerre',
  lancer_hache: 'Hache Volante',
  brise_crane: 'Brise-Crâne',
  seisme: 'Séisme du Colosse',
  decapitation: 'Décapitation',
  indomptable: 'Indomptable',
  volee_fleches: 'Volée de Flèches',
  piege_machoires: 'Piège à Mâchoires',
  fleche_venin: 'Flèche Empoisonnée',
  roulade: 'Roulade',
  tir_percant: 'Tir Perforant',
  fleche_givre: 'Flèche de Givre',
  marque_predateur: 'Marque du Prédateur',
  deluge_fleches: 'Déluge de Flèches',
  boule_feu: 'Boule de Feu',
  barriere_mana: 'Barrière Arcanique',
  nova_givre: 'Nova de Givre',
  traits_arcanes: 'Traits Arcaniques',
  meteore_arcanique: 'Météore Arcanique',
  siphon_vie: 'Siphon de Vie',
  eclair_celeste: 'Éclair Céleste',
  distorsion: 'Distorsion du Temps',
  sceau_silence: 'Sceau de Silence',
  pas_ombre: 'Pas de l’Ombre',
  lancer_dagues: 'Éventail de Dagues',
  bombe_fumigene: 'Bombe Fumigène',
  lame_venimeuse: 'Entaille Empoisonnée',
  pluie_lames: 'Pluie de Lames',
  coup_bas: 'Coup Bas',
  marque_mort: 'Marque de Mort',
  danse_ombres: 'Danse des Ombres',
};

interface PassiveSpec {
  name: string;
  description: string;
  statBonuses?: Partial<BruteStats>;
  accentColor: string;
}

const GROWS = '(qui grandit avec le niveau)';
const GROW = '(qui grandissent avec le niveau)';

/** Les 25 passifs : cinq par classe. Les chiffres sont ceux que le moteur applique. */
const PASSIVES: Record<SkillId, PassiveSpec> = {
  /* Gladiateur */
  sixieme_sens: { name: 'Instinct de Riposte', description: '+18 % de chances de contre-attaquer.', accentColor: '#8B5CF6' },
  peau_renforcee: { name: 'Peau de Bronze', description: '+24 PV et 12 % de dégâts subis en moins.', statBonuses: { hp: 24 }, accentColor: '#22C55E' },
  mur_acier: { name: 'Mur d’Acier', description: `+32 PV, +3 Force ${GROWS}, +8 % de parade et +22 de Posture.`, statBonuses: { hp: 32, strength: 3 }, accentColor: '#94A3B8' },
  maitre_armes: { name: 'Fine Lame', description: '+22 % de dégâts aux armes, et il lâche son arme deux fois moins souvent.', accentColor: '#D97706' },
  second_souffle: { name: 'Second Souffle', description: 'Une fois par combat, sous 30 % de PV : rend 18 % des PV et 30 de Posture.', accentColor: '#34D399' },
  /* Berserker */
  force_herculeenne: { name: 'Force du Colosse', description: `+4 Force ${GROWS} et +12 % de dégâts aux armes.`, statBonuses: { strength: 4 }, accentColor: '#DC2626' },
  soif_sang: { name: 'Soif de Sang', description: `+24 PV, +5 Force ${GROWS} et 10 % de vol de vie.`, statBonuses: { hp: 24, strength: 5 }, accentColor: '#EF4444' },
  cuir_tanne: { name: 'Cuir Tanné', description: '+16 PV. Brûlure, poison et saignement lui font 40 % de dégâts en moins.', statBonuses: { hp: 16 }, accentColor: '#B45309' },
  vampirisme: { name: 'Lame Sanguine', description: 'Rend en PV 18 % des dégâts infligés à l’arme.', accentColor: '#BE123C' },
  rage_berserk: { name: 'Rage du Berserker', description: 'Plus ses PV baissent, plus ses coups d’arme frappent fort : jusqu’à +35 %.', accentColor: '#DC2626' },
  /* Rôdeur */
  instinct_chasseur: { name: 'Instinct du Chasseur', description: `+2 Agilité et +2 Rapidité ${GROW}, +8 % de critique, +12 % de dégâts critiques et +15 % de dégâts de Posture.`, statBonuses: { agility: 2, speed: 2 }, accentColor: '#10B981' },
  maitre_betes: { name: 'Maître des Bêtes', description: 'Son compagnon a 25 % de PV en plus et frappe 30 % plus fort.', accentColor: '#A16207' },
  felin: { name: 'Pas de Velours', description: `+4 Agilité ${GROWS} et +3 % d’esquive.`, statBonuses: { agility: 4 }, accentColor: '#16A34A' },
  oeil_lynx: { name: 'Œil de Lynx', description: `+4 Agilité et +3 Rapidité ${GROW}, +8 % de critique.`, statBonuses: { agility: 4, speed: 3 }, accentColor: '#34D399' },
  tir_jumele: { name: 'Tir Jumelé', description: '+18 % de chances de tirer une deuxième fois avec une arme à distance.', accentColor: '#059669' },
  /* Arcaniste */
  maitrise_arcanes: { name: 'Maîtrise des Arcanes', description: `+5 Intelligence et +2 Rapidité ${GROW}, +10 % de dégâts des sorts.`, statBonuses: { intelligence: 5, speed: 2 }, accentColor: '#C084FC' },
  esprit_vif: { name: 'Esprit Vif', description: `+4 Intelligence ${GROWS} et +4 de mana rendu à chaque tour.`, statBonuses: { intelligence: 4 }, accentColor: '#3B82F6' },
  orbe_gardien: { name: 'Orbe Gardien', description: 'Commence le combat avec une barrière de 10 % de ses PV et 1 Orbe de plus.', accentColor: '#38BDF8' },
  embrasement: { name: 'Embrasement', description: '+12 % de dégâts des sorts sur une cible qui brûle, et ses brûlures durent 1 tour de plus.', accentColor: '#F97316' },
  echo_arcanique: { name: 'Écho Arcanique', description: 'Chaque sort a 22 % de chances de frapper 40 % plus fort.', accentColor: '#A855F7' },
  /* Assassin */
  frappe_eclair: { name: 'Frappe Vive', description: `+4 Rapidité ${GROWS} et de l’avance sur le premier tour.`, statBonuses: { speed: 4 }, accentColor: '#EAB308' },
  ombre_mortelle: { name: 'Ombre Mortelle', description: `+4 Agilité et +4 Rapidité ${GROW}, +7 % de critique et +16 % de dégâts critiques.`, statBonuses: { agility: 4, speed: 4 }, accentColor: '#38BDF8' },
  venin_persistant: { name: 'Venin Persistant', description: 'Ses poisons durent 1 tour de plus et font 25 % de dégâts en plus.', accentColor: '#84CC16' },
  tornade: { name: 'Rafale de Coups', description: '+25 % de chances d’enchaîner un combo.', accentColor: '#E11D48' },
  ombre_fuyante: { name: 'Ombre Fuyante', description: '+4 % d’esquive. Après une esquive, son prochain coup frappe 35 % plus fort.', accentColor: '#0EA5E9' },
};

/** Rareté d'un sort ou d'un passif selon le niveau où il s'ouvre. */
export function rarityForSkillLevel(level: number): Rarity {
  if (level >= 34) return 'legendaire';
  if (level >= 20) return 'epique';
  if (level >= 11) return 'rare';
  if (level >= 4) return 'peu_commun';
  return 'commun';
}
const SKILL_PRICE: Record<Rarity, number> = { commun: 130, peu_commun: 240, rare: 440, epique: 780, legendaire: 1350 };

/** Tous les sorts et passifs du jeu, rangés par classe. */
export function buildSkills(): Record<SkillId, SkillDef> {
  const out: Record<SkillId, SkillDef> = {};
  const active = (id: SkillId, level: number, classId?: BuildClassId) => {
    const spec = SPELL_SPECS[id];
    const rarity = rarityForSkillLevel(level);
    out[id] = {
      id,
      name: ACTIVE_NAMES[id] ?? id,
      kind: 'active',
      rarity,
      minLevel: level,
      allowedClasses: classId ? [classId] : undefined,
      price: SKILL_PRICE[rarity],
      description: spec ? describeSpell(spec, classId ? CHARGE_NAMES[classId] : undefined) : '',
      accentColor: spec?.color ?? '#A855F7',
    };
  };
  for (const [id, level] of COMMON_ACTIVES) active(id, level);
  for (const classId of CLASS_IDS) {
    const plan = SKILL_PLAN[classId];
    for (const [id, level] of plan.actives) active(id, level, classId);
    for (const [id, level] of plan.passives) {
      const p = PASSIVES[id];
      const rarity = rarityForSkillLevel(level);
      out[id] = {
        id,
        name: p.name,
        kind: 'passive',
        rarity,
        minLevel: level,
        allowedClasses: [classId],
        price: SKILL_PRICE[rarity],
        description: p.description,
        statBonuses: p.statBonuses,
        accentColor: p.accentColor,
      };
    }
  }
  return out;
}

/* ============================================================================
 * Équipement
 * ========================================================================== */

/** Objet de main gauche de chaque classe : seul le gladiateur porte un vrai bouclier. */
export const CLASS_OFFHAND: Record<BuildClassId, OffhandKind> = {
  gladiateur: 'shield',
  berserker: 'trophy',
  archer: 'quiver',
  arcaniste: 'focus',
  assassin: 'blade',
};

export const OFFHAND_LABEL: Record<OffhandKind, string> = {
  shield: 'Bouclier',
  trophy: 'Trophée',
  quiver: 'Carquois',
  focus: 'Grimoire',
  blade: 'Main-gauche',
};

/** Pièces « de fosse », ouvertes à tous au niveau 1. */
export const UNIVERSAL_GEAR: GearId[] = ['heaume_gladiateur', 'epaulieres_cuir', 'cuirasse_cloutee', 'gants_fosse', 'croc_loup'];

/** Classe d'une pièce jusque-là ouverte à plusieurs classes. */
const GEAR_HOME: Record<GearId, BuildClassId> = {
  // casques
  casque_pisteur: 'archer',
  capuche_ombre: 'assassin',
  heaume_tempete: 'berserker',
  couronne_fer: 'gladiateur',
  diademe_titan: 'gladiateur',
  heaume_obsidienne: 'gladiateur',
  couronne_olympe: 'gladiateur',
  masque_spectre: 'assassin',
  masque_dragon: 'berserker',
  heaume_warlord: 'berserker',
  capuche_eclipse: 'assassin',
  // épaulières
  epaulieres_bronze: 'gladiateur',
  epaulieres_olympe: 'gladiateur',
  epaulieres_immortel: 'gladiateur',
  epaulieres_titan: 'berserker',
  // armures
  tunique_brousse: 'archer',
  brigandine_fer: 'gladiateur',
  cotte_argent: 'gladiateur',
  carapace_obsidienne: 'gladiateur',
  armure_pantheon: 'gladiateur',
  armure_valkyrie: 'gladiateur',
  armure_olympe: 'gladiateur',
  plastron_azur: 'arcaniste',
  manteau_pyro: 'arcaniste',
  plastron_colosse: 'berserker',
  manteau_spectre: 'assassin',
  // gants
  gantelets_acier: 'gladiateur',
  gantelets_celestes: 'gladiateur',
  gantelets_olympe: 'gladiateur',
  gantelets_dragon: 'berserker',
  // amulettes
  pendentif_jade: 'archer',
  sceau_duelliste: 'gladiateur',
  medaillon_sang: 'berserker',
  coeur_furie: 'berserker',
  coeur_titan: 'berserker',
  prisme_boreal: 'arcaniste',
  oeil_phoenix: 'arcaniste',
  orbe_abysses: 'arcaniste',
  talisman_vent: 'assassin',
  medaillon_olympe: 'gladiateur',
  // main gauche
  rondache_bois: 'gladiateur',
  ecu_chasseur: 'gladiateur',
  targe_fer: 'gladiateur',
  bouclier_spartiate: 'gladiateur',
  pavois_runique: 'gladiateur',
  egide_solaire: 'gladiateur',
  bouclier_valkyrie: 'gladiateur',
  rempart_olympe: 'gladiateur',
  focus_astral: 'arcaniste',
  tome_celeste: 'arcaniste',
};

/** Retouches de pièces existantes (nom, chiffres) quand leur nouvelle classe le demande. */
const GEAR_PATCH: Record<GearId, Partial<GearDef>> = {
  plastron_azur: { name: 'Robe d’Azur', description: 'Robe d’apprenti aux reflets d’azur : elle aiguise les sorts.' },
  manteau_pyro: { description: 'Manteau de pyromancien, ourlé de flammes.' },
  prisme_boreal: { statBonuses: { hp: 18, intelligence: 3 } },
  oeil_phoenix: { statBonuses: { hp: 26, intelligence: 4 }, critBonus: undefined, resourceRegen: 2 },
  orbe_abysses: { statBonuses: { hp: 60, intelligence: 9, speed: 6 }, critBonus: undefined, resourceRegen: 3 },
  focus_astral: { offhand: 'focus', blockBonus: undefined, comboPenalty: undefined, postureBonus: undefined, resourceRegen: 2, description: 'Cristal qui flotte près de la main : il nourrit les sorts.' },
  tome_celeste: { offhand: 'focus', blockBonus: undefined, comboPenalty: undefined, postureBonus: undefined, damageReduction: undefined, resourceRegen: 3, description: 'Grimoire des constellations : il nourrit les sorts.' },
  pavois_runique: { spellBoost: undefined, counterBonus: 0.06 },
  // Les anciennes pièces Niv. 20 à stats intermédiaires passent en Épique (le Légendaire devient du vrai prestige Niv. 38–75).
  masque_dragon: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  diademe_titan: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  armure_pantheon: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  coeur_furie: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  egide_solaire: { rarity: 'epique', minLevel: 20, accentColor: '#C084FC' },
  // Comble le creux d'équipement du Gladiateur entre les niveaux 62 et 68 (aligné sur l'arrivée échelonnée du Rang 7).
  couronne_olympe: { minLevel: 64 },
  medaillon_olympe: { minLevel: 65 },
  armure_olympe: { minLevel: 66 },
};

const round2 = (v: number) => Math.round(v * 100) / 100;

/** L'arcaniste vit d'Intelligence : sur ses pièces, la Rapidité devient Intelligence et l'Agilité devient Rapidité. */
function toArcaneStats(stats: Partial<BruteStats>): Partial<BruteStats> {
  if (stats.intelligence) return stats;
  const out: Partial<BruteStats> = {};
  if (stats.hp) out.hp = stats.hp;
  if (stats.strength) out.strength = stats.strength;
  if (stats.speed) out.intelligence = stats.speed;
  if (stats.agility) out.speed = stats.agility;
  return out;
}

/* ---------- Échelle générée : sept rangs par classe et par emplacement ---------- */

interface TierSpec {
  tier: number;
  /** niveaux où une pièce existante occupe déjà ce rang */
  band: [number, number];
  rarity: Rarity;
  hp: number;
  points: number;
  /** grandeur des effets secondaires */
  sec: number;
  price: number;
}
export const GEAR_TIERS: TierSpec[] = [
  { tier: 1, band: [2, 5], rarity: 'peu_commun', hp: 22, points: 3, sec: 0.07, price: 195 },
  { tier: 2, band: [6, 10], rarity: 'rare', hp: 30, points: 5, sec: 0.09, price: 345 },
  { tier: 3, band: [11, 17], rarity: 'rare', hp: 38, points: 7, sec: 0.11, price: 495 },
  { tier: 4, band: [18, 27], rarity: 'epique', hp: 48, points: 9, sec: 0.13, price: 740 },
  { tier: 5, band: [28, 39], rarity: 'epique', hp: 60, points: 12, sec: 0.15, price: 1020 },
  { tier: 6, band: [40, 55], rarity: 'legendaire', hp: 78, points: 16, sec: 0.17, price: 1520 },
  { tier: 7, band: [56, 75], rarity: 'legendaire', hp: 100, points: 22, sec: 0.2, price: 2220 },
];
/** Niveau d'ouverture d'un rang selon l'emplacement : les pièces arrivent une à une, pas toutes au même niveau. */
const TIER_LEVELS: Record<GearSlot, number[]> = {
  helm: [3, 8, 14, 22, 32, 46, 62],
  gloves: [3, 8, 14, 22, 32, 46, 62],
  shoulders: [4, 9, 15, 23, 33, 47, 63],
  amulet: [4, 9, 15, 24, 34, 48, 64],
  armor: [5, 10, 16, 25, 35, 50, 66],
  shield: [5, 10, 16, 26, 36, 52, 68],
};
const SLOT_WEIGHT: Record<GearSlot, { hp: number; pts: number; price: number }> = {
  armor: { hp: 1, pts: 1, price: 1 },
  helm: { hp: 0.8, pts: 0.8, price: 0.92 },
  shoulders: { hp: 0.65, pts: 0.65, price: 0.86 },
  gloves: { hp: 0.6, pts: 0.7, price: 0.86 },
  amulet: { hp: 0.6, pts: 0.75, price: 0.9 },
  shield: { hp: 0.6, pts: 0.6, price: 0.9 },
};
const CLASS_HP_MULT: Record<BuildClassId, number> = { gladiateur: 1.15, berserker: 1.05, archer: 0.8, arcaniste: 0.8, assassin: 0.78 };

type StatKey = 'strength' | 'agility' | 'speed' | 'intelligence';
type Effect = 'dr' | 'block' | 'counter' | 'crit' | 'critDmg' | 'dodge' | 'lifesteal' | 'spell' | 'rageGain' | 'posture' | 'startRage' | 'regen';
interface SlotRecipe {
  stats: Partial<Record<StatKey, number>>;
  /** deux effets : le premier à pleine valeur, le second à 65 % */
  effects: [Effect, Effect];
}

const RECIPES: Record<BuildClassId, Record<GearSlot, SlotRecipe>> = {
  gladiateur: {
    helm: { stats: { strength: 1 }, effects: ['dr', 'posture'] },
    shoulders: { stats: { strength: 0.6, agility: 0.4 }, effects: ['block', 'posture'] },
    armor: { stats: { strength: 1 }, effects: ['dr', 'counter'] },
    gloves: { stats: { strength: 0.6, speed: 0.4 }, effects: ['counter', 'crit'] },
    amulet: { stats: { strength: 0.5, agility: 0.5 }, effects: ['block', 'startRage'] },
    shield: { stats: { strength: 1 }, effects: ['block', 'dr'] },
  },
  berserker: {
    helm: { stats: { strength: 1 }, effects: ['critDmg', 'startRage'] },
    shoulders: { stats: { strength: 1 }, effects: ['rageGain', 'critDmg'] },
    armor: { stats: { strength: 0.75, speed: 0.25 }, effects: ['dr', 'lifesteal'] },
    gloves: { stats: { strength: 1 }, effects: ['critDmg', 'lifesteal'] },
    amulet: { stats: { strength: 0.6, agility: 0.4 }, effects: ['startRage', 'rageGain'] },
    shield: { stats: { strength: 0.7, speed: 0.3 }, effects: ['lifesteal', 'startRage'] },
  },
  archer: {
    helm: { stats: { agility: 0.6, speed: 0.4 }, effects: ['crit', 'dodge'] },
    shoulders: { stats: { agility: 0.6, speed: 0.4 }, effects: ['dodge', 'crit'] },
    armor: { stats: { agility: 0.65, speed: 0.35 }, effects: ['dodge', 'crit'] },
    gloves: { stats: { agility: 1 }, effects: ['crit', 'critDmg'] },
    amulet: { stats: { agility: 0.55, speed: 0.45 }, effects: ['critDmg', 'dodge'] },
    shield: { stats: { agility: 0.6, speed: 0.4 }, effects: ['regen', 'crit'] },
  },
  arcaniste: {
    helm: { stats: { intelligence: 0.75, speed: 0.25 }, effects: ['spell', 'regen'] },
    shoulders: { stats: { intelligence: 0.7, speed: 0.3 }, effects: ['spell', 'posture'] },
    armor: { stats: { intelligence: 0.7, speed: 0.3 }, effects: ['dr', 'spell'] },
    gloves: { stats: { intelligence: 1 }, effects: ['spell', 'lifesteal'] },
    amulet: { stats: { intelligence: 0.7, speed: 0.3 }, effects: ['regen', 'startRage'] },
    shield: { stats: { intelligence: 0.75, speed: 0.25 }, effects: ['regen', 'spell'] },
  },
  assassin: {
    helm: { stats: { agility: 0.55, speed: 0.45 }, effects: ['crit', 'critDmg'] },
    shoulders: { stats: { agility: 0.5, speed: 0.5 }, effects: ['crit', 'dodge'] },
    armor: { stats: { agility: 0.55, speed: 0.45 }, effects: ['dodge', 'crit'] },
    gloves: { stats: { agility: 0.6, strength: 0.4 }, effects: ['critDmg', 'crit'] },
    amulet: { stats: { agility: 0.5, speed: 0.5 }, effects: ['lifesteal', 'crit'] },
    shield: { stats: { agility: 0.5, speed: 0.5 }, effects: ['counter', 'dodge'] },
  },
};

/** Valeur d'un effet secondaire pour une grandeur donnée. */
function applyEffect(g: GearDef, effect: Effect, amount: number) {
  const ratio = (factor: number) => Math.max(0.02, round2(amount * factor));
  switch (effect) {
    case 'dr': g.damageReduction = ratio(0.55); break;
    case 'block': g.blockBonus = ratio(0.6); break;
    case 'counter': g.counterBonus = ratio(0.55); break;
    case 'crit': g.critBonus = ratio(0.4); break;
    case 'critDmg': g.critDamageBonus = ratio(0.9); break;
    case 'dodge': g.dodgeBonus = ratio(0.38); break;
    case 'lifesteal': g.lifestealRatio = ratio(0.45); break;
    case 'spell': g.spellBoost = ratio(0.45); break;
    case 'rageGain': g.rageGainBonus = ratio(0.9); break;
    case 'posture': g.postureBonus = Math.max(4, Math.round(amount * 130)); break;
    case 'startRage': g.startingRage = Math.max(4, Math.round(amount * 120)); break;
    case 'regen': g.resourceRegen = Math.max(1, Math.round(amount * 14)); break;
  }
}

const SLOT_NOUN: Record<BuildClassId, Record<GearSlot, string>> = {
  gladiateur: { helm: 'Casque', shoulders: 'Spalières', armor: 'Lorica', gloves: 'Cestes', amulet: 'Sceau', shield: 'Bouclier' },
  berserker: { helm: 'Casque', shoulders: 'Épaulières', armor: 'Harnais', gloves: 'Poings', amulet: 'Totem', shield: 'Trophée' },
  archer: { helm: 'Capuche', shoulders: 'Mantelet', armor: 'Justaucorps', gloves: 'Gants', amulet: 'Plume', shield: 'Carquois' },
  arcaniste: { helm: 'Diadème', shoulders: 'Mantille', armor: 'Robe', gloves: 'Mitaines', amulet: 'Cristal', shield: 'Grimoire' },
  assassin: { helm: 'Masque', shoulders: 'Épaulières', armor: 'Pourpoint', gloves: 'Serres', amulet: 'Croc', shield: 'Main-gauche' },
};
export const TIER_SUFFIX: Record<BuildClassId, string[]> = {
  gladiateur: ['du Novice', 'du Rétiaire', 'du Mirmillon', 'du Centurion', 'du Prétorien', 'du Triomphe', 'de l’Olympe'],
  berserker: ['du Pillard', 'du Sanglier', 'de l’Ours', 'du Seigneur de guerre', 'du Jötunn', 'du Carnage', 'de Ragnarök'],
  archer: ['du Pisteur', 'du Forestier', 'du Braconnier', 'du Faucon', 'de la Meute', 'de la Chasse sauvage', 'd’Artémis'],
  arcaniste: ['de l’Apprenti', 'des Arcanes', 'des Étoiles', 'de l’Archimage', 'du Zodiaque', 'du Cosmos', 'de l’Éternité'],
  assassin: ['du Coupe-jarret', 'des Murmures', 'du Scorpion', 'du Faucheur', 'de la Pénombre', 'de l’Éclipse', 'du Néant'],
};
const SLOT_FLAVOR: Record<BuildClassId, Record<GearSlot, string>> = {
  gladiateur: {
    helm: 'Casque de légionnaire, forgé pour tenir la ligne.',
    shoulders: 'Spalières à lames, faites pour encaisser.',
    armor: 'Cuirasse segmentée des vétérans de l’arène.',
    gloves: 'Cestes plombés : parer, puis rendre le coup.',
    amulet: 'Sceau frappé aux armes de l’arène.',
    shield: 'Grand bouclier de légion.',
  },
  berserker: {
    helm: 'Casque à cornes des pillards du Nord.',
    shoulders: 'Épaulières de fer et de trophées.',
    armor: 'Harnais de cuir et de fourrure, le torse offert aux coups.',
    gloves: 'Poings ferrés, pour frapper jusqu’au sang.',
    amulet: 'Totem de guerre gravé de runes.',
    shield: 'Trophée de chasse pendu à la ceinture : la colère y dort.',
  },
  archer: {
    helm: 'Capuche de pisteur, l’œil toujours sur la proie.',
    shoulders: 'Mantelet léger qui ne gêne pas le tir.',
    armor: 'Justaucorps souple de coureur des bois.',
    gloves: 'Gants de tir, les doigts libres.',
    amulet: 'Plume porte-bonheur des chasseurs.',
    shield: 'Carquois bien garni, porté dans le dos.',
  },
  arcaniste: {
    helm: 'Diadème qui aiguise l’esprit.',
    shoulders: 'Mantille brodée de runes.',
    armor: 'Robe tissée de fils d’arcane.',
    gloves: 'Mitaines de lanceur de sorts.',
    amulet: 'Cristal qui retient le mana.',
    shield: 'Grimoire de formules, tenu de la main gauche.',
  },
  assassin: {
    helm: 'Masque sans visage.',
    shoulders: 'Épaulières souples, sans un bruit.',
    armor: 'Pourpoint sombre, près du corps.',
    gloves: 'Serres de cuir aux griffes d’acier.',
    amulet: 'Croc porte-malheur.',
    shield: 'Dague courte de main gauche : parer, puis rendre le coup.',
  },
};

/** Matière et garniture de chaque rang (pour le dessin des pièces générées). */
const TIER_PALETTE: Record<BuildClassId, [string, string][]> = {
  gladiateur: [['iron', 'leather'], ['bronze', 'brass'], ['steel', 'brass'], ['bronze', 'gold'], ['silver', 'gold'], ['#C9A23A', 'gemR'], ['gold', 'gemB']],
  berserker: [['leather', 'fur'], ['darkLeather', 'bone'], ['#6B3A2A', 'iron'], ['#7A1F1A', 'darkiron'], ['darkiron', 'bone'], ['#8E2A22', 'gold'], ['obsidian', 'gemR']],
  archer: [['#6E7F3A', 'leather'], ['#7A4E2C', 'fur'], ['#4F6B3A', 'leather'], ['#8A6542', 'silver'], ['#3E5A46', 'fur'], ['#2F4F3E', 'silver'], ['#E8E2CF', 'gold']],
  arcaniste: [['#7A6A52', 'leather'], ['#3F4E8C', 'gemB'], ['#2B3566', 'silver'], ['#6B3FA0', 'gold'], ['#1F3F66', 'gemY'], ['#3A1F5C', 'gold'], ['#EDE6D8', 'gold']],
  assassin: [['#4A4038', 'leather'], ['#2E2B3C', 'silver'], ['#3A2530', 'darkLeather'], ['#4A2A2A', 'silver'], ['#2B3440', 'silver'], ['#1E1A28', 'gemP'], ['#15131C', 'gemP']],
};
/** Pièce dessinée que chaque rang reprend comme modèle. */
const TIER_MODELS: Record<BuildClassId, Record<GearSlot, GearId[]>> = {
  gladiateur: {
    helm: ['heaume_tempete', 'casque_spartiate', 'couronne_fer', 'diademe_titan', 'heaume_obsidienne', 'heaume_warlord', 'couronne_olympe'],
    shoulders: ['epaulieres_legion', 'epaulieres_bronze', 'epaulieres_legion', 'epaulieres_centurion', 'epaulieres_centurion', 'epaulieres_titan', 'epaulieres_immortel'],
    armor: ['brigandine_fer', 'cotte_argent', 'lorica_gladiateur', 'armure_pantheon', 'armure_valkyrie', 'lorica_gladiateur', 'armure_olympe'],
    gloves: ['gantelets_gladiateur', 'gantelets_gladiateur', 'gantelets_acier', 'gantelets_imperiaux', 'gantelets_acier', 'gantelets_imperiaux', 'gantelets_olympe'],
    amulet: ['sceau_duelliste', 'sceau_bastion', 'sceau_bastion', 'sceau_duelliste', 'medaillon_sang', 'sceau_bastion', 'medaillon_olympe'],
    shield: ['rondache_bois', 'bouclier_spartiate', 'pavois_runique', 'pavois_centurion', 'bouclier_valkyrie', 'egide_dragon', 'rempart_olympe'],
  },
  berserker: {
    helm: ['casque_cornes', 'casque_cornes', 'casque_cornes', 'masque_dragon', 'heaume_warlord', 'heaume_warlord', 'masque_dragon'],
    shoulders: ['epaulieres_crane', 'epaulieres_crane', 'epaulieres_warlord', 'epaulieres_warlord', 'epaulieres_crane', 'epaulieres_titan', 'epaulieres_warlord'],
    armor: ['harnais_berserker', 'harnais_berserker', 'harnais_berserker', 'harnais_berserker', 'harnais_berserker', 'plastron_colosse', 'plastron_colosse'],
    gloves: ['gantelets_fureur', 'gantelets_fureur', 'gantelets_fureur', 'gantelets_sang', 'gantelets_sang', 'gantelets_dragon', 'gantelets_dragon'],
    amulet: ['totem_rage', 'medaillon_sang', 'totem_rage', 'coeur_furie', 'coeur_titan', 'totem_rage', 'coeur_furie'],
    shield: [],
  },
  archer: {
    helm: ['casque_pisteur', 'capuche_sylvestre', 'casque_pisteur', 'capuche_sylvestre', 'casque_pisteur', 'capuche_sylvestre', 'capuche_sylvestre'],
    shoulders: ['epaulieres_feuillage', 'epaulieres_feuillage', 'epaulieres_faucon', 'epaulieres_faucon', 'epaulieres_feuillage', 'epaulieres_faucon', 'epaulieres_olympe'],
    armor: ['tunique_brousse', 'justaucorps_chasseur', 'tunique_brousse', 'justaucorps_chasseur', 'tunique_brousse', 'justaucorps_chasseur', 'tunique_brousse'],
    gloves: ['gants_archer', 'gants_archer', 'gants_lynx', 'gants_lynx', 'gants_archer', 'gants_lynx', 'gants_lynx'],
    amulet: ['pendentif_jade', 'plume_vent', 'plume_vent', 'pendentif_jade', 'plume_vent', 'pendentif_jade', 'plume_vent'],
    shield: [],
  },
  arcaniste: {
    helm: ['couronne_arcanes', 'couronne_arcanes', 'couronne_arcanes', 'couronne_archimage', 'couronne_arcanes', 'couronne_archimage', 'couronne_archimage'],
    shoulders: ['epaulieres_runes', 'epaulieres_runes', 'epaulieres_archimage', 'epaulieres_archimage', 'epaulieres_runes', 'epaulieres_archimage', 'epaulieres_archimage'],
    armor: ['plastron_azur', 'robe_etoiles', 'manteau_pyro', 'robe_etoiles', 'plastron_azur', 'robe_archimage', 'robe_archimage'],
    gloves: ['gants_arcanes', 'gants_arcanes', 'gants_nebuleuse', 'gants_nebuleuse', 'gants_arcanes', 'gants_nebuleuse', 'gants_nebuleuse'],
    amulet: ['cristal_mana', 'prisme_boreal', 'cristal_mana', 'prisme_boreal', 'orbe_abysses', 'orbe_abysses', 'cristal_mana'],
    shield: ['tome_celeste', 'tome_celeste', 'tome_celeste', 'tome_celeste', 'tome_celeste', 'tome_celeste', 'tome_celeste'],
  },
  assassin: {
    helm: ['masque_assassin', 'capuche_ombre', 'masque_spectre', 'masque_assassin', 'masque_spectre', 'capuche_eclipse', 'capuche_eclipse'],
    shoulders: ['epaulieres_ombre', 'epaulieres_ombre', 'epaulieres_ombre', 'epaulieres_fantome', 'epaulieres_ombre', 'epaulieres_fantome', 'epaulieres_fantome'],
    armor: ['tunique_nuit', 'tunique_nuit', 'tunique_nuit', 'manteau_spectre', 'tunique_nuit', 'manteau_spectre', 'manteau_spectre'],
    gloves: ['gants_vipere', 'gants_vipere', 'gants_nuit', 'gants_nuit', 'gants_vipere', 'gants_nuit', 'gants_nuit'],
    amulet: ['croc_ombre', 'talisman_vent', 'croc_ombre', 'croc_ombre', 'talisman_vent', 'croc_ombre', 'croc_ombre'],
    shield: [],
  },
};

const RARITY_COLOR: Record<Rarity, string> = { commun: '#A8A29E', peu_commun: '#22C55E', rare: '#38BDF8', epique: '#C084FC', legendaire: '#FACC15' };
const CLASS_SHORT: Record<BuildClassId, string> = { gladiateur: 'glad', berserker: 'bers', archer: 'rod', arcaniste: 'arca', assassin: 'assa' };
const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];

/** Niveau à partir duquel une pièce se porte : le sien, sinon celui de sa rareté. */
export const gearLevelOf = (g: { minLevel?: number; rarity: Rarity }) =>
  g.minLevel ?? ({ commun: 1, peu_commun: 3, rare: 6, epique: 12, legendaire: 20 } as Record<Rarity, number>)[g.rarity];

/** Une pièce générée pour ce rang, cette classe et cet emplacement. */
function makeTierPiece(classId: BuildClassId, slot: GearSlot, spec: TierSpec): GearDef {
  const w = SLOT_WEIGHT[slot];
  const recipe = RECIPES[classId][slot];
  const idx = spec.tier - 1;
  const stats: Partial<BruteStats> = { hp: Math.round((spec.hp * w.hp * CLASS_HP_MULT[classId]) / 2) * 2 };
  const pts = Math.max(1, Math.round(spec.points * w.pts));
  const keys = Object.keys(recipe.stats) as StatKey[];
  let left = pts;
  keys.forEach((k, i) => {
    const share = i === keys.length - 1 ? left : Math.min(left, Math.max(1, Math.round(pts * (recipe.stats[k] ?? 0))));
    if (share > 0) stats[k] = share;
    left -= share;
  });
  const [mat, trim] = TIER_PALETTE[classId][idx];
  const offhand = slot === 'shield' ? CLASS_OFFHAND[classId] : undefined;
  const g: GearDef = {
    id: `${CLASS_SHORT[classId]}_${slot}_t${spec.tier}`,
    name: `${SLOT_NOUN[classId][slot]} ${TIER_SUFFIX[classId][idx]}`,
    slot,
    rarity: spec.rarity,
    minLevel: TIER_LEVELS[slot][idx],
    allowedClasses: [classId],
    price: Math.round((spec.price * w.price) / 5) * 5,
    description: SLOT_FLAVOR[classId][slot],
    accentColor: RARITY_COLOR[spec.rarity],
    statBonuses: stats,
    tier: spec.tier,
    offhand,
    look: TIER_MODELS[classId][slot][idx],
    lookMat: mat,
    lookTrim: trim,
  };
  const amount = spec.sec * w.pts;
  applyEffect(g, recipe.effects[0], amount);
  applyEffect(g, recipe.effects[1], amount * 0.65);
  if (offhand === 'shield') g.comboPenalty = 0.06;
  return g;
}

/**
 * Tout l'équipement du jeu : les pièces existantes rendues à leur classe, puis, pour chaque classe et
 * chaque emplacement, une pièce générée à chaque rang que rien n'occupe encore.
 */
export function buildGear(base: Record<GearId, GearDef>): Record<GearId, GearDef> {
  const out: Record<GearId, GearDef> = {};
  for (const g0 of Object.values(base)) {
    let g: GearDef = { ...g0, ...(GEAR_PATCH[g0.id] ?? {}) };
    const home = GEAR_HOME[g.id];
    if (home) g.allowedClasses = [home];
    if (UNIVERSAL_GEAR.includes(g.id)) g.allowedClasses = undefined;
    const owner = g.allowedClasses?.length === 1 ? g.allowedClasses[0] : undefined;
    if (owner === 'arcaniste') {
      g = { ...g, statBonuses: toArcaneStats(g.statBonuses) };
      // La puissance des sorts est désormais portée d'abord par l'Intelligence.
      if (g.spellBoost) g.spellBoost = Math.max(0.04, round2(g.spellBoost * 0.5));
    }
    if (g.slot === 'shield' && !g.offhand) g.offhand = 'shield';
    out[g.id] = { ...g, price: calibrateItemPrice(g.price, g.rarity) };
  }
  for (const classId of CLASS_IDS) {
    for (const slot of SLOTS) {
      const own = Object.values(out).filter((g) => g.slot === slot && g.allowedClasses?.length === 1 && g.allowedClasses[0] === classId);
      for (const spec of GEAR_TIERS) {
        const taken = own.some((g) => gearLevelOf(g) >= spec.band[0] && gearLevelOf(g) <= spec.band[1]);
        if (taken) continue;
        const piece = makeTierPiece(classId, slot, spec);
        out[piece.id] = piece;
      }
    }
  }
  // Ajoute les 150 pièces thématiques multi-raretés (Commun -> Légendaire) pour enrichir le stuff de chaque classe.
  const expanded = buildExpandedGear();
  for (const piece of Object.values(expanded)) {
    if (!out[piece.id]) out[piece.id] = piece;
  }
  return out;
}

/* ============================================================================
 * Départ de chaque classe
 * ========================================================================== */

export const CLASS_STARTER: Record<
  BuildClassId,
  { weapon: WeaponId; secondaryWeapon: WeaponId; starterShield?: GearId; skill: SkillId; passiveSkill: SkillId; stats: BruteStats }
> = {
  gladiateur: { weapon: 'epee_large', secondaryWeapon: 'couteau', starterShield: 'rondache_bois', skill: 'charge_bouclier', passiveSkill: 'sixieme_sens', stats: { hp: 92, strength: 8, agility: 7, speed: 7, intelligence: 4 } },
  berserker: { weapon: 'massue', secondaryWeapon: 'couteau', skill: 'tourbillon_sang', passiveSkill: 'force_herculeenne', stats: { hp: 98, strength: 10, agility: 5, speed: 6, intelligence: 3 } },
  archer: { weapon: 'arc_court', secondaryWeapon: 'couteau', skill: 'volee_fleches', passiveSkill: 'instinct_chasseur', stats: { hp: 94, strength: 6, agility: 10, speed: 9, intelligence: 5 } },
  arcaniste: { weapon: 'baton_arcanique', secondaryWeapon: 'couteau', skill: 'boule_feu', passiveSkill: 'maitrise_arcanes', stats: { hp: 98, strength: 4, agility: 8, speed: 9, intelligence: 12 } },
  assassin: { weapon: 'couteau', secondaryWeapon: 'shurikens', skill: 'pas_ombre', passiveSkill: 'frappe_eclair', stats: { hp: 96, strength: 8, agility: 11, speed: 11, intelligence: 5 } },
};

/** Armes et sorts des champions, pris dans leur classe. */
export const BOSS_KIT: Record<string, { weapons: WeaponId[]; skills: SkillId[] }> = {
  boss_gorgon: { weapons: ['massue', 'marteau'], skills: ['force_herculeenne', 'tourbillon_sang', 'cri_guerre'] },
  boss_sylla: { weapons: ['arc_chasse', 'dards_chasse'], skills: ['instinct_chasseur', 'volee_fleches', 'piege_machoires'] },
  boss_pyrrhos: { weapons: ['grimoire_feu', 'baguette_braise'], skills: ['maitrise_arcanes', 'boule_feu', 'barriere_mana', 'nova_givre'] },
  boss_kurokage: { weapons: ['katana', 'lames_doubles', 'shurikens'], skills: ['frappe_eclair', 'ombre_mortelle', 'pas_ombre', 'lancer_dagues', 'bombe_fumigene'] },
  boss_valkyrie: { weapons: ['bouclier_pique', 'hallebarde'], skills: ['sixieme_sens', 'peau_renforcee', 'charge_bouclier', 'bouclier_aegis', 'coup_pommeau'] },
  boss_maximus: { weapons: ['espadon', 'marteau', 'hache'], skills: ['force_herculeenne', 'soif_sang', 'cuir_tanne', 'tourbillon_sang', 'brise_crane', 'cri_guerre', 'seisme'] },
  boss_boreas: { weapons: ['sceptre_givre', 'orbe_neant', 'grimoire_tempete'], skills: ['maitrise_arcanes', 'esprit_vif', 'orbe_gardien', 'nova_givre', 'meteore_arcanique', 'eclair_celeste', 'barriere_mana'] },
  boss_drakonis: { weapons: ['marteau_tonnerre', 'espadon_volcan', 'hache_orage'], skills: ['force_herculeenne', 'soif_sang', 'cuir_tanne', 'vampirisme', 'rage_berserk', 'seisme', 'decapitation', 'brise_crane', 'indomptable'] },
  boss_kronos: { weapons: ['lance_dragon', 'lame_immortel', 'lance_phenix'], skills: ['sixieme_sens', 'peau_renforcee', 'mur_acier', 'maitre_armes', 'second_souffle', 'lancer_bouclier', 'sentence_arene', 'bouclier_aegis', 'cri_ralliement'] },
};
