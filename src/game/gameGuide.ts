import { BruteStats, BuildClassId } from './types';

export interface StatGuideEntry {
  key: keyof BruteStats;
  short: string;
  label: string;
  color: string;
  summary: string;
  effects: string[];
  bestFor: string;
}

export const STAT_GUIDE: readonly StatGuideEntry[] = [
  {
    key: 'hp',
    short: 'PV',
    label: 'Points de Vie (Vitalité)',
    color: '#F87171',
    summary: 'Votre barre de vie totale en combat et votre capacité à encaisser les rafales.',
    effects: [
      'Augmente directement vos PV maximum en arène.',
      'Renforce la valeur des soins proportionnels (Assaut du Bastion, Fureur Sanguinaire, potions).',
      'Indispensable pour résister aux combos critiques et aux sorts lourds.',
    ],
    bestFor: 'Toutes les classes — prioritaire sur Gladiateur & Berserker',
  },
  {
    key: 'strength',
    short: 'FOR',
    label: 'Force',
    color: '#FB923C',
    summary: 'Augmente les dégâts des armes de mêlée, les brise-gardes et l’impact brut.',
    effects: [
      'Booste les dégâts de toutes les attaques au corps-à-corps et des frappes lourdes.',
      'Augmente les dégâts de Posture infligés pour étourdir les adversaires en garde.',
      'Améliore le vol de vie basé sur les dégâts infligés.',
    ],
    bestFor: 'Berserker & Gladiateur',
  },
  {
    key: 'agility',
    short: 'AGI',
    label: 'Agilité',
    color: '#4ADE80',
    summary: 'Booste les dégâts à distance, l’esquive, la précision et les coups critiques.',
    effects: [
      'Augmente les dégâts des arcs, dagues de lancer et armes de précision.',
      'Monte vos chances d’esquive, de contre-attaque et de coup critique.',
      'Réduit les chances que l’ennemi esquive vos attaques.',
    ],
    bestFor: 'Rôdeur & Assassin',
  },
  {
    key: 'speed',
    short: 'VIT',
    label: 'Rapidité',
    color: '#38BDF8',
    summary: 'Décide qui frappe en premier, accélère vos tours et déclenche les combos.',
    effects: [
      'Vous fait agir plus souvent dans le duel (avantage d’initiative dès le tour 1).',
      'Augmente fortement les chances de double frappe (Combo).',
      'Permet de charger vos ressources de classe plus vite que votre adversaire.',
    ],
    bestFor: 'Assassin & Rôdeur (utile à toutes les classes)',
  },
  {
    key: 'intelligence',
    short: 'INT',
    label: 'Intelligence',
    color: '#C084FC',
    summary: 'Augmente la puissance des sorts, des armes arcaniques et la réserve de Mana.',
    effects: [
      'Multiplie les dégâts des sorts (Boule de Feu, Éclair, Nova de Givre, Météore…) et des bâtons/orbes.',
      'Augmente votre Mana maximum et renforce la Barrière de Mana.',
      'Améliore la résistance magique contre les autres lanceurs de sorts.',
    ],
    bestFor: 'Arcaniste',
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
}

export const CLASS_GUIDE: readonly ClassGuideEntry[] = [
  {
    id: 'gladiateur',
    name: 'Gladiateur',
    tagline: 'Tank de contre-attaque, maître du bouclier et de la Posture',
    accentColor: '#E11D48',
    weaponStyle: 'Épées, lances et boucliers lourds',
    offhandAdvice: 'Idéal avec un Bouclier (bloque aussi les flèches)',
    resourceName: 'Charges de Bastion (max 3)',
    howToCharge: 'Gagne du Bastion en parant, en bloquant ou en encaissant des coups.',
    passiveName: 'Rempart d’Arène',
    passiveDetail: '+22 % dégâts en mêlée, +14 % Parade, +16 % Résistance aux Sorts et +32 % dégâts en Contre-attaque.',
    ultimateName: 'Assaut du Bastion (dès 2 charges)',
    ultimateDetail: 'Charge au bouclier qui étourdit l’ennemi, restaure +10 % PV, rend +28 Posture et active la Garde.',
    keyStats: ['hp', 'strength'],
    strengths: ['Très solide contre les burst rapides', 'Contre-attaques punitives', 'Contrôle par étourdissement'],
    weaknesses: ['Moins rapide que l’Assassin', 'Vulnérable aux brise-gardes du Berserker'],
  },
  {
    id: 'berserker',
    name: 'Berserker',
    tagline: 'Colosse à 2 mains, brise-garde et vol de vie en Frénésie',
    accentColor: '#DC2626',
    weaponStyle: 'Haches lourdes, masses et armes à 2 mains',
    offhandAdvice: 'Recommandé Sans Bouclier (+12 % dégâts Mains Libres)',
    resourceName: 'Charges de Frénésie (max 5)',
    howToCharge: 'Chaque attaque infligée ajoute +1 Frénésie (+5 % dégâts et +3 % vol de vie par charge).',
    passiveName: 'Frénésie Sanguinaire',
    passiveDetail: '+18 % dégâts en mêlée, +25 % Brise-Garde, +24 % gain de Furie et +12 % Résistance aux Sorts.',
    ultimateName: 'Fureur Sanguinaire (dès 3 charges)',
    ultimateDetail: 'Frappe dévastatrice qui brise instantanément la garde adverse et vous soigne de 18 % de vos PV max.',
    keyStats: ['strength', 'hp'],
    strengths: ['Dégâts bruts énormes', 'Brise les tanks et boucliers', 'Se soigne en combattant'],
    weaknesses: ['Moins d’esquive', 'Sensible aux contrôles (Givre / Étourdissement)'],
  },
  {
    id: 'archer',
    name: 'Rôdeur',
    tagline: 'Tireur d’élite à distance, perce-armure et esquive agile',
    accentColor: '#10B981',
    weaponStyle: 'Arcs longs, arbalètes et carquois',
    offhandAdvice: 'Recommandé avec Carquois ou Mains Libres',
    resourceName: 'Marques du Chasseur (max 3 sur la cible)',
    howToCharge: 'Chaque tir ou esquive réussie pose 1 Marque sur l’adversaire.',
    passiveName: 'Marques du Chasseur',
    passiveDetail: '+10 % dégâts à distance, +5 % Esquive, +5 % Critique à distance et perce 16 % des parades adverses.',
    ultimateName: 'Salve Perforante (dès 2 Marques)',
    ultimateDetail: 'Déclenche une volée de 3 flèches critiques perforantes suivie d’un bond arrière défensif.',
    keyStats: ['agility', 'speed'],
    strengths: ['Pression constante à distance', 'Ignore une partie des parades', 'Très mobile et dur à toucher'],
    weaknesses: ['Moins de PV de base', 'Doit éviter de rester coincé au corps-à-corps'],
  },
  {
    id: 'arcaniste',
    name: 'Arcaniste',
    tagline: 'Mage élémentaire à Mana, contrôle de zone et Barrière magique',
    accentColor: '#7C3AED',
    weaponStyle: 'Bâtons runiques, sceptres et focus astraux',
    offhandAdvice: 'Idéal avec un Focus Astral ou Mains Libres',
    resourceName: 'Mana + Orbes Arcaniques (max 3)',
    howToCharge: 'Lancez des sorts ou des tirs arcaniques pour charger vos Orbes (+4 % dégâts des sorts par Orbe).',
    passiveName: 'Orbes Arcaniques',
    passiveDetail: '+8 % dégâts sur tous les sorts et attaques arcaniques, +8 % Résistance magique et gain de Furie amélioré sur sort.',
    ultimateName: 'Surcharge Cosmique (dès 2 Orbes)',
    ultimateDetail: 'Invoque un Météore Arcanique (Brûlure sur la durée) et génère une Barrière de Mana absorbant les prochains coups.',
    keyStats: ['intelligence', 'speed'],
    strengths: ['Sorts variés (Feu, Givre, Foudre)', 'Barrière de Mana protectrice', 'Contrôle du rythme de combat'],
    weaknesses: ['Fragile sans sa Barrière', 'Doit gérer son Mana sur les longs combats'],
  },
  {
    id: 'assassin',
    name: 'Assassin',
    tagline: 'Duelliste ultra-rapide, critiques létaux, poison et combos',
    accentColor: '#0284C7',
    weaponStyle: 'Dagues, katars, lames doubles et poisons',
    offhandAdvice: 'Recommandé Sans Bouclier ou Lame Main-Gauche',
    resourceName: 'Énergie + Points d’Ombre (max 3)',
    howToCharge: 'Génère 1 Point d’Ombre sur chaque Frappe Rapide, Critique, Feinte ou Esquive.',
    passiveName: 'Arts de l’Ombre',
    passiveDetail: '+9 % Chances de Critique, +15 % Dégâts Critiques, +9 % Chances de Combo et +5 % Esquive.',
    ultimateName: 'Éviscération Fantôme (dès 2 Points d’Ombre)',
    ultimateDetail: 'Téléportation dans le dos de la cible pour une double entaille critique garantie qui applique Saignement.',
    keyStats: ['speed', 'agility'],
    strengths: ['Frappe presque toujours en premier', 'Burst critique et combos explosifs', 'Saignement & Poison cumulatifs'],
    weaknesses: ['Peu de PV', 'Puni sévèrement par les contre-attaques du Gladiateur'],
  },
];

export const CLASS_GUIDE_BY_ID: Record<BuildClassId, ClassGuideEntry> = Object.fromEntries(
  CLASS_GUIDE.map((c) => [c.id, c])
) as Record<BuildClassId, ClassGuideEntry>;
