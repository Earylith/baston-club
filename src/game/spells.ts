import { BuildClassId, CombatEventType, ManualAction, ResourceKind, SkillId, WeaponId } from './types';

/**
 * Sorts et techniques actifs, décrits par des données : le moteur les exécute tous avec
 * la même règle, et leur fiche (coût, effets) est écrite à partir des mêmes chiffres.
 *
 * Ressource : l'arcaniste dépense du Mana, les quatre autres classes de l'Énergie.
 * Les recharges en tours ne concernent plus que les contrôles et quelques effets forts.
 */

/** Mana et Énergie (0 à 100). Réglés par simulation, voir EQUILIBRAGE.md. */
export const RESOURCE = {
  max: 100,
  /** Mana : presque plein au départ, il remonte lentement ; un tir de bâton en rend. */
  mana: { start: 90, regen: 6, intRegen: 3, staffHit: 8, guard: 10 },
  /** Énergie : à moitié ou presque au départ, elle remonte vite. */
  energy: { start: 45, regen: 12, intRegen: 2.5, guard: 10 },
  /** Dojo : une esquive rend un peu de ressource. */
  dojoDodge: 10,
  /** Plafond du bonus de régénération donné par l'équipement et les passifs. */
  maxBonusRegen: 12,
} as const;

/**
 * Force d'un sort ou d'une technique selon la réserve au moment de le lancer : une réserve pleine frappe
 * plus fort qu'une réserve à sec. La régénération, l'Économie et la Canalisation servent donc à chaque lancer.
 */
export const RESERVE_POWER = { empty: 0.8, full: 1.2 } as const;
export function reservePower(resource: number): number {
  const r = Math.max(0, Math.min(1, resource / RESOURCE.max));
  return RESERVE_POWER.empty + (RESERVE_POWER.full - RESERVE_POWER.empty) * r;
}

export const RESOURCE_META: Record<ResourceKind, { label: string; short: string; color: string; dark: string }> = {
  mana: { label: 'Mana', short: 'Mana', color: '#3B82F6', dark: '#1D4ED8' },
  energy: { label: 'Énergie', short: 'Énergie', color: '#EAB308', dark: '#A16207' },
};

export function resourceKindOf(classId: BuildClassId): ResourceKind {
  return classId === 'arcaniste' ? 'mana' : 'energy';
}

/** Part de l'Intelligence dans la base des sorts de l'arcaniste (le reste de ses effets est dans attributes.ts). */
export const INTELLIGENCE = {
  arcanePower: 0.62,
} as const;

/** Tir d'une arme arcanique (bâton, orbe, sceptre) : volontairement en retrait des sorts. */
export const ARCANE_SHOT_MULT = 0.7;
/** Coup d'une arme arcanique de contact (lame runique, faux d'âme) : il faut s'approcher, il vaut un vrai coup. */
export const ARCANE_MELEE_MULT = 0.95;

export type SpellSchool = 'arcane' | 'melee' | 'ranged' | 'utility';
export type SpellAi = 'damage' | 'heal' | 'shield' | 'control' | 'finisher' | 'mark' | 'buff' | 'cleanse' | 'tempo' | 'disarm';

export interface SpellSpec {
  id: SkillId;
  classId: BuildClassId | 'all';
  /** coût en mana (arcaniste) ou en énergie (autres) */
  cost: number;
  /** tours de recharge, pour les contrôles et les effets forts */
  cooldown?: number;
  /** une seule fois par combat */
  once?: boolean;
  school: SpellSchool;
  /** réglage de puissance, calé par simulation */
  power?: number;
  dmg?: { base: number; str?: number; agi?: number; spd?: number; ap?: number; rand?: number; min?: number };
  hits?: number;
  /** annoncé comme coup critique */
  crit?: boolean;
  /** Une Garde levée en retient une part (BLOCKED_SHARE.spell), sauf : pierce, elle ne compte pas ; break, elle saute, et le coup en profite */
  guard?: 'pierce' | 'break';
  guardFactor?: number;
  stripGuard?: boolean;
  posture?: number;
  /** les dégâts de posture profitent du bonus Brise-Garde du lanceur */
  postureScales?: boolean;
  burn?: number;
  bleed?: number;
  poison?: number;
  frost?: number;
  /** chance d'étourdir un tour (1 = assuré), sauf résistance */
  stun?: number;
  /** l'étourdissement ne joue que si la posture ne s'est pas brisée */
  stunIfNoBreak?: boolean;
  net?: number;
  silence?: number;
  mark?: { turns: number; bonus: number };
  disarm?: boolean;
  expose?: boolean;
  vulnerable?: boolean;
  healRatio?: number;
  healFromDmg?: number;
  barrier?: number;
  barrierCap?: number;
  guardSelf?: boolean;
  evade?: boolean;
  aegisTurns?: number;
  cleanse?: boolean;
  unstoppable?: number;
  /** Furie gagnée, au rythme normal de la jauge */
  rage?: number;
  /** Furie donnée d'un bloc (montant annoncé) */
  rageGrant?: number;
  charges?: number;
  postureSelf?: number;
  empower?: boolean;
  /** avance dans l'ordre des tours (100 = le sort ne coûte pas le tour ; au-delà, on rejoue plus d'une fois) */
  initiative?: number;
  venomCoat?: number;
  /** part de ses PV actuels que le lanceur sacrifie */
  selfDmg?: number;
  executeBonus?: number;
  vsControlled?: number;
  vsAfflicted?: number;
  perCharge?: number;
  event: CombatEventType;
  /** modèle d'arme lancé (événement « throw ») */
  projectile?: WeaponId;
  tint?: 'frost' | 'blood' | 'poison' | 'arcane';
  /** libellé court du bouton */
  label: string;
  color: string;
  accent: ManualAction['accent'];
  ai: SpellAi;
  /** phrase du journal de combat */
  text: (attacker: string, defender: string) => string;
}

const S = (spec: SpellSpec): SpellSpec => spec;

export const SPELL_SPECS: Record<SkillId, SpellSpec> = {
  /* ===================== Tous ===================== */
  potion_tragique: S({
    id: 'potion_tragique', classId: 'all', cost: 0, once: true, school: 'utility', healRatio: 0.32,
    event: 'potion', label: 'Fiole', color: '#10B981', accent: 'emerald', ai: 'heal',
    text: (a) => `${a} boit une Fiole de Survie`,
  }),

  /* ===================== Gladiateur ===================== */
  charge_bouclier: S({
    id: 'charge_bouclier', classId: 'gladiateur', cost: 40, cooldown: 3, school: 'melee', power: 1.1,
    dmg: { base: 16, str: 0.85, min: 6 }, guard: 'pierce', posture: 32, stun: 0.4, guardSelf: true, postureSelf: 18, charges: 1,
    event: 'shield_charge', label: 'Charge', color: '#FBBF24', accent: 'amber', ai: 'control',
    text: (a, d) => `${a} percute ${d} de tout son poids`,
  }),
  filet: S({
    id: 'filet', classId: 'gladiateur', cost: 25, cooldown: 5, school: 'melee', power: 2,
    dmg: { base: 7, min: 3 }, net: 1, vulnerable: true, charges: 1,
    event: 'net', label: 'Filet', color: '#38BDF8', accent: 'cyan', ai: 'control',
    text: (a, d) => `${a} jette son filet sur ${d}`,
  }),
  coup_pommeau: S({
    id: 'coup_pommeau', classId: 'gladiateur', cost: 30, school: 'melee', power: 1.7,
    dmg: { base: 10, str: 0.5, min: 4 }, disarm: true, posture: 30,
    event: 'heavy_attack', label: 'Pommeau', color: '#F59E0B', accent: 'amber', ai: 'disarm',
    text: (a, d) => `${a} frappe ${d} du pommeau`,
  }),
  lance_imperiale: S({
    id: 'lance_imperiale', classId: 'gladiateur', cost: 40, school: 'melee', power: 1.15,
    dmg: { base: 20, str: 0.96, min: 7 }, crit: true, guard: 'pierce', stripGuard: true, bleed: 2, rageGrant: 25, charges: 1,
    event: 'throw', projectile: 'lance', label: 'Javelot', color: '#F59E0B', accent: 'amber', ai: 'damage',
    text: (a, d) => `${a} transperce ${d} d’un javelot`,
  }),
  bouclier_aegis: S({
    id: 'bouclier_aegis', classId: 'gladiateur', cost: 40, cooldown: 4, school: 'utility',
    aegisTurns: 2, guardSelf: true, postureSelf: 18, charges: 2, rage: 28,
    event: 'aegis', label: 'Égide', color: '#FBBF24', accent: 'amber', ai: 'shield',
    text: (a) => `${a} se couvre de l’Égide de Fer`,
  }),
  cri_ralliement: S({
    id: 'cri_ralliement', classId: 'gladiateur', cost: 40, cooldown: 4, school: 'utility',
    healRatio: 0.24, cleanse: true, postureSelf: 30,
    event: 'buff', label: 'Ralliement', color: '#34D399', accent: 'emerald', ai: 'heal',
    text: (a) => `${a} se ressaisit et reprend son souffle`,
  }),
  sentence_arene: S({
    id: 'sentence_arene', classId: 'gladiateur', cost: 45, school: 'melee', power: 1.2,
    dmg: { base: 22, str: 1, min: 8 }, crit: true, vsControlled: 0.4,
    event: 'heavy_attack', label: 'Sentence', color: '#E11D48', accent: 'red', ai: 'damage',
    text: (a, d) => `${a} rend la sentence de l’arène sur ${d}`,
  }),
  lancer_bouclier: S({
    id: 'lancer_bouclier', classId: 'gladiateur', cost: 45, cooldown: 4, school: 'melee', power: 1,
    dmg: { base: 18, str: 0.8, min: 6 }, guard: 'pierce', stun: 1, posture: 30,
    event: 'throw', projectile: 'bouclier_pique', label: 'Lancer d’écu', color: '#FBBF24', accent: 'amber', ai: 'control',
    text: (a, d) => `${a} lance son bouclier à la tête de ${d}`,
  }),

  /* ===================== Berserker ===================== */
  tourbillon_sang: S({
    id: 'tourbillon_sang', classId: 'berserker', cost: 40, school: 'melee', power: 1.45,
    dmg: { base: 17, str: 0.88, min: 6 }, hits: 2, healFromDmg: 0.35, bleed: 3, charges: 2,
    event: 'blood_whirl', label: 'Tourbillon', color: '#DC2626', accent: 'red', ai: 'damage',
    text: (a, d) => `${a} lacère ${d} en tournoyant`,
  }),
  pacte_sang: S({
    id: 'pacte_sang', classId: 'berserker', cost: 15, school: 'utility',
    selfDmg: 0.06, empower: true, initiative: 60, charges: 2, rageGrant: 30,
    event: 'buff', label: 'Pacte', color: '#B91C1C', accent: 'red', ai: 'buff',
    text: (a) => `${a} verse son propre sang pour frapper plus fort`,
  }),
  cri_guerre: S({
    id: 'cri_guerre', classId: 'berserker', cost: 35, cooldown: 5, school: 'utility',
    stun: 1, vulnerable: true, charges: 1, rageGrant: 45,
    event: 'roar', label: 'Cri de guerre', color: '#FB923C', accent: 'amber', ai: 'control',
    text: (a, d) => `${a} pousse un cri qui fige ${d}`,
  }),
  lancer_hache: S({
    id: 'lancer_hache', classId: 'berserker', cost: 35, school: 'melee', power: 1.75,
    dmg: { base: 18, str: 0.8, min: 6 }, bleed: 3, posture: 20,
    event: 'throw', projectile: 'hache', label: 'Hache volante', color: '#EA580C', accent: 'amber', ai: 'damage',
    text: (a, d) => `${a} lance sa hache sur ${d}`,
  }),
  brise_crane: S({
    id: 'brise_crane', classId: 'berserker', cost: 50, school: 'melee', power: 1.55,
    dmg: { base: 22, str: 1.05, min: 8 }, crit: true, guard: 'break', guardFactor: 1.3, posture: 55, vulnerable: true, charges: 1,
    event: 'quake', label: 'Brise-Crâne', color: '#EA580C', accent: 'red', ai: 'damage',
    text: (a, d) => `${a} écrase ${d} d’un saut`,
  }),
  seisme: S({
    id: 'seisme', classId: 'berserker', cost: 50, cooldown: 4, school: 'melee', power: 1.3,
    dmg: { base: 22, str: 1.05, rand: 9 }, crit: true, guard: 'break', guardFactor: 1.25, posture: 46, postureScales: true, stun: 0.35, stunIfNoBreak: true,
    event: 'quake', label: 'Séisme', color: '#D97706', accent: 'amber', ai: 'damage',
    text: (a) => `${a} fissure l’arène`,
  }),
  decapitation: S({
    id: 'decapitation', classId: 'berserker', cost: 50, school: 'melee', power: 1.45,
    dmg: { base: 20, str: 0.9, min: 8 }, crit: true, executeBonus: 0.9,
    event: 'heavy_attack', label: 'Décapitation', color: '#991B1B', accent: 'red', ai: 'finisher',
    text: (a, d) => `${a} abat sa lame sur ${d}`,
  }),
  indomptable: S({
    id: 'indomptable', classId: 'berserker', cost: 35, cooldown: 5, school: 'utility',
    cleanse: true, unstoppable: 2, healRatio: 0.16, empower: true, charges: 1, rageGrant: 25,
    event: 'buff', label: 'Indomptable', color: '#F97316', accent: 'amber', ai: 'cleanse',
    text: (a) => `${a} refuse de plier`,
  }),

  /* ===================== Rôdeur ===================== */
  volee_fleches: S({
    id: 'volee_fleches', classId: 'archer', cost: 35, school: 'ranged', power: 2,
    dmg: { base: 15, agi: 0.68, spd: 0.25, min: 6 }, hits: 3, evade: true, charges: 2,
    event: 'arrow_volley', label: 'Volée', color: '#22C55E', accent: 'emerald', ai: 'damage',
    text: (a, d) => `${a} crible ${d} de trois flèches`,
  }),
  piege_machoires: S({
    id: 'piege_machoires', classId: 'archer', cost: 35, cooldown: 5, school: 'ranged', power: 1.4,
    dmg: { base: 8, agi: 0.3, min: 3 }, net: 1, bleed: 2,
    event: 'net', label: 'Piège', color: '#A3A3A3', accent: 'cyan', ai: 'control',
    text: (a, d) => `Le piège de ${a} se referme sur ${d}`,
  }),
  fleche_venin: S({
    id: 'fleche_venin', classId: 'archer', cost: 30, school: 'ranged', power: 2.3,
    dmg: { base: 12, agi: 0.55, min: 5 }, poison: 3, charges: 1,
    event: 'arrow', tint: 'poison', label: 'Flèche venin', color: '#84CC16', accent: 'emerald', ai: 'damage',
    text: (a, d) => `${a} plante une flèche empoisonnée dans ${d}`,
  }),
  roulade: S({
    id: 'roulade', classId: 'archer', cost: 25, school: 'utility',
    evade: true, initiative: 110, charges: 2,
    event: 'buff', label: 'Roulade', color: '#34D399', accent: 'emerald', ai: 'tempo',
    text: (a) => `${a} roule hors de portée`,
  }),
  tir_percant: S({
    id: 'tir_percant', classId: 'archer', cost: 45, school: 'ranged', power: 1.9,
    dmg: { base: 18, agi: 0.78, spd: 0.3, min: 7 }, crit: true, guard: 'pierce', stripGuard: true, perCharge: 0.1, bleed: 3, charges: 1,
    event: 'arrow', label: 'Tir perçant', color: '#059669', accent: 'emerald', ai: 'damage',
    text: (a, d) => `${a} décoche une flèche qui traverse la garde de ${d}`,
  }),
  fleche_givre: S({
    id: 'fleche_givre', classId: 'archer', cost: 35, school: 'ranged', power: 1.75,
    dmg: { base: 14, agi: 0.6, min: 5 }, frost: 3, posture: 20,
    event: 'arrow', tint: 'frost', label: 'Flèche givre', color: '#38BDF8', accent: 'cyan', ai: 'damage',
    text: (a, d) => `${a} gèle ${d} d’une flèche de givre`,
  }),
  marque_predateur: S({
    id: 'marque_predateur', classId: 'archer', cost: 30, cooldown: 5, school: 'utility',
    mark: { turns: 3, bonus: 0.28 }, initiative: 50, charges: 3,
    event: 'debuff', label: 'Marque', color: '#10B981', accent: 'emerald', ai: 'mark',
    text: (a, d) => `${a} désigne ${d} comme sa proie`,
  }),
  deluge_fleches: S({
    id: 'deluge_fleches', classId: 'archer', cost: 60, school: 'ranged', power: 2,
    dmg: { base: 24, agi: 0.95, spd: 0.35, min: 10 }, hits: 5, crit: true, bleed: 2,
    event: 'arrow_volley', label: 'Déluge', color: '#16A34A', accent: 'emerald', ai: 'damage',
    text: (a, d) => `${a} fait pleuvoir les flèches sur ${d}`,
  }),

  /* ===================== Arcaniste ===================== */
  boule_feu: S({
    id: 'boule_feu', classId: 'arcaniste', cost: 25, school: 'arcane', power: 1.45,
    dmg: { base: 15, ap: 1, rand: 6 }, burn: 2, charges: 1,
    event: 'fireball', label: 'Boule de feu', color: '#F97316', accent: 'purple', ai: 'damage',
    text: (a, d) => `${a} embrase ${d}`,
  }),
  barriere_mana: S({
    id: 'barriere_mana', classId: 'arcaniste', cost: 30, cooldown: 3, school: 'utility', power: 1.7,
    barrier: 0.17, barrierCap: 0.25, charges: 2, postureSelf: 16, rage: 14,
    event: 'mana_barrier', label: 'Barrière', color: '#38BDF8', accent: 'cyan', ai: 'shield',
    text: (a) => `${a} dresse une barrière de mana`,
  }),
  nova_givre: S({
    id: 'nova_givre', classId: 'arcaniste', cost: 32, cooldown: 2, school: 'arcane', power: 1.65,
    dmg: { base: 14, ap: 0.85, rand: 6 }, frost: 2, posture: 20, charges: 1,
    event: 'frost_nova', label: 'Nova de givre', color: '#38BDF8', accent: 'cyan', ai: 'damage',
    text: (a, d) => `${a} gèle ${d} dans une onde polaire`,
  }),
  traits_arcanes: S({
    id: 'traits_arcanes', classId: 'arcaniste', cost: 18, school: 'arcane', power: 2,
    dmg: { base: 9, ap: 0.62, rand: 4 }, hits: 3, guard: 'pierce', charges: 1,
    event: 'blade_rain', tint: 'arcane', label: 'Traits arcaniques', color: '#A855F7', accent: 'purple', ai: 'damage',
    text: (a, d) => `Trois traits de ${a} frappent ${d}`,
  }),
  meteore_arcanique: S({
    id: 'meteore_arcanique', classId: 'arcaniste', cost: 45, cooldown: 2, school: 'arcane', power: 1.65,
    dmg: { base: 17, ap: 0.9, min: 7 }, crit: true, guard: 'pierce', burn: 2, posture: 24, charges: 1,
    event: 'arcane_meteor', label: 'Météore', color: '#A855F7', accent: 'purple', ai: 'damage',
    text: (a, d) => `${a} fait tomber un météore sur ${d}`,
  }),
  siphon_vie: S({
    id: 'siphon_vie', classId: 'arcaniste', cost: 35, school: 'arcane', power: 1.65,
    dmg: { base: 12, ap: 0.7, min: 5 }, healFromDmg: 0.6, charges: 1,
    event: 'fireball', tint: 'blood', label: 'Siphon de vie', color: '#E11D48', accent: 'red', ai: 'damage',
    text: (a, d) => `${a} aspire la vie de ${d}`,
  }),
  eclair_celeste: S({
    id: 'eclair_celeste', classId: 'arcaniste', cost: 45, cooldown: 5, school: 'arcane', power: 1,
    dmg: { base: 16, ap: 0.9, rand: 7 }, crit: true, guard: 'pierce', stripGuard: true, stun: 0.75, charges: 1,
    event: 'lightning', label: 'Éclair', color: '#38BDF8', accent: 'cyan', ai: 'control',
    text: (a, d) => `${a} foudroie ${d}`,
  }),
  distorsion: S({
    id: 'distorsion', classId: 'arcaniste', cost: 55, cooldown: 8, school: 'utility',
    initiative: 170,
    event: 'buff', label: 'Distorsion', color: '#C084FC', accent: 'purple', ai: 'tempo',
    text: (a) => `${a} plie le temps et joue deux fois de suite`,
  }),
  sceau_silence: S({
    id: 'sceau_silence', classId: 'arcaniste', cost: 30, cooldown: 5, school: 'arcane', power: 3.4,
    dmg: { base: 8, ap: 0.4, min: 3 }, silence: 3, charges: 1,
    event: 'debuff', label: 'Sceau', color: '#818CF8', accent: 'purple', ai: 'control',
    text: (a, d) => `${a} scelle les techniques de ${d}`,
  }),

  /* ===================== Assassin ===================== */
  pas_ombre: S({
    id: 'pas_ombre', classId: 'assassin', cost: 35, school: 'melee', power: 1.25,
    dmg: { base: 17, agi: 0.74, spd: 0.46, min: 6 }, crit: true, evade: true, expose: true, charges: 2,
    event: 'shadow_step', label: 'Pas de l’ombre', color: '#06B6D4', accent: 'cyan', ai: 'damage',
    text: (a, d) => `${a} surgit dans le dos de ${d}`,
  }),
  lancer_dagues: S({
    id: 'lancer_dagues', classId: 'assassin', cost: 30, school: 'ranged', power: 1.7,
    dmg: { base: 12, agi: 0.5, spd: 0.3, min: 5 }, hits: 3, bleed: 2, charges: 1,
    event: 'throw', projectile: 'couteau', label: 'Dagues', color: '#94A3B8', accent: 'cyan', ai: 'damage',
    text: (a, d) => `${a} lance trois dagues sur ${d}`,
  }),
  bombe_fumigene: S({
    id: 'bombe_fumigene', classId: 'assassin', cost: 30, cooldown: 4, school: 'utility',
    evade: true, stripGuard: true, charges: 2, initiative: 100,
    event: 'buff', label: 'Fumigène', color: '#94A3B8', accent: 'cyan', ai: 'tempo',
    text: (a) => `${a} disparaît dans la fumée`,
  }),
  lame_venimeuse: S({
    id: 'lame_venimeuse', classId: 'assassin', cost: 40, school: 'melee', power: 0.85,
    dmg: { base: 14, agi: 0.65, spd: 0.35, min: 5 }, hits: 2, poison: 3, bleed: 2, venomCoat: 2, charges: 1,
    event: 'blade_rain', tint: 'poison', label: 'Entaille venin', color: '#22C55E', accent: 'emerald', ai: 'damage',
    text: (a, d) => `${a} entaille ${d} d’une lame empoisonnée`,
  }),
  pluie_lames: S({
    id: 'pluie_lames', classId: 'assassin', cost: 45, school: 'melee', power: 1.45,
    dmg: { base: 16, agi: 0.62, spd: 0.42, rand: 8 }, hits: 3, crit: true, guard: 'pierce', bleed: 3,
    event: 'blade_rain', label: 'Pluie de lames', color: '#C084FC', accent: 'purple', ai: 'damage',
    text: (a, d) => `Les lames de ${a} percent ${d}`,
  }),
  coup_bas: S({
    id: 'coup_bas', classId: 'assassin', cost: 40, cooldown: 5, school: 'melee', power: 0.9,
    dmg: { base: 10, agi: 0.45, min: 4 }, stun: 1,
    event: 'heavy_attack', label: 'Coup bas', color: '#0EA5E9', accent: 'cyan', ai: 'control',
    text: (a, d) => `${a} frappe ${d} là où ça fait mal`,
  }),
  marque_mort: S({
    id: 'marque_mort', classId: 'assassin', cost: 35, cooldown: 5, school: 'utility',
    mark: { turns: 3, bonus: 0.28 }, expose: true, initiative: 50,
    event: 'debuff', label: 'Marque de mort', color: '#7C3AED', accent: 'purple', ai: 'mark',
    text: (a, d) => `${a} appose la marque de mort sur ${d}`,
  }),
  danse_ombres: S({
    id: 'danse_ombres', classId: 'assassin', cost: 60, school: 'melee', power: 1.1,
    dmg: { base: 22, agi: 0.9, spd: 0.5, min: 10 }, hits: 4, crit: true, vsAfflicted: 0.35, evade: true,
    event: 'shadow_step', label: 'Danse des ombres', color: '#0284C7', accent: 'cyan', ai: 'damage',
    text: (a, d) => `${a} frappe ${d} de tous les côtés`,
  }),
};

export function getSpellSpec(id: SkillId): SpellSpec | undefined {
  return SPELL_SPECS[id];
}

/** À partir de cette avance, un sort fait rejouer aussitôt, deux fois de suite. */
const DOUBLE_TURN = 150;
const pct = (v: number) => `${Math.round(v * 100)} %`;
const turns = (n: number) => `${n} tour${n > 1 ? 's' : ''}`;

/** Fiche d'un sort : son coût et ses effets, écrits à partir des chiffres que le moteur applique. */
/** Deux mots sur ce que fait un sort, pour son bouton en combat. */
export function spellHint(spec: SpellSpec): string {
  const fx: string[] = [];
  if (spec.healRatio) fx.push(`Soin ${pct(spec.healRatio)}`);
  if (spec.barrier) fx.push(`Barrière ${pct(spec.barrier * (spec.power ?? 1))}`);
  if (spec.aegisTurns) fx.push(`Dôme ${spec.aegisTurns} t`);
  if (spec.initiative && spec.initiative >= DOUBLE_TURN) fx.push('Deux tours');
  if (spec.stun) fx.push('Étourdit');
  if (spec.net) fx.push('Immobilise');
  if (spec.silence) fx.push(`Silence ${spec.silence} t`);
  if (spec.disarm) fx.push('Désarme');
  if (spec.mark) fx.push(`Marque +${pct(spec.mark.bonus)}`);
  if (spec.guard === 'break') fx.push('Brise la Garde');
  if (spec.guard === 'pierce') fx.push('Ignore la Garde');
  if (spec.executeBonus) fx.push('Achève');
  if (spec.hits && spec.hits > 1) fx.push(`${spec.hits} coups`);
  if (spec.burn) fx.push('Brûlure');
  if (spec.bleed) fx.push('Saignement');
  if (spec.poison) fx.push('Poison');
  if (spec.frost) fx.push('Givre');
  if (spec.vulnerable) fx.push('Vulnérable');
  if (spec.expose) fx.push('Expose');
  if (spec.healFromDmg) fx.push('Vol de vie');
  if (spec.cleanse) fx.push('Purifie');
  if (spec.unstoppable) fx.push('Inarrêtable');
  if (spec.evade) fx.push('Esquive');
  if (spec.empower) fx.push('Coup +35 %');
  if (spec.venomCoat) fx.push('Arme empoisonnée');
  if (spec.rageGrant) fx.push(`+${spec.rageGrant} Furie`);
  if (spec.guardSelf && !spec.aegisTurns) fx.push('Garde');
  if (spec.posture && fx.length < 2) fx.push(`−${spec.posture} Posture`);
  if (fx.length === 0) fx.push(spec.dmg ? 'Dégâts' : 'Soutien');
  return fx.slice(0, 2).join(' · ');
}

export function describeSpell(spec: SpellSpec, chargeNames: [string, string] = ['charge', 'charges']): string {
  const head: string[] = [];
  if (spec.cost > 0) head.push(`Coût : ${spec.cost} ${spec.classId === 'all' ? 'Énergie ou Mana' : RESOURCE_META[resourceKindOf(spec.classId)].label}`);
  else head.push('Gratuit');
  if (spec.cooldown) head.push(`recharge ${turns(spec.cooldown)}`);
  if (spec.once) head.push('une fois par combat');

  const fx: string[] = [];
  if (spec.dmg) {
    const stats = [spec.dmg.str && 'Force', spec.dmg.agi && 'Agilité', spec.dmg.spd && 'Rapidité', spec.dmg.ap && 'Intelligence'].filter(Boolean);
    fx.push(`Dégâts${stats.length ? ` (${stats.join(' et ')})` : ''}${spec.hits && spec.hits > 1 ? ` en ${spec.hits} coups` : ''}`);
  }
  if (spec.guard === 'pierce') fx.push('ignore la Garde');
  if (spec.guard === 'break') fx.push(`brise la Garde (+${Math.round(((spec.guardFactor ?? 1.25) - 1) * 100)} % si elle était levée)`);
  if (spec.executeBonus) fx.push(`jusqu’à +${pct(spec.executeBonus)} sur une cible blessée`);
  if (spec.vsControlled) fx.push(`+${pct(spec.vsControlled)} sur une cible étourdie, piégée, gelée ou vulnérable`);
  if (spec.vsAfflicted) fx.push(`+${pct(spec.vsAfflicted)} sur une cible qui saigne, brûle ou est empoisonnée`);
  if (spec.perCharge) fx.push(`+${pct(spec.perCharge)} par ${chargeNames[0]}`);
  if (spec.posture) fx.push(`−${spec.posture} Posture`);
  if (spec.burn) fx.push(`Brûlure ${turns(spec.burn)}`);
  if (spec.bleed) fx.push(`Saignement ${turns(spec.bleed)}`);
  if (spec.poison) fx.push(`Poison ${turns(spec.poison)}`);
  if (spec.frost) fx.push(`Givre ${turns(spec.frost)}`);
  if (spec.stun) fx.push(spec.stun >= 1 ? 'étourdit 1 tour' : `étourdit 1 tour (${pct(spec.stun)})`);
  if (spec.net) fx.push(`immobilise ${turns(spec.net)}`);
  if (spec.silence) fx.push(`Silence ${turns(spec.silence)} (ni technique, ni spécial)`);
  if (spec.mark) fx.push(`la cible subit +${pct(spec.mark.bonus)} de dégâts pendant ${turns(spec.mark.turns)}`);
  if (spec.disarm) fx.push('désarme');
  if (spec.expose) fx.push('expose la cible (prochain coup critique)');
  if (spec.vulnerable) fx.push('rend vulnérable (+35 % au prochain coup)');
  if (spec.stripGuard && spec.guard !== 'break') fx.push('fait tomber la Garde');
  if (spec.healRatio) fx.push(`rend ${pct(spec.healRatio)} des PV`);
  if (spec.healFromDmg) fx.push(`rend ${pct(spec.healFromDmg)} des dégâts infligés`);
  if (spec.barrier) fx.push(`barrière de ${pct(spec.barrier * (spec.power ?? 1))} des PV (jusqu’à ${pct((spec.barrierCap ?? spec.barrier) * (spec.power ?? 1))})`);
  if (spec.aegisTurns) fx.push(`dôme qui bloque 65 % des coups pendant ${turns(spec.aegisTurns)}, contre assuré`);
  else if (spec.guardSelf) fx.push('lève la Garde');
  if (spec.evade) fx.push('esquive renforcée au prochain coup');
  if (spec.cleanse) fx.push('dissipe brûlure, poison, saignement et givre');
  if (spec.unstoppable) fx.push(`insensible aux contrôles ${turns(spec.unstoppable)}`);
  if (spec.empower) fx.push('prochain coup +35 %');
  if (spec.initiative) {
    fx.push(spec.initiative >= DOUBLE_TURN ? 'joue deux tours de suite' : spec.initiative >= 100 ? 'ne coûte pas le tour' : 'avance son prochain tour');
  }
  if (spec.venomCoat) fx.push(`arme empoisonnée ${turns(spec.venomCoat)}`);
  if (spec.selfDmg) fx.push(`coûte ${pct(spec.selfDmg)} de ses PV`);
  if (spec.rageGrant) fx.push(`+${spec.rageGrant} Furie`);
  if (spec.postureSelf) fx.push(`+${spec.postureSelf} Posture`);
  if (spec.charges) fx.push(`+${spec.charges} ${chargeNames[spec.charges > 1 ? 1 : 0]}`);
  const body = fx.join(', ');
  return `${head.join(' · ')}. ${body.charAt(0).toUpperCase()}${body.slice(1)}.`;
}
