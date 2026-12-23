import { buildOf } from './builds';
import { BruteStats, BuildClassId } from './types';

export type StatAffinityTier = 'optimal' | 'synergy' | 'hybrid';

export interface StatAffinityMeta {
  tier: StatAffinityTier;
  badge: string;
  shortBadge: string;
  color: string;
  /** Bonus de points lors du choix d'Entraînement à la montée de niveau (0 ou +1). */
  levelUpBonusPts: number;
  /** À quoi cette caractéristique sert dans cette classe, et la voie qui en vit. */
  buildTip: string;
}

/** Les deux caractéristiques de la voie choisie rapportent un point de plus ; les autres servent aussi, sans bonus. */
const TIER_STYLES: Record<StatAffinityTier, Pick<StatAffinityMeta, 'badge' | 'shortBadge' | 'color' | 'levelUpBonusPts'>> = {
  optimal: { badge: 'Votre voie', shortBadge: 'Voie', color: '#4ADE80', levelUpBonusPts: 1 },
  synergy: { badge: 'Appoint', shortBadge: 'Appoint', color: '#E8B54A', levelUpBonusPts: 0 },
  hybrid: { badge: 'Hybride', shortBadge: 'Hybride', color: '#94A3B8', levelUpBonusPts: 0 },
};

const TIPS: Record<BuildClassId, Record<keyof BruteStats, string>> = {
  gladiateur: {
    hp: 'Voie du Colosse : avec ses masses, les PV font aussi les dégâts.',
    strength: 'Voie du Rempart : épées, lances et masses d’armes en vivent.',
    agility: 'Voie du Duelliste : rapières, esquives et contres.',
    speed: 'Plus de tours : la Garde se relève plus souvent et les Bastions montent plus vite.',
    intelligence: 'Voie du Paladin : techniques, soins et armes bénies.',
  },
  berserker: {
    hp: 'Voie de l’Ogre : ses gourdins frappent avec les PV.',
    strength: 'Voie du Ravageur : haches, marteaux et espadons en vivent.',
    agility: 'Voie de l’Écorcheur : hachettes et griffes, deux coups à chaque attaque.',
    speed: 'Plus de tours et d’enchaînements : la Frénésie monte plus vite.',
    intelligence: 'Voie du Chaman : brûlures, poisons et techniques.',
  },
  archer: {
    hp: 'Voie du Meneur de meute : tenir bon pendant que le familier travaille.',
    strength: 'Voie de l’Arbalétrier : arbalètes et grands arcs.',
    agility: 'Voie du Tireur : arcs, esquive et critiques.',
    speed: 'Nourrit aussi les arcs : plus de tirs, et le premier.',
    intelligence: 'Voie du Chasseur arcanique : flèches gravées, états et pièges.',
  },
  arcaniste: {
    hp: 'Voie du Mage de sang : ses sceptres frappent avec les PV.',
    strength: 'Voie du Mage de guerre : lames gravées, au contact.',
    agility: 'Critiques et esquive : de la marge pour un combattant fragile.',
    speed: 'Voie du Chronomage : jouer plus souvent, lancer plus souvent.',
    intelligence: 'Voie de l’Élémentaliste : sorts, bâtons, mana et barrière.',
  },
  assassin: {
    hp: 'De la marge : un assassin tombe souvent à un coup près.',
    strength: 'Voie du Boucher : grandes lames et mises à mort.',
    agility: 'Voie de l’Ombre : dagues, critiques et esquive.',
    speed: 'Voie de la Lame de vent : agir plus souvent, enchaîner.',
    intelligence: 'Voie de l’Empoisonneur : poisons et siphon.',
  },
};

export function getStatAffinity(classId: BuildClassId, stat: keyof BruteStats, build?: string | null): StatAffinityMeta {
  const voie = buildOf(classId, build);
  const tier: StatAffinityTier = voie.main.includes(stat)
    ? 'optimal'
    : stat === 'hp' || voie.weights[stat] >= 0.85
      ? 'synergy'
      : 'hybrid';
  return { tier, ...TIER_STYLES[tier], buildTip: TIPS[classId][stat] };
}
