import { Brute, QuestDef, QuestProgress } from './types';

export const ARENA_QUESTS: QuestDef[] = [
  {
    id: 'quest_first_win',
    title: 'Baptême de Sable',
    description: 'Remporter votre premier duel dans l’Arène.',
    target: 1,
    rewardGold: 65,
    rewardXp: 3,
    metric: 'wins',
  },
  {
    id: 'quest_manual_tactician',
    title: 'Stratège de l’Arène',
    description: 'Gagner 2 duels en Mode Manuel.',
    target: 2,
    rewardGold: 110,
    rewardXp: 5,
    metric: 'manualWins',
  },
  {
    id: 'quest_first_boss',
    title: 'Briseur de Champion',
    description: 'Vaincre votre premier Champion Boss de Ligue.',
    target: 1,
    rewardGold: 140,
    rewardXp: 6,
    metric: 'defeatedBosses',
  },
  {
    id: 'quest_arsenal_smith',
    title: 'Client de la Forge',
    description: 'Posséder au moins 3 armes dans votre arsenal.',
    target: 3,
    rewardGold: 95,
    rewardXp: 4,
    metric: 'weaponsCount',
  },
  {
    id: 'quest_streak_3',
    title: 'Série Invaincue',
    description: 'Atteindre une série de 3 victoires consécutives.',
    target: 3,
    rewardGold: 150,
    rewardXp: 7,
    metric: 'bestStreak',
  },
  {
    id: 'quest_crit_master',
    title: 'Main Chirurgicale',
    description: 'Infliger 8 coups critiques au total en combat.',
    target: 8,
    rewardGold: 130,
    rewardXp: 6,
    metric: 'totalCrits',
  },
  {
    id: 'quest_beast_tamer',
    title: 'Maître des Bêtes',
    description: 'Dompter un compagnon de combat.',
    target: 1,
    rewardGold: 160,
    rewardXp: 8,
    metric: 'petsCount',
  },
  {
    id: 'quest_perfect_parry',
    title: 'Réflexes d’Acier',
    description: 'Réussir 3 Parades Parfaites en combat manuel.',
    target: 3,
    rewardGold: 145,
    rewardXp: 7,
    metric: 'perfectParries',
  },
  {
    id: 'quest_posture_breaker',
    title: 'Briseur de Posture',
    description: 'Briser la posture ennemie 3 fois en arène.',
    target: 3,
    rewardGold: 135,
    rewardXp: 6,
    metric: 'postureBreaks',
  },
  {
    id: 'quest_pantheon_hunter',
    title: 'Chasseur de Titans',
    description: 'Vaincre 3 Champions Boss de Ligue.',
    target: 3,
    rewardGold: 320,
    rewardXp: 14,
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
