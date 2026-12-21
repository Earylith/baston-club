import { MAX_LEVEL } from './balance';
import { BossDef, Brute, EquippedGear, Rarity } from './types';

export type BossPhase2Kind =
  | 'rock_skin'
  | 'canyon_rain'
  | 'inferno_surge'
  | 'shadow_dance'
  | 'sacred_aegis'
  | 'imperial_fury'
  | 'absolute_blizzard'
  | 'dragon_breath'
  | 'time_stop';

export interface SealStatPatch {
  hpPct?: number;
  critBonus?: number;
  critDamageBonus?: number;
  spellBoost?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  blockBonus?: number;
  postureBonus?: number;
  weaponDamagePct?: number;
  startingRage?: number;
  damageReduction?: number;
  spellResist?: number;
  lifestealRatio?: number;
  allDamagePct?: number;
}

export interface ChampionProfile {
  bossId: string;
  /** Niveau de défi recommandé (aligné sur boss.level) */
  lore: string;
  /** Mécanique de Phase 2 déclenchée automatiquement quand le boss passe sous 50 % PV */
  phase2Name: string;
  phase2Desc: string;
  phase2Kind: BossPhase2Kind;
  /** Sceau passif permanent exclusif au PvE (cumulable sur les 9 champions) */
  sealName: string;
  sealDesc: string;
  sealAwakenedDesc: string;
  sealColor: string;
  sealBonuses: SealStatPatch;
  heroicSealBonuses: SealStatPatch;
  /** Récompenses exclusives PvE — 1ère victoire Normale */
  firstClearShards: number;
  firstClearChest: Rarity;
  firstClearFureur: number;
  /** Récompenses exclusives PvE — 1ère victoire Héroïque (boss scalé à votre niveau + 2) */
  heroicClearShards: number;
  heroicClearChest: Rarity;
  heroicClearFureur: number;
  /** Récompense de farm Héroïque sur les victoires suivantes */
  heroicRepeatShards: number;
  /** Difficulté PvE supérieure aux rivaux */
  powerMult: number;
  hpMult: number;
  /** Stuff visuel iconique porté par le Champion */
  iconicGear: EquippedGear;
}

export const CHAMPION_PROFILES: Record<string, ChampionProfile> = {
  boss_gorgon: {
    bossId: 'boss_gorgon',
    lore: 'Colosse invaincu des fosses de sable. Il brise les boucliers à mains nues.',
    phase2Name: 'Peau de Roc',
    phase2Desc: '+30 Posture, Garde active et +25 % Furie dès 50 % PV.',
    phase2Kind: 'rock_skin',
    sealName: 'Sceau du Colosse',
    sealDesc: '+5 % PV max permanents',
    sealAwakenedDesc: '+7 % PV max permanents (Éveillé ★)',
    sealColor: '#EA580C',
    sealBonuses: { hpPct: 0.05 },
    heroicSealBonuses: { hpPct: 0.02 },
    firstClearShards: 28,
    firstClearChest: 'peu_commun',
    firstClearFureur: 2,
    heroicClearShards: 45,
    heroicClearChest: 'rare',
    heroicClearFureur: 2,
    heroicRepeatShards: 18,
    powerMult: 1.12,
    hpMult: 1.24,
    iconicGear: {
      helm: 'bers_helm_v1_com',
      shoulders: 'bers_shoulders_v1_com',
      armor: 'bers_armor_v1_com',
      gloves: 'bers_gloves_v1_com',
      amulet: 'bers_amulet_v1_com',
      shield: 'bers_shield_v1_com',
    },
  },
  boss_sylla: {
    bossId: 'boss_sylla',
    lore: 'Traqueuse fantôme du Canyon Rouge accompagnée de son loup alpha.',
    phase2Name: 'Pluie du Canyon',
    phase2Desc: 'Gagne +2 Marques de Chasse, Esquive boostée et Lame affûtée à 50 % PV.',
    phase2Kind: 'canyon_rain',
    sealName: 'Sceau de l’Œil d’Aigle',
    sealDesc: '+3 % Critique permanent',
    sealAwakenedDesc: '+4,5 % Critique permanent (Éveillé ★)',
    sealColor: '#10B981',
    sealBonuses: { critBonus: 0.03 },
    heroicSealBonuses: { critBonus: 0.015 },
    firstClearShards: 34,
    firstClearChest: 'peu_commun',
    firstClearFureur: 2,
    heroicClearShards: 52,
    heroicClearChest: 'rare',
    heroicClearFureur: 2,
    heroicRepeatShards: 20,
    powerMult: 1.14,
    hpMult: 1.24,
    iconicGear: {
      helm: 'rod_helm_v2_unc',
      shoulders: 'rod_shoulders_v2_unc',
      armor: 'rod_armor_v2_unc',
      gloves: 'rod_gloves_v2_unc',
      amulet: 'rod_amulet_v2_unc',
      shield: 'rod_shield_v2_unc',
    },
  },
  boss_pyrrhos: {
    bossId: 'boss_pyrrhos',
    lore: 'Maître pyromancien qui incinère quiconque ose braver son sanctuaire.',
    phase2Name: 'Embrasement',
    phase2Desc: '+45 Mana, +30 % Furie et vous inflige Brûlure (2 tours) à 50 % PV.',
    phase2Kind: 'inferno_surge',
    sealName: 'Sceau de la Braise',
    sealDesc: '+5 % Puissance des sorts & spéciaux',
    sealAwakenedDesc: '+8 % Puissance des sorts & spéciaux (Éveillé ★)',
    sealColor: '#F97316',
    sealBonuses: { spellBoost: 0.05 },
    heroicSealBonuses: { spellBoost: 0.03 },
    firstClearShards: 42,
    firstClearChest: 'rare',
    firstClearFureur: 2,
    heroicClearShards: 62,
    heroicClearChest: 'epique',
    heroicClearFureur: 2,
    heroicRepeatShards: 22,
    powerMult: 1.16,
    hpMult: 1.26,
    iconicGear: {
      helm: 'arca_helm_v2_unc',
      shoulders: 'arca_shoulders_v2_unc',
      armor: 'arca_armor_v3_rar',
      gloves: 'arca_gloves_v2_unc',
      amulet: 'arca_amulet_v2_unc',
      shield: 'arca_shield_v2_unc',
    },
  },
  boss_kurokage: {
    bossId: 'boss_kurokage',
    lore: 'Ronin sans maître à la lame empoisonnée, insaisissable sous son masque Oni.',
    phase2Name: 'Danse des Ombres',
    phase2Desc: '+2 charges d’Ombre, Esquive accrue et Lame enduite de Poison (3 t) à 50 % PV.',
    phase2Kind: 'shadow_dance',
    sealName: 'Sceau de l’Ombre',
    sealDesc: '+3 % Esquive & +3 % Contre permanents',
    sealAwakenedDesc: '+4,5 % Esquive & +4,5 % Contre (Éveillé ★)',
    sealColor: '#A855F7',
    sealBonuses: { dodgeBonus: 0.03, counterBonus: 0.03 },
    heroicSealBonuses: { dodgeBonus: 0.015, counterBonus: 0.015 },
    firstClearShards: 50,
    firstClearChest: 'rare',
    firstClearFureur: 3,
    heroicClearShards: 72,
    heroicClearChest: 'epique',
    heroicClearFureur: 3,
    heroicRepeatShards: 24,
    powerMult: 1.18,
    hpMult: 1.28,
    iconicGear: {
      helm: 'assa_helm_v3_rar',
      shoulders: 'assa_shoulders_v3_rar',
      armor: 'assa_armor_v3_rar',
      gloves: 'assa_gloves_v3_rar',
      amulet: 'assa_amulet_v3_rar',
      shield: 'assa_shield_v3_rar',
    },
  },
  boss_valkyrie: {
    bossId: 'boss_valkyrie',
    lore: 'Gardienne ailée de la Citadelle : son Égide brise les assauts les plus violents.',
    phase2Name: 'Rempart Sacré',
    phase2Desc: 'Active Égide (2 t), récupère 12 % PV et +35 Posture à 50 % PV.',
    phase2Kind: 'sacred_aegis',
    sealName: 'Sceau de l’Égide',
    sealDesc: '+4 % Parade & +12 Posture max permanents',
    sealAwakenedDesc: '+6 % Parade & +20 Posture max (Éveillé ★)',
    sealColor: '#38BDF8',
    sealBonuses: { blockBonus: 0.04, postureBonus: 12 },
    heroicSealBonuses: { blockBonus: 0.02, postureBonus: 8 },
    firstClearShards: 62,
    firstClearChest: 'rare',
    firstClearFureur: 3,
    heroicClearShards: 85,
    heroicClearChest: 'epique',
    heroicClearFureur: 3,
    heroicRepeatShards: 26,
    powerMult: 1.21,
    hpMult: 1.32,
    iconicGear: {
      helm: 'glad_helm_v4_epi',
      shoulders: 'glad_shoulders_v4_epi',
      armor: 'glad_armor_v4_epi',
      gloves: 'glad_gloves_v4_epi',
      amulet: 'glad_amulet_v4_epi',
      shield: 'glad_shield_v4_epi',
    },
  },
  boss_maximus: {
    bossId: 'boss_maximus',
    lore: 'L’Imperator sanglant de la Citadelle, accompagné de son ours de guerre.',
    phase2Name: 'Fureur Impériale',
    phase2Desc: '+3 Frénésie, +40 % Furie, Inarrêtable (2 t) et Lame affûtée à 50 % PV.',
    phase2Kind: 'imperial_fury',
    sealName: 'Sceau de l’Imperator',
    sealDesc: '+6 % Dégâts d’armes & +10 Furie au départ',
    sealAwakenedDesc: '+9 % Dégâts d’armes & +15 Furie au départ (Éveillé ★)',
    sealColor: '#DC2626',
    sealBonuses: { weaponDamagePct: 0.06, startingRage: 10 },
    heroicSealBonuses: { weaponDamagePct: 0.03, startingRage: 5 },
    firstClearShards: 78,
    firstClearChest: 'epique',
    firstClearFureur: 3,
    heroicClearShards: 105,
    heroicClearChest: 'epique',
    heroicClearFureur: 3,
    heroicRepeatShards: 28,
    powerMult: 1.23,
    hpMult: 1.35,
    iconicGear: {
      helm: 'bers_helm_v4_epi',
      shoulders: 'bers_shoulders_v4_epi',
      armor: 'bers_armor_v4_epi',
      gloves: 'bers_gloves_v4_epi',
      amulet: 'bers_amulet_v4_epi',
      shield: 'bers_shield_v4_epi',
    },
  },
  boss_boreas: {
    bossId: 'boss_boreas',
    lore: 'Archimage glacial qui fige ses adversaires sous une tempête astrale.',
    phase2Name: 'Blizzard Absolu',
    phase2Desc: 'Barrière arcanique, +50 Mana et Givre (2 t) sur vous à 50 % PV.',
    phase2Kind: 'absolute_blizzard',
    sealName: 'Sceau du Givre Éternel',
    sealDesc: '+4 % Réduction de dégâts & +4 % Résist. sorts',
    sealAwakenedDesc: '+6 % Réduction de dégâts & +6 % Résist. sorts (Éveillé ★)',
    sealColor: '#7DD3FC',
    sealBonuses: { damageReduction: 0.04, spellResist: 0.04 },
    heroicSealBonuses: { damageReduction: 0.02, spellResist: 0.02 },
    firstClearShards: 95,
    firstClearChest: 'epique',
    firstClearFureur: 4,
    heroicClearShards: 125,
    heroicClearChest: 'legendaire',
    heroicClearFureur: 4,
    heroicRepeatShards: 32,
    powerMult: 1.26,
    hpMult: 1.38,
    iconicGear: {
      helm: 'arca_helm_v4b_epi',
      shoulders: 'arca_shoulders_v4b_epi',
      armor: 'arca_armor_v4b_epi',
      gloves: 'arca_gloves_v4b_epi',
      amulet: 'arca_amulet_v4b_epi',
      shield: 'arca_shield_v4b_epi',
    },
  },
  boss_drakonis: {
    bossId: 'boss_drakonis',
    lore: 'Fléau draconique du Panthéon de Fer, forgé dans la foudre et les flammes.',
    phase2Name: 'Souffle Draconique',
    phase2Desc: 'Brûlure (2 t), soin +10 % PV, +40 % Furie et Lame affûtée à 50 % PV.',
    phase2Kind: 'dragon_breath',
    sealName: 'Sceau du Dragon',
    sealDesc: '+4 % Vol de vie & +10 % Dégâts critiques',
    sealAwakenedDesc: '+6 % Vol de vie & +16 % Dégâts critiques (Éveillé ★)',
    sealColor: '#F59E0B',
    sealBonuses: { lifestealRatio: 0.04, critDamageBonus: 0.1 },
    heroicSealBonuses: { lifestealRatio: 0.02, critDamageBonus: 0.06 },
    firstClearShards: 120,
    firstClearChest: 'legendaire',
    firstClearFureur: 4,
    heroicClearShards: 150,
    heroicClearChest: 'legendaire',
    heroicClearFureur: 4,
    heroicRepeatShards: 36,
    powerMult: 1.29,
    hpMult: 1.4,
    iconicGear: {
      helm: 'bers_helm_v5_leg',
      shoulders: 'bers_shoulders_v5_leg',
      armor: 'bers_armor_v5_leg',
      gloves: 'bers_gloves_v5_leg',
      amulet: 'bers_amulet_v5_leg',
      shield: 'bers_shield_v5_leg',
    },
  },
  boss_kronos: {
    bossId: 'boss_kronos',
    lore: 'Empereur immortel de l’Olympe : le défi PvE ultime de Baston Club.',
    phase2Name: 'Arrêt du Temps',
    phase2Desc: 'Soin +14 % PV, +50 % Furie, Égide et Inarrêtable (2 t) à 50 % PV.',
    phase2Kind: 'time_stop',
    sealName: 'Sceau de l’Immortel',
    sealDesc: '+6 % Tous dégâts & +6 % PV max permanents',
    sealAwakenedDesc: '+10 % Tous dégâts & +10 % PV max (Éveillé ★)',
    sealColor: '#FACC15',
    sealBonuses: { allDamagePct: 0.06, hpPct: 0.06 },
    heroicSealBonuses: { allDamagePct: 0.04, hpPct: 0.04 },
    firstClearShards: 150,
    firstClearChest: 'legendaire',
    firstClearFureur: 5,
    heroicClearShards: 200,
    heroicClearChest: 'legendaire',
    heroicClearFureur: 5,
    heroicRepeatShards: 42,
    powerMult: 1.33,
    hpMult: 1.44,
    iconicGear: {
      helm: 'glad_helm_v5_leg',
      shoulders: 'glad_shoulders_v5_leg',
      armor: 'glad_armor_v5_leg',
      gloves: 'glad_gloves_v5_leg',
      amulet: 'glad_amulet_v5_leg',
      shield: 'glad_shield_v5_leg',
    },
  },
};

export function getChampionProfile(bossId: string): ChampionProfile | null {
  return CHAMPION_PROFILES[bossId] ?? null;
}

/** Niveau d'un Champion en mode Héroïque : toujours au-dessus du joueur pour rester un vrai défi ! */
export function getHeroicBossLevel(boss: Pick<BossDef, 'level'>, playerLevel: number): number {
  return Math.max(boss.level + 4, Math.min(MAX_LEVEL, playerLevel + 2));
}

export interface AggregatedChampionSeals {
  hpPct: number;
  critBonus: number;
  critDamageBonus: number;
  spellBoost: number;
  dodgeBonus: number;
  counterBonus: number;
  blockBonus: number;
  postureBonus: number;
  weaponDamagePct: number;
  startingRage: number;
  damageReduction: number;
  spellResist: number;
  lifestealRatio: number;
  allDamagePct: number;
  unlockedCount: number;
  awakenedCount: number;
  activeSeals: { bossId: string; name: string; desc: string; awakened: boolean; color: string }[];
}

export function computeChampionSealBonuses(
  brute: Pick<Brute, 'defeatedBosses' | 'defeatedHeroicBosses'>
): AggregatedChampionSeals {
  const out: AggregatedChampionSeals = {
    hpPct: 0,
    critBonus: 0,
    critDamageBonus: 0,
    spellBoost: 0,
    dodgeBonus: 0,
    counterBonus: 0,
    blockBonus: 0,
    postureBonus: 0,
    weaponDamagePct: 0,
    startingRage: 0,
    damageReduction: 0,
    spellResist: 0,
    lifestealRatio: 0,
    allDamagePct: 0,
    unlockedCount: 0,
    awakenedCount: 0,
    activeSeals: [],
  };

  const defeated = new Set(brute.defeatedBosses ?? []);
  const heroic = new Set(brute.defeatedHeroicBosses ?? []);

  const addPatch = (p: SealStatPatch) => {
    out.hpPct += p.hpPct ?? 0;
    out.critBonus += p.critBonus ?? 0;
    out.critDamageBonus += p.critDamageBonus ?? 0;
    out.spellBoost += p.spellBoost ?? 0;
    out.dodgeBonus += p.dodgeBonus ?? 0;
    out.counterBonus += p.counterBonus ?? 0;
    out.blockBonus += p.blockBonus ?? 0;
    out.postureBonus += p.postureBonus ?? 0;
    out.weaponDamagePct += p.weaponDamagePct ?? 0;
    out.startingRage += p.startingRage ?? 0;
    out.damageReduction += p.damageReduction ?? 0;
    out.spellResist += p.spellResist ?? 0;
    out.lifestealRatio += p.lifestealRatio ?? 0;
    out.allDamagePct += p.allDamagePct ?? 0;
  };

  for (const profile of Object.values(CHAMPION_PROFILES)) {
    if (!defeated.has(profile.bossId)) continue;
    out.unlockedCount += 1;
    addPatch(profile.sealBonuses);
    const isAwakened = heroic.has(profile.bossId);
    if (isAwakened) {
      out.awakenedCount += 1;
      addPatch(profile.heroicSealBonuses);
    }
    out.activeSeals.push({
      bossId: profile.bossId,
      name: profile.sealName,
      desc: isAwakened ? profile.sealAwakenedDesc : profile.sealDesc,
      awakened: isAwakened,
      color: profile.sealColor,
    });
  }

  return out;
}
