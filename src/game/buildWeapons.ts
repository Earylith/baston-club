import type { WeaponScaling } from './attributes';
import { BUILD_POWER, BUILDS } from './builds';
import type { PropertyMap } from './properties';
import type { BuildClassId, Rarity, WeaponDef, WeaponId } from './types';

/**
 * Armes de voie : quatre par voie non classique (niveaux 7 à 60), avec l'affinité de leur voie
 * (builds.ts) et des propriétés uniques (properties.ts). Leur dessin est dans ink/weaponArt.ts,
 * sous l'identifiant de l'arme.
 */
type W = Pick<WeaponDef, 'name' | 'type' | 'masteryFamily' | 'minLevel' | 'minDmg' | 'maxDmg' | 'speedBonus' | 'reach' | 'comboChance' | 'rarity' | 'description'> &
  Partial<WeaponDef>;

const RARITY_COLOR: Record<Rarity, string> = {
  commun: '#A8A29E',
  peu_commun: '#22C55E',
  rare: '#38BDF8',
  epique: '#C084FC',
  legendaire: '#FACC15',
};
const PRICE: Record<Rarity, (lvl: number) => number> = {
  commun: (l) => 80 + l * 8,
  peu_commun: (l) => 110 + l * 8,
  rare: (l) => 140 + l * 8.5,
  epique: (l) => 190 + l * 10,
  legendaire: (l) => 250 + l * 11.5,
};

const scale = (sc: WeaponScaling | undefined, k: number): WeaponScaling =>
  Object.fromEntries(Object.entries(sc ?? {}).map(([stat, v]) => [stat, Math.round(v * k * 100) / 100]));

function voie(build: string, list: Record<WeaponId, W>): [WeaponId, WeaponDef][] {
  const b = BUILDS[build];
  return Object.entries(list).map(([id, w], rang) => [
    id,
    {
      counterBonus: 0.08,
      blockBonus: 0.04,
      disarmChance: 0.06,
      throwable: w.type === 'ranged' || (w.type === 'arcane' && !w.melee),
      accentColor: RARITY_COLOR[w.rarity],
      price: Math.round(PRICE[w.rarity](w.minLevel ?? 1) / 5) * 5,
      allowedClasses: [b.classId as BuildClassId],
      scaling: scale(b.scaling, BUILD_POWER[build]?.[rang] ?? 1),
      build,
      ...(/^(arc_|arbalete_|grand_arc_|baliste_)/.test(id) ? { bow: true } : {}),
      ...w,
      id,
    } as WeaponDef,
  ]);
}

export const BUILD_WEAPONS: Record<WeaponId, WeaponDef> = Object.fromEntries([
  /* ==================== GLADIATEUR ==================== */
  ...voie('gladiateur_duelliste', {
    rapiere_arene: {
      name: 'Rapière d’Arène', type: 'blade', masteryFamily: 'blade', minLevel: 7, rarity: 'rare',
      minDmg: 15, maxDmg: 23, speedBonus: 4, reach: 1.5, comboChance: 0.3, blockBonus: 0.1, counterBonus: 0.26, disarmChance: 0.12,
      props: { contretemps: 0.2 },
      description: 'Une lame fine, tenue du bout des doigts. Elle attend l’erreur.',
    },
    rapiere_maitre: {
      name: 'Rapière du Maître d’Armes', type: 'blade', masteryFamily: 'blade', minLevel: 21, rarity: 'epique',
      minDmg: 21, maxDmg: 30, speedBonus: 4, reach: 1.55, comboChance: 0.32, blockBonus: 0.12, counterBonus: 0.3, disarmChance: 0.18,
      props: { riposte: 0.3 },
      description: 'Sa garde en coquille protège la main et arrache les armes.',
    },
    estoc_royal: {
      name: 'Estoc Royal', type: 'blade', masteryFamily: 'blade', minLevel: 39, rarity: 'epique',
      minDmg: 27, maxDmg: 38, speedBonus: 3, reach: 1.6, comboChance: 0.3, blockBonus: 0.12, counterBonus: 0.28, disarmChance: 0.12, inflictsBleed: true,
      props: { contretemps: 0.3, point_faible: 0.25 },
      description: 'Une pointe à quatre pans, faite pour passer entre deux plaques.',
    },
    fleuret_aurore: {
      name: 'Fleuret de l’Aurore', type: 'blade', masteryFamily: 'blade', minLevel: 57, rarity: 'legendaire',
      minDmg: 29, maxDmg: 41, speedBonus: 5, reach: 1.6, comboChance: 0.34, blockBonus: 0.14, counterBonus: 0.34, disarmChance: 0.2,
      props: { riposte: 0.4, contretemps: 0.3 },
      description: 'On ne voit que son reflet, puis la blessure.',
    },
  }),
  ...voie('gladiateur_paladin', {
    masse_benie: {
      name: 'Masse Bénie', type: 'blunt', masteryFamily: 'blunt', minLevel: 8, rarity: 'rare',
      minDmg: 16, maxDmg: 25, speedBonus: 1, reach: 1.4, comboChance: 0.18, blockBonus: 0.16, counterBonus: 0.12, extraPostureDmg: 8,
      props: { lame_sort: 0.2 },
      description: 'Une masse à ailettes gravée d’une prière sur chaque face.',
    },
    lame_consacree: {
      name: 'Lame Consacrée', type: 'blade', masteryFamily: 'blade', minLevel: 23, rarity: 'epique',
      minDmg: 22, maxDmg: 32, speedBonus: 1, reach: 1.5, comboChance: 0.24, blockBonus: 0.18, counterBonus: 0.16,
      props: { resonance: 0.15, lame_sort: 0.2 },
      description: 'Trempée neuf fois, relue neuf fois. Elle répond aux techniques.',
    },
    marteau_foi: {
      name: 'Marteau de la Foi', type: 'blunt', masteryFamily: 'blunt', minLevel: 41, rarity: 'epique',
      minDmg: 28, maxDmg: 39, speedBonus: 0, reach: 1.5, comboChance: 0.18, blockBonus: 0.16, counterBonus: 0.14, extraPostureDmg: 14, inflictsStun: true,
      props: { surcharge: 0.2, lame_sort: 0.25 },
      description: 'Le bélier d’un temple, remonté sur un manche de guerre.',
    },
    lame_aube: {
      name: 'Lame de l’Aube', type: 'blade', masteryFamily: 'blade', minLevel: 58, rarity: 'legendaire',
      minDmg: 31, maxDmg: 43, speedBonus: 2, reach: 1.6, comboChance: 0.26, blockBonus: 0.2, counterBonus: 0.18, inflictsBurn: true,
      props: { resonance: 0.2, lame_sort: 0.3, regain: 0.1 },
      description: 'Elle se lève avec son porteur, même quand il tombe.',
    },
  }),
  ...voie('gladiateur_colosse', {
    masse_fonte: {
      name: 'Masse de Fonte', type: 'blunt', masteryFamily: 'blunt', minLevel: 9, rarity: 'rare',
      minDmg: 17, maxDmg: 26, speedBonus: -2, reach: 1.4, comboChance: 0.14, blockBonus: 0.12, extraPostureDmg: 12,
      props: { poids: 0.005 },
      description: 'Un bloc de fonte au bout d’un manche. Il faut être bâti pour.',
    },
    belier_poing: {
      name: 'Bélier de Poing', type: 'blunt', masteryFamily: 'blunt', minLevel: 22, rarity: 'epique',
      minDmg: 22, maxDmg: 33, speedBonus: -1, reach: 1.1, comboChance: 0.18, blockBonus: 0.12, counterBonus: 0.12, guardBreak: true, extraPostureDmg: 12,
      props: { poids: 0.005, represailles: 0.15 },
      description: 'Une tête de bélier montée sur le poing : elle pare et enfonce.',
    },
    masse_montagne: {
      name: 'Masse de la Montagne', type: 'blunt', masteryFamily: 'blunt', minLevel: 40, rarity: 'epique',
      minDmg: 29, maxDmg: 40, speedBonus: -2, reach: 1.5, comboChance: 0.14, blockBonus: 0.14, extraPostureDmg: 18,
      props: { poids: 0.007, dernier_rempart: 0.08 },
      description: 'Une tête de granit cerclée de fer.',
    },
    enclume_titan: {
      name: 'Enclume du Titan', type: 'blunt', masteryFamily: 'blunt', minLevel: 60, rarity: 'legendaire',
      minDmg: 33, maxDmg: 46, speedBonus: -3, reach: 1.5, comboChance: 0.12, blockBonus: 0.1, guardBreak: true, extraPostureDmg: 22,
      props: { poids: 0.006, dernier_rempart: 0.07 },
      description: 'L’enclume elle-même. Le forgeron n’en avait plus besoin.',
    },
  }),

  /* ==================== BERSERKER ==================== */
  ...voie('berserker_ecorcheur', {
    hachettes_jumelles: {
      name: 'Hachettes Jumelles', type: 'blade', masteryFamily: 'axe', minLevel: 7, rarity: 'rare',
      minDmg: 11, maxDmg: 16, speedBonus: 3, reach: 1.15, comboChance: 0.4, counterBonus: 0.1, guaranteedDouble: true, inflictsBleed: true,
      props: { rafale: 0.15 },
      description: 'Une dans chaque main : toujours deux coups.',
    },
    serpes_guerre: {
      name: 'Serpes de Guerre', type: 'blade', masteryFamily: 'axe', minLevel: 21, rarity: 'epique',
      minDmg: 15, maxDmg: 21, speedBonus: 3, reach: 1.15, comboChance: 0.42, counterBonus: 0.12, disarmChance: 0.1, guaranteedDouble: true, inflictsBleed: true,
      props: { acharnement: 0.15 },
      description: 'Des outils de moisson. Ils accrochent, puis ils tirent.',
    },
    griffes_tigre: {
      name: 'Griffes du Tigre', type: 'blade', masteryFamily: 'axe', minLevel: 39, rarity: 'epique',
      minDmg: 18, maxDmg: 25, speedBonus: 4, reach: 1.1, comboChance: 0.46, counterBonus: 0.12, guaranteedDouble: true, inflictsBleed: true,
      props: { rafale: 0.25, elan: 0.02 },
      description: 'Trois lames courbes par poing, sur un gant de cuir rayé.',
    },
    haches_tempete: {
      name: 'Haches de la Tempête', type: 'blade', masteryFamily: 'axe', minLevel: 57, rarity: 'legendaire',
      minDmg: 22, maxDmg: 31, speedBonus: 4, reach: 1.2, comboChance: 0.48, counterBonus: 0.14, guaranteedDouble: true, inflictsBleed: true,
      props: { acharnement: 0.2, rafale: 0.3 },
      description: 'On entend la seconde avant d’avoir vu la première.',
    },
  }),
  ...voie('berserker_chaman', {
    masse_os_graves: {
      name: 'Masse d’Os Gravés', type: 'blunt', masteryFamily: 'blunt', minLevel: 8, rarity: 'rare',
      minDmg: 17, maxDmg: 26, speedBonus: -1, reach: 1.35, comboChance: 0.18, inflictsPoison: true,
      props: { contagion: 0.2 },
      description: 'Un crâne lesté, des signes au couteau, un poison dans chaque trait.',
    },
    hache_rituel: {
      name: 'Hache Rituelle', type: 'blade', masteryFamily: 'axe', minLevel: 23, rarity: 'epique',
      minDmg: 24, maxDmg: 35, speedBonus: -1, reach: 1.5, comboChance: 0.18, disarmChance: 0.12, inflictsBurn: true,
      props: { contagion: 0.2, lame_sort: 0.2 },
      description: 'Son fer porte les signes du feu. Ils rougissent quand il parle.',
    },
    totem_ancetres: {
      name: 'Totem des Ancêtres', type: 'blunt', masteryFamily: 'blunt', minLevel: 41, rarity: 'epique',
      minDmg: 29, maxDmg: 41, speedBonus: -2, reach: 1.6, comboChance: 0.14, disarmChance: 0.14, inflictsPoison: true, extraPostureDmg: 14,
      props: { surcharge: 0.2, siphon: 0.14 },
      description: 'Trois visages sculptés, qui frappent ensemble.',
    },
    hache_esprits: {
      name: 'Hache des Esprits', type: 'blade', masteryFamily: 'axe', minLevel: 58, rarity: 'legendaire',
      minDmg: 32, maxDmg: 45, speedBonus: -1, reach: 1.6, comboChance: 0.18, disarmChance: 0.14, inflictsBurn: true, inflictsPoison: true,
      props: { contagion: 0.25, siphon: 0.18 },
      description: 'Son tranchant est fait de tous ceux qui l’ont portée.',
    },
  }),
  ...voie('berserker_ogre', {
    femur_geant: {
      name: 'Fémur de Géant', type: 'blunt', masteryFamily: 'blunt', minLevel: 9, rarity: 'rare',
      minDmg: 15, maxDmg: 23, speedBonus: -3, reach: 1.5, comboChance: 0.12, extraPostureDmg: 14,
      props: { poids: 0.004 },
      description: 'Le géant n’en avait plus l’usage.',
    },
    gourdin_ogre: {
      name: 'Gourdin de l’Ogre', type: 'blunt', masteryFamily: 'blunt', minLevel: 22, rarity: 'epique',
      minDmg: 25, maxDmg: 37, speedBonus: -3, reach: 1.5, comboChance: 0.12, guardBreak: true, extraPostureDmg: 16,
      props: { poids: 0.006, sang_bouillant: 0.15 },
      description: 'Un tronc, des clous, une anse de corde.',
    },
    ancre_naufrage: {
      name: 'Ancre du Naufrage', type: 'blunt', masteryFamily: 'blunt', minLevel: 40, rarity: 'epique',
      minDmg: 32, maxDmg: 44, speedBonus: -4, reach: 1.7, comboChance: 0.1, disarmChance: 0.16, guardBreak: true, extraPostureDmg: 20,
      props: { poids: 0.007, cogneur: 0.15 },
      description: 'Elle a coulé un navire. Un homme, ce n’est rien.',
    },
    colonne_brisee: {
      name: 'Colonne Brisée', type: 'blunt', masteryFamily: 'blunt', minLevel: 60, rarity: 'legendaire',
      minDmg: 32, maxDmg: 45, speedBonus: -4, reach: 1.7, comboChance: 0.1, disarmChance: 0.16, guardBreak: true, extraPostureDmg: 24,
      props: { poids: 0.005, sang_bouillant: 0.1 },
      description: 'Un morceau du temple, arraché à mains nues.',
    },
  }),

  /* ==================== RÔDEUR ==================== */
  ...voie('archer_arbaletrier', {
    arc_ours: {
      name: 'Arc de l’Ours', type: 'ranged', masteryFamily: 'ranged', minLevel: 7, rarity: 'rare',
      minDmg: 17, maxDmg: 26, speedBonus: 1, reach: 2.8, comboChance: 0.18, extraPostureDmg: 6,
      props: { cogneur: 0.15 },
      description: 'Trop raide pour la plupart des bras.',
    },
    arbalete_treuil: {
      name: 'Arbalète à Treuil', type: 'ranged', masteryFamily: 'ranged', minLevel: 21, rarity: 'epique',
      minDmg: 24, maxDmg: 36, speedBonus: -1, reach: 2.8, comboChance: 0.14, guardBreak: true, extraPostureDmg: 12,
      props: { point_faible: 0.3 },
      description: 'Dix tours de manivelle, un seul carreau, un trou net.',
    },
    grand_arc_if: {
      name: 'Grand Arc d’If', type: 'ranged', masteryFamily: 'ranged', minLevel: 39, rarity: 'epique',
      minDmg: 30, maxDmg: 42, speedBonus: 0, reach: 3, comboChance: 0.18, extraPostureDmg: 10,
      props: { cogneur: 0.2, execution: 0.12 },
      description: 'Plus haut que son archer. La flèche traverse le bouclier et l’homme.',
    },
    baliste_poing: {
      name: 'Baliste de Poing', type: 'ranged', masteryFamily: 'ranged', minLevel: 57, rarity: 'legendaire',
      minDmg: 34, maxDmg: 48, speedBonus: -2, reach: 2.8, comboChance: 0.12, guardBreak: true, extraPostureDmg: 18,
      props: { cogneur: 0.25, point_faible: 0.4 },
      description: 'Démontée d’un rempart, remontée sur un avant-bras.',
    },
  }),
  ...voie('archer_arcanique', {
    arc_runes: {
      name: 'Arc Gravé de Runes', type: 'ranged', masteryFamily: 'ranged', minLevel: 8, rarity: 'rare',
      minDmg: 15, maxDmg: 23, speedBonus: 3, reach: 2.8, comboChance: 0.26, inflictsBurn: true,
      props: { lame_sort: 0.2 },
      description: 'Chaque branche porte une rune de feu.',
    },
    arc_esprits: {
      name: 'Arc des Esprits', type: 'ranged', masteryFamily: 'ranged', minLevel: 23, rarity: 'epique',
      minDmg: 21, maxDmg: 31, speedBonus: 3, reach: 2.8, comboChance: 0.28, inflictsPoison: true,
      props: { contagion: 0.2 },
      description: 'Le bois d’un arbre mort, tendu d’un cheveu.',
    },
    arc_constellation: {
      name: 'Arc des Constellations', type: 'ranged', masteryFamily: 'ranged', minLevel: 41, rarity: 'epique',
      minDmg: 26, maxDmg: 37, speedBonus: 4, reach: 3, comboChance: 0.3, inflictsFrost: true,
      props: { resonance: 0.2, lame_sort: 0.2 },
      description: 'Ses points d’argent dessinent le ciel du nord.',
    },
    arc_eclipse: {
      name: 'Arc de l’Éclipse', type: 'ranged', masteryFamily: 'ranged', minLevel: 58, rarity: 'legendaire',
      minDmg: 28, maxDmg: 40, speedBonus: 4, reach: 3, comboChance: 0.32, inflictsBurn: true, inflictsPoison: true,
      props: { contagion: 0.3, surcharge: 0.2 },
      description: 'La flèche part noire et arrive en feu.',
    },
  }),
  ...voie('archer_meute', {
    arc_meute: {
      name: 'Arc de la Meute', type: 'ranged', masteryFamily: 'ranged', minLevel: 9, rarity: 'rare',
      minDmg: 9, maxDmg: 14, speedBonus: 3, reach: 2.8, comboChance: 0.16, inflictsBleed: true,
      props: { dompteur: 0.3 },
      description: 'Garni de fourrure : l’animal reconnaît l’odeur.',
    },
    epieu_veneur: {
      name: 'Épieu du Veneur', type: 'ranged', visualKey: 'lance', masteryFamily: 'ranged', minLevel: 22, rarity: 'epique',
      minDmg: 12, maxDmg: 18, speedBonus: 1, reach: 2.6, comboChance: 0.2, blockBonus: 0.08, counterBonus: 0.14, inflictsBleed: true,
      props: { dompteur: 0.3, premier_sang: 0.08 },
      description: 'On le lance le premier. Le fauve suit.',
    },
    arc_croc: {
      name: 'Arc à Crocs', type: 'ranged', masteryFamily: 'ranged', minLevel: 40, rarity: 'epique',
      minDmg: 26, maxDmg: 37, speedBonus: 3, reach: 2.9, comboChance: 0.28, inflictsBleed: true,
      props: { dompteur: 0.4, acharnement: 0.12 },
      description: 'Deux défenses liées en leur milieu.',
    },
    arc_chasse_sauvage: {
      name: 'Arc de la Chasse Sauvage', type: 'ranged', masteryFamily: 'ranged', minLevel: 60, rarity: 'legendaire',
      minDmg: 17, maxDmg: 25, speedBonus: 4, reach: 3, comboChance: 0.26, inflictsBleed: true,
      props: { dompteur: 0.42, acharnement: 0.1 },
      description: 'Des bois de cerf. Quand il se tend, la meute se tait.',
    },
  }),

  /* ==================== ARCANISTE ==================== */
  ...voie('arcaniste_mage_guerre', {
    lame_gravee: {
      name: 'Lame Gravée', type: 'arcane', melee: true, masteryFamily: 'arcane', minLevel: 7, rarity: 'rare',
      minDmg: 16, maxDmg: 25, speedBonus: 1, reach: 1.45, comboChance: 0.24, blockBonus: 0.1, counterBonus: 0.12,
      props: { lame_sort: 0.25 },
      description: 'Une épée courte dont la gouttière est une formule.',
    },
    marteau_arcanes: {
      name: 'Marteau d’Arcanes', type: 'arcane', melee: true, masteryFamily: 'arcane', minLevel: 21, rarity: 'epique',
      minDmg: 23, maxDmg: 34, speedBonus: -1, reach: 1.5, comboChance: 0.16, blockBonus: 0.1, guardBreak: true, extraPostureDmg: 12,
      props: { lame_sort: 0.3 },
      description: 'Un cristal serti dans une tête d’acier. Il rend ce qu’on y a mis.',
    },
    espadon_sortilege: {
      name: 'Espadon des Sortilèges', type: 'arcane', melee: true, masteryFamily: 'arcane', minLevel: 39, rarity: 'epique',
      minDmg: 28, maxDmg: 40, speedBonus: 0, reach: 1.7, comboChance: 0.2, blockBonus: 0.12, inflictsBurn: true,
      props: { canalisation: 4, lame_sort: 0.35 },
      description: 'La lame s’ouvre en deux pour laisser passer le sort.',
    },
    hallebarde_astrale: {
      name: 'Hallebarde Astrale', type: 'arcane', melee: true, masteryFamily: 'arcane', minLevel: 57, rarity: 'legendaire',
      minDmg: 31, maxDmg: 44, speedBonus: 1, reach: 1.9, comboChance: 0.22, blockBonus: 0.14, counterBonus: 0.16, inflictsFrost: true,
      props: { lame_sort: 0.45, resonance: 0.2 },
      description: 'Son fer est un croissant de météorite.',
    },
  }),
  ...voie('arcaniste_chronomage', {
    sablier_poche: {
      name: 'Bâton au Sablier', type: 'arcane', masteryFamily: 'arcane', minLevel: 8, rarity: 'rare',
      minDmg: 8, maxDmg: 13, speedBonus: 5, reach: 2.8, comboChance: 0.3,
      props: { elan: 0.02 },
      description: 'Le sable monte quand on le retourne.',
    },
    baton_pendule: {
      name: 'Bâton-Pendule', type: 'arcane', masteryFamily: 'arcane', minLevel: 23, rarity: 'epique',
      minDmg: 19, maxDmg: 28, speedBonus: 5, reach: 2.9, comboChance: 0.32,
      props: { economie: 0.1, elan: 0.02 },
      description: 'Le balancier donne le rythme, le mage le devance.',
    },
    aiguilles_temps: {
      name: 'Aiguilles du Temps', type: 'arcane', masteryFamily: 'arcane', minLevel: 41, rarity: 'epique',
      minDmg: 23, maxDmg: 32, speedBonus: 6, reach: 2.8, comboChance: 0.36,
      props: { elan: 0.03, canalisation: 3 },
      description: 'Arrachées à l’horloge d’une cathédrale.',
    },
    sceptre_heures: {
      name: 'Sceptre des Heures', type: 'arcane', masteryFamily: 'arcane', minLevel: 58, rarity: 'legendaire',
      minDmg: 26, maxDmg: 37, speedBonus: 6, reach: 3, comboChance: 0.36, inflictsFrost: true,
      props: { economie: 0.18, elan: 0.03 },
      description: 'Douze pointes. À la treizième, le combat est fini.',
    },
  }),
  ...voie('arcaniste_mage_sang', {
    baton_veines: {
      name: 'Bâton Veineux', type: 'arcane', masteryFamily: 'arcane', minLevel: 9, rarity: 'rare',
      minDmg: 7, maxDmg: 11, speedBonus: 2, reach: 2.8, comboChance: 0.24, inflictsBleed: true,
      props: { siphon: 0.06 },
      description: 'Un bois rouge qui bat au rythme du porteur.',
    },
    grimoire_chair: {
      name: 'Grimoire de Chair', type: 'arcane', visualKey: 'grimoire_astral', masteryFamily: 'arcane', minLevel: 22, rarity: 'epique',
      minDmg: 15, maxDmg: 22, speedBonus: 2, reach: 2.8, comboChance: 0.24, inflictsBleed: true, lifestealRatio: 0.02,
      props: { barriere: 0.02, siphon: 0.08 },
      description: 'Il se referme tout seul. Il ne faut pas y laisser les doigts.',
    },
    faux_sang: {
      name: 'Faux du Sang', type: 'arcane', melee: true, masteryFamily: 'arcane', minLevel: 40, rarity: 'epique',
      minDmg: 23, maxDmg: 33, speedBonus: 1, reach: 1.7, comboChance: 0.22, inflictsBleed: true, lifestealRatio: 0.04,
      props: { regain: 0.05, siphon: 0.12 },
      description: 'Elle ne coupe pas : elle prélève.',
    },
    sceptre_coeur_noir: {
      name: 'Sceptre du Cœur Noir', type: 'arcane', masteryFamily: 'arcane', minLevel: 60, rarity: 'legendaire',
      minDmg: 25, maxDmg: 36, speedBonus: 3, reach: 3, comboChance: 0.28, inflictsBleed: true, lifestealRatio: 0.04,
      props: { siphon: 0.16, barriere: 0.04 },
      description: 'Un cœur de pierre enserré dans des épines. Il bat encore.',
    },
  }),

  /* ==================== ASSASSIN ==================== */
  ...voie('assassin_boucher', {
    couperet: {
      name: 'Couperet', type: 'blade', masteryFamily: 'blade', minLevel: 7, rarity: 'rare',
      minDmg: 18, maxDmg: 27, speedBonus: 0, reach: 1.25, comboChance: 0.22, counterBonus: 0.12,
      props: { execution: 0.15 },
      description: 'Il en a vu d’autres.',
    },
    hachoir_abattoir: {
      name: 'Hachoir de l’Abattoir', type: 'blade', masteryFamily: 'blade', minLevel: 21, rarity: 'epique',
      minDmg: 25, maxDmg: 36, speedBonus: 0, reach: 1.3, comboChance: 0.22, counterBonus: 0.12, disarmChance: 0.12, inflictsBleed: true,
      props: { cogneur: 0.15, execution: 0.12 },
      description: 'Le crochet attrape, la lame tombe.',
    },
    tranchoir_noir: {
      name: 'Tranchoir Noir', type: 'blade', masteryFamily: 'blade', minLevel: 39, rarity: 'epique',
      minDmg: 30, maxDmg: 42, speedBonus: 0, reach: 1.45, comboChance: 0.22, counterBonus: 0.14, disarmChance: 0.14, inflictsBleed: true,
      props: { execution: 0.2, point_faible: 0.3 },
      description: 'Une plaque d’acier noirci, affûtée d’un seul côté.',
    },
    lame_dernier_souffle: {
      name: 'Lame du Dernier Souffle', type: 'blade', masteryFamily: 'blade', minLevel: 57, rarity: 'legendaire',
      minDmg: 33, maxDmg: 47, speedBonus: 1, reach: 1.6, comboChance: 0.24, counterBonus: 0.16, disarmChance: 0.16, inflictsBleed: true,
      props: { execution: 0.3, cogneur: 0.2 },
      description: 'Elle ne sert qu’une fois par adversaire.',
    },
  }),
  ...voie('assassin_empoisonneur', {
    aiguilles_fiel: {
      name: 'Stylet de Fiel', type: 'blade', masteryFamily: 'blade', minLevel: 8, rarity: 'rare',
      minDmg: 5, maxDmg: 7, speedBonus: 3, reach: 1.1, comboChance: 0.26, counterBonus: 0.08, inflictsPoison: true,
      props: { contagion: 0.05 },
      description: 'Une aiguille creuse, une fiole dans le manche.',
    },
    dague_rituel: {
      name: 'Dague Rituelle', type: 'blade', masteryFamily: 'blade', minLevel: 23, rarity: 'epique',
      minDmg: 15, maxDmg: 22, speedBonus: 5, reach: 1.2, comboChance: 0.34, counterBonus: 0.16, inflictsPoison: true,
      props: { contagion: 0.08, lame_sort: 0.1 },
      description: 'La lame ondule, le poison coule dans les creux.',
    },
    dards_scorpion: {
      name: 'Dards du Scorpion', type: 'blade', masteryFamily: 'blade', minLevel: 41, rarity: 'epique',
      minDmg: 15, maxDmg: 21, speedBonus: 5, reach: 1.15, comboChance: 0.44, counterBonus: 0.16, guaranteedDouble: true, inflictsPoison: true,
      props: { siphon: 0.12, contagion: 0.12 },
      description: 'Deux crochets, deux piqûres.',
    },
    kriss_ames: {
      name: 'Kriss des Âmes', type: 'blade', masteryFamily: 'blade', minLevel: 58, rarity: 'legendaire',
      minDmg: 20, maxDmg: 29, speedBonus: 4, reach: 1.3, comboChance: 0.36, counterBonus: 0.18, inflictsPoison: true,
      props: { contagion: 0.1, siphon: 0.08 },
      description: 'Il boit la vie goutte à goutte et en rend la moitié.',
    },
  }),
  ...voie('assassin_vent', {
    lames_brise: {
      name: 'Lames de Brise', type: 'blade', masteryFamily: 'blade', minLevel: 9, rarity: 'rare',
      minDmg: 4, maxDmg: 6, speedBonus: 3, reach: 1.15, comboChance: 0.18, counterBonus: 0.06, guaranteedDouble: true,
      props: { elan: 0.01 },
      description: 'Si minces qu’elles sifflent.',
    },
    aiguille_vent: {
      name: 'Aiguille du Vent', type: 'blade', masteryFamily: 'blade', minLevel: 22, rarity: 'epique',
      minDmg: 12, maxDmg: 17, speedBonus: 5, reach: 1.35, comboChance: 0.28, counterBonus: 0.1,
      props: { rafale: 0.15 },
      description: 'Une lame droite, sans garde, sans poids.',
    },
    eventails_ouragan: {
      name: 'Éventails d’Ouragan', type: 'exotic', masteryFamily: 'blade', minLevel: 40, rarity: 'epique',
      minDmg: 11, maxDmg: 16, speedBonus: 7, reach: 1.25, comboChance: 0.34, blockBonus: 0.1, counterBonus: 0.1, guaranteedDouble: true,
      props: { elan: 0.025, rafale: 0.15 },
      description: 'Ouverts, ils parent. Refermés, ils tranchent.',
    },
    sabre_zephyr: {
      name: 'Sabre du Zéphyr', type: 'blade', masteryFamily: 'blade', minLevel: 60, rarity: 'legendaire',
      minDmg: 14, maxDmg: 20, speedBonus: 6, reach: 1.45, comboChance: 0.3, counterBonus: 0.12,
      props: { elan: 0.015, rafale: 0.12 },
      description: 'On l’entend quand il est déjà rentré au fourreau.',
    },
  }),
]);

/**
 * Propriétés uniques données aux armes épiques et légendaires qui existaient déjà : rien ne leur est
 * retiré, elles gagnent un caractère.
 */
export const WEAPON_PROPS: Record<WeaponId, PropertyMap> = {
  // Gladiateur
  bouclier_pique: { represailles: 0.25 },
  glaive_pretoriens: { represailles: 0.12 },
  trident: { riposte: 0.12 },
  spatha_centurion: { represailles: 0.15 },
  hallebarde: { riposte: 0.2 },
  morgenstern_legion: { briseur: 0.12 },
  lance_dragon: { premier_sang: 0.12 },
  trident_poseidon: { tenacite: 0.1 },
  lame_runique_rempart: { dernier_rempart: 0.08 },
  hallebarde_imperiale: { riposte: 0.25 },
  lance_phenix: { regain: 0.1 },
  glaive_solaire: { acharnement: 0.15 },
  lance_solaire_champion: { premier_sang: 0.18 },
  lame_immortel: { dernier_rempart: 0.12 },
  lance_olympe: { riposte: 0.3 },
  relique_arene: { surcharge: 0.2 },
  glaive_immortel_olympe: { represailles: 0.3 },
  // Berserker
  hache: { execution: 0.12 },
  marteau: { briseur: 0.15 },
  gantelets_titan: { rafale: 0.12 },
  hache_sanglante: { sang_bouillant: 0.15 },
  espadon: { cogneur: 0.1 },
  fleau_stellaire: { briseur: 0.15 },
  marteau_tonnerre: { briseur: 0.2 },
  espadon_volcan: { acharnement: 0.12 },
  cestes_fauve: { rafale: 0.18 },
  hache_orage: { premier_sang: 0.15 },
  hache_double_sang: { acharnement: 0.15 },
  marteau_colosse: { cogneur: 0.18 },
  masse_abysse: { sang_bouillant: 0.2 },
  marteau_volcan_titan: { dechainement: 0.3 },
  fendeur_titans: { execution: 0.2 },
  lame_ragnarok: { sang_bouillant: 0.25 },
  // Rôdeur
  chakram_solaire: { rafale: 0.12 },
  arc_venin: { contagion: 0.15 },
  canon_mitraille: { briseur: 0.2 },
  arc_givre: { acharnement: 0.1 },
  arc_foudre: { elan: 0.015 },
  arc_long_guerre: { premier_sang: 0.18 },
  arc_composite_faucon: { elan: 0.02 },
  arc_phoenix: { acharnement: 0.15 },
  arbalete_siege: { cogneur: 0.2 },
  arc_cristal_lunaire: { contretemps: 0.25 },
  arc_artemis: { point_faible: 0.35 },
  arbalete_celeste: { premier_sang: 0.22 },
  // Arcaniste
  orbe_neant: { resonance: 0.12 },
  sceptre_givre: { acharnement: 0.1 },
  sceptre_sang: { regain: 0.08 },
  baton_astral: { economie: 0.08 },
  baton_ombres: { contagion: 0.18 },
  grimoire_eclipse: { resonance: 0.15 },
  sceptre_solaire: { surcharge: 0.2 },
  orbe_stellaire: { contagion: 0.22 },
  baton_soleil_zenith: { dechainement: 0.25 },
  codex_eternite: { economie: 0.12 },
  prisme_infini: { resonance: 0.2 },
  baton_neant_cosmos: { surcharge: 0.25 },
  // Assassin
  lames_doubles: { rafale: 0.1 },
  katana: { contretemps: 0.18 },
  faux_ombre: { execution: 0.1 },
  sabre_eclipse: { contagion: 0.15 },
  lame_givre: { contretemps: 0.18 },
  kunais_brume: { contagion: 0.15 },
  griffes_spectre: { siphon: 0.2 },
  wakizashi_sang: { sang_bouillant: 0.15 },
  griffe_ombre_pur: { rafale: 0.18 },
  lames_crepuscule: { rafale: 0.2 },
  dagues_lune: { acharnement: 0.15 },
  faux_cristal_eclipse: { execution: 0.18 },
  crocs_neant: { contagion: 0.25 },
  griffe_neant_ultime: { elan: 0.03 },
};
