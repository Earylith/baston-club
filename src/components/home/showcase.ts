import { GEAR_LIST } from '../../game/catalog';
import { getClassBuilds } from '../../game/builds';
import { cleEnsemble } from '../../game/ink/tenues/commun';
import type { FighterPose } from '../../game/ink/pose';
import type { BruteAppearance, BuildClassId, EquippedGear, PetId, WeaponId } from '../../game/types';

/** Un combattant de vitrine : la tenue, l'arme et l'allure montrées sur l'accueil pour une voie. */
export interface Look {
  weapon: WeaponId;
  gear: EquippedGear;
  appearance: BruteAppearance;
  classId: BuildClassId;
  pet?: PetId;
}

const SKIN = { pale: '#F5CFA8', light: '#E6B185', tan: '#CE8F62', brown: '#A56B45', dark: '#7A492D', deep: '#56311F' };
const HAIR = { black: '#211915', brown: '#5B321C', auburn: '#9A5021', blond: '#D69A3A', red: '#C43824', white: '#DCD5C9', blue: '#3A4F66', plum: '#5D2E46' };

const BASE: Record<BuildClassId, Partial<BruteAppearance>> = {
  gladiateur: { outfitStyle: 'gladiator', build: 'balanced', primaryColor: '#C83E25', secondaryColor: '#E6B85C' },
  berserker: { outfitStyle: 'brawler', build: 'heavy', primaryColor: '#6E3770', secondaryColor: '#9A6B3E' },
  archer: { outfitStyle: 'nomad', build: 'agile', primaryColor: '#2E7D4F', secondaryColor: '#E6B85C' },
  arcaniste: { outfitStyle: 'tunic', build: 'agile', primaryColor: '#2C5D8F', secondaryColor: '#E8DCC5' },
  assassin: { outfitStyle: 'ronin', build: 'agile', primaryColor: '#3B332E', secondaryColor: '#8C2F1E' },
};

const sets = new Map<string, EquippedGear>();
/** Les pièces d'un ensemble ou d'une panoplie, par sa clé (« glad_v5 », « th_titan_4 »). */
export function gearOfSet(key: string): EquippedGear {
  let worn = sets.get(key);
  if (!worn) {
    worn = Object.fromEntries(GEAR_LIST.filter((g) => cleEnsemble(g.id) === key).map((g) => [g.slot, g.id])) as EquippedGear;
    sets.set(key, worn);
  }
  return worn;
}

type Spec = [weapon: WeaponId, set: string, look: Partial<BruteAppearance>, extra?: { shield?: string; pet?: PetId }];

const SPECS: Record<string, Spec> = {
  gladiateur_rempart: ['lance_olympe', 'glad_v4b', { skinColor: SKIN.light, hairStyle: 'spiky', hairColor: HAIR.brown }],
  gladiateur_duelliste: ['fleuret_aurore', 'th_danse_lame_3', { skinColor: SKIN.tan, hairStyle: 'ponytail', hairColor: HAIR.black, beardStyle: 'goatee' }],
  gladiateur_paladin: ['lame_aube', 'glad_v5', { skinColor: SKIN.brown, hairStyle: 'spiky', hairColor: HAIR.black }],
  gladiateur_colosse: ['enclume_titan', 'th_titan_4', { skinColor: SKIN.tan, hairStyle: 'bald', build: 'heavy' }],

  berserker_ravageur: ['fendeur_titans', 'bers_v5', { skinColor: SKIN.light, hairStyle: 'horned', hairColor: HAIR.red, beardStyle: 'viking' }],
  berserker_ecorcheur: ['haches_tempete', 'th_tempete_2', { skinColor: SKIN.dark, hairStyle: 'mohawk', hairColor: HAIR.black, warPaint: 'stripes' }],
  berserker_chaman: ['hache_esprits', 'th_fleau_2', { skinColor: SKIN.brown, hairStyle: 'braid', hairColor: HAIR.white }],
  berserker_ogre: ['colonne_brisee', 'th_immortel_4', { skinColor: SKIN.tan, hairStyle: 'bald', beardStyle: 'viking', hairColor: HAIR.auburn }],

  archer_tireur: ['arc_cristal_lunaire', 'rod_v5', { skinColor: SKIN.pale, hairStyle: 'braid', hairColor: HAIR.auburn }],
  archer_arbaletrier: ['baliste_poing', 'th_bourreau_3', { skinColor: SKIN.tan, hairStyle: 'shaggy', hairColor: HAIR.black }],
  archer_arcanique: ['arc_eclipse', 'th_lame_sort_4', { skinColor: SKIN.deep, hairStyle: 'braid', hairColor: HAIR.black }],
  archer_meute: ['arc_chasse_sauvage', 'th_dompteur_4', { skinColor: SKIN.light, hairStyle: 'braid', hairColor: HAIR.red }, { pet: 'loup' }],

  arcaniste_elementaliste: ['baton_soleil_zenith', 'arca_v4', { skinColor: SKIN.pale, hairStyle: 'ponytail', hairColor: HAIR.white }],
  arcaniste_mage_guerre: ['hallebarde_astrale', 'th_lame_sort_3', { skinColor: SKIN.brown, hairStyle: 'topknot', hairColor: HAIR.black }],
  arcaniste_chronomage: ['sceptre_heures', 'th_tempete_4', { skinColor: SKIN.light, hairStyle: 'ponytail', hairColor: HAIR.blond }],
  arcaniste_mage_sang: ['sceptre_coeur_noir', 'arca_t4', { skinColor: SKIN.pale, hairStyle: 'ponytail', hairColor: HAIR.plum }],

  assassin_ombre: ['lames_crepuscule', 'assa_v5', { skinColor: SKIN.tan, hairStyle: 'topknot', hairColor: HAIR.black }],
  assassin_boucher: ['lame_dernier_souffle', 'th_bourreau_4', { skinColor: SKIN.light, hairStyle: 'bald' }],
  assassin_empoisonneur: ['kriss_ames', 'th_fleau_4', { skinColor: SKIN.pale, hairStyle: 'ponytail', hairColor: HAIR.black }],
  assassin_vent: ['sabre_zephyr', 'th_tempete_3', { skinColor: SKIN.brown, hairStyle: 'mohawk', hairColor: HAIR.blue }],
};

const cache = new Map<string, Look>();

/** L'allure de vitrine d'une voie (`gladiateur_paladin`). */
export function lookOf(buildId: string): Look {
  const known = cache.get(buildId);
  if (known) return known;
  const classId = buildId.slice(0, buildId.indexOf('_')) as BuildClassId;
  const [weapon, set, look, extra] = SPECS[buildId] ?? SPECS[getClassBuilds(classId)[0].id];
  const made: Look = {
    weapon,
    classId,
    pet: extra?.pet,
    gear: gearOfSet(set),
    appearance: {
      skinColor: SKIN.light,
      hairStyle: 'spiky',
      hairColor: HAIR.black,
      accessory: 'none',
      beardStyle: 'none',
      warPaint: 'none',
      eyeColor: '#5A3820',
      ...BASE[classId],
      ...look,
    } as BruteAppearance,
  };
  cache.set(buildId, made);
  return made;
}

/** Une pose fixe : en garde par défaut, ou un instant d'une action (`act`, `actP`). */
export const still = (p: Partial<FighterPose> = {}): FighterPose => ({
  x: 0,
  y: 0,
  facing: 1,
  scaleX: 1,
  scaleY: 1,
  bodyLean: 0,
  walkCycle: 0,
  armSwing: -0.35,
  offArmAngle: 0,
  breath: 1.2,
  expression: 'idle',
  hitFlash: 0,
  furieAura: 0,
  netted: false,
  koAngle: 0,
  capeWave: 1.4,
  classCharges: 0,
  ...p,
});
