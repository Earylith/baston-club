import { BruteStats, BuildClassId } from './types';

export type StatAffinityTier = 'optimal' | 'synergy' | 'hybrid';

export interface StatAffinityMeta {
  tier: StatAffinityTier;
  badge: string;
  shortBadge: string;
  color: string;
  /** Multiplicateur de coût en Or au Camp d'entraînement (0.85 = -15%, 1.0 = normal, 1.15 = +15%). */
  trainingCostMult: number;
  /** Bonus de points lors du choix d'Entraînement à la montée de niveau (0 ou +1). */
  levelUpBonusPts: number;
  /** Conseil de theory-building spécifique à cette classe pour cette stat. */
  buildTip: string;
}

const TIER_STYLES: Record<
  StatAffinityTier,
  { badge: string; shortBadge: string; color: string; trainingCostMult: number; levelUpBonusPts: number }
> = {
  optimal: {
    badge: '★ Optimisée',
    shortBadge: '★ Opt.',
    color: '#4ADE80',
    trainingCostMult: 0.85,
    levelUpBonusPts: 1,
  },
  synergy: {
    badge: '◆ Synergie',
    shortBadge: '◆ Syn.',
    color: '#E8B54A',
    trainingCostMult: 1,
    levelUpBonusPts: 0,
  },
  hybrid: {
    badge: '○ Hybride',
    shortBadge: '○ Hyb.',
    color: '#94A3B8',
    trainingCostMult: 1.15,
    levelUpBonusPts: 0,
  },
};

const CLASS_STAT_TIERS: Record<BuildClassId, Record<keyof BruteStats, { tier: StatAffinityTier; tip: string }>> = {
  gladiateur: {
    hp: { tier: 'optimal', tip: 'Cœur du Gladiateur : maximise les PV et le soin de l’Assaut du Bastion.' },
    strength: { tier: 'optimal', tip: 'Booste l’épée/lance (+22 % mêlée) et les contre-attaques (+32 %).' },
    agility: { tier: 'synergy', tip: 'Renforce les chances de parade, de contre et les coups critiques.' },
    speed: { tier: 'synergy', tip: 'Permet de poser sa Garde avant l’adversaire et d’enchaîner.' },
    intelligence: { tier: 'hybrid', tip: 'Build Paladin anti-mage : résistance aux sorts/contrôles + dégâts du spécial.' },
  },
  berserker: {
    hp: { tier: 'optimal', tip: 'Permet d’encaisser sans bouclier et augmente le soin de Fureur Sanguinaire (18 % PV).' },
    strength: { tier: 'optimal', tip: 'Stat reine : dégâts bruts massifs (+18 % mêlée), brise-garde et vol de vie.' },
    speed: { tier: 'synergy', tip: 'Charge la Frénésie (max 5) beaucoup plus vite grâce aux combos.' },
    agility: { tier: 'hybrid', tip: 'Build Critique / Esquive : transforme vos coups lourds en critiques dévastateurs.' },
    intelligence: { tier: 'hybrid', tip: 'Build Chaman de Guerre : résiste au givre/étourdissement et booste vos cris/sorts.' },
  },
  archer: {
    agility: { tier: 'optimal', tip: 'Stat reine : dégâts des arcs (+10 % distance), esquive et critique à distance.' },
    speed: { tier: 'optimal', tip: 'Pose vos Marques du Chasseur dès le tour 1 et enchaîne les tirs.' },
    hp: { tier: 'synergy', tip: 'Sécurise le duel contre les Assassins et les gros bursts magiques.' },
    strength: { tier: 'synergy', tip: 'Utile en build hybride mêlée/distance si l’ennemi colle au corps-à-corps.' },
    intelligence: { tier: 'hybrid', tip: 'Build Chasseur Arcanique : renforce vos pièges/sorts et la résistance aux contrôles.' },
  },
  arcaniste: {
    intelligence: { tier: 'optimal', tip: 'Stat reine : puissance des sorts, bâtons arcaniques, Mana et Barrière magique.' },
    speed: { tier: 'optimal', tip: 'Charge vos Orbes Arcaniques en premier et contrôle le rythme du combat.' },
    hp: { tier: 'synergy', tip: 'Build Mage-Tank : survie renforcée en attendant la Surcharge Cosmique.' },
    agility: { tier: 'synergy', tip: 'Ajoute de l’esquive et des critiques sur vos tirs arcaniques.' },
    strength: { tier: 'hybrid', tip: 'Build Lame-Sort : renforce les frappes physiques quand le Mana baisse.' },
  },
  assassin: {
    speed: { tier: 'optimal', tip: 'Stat reine : initiative garantie, combos (+9 %) et génération rapide de Points d’Ombre.' },
    agility: { tier: 'optimal', tip: 'Maximise les critiques (+9 % crit / +15 % dég. crit), l’esquive et les dagues.' },
    strength: { tier: 'synergy', tip: 'Augmente les dégâts de base des lames et la pression sur les tanks.' },
    hp: { tier: 'hybrid', tip: 'Build Bruiser : sacrifie un peu de burst pour résister aux contre-attaques.' },
    intelligence: { tier: 'hybrid', tip: 'Build Ombre & Poison : booste vos techniques d’ombre, énergie et résistance aux sorts.' },
  },
};

export function getStatAffinity(classId: BuildClassId, stat: keyof BruteStats): StatAffinityMeta {
  const entry = CLASS_STAT_TIERS[classId]?.[stat] ?? CLASS_STAT_TIERS.gladiateur[stat];
  const style = TIER_STYLES[entry.tier];
  return {
    tier: entry.tier,
    badge: style.badge,
    shortBadge: style.shortBadge,
    color: style.color,
    trainingCostMult: style.trainingCostMult,
    levelUpBonusPts: style.levelUpBonusPts,
    buildTip: entry.tip,
  };
}
