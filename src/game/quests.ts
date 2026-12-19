import { Brute, QuestDef, QuestProgress } from './types';

export const ARENA_QUESTS: QuestDef[] = [
  // Début d'aventure (Niv. 1–10) — récompenses calibrées sans inflation d'or
  {
    id: 'quest_first_win',
    title: 'Baptême de Sable',
    description: 'Remporter 3 duels dans l’Arène.',
    target: 3,
    rewardGold: 55,
    rewardXp: 4,
    metric: 'wins',
  },
  {
    id: 'quest_manual_tactician',
    title: 'Stratège de l’Arène',
    description: 'Gagner 5 duels en Mode Manuel.',
    target: 5,
    rewardGold: 80,
    rewardXp: 6,
    metric: 'manualWins',
  },
  {
    id: 'quest_first_boss',
    title: 'Briseur de Champion',
    description: 'Vaincre votre premier Champion Boss de Ligue.',
    target: 1,
    rewardGold: 100,
    rewardXp: 7,
    metric: 'defeatedBosses',
  },
  {
    id: 'quest_arsenal_smith',
    title: 'Client de la Forge',
    description: 'Posséder au moins 4 armes dans votre arsenal.',
    target: 4,
    rewardGold: 75,
    rewardXp: 5,
    metric: 'weaponsCount',
  },
  {
    id: 'quest_streak_3',
    title: 'Série Invaincue',
    description: 'Atteindre une série de 4 victoires consécutives.',
    target: 4,
    rewardGold: 95,
    rewardXp: 8,
    metric: 'bestStreak',
  },
  {
    id: 'quest_crit_master',
    title: 'Main Chirurgicale',
    description: 'Infliger 15 coups critiques au total en combat.',
    target: 15,
    rewardGold: 90,
    rewardXp: 7,
    metric: 'totalCrits',
  },
  {
    id: 'quest_beast_tamer',
    title: 'Maître des Bêtes',
    description: 'Dompter un compagnon de combat.',
    target: 1,
    rewardGold: 95,
    rewardXp: 8,
    metric: 'petsCount',
  },
  {
    id: 'quest_perfect_parry',
    title: 'Réflexes d’Acier',
    description: 'Réussir 5 Parades Parfaites en combat manuel.',
    target: 5,
    rewardGold: 105,
    rewardXp: 8,
    metric: 'perfectParries',
  },
  {
    id: 'quest_posture_breaker',
    title: 'Briseur de Posture',
    description: 'Briser la posture ennemie 6 fois en arène.',
    target: 6,
    rewardGold: 95,
    rewardXp: 7,
    metric: 'postureBreaks',
  },
  // Progression intermédiaire (Niv. 10–35)
  {
    id: 'quest_wins_15',
    title: 'Gladiateur Confirmé',
    description: 'Remporter 15 victoires dans l’Arène.',
    target: 15,
    rewardGold: 120,
    rewardXp: 12,
    metric: 'wins',
  },
  {
    id: 'quest_manual_15',
    title: 'Maître Tacticien',
    description: 'Gagner 15 combats en Mode Manuel.',
    target: 15,
    rewardGold: 135,
    rewardXp: 14,
    metric: 'manualWins',
  },
  {
    id: 'quest_streak_6',
    title: 'Main Chaude',
    description: 'Réaliser une série de 6 victoires d’affilée.',
    target: 6,
    rewardGold: 145,
    rewardXp: 14,
    metric: 'bestStreak',
  },
  {
    id: 'quest_crit_40',
    title: 'Faucheur de Failles',
    description: 'Infliger 40 coups critiques au total.',
    target: 40,
    rewardGold: 130,
    rewardXp: 12,
    metric: 'totalCrits',
  },
  {
    id: 'quest_parry_15',
    title: 'Mur Impénétrable',
    description: 'Réussir 15 Parades Parfaites en mode manuel.',
    target: 15,
    rewardGold: 150,
    rewardXp: 15,
    metric: 'perfectParries',
  },
  {
    id: 'quest_posture_18',
    title: 'Marteau de Guerre',
    description: 'Briser 18 postures ennemies.',
    target: 18,
    rewardGold: 135,
    rewardXp: 13,
    metric: 'postureBreaks',
  },
  {
    id: 'quest_pantheon_hunter',
    title: 'Chasseur de Titans',
    description: 'Vaincre 3 Champions Boss de Ligue.',
    target: 3,
    rewardGold: 175,
    rewardXp: 18,
    metric: 'defeatedBosses',
  },
  {
    id: 'quest_arsenal_8',
    title: 'Collectionneur d’Acier',
    description: 'Posséder 8 armes dans votre arsenal.',
    target: 8,
    rewardGold: 140,
    rewardXp: 14,
    metric: 'weaponsCount',
  },
  {
    id: 'quest_pack_leader',
    title: 'Chef de Meute',
    description: 'Posséder les 3 compagnons (Chien, Loup et Ours).',
    target: 3,
    rewardGold: 180,
    rewardXp: 18,
    metric: 'petsCount',
  },
  // Haut niveau / Vétéran (Niv. 35–75)
  {
    id: 'quest_wins_50',
    title: 'Vétéran du Colisée',
    description: 'Remporter 50 victoires en Arène.',
    target: 50,
    rewardGold: 190,
    rewardXp: 24,
    metric: 'wins',
  },
  {
    id: 'quest_wins_120',
    title: 'Légende Vivante',
    description: 'Remporter 120 victoires en Arène.',
    target: 120,
    rewardGold: 260,
    rewardXp: 36,
    metric: 'wins',
  },
  {
    id: 'quest_streak_10',
    title: 'Intouchable',
    description: 'Enchaîner 10 victoires consécutives sans défaite.',
    target: 10,
    rewardGold: 240,
    rewardXp: 30,
    metric: 'bestStreak',
  },
  {
    id: 'quest_crit_120',
    title: 'Lame Légendaire',
    description: 'Infliger 120 coups critiques en carrière.',
    target: 120,
    rewardGold: 210,
    rewardXp: 26,
    metric: 'totalCrits',
  },
  {
    id: 'quest_parry_35',
    title: 'Grand Maître du Timing',
    description: 'Réussir 35 Parades Parfaites en combat manuel.',
    target: 35,
    rewardGold: 230,
    rewardXp: 28,
    metric: 'perfectParries',
  },
  {
    id: 'quest_boss_6',
    title: 'Fléau de l’Olympe',
    description: 'Vaincre 6 Champions Boss de Ligue.',
    target: 6,
    rewardGold: 280,
    rewardXp: 40,
    metric: 'defeatedBosses',
  },
];

export function getQuestCurrentValue(brute: Brute, progress: QuestProgress, metric: QuestDef['metric']): number {
  switch (metric) {
    case 'wins':
      return brute.wins;
    case 'manualWins':
      return progress.manualWins;
    case 'defeatedBosses':
      return brute.defeatedBosses.length;
    case 'weaponsCount':
      return brute.weapons.length;
    case 'bestStreak':
      return brute.bestStreak;
    case 'totalCrits':
      return progress.totalCrits;
    case 'petsCount':
      return brute.pets.length;
    case 'perfectParries':
      return progress.perfectParries ?? 0;
    case 'postureBreaks':
      return progress.postureBreaks ?? 0;
  }
}

export function isQuestClaimable(quest: QuestDef, brute: Brute, progress: QuestProgress): boolean {
  if (progress.claimedQuestIds.includes(quest.id)) return false;
  return getQuestCurrentValue(brute, progress, quest.metric) >= quest.target;
}

export function claimQuestReward(
  questId: string,
  brute: Brute,
  progress: QuestProgress
): { brute: Brute; progress: QuestProgress; quest: QuestDef } | null {
  const quest = ARENA_QUESTS.find((q) => q.id === questId);
  if (!quest || !isQuestClaimable(quest, brute, progress)) return null;
  return {
    quest,
    brute: {
      ...brute,
      gold: brute.gold + quest.rewardGold,
      xp: brute.xp + quest.rewardXp,
    },
    progress: {
      ...progress,
      claimedQuestIds: [...progress.claimedQuestIds, quest.id],
    },
  };
}

export function computeStreakGoldBonus(baseGold: number, nextStreak: number): number {
  if (nextStreak <= 1) return 0;
  const pct = Math.min(0.75, (nextStreak - 1) * 0.15);
  return Math.round(baseGold * pct);
}
