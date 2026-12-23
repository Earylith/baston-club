/**
 * Les bonus qui s'additionnent en points. Un point vaut 0,01 dans le code ; 100 points donnent 50 %,
 * 200 en donnent 67 %, 300 en donnent 75 % (voir share dans attributes.ts). On les écrit donc sans
 * « % » : « +8 Critique » s'ajoute aux autres points de critique, ce n'est pas 8 % de chances de plus.
 */
export interface PointBonuses {
  critBonus?: number;
  critDamageBonus?: number;
  comboBonus?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  blockBonus?: number;
  damageReduction?: number;
  lifestealRatio?: number;
  reflectRatio?: number;
  spellBoost?: number;
}

export const POINT_LABEL: Record<keyof PointBonuses, string> = {
  blockBonus: 'Parade',
  counterBonus: 'Contre',
  dodgeBonus: 'Esquive',
  critBonus: 'Critique',
  critDamageBonus: 'Dégâts critiques',
  comboBonus: 'Combo',
  spellBoost: 'Puissance des sorts',
  damageReduction: 'Armure',
  lifestealRatio: 'Vol de vie',
  reflectRatio: 'Renvoi',
};
export const POINT_KEYS = Object.keys(POINT_LABEL) as (keyof PointBonuses)[];

/** 0,08 → « 8 » ; avec une décimale si on la demande : 0,0075 → « 0,8 ». */
export function points(v: number, digits = 0): string {
  return (Math.round(v * 100 * 10 ** digits) / 10 ** digits).toLocaleString('fr-FR', { maximumFractionDigits: digits });
}

/** « +8 Critique », « +5 Esquive »… une entrée par bonus présent. */
export function pointLines(b: PointBonuses, digits = 0): string[] {
  return POINT_KEYS.filter((k) => (b[k] ?? 0) !== 0).map(
    (k) => `${b[k]! > 0 ? '+' : '−'}${points(Math.abs(b[k]!), digits)} ${POINT_LABEL[k]}`
  );
}

/** Points donnés par les passifs : le moteur, la fiche et leurs textes lisent les mêmes. */
export const PASSIVE_POINTS = {
  instinct_chasseur: { critBonus: 0.12, critDamageBonus: 0.2 },
  oeil_lynx: { critBonus: 0.15 },
  ombre_mortelle: { critBonus: 0.12, critDamageBonus: 0.25 },
  felin: { dodgeBonus: 0.07 },
  ombre_fuyante: { dodgeBonus: 0.08 },
  tornade: { comboBonus: 0.35 },
  tir_jumele: { comboBonus: 0.3 },
  mur_acier: { blockBonus: 0.15 },
  sixieme_sens: { counterBonus: 0.3 },
  peau_renforcee: { damageReduction: 0.14 },
  soif_sang: { lifestealRatio: 0.16 },
  vampirisme: { lifestealRatio: 0.3 },
  maitrise_arcanes: { spellBoost: 0.15 },
} as const satisfies Record<string, PointBonuses>;

/** Par charge de classe : critique et esquive de l'Ombre, armure du Bastion, vol de vie de la Frénésie. */
export const CHARGE_POINTS = { shadowCrit: 0.05, shadowDodge: 0.04, bastionArmor: 0.05, frenzyLifesteal: 0.05 } as const;
/** Le Sanctuaire des Brasiers aiguise les contres. */
export const DOJO_COUNTER = 0.25;
