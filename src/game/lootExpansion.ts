import { BuildClassId, BruteStats, GearDef, GearId, GearSlot, OffhandKind, Rarity, WeaponDef, WeaponId } from './types';

/**
 * Extension massive du catalogue de niveau 1 -> 75 :
 * - 45 nouvelles armes (9 par classe, couvrant toutes les raretés Commun -> Légendaire)
 *   exploitant les 16 nouveaux skins Canvas2D (glaive_romain, cimeterre_sable, hache_double,
 *   morgenstern, lance_soleil, arbalete, arc_composite, arc_cristal, grimoire_astral,
 *   baton_soleil, baton_neant, griffe_ombre, kusarigama, lame_runique, faux_cristal, marteau_forge).
 * - 150 nouvelles pièces d'équipement (5 lignes thématiques x 6 emplacements x 5 classes)
 *   réparties sur toutes les couleurs (Commun, Peu Commun, Rare, Épique, Légendaire)
 *   pour offrir de vrais choix de build (offensif, défensif, hybride) à chaque palier.
 */

type W = Omit<WeaponDef, 'id' | 'counterBonus' | 'blockBonus' | 'disarmChance' | 'throwable'> &
  Partial<Pick<WeaponDef, 'counterBonus' | 'blockBonus' | 'disarmChance' | 'throwable'>>;

const w = (id: WeaponId, def: W): WeaponDef => ({
  counterBonus: 0.08,
  blockBonus: 0.04,
  disarmChance: 0.06,
  throwable: false,
  ...def,
  id,
});

export const EXPANDED_WEAPONS: Record<WeaponId, WeaponDef> = {
  /* ==================== GLADIATEUR (9 nouvelles armes) ==================== */
  glaive_bronze_novice: w('glaive_bronze_novice', {
    name: 'Glaive de Bronze', type: 'blade', visualKey: 'glaive_romain', masteryFamily: 'blade',
    minLevel: 2, allowedClasses: ['gladiateur'],
    minDmg: 13, maxDmg: 19, speedBonus: 2, reach: 1.35, comboChance: 0.24, blockBonus: 0.16, counterBonus: 0.15,
    rarity: 'commun', price: 95, accentColor: '#C8703D',
    description: 'Glaive romain en bronze forgé pour les premiers duels.',
  }),
  lance_milice: w('lance_milice', {
    name: 'Pique de la Milice', type: 'polearm', visualKey: 'lance', masteryFamily: 'polearm',
    minLevel: 6, allowedClasses: ['gladiateur'],
    minDmg: 16, maxDmg: 24, speedBonus: 1, reach: 1.95, comboChance: 0.2, blockBonus: 0.15, counterBonus: 0.22,
    rarity: 'peu_commun', price: 145, accentColor: '#22C55E',
    description: 'Pique d’arène à longue allonge.',
  }),
  cimeterre_gladiateur: w('cimeterre_gladiateur', {
    name: 'Sabre des Sables', type: 'blade', visualKey: 'cimeterre_sable', masteryFamily: 'blade',
    minLevel: 11, allowedClasses: ['gladiateur'],
    minDmg: 18, maxDmg: 26, speedBonus: 3, reach: 1.4, comboChance: 0.3, blockBonus: 0.14, counterBonus: 0.16,
    inflictsBleed: true, rarity: 'peu_commun', price: 200, accentColor: '#F5BE38',
    description: 'Lame courbe rapide qui entaille les flancs (Saignement).',
  }),
  glaive_pretoriens: w('glaive_pretoriens', {
    name: 'Glaive Prétorien', type: 'blade', visualKey: 'glaive_romain', masteryFamily: 'blade',
    minLevel: 16, allowedClasses: ['gladiateur'],
    minDmg: 20, maxDmg: 30, speedBonus: 2, reach: 1.4, comboChance: 0.26, blockBonus: 0.2, counterBonus: 0.2,
    extraPostureDmg: 8, rarity: 'rare', price: 280, accentColor: '#38BDF8',
    description: 'Glaive d’élite de la garde.',
  }),
  morgenstern_legion: w('morgenstern_legion', {
    name: 'Morgenstern de Légion', type: 'blunt', visualKey: 'morgenstern', masteryFamily: 'blunt',
    minLevel: 22, allowedClasses: ['gladiateur'],
    minDmg: 22, maxDmg: 32, speedBonus: 0, reach: 1.5, comboChance: 0.18, blockBonus: 0.14, counterBonus: 0.14,
    guardBreak: true, extraPostureDmg: 14, rarity: 'rare', price: 360, accentColor: '#38BDF8',
    description: 'Étoile du matin cloutée qui fend la Garde et ébranle la Posture.',
  }),
  lame_runique_rempart: w('lame_runique_rempart', {
    name: 'Lame Runique du Rempart', type: 'blade', visualKey: 'lame_runique', masteryFamily: 'blade',
    minLevel: 30, allowedClasses: ['gladiateur'],
    minDmg: 24, maxDmg: 34, speedBonus: 2, reach: 1.55, comboChance: 0.24, blockBonus: 0.2, counterBonus: 0.22,
    inflictsFrost: true, rarity: 'rare', price: 470, accentColor: '#7DD3FC',
    description: 'Épée gravée de runes de givre.',
  }),
  hallebarde_imperiale: w('hallebarde_imperiale', {
    name: 'Hallebarde Impériale', type: 'polearm', visualKey: 'hallebarde', masteryFamily: 'polearm',
    minLevel: 36, allowedClasses: ['gladiateur'],
    minDmg: 26, maxDmg: 37, speedBonus: 1, reach: 1.9, comboChance: 0.22, disarmChance: 0.18, blockBonus: 0.18, counterBonus: 0.22,
    inflictsBleed: true, rarity: 'epique', price: 580, accentColor: '#C084FC',
    description: 'Hallebarde de parade impériale : désarme et inflige Saignement.',
  }),
  lance_solaire_champion: w('lance_solaire_champion', {
    name: 'Lance Solaire du Triomphe', type: 'polearm', visualKey: 'lance_soleil', masteryFamily: 'polearm',
    minLevel: 52, allowedClasses: ['gladiateur'],
    minDmg: 28, maxDmg: 39, speedBonus: 2, reach: 1.95, comboChance: 0.25, disarmChance: 0.15, blockBonus: 0.2, counterBonus: 0.25,
    inflictsBurn: true, rarity: 'legendaire', price: 820, accentColor: '#FACC15',
    description: 'Lance ailée forgée dans l’or solaire.',
  }),
  glaive_immortel_olympe: w('glaive_immortel_olympe', {
    name: 'Épée Runique de l’Olympe', type: 'blade', visualKey: 'lame_runique', masteryFamily: 'blade',
    minLevel: 72, allowedClasses: ['gladiateur'],
    minDmg: 30, maxDmg: 42, speedBonus: 3, reach: 1.6, comboChance: 0.28, disarmChance: 0.16, blockBonus: 0.22, counterBonus: 0.26,
    guardBreak: true, rarity: 'legendaire', price: 1180, accentColor: '#FACC15',
    description: 'Chef-d’œuvre runique : il brise la garde et domine les échanges.',
  }),

  /* ==================== BERSERKER (9 nouvelles armes) ==================== */
  gourdin_ferre: w('gourdin_ferre', {
    name: 'Gourdin Ferré', type: 'blunt', visualKey: 'massue', masteryFamily: 'blunt',
    minLevel: 2, allowedClasses: ['berserker'],
    minDmg: 15, maxDmg: 24, speedBonus: -1, reach: 1.35, comboChance: 0.14, disarmChance: 0.14, extraPostureDmg: 10,
    rarity: 'commun', price: 95, accentColor: '#A8A29E',
    description: 'Massue cerclée de fer qui fissure rapidement la Posture.',
  }),
  hachette_nord: w('hachette_nord', {
    name: 'Hachette des Fjords', type: 'blade', visualKey: 'hache', masteryFamily: 'axe',
    minLevel: 5, allowedClasses: ['berserker'],
    minDmg: 18, maxDmg: 27, speedBonus: 0, reach: 1.4, comboChance: 0.2, disarmChance: 0.12, inflictsBleed: true,
    rarity: 'peu_commun', price: 140, accentColor: '#22C55E',
    description: 'Hache agile des raiders nordiques : plus vive et sanglante.',
  }),
  morgenstern_pillard: w('morgenstern_pillard', {
    name: 'Étoile du Pillard', type: 'blunt', visualKey: 'morgenstern', masteryFamily: 'blunt',
    minLevel: 9, allowedClasses: ['berserker'],
    minDmg: 20, maxDmg: 30, speedBonus: -2, reach: 1.45, comboChance: 0.14, disarmChance: 0.16, extraPostureDmg: 14,
    rarity: 'peu_commun', price: 190, accentColor: '#22C55E',
    description: 'Masse hérissée de pointes, prise à bord d’un drakkar.',
  }),
  hache_double_fer: w('hache_double_fer', {
    name: 'Hache Double de Guerre', type: 'blade', visualKey: 'hache_double', masteryFamily: 'axe',
    minLevel: 15, allowedClasses: ['berserker'],
    minDmg: 23, maxDmg: 34, speedBonus: -2, reach: 1.55, comboChance: 0.16, disarmChance: 0.14, guardBreak: true, inflictsBleed: true,
    rarity: 'rare', price: 275, accentColor: '#38BDF8',
    description: 'Double lame colossale : traverse la Garde et fait saigner.',
  }),
  marteau_forge_ardente: w('marteau_forge_ardente', {
    name: 'Marteau de Forge Ardente', type: 'blunt', visualKey: 'marteau_forge', masteryFamily: 'blunt',
    minLevel: 22, allowedClasses: ['berserker'],
    minDmg: 25, maxDmg: 36, speedBonus: -2, reach: 1.55, comboChance: 0.14, disarmChance: 0.18, inflictsBurn: true, extraPostureDmg: 16,
    rarity: 'rare', price: 370, accentColor: '#FB923C',
    description: 'Marteau fissuré de braises : embrase la cible et pulvérise la Posture.',
  }),
  lame_runique_fureur: w('lame_runique_fureur', {
    name: 'Claymore des Glaciers', type: 'blade', visualKey: 'lame_runique', masteryFamily: 'blade',
    minLevel: 30, allowedClasses: ['berserker'],
    minDmg: 27, maxDmg: 38, speedBonus: -1, reach: 1.65, comboChance: 0.18, disarmChance: 0.14, inflictsFrost: true, guardBreak: true,
    rarity: 'rare', price: 480, accentColor: '#7DD3FC',
    description: 'Grande lame runique glacée : gèle l’ennemi et fend les boucliers.',
  }),
  hache_double_sang: w('hache_double_sang', {
    name: 'Découpeuse Écarlate', type: 'blade', visualKey: 'hache_double', masteryFamily: 'axe',
    minLevel: 44, allowedClasses: ['berserker'],
    minDmg: 29, maxDmg: 41, speedBonus: -2, reach: 1.6, comboChance: 0.18, disarmChance: 0.16, inflictsBleed: true, lifestealRatio: 0.14,
    rarity: 'epique', price: 680, accentColor: '#E11D48',
    description: 'Double hache vampirique.',
  }),
  marteau_volcan_titan: w('marteau_volcan_titan', {
    name: 'Enclume de Muspelheim', type: 'blunt', visualKey: 'marteau_forge', masteryFamily: 'blunt',
    minLevel: 62, allowedClasses: ['berserker'],
    minDmg: 32, maxDmg: 44, speedBonus: -3, reach: 1.65, comboChance: 0.14, disarmChance: 0.2, guardBreak: true, inflictsBurn: true, extraPostureDmg: 20,
    rarity: 'legendaire', price: 960, accentColor: '#F97316',
    description: 'Une enclume de géant, encore rouge. Elle vide les Postures et brûle ce qui reste.',
  }),
  lame_ragnarok: w('lame_ragnarok', {
    name: 'Lame du Ragnarök', type: 'blade', visualKey: 'lame_runique', masteryFamily: 'blade',
    minLevel: 74, allowedClasses: ['berserker'],
    minDmg: 33, maxDmg: 46, speedBonus: -1, reach: 1.7, comboChance: 0.18, disarmChance: 0.18, guardBreak: true, inflictsBleed: true, lifestealRatio: 0.14,
    rarity: 'legendaire', price: 1240, accentColor: '#FACC15',
    description: 'Ses runes s’allument au premier sang et boivent le reste.',
  }),

  /* ==================== RÔDEUR / ARCHER (9 nouvelles armes) ==================== */
  arc_fosse: w('arc_fosse', {
    name: 'Arc d’Orme', type: 'ranged', visualKey: 'arc_court', masteryFamily: 'ranged',
    minLevel: 2, allowedClasses: ['archer'],
    minDmg: 12, maxDmg: 18, speedBonus: 3, reach: 2.8, comboChance: 0.3, blockBonus: 0, throwable: true,
    rarity: 'commun', price: 95, accentColor: '#A8A29E',
    description: 'Arc souple en bois d’orme : tir rapide et bonne cadence d’enchaînement.',
  }),
  arbalete_poing: w('arbalete_poing', {
    name: 'Arbalète de Pisteur', type: 'ranged', visualKey: 'arbalete', masteryFamily: 'ranged',
    minLevel: 5, allowedClasses: ['archer'],
    minDmg: 14, maxDmg: 21, speedBonus: 2, reach: 2.7, comboChance: 0.24, blockBonus: 0, throwable: true, extraPostureDmg: 8,
    rarity: 'peu_commun', price: 140, accentColor: '#22C55E',
    description: 'Arbalète compacte qui ébranle la Posture à distance.',
  }),
  arc_bois_fer: w('arc_bois_fer', {
    name: 'Arc en Bois-de-Fer', type: 'ranged', visualKey: 'arc_chasse', masteryFamily: 'ranged',
    minLevel: 10, allowedClasses: ['archer'],
    minDmg: 16, maxDmg: 24, speedBonus: 3, reach: 2.9, comboChance: 0.28, blockBonus: 0, throwable: true, inflictsBleed: true,
    rarity: 'peu_commun', price: 195, accentColor: '#22C55E',
    description: 'Flèches barbelées qui font saigner la proie.',
  }),
  arc_composite_steppe: w('arc_composite_steppe', {
    name: 'Arc Composite des Steppes', type: 'ranged', visualKey: 'arc_composite', masteryFamily: 'ranged',
    minLevel: 16, allowedClasses: ['archer'],
    minDmg: 19, maxDmg: 28, speedBonus: 4, reach: 2.9, comboChance: 0.34, blockBonus: 0, throwable: true,
    rarity: 'rare', price: 280, accentColor: '#F5BE38',
    description: 'Arc recourbé en corne et or : tirs rapides et fréquents combos.',
  }),
  arbalete_acier: w('arbalete_acier', {
    name: 'Arbalète d’Acier', type: 'ranged', visualKey: 'arbalete', masteryFamily: 'ranged',
    minLevel: 22, allowedClasses: ['archer'],
    minDmg: 21, maxDmg: 31, speedBonus: 1, reach: 2.8, comboChance: 0.22, blockBonus: 0, throwable: true, guardBreak: true,
    rarity: 'rare', price: 365, accentColor: '#38BDF8',
    description: 'Carreaux lourds qui traversent les Gardes ennemies.',
  }),
  arc_cristal_hiver: w('arc_cristal_hiver', {
    name: 'Arc de Cristal Polaire', type: 'ranged', visualKey: 'arc_cristal', masteryFamily: 'ranged',
    minLevel: 30, allowedClasses: ['archer'],
    minDmg: 23, maxDmg: 33, speedBonus: 4, reach: 3, comboChance: 0.3, blockBonus: 0, throwable: true, inflictsFrost: true,
    rarity: 'rare', price: 475, accentColor: '#7DD3FC',
    description: 'Arc taillé dans la glace éternelle : ses flèches givrent la cible.',
  }),
  arc_composite_faucon: w('arc_composite_faucon', {
    name: 'Arc du Faucon Doré', type: 'ranged', visualKey: 'arc_composite', masteryFamily: 'ranged',
    minLevel: 46, allowedClasses: ['archer'],
    minDmg: 26, maxDmg: 37, speedBonus: 4, reach: 3, comboChance: 0.34, blockBonus: 0, throwable: true, inflictsBleed: true,
    rarity: 'epique', price: 700, accentColor: '#C084FC',
    description: 'Arc de chasse impérial : précision chirurgicale et Saignement.',
  }),
  arc_cristal_lunaire: w('arc_cristal_lunaire', {
    name: 'Arc Lunaire d’Artémis', type: 'ranged', visualKey: 'arc_cristal', masteryFamily: 'ranged',
    minLevel: 60, allowedClasses: ['archer'],
    minDmg: 29, maxDmg: 41, speedBonus: 5, reach: 3, comboChance: 0.36, blockBonus: 0, throwable: true, inflictsFrost: true,
    rarity: 'legendaire', price: 940, accentColor: '#FACC15',
    description: 'Arc mythique de lumière lunaire : vitesse extrême et Givre.',
  }),
  arbalete_celeste: w('arbalete_celeste', {
    name: 'Arbalète des Astres', type: 'ranged', visualKey: 'arbalete', masteryFamily: 'ranged',
    minLevel: 73, allowedClasses: ['archer'],
    minDmg: 31, maxDmg: 44, speedBonus: 1, reach: 3, comboChance: 0.24, blockBonus: 0, throwable: true, guardBreak: true, inflictsBurn: true, extraPostureDmg: 14,
    rarity: 'legendaire', price: 1220, accentColor: '#FACC15',
    description: 'Arbalète astrale : ses carreaux solaires brisent la garde et brûlent.',
  }),

  /* ==================== ARCANISTE (9 nouvelles armes) ==================== */
  baguette_etincelle: w('baguette_etincelle', {
    name: 'Baguette d’Étincelle', type: 'arcane', visualKey: 'sceptre_givre', masteryFamily: 'arcane',
    minLevel: 2, allowedClasses: ['arcaniste'],
    minDmg: 12, maxDmg: 18, speedBonus: 3, reach: 3, comboChance: 0.26, throwable: true,
    rarity: 'commun', price: 95, accentColor: '#A8A29E',
    description: 'Baguette d’apprenti rapide pour enchaîner les traits arcaniques.',
  }),
  grimoire_novice: w('grimoire_novice', {
    name: 'Carnet Runique', type: 'arcane', visualKey: 'grimoire_astral', masteryFamily: 'arcane',
    minLevel: 5, allowedClasses: ['arcaniste'],
    minDmg: 14, maxDmg: 21, speedBonus: 2, reach: 3, comboChance: 0.24, throwable: true, inflictsBurn: true,
    rarity: 'peu_commun', price: 140, accentColor: '#22C55E',
    description: 'Grimoire ouvert qui libère des étincelles incendiaires.',
  }),
  baton_jade: w('baton_jade', {
    name: 'Bâton de Jade', type: 'arcane', visualKey: 'baton_arcanique', masteryFamily: 'arcane',
    minLevel: 10, allowedClasses: ['arcaniste'],
    minDmg: 16, maxDmg: 24, speedBonus: 3, reach: 3, comboChance: 0.25, throwable: true, inflictsPoison: true,
    rarity: 'peu_commun', price: 195, accentColor: '#2FA474',
    description: 'Bâton sculpté en jade qui distille des volutes toxiques.',
  }),
  grimoire_astral_bleu: w('grimoire_astral_bleu', {
    name: 'Grimoire Astral', type: 'arcane', visualKey: 'grimoire_astral', masteryFamily: 'arcane',
    minLevel: 16, allowedClasses: ['arcaniste'],
    minDmg: 19, maxDmg: 28, speedBonus: 3, reach: 3, comboChance: 0.28, throwable: true, inflictsFrost: true,
    rarity: 'rare', price: 280, accentColor: '#38BDF8',
    description: 'Codex céleste dont les incantations figent l’adversaire.',
  }),
  baton_soleil_aube: w('baton_soleil_aube', {
    name: 'Bâton de l’Aube', type: 'arcane', visualKey: 'baton_soleil', masteryFamily: 'arcane',
    minLevel: 22, allowedClasses: ['arcaniste'],
    minDmg: 21, maxDmg: 30, speedBonus: 3, reach: 3, comboChance: 0.26, throwable: true, inflictsBurn: true,
    rarity: 'rare', price: 365, accentColor: '#F5BE38',
    description: 'Bâton couronné d’un halo doré : projette des rayons brûlants.',
  }),
  baton_neant_ombre: w('baton_neant_ombre', {
    name: 'Bâton du Crépuscule', type: 'arcane', visualKey: 'baton_neant', masteryFamily: 'arcane',
    minLevel: 32, allowedClasses: ['arcaniste'],
    minDmg: 23, maxDmg: 33, speedBonus: 4, reach: 3, comboChance: 0.28, throwable: true, lifestealRatio: 0.14,
    rarity: 'rare', price: 485, accentColor: '#A855F7',
    description: 'Croissant d’améthyste qui siphonne la vitalité ennemie.',
  }),
  grimoire_eclipse: w('grimoire_eclipse', {
    name: 'Codex de l’Éclipse', type: 'arcane', visualKey: 'grimoire_astral', masteryFamily: 'arcane',
    minLevel: 46, allowedClasses: ['arcaniste'],
    minDmg: 26, maxDmg: 37, speedBonus: 4, reach: 3, comboChance: 0.3, throwable: true, inflictsStun: true,
    rarity: 'epique', price: 700, accentColor: '#C084FC',
    description: 'Livre stellaire capable d’étourdir par décharge astrale.',
  }),
  baton_soleil_zenith: w('baton_soleil_zenith', {
    name: 'Sceptre du Zénith', type: 'arcane', visualKey: 'baton_soleil', masteryFamily: 'arcane',
    minLevel: 62, allowedClasses: ['arcaniste'],
    minDmg: 28, maxDmg: 40, speedBonus: 4, reach: 3, comboChance: 0.3, throwable: true, inflictsBurn: true, guardBreak: true,
    rarity: 'legendaire', price: 960, accentColor: '#FACC15',
    description: 'Relique solaire : ses rayons percent la Garde et enflamment.',
  }),
  baton_neant_cosmos: w('baton_neant_cosmos', {
    name: 'Bâton du Néant Éternel', type: 'arcane', visualKey: 'baton_neant', masteryFamily: 'arcane',
    minLevel: 74, allowedClasses: ['arcaniste'],
    minDmg: 30, maxDmg: 42, speedBonus: 5, reach: 3, comboChance: 0.32, throwable: true, lifestealRatio: 0.15, inflictsFrost: true,
    rarity: 'legendaire', price: 1240, accentColor: '#C084FC',
    description: 'Un bout de nuit sans étoiles. Il gèle, et il garde ce qu’il prend.',
  }),

  /* ==================== ASSASSIN (9 nouvelles armes) ==================== */
  dague_fer_fosse: w('dague_fer_fosse', {
    name: 'Surin de Fosse', type: 'blade', visualKey: 'couteau', masteryFamily: 'blade',
    minLevel: 2, allowedClasses: ['assassin'],
    minDmg: 9, maxDmg: 15, speedBonus: 5, reach: 1.05, comboChance: 0.46, counterBonus: 0.14,
    rarity: 'commun', price: 95, accentColor: '#A8A29E',
    description: 'Lame nerveuse qui enchaîne les coups éclairs.',
  }),
  kusarigama_fer: w('kusarigama_fer', {
    name: 'Kusarigama de Fer', type: 'exotic', visualKey: 'kusarigama', masteryFamily: 'blade',
    minLevel: 5, allowedClasses: ['assassin'],
    minDmg: 12, maxDmg: 18, speedBonus: 4, reach: 1.5, comboChance: 0.36, disarmChance: 0.2, counterBonus: 0.16, inflictsBleed: true,
    rarity: 'peu_commun', price: 145, accentColor: '#22C55E',
    description: 'Faucille de shinobi : désarme facilement et fait saigner.',
  }),
  griffe_acier: w('griffe_acier', {
    name: 'Griffes d’Acier', type: 'blade', visualKey: 'griffe_ombre', masteryFamily: 'blade',
    minLevel: 10, allowedClasses: ['assassin'],
    minDmg: 14, maxDmg: 21, speedBonus: 5, reach: 1.15, comboChance: 0.48, counterBonus: 0.16,
    rarity: 'peu_commun', price: 195, accentColor: '#22C55E',
    description: 'Triple lame de poing aux rafales redoutables.',
  }),
  cimeterre_nuit: w('cimeterre_nuit', {
    name: 'Sabre de Nuit', type: 'blade', visualKey: 'cimeterre_sable', masteryFamily: 'blade',
    minLevel: 16, allowedClasses: ['assassin'],
    minDmg: 18, maxDmg: 26, speedBonus: 4, reach: 1.35, comboChance: 0.38, blockBonus: 0.1, counterBonus: 0.2, inflictsBleed: true,
    rarity: 'rare', price: 280, accentColor: '#38BDF8',
    description: 'Lame courbe affûtée.',
  }),
  kusarigama_venin: w('kusarigama_venin', {
    name: 'Kusarigama Vipère', type: 'exotic', visualKey: 'kusarigama', masteryFamily: 'blade',
    minLevel: 24, allowedClasses: ['assassin'],
    minDmg: 20, maxDmg: 29, speedBonus: 5, reach: 1.55, comboChance: 0.38, disarmChance: 0.22, counterBonus: 0.18, inflictsPoison: true,
    rarity: 'rare', price: 380, accentColor: '#84CC16',
    description: 'Faucille trempée dans le venin : désarme et empoisonne.',
  }),
  faux_cristal_brume: w('faux_cristal_brume', {
    name: 'Faux de Brume Glacée', type: 'blade', visualKey: 'faux_cristal', masteryFamily: 'blade',
    minLevel: 32, allowedClasses: ['assassin'],
    minDmg: 23, maxDmg: 33, speedBonus: 4, reach: 1.55, comboChance: 0.34, disarmChance: 0.14, counterBonus: 0.18, inflictsFrost: true, inflictsBleed: true,
    rarity: 'rare', price: 490, accentColor: '#7DD3FC',
    description: 'Faux de cristal givré : ralentit la cible et la fait saigner.',
  }),
  griffe_ombre_pur: w('griffe_ombre_pur', {
    name: 'Serres du Crépuscule', type: 'blade', visualKey: 'griffe_ombre', masteryFamily: 'blade',
    minLevel: 46, allowedClasses: ['assassin'],
    minDmg: 21, maxDmg: 30, speedBonus: 6, reach: 1.2, comboChance: 0.48, counterBonus: 0.18, guaranteedDouble: true, inflictsPoison: true,
    rarity: 'epique', price: 710, accentColor: '#C084FC',
    description: 'Griffes d’ombre : toujours deux coups rapides et Poison.',
  }),
  faux_cristal_eclipse: w('faux_cristal_eclipse', {
    name: 'Faucheuse de l’Éclipse', type: 'blade', visualKey: 'faux_cristal', masteryFamily: 'blade',
    minLevel: 62, allowedClasses: ['assassin'],
    minDmg: 28, maxDmg: 40, speedBonus: 5, reach: 1.6, comboChance: 0.38, disarmChance: 0.16, counterBonus: 0.22, inflictsFrost: true, lifestealRatio: 0.14,
    rarity: 'legendaire', price: 960, accentColor: '#FACC15',
    description: 'Faux de cristal noir : elle gèle la plaie et en boit la chaleur.',
  }),
  griffe_neant_ultime: w('griffe_neant_ultime', {
    name: 'Griffes du Néant', type: 'blade', visualKey: 'griffe_ombre', masteryFamily: 'blade',
    minLevel: 74, allowedClasses: ['assassin'],
    minDmg: 24, maxDmg: 34, speedBonus: 6, reach: 1.25, comboChance: 0.52, counterBonus: 0.2, guaranteedDouble: true, inflictsBleed: true,
    rarity: 'legendaire', price: 1240, accentColor: '#FACC15',
    description: 'Deux lames, deux plaies, avant même que la cible ait vu la première.',
  }),
};

/* ============================================================================
 * 150 nouvelles pièces d'équipement (5 lignes de rareté x 6 slots x 5 classes)
 * ========================================================================== */

interface GearLineSpec {
  key: string;
  rarity: Rarity;
  /** Niveau de base de la ligne (échelonné de +0 à +3 selon l'emplacement) */
  baseLevel: number;
  hp: number;
  points: number;
  sec: number;
  price: number;
}

const EXPANDED_LINES: GearLineSpec[] = [
  { key: 'v1_com', rarity: 'commun', baseLevel: 4, hp: 18, points: 3, sec: 0.06, price: 145 },
  { key: 'v2_unc', rarity: 'peu_commun', baseLevel: 11, hp: 30, points: 5, sec: 0.09, price: 295 },
  { key: 'v3_rar', rarity: 'rare', baseLevel: 21, hp: 44, points: 8, sec: 0.12, price: 540 },
  { key: 'v4_epi', rarity: 'epique', baseLevel: 34, hp: 62, points: 12, sec: 0.15, price: 960 },
  { key: 'v4b_epi', rarity: 'epique', baseLevel: 45, hp: 74, points: 15, sec: 0.165, price: 1320 },
  { key: 'v5_leg', rarity: 'legendaire', baseLevel: 58, hp: 94, points: 20, sec: 0.19, price: 1980 },
];

const SLOT_OFFSET: Record<GearSlot, number> = {
  helm: 0,
  gloves: 0,
  shoulders: 1,
  amulet: 2,
  armor: 2,
  shield: 3,
};

const SLOT_WEIGHT: Record<GearSlot, { hp: number; pts: number; price: number }> = {
  armor: { hp: 1, pts: 1, price: 1 },
  helm: { hp: 0.8, pts: 0.8, price: 0.92 },
  shoulders: { hp: 0.65, pts: 0.65, price: 0.86 },
  gloves: { hp: 0.6, pts: 0.7, price: 0.86 },
  amulet: { hp: 0.6, pts: 0.75, price: 0.9 },
  shield: { hp: 0.6, pts: 0.6, price: 0.9 },
};

const CLASS_HP_MULT: Record<BuildClassId, number> = {
  gladiateur: 1.15,
  berserker: 1.05,
  archer: 0.8,
  arcaniste: 0.8,
  assassin: 0.78,
};

const CLASS_OFFHAND: Record<BuildClassId, OffhandKind> = {
  gladiateur: 'shield',
  berserker: 'trophy',
  archer: 'quiver',
  arcaniste: 'focus',
  assassin: 'blade',
};

const RARITY_COLOR: Record<Rarity, string> = {
  commun: '#A8A29E',
  peu_commun: '#22C55E',
  rare: '#38BDF8',
  epique: '#C084FC',
  legendaire: '#FACC15',
};

type StatKey = 'strength' | 'agility' | 'speed' | 'intelligence';
type Effect = 'dr' | 'block' | 'counter' | 'crit' | 'critDmg' | 'dodge' | 'lifesteal' | 'spell' | 'rageGain' | 'posture' | 'startRage' | 'regen';

/** Recettes alternatives (variante offensive / hybride / tactique) pour enrichir le theorycrafting ! */
const ALT_RECIPES: Record<BuildClassId, Record<GearSlot, { stats: Partial<Record<StatKey, number>>; effects: [Effect, Effect] }>> = {
  gladiateur: {
    helm: { stats: { strength: 0.65, speed: 0.35 }, effects: ['counter', 'dr'] },
    shoulders: { stats: { strength: 0.7, speed: 0.3 }, effects: ['posture', 'crit'] },
    armor: { stats: { strength: 0.7, agility: 0.3 }, effects: ['dr', 'block'] },
    gloves: { stats: { strength: 0.75, agility: 0.25 }, effects: ['crit', 'counter'] },
    amulet: { stats: { strength: 0.6, speed: 0.4 }, effects: ['startRage', 'dr'] },
    shield: { stats: { strength: 0.7, agility: 0.3 }, effects: ['counter', 'block'] },
  },
  berserker: {
    helm: { stats: { strength: 0.7, speed: 0.3 }, effects: ['lifesteal', 'critDmg'] },
    shoulders: { stats: { strength: 0.75, agility: 0.25 }, effects: ['crit', 'rageGain'] },
    armor: { stats: { strength: 0.8, agility: 0.2 }, effects: ['lifesteal', 'dr'] },
    gloves: { stats: { strength: 0.7, speed: 0.3 }, effects: ['crit', 'critDmg'] },
    amulet: { stats: { strength: 0.65, speed: 0.35 }, effects: ['rageGain', 'lifesteal'] },
    shield: { stats: { strength: 0.75, agility: 0.25 }, effects: ['critDmg', 'startRage'] },
  },
  archer: {
    helm: { stats: { agility: 0.7, speed: 0.3 }, effects: ['critDmg', 'crit'] },
    shoulders: { stats: { agility: 0.55, speed: 0.45 }, effects: ['crit', 'regen'] },
    armor: { stats: { agility: 0.55, speed: 0.45 }, effects: ['dodge', 'dr'] },
    gloves: { stats: { agility: 0.65, speed: 0.35 }, effects: ['critDmg', 'dodge'] },
    amulet: { stats: { agility: 0.6, intelligence: 0.4 }, effects: ['regen', 'crit'] },
    shield: { stats: { agility: 0.7, speed: 0.3 }, effects: ['crit', 'startRage'] },
  },
  arcaniste: {
    helm: { stats: { intelligence: 0.65, speed: 0.35 }, effects: ['regen', 'crit'] },
    shoulders: { stats: { intelligence: 0.75, agility: 0.25 }, effects: ['spell', 'dodge'] },
    armor: { stats: { intelligence: 0.65, speed: 0.35 }, effects: ['spell', 'regen'] },
    gloves: { stats: { intelligence: 0.7, speed: 0.3 }, effects: ['crit', 'spell'] },
    amulet: { stats: { intelligence: 0.8, speed: 0.2 }, effects: ['spell', 'lifesteal'] },
    shield: { stats: { intelligence: 0.65, speed: 0.35 }, effects: ['spell', 'startRage'] },
  },
  assassin: {
    helm: { stats: { agility: 0.5, speed: 0.5 }, effects: ['dodge', 'crit'] },
    shoulders: { stats: { agility: 0.6, strength: 0.4 }, effects: ['critDmg', 'crit'] },
    armor: { stats: { agility: 0.5, speed: 0.5 }, effects: ['crit', 'lifesteal'] },
    gloves: { stats: { agility: 0.55, speed: 0.45 }, effects: ['lifesteal', 'critDmg'] },
    amulet: { stats: { agility: 0.55, speed: 0.45 }, effects: ['regen', 'crit'] },
    shield: { stats: { agility: 0.6, strength: 0.4 }, effects: ['crit', 'counter'] },
  },
};

const LINE_THEME: Record<BuildClassId, {
  suffixes: [string, string, string, string, string, string];
  palettes: [string, string][];
  models: Record<GearSlot, [GearId, GearId, GearId, GearId, GearId, GearId]>;
  nouns: Record<GearSlot, string>;
  /** une phrase par collection, dans l'ordre des suffixes */
  lore: string[];
}> = {
  gladiateur: {
    suffixes: ['d’Acier Brut', 'du Chevalier', 'de Mithril', 'de Valkyrie', 'du Paladin', 'Solaire'],
    lore: [
      'Acier sorti du feu, à peine limé : l’équipement des premiers combats.',
      'Bleu et argent, aux armes d’une maison qui n’a jamais reculé.',
      'Un métal clair et léger, qui sonne à chaque coup paré.',
      'Or rose et plumes blanches. Une valkyrie choisit qui tombe.',
      'Bleu profond, filets d’or : la foi d’abord, la lame ensuite.',
      'Or poli et rubis, forgés à midi. On vous voit venir de loin.',
    ],
    palettes: [
      ['copper', 'iron'],
      ['cobalt', 'silver'],
      ['mithril', 'gemB'],
      ['roseGold', 'white'],
      ['cobalt', 'sunGold'],
      ['sunGold', 'gemR'],
    ],
    nouns: { helm: 'Heaume', shoulders: 'Spalières', armor: 'Cuirasse', gloves: 'Gantelets', amulet: 'Médaille', shield: 'Écu' },
    models: {
      helm: ['heaume_gladiateur', 'heaume_chevalier', 'heaume_tempete', 'casque_valkyrie', 'heaume_warlord', 'couronne_solaire'],
      shoulders: ['epaulieres_bronze', 'epaulieres_legion', 'epaulieres_centurion', 'epaulieres_soleil', 'epaulieres_titan', 'epaulieres_immortel'],
      armor: ['cuirasse_cloutee', 'lorica_gladiateur', 'cuirasse_runique', 'armure_valkyrie', 'armure_dragon', 'armure_pantheon'],
      gloves: ['gantelets_gladiateur', 'gantelets_acier', 'gantelets_mithril', 'gantelets_imperiaux', 'gantelets_celestes', 'gantelets_olympe'],
      amulet: ['sceau_bastion', 'sceau_duelliste', 'pendentif_jade', 'sceau_solaire', 'coeur_titan', 'medaillon_olympe'],
      shield: ['targe_fer', 'bouclier_lion', 'bouclier_glace', 'bouclier_valkyrie', 'bouclier_crimson', 'egide_solaire'],
    },
  },
  berserker: {
    suffixes: ['du Barbare', 'du Loup Gris', 'de la Forge', 'du Dragon', 'du Volcan', 'de Muspelheim'],
    lore: [
      'Cuivre et fourrure, pris sur une bête qui n’était pas d’accord.',
      'Fer et fourrure claire : la meute reconnaît les siens.',
      'Acier rouge et laiton, encore chauds de l’enclume.',
      'Écailles rouges bordées d’or. Le dragon, lui, n’a pas survécu.',
      'Obsidienne et braise : ça fume dès que la rage monte.',
      'Acier sang et feu, rapportés du royaume des géants.',
    ],
    palettes: [
      ['copper', 'fur'],
      ['iron', 'furWhite'],
      ['crimsonSteel', 'brass'],
      ['crimsonSteel', 'sunGold'],
      ['obsidian', 'fire'],
      ['crimsonSteel', 'fire'],
    ],
    nouns: { helm: 'Casque', shoulders: 'Épaulières', armor: 'Cuirasse', gloves: 'Cestes', amulet: 'Griffe', shield: 'Trophée' },
    models: {
      helm: ['casque_cornes', 'casque_loup', 'couronne_fer', 'masque_dragon', 'masque_oni', 'diademe_titan'],
      shoulders: ['epaulieres_cuir', 'epaulieres_crane', 'epaulieres_oni', 'epaulieres_dragon', 'epaulieres_warlord', 'epaulieres_titan'],
      armor: ['harnais_berserker', 'tunique_loup', 'harnais_titan', 'armure_dragon', 'carapace_obsidienne', 'plastron_colosse'],
      gloves: ['gants_fosse', 'gantelets_fureur', 'gantelets_sang', 'gantelets_dragon', 'gantelets_oni', 'gantelets_olympe'],
      amulet: ['croc_loup', 'totem_rage', 'medaillon_sang', 'amulette_dragon', 'oeil_phoenix', 'coeur_furie'],
      shield: ['targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer'],
    },
  },
  archer: {
    suffixes: ['du Guetteur', 'd’Émeraude', 'des Neiges', 'du Loup Blanc', 'de l’Aigle Royal', 'Boréal'],
    lore: [
      'Cuir discret des veilleurs de remparts.',
      'Vert profond, pour disparaître entre les feuilles.',
      'Cristal et argent : on ne voit le tireur qu’après la flèche.',
      'Fourrure blanche des longues traques d’hiver.',
      'Or rose et plumes de rapace : l’œil qui ne rate pas.',
      'Mithril et or, aux couleurs des nuits du Nord.',
    ],
    palettes: [
      ['leather', 'copper'],
      ['emeraldSteel', 'jade'],
      ['frostCrystal', 'silver'],
      ['emeraldSteel', 'furWhite'],
      ['roseGold', 'emeraldSteel'],
      ['mithril', 'sunGold'],
    ],
    nouns: { helm: 'Capuche', shoulders: 'Épaulettes', armor: 'Tunique', gloves: 'Gants', amulet: 'Talisman', shield: 'Carquois' },
    models: {
      helm: ['casque_pisteur', 'capuche_sylvestre', 'casque_loup', 'masque_assassin', 'casque_valkyrie', 'couronne_olympe'],
      shoulders: ['epaulieres_cuir', 'epaulieres_feuillage', 'epaulieres_faucon', 'epaulieres_soleil', 'epaulieres_legion', 'epaulieres_olympe'],
      armor: ['tunique_brousse', 'justaucorps_chasseur', 'tunique_loup', 'brigandine_fer', 'armure_valkyrie', 'cuirasse_runique'],
      gloves: ['gants_archer', 'gants_vipere', 'gants_lynx', 'gantelets_mithril', 'gantelets_celestes', 'gantelets_acier'],
      amulet: ['plume_vent', 'pendentif_jade', 'prisme_boreal', 'talisman_vent', 'pendentif_astral', 'sceau_solaire'],
      shield: ['targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer'],
    },
  },
  arcaniste: {
    suffixes: ['du Scribe', 'de Cobalt', 'd’Améthyste', 'des Astres', 'de l’Oracle', 'Céleste'],
    lore: [
      'Toile simple tachée d’encre : tous les maîtres ont commencé là.',
      'Bleu de cobalt et gemmes froides : le mana y coule droit.',
      'Violet et argent, pour les esprits qui veillent tard.',
      'Un ciel de nuit cousu d’or.',
      'Améthyste et givre. L’Oracle sait déjà comment ce combat finit.',
      'Or et cristal de givre, taillés pour parler aux étoiles.',
    ],
    palettes: [
      ['cloth', 'copper'],
      ['cobalt', 'gemB'],
      ['amethyst', 'silver'],
      ['voidSteel', 'sunGold'],
      ['amethyst', 'frostCrystal'],
      ['sunGold', 'frostCrystal'],
    ],
    nouns: { helm: 'Chapeau', shoulders: 'Mantille', armor: 'Robe', gloves: 'Gants', amulet: 'Prisme', shield: 'Grimoire' },
    models: {
      helm: ['chapeau_mage', 'couronne_arcanes', 'capuche_ombre', 'couronne_archimage', 'capuche_eclipse', 'couronne_solaire'],
      shoulders: ['epaulieres_runes', 'epaulieres_cosmos', 'epaulieres_soleil', 'epaulieres_archimage', 'epaulieres_olympe', 'epaulieres_immortel'],
      armor: ['robe_etoiles', 'plastron_azur', 'manteau_pyro', 'robe_cosmos', 'cuirasse_runique', 'robe_archimage'],
      gloves: ['gants_arcanes', 'gants_cosmos', 'gants_nebuleuse', 'gantelets_mithril', 'gantelets_celestes', 'gantelets_olympe'],
      amulet: ['cristal_mana', 'prisme_boreal', 'orbe_abysses', 'pendentif_astral', 'sceau_solaire', 'oeil_phoenix'],
      shield: ['tome_celeste', 'focus_astral', 'grimoire_neant', 'focus_solaire', 'grimoire_neant', 'focus_solaire'],
    },
  },
  assassin: {
    suffixes: ['des Ruelles', 'de Jade', 'd’Oni', 'du Shogun', 'du Lotus Noir', 'de l’Oni Éternel'],
    lore: [
      'Cuir noir et fer terne : rien qui brille, rien qui sonne.',
      'Jade et obsidienne, signes d’une guilde dont on tait le nom.',
      'Rouge et noir : la dernière grimace que voient les victimes.',
      'Acier sombre et or : l’ombre officielle du palais.',
      'Violet profond. Le lotus noir ne fleurit que la nuit.',
      'L’Oni ne s’enlève plus. Son porteur ne le demande pas.',
    ],
    palettes: [
      ['darkLeather', 'iron'],
      ['jade', 'obsidian'],
      ['crimsonSteel', 'voidSteel'],
      ['voidSteel', 'sunGold'],
      ['amethyst', 'voidSteel'],
      ['voidSteel', 'gemP'],
    ],
    nouns: { helm: 'Masque', shoulders: 'Spalières', armor: 'Veste', gloves: 'Griffes', amulet: 'Sceau', shield: 'Main-gauche' },
    models: {
      helm: ['masque_assassin', 'capuche_ombre', 'masque_oni', 'masque_spectre', 'heaume_obsidienne', 'capuche_eclipse'],
      shoulders: ['epaulieres_ombre', 'epaulieres_oni', 'epaulieres_fantome', 'epaulieres_dragon', 'epaulieres_cosmos', 'epaulieres_warlord'],
      armor: ['tunique_nuit', 'veste_oni', 'manteau_spectre', 'carapace_obsidienne', 'armure_dragon', 'veste_oni'],
      gloves: ['gants_fosse', 'gants_vipere', 'gantelets_oni', 'gants_nuit', 'gantelets_sang', 'gantelets_dragon'],
      amulet: ['croc_ombre', 'pendentif_jade', 'amulette_dragon', 'pendentif_astral', 'orbe_abysses', 'coeur_furie'],
      shield: ['targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer', 'targe_fer'],
    },
  },
};

/** « Gants Célestes », « Capuche Boréale » : l'adjectif s'accorde avec la pièce. */
const FEMININE = new Set(['Cuirasse', 'Médaille', 'Griffe', 'Capuche', 'Tunique', 'Mantille', 'Robe', 'Veste', 'Main-gauche']);
const FEMININE_PLURAL = new Set(['Spalières', 'Épaulières', 'Épaulettes', 'Griffes']);
const PLURAL = new Set(['Gantelets', 'Cestes', 'Gants']);
function agree(noun: string, suffix: string): string {
  if (suffix !== 'Solaire' && suffix !== 'Boréal' && suffix !== 'Céleste') return suffix;
  if (FEMININE_PLURAL.has(noun)) return suffix === 'Boréal' ? 'Boréales' : `${suffix}s`;
  if (PLURAL.has(noun)) return suffix === 'Boréal' ? 'Boréaux' : `${suffix}s`;
  if (FEMININE.has(noun)) return suffix === 'Boréal' ? 'Boréale' : suffix;
  return suffix;
}

const CLASS_SHORT: Record<BuildClassId, string> = {
  gladiateur: 'glad',
  berserker: 'bers',
  archer: 'rod',
  arcaniste: 'arca',
  assassin: 'assa',
};

const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
const round2 = (v: number) => Math.round(v * 100) / 100;

function applyAltEffect(g: GearDef, effect: Effect, amount: number) {
  const ratio = (factor: number) => Math.max(0.02, round2(amount * factor));
  switch (effect) {
    case 'dr': g.damageReduction = ratio(0.54); break;
    case 'block': g.blockBonus = ratio(0.58); break;
    case 'counter': g.counterBonus = ratio(0.54); break;
    case 'crit': g.critBonus = ratio(0.38); break;
    case 'critDmg': g.critDamageBonus = ratio(0.88); break;
    case 'dodge': g.dodgeBonus = ratio(0.36); break;
    case 'lifesteal': g.lifestealRatio = ratio(0.44); break;
    case 'spell': g.spellBoost = ratio(0.42); break;
    case 'rageGain': g.rageGainBonus = ratio(0.88); break;
    case 'posture': g.postureBonus = Math.max(4, Math.round(amount * 125)); break;
    case 'startRage': g.startingRage = Math.max(4, Math.round(amount * 115)); break;
    case 'regen': g.resourceRegen = Math.max(1, Math.round(amount * 13)); break;
  }
}

/**
 * Construit les 150 pièces supplémentaires (toutes classes, tous emplacements, 5 raretés).
 * Les prix sont déjà calibrés sur la même échelle que le catalogue principal.
 */
export function buildExpandedGear(): Record<GearId, GearDef> {
  const out: Record<GearId, GearDef> = {};
  const classIds: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];

  for (const classId of classIds) {
    const theme = LINE_THEME[classId];
    for (let li = 0; li < EXPANDED_LINES.length; li++) {
      const spec = EXPANDED_LINES[li];
      const [mat, trim] = theme.palettes[li];
      const suffix = theme.suffixes[li];

      for (const slot of SLOTS) {
        const wgt = SLOT_WEIGHT[slot];
        const recipe = ALT_RECIPES[classId][slot];
        const stats: Partial<BruteStats> = {
          hp: Math.round((spec.hp * wgt.hp * CLASS_HP_MULT[classId]) / 2) * 2,
        };
        const pts = Math.max(1, Math.round(spec.points * wgt.pts));
        const keys = Object.keys(recipe.stats) as StatKey[];
        let left = pts;
        keys.forEach((k, i) => {
          const share = i === keys.length - 1 ? left : Math.min(left, Math.max(1, Math.round(pts * (recipe.stats[k] ?? 0))));
          if (share > 0) stats[k] = share;
          left -= share;
        });

        const offhand = slot === 'shield' ? CLASS_OFFHAND[classId] : undefined;
        const noun = slot === 'amulet' && classId === 'assassin' ? 'Sceau' : theme.nouns[slot];
        const id = `${CLASS_SHORT[classId]}_${slot}_${spec.key}`;
        const g: GearDef = {
          id,
          name: `${noun} ${agree(noun, suffix)}`,
          slot,
          rarity: spec.rarity,
          minLevel: spec.baseLevel + SLOT_OFFSET[slot],
          allowedClasses: [classId],
          price: Math.round((spec.price * wgt.price) / 5) * 5,
          description: theme.lore[li],
          accentColor: RARITY_COLOR[spec.rarity],
          statBonuses: stats,
          offhand,
          look: theme.models[slot][li],
          lookMat: mat,
          lookTrim: trim,
        };
        const amount = spec.sec * wgt.pts;
        applyAltEffect(g, recipe.effects[0], amount);
        applyAltEffect(g, recipe.effects[1], amount * 0.65);
        if (offhand === 'shield') g.comboPenalty = 0.06;
        out[id] = g;
      }
    }
  }
  return out;
}
