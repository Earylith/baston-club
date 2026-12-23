import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLevelUpChoice,
  computeEffectiveStats,
  computeGearBonuses,
  createBossBrute,
  createStarterBrute,
  generateArenaOpponents,
  generateLevelUpChoices,
  generateRivalBrute,
  getLeagueForLevel,
  getTrainingCost,
  getXpForNextLevel,
  makeTrainingChoice,
  trainBruteStat,
} from './bruteGenerator';
import { share } from './attributes';
import { getStatAffinity } from './statAffinity';
import {
  BASE_POSTURE,
  BIG_HIT,
  canClassUseItem,
  COMBAT_CLASSES,
  COMBAT_CLASS_LIST,
  computeFightRewards,
  computePowerRating,
  exportPvpSnapshot,
  getLevelGapRewardMult,
  getBruteCombatClass,
  getItemMinLevel,
  getMaxTrainingForLevel,
  getPowerMatchupLabel,
  getRemainingTrainingForLevel,
  getWeaponQuality,
  getWeaponQualityInfo,
  getWeaponQualityMult,
  BASE_VITALITY,
  MAX_LEVEL,
  MAX_WEAPON_QUALITY,
  MIN_WEAPON_QUALITY,
  NO_SHIELD_BONUS,
  RARITY_META,
  VITALITY_MULT,
} from './balance';
import { BOSSES, GEAR, GEAR_LIST, SKILL_LIST, STARTER_ORIGINS, WEAPONS, WEAPON_LIST } from './catalog';
import {
  computeActiveGearSets,
  computeAggregatedSetBonuses,
  GEAR_SETS,
  GEAR_SET_LIST,
} from './gearSets';
import {
  applyMasteryXpGains,
  drillMastery,
  getMasteryRankFromXp,
  getMasteryXp,
  getMaxDrillRankForLevel,
  getWeaponMasteryBonuses,
} from './weaponMastery';
import {
  CHAMPION_PROFILES,
  computeChampionSealBonuses,
  getHeroicBossLevel,
} from './champions';
import type { Brute as BruteT, GearSlot } from './types';

/** Équipe une pièce de chaque emplacement prise dans une panoplie. */
function equipSet(b: BruteT, setId: string, slots: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield']) {
  const eq: Partial<Record<GearSlot, string>> = {};
  for (const slot of slots) {
    const id = GEAR_SETS[setId].itemIds.find((g) => GEAR[g].slot === slot);
    if (id) eq[slot] = id;
  }
  b.equippedGear = eq;
  b.ownedGear = Object.values(eq) as string[];
  return Object.keys(eq).length;
}
import {
  CLASS_TALENT_TREES,
  computeTalentBonuses,
  getClassTalentTree,
  getAvailableTalents,
} from './talents';
import {
  applyEnchantOnGear,
  computeCraftingBonuses,
  dismantleGearPiece,
  ENCHANTS,
  GEMS,
  getDismantleYield,
  socketGemOnGear,
} from './crafting';
import { CombatSession } from './combatEngine';
import {
  awardColoredChest,
  canClaimDailyChest,
  CHEST_DROP_RATES,
  CHEST_TIER_ORDER,
  CHEST_TIERS,
  createDefaultDailyChestState,
  getChestPityProgress,
  getChestShopPrice,
  getDailyChestRarityForDay,
  MYTHIC_PITY_EVERY,
  openColoredChest,
  openDailyChest,
  openVictoryChest,
  rollCardRarity,
  rollWeaponQualityForDrop,
  VICTORY_CHEST_WINS_TARGET,
} from './dailyChest';
import { createRng } from './bruteGenerator';
import {
  canFightOpponent,
  getRematchLockStatus,
  recordOpponentWin,
} from './antiFarm';
import {
  getMaxPetLevelForBrute,
  getPetLevel,
  getScaledPetCombatStats,
  upgradePet,
} from './pets';
import {
  consumeFureur,
  createDefaultFureurState,
  formatFureurCountdown,
  FUREUR_CONFIG,
  FUREUR_SHOP_PACKS,
  getGoldFureurPackPrice,
  getMsUntilNextFureur,
  grantFureur,
  syncFureur,
} from './fureur';
import { CLASS_GUIDE, STAT_GUIDE } from './gameGuide';
import {
  buildReferralUrl,
  countClaimableDojoRewards,
  DOJO_MILESTONES,
  getDojoRank,
  getMilestoneClaimKey,
  parseMasterIdFromInput,
} from './dojoService';
import {
  createCharacterInRoster,
  createCustomizedSave,
  createDefaultSave,
  getUnlockedRosterSlots,
} from './storage';
import {
  applyEloDelta,
  bruteToOnlineRecord,
  buildChallengeUrl,
  checkPseudoAvailability,
  computeEloDelta,
  fetchLeaderboard,
  fetchMatchmakingOpponents,
  formatPseudo,
  formatPseudoLive,
  getLadderTier,
  normalizePseudoKey,
  parseChallengeIdFromInput,
  snapshotToBrute,
} from './pvpService';
import {
  ADMIN_EMAIL,
  applyAdminGiftToSave,
  isAdminUser,
} from './adminService';
import { canCompareItems, compareGearItems, compareWeaponItems } from './itemCompare';
import { computeFullCombatStats } from './combatStats';
import {
  GUEST_MAX_LEVEL,
  hasPermanentAccount,
  requiresAccountForNextLevel,
} from './authService';
import { computeStageGroundLayout, frameFighters } from './stageLayout';
import {
  ARENA_QUESTS,
  claimQuestReward,
  computeStreakGoldBonus,
  getQuestCurrentValue,
  getQuestsForBrute,
  isQuestClaimable,
} from './quests';
import { Brute, QuestProgress } from './types';

test('deterministic brute generation produces identical rivals for same name and level', () => {
  const r1 = generateRivalBrute('Brutus', 4, 0);
  const r2 = generateRivalBrute('Brutus', 4, 0);
  const r3 = generateRivalBrute('Morgoth', 4, 0);

  assert.deepEqual(r1.stats, r2.stats);
  assert.deepEqual(r1.weapons, r2.weapons);
  assert.deepEqual(r1.appearance, r2.appearance);
  assert.notEqual(r1.id, r3.id);
});

test('arena opponents returns 6 distinct rivals with archetypes scaled near player level', () => {
  const rivals = generateArenaOpponents(5, 2);
  assert.equal(rivals.length, 6);
  const names = new Set(rivals.map((r) => r.name));
  assert.equal(names.size, 6);
  for (const r of rivals) {
    assert.ok(r.level >= 4 && r.level <= 7, `Expected level 4..7, got ${r.level}`);
    assert.ok(Boolean(r.archetype));
  }
});

test('league progression and gold stat training work accurately', () => {
  assert.equal(getLeagueForLevel(1).id, 'fosse');
  assert.equal(getLeagueForLevel(6).id, 'bronze');
  assert.equal(getLeagueForLevel(13).id, 'argent');
  assert.equal(getLeagueForLevel(50).id, 'fer');

  const b = createStarterBrute('Forgeron', 101);
  b.gold = 200;
  const cost = getTrainingCost('strength', b.stats.strength, b.originId);
  const trained = trainBruteStat(b, 'strength');
  assert.ok(trained !== null);
  assert.equal(trained!.stats.strength, b.stats.strength + 1);
  assert.equal(trained!.gold, 200 - cost);
});

test('effective stats include passive skill bonuses', () => {
  const b = createStarterBrute('Testor', 12345);
  b.equippedGear = {};
  b.skills = ['force_herculeenne', 'peau_renforcee'];
  const eff = computeEffectiveStats(b);
  assert.equal(eff.strength, b.stats.strength + 4);
  assert.equal(eff.hp, Math.round((b.stats.hp + BASE_VITALITY + 24) * VITALITY_MULT));
});

test('level up choices increment level, award bonus gold, and unlock upgrades', () => {
  const b = createStarterBrute('Korrigan', 777);
  const needed = getXpForNextLevel(b.level);
  b.xp = needed + 1;

  const choices = generateLevelUpChoices(b);
  assert.ok(choices.length >= 2 && choices.length <= 4);
  assert.equal(new Set(choices.map((c) => c.id)).size, choices.length);
  assert.equal(choices[0].kind, 'train');
  const choiceA = choices[0];

  const upgraded = applyLevelUpChoice(b, choiceA);
  assert.equal(upgraded.level, 2);
  assert.equal(upgraded.xp, 1);
  assert.ok(upgraded.gold > b.gold);
  assert.ok(upgraded.stats.hp > b.stats.hp);
});

test('combat session supports manual player turn actions including spells, guard, and heavy strikes', () => {
  const player = createStarterBrute('Tacticien', 99, 'arcaniste');
  player.skills = ['boule_feu', 'eclair_celeste', 'maitrise_arcanes'];
  player.equippedSpells = ['boule_feu', 'eclair_celeste'];

  const boss = createBossBrute(BOSSES[0]);
  const session = new CombatSession(player, boss, 'colosseum', 2026);

  // Advance in manual mode until player turn arrives
  let safety = 0;
  while (!session.awaitingPlayerInput && !session.finished && safety < 15) {
    session.advanceOrStep(true);
    safety++;
  }
  assert.equal(session.awaitingPlayerInput, true);

  const actions = session.getAvailableManualActions();
  assert.ok(actions.some((a) => a.kind === 'attack'));
  assert.ok(actions.some((a) => a.kind === 'heavy'));
  assert.ok(actions.some((a) => a.kind === 'guard'));
  assert.ok(actions.some((a) => a.skillId === 'boule_feu'));

  // Cast Boule de Feu manually -> inflicts Burn!
  const spellEvents = session.executeManualAction({ kind: 'spell', skillId: 'boule_feu' });
  assert.equal(session.awaitingPlayerInput, false);
  assert.equal(spellEvents[0].type, 'fireball');
  assert.ok(session.right.burnTurns > 0, 'la Boule de feu doit laisser une brûlure');
  assert.ok(session.left.resource < 100, 'le sort doit coûter du mana');

  // Finish remaining battle in auto mode
  session.runToCompletion();
  assert.equal(session.finished, true);
  assert.ok(session.getSummary().goldEarned > 0);
});

test('live player Furie burst consumes rage and deals guaranteed critical damage', () => {
  const player = createStarterBrute('Furax', 55);
  const rival = generateRivalBrute('Titus', 2, 0);
  const session = new CombatSession(player, rival, 'canyon', 314159);

  assert.equal(session.triggerPlayerFurie().length, 0);
  session.left.rage = 100;
  const hpBefore = session.right.hp;
  const furieEvents = session.triggerPlayerFurie();

  assert.ok(furieEvents.length >= 1);
  assert.equal(furieEvents[0].type, 'furie');
  assert.equal(furieEvents[0].isCrit, true);
  assert.equal(session.left.rage, 0);
  assert.ok(session.right.hp < hpBefore);
});

test('la caméra garde les deux combattants dans le cadre, même quand l’un est projeté en arrière', () => {
  for (const [canvasW, free, compact] of [[390, 250, true], [360, 258, true], [800, 203, false], [1230, 380, false]] as const) {
    for (const [leftX, rightX] of [[372, 628], [272, 470], [530, 728], [430, 500], [272, 728], [345, 655]]) {
      for (const camZoom of [0.8, 1, 1.12, 1.3]) {
        for (const camX of [300, 500, 700]) {
          const f = frameFighters({ canvasW, free, compact, leftX, rightX, span: rightX - leftX, mid: (leftX + rightX) / 2, camX, camZoom });
          const half = canvasW / 2 / f.worldScale;
          // 44 : la moitié d’un corps
          assert.ok(leftX - 44 >= f.centerX - half - 0.01, `${canvasW} px, ${leftX}/${rightX}, zoom ${camZoom} : coupé à gauche`);
          assert.ok(rightX + 44 <= f.centerX + half + 0.01, `${canvasW} px, ${leftX}/${rightX}, zoom ${camZoom} : coupé à droite`);
        }
      }
    }
  }
});

test('computeStageGroundLayout locks painted floor line pixel-for-pixel to screenGroundY across viewports and zoom', () => {
  const cases = [
    { label: 'desktop', canvasW: 1440, canvasH: 900, imgGroundRatio: 0.86, targetGroundRatio: 0.81, zoom: 1 },
    { label: 'mobile portrait', canvasW: 390, canvasH: 844, imgGroundRatio: 0.86, targetGroundRatio: 0.67, zoom: 1 },
    { label: 'zoomed impact', canvasW: 390, canvasH: 844, imgGroundRatio: 0.85, targetGroundRatio: 0.67, zoom: 1.18 },
    { label: 'desktop forge', canvasW: 1280, canvasH: 720, imgGroundRatio: 0.85, targetGroundRatio: 0.8, zoom: 1 },
  ];

  for (const c of cases) {
    const layout = computeStageGroundLayout(c);
    assert.ok(layout.bgTop <= 0.01, `${c.label}: sky gap detected (bgTop=${layout.bgTop})`);
    assert.ok(layout.bgWidth >= c.canvasW, `${c.label}: bgWidth (${layout.bgWidth}) narrower than canvasW (${c.canvasW})`);
    const paintedGroundScreenY = layout.bgTop + layout.bgHeight * c.imgGroundRatio;
    assert.ok(
      Math.abs(paintedGroundScreenY - layout.screenGroundY) < 0.01,
      `${c.label}: painted floor (${paintedGroundScreenY}) diverged from screenGroundY (${layout.screenGroundY})`
    );
  }
});

test('arena quests unlock, award gold/xp once, and streak gold bonus scales cleanly', () => {
  const brute = createStarterBrute('Questor', 42);
  const progress: QuestProgress = {
    manualWins: 0,
    totalCrits: 0,
    perfectParries: 0,
    postureBreaks: 0,
    claimedQuestIds: [],
  };
  const firstWinQuest = ARENA_QUESTS[0];

  assert.equal(isQuestClaimable(firstWinQuest, brute, progress), false);
  brute.wins = firstWinQuest.target;
  assert.equal(isQuestClaimable(firstWinQuest, brute, progress), true);

  const claimed = claimQuestReward(firstWinQuest.id, brute, progress);
  assert.ok(claimed !== null);
  assert.equal(claimed!.brute.gold, brute.gold + firstWinQuest.rewardGold);
  assert.equal(claimed!.brute.xp, brute.xp + firstWinQuest.rewardXp);
  assert.equal(claimed!.progress.claimedQuestIds.includes(firstWinQuest.id), true);

  // Double-claiming must return null
  assert.equal(claimQuestReward(firstWinQuest.id, claimed!.brute, claimed!.progress), null);

  // Streak bonus: 0% for streak 1, +10% for 2, +20% for 3, capped at +50%
  assert.equal(computeStreakGoldBonus(100, 1), 0);
  assert.equal(computeStreakGoldBonus(100, 2), 10);
  assert.equal(computeStreakGoldBonus(100, 3), 20);
  assert.equal(computeStreakGoldBonus(100, 10), 50);
});

test('feint exposes rival for guaranteed critical hit and boosts evade + rage', () => {
  const player = createStarterBrute('Duelliste', 123);
  player.stats.speed = 30;
  const rival = generateRivalBrute('Brutus', 2, 0);
  const session = new CombatSession(player, rival, 'dojo', 9001);

  while (!session.awaitingPlayerInput && !session.finished) {
    session.advanceOrStep(true);
  }
  assert.equal(session.awaitingPlayerInput, true);
  assert.ok(session.rightIntent !== null, 'Enemy intent should be telegraphed during player turn');

  const rageBefore = session.left.rage;
  const feintEvents = session.executeManualAction({ kind: 'feint' });
  assert.equal(feintEvents[0].type, 'feint');
  assert.equal(session.left.evadeBoost, true);
  assert.equal(session.right.exposed, true);
  assert.ok(session.left.rage >= rageBefore + 16);

  // Advance until player's next turn arrives; exposed may trigger guaranteed crit on an intervening counter or next strike
  session.right.effectiveStats.agility = 0;
  let guard = 0;
  let exposedCritTriggered = false;
  while (!session.awaitingPlayerInput && !session.finished && guard < 10) {
    const stepEvs = session.advanceOrStep(true);
    if (stepEvs.some((e) => e.actor === 'left' && e.isCrit)) {
      exposedCritTriggered = true;
    }
    guard++;
  }
  if (!exposedCritTriggered && session.awaitingPlayerInput) {
    session.right.nettedTurns = 1;
    const strikeEvents = session.executeManualAction({ kind: 'attack' });
    exposedCritTriggered = strikeEvents[0].isCrit;
  }
  assert.equal(exposedCritTriggered, true);
});

test('guard-shatter and posture break stun the rival and mark them vulnerable', () => {
  const player = createStarterBrute('Briseur', 321);
  player.stats.speed = 30;
  player.stats.strength = 22;
  const rival = generateRivalBrute('GardeFer', 3, 0);
  const session = new CombatSession(player, rival, 'canyon', 7777);

  while (!session.awaitingPlayerInput && !session.finished) {
    session.advanceOrStep(true);
  }

  // Force rival into active Guard with low remaining posture
  session.right.effectiveStats.agility = 0;
  session.right.guardActive = true;
  session.right.posture = 35;

  const events = session.executeManualAction({ kind: 'heavy' });
  const hit = events[0];
  assert.equal(hit.isGuardShatter, true, 'Heavy strike into Guard must trigger Guard-Shatter');
  assert.equal(hit.isPostureBreak, true, 'Depleting posture to 0 must trigger Posture Break');
  assert.equal(session.right.stunnedTurns >= 1, true, 'Posture Break must stun the defender');
  assert.equal(session.right.vulnerable, true, 'Posture Break must mark defender vulnerable');
  assert.equal(session.getSummary().playerPostureBreaks, 1);
});

test('active perfect parry refunds damage, prevents lethal KO, drains rival posture, and ripostes', () => {
  const player = createStarterBrute('Parade', 555, 'berserker');
  player.equippedGear = {};
  player.skills = [];
  player.pets = [];
  const rival = generateRivalBrute('Colosse', 3, 0);
  rival.skills = [];
  rival.equippedGear = {};
  rival.pets = [];
  rival.weapons = ['massue'];
  rival.favoriteWeapon = 'massue';
  const session = new CombatSession(player, rival, 'colosseum', 4242);

  // Force rival to strike and deal lethal damage to player
  session.left.hp = 10;
  session.left.effectiveStats.agility = 0;
  session.left.guardActive = false;
  session.right.activeWeapon = 'massue';
  session.right.initiative = 999;
  session.left.initiative = 0;
  session.rightIntent = { kind: 'heavy', label: 'Coup lourd', detail: 'Test' };

  const incomingEvents = session.advanceOrStep(true);
  const incomingHit = incomingEvents.find(
    (e) => e.actor === 'right' && (e.type === 'attack' || e.type === 'heavy_attack') && e.damage > 0
  );
  assert.ok(incomingHit, 'Rival should execute telegraphed heavy strike');

  // Ensure lethal state before triggering active perfect parry
  session.left.hp = 0;
  session.finished = true;
  session.winner = 'right';

  const riposteEvents = session.registerPlayerPerfectParry(incomingHit!);
  assert.equal(incomingHit!.isPerfectParry, true);
  assert.ok(riposteEvents.length >= 1, 'Perfect parry should emit a riposte event');
  assert.equal(riposteEvents[0].isCounter, true);
  assert.equal(session.finished, false, 'Perfect parry refund should save player from lethal KO');
  assert.ok(session.left.hp > 0, 'Refunded HP must restore player above 0');
  assert.ok(
    session.right.posture <= 62 || incomingHit!.isPostureBreak || riposteEvents[0].isPostureBreak,
    `Perfect parry must drain rival posture (${session.right.posture})`
  );
  assert.ok(session.left.rage >= 36, 'Colosseum modifier should grant +36% Furie on perfect parry');
  assert.equal(session.getSummary().playerPerfectParries, 1);
});

test('execution finisher triggers at <=25% rival HP with >=50% Furie and relic pickup works', () => {
  const player = createStarterBrute('Executeur', 808);
  player.stats.speed = 30;
  const rival = generateRivalBrute('Cible', 2, 0);
  const session = new CombatSession(player, rival, 'colosseum', 1337);

  while (!session.awaitingPlayerInput && !session.finished) {
    session.advanceOrStep(true);
  }

  // Test Arena Relic grab
  session.activeRelic = {
    id: 1,
    kind: 'rage',
    label: 'Orbe de Furie',
    sublabel: '+45% Furie',
    color: '#FB923C',
  };
  const actionsWithRelic = session.getAvailableManualActions();
  assert.ok(actionsWithRelic.some((a) => a.kind === 'grab_relic'));

  const relicEvents = session.executeManualAction({ kind: 'grab_relic' });
  assert.equal(relicEvents[0].type, 'relic_pickup');
  assert.equal(session.activeRelic, null);
  assert.ok(session.left.rage >= 45);

  // Test Execution threshold
  session.left.rage = 55;
  session.right.hp = Math.max(1, Math.floor(session.right.maxHp * 0.2));
  assert.equal(session.canPlayerExecute(), true);

  const execEvents = session.triggerPlayerFurie();
  assert.equal(execEvents[0].type, 'execution');
  assert.equal(session.right.hp, 0);
  assert.equal(session.finished, true);
  assert.equal(session.winner, 'left');
});

test('equipped shop gear increases effective stats, posture, starting rage, and combat passives', () => {
  const b = createStarterBrute('Chevalier', 999);
  const baseEff = computeEffectiveStats(b);

  b.ownedGear = ['couronne_fer', 'armure_pantheon', 'medaillon_sang'];
  b.equippedGear = {
    helm: 'couronne_fer',
    armor: 'armure_pantheon',
    amulet: 'medaillon_sang',
  };

  const gearedEff = computeEffectiveStats(b);
  const bonuses = computeGearBonuses(b);
  assert.ok(gearedEff.hp > baseEff.hp, 'Equipped gear should increase max HP');
  assert.ok(gearedEff.strength > baseEff.strength, 'Equipped gear should increase strength');
  assert.ok(bonuses.damageReduction > 0, 'Armure du Panthéon must grant damage reduction');
  assert.ok(bonuses.reflectRatio > 0, 'Armure du Panthéon must grant thorns reflection');
  assert.ok(bonuses.lifestealRatio > 0, 'Médaillon de Sang must grant lifesteal');
  assert.ok(bonuses.postureBonus > 0, 'Armor/Helm must boost max posture');

  const rival = generateRivalBrute('Cible', 2, 0);
  const session = new CombatSession(b, rival, 'colosseum', 4040);
  const classPosture = getBruteCombatClass(b).postureBonus ?? 0;
  assert.equal(session.left.maxPosture, BASE_POSTURE + bonuses.postureBonus + classPosture);
  assert.equal(session.left.rage, Math.min(100, 20 + bonuses.startingRage));
});

test('weapon upgrades (+3) increase melee strike damage over base (+0) under identical seed', () => {
  const makeDuel = (tier: number) => {
    const p = createStarterBrute('Forgeron', 202);
    p.stats.speed = 35;
    p.weapons = ['espadon'];
    p.favoriteWeapon = 'espadon';
    p.weaponUpgrades = tier > 0 ? { espadon: tier } : {};
    const r = generateRivalBrute('Mannequin', 3, 0);
    const s = new CombatSession(p, r, 'colosseum', 5151);
    while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
    s.right.effectiveStats.agility = 0;
    const evs = s.executeManualAction({ kind: 'attack' });
    return evs[0].damage;
  };

  const dmgBase = makeDuel(0);
  const dmgPlus3 = makeDuel(3);
  assert.ok(dmgPlus3 > dmgBase, `Expected +3 weapon (${dmgPlus3}) > +0 weapon (${dmgBase})`);
});

test('combat stances modify outgoing damage (aggressive > balanced > defensive)', () => {
  const avgWithStance = (stance: 'balanced' | 'aggressive' | 'defensive') => {
    let total = 0;
    for (let k = 0; k < 200; k++) {
      const p = createStarterBrute('Stratege', 303, 'berserker');
      p.stats.speed = 35;
      p.weapons = ['hache'];
      p.favoriteWeapon = 'hache';
      p.skills = [];
      p.equippedGear = {};
      const r = createStarterBrute('Mannequin', 99, 'berserker');
      r.equippedGear = {};
      r.skills = [];
      const s = new CombatSession(p, r, 'colosseum', 6262 + k * 17);
      while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
      s.right.effectiveStats.agility = 0;
      s.right.guardActive = false;
      s.setPlayerStance(stance);
      const evs = s.executeManualAction({ kind: 'attack' });
      total += evs[0].damage;
    }
    return total / 200;
  };

  const agg = avgWithStance('aggressive');
  const bal = avgWithStance('balanced');
  const def = avgWithStance('defensive');
  assert.ok(agg > bal, `Expected aggressive (${agg.toFixed(1)}) > balanced (${bal.toFixed(1)})`);
  assert.ok(bal > def, `Expected balanced (${bal.toFixed(1)}) > defensive (${def.toFixed(1)})`);
});

test('in-battle consumables heal/buff once per turn and frost/poison statuses apply cleanly', () => {
  const p = createStarterBrute('Alchimiste', 404);
  p.stats.speed = 35;
  p.weapons = ['lame_givre'];
  p.favoriteWeapon = 'lame_givre';
  p.consumables = { potion_soin: 1, fiole_venin: 1 };

  const r = generateRivalBrute('Golem', 3, 0);
  r.weapons = ['couteau'];
  r.favoriteWeapon = 'couteau';
  const s = new CombatSession(p, r, 'colosseum', 7373);
  while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);

  const itemEvs = s.usePlayerConsumable('fiole_venin');
  assert.equal(itemEvs.length, 1);
  assert.equal(itemEvs[0].type, 'use_item');
  assert.equal(s.left.venomCoatTurns, 3);
  assert.equal(s.playerConsumables.fiole_venin, 0);
  assert.equal(s.itemUsedThisTurn, true);
  assert.equal(s.awaitingPlayerInput, true, 'Consumable is a free tactical action');
  assert.equal(s.usePlayerConsumable('potion_soin').length, 0, 'Max 1 consumable per turn');

  s.right.effectiveStats.agility = 0;
  s.right.guardActive = false;
  s.executeManualAction({ kind: 'heavy' });
  assert.ok(s.right.poisonTurns >= 2, 'Venom-coated strike must poison rival');
  assert.ok(s.right.frostTurns >= 1, 'Lame de Givre must inflict Frost');

  let safety = 0;
  while (!s.awaitingPlayerInput && !s.finished && safety < 12) {
    s.advanceOrStep(true);
    safety++;
  }
  if (!s.finished) {
    s.left.hp = Math.max(1, s.left.maxHp - 40);
    const hpBefore = s.left.hp;
    const healEvs = s.usePlayerConsumable('potion_soin');
    assert.equal(healEvs.length, 1);
    assert.ok(s.left.hp > hpBefore, 'Potion de Soin must heal player');
    assert.equal(s.getConsumedItems().potion_soin, 1);
  }
});

test('PvP power rating (IP), gear upgrades (+3), matchup tags, and PvP snapshot scale coherently', () => {
  const b = createStarterBrute('Champion', 707);
  const baseIp = computePowerRating(b);

  b.ownedGear = ['heaume_gladiateur', 'cuirasse_cloutee'];
  b.equippedGear = { helm: 'heaume_gladiateur', armor: 'cuirasse_cloutee' };
  const gearedIp = computePowerRating(b);
  assert.ok(gearedIp > baseIp, `Expected geared IP (${gearedIp}) > base IP (${baseIp})`);

  const effBaseGear = computeEffectiveStats(b);
  b.gearUpgrades = { heaume_gladiateur: 3, cuirasse_cloutee: 3 };
  const effPlus3Gear = computeEffectiveStats(b);
  const upgradedIp = computePowerRating(b);
  assert.ok(effPlus3Gear.hp > effBaseGear.hp, 'Upgraded +3 gear must increase effective HP');
  assert.ok(upgradedIp > gearedIp, `Expected +3 gear IP (${upgradedIp}) > +0 gear IP (${gearedIp})`);

  assert.equal(getPowerMatchupLabel(300, 240).label, 'Favorable');
  assert.equal(getPowerMatchupLabel(300, 305).label, 'Équilibré');
  assert.equal(getPowerMatchupLabel(300, 360).label, 'Défi');
  assert.equal(getPowerMatchupLabel(300, 440).label, 'Redoutable');

  const snap = exportPvpSnapshot(b);
  assert.equal(snap.version, 1);
  assert.equal(snap.powerRating, upgradedIp);
  assert.equal(snap.gearUpgrades.cuirasse_cloutee, 3);
});

test('PvP training cap enforces max sessions per level and gear passives add up without any cap', () => {
  let b = createStarterBrute('Discipliné', 808);
  b.gold = 99999;
  const cap = getMaxTrainingForLevel(b.level);
  assert.equal(getRemainingTrainingForLevel(b), cap);

  for (let i = 0; i < cap; i++) {
    const next = trainBruteStat(b, 'strength');
    assert.ok(next !== null, `Training session ${i + 1}/${cap} should succeed`);
    b = next!;
  }
  assert.equal(getRemainingTrainingForLevel(b), 0);
  assert.equal(trainBruteStat(b, 'strength'), null, 'Training beyond per-level PvP cap must be blocked');

  // Les bonus des pièces s'additionnent en points, puis share() les transforme : jamais 100 %
  b.ownedGear = ['couronne_fer', 'armure_pantheon', 'medaillon_sang'];
  b.equippedGear = { helm: 'couronne_fer', armor: 'armure_pantheon', amulet: 'medaillon_sang' };
  b.gearUpgrades = { couronne_fer: 3, armure_pantheon: 3, medaillon_sang: 3 };
  const bonuses = computeGearBonuses(b);
  for (const v of [bonuses.damageReduction, bonuses.lifestealRatio, bonuses.reflectRatio]) {
    assert.ok(v > 0 && share(v) < 0.5, `${v} points should stay reasonable`);
  }
  assert.equal(share(1), 0.5);
  assert.ok(Math.abs(share(2) - 2 / 3) < 1e-9 && share(3) === 0.75 && share(0) === 0 && share(-1) === 0);
});

test('daily chest grants 3 rewards, blocks same-day double claim, tracks 7-day mythic streak, and auto-upgrades duplicates', () => {
  const b = createStarterBrute('Chanceux', 515);
  const initialState = createDefaultDailyChestState();
  assert.equal(canClaimDailyChest(initialState, '2026-05-01'), true);

  const day1 = openDailyChest(b, initialState, 12345, '2026-05-01');
  assert.ok(day1 !== null);
  assert.equal(day1!.rewards.length, 3);
  assert.equal(day1!.state.streak, 1);
  assert.ok(day1!.brute.gold > b.gold);
  assert.equal(canClaimDailyChest(day1!.state, '2026-05-01'), false);
  assert.equal(openDailyChest(day1!.brute, day1!.state, 999, '2026-05-01'), null);

  // Consecutive Day 7 Mythic Chest
  const day6State = { ...day1!.state, lastClaimDate: '2026-05-06', streak: 6 };
  const day7 = openDailyChest(day1!.brute, day6State, 54321, '2026-05-07');
  assert.ok(day7 !== null);
  assert.equal(day7!.isMythicDay, true);
  assert.equal(day7!.state.streak, 7);

  // Duplicate protection: when brute already owns all weapons & gear, chest auto-upgrades an item!
  const collector = createStarterBrute('Collectionneur', 616);
  collector.level = 10;
  collector.weapons = WEAPON_LIST.map((w) => w.id);
  collector.ownedGear = GEAR_LIST.map((g) => g.id);
  const dupResult = openDailyChest(collector, createDefaultDailyChestState(), 7777, '2026-05-10');
  assert.ok(dupResult !== null);
  assert.ok(
    dupResult!.rewards.some((r) => r.kind === 'upgrade_token'),
    'Owned collection should receive an automatic +1 weapon/gear upgrade token'
  );
});

test('gladiator victory chest requires ready chest and consumes 1 ready charge for 3+ rewards', () => {
  const b = createStarterBrute('Gladiateur', 919);
  const emptyState = createDefaultDailyChestState();
  assert.equal(openVictoryChest(b, emptyState, 111), null);

  const readyState = { ...emptyState, victoryChestsReady: 2 };
  const opened = openVictoryChest(b, readyState, 222);
  assert.ok(opened !== null);
  assert.ok(opened!.rewards.length >= 3);
  assert.equal(opened!.state.victoryChestsReady, 1);
  assert.ok(opened!.brute.gold > b.gold);
});

test('75-level escalating progression curve grows steeply and caps cleanly at MAX_LEVEL = 75', () => {
  assert.equal(MAX_LEVEL, 75);
  const xp1 = getXpForNextLevel(1);
  const xp15 = getXpForNextLevel(15);
  const xp40 = getXpForNextLevel(40);
  const xp70 = getXpForNextLevel(70);

  assert.ok(xp15 > xp1 * 4, `Expected Lv 15 XP (${xp15}) >> Lv 1 XP (${xp1})`);
  assert.ok(xp40 > xp15 * 4, `Expected Lv 40 XP (${xp40}) >> Lv 15 XP (${xp15})`);
  assert.ok(xp70 > xp40 * 2.5, `Expected Lv 70 XP (${xp70}) >> Lv 40 XP (${xp40})`);

  const maxBrute = createStarterBrute('Immortel', 7500);
  maxBrute.level = MAX_LEVEL;
  maxBrute.xp = 999999;
  const [choice] = generateLevelUpChoices(maxBrute);
  const after = applyLevelUpChoice(maxBrute, choice);
  assert.equal(after.level, MAX_LEVEL, 'Level must never exceed MAX_LEVEL (75)');
  assert.equal(getLeagueForLevel(75).id, 'olympe');
});

test('expanded Lv 1-75 RPG catalog has 190+ items across all 5 rarities and all 6 WoW gear slots', () => {
  assert.ok(GEAR_LIST.length >= 90, `Expected >= 90 gear pieces, got ${GEAR_LIST.length}`);
  assert.ok(WEAPON_LIST.length >= 60, `Expected >= 60 weapons, got ${WEAPON_LIST.length}`);
  assert.ok(SKILL_LIST.length >= 30, `Expected >= 30 skills, got ${SKILL_LIST.length}`);

  const expectedRarities = ['commun', 'peu_commun', 'rare', 'epique', 'legendaire'] as const;
  for (const r of expectedRarities) {
    assert.ok(RARITY_META[r].hex.startsWith('#'));
    assert.ok(GEAR_LIST.some((g) => g.rarity === r), `Gear catalog must contain rarity ${r}`);
    assert.ok(
      GEAR_LIST.some((g) => g.slot === 'shield' && g.rarity === r),
      `Shield catalog must contain rarity ${r}`
    );
  }
  const expectedSlots = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'] as const;
  for (const slot of expectedSlots) {
    assert.ok(GEAR_LIST.some((g) => g.slot === slot), `Catalog must contain WoW gear slot ${slot}`);
  }
});

test('single mastery gauge spans 20 ranks across Lv 1-75, avoids early max-out, and boosts weapon combat damage', () => {
  assert.equal(getMasteryRankFromXp(0), 1);
  // 2 450 XP (ancien rang max atteint au Niv. 16) correspond désormais au Rang 6/20 (Vétéran), plus au plafond !
  assert.equal(getMasteryRankFromXp(2450), 6);
  assert.equal(getMasteryRankFromXp(8500), 10);
  assert.equal(getMasteryRankFromXp(26700), 15);
  assert.equal(getMasteryRankFromXp(99999), 20);
  assert.equal(getMaxDrillRankForLevel(16), 6);
  assert.equal(getMaxDrillRankForLevel(75), 20);

  const b = createStarterBrute('MaitreHache', 888, 'berserker');
  b.gold = 5000;
  const drilled = drillMastery(b);
  assert.ok(drilled !== null);
  assert.ok(getMasteryXp(drilled!) > 0);
  assert.ok(drilled!.gold < b.gold);

  const trained = applyMasteryXpGains(b, 27000);
  const bonus = getWeaponMasteryBonuses(trained, 'hache');
  assert.ok(bonus.rank >= 15, `Expected rank >= 15, got ${bonus.rank}`);
  assert.ok(bonus.damageMult > 1.2);
  assert.ok(bonus.critBonus >= 0.03, 'Palier 15 doit octroyer le bonus Critique de palier');
  assert.ok(bonus.postureBonus > 0, 'le berserker gagne de la Posture par rang');

  // ancienne sauvegarde : la plus haute des anciennes familles est reprise
  assert.equal(getMasteryXp({ weaponMastery: { axe: 300, blade: 120 } } as BruteT), 300);

  const strikeWithMastery = (xp: number) => {
    const p = createStarterBrute('DuelisteHache', 414, 'berserker');
    p.stats.speed = 35;
    p.weapons = ['hache'];
    p.favoriteWeapon = 'hache';
    p.masteryXp = xp;
    const r = createStarterBrute('Mannequin', 99, 'berserker');
    r.equippedGear = {};
    const s = new CombatSession(p, r, 'colosseum', 9191);
    while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
    s.right.effectiveStats.agility = 0;
    const evs = s.executeManualAction({ kind: 'attack' });
    return evs[0].damage;
  };

  const dmgRank1 = strikeWithMastery(0);
  const dmgRank20 = strikeWithMastery(99999);
  assert.ok(dmgRank20 > dmgRank1, `Expected Rank 20 mastery dmg (${dmgRank20}) > Rank 1 (${dmgRank1})`);
});

test('new spells (nova_givre, pluie_lames, seisme) and high-level Lv 60 PvP duel run cleanly without runaway damage', () => {
  const p = generateRivalBrute('Archimage', 60, 1);
  p.stats.speed = 90;
  p.weapons = ['lance_dragon', 'marteau_tonnerre'];
  p.favoriteWeapon = 'lance_dragon';
  p.skills = ['nova_givre', 'pluie_lames', 'seisme', 'instinct_chasseur'];
  p.equippedSpells = ['nova_givre', 'pluie_lames', 'seisme'];

  const r = generateRivalBrute('Colosse60', 60, 2);
  const s = new CombatSession(p, r, 'colosseum', 2027);

  while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
  assert.equal(s.awaitingPlayerInput, true);

  const actions = s.getAvailableManualActions();
  assert.ok(actions.some((a) => a.skillId === 'nova_givre'));
  assert.ok(actions.some((a) => a.skillId === 'pluie_lames'));
  assert.ok(actions.some((a) => a.skillId === 'seisme'));

  const frostEvs = s.executeManualAction({ kind: 'spell', skillId: 'nova_givre' });
  assert.equal(frostEvs[0].type, 'frost_nova');
  assert.ok(s.right.frostTurns >= 2, 'Nova de Givre must apply Frost');

  s.runToCompletion();
  assert.equal(s.finished, true);
  assert.ok(s.turn >= 2, 'Lv 60 vs Lv 60 PvP fight should last multiple turns');
  assert.ok((s.getSummary().masteryXpGained ?? 0) > 0, 'Combat must award Mastery XP');
});

test('all 5 combat classes start cleanly at Level 1 with distinct kits and active combat passives', () => {
  assert.equal(COMBAT_CLASS_LIST.length, 5);
  assert.equal(STARTER_ORIGINS.length, 5);

  for (const origin of STARTER_ORIGINS) {
    const b = createStarterBrute(`Test_${origin.id}`, 1001, origin.id);
    assert.equal(b.level, 1);
    assert.equal(b.xp, 0);
    assert.equal(b.wins, 0);
    assert.equal(b.originId, origin.id);
    assert.equal(b.favoriteWeapon, origin.weapon);
    assert.equal(getBruteCombatClass(b).id, origin.id);
    assert.ok(WEAPON_LIST.some((w) => w.id === origin.weapon), `Starter weapon ${origin.weapon} must exist`);
    assert.ok(SKILL_LIST.some((s) => s.id === origin.skill), `Starter skill ${origin.skill} must exist`);
    assert.ok(SKILL_LIST.some((s) => s.id === origin.passiveSkill), `Starter passive ${origin.passiveSkill} must exist`);
    if (origin.starterShield) {
      assert.ok(GEAR_LIST.some((g) => g.id === origin.starterShield), `Starter shield ${origin.starterShield} must exist`);
      assert.equal(b.equippedGear?.shield, origin.starterShield);
    } else {
      assert.equal(b.equippedGear?.shield ?? null, null);
    }
  }

  // L'arcaniste est un mage : son sort frappe bien plus fort que son arme, et il le paie en mana.
  const avgFirstTurn = (action: 'spell' | 'attack') => {
    let totalDmg = 0;
    let spent = 0;
    let kind: 'mana' | 'energy' = 'mana';
    for (let k = 0; k < 25; k++) {
      const p = createStarterBrute('MageTest', 555, 'arcaniste');
      p.equippedSpells = ['boule_feu'];
      p.equippedGear = {};
      const r = createStarterBrute('Cible', 99, 'archer');
      r.equippedGear = {};
      r.skills = [];
      const s = new CombatSession(p, r, 'colosseum', 8181 + k * 13);
      while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
      const before = s.left.resource;
      const evs = s.executeManualAction(action === 'spell' ? { kind: 'spell', skillId: 'boule_feu' } : { kind: 'attack' });
      totalDmg += evs.filter((e) => e.actor === 'left').reduce((t, e) => t + (e.damage ?? 0), 0);
      spent = before - s.left.resource;
      kind = s.left.resourceKind;
    }
    return { dmg: totalDmg / 25, spent, kind };
  };
  const spell = avgFirstTurn('spell');
  const staff = avgFirstTurn('attack');
  assert.equal(spell.kind, 'mana');
  assert.ok(spell.spent > 0, 'Boule de feu must cost mana');
  assert.ok(spell.dmg > staff.dmg * 1.5, `Fireball (${spell.dmg.toFixed(1)}) must hit far harder than the staff (${staff.dmg.toFixed(1)})`);
});

test('Shield vs Mains Libres creates a real tactical trade-off (no-shield boosts damage, shield boosts block & blocks arrows)', () => {
  assert.ok(NO_SHIELD_BONUS.damageMult > 1.05);

  const avgStrike = (withShield: boolean) => {
    let totalDmg = 0;
    let hasShield = false;
    let blockBonus = 0;
    for (let k = 0; k < 25; k++) {
      const p = createStarterBrute('Bretteur', 777, 'berserker');
      p.stats = { hp: 140, strength: 16, agility: 10, speed: 30, intelligence: 6 };
      p.weapons = ['epee_large'];
      p.favoriteWeapon = 'epee_large';
      p.skills = [];
      p.ownedGear = withShield ? ['rondache_bois'] : [];
      p.equippedGear = withShield ? { shield: 'rondache_bois' } : {};
      const r = createStarterBrute('Mannequin', 99, 'berserker');
      r.equippedGear = {};
      const s = new CombatSession(p, r, 'colosseum', 6161 + k * 19);
      while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
      s.right.effectiveStats.agility = 0;
      const evs = s.executeManualAction({ kind: 'attack' });
      totalDmg += evs[0].damage;
      hasShield = s.left.gearBonuses.hasShield;
      blockBonus = s.left.gearBonuses.blockBonus;
    }
    return { dmg: totalDmg / 25, hasShield, blockBonus };
  };

  const noShield = avgStrike(false);
  const withShield = avgStrike(true);
  assert.equal(noShield.hasShield, false);
  assert.equal(withShield.hasShield, true);
  assert.ok(withShield.blockBonus >= 0.07, 'Shield must grant block bonus');
  assert.ok(
    noShield.dmg > withShield.dmg,
    `Mains Libres dmg (${noShield.dmg.toFixed(1)}) must exceed shielded dmg (${withShield.dmg.toFixed(1)})`
  );
});

test('balanced PvP class audit: with the game’s own rival builds, every class stays between 40 % and 60 % (Lv 12 and Lv 40)', () => {
  const ids = COMBAT_CLASS_LIST.map((c) => c.id);
  // 24 combattants par classe ne suffisaient pas : un tirage chanceux déplaçait une classe de 10 points.
  const POOL = 240;
  const FIGHTS = 480;
  for (const level of [12, 40]) {
    const pools = Object.fromEntries(
      ids.map((id) => [id, Array.from({ length: POOL }, (_, s) => generateRivalBrute(`Equi${s}`, level, 60000 + s, id))])
    );
    const wins: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
    const games: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        for (let k = 0; k < FIGHTS; k++) {
          const a = pools[ids[i]][k % POOL];
          const b = pools[ids[j]][(k * 7 + 3) % POOL];
          // Côtés alternés : aucun avantage d'initiative.
          const swap = k % 2 === 1;
          const s = new CombatSession(swap ? b : a, swap ? a : b, 'colosseum', 10000 + level * 977 + i * 1000 + j * 100 + k);
          s.runToCompletion();
          games[ids[i]]++;
          games[ids[j]]++;
          const iWon = (s.winner === 'left') !== swap;
          wins[iWon ? ids[i] : ids[j]]++;
        }
      }
    }
    for (const id of ids) {
      const wr = wins[id] / games[id];
      assert.ok(
        // Écart maximal mesuré par le réglage sur d'autres combattants : 6,3 points.
        wr >= 0.4 && wr <= 0.6,
        `Lv${level} ${COMBAT_CLASSES[id].name} winrate ${(wr * 100).toFixed(1)}% out of the 40%-60% band`
      );
    }
  }
});

test('all 5 classes execute their distinct signature class_special when charged', () => {
  const expectedEventTypes: Record<string, string> = {
    gladiateur: 'shield_charge',
    berserker: 'blood_whirl',
    archer: 'arrow_volley',
    arcaniste: 'arcane_meteor',
    assassin: 'shadow_step',
  };

  for (const cls of COMBAT_CLASS_LIST) {
    const p = createStarterBrute(`Spec_${cls.id}`, 700 + cls.maxCharges, cls.id);
    p.stats.speed = 40;
    const r = generateRivalBrute('CibleSpec', 5, 1);
    const s = new CombatSession(p, r, 'colosseum', 5151);
    while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
    s.left.classCharges = cls.specialThreshold;

    const actions = s.getAvailableManualActions();
    const specAction = actions.find((a) => a.kind === 'class_special');
    assert.ok(specAction && !specAction.disabled, `${cls.name} must expose an enabled class_special at threshold`);

    const evs = s.executeManualAction({ kind: 'class_special' });
    assert.equal(
      evs[0].type,
      expectedEventTypes[cls.id],
      `${cls.name} class_special should emit ${expectedEventTypes[cls.id]}`
    );
    assert.equal(s.left.classCharges, 0, `${cls.name} class_special should consume charges`);
  }
});

test('pre-battle equippedSpells limits active combat spells to chosen loadout (max 4)', () => {
  const p = createStarterBrute('Tacticien', 303, 'arcaniste');
  p.stats.speed = 40;
  p.skills = ['boule_feu', 'eclair_celeste', 'nova_givre', 'barriere_mana', 'meteore_arcanique', 'seisme'];
  p.equippedSpells = ['boule_feu', 'nova_givre'];
  const r = generateRivalBrute('RivalLoadout', 4, 2);
  const s = new CombatSession(p, r, 'colosseum', 909);
  while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);

  const spellActions = s.getAvailableManualActions().filter((a) => a.kind === 'spell');
  const ids = spellActions.map((a) => a.skillId);
  assert.deepEqual(ids, ['boule_feu', 'nova_givre']);
});

test('class item restrictions and Lv 1-75 minLevel gating work cleanly', () => {
  const classExclusiveWeapons = WEAPON_LIST.filter((w) => w.allowedClasses && w.allowedClasses.length === 1);
  const universalWeapons = WEAPON_LIST.filter((w) => !w.allowedClasses || w.allowedClasses.length === 0);
  assert.ok(classExclusiveWeapons.length >= 25, 'Should have dedicated class-exclusive weapons');
  // chaque classe a ses armes ; seul le couteau reste à tous
  assert.deepEqual(universalWeapons.map((w) => w.id), ['couteau']);
  for (const c of COMBAT_CLASS_LIST) {
    assert.ok(classExclusiveWeapons.filter((w) => w.allowedClasses![0] === c.id).length >= 14, `${c.id} needs its own arsenal`);
  }

  const highLevelGear = GEAR_LIST.filter((g) => getItemMinLevel(g) >= 50);
  assert.ok(highLevelGear.length >= 10, 'Should have endgame Lv 50-75 gear items');

  for (const w of classExclusiveWeapons.slice(0, 10)) {
    const owner = w.allowedClasses![0];
    assert.equal(canClassUseItem(w, owner), true);
    const other = COMBAT_CLASS_LIST.find((c) => c.id !== owner)!.id;
    assert.equal(canClassUseItem(w, other), false);
  }
});

test('5-color chest inventory awards, decrements, and opens with class-appropriate loot', () => {
  assert.equal(Object.keys(CHEST_TIERS).length, 5);
  let state = createDefaultDailyChestState();
  state = awardColoredChest(state, 'epique', 2);
  assert.equal(state.chestInventory?.epique, 2);

  const hero = createStarterBrute('ChasseurTresor', 404, 'archer');
  hero.level = 15;
  const opened = openColoredChest(hero, state, 'epique', { seedOverride: 8888 });
  assert.ok(opened !== null);
  assert.equal(opened!.state.chestInventory?.epique, 1);
  assert.ok(opened!.rewards.length >= 3);
  assert.ok(opened!.brute.gold > hero.gold);
});

test('panoplies : la Fosse pour tous, puis trois âges par classe, toutes faites de pièces de la classe', () => {
  const classiques = GEAR_SET_LIST.filter((s) => !s.theme);
  const themes = GEAR_SET_LIST.filter((s) => s.theme);
  assert.equal(classiques.length, 16);
  assert.equal(themes.length, 32, '8 ensembles à thème, 4 âges chacun');
  for (const set of themes) {
    assert.deepEqual(set.bonuses.map((b) => b.requiredPieces), [2, 4]);
    assert.equal(set.itemIds.length, 5);
    assert.ok(!set.classId, `${set.id} doit être ouvert à toutes les classes`);
    for (const id of set.itemIds) for (const cls of COMBAT_CLASS_LIST) assert.ok(canClassUseItem(GEAR[id], cls.id), `${id} refusé à ${cls.id}`);
  }
  for (const set of classiques) {
    assert.ok(set.bonuses.length === 3, `Set ${set.id} should have 3 bonus tiers`);
    const slots = new Set(set.itemIds.map((id) => GEAR[id]?.slot));
    assert.equal(slots.size, 6, `Set ${set.id} must cover the 6 slots`);
    for (const itemId of set.itemIds) {
      assert.ok(GEAR[itemId], `Set ${set.id} references unknown gear item ${itemId}`);
      if (set.classId) assert.ok(canClassUseItem(GEAR[itemId], set.classId), `${itemId} is not a ${set.classId} piece`);
    }
  }
  // une pièce n'appartient qu'à une panoplie
  const seen = new Set<string>();
  for (const set of GEAR_SET_LIST) for (const id of set.itemIds) {
    assert.ok(!seen.has(id), `${id} is in two sets`);
    seen.add(id);
  }
});

test('equipping 2 / 4 / 6 pieces of a Panoply unlocks tiered stats and IP', () => {
  const b = createStarterBrute('SetTester', 9901, 'gladiateur');
  b.equippedGear = {};
  const baseStats = computeEffectiveStats(b);
  const baseIp = computePowerRating(b);

  // Equip 2 pieces of Panoplie de la Fosse (Lv. 1 starter set)
  b.equippedGear = { helm: 'heaume_gladiateur', shoulders: 'epaulieres_cuir' };
  const sets2 = computeActiveGearSets(b);
  assert.equal(sets2.length, 1);
  assert.equal(sets2[0].set.id, 'fosse');
  assert.equal(sets2[0].equippedCount, 2);
  assert.equal(sets2[0].activeTiers.length, 1);
  const agg2 = computeAggregatedSetBonuses(b);
  assert.equal(agg2.statBonuses.hp, 16);
  assert.ok(computeEffectiveStats(b).hp >= baseStats.hp + 16);
  assert.ok(computePowerRating(b) > baseIp + 28);

  // Equip full 6 pieces of Panoplie de la Fosse -> unlocks 2p, 4p, 6p
  b.equippedGear = {
    helm: 'heaume_gladiateur',
    shoulders: 'epaulieres_cuir',
    armor: 'cuirasse_cloutee',
    gloves: 'gants_fosse',
    amulet: 'croc_loup',
    shield: 'rondache_bois',
  };
  const sets6 = computeActiveGearSets(b);
  assert.equal(sets6[0].equippedCount, 6);
  assert.equal(sets6[0].activeTiers.length, 3);
  const bonuses6 = computeGearBonuses(b);
  assert.ok(bonuses6.damageReduction > 0 && share(bonuses6.damageReduction) < 0.4);
  assert.ok(share(bonuses6.lifestealRatio) < 0.3 && share(bonuses6.spellBoost) < 0.3);
});

test('6-piece class Panoply duel-start passives activate inside CombatSession', () => {
  const rival = generateRivalBrute('Dummy', 50, 99);

  // 1) Centurion (gladiateur, âge II) 5 pièces -> Garde levée + Bastion en plus
  const glad = createStarterBrute('Imperator', 1, 'gladiateur');
  assert.ok(equipSet(glad, 'gladiateur_2') >= 5);
  const sGlad = new CombatSession(glad, rival, 'colosseum', 100);
  assert.equal(sGlad.left.guardActive, true, 'Gladiateur 5pc must start with Guard active');
  assert.ok(sGlad.left.classCharges >= 1, 'Gladiateur 5pc must start with a Bastion charge');

  // 2) Archimage (arcaniste, âge II) -> barrière de mana au départ + Orbe
  const mage = createStarterBrute('Cosmos', 2, 'arcaniste');
  assert.ok(equipSet(mage, 'arcaniste_2') >= 5);
  const sMage = new CombatSession(mage, rival, 'colosseum', 101);
  assert.ok(sMage.left.manaShieldHp > 0, 'Archimage 5pc must start with Mana Shield');
  assert.ok(sMage.left.classCharges >= 1, 'Archimage 5pc must start with an Orb');

  // 3) Faucheur (assassin, âge II) -> lames empoisonnées + Point d'Ombre
  const sin = createStarterBrute('Fantome', 3, 'assassin');
  equipSet(sin, 'assassin_2', ['helm', 'shoulders', 'armor', 'gloves', 'amulet']);
  const sSin = new CombatSession(sin, rival, 'colosseum', 102);
  assert.ok(sSin.left.venomCoatTurns >= 2, 'Assassin 5pc must start with Venom active');
  assert.ok(sSin.left.classCharges >= 1, 'Assassin 5pc must start with a Shadow charge');

  // 4) Faucon (rôdeur, âge II) -> une Marque posée dès le départ
  const ranger = createStarterBrute('Sylvestre', 4, 'archer');
  equipSet(ranger, 'archer_2', ['helm', 'shoulders', 'armor', 'gloves', 'amulet']);
  const sRanger = new CombatSession(ranger, rival, 'colosseum', 103);
  assert.ok(sRanger.right.hunterMarks >= 1, 'Traqueur 5pc must mark opponent at duel start');
});

test('all 5 class talent trees enforce level gating, boost stats/IP, and support respec', () => {
  for (const cls of COMBAT_CLASS_LIST) {
    const tree = CLASS_TALENT_TREES[cls.id];
    assert.ok(tree, `Missing talent tree for ${cls.id}`);
    assert.equal(tree.branches.length, 2);
    assert.equal(tree.nodes.length, 10);
  }

  let hero = createStarterBrute('PaladinTest', 77, 'gladiateur');
  hero.level = 1;
  hero.gold = 200;
  const tree = getClassTalentTree('gladiateur');
  const t1Node = tree.nodes.find((n) => n.tier === 1)!;
  const t2Node = tree.nodes.find((n) => n.tier === 2)!;

  // Au niveau 1, seul le palier 1 se propose, avec ses deux voies.
  const offered = getAvailableTalents(hero, 2);
  assert.deepEqual(offered.map((n) => n.tier), [1, 1]);
  assert.ok(!offered.some((n) => n.id === t2Node.id), 'Tier 2 must be locked at Lv 1');

  // La carte Talent de la montée de niveau l'ajoute ; l'autre voie du palier se ferme.
  hero.xp = getXpForNextLevel(hero.level);
  const card = generateLevelUpChoices(hero).find((c) => c.kind === 'talent' && c.talentId === t1Node.id);
  assert.ok(card, 'Tier 1 talent card must be offered');
  const baseIp = computePowerRating(hero);
  hero = applyLevelUpChoice(hero, card!);
  assert.deepEqual(hero.talents, [t1Node.id]);
  assert.deepEqual(getAvailableTalents(hero, 2), []);
  assert.ok(computePowerRating(hero) >= baseIp + 22);

  // Au niveau 10, le palier 2 se propose.
  assert.deepEqual(getAvailableTalents(hero, 10).map((n) => n.tier), [2, 2]);
});

test('talent duel-start passives activate inside CombatSession across classes', () => {
  const rival = generateRivalBrute('MannequinTalent', 60, 12);

  // Gladiateur Bastion T5 starts with Guard + extra Bastion charge
  const glad = createStarterBrute('RempartHero', 201, 'gladiateur');
  glad.level = 60;
  glad.equippedGear = {};
  glad.selectedTalents = {
    1: 'glad_b1',
    2: 'glad_b2',
    3: 'glad_b3',
    4: 'glad_b4',
    5: 'glad_b5',
  };
  const sGlad = new CombatSession(glad, rival, 'colosseum', 201);
  assert.equal(sGlad.left.guardActive, true, 'Bastion T5 talent must start with Guard');
  assert.ok(sGlad.left.classCharges >= 2, 'Bastion T5 talent must grant starting Bastion charges');

  // Arcaniste Chronomancien starts with Mana Shield + extra Arcane Orb
  const mage = createStarterBrute('ChronoMage', 202, 'arcaniste');
  mage.level = 60;
  mage.equippedGear = {};
  mage.selectedTalents = {
    1: 'arc_c1',
    2: 'arc_c2',
    3: 'arc_c3',
    4: 'arc_c4',
    5: 'arc_c5',
  };
  const sMage = new CombatSession(mage, rival, 'colosseum', 202);
  assert.ok(sMage.left.manaShieldHp > 0, 'Chronomancien talents must grant starting Mana Shield');
  assert.ok(sMage.left.classCharges >= 2, 'Chronomancien talents must grant starting Arcane Orb');

  // Assassin Vipère starts with Venom coat + Shadow charges
  const sin = createStarterBrute('Vipere', 203, 'assassin');
  sin.level = 60;
  sin.equippedGear = {};
  sin.selectedTalents = {
    1: 'ass_v1',
    2: 'ass_v2',
    3: 'ass_v3',
    4: 'ass_v4',
    5: 'ass_v5',
  };
  const sSin = new CombatSession(sin, rival, 'colosseum', 203);
  assert.ok(sSin.left.venomCoatTurns >= 2, 'Vipère talents must coat blade at duel start');
  assert.ok(sSin.left.classCharges >= 2, 'Vipère talents must grant starting Shadow charges');

  // Archer Tireur d'Élite applies Hunter Marks on rival at duel start
  const arch = createStarterBrute('Sniper', 204, 'archer');
  arch.level = 60;
  arch.equippedGear = {};
  arch.selectedTalents = {
    1: 'arch_t1',
    2: 'arch_t2',
    3: 'arch_t3',
    4: 'arch_t4',
    5: 'arch_t5',
  };
  const sArch = new CombatSession(arch, rival, 'colosseum', 204);
  assert.ok(sArch.right.hunterMarks >= 1, 'Archer talents must apply Hunter Mark on rival at start');
});

test('gear dismantling, tactical gem socketing, and rune enchantments update shards, stats and IP', () => {
  let hero = createStarterBrute('Forgeron', 505, 'berserker');
  hero.shards = 120;
  hero.gold = 500;
  hero.ownedGear = ['heaume_gladiateur', 'cuirasse_cloutee', 'armure_pantheon'];
  hero.equippedGear = { helm: 'heaume_gladiateur', armor: 'cuirasse_cloutee' };

  // Cannot dismantle equipped piece
  assert.equal(dismantleGearPiece(hero, 'heaume_gladiateur'), null, 'Equipped gear cannot be dismantled');

  // Socket gem & apply enchant onto equipped armor
  const baseIp = computePowerRating(hero);
  const baseStats = computeEffectiveStats(hero);
  const socketed = socketGemOnGear(hero, 'cuirasse_cloutee', 'onyx_vampire');
  assert.ok(socketed !== null);
  hero = socketed!;
  assert.equal(hero.gearGems?.cuirasse_cloutee, 'onyx_vampire');
  assert.equal(hero.shards, 120 - GEMS.onyx_vampire.shardCost);
  assert.ok(computeEffectiveStats(hero).hp >= baseStats.hp + 14);

  const enchanted = applyEnchantOnGear(hero, 'cuirasse_cloutee', 'rune_lame');
  assert.ok(enchanted !== null);
  hero = enchanted!;
  assert.equal(hero.gearEnchants?.cuirasse_cloutee, 'rune_lame');
  assert.equal(hero.shards, 120 - GEMS.onyx_vampire.shardCost - ENCHANTS.rune_lame.shardCost);
  assert.ok(computePowerRating(hero) >= baseIp + 34);

  const craftBonuses = computeCraftingBonuses(hero);
  assert.ok(craftBonuses.lifestealRatio >= 0.03);
  const totalBonuses = computeGearBonuses(hero);
  assert.ok(totalBonuses.lifestealRatio >= craftBonuses.lifestealRatio && share(totalBonuses.lifestealRatio) < 0.3);

  // PvP snapshot exports gems, enchants, and selectedTalents
  const snap = exportPvpSnapshot(hero);
  assert.equal(snap.gearGems?.cuirasse_cloutee, 'onyx_vampire');
  assert.equal(snap.gearEnchants?.cuirasse_cloutee, 'rune_lame');

  // Dismantle unequipped legendary armor -> yields expected Éclats
  const shardsBefore = hero.shards ?? 0;
  const expectedYield = getDismantleYield(hero, 'armure_pantheon');
  const dismantled = dismantleGearPiece(hero, 'armure_pantheon');
  assert.ok(dismantled !== null);
  assert.equal(dismantled!.shardsGained, expectedYield);
  assert.equal(dismantled!.brute.shards, shardsBefore + expectedYield);
  assert.ok(!(dismantled!.brute.ownedGear ?? []).includes('armure_pantheon'));
});

test('5-class Lv 40 tournament with talents, gems, and enchantments stays within healthy 25%-75% balance band', () => {
  const GEMS: Record<string, string> = {
    gladiateur: 'saphir_rempart',
    berserker: 'rubis_furie',
    archer: 'emeraude_vent',
    arcaniste: 'amethyste_arcane',
    assassin: 'topaze_execution',
  };
  const RUNES: Record<string, string> = {
    gladiateur: 'rune_titan',
    berserker: 'rune_lame',
    archer: 'rune_ombre',
    arcaniste: 'rune_surcharge',
    assassin: 'rune_foudre',
  };
  const buildFullyGeared = (classId: (typeof COMBAT_CLASS_LIST)[number]['id'], salt: number) => {
    const b = generateRivalBrute(`Tournoi${salt}`, 40, 61000 + salt, classId);
    assert.ok(computeTalentBonuses(b).ipBonus >= 88, `${classId} Lv40 build should have 4 talent tiers active`);
    const armor = b.equippedGear?.armor;
    assert.ok(armor, `${classId} Lv40 build should wear an armor`);
    b.gearGems = { [armor!]: GEMS[classId] } as Brute['gearGems'];
    b.gearEnchants = { [armor!]: RUNES[classId] } as Brute['gearEnchants'];
    return b;
  };

  const ids = COMBAT_CLASS_LIST.map((c) => c.id);
  const wins: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const games: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const BUILDS = 6;
  const pools = Object.fromEntries(ids.map((id) => [id, Array.from({ length: BUILDS }, (_, s) => buildFullyGeared(id, s))]));

  const ROUNDS = 60;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      for (let k = 0; k < ROUNDS; k++) {
        const a = pools[ids[i]][k % BUILDS];
        const b = pools[ids[j]][(k * 5 + 1) % BUILDS];
        const swap = k % 2 === 1;
        const s = new CombatSession(swap ? b : a, swap ? a : b, 'colosseum', 20000 + i * 1000 + j * 100 + k);
        s.runToCompletion();
        games[ids[i]]++;
        games[ids[j]]++;
        const iWon = (s.winner === 'left') !== swap;
        wins[iWon ? ids[i] : ids[j]]++;
      }
    }
  }

  for (const id of ids) {
    const wr = wins[id] / games[id];
    assert.ok(
      wr >= 0.25 && wr <= 0.75,
      `Lv40 Geared+Talented ${COMBAT_CLASSES[id].name} winrate ${(wr * 100).toFixed(1)}% out of healthy 25%-75% band`
    );
  }
});




test('les gains suivent l’écart de niveau : moins contre plus faible, rien à 5 niveaux, plus contre plus fort', () => {
  assert.equal(getLevelGapRewardMult(10, 10), 1);
  assert.equal(getLevelGapRewardMult(10, 9), 0.8);
  assert.equal(getLevelGapRewardMult(10, 7), 0.4);
  assert.equal(getLevelGapRewardMult(10, 5), 0);
  assert.equal(getLevelGapRewardMult(10, 1), 0);
  assert.equal(getLevelGapRewardMult(10, 11), 1.2);
  assert.equal(getLevelGapRewardMult(10, 15), 2);
  assert.equal(getLevelGapRewardMult(10, 30), 2);

  // À niveau égal : le gain de base (4 + 0,7 × niveau en XP, 22 + 2,1 × niveau en or).
  const same = computeFightRewards(10, 10, true);
  assert.deepEqual([same.xp, same.gold], [11, 43]);
  // Le bonus fixe de série est plafonné à 5 victoires.
  assert.equal(computeFightRewards(10, 10, true, 50).gold, computeFightRewards(10, 10, true, 5).gold);
  const below = computeFightRewards(10, 9, true);
  const above = computeFightRewards(10, 12, true);
  assert.ok(below.xp < same.xp && below.gold < same.gold);
  assert.ok(above.xp > same.xp && above.gold > same.gold);
  // Cinq niveaux sous le joueur : ni XP ni or, même en série, même en défaite.
  assert.deepEqual(computeFightRewards(10, 5, true, 8), { xp: 0, gold: 0, mult: 0 });
  assert.deepEqual(computeFightRewards(10, 5, false), { xp: 0, gold: 0, mult: 0 });
  assert.equal(computeStreakGoldBonus(0, 9), 0);

  // Le combat applique la règle.
  const player = createStarterBrute('Farmeur', 77, 'gladiateur');
  const strong = { ...player, level: 12 };
  const weak = generateRivalBrute('Proie', 6, 0, 'archer');
  const session = new CombatSession(strong, weak, 'colosseum', 99);
  session.runToCompletion();
  const summary = session.getSummary();
  assert.equal(summary.xpEarned, 0);
  assert.equal(summary.goldEarned, 0);
  assert.equal(summary.levelGapMult, 0);
  assert.equal(summary.masteryXpGained, 0);

  // La maîtrise suit le même multiplicateur : contre un adversaire un niveau en dessous, 80 % du même combat.
  const peer = generateRivalBrute('Pair', 12, 0, 'archer');
  const lower = generateRivalBrute('Pair', 11, 0, 'archer');
  const sPeer = new CombatSession(strong, peer, 'colosseum', 5);
  sPeer.runToCompletion();
  const sBelow = new CombatSession(strong, lower, 'colosseum', 5);
  sBelow.runToCompletion();
  assert.equal(sPeer.getSummary().levelGapMult, 1);
  assert.equal(sBelow.getSummary().levelGapMult, 0.8);
  assert.ok((sPeer.getSummary().masteryXpGained ?? 0) > 0);
  assert.ok((sBelow.getSummary().masteryXpGained ?? 0) > 0);
});

test('coffres boutique non rentables en or, sans stats hors quota, et maîtrise plafonnée par niveau', () => {
  // 1. Coffres boutique : même avec sacoche et collection pleines au niveau 40, l'or rendu reste < prix payé
  //    et aucune stat permanente hors quota n'est ajoutée.
  const whale = createStarterBrute('Baleine', 303, 'gladiateur');
  whale.level = 40;
  whale.gold = 50000;
  whale.weapons = WEAPON_LIST.map((w) => w.id);
  whale.ownedGear = GEAR_LIST.map((g) => g.id);
  whale.skills = SKILL_LIST.map((s) => s.id);
  whale.weaponUpgrades = Object.fromEntries(whale.weapons.map((id) => [id, 3]));
  whale.gearUpgrades = Object.fromEntries(whale.ownedGear.map((id) => [id, 3]));
  whale.consumables = { potion_soin: 5, elixir_furie: 5, fiole_venin: 5 };

  const statsBefore = { ...whale.stats };
  for (const rarity of ['commun', 'peu_commun', 'rare', 'epique', 'legendaire'] as const) {
    const price = getChestShopPrice(rarity, whale.level);
    const spent = { ...whale, gold: whale.gold - price };
    const opened = openColoredChest(spent, createDefaultDailyChestState(), rarity, {
      consumeFromInventory: false,
      isShopPurchase: true,
      seedOverride: 4242,
    });
    assert.ok(opened !== null);
    assert.ok(
      opened!.brute.gold < whale.gold,
      `Shop chest ${rarity} at Lv ${whale.level} must not be gold-profitable (${opened!.brute.gold} vs ${whale.gold})`
    );
    assert.deepEqual(opened!.brute.stats, statsBefore, 'Shop chest must not grant free stats outside training cap');
  }

  // 2. Entraînement de maîtrise à l'or plafonné selon le niveau
  let low = createStarterBrute('Apprenti', 404, 'berserker');
  low.level = 1;
  low.gold = 50000;
  const maxRankLv1 = getMaxDrillRankForLevel(1);
  assert.equal(maxRankLv1, 2);
  let drills = 0;
  while (drills < 20) {
    const next = drillMastery(low);
    if (!next) break;
    low = next;
    drills++;
  }
  assert.equal(getMasteryRankFromXp(getMasteryXp(low)), maxRankLv1);
  assert.equal(drillMastery(low), null, 'Drill must stop once level rank cap is reached');
});

test('anti-stun-lock : un combattant qui récupère d’un étourdissement gagne une immunité temporaire', () => {
  const a = createStarterBrute('Mage', 505, 'arcaniste');
  const b = createStarterBrute('Cible', 606, 'gladiateur');
  a.stats.speed = 10;
  b.stats.speed = 50;
  const session = new CombatSession(a, b, 'colosseum', 777);
  session.right.stunnedTurns = 1;
  // Advance until right skips its stunned turn and gains stunImmunityTurns
  let sawImmunity = false;
  for (let i = 0; i < 6 && !session.finished; i++) {
    session.advanceOrStep(false);
    if (session.right.stunImmunityTurns > 0) {
      sawImmunity = true;
      break;
    }
  }
  assert.ok(sawImmunity, 'Recovering from stun must grant temporary stun immunity');
});

test('système de Fureur : 10 combats / 4h (24 min), stock 15, +3 au niveau et sur-stock boutique', () => {
  const t0 = 1_700_000_000_000;
  let f = createDefaultFureurState(t0);
  assert.equal(f.current, 15);
  assert.equal(f.max, 15);
  assert.equal(getMsUntilNextFureur(f, t0), 0);

  // Dépense 15 combats d'affilée -> tombe à 0, le 16e est refusé
  for (let i = 0; i < 15; i++) {
    const next = consumeFureur(f, 1, t0);
    assert.ok(next !== null);
    f = next!;
  }
  assert.equal(f.current, 0);
  assert.equal(consumeFureur(f, 1, t0), null);

  // Après 4 heures exactement : +10 Fureur rechargés
  const after4h = syncFureur(f, t0 + 4 * 60 * 60 * 1000);
  assert.equal(after4h.current, 10);
  assert.equal(getMsUntilNextFureur(after4h, t0 + 4 * 60 * 60 * 1000), FUREUR_CONFIG.rechargeMs);
  assert.equal(formatFureurCountdown(90_000), '01:30');

  // Après 10 heures : plafonné à 15
  const after10h = syncFureur(f, t0 + 10 * 60 * 60 * 1000);
  assert.equal(after10h.current, 15);

  // Bonus niveau (+3) ou futur achat boutique : peut dépasser 15 sans perte
  const boosted = grantFureur(after10h, FUREUR_CONFIG.levelUpBonus, t0 + 10 * 60 * 60 * 1000);
  assert.equal(boosted.current, 18);
  const afterOneFight = consumeFureur(boosted, 1, t0 + 10 * 60 * 60 * 1000);
  assert.equal(afterOneFight?.current, 17);
});

test('mode PvP asynchrone : ELO, ligues ladder, fidélité snapshot et matchmaking hybride joueurs/bots', async () => {
  // 1. ELO & ligues ladder
  assert.equal(getLadderTier(900).id, 'fer');
  assert.equal(getLadderTier(1000).id, 'bronze');
  assert.equal(getLadderTier(1350).id, 'or');
  assert.equal(getLadderTier(2150).id, 'legende');

  const upsetWin = computeEloDelta(1000, 1300, true);
  const equalWin = computeEloDelta(1000, 1000, true);
  const equalLoss = computeEloDelta(1000, 1000, false);
  assert.ok(upsetWin > equalWin && equalWin >= 6 && equalWin <= 14);
  assert.ok(equalLoss < 0);
  assert.equal(applyEloDelta(605, -30), 600, 'ELO floor must remain at 600');

  // 2. Fidélité complète du snapshot asynchrone (stats, stuff, armes, sorts, talents, pets)
  const hero = createStarterBrute('ChampionPvP', 909, 'gladiateur');
  hero.level = 15;
  hero.elo = 1280;
  hero.equippedGear = { helm: 'couronne_fer', armor: 'armure_pantheon' };
  hero.gearUpgrades = { couronne_fer: 2 };
  hero.gearGems = { couronne_fer: 'rubis_furie' };
  hero.gearEnchants = { armure_pantheon: 'rune_titan' };
  hero.talents = ['glad_b1'];
  hero.pets = ['loup'];

  const record = bruteToOnlineRecord(hero, 'uid_test', true);
  const reconstructed = snapshotToBrute(record);
  assert.equal(reconstructed.name, hero.name);
  assert.equal(reconstructed.level, hero.level);
  assert.equal(reconstructed.isRealPlayer, true);
  assert.equal(reconstructed.onlineElo, 1280);
  assert.deepEqual(reconstructed.stats, hero.stats);
  assert.deepEqual(reconstructed.equippedGear, hero.equippedGear);
  assert.deepEqual(reconstructed.gearGems, hero.gearGems);
  assert.deepEqual(reconstructed.gearEnchants, hero.gearEnchants);
  assert.deepEqual(reconstructed.talents, hero.talents);
  assert.deepEqual(reconstructed.pets, hero.pets);

  // Le combattant reconstruit depuis un snapshot se bat proprement dans CombatSession
  const s = new CombatSession(hero, reconstructed, 'colosseum', 123);
  s.runToCompletion();
  assert.equal(s.finished, true);

  // 3. Matchmaking hybride et Ladder 100 % vrais joueurs (aucun bot dans le classement)
  const mm = await fetchMatchmakingOpponents(hero, 0);
  assert.equal(mm.opponents.length, 6);

  const lb = await fetchLeaderboard(hero, 20);
  assert.ok(lb.entries.length >= 1);
  assert.ok(lb.entries.every((e) => e.isRealPlayer), 'Leaderboard must contain real players only');
  assert.ok(lb.playerRank !== null && lb.playerRank >= 1);
  // Trié par ELO décroissant
  for (let i = 1; i < lb.entries.length; i++) {
    assert.ok(lb.entries[i - 1].elo >= lb.entries[i].elo);
  }
});

test('compte requis après le niveau 5 : libre jusqu’au niveau 5 en invité, débloqué dès connexion', () => {
  assert.equal(GUEST_MAX_LEVEL, 5);
  assert.equal(requiresAccountForNextLevel(1, null), false);
  assert.equal(requiresAccountForNextLevel(4, null), false);
  assert.equal(requiresAccountForNextLevel(5, null), true);
  assert.equal(
    requiresAccountForNextLevel(5, { uid: 'anon', email: null, displayName: null, isAnonymous: true, provider: 'guest' }),
    true
  );

  const googleUser = { uid: 'u1', email: 'a@b.c', displayName: 'Kaelen', isAnonymous: false, provider: 'google' as const };
  assert.equal(hasPermanentAccount(googleUser), true);
  assert.equal(requiresAccountForNextLevel(5, googleUser), false);
  assert.equal(requiresAccountForNextLevel(20, googleUser), false);
});

test('boutique de Fureur, création, roster et Dojo', async () => {
  // Packs Fureur : 1 pack en Or + 3 packs boutique prêts pour Stripe
  const goldPack = FUREUR_SHOP_PACKS.find((p) => p.currency === 'gold');
  const eurPacks = FUREUR_SHOP_PACKS.filter((p) => p.currency === 'eur');
  assert.ok(goldPack && goldPack.fureurAmount === 5);
  assert.equal(eurPacks.length, 3);
  assert.ok(getGoldFureurPackPrice(1) >= 60);
  assert.ok(getGoldFureurPackPrice(40) > getGoldFureurPackPrice(1));

  const localSave = createDefaultSave('gladiateur', 'LocalHero');
  const cloudSave = createDefaultSave('arcaniste', 'CloudHero');

  // Première visite -> onboarded = false ; après création personnalisée -> onboarded = true avec pseudo/classe/look
  assert.equal(localSave.onboarded, false);
  const customLook = { ...cloudSave.player.appearance, hairStyle: 'mohawk' as const, primaryColor: '#DC2626' };
  const created = createCustomizedSave('Freya', 'assassin', customLook);
  assert.equal(created.onboarded, true);
  assert.equal(created.player.name, 'Freya');
  assert.equal(created.player.originId, 'assassin');
  assert.equal(created.player.appearance.hairStyle, 'mohawk');
  assert.equal(created.player.appearance.primaryColor, '#DC2626');

  // Limite roster : 2 personnages max avant Niv. 25, 3e débloqué à partir du Niv. 25, jamais 4
  assert.equal(getUnlockedRosterSlots(created.roster), 2);
  const withTwo = createCharacterInRoster(created, 'Soren', 'arcaniste');
  assert.ok(withTwo !== null && withTwo!.roster.length === 2);
  assert.equal(createCharacterInRoster(withTwo!, 'Draven', 'gladiateur'), null, '3rd slot must be locked before Lv 25');
  withTwo!.roster[0].brute.level = 25;
  assert.equal(getUnlockedRosterSlots(withTwo!.roster), 3);
  const withThree = createCharacterInRoster(withTwo!, 'Draven', 'gladiateur');
  assert.ok(withThree !== null && withThree!.roster.length === 3);
  assert.equal(createCharacterInRoster(withThree!, 'Torg', 'berserker'), null, 'Roster max is 3 characters');

  // Liens de défi direct et guide complet des 5 classes & 5 statistiques
  assert.ok(buildChallengeUrl('hero_123').includes('?defi=hero_123'));
  assert.equal(CLASS_GUIDE.length, 5);
  assert.equal(STAT_GUIDE.length, 5);

  // Système de Dojo / Parrainage (Maître & Padawan)
  const refUrl = buildReferralUrl('master_99');
  assert.ok(refUrl.includes('?parrain=master_99'));
  assert.equal(parseMasterIdFromInput(refUrl), 'master_99');
  assert.equal(parseMasterIdFromInput('master_99'), 'master_99');
  assert.equal(getDojoRank(0).id, 'naissant');
  assert.equal(getDojoRank(3).id, 'acier');
  assert.equal(getDojoRank(10).id, 'sanctuaire');
  assert.equal(DOJO_MILESTONES.length, 4);

  const samplePadawan = {
    padawanId: 'pad_1',
    padawanName: 'PadawanTest',
    padawanClassId: 'archer' as const,
    padawanLevel: 12,
    padawanElo: 1120,
    padawanWins: 18,
    joinedAt: 1000,
    updatedAt: 2000,
  };
  assert.equal(countClaimableDojoRewards([samplePadawan], []), 3);
  assert.equal(
    countClaimableDojoRewards([samplePadawan], [getMilestoneClaimKey('pad_1', 'recrutement')]),
    2
  );

  // Theory-building libre + Affinités de classe : toutes les 5 stats entraînables au même coût en Or, +1 pt bonus au niveau sur stats ★ Optimisées
  assert.equal(getStatAffinity('gladiateur', 'strength').tier, 'optimal');
  assert.equal(getStatAffinity('gladiateur', 'intelligence').tier, 'hybrid');
  assert.equal(getStatAffinity('arcaniste', 'intelligence').tier, 'optimal');
  assert.equal(
    getTrainingCost('strength', 12, 'gladiateur'),
    getTrainingCost('intelligence', 12, 'gladiateur')
  );
  assert.equal(
    getTrainingCost('intelligence', 12, 'arcaniste'),
    getTrainingCost('strength', 12, 'arcaniste')
  );
  const gladStrChoice = makeTrainingChoice(5, 'strength', 'gladiateur');
  const gladIntChoice = makeTrainingChoice(5, 'intelligence', 'gladiateur');
  assert.equal((gladStrChoice.statDeltas.strength ?? 0) - (gladIntChoice.statDeltas.intelligence ?? 0), 1);

  // Un Gladiateur peut quand même entraîner son Intelligence (build Paladin hybride)
  const hybridGlad = createStarterBrute('PaladinHybride', 777, 'gladiateur');
  hybridGlad.gold = 500;
  const trainedInt = trainBruteStat(hybridGlad, 'intelligence');
  assert.ok(trainedInt !== null && trainedInt!.stats.intelligence === hybridGlad.stats.intelligence + 1);

  // Coffres 5 victoires, coffres quotidiens croissants sur 7 jours & jauge de chance 10e coffre
  assert.equal(VICTORY_CHEST_WINS_TARGET, 5);
  assert.equal(getDailyChestRarityForDay(1), 'commun');
  assert.equal(getDailyChestRarityForDay(2), 'peu_commun');
  assert.equal(getDailyChestRarityForDay(4), 'rare');
  assert.equal(getDailyChestRarityForDay(6), 'epique');
  assert.equal(getDailyChestRarityForDay(7), 'legendaire');

  // 10e coffre ouvert : amélioration garantie (rare -> epique)
  const pityHero = createStarterBrute('PityHero', 909, 'gladiateur');
  const pityState = {
    ...createDefaultDailyChestState(),
    totalOpened: MYTHIC_PITY_EVERY - 1,
    chestInventory: { commun: 0, peu_commun: 0, rare: 1, epique: 0, legendaire: 0 },
  };
  assert.equal(getChestPityProgress(pityState).nextIsGuaranteed, true);
  const pityOpen = openColoredChest(pityHero, pityState, 'rare', {
    consumeFromInventory: true,
    seedOverride: 12345,
  });
  assert.ok(pityOpen !== null);
  assert.equal(pityOpen!.pityTriggered, true);
  assert.equal(pityOpen!.upgradedFrom, 'rare');
  assert.equal(pityOpen!.chestRarity, 'epique');
  assert.ok(ARENA_QUESTS.length >= 70);
  assert.ok(ARENA_QUESTS.every((q) => q.rewardGold <= 200));
  assert.ok(ARENA_QUESTS.some((q) => q.metric === 'level' && q.target === 75));

  // Défis exclusifs par classe (5 par classe) + récompenses d'Éclats + isolation par classe
  for (const cid of ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'] as const) {
    const clsQuests = ARENA_QUESTS.filter((q) => q.classId === cid);
    assert.equal(clsQuests.length, 5, `classe ${cid} doit avoir 5 défis dédiés`);
    const sampleBrute = createStarterBrute(`Test_${cid}`, 900, cid);
    const available = getQuestsForBrute(sampleBrute);
    assert.ok(available.every((q) => !q.classId || q.classId === cid));
    assert.equal(available.filter((q) => q.classId === cid).length, 5);
  }
  const berzBrute = createStarterBrute('BerzQuest', 901, 'berserker');
  berzBrute.level = 75;
  berzBrute.shards = 10;
  const emptyProgress: QuestProgress = {
    manualWins: 0,
    totalCrits: 0,
    perfectParries: 20,
    postureBreaks: 0,
    totalDamage: 20000,
    totalDodges: 0,
    claimedQuestIds: [],
  };
  // Un Berserker ne peut pas réclamer un défi exclusif au Gladiateur
  assert.equal(claimQuestReward('quest_cls_glad_1', berzBrute, emptyProgress), null);
  // Mais il peut réclamer son défi Niv. 75 et reçoit l'or + les Éclats d'Acier
  assert.equal(getQuestCurrentValue(berzBrute, emptyProgress, 'totalDamage'), 20000);
  const claimedBerz75 = claimQuestReward('quest_cls_berz_5', berzBrute, emptyProgress);
  assert.ok(claimedBerz75 !== null);
  assert.equal(claimedBerz75!.brute.shards, 10 + (claimedBerz75!.quest.rewardShards ?? 0));

  // Montée en puissance des compagnons (Niv. 1 -> 10)
  const tamer = createStarterBrute('Dresseur', 888, 'archer');
  tamer.level = 15;
  tamer.gold = 1000;
  tamer.shards = 50;
  tamer.pets = ['loup'];
  assert.equal(getPetLevel(tamer, 'loup'), 1);
  assert.equal(getMaxPetLevelForBrute(15), 4);
  const lv1Stats = getScaledPetCombatStats('loup', 1, 15);
  const up1 = upgradePet(tamer, 'loup');
  assert.ok(up1 !== null && getPetLevel(up1!, 'loup') === 2);
  const lv2Stats = getScaledPetCombatStats('loup', 2, 15);
  assert.ok(lv2Stats.hp > lv1Stats.hp && lv2Stats.maxDmg >= lv1Stats.maxDmg);
  const lv10Stats = getScaledPetCombatStats('loup', 10, 45);
  assert.equal(lv10Stats.isAlpha, true);
  assert.ok(lv10Stats.critBonus > 0 && lv10Stats.damageReduction > 0 && lv10Stats.doubleBiteChance > 0);

  // Défi direct : génération + extraction d'ID depuis URL complète ou identifiant brut
  const chUrl = buildChallengeUrl('brute_abc123');
  assert.ok(chUrl.includes('?defi=brute_abc123'));
  assert.equal(parseChallengeIdFromInput(chUrl), 'brute_abc123');
  assert.equal(parseChallengeIdFromInput('brute_abc123'), 'brute_abc123');
  assert.equal(parseChallengeIdFromInput('Kaelen'), null);

  // Comparateur d'équipements et d'armes (diff stats, IP, effets spéciaux)
  const cmpHero = createStarterBrute('Comparateur', 505, 'gladiateur');
  const starterWep = WEAPONS.epee_large;
  const betterWep = WEAPONS.lance_dragon;
  const wepCmp = compareWeaponItems(cmpHero, starterWep, betterWep);
  assert.ok(wepCmp.rows.some((r) => r.key === 'damage' && r.direction === 'up'));
  assert.ok(wepCmp.ipDelta > 0);
  const weakShield = GEAR.rondache_bois;
  const strongGear = GEAR_LIST.find((g) => g.slot === 'shield' && g.rarity === 'legendaire' && g.allowedClasses?.includes('gladiateur')) ?? GEAR_LIST[0];
  const gearCmp = compareGearItems(cmpHero, weakShield, strongGear);
  assert.ok(gearCmp.rows.length > 0);
  assert.equal(gearCmp.ipDelta, gearCmp.rightIp - gearCmp.leftIp);

  // Unicité des pseudos (normalisation sans casse ni accents + rejet des doublons locaux)
  assert.equal(normalizePseudoKey('  Éarylith  '), 'earylith');
  assert.equal(normalizePseudoKey('KAELEN'), normalizePseudoKey('kaelen'));
  const dupLocal = await checkPseudoAvailability('Earylith', {
    localRoster: [{ id: 'brute_1', name: 'Éarylith' }],
  });
  assert.equal(dupLocal.available, false);
  const selfAllowed = await checkPseudoAvailability('Earylith', {
    excludeFighterId: 'brute_1',
    localRoster: [{ id: 'brute_1', name: 'Éarylith' }],
  });
  assert.equal(selfAllowed.available, true);
  const freshOk = await checkPseudoAvailability('Valkyrie99', {
    localRoster: [{ id: 'brute_1', name: 'Éarylith' }],
  });
  assert.equal(freshOk.available, true);

  // Sécurité Admin Mode Dieu : seul valentin.joanne33@gmail.com (non anonyme) est autorisé
  assert.equal(ADMIN_EMAIL, 'valentin.joanne33@gmail.com');
  assert.equal(isAdminUser(null), false);
  assert.equal(
    isAdminUser({ uid: 'u1', email: 'valentin.joanne33@gmail.com', displayName: 'Val', isAnonymous: false, provider: 'google' }),
    true
  );
  assert.equal(
    isAdminUser({ uid: 'u2', email: 'VALENTIN.JOANNE33@GMAIL.COM', displayName: 'Val', isAnonymous: false, provider: 'google' }),
    true
  );
  assert.equal(
    isAdminUser({ uid: 'u3', email: 'valentin.joanne33@gmail.com', displayName: 'Guest', isAnonymous: true, provider: 'guest' }),
    false
  );
  assert.equal(
    isAdminUser({ uid: 'u4', email: 'autre@gmail.com', displayName: 'Autre', isAnonymous: false, provider: 'google' }),
    false
  );

  // Application pure d'un cadeau admin temps réel (Or, Éclats, Fureur, Coffres, Niveaux)
  const giftBase = createDefaultSave('gladiateur', 'GiftReceiver', true);
  const { next: giftedSave, summaryParts } = applyAdminGiftToSave(giftBase, {
    gold: 500,
    shards: 50,
    fureur: 10,
    chestRarity: 'legendaire',
    chestCount: 2,
    levelDelta: 3,
  });
  assert.equal(giftedSave.player.gold, giftBase.player.gold + 500);
  assert.equal(giftedSave.player.shards, (giftBase.player.shards ?? 0) + 50);
  assert.equal(giftedSave.fureur.current, giftBase.fureur.current + 10);
  assert.equal(giftedSave.dailyChest.chestInventory?.legendaire, 2);
  assert.equal(giftedSave.player.level, giftBase.player.level + 3);
  assert.ok(summaryParts.length >= 5);

  // Verrou anti-farm revanche : max 2 victoires contre le même adversaire, débloqué seulement quand les DEUX évoluent
  let heroAF = createStarterBrute('AntiFarmHero', 303, 'gladiateur');
  heroAF.level = 5;
  const rivalAF = generateRivalBrute('CibleFarm', 5, 0, 'berserker');
  rivalAF.isRealPlayer = true;

  assert.equal(canFightOpponent(heroAF, rivalAF), true);
  heroAF = recordOpponentWin(heroAF, rivalAF); // Victoire 1
  assert.equal(canFightOpponent(heroAF, rivalAF), true);
  heroAF = recordOpponentWin(heroAF, rivalAF); // Victoire 2 -> verrouillé !
  assert.equal(canFightOpponent(heroAF, rivalAF), false);
  assert.ok(Boolean(getRematchLockStatus(heroAF, rivalAF).reason));

  // Un seul évolue -> toujours verrouillé
  const heroLvUp = { ...heroAF, level: 6 };
  assert.equal(canFightOpponent(heroLvUp, rivalAF), false);
  const rivalLvUp = { ...rivalAF, level: 6 };
  assert.equal(canFightOpponent(heroAF, rivalLvUp), false);

  // Les DEUX évoluent -> débloqué !
  assert.equal(canFightOpponent(heroLvUp, rivalLvUp), true);

  // Mode Auto : les postures Offensive / Défensive changent réellement le comportement de l'IA (Garde vs Dégâts/Coups lourds par tour)
  const measureAutoStance = (stance: 'aggressive' | 'defensive') => {
    let guards = 0;
    let heavies = 0;
    let leftTurns = 0;
    let totalDmg = 0;
    for (let seed = 1; seed <= 36; seed++) {
      const a = generateRivalBrute('AutoGlad', 12, seed, 'gladiateur');
      const b = generateRivalBrute('AutoBers', 12, seed + 50, 'berserker');
      const s = new CombatSession(a, b, 'colosseum', 7000 + seed);
      s.setPlayerStance(stance);
      const evs = s.runToCompletion();
      for (const e of evs) {
        if (e.actor !== 'left' || e.actorIsPet) continue;
        if (e.comboIndex <= 1) leftTurns++;
        if (e.type === 'guard') guards++;
        if (e.type === 'heavy_attack') heavies++;
        totalDmg += e.damage ?? 0;
      }
    }
    return {
      guards,
      guardRate: guards / Math.max(1, leftTurns),
      heavyRate: heavies / Math.max(1, leftTurns),
      dmgPerTurn: totalDmg / Math.max(1, leftTurns),
    };
  };
  const aggAuto = measureAutoStance('aggressive');
  const defAuto = measureAutoStance('defensive');
  assert.ok(defAuto.guardRate > aggAuto.guardRate * 3, `Defensive guard rate (${defAuto.guardRate.toFixed(2)}) must be >> aggressive (${aggAuto.guardRate.toFixed(2)})`);
  assert.ok(aggAuto.heavyRate > defAuto.heavyRate, `Aggressive heavy rate (${aggAuto.heavyRate.toFixed(2)}) must exceed defensive (${defAuto.heavyRate.toFixed(2)})`);
  assert.ok(aggAuto.dmgPerTurn > defAuto.dmgPerTurn * 1.25, `Aggressive dmg/turn (${aggAuto.dmgPerTurn.toFixed(1)}) must exceed defensive (${defAuto.dmgPerTurn.toFixed(1)})`);
});

test('expanded loot catalog spans all 5 rarities per class, and delays Legendaries to Lv 38+', () => {
  assert.ok(GEAR_LIST.length >= 380, `Expected >= 380 gear pieces, got ${GEAR_LIST.length}`);
  assert.ok(WEAPON_LIST.length >= 120, `Expected >= 120 weapons, got ${WEAPON_LIST.length}`);

  // Aucun objet Légendaire en boutique avant le niveau 38 (corrige la saturation full-Légendaire au Niv. 21)
  const earlyLegGear = GEAR_LIST.filter((g) => g.rarity === 'legendaire' && getItemMinLevel(g) < 38);
  const earlyLegWeapons = WEAPON_LIST.filter((w) => w.rarity === 'legendaire' && getItemMinLevel(w) < 38);
  assert.equal(earlyLegGear.length, 0, `Unexpected early Legendary gear: ${earlyLegGear.map((g) => g.id).join(', ')}`);
  assert.equal(earlyLegWeapons.length, 0, `Unexpected early Legendary weapons: ${earlyLegWeapons.map((w) => w.id).join(', ')}`);

  // Chaque classe dispose de stuff et d'armes dans les 5 couleurs
  for (const cls of COMBAT_CLASS_LIST) {
    for (const r of CHEST_TIER_ORDER) {
      const gCount = GEAR_LIST.filter((g) => canClassUseItem(g, cls.id) && g.rarity === r).length;
      const wCount = WEAPON_LIST.filter((w) => canClassUseItem(w, cls.id) && w.rarity === r).length;
      assert.ok(gCount >= 6, `Class ${cls.id} must have >= 6 ${r} gear pieces, got ${gCount}`);
      assert.ok(wCount >= 2, `Class ${cls.id} must have >= 2 ${r} weapons, got ${wCount}`);
    }
  }
});

test('chest RNG drop tables sum to 100%, follow weighted odds, roll weapon qualities, and respect player level band', () => {
  for (const chestRarity of CHEST_TIER_ORDER) {
    const table = CHEST_DROP_RATES[chestRarity];
    const sum = CHEST_TIER_ORDER.reduce((acc, r) => acc + table[r], 0);
    assert.ok(Math.abs(sum - 100) < 0.001, `Drop table for ${chestRarity} sums to ${sum}, expected 100`);
  }

  // Vérification empirique sur 3000 tirages d'un Coffre de Fer (commun)
  const rng = createRng(987654);
  const counts: Record<string, number> = { commun: 0, peu_commun: 0, rare: 0, epique: 0, legendaire: 0 };
  for (let i = 0; i < 3000; i++) {
    counts[rollCardRarity('commun', rng)]++;
  }
  assert.ok(counts.commun > 1400 && counts.commun < 1950, `Commun roll count out of range: ${counts.commun}`);
  assert.ok(counts.peu_commun > 700 && counts.peu_commun < 1100, `Peu commun roll count out of range: ${counts.peu_commun}`);
  assert.ok(counts.rare > 200 && counts.rare < 480, `Rare roll count out of range: ${counts.rare}`);
  assert.ok(counts.epique + counts.legendaire > 30, 'Commun chest must allow rare lucky Epic/Legendary rolls');

  // Qualité d'arme : un tirage Légendaire donne en moyenne une meilleure qualité qu'un tirage Commun
  let sumComQ = 0;
  let sumLegQ = 0;
  for (let i = 0; i < 1000; i++) {
    sumComQ += rollWeaponQualityForDrop(rng, 'commun');
    sumLegQ += rollWeaponQualityForDrop(rng, 'legendaire');
  }
  assert.ok(sumLegQ > sumComQ * 1.4, `Legendary avg quality (${sumLegQ / 1000}) should clearly exceed Common (${sumComQ / 1000})`);

  // Un joueur Niv. 21 ouvrant un Coffre Solaire ne reçoit jamais une pièce Niv. 50+
  const lv21 = createStarterBrute('Niv21', 2121, 'gladiateur');
  lv21.level = 21;
  const st = awardColoredChest(createDefaultDailyChestState(), 'legendaire', 1);
  const opened = openColoredChest(lv21, st, 'legendaire', { seedOverride: 424242 });
  assert.ok(opened !== null);
  for (const rw of opened!.rewards) {
    if (rw.gearId) {
      assert.ok(getItemMinLevel(GEAR[rw.gearId]) <= 27, `Lv 21 hero received over-leveled gear ${rw.gearId}`);
    }
    if (rw.weaponId) {
      assert.ok(getItemMinLevel(WEAPONS[rw.weaponId]) <= 27, `Lv 21 hero received over-leveled weapon ${rw.weaponId}`);
    }
  }
});

test('computeFullCombatStats aggregates dodge, block, counter, crit, DR, spell resist and posture', () => {
  const base = createStarterBrute('StatCheck', 909, 'gladiateur');
  base.equippedGear = {};
  base.ownedGear = [];
  const bare = computeFullCombatStats(base);
  assert.equal(bare.noShieldActive, true);
  assert.ok(bare.dodgeChance >= 0.04 && bare.dodgeChance <= 0.3);
  assert.ok(bare.blockChance >= 0.06 && bare.blockChance <= 0.45);
  assert.ok(bare.counterChance >= 0.1 && bare.counterChance <= 0.45);
  assert.ok(bare.critChance >= 0.11 && bare.critChance <= 0.45);
  assert.ok(bare.maxPosture >= 100);

  // Équiper un bouclier + armure + casque augmente la Parade, la Réduction de dégâts et désactive Mains Libres
  const geared: Brute = {
    ...base,
    level: 25,
    ownedGear: ['heaume_gladiateur', 'lorica_gladiateur', 'bouclier_spartiate'],
    equippedGear: { helm: 'heaume_gladiateur', armor: 'lorica_gladiateur', shield: 'bouclier_spartiate' },
    gearUpgrades: { lorica_gladiateur: 2, bouclier_spartiate: 2 },
    gearGems: { lorica_gladiateur: 'saphir_rempart' },
    gearEnchants: { heaume_gladiateur: 'rune_titan' },
  };
  const full = computeFullCombatStats(geared);
  assert.equal(full.noShieldActive, false);
  assert.equal(full.equippedGearCount, 3);
  assert.equal(full.gemsCount, 1);
  assert.equal(full.enchantsCount, 1);
  assert.ok(full.blockChance > bare.blockChance, 'Equipped shield & gem must raise blockChance');
  assert.ok(full.damageReduction > bare.damageReduction, 'Equipped armor & rune must raise damageReduction');
  assert.ok(full.core.hp.bonus > 0, 'Gear + gem + enchant must add bonus HP');
  assert.ok(full.maxPosture > bare.maxPosture, 'Shield & gem must increase maxPosture');
});

test('item comparator strictly allows only same-slot gear or weapon vs weapon comparisons', () => {
  const helmA = { kind: 'gear' as const, item: GEAR.heaume_gladiateur };
  const helmB = { kind: 'gear' as const, item: GEAR.casque_spartiate };
  const armorA = { kind: 'gear' as const, item: GEAR.lorica_gladiateur };
  const wepA = { kind: 'weapon' as const, item: WEAPONS.epee_large };
  const wepB = { kind: 'weapon' as const, item: WEAPONS.hache };

  assert.equal(canCompareItems(helmA, helmB), true, 'Two different helms must be comparable');
  assert.equal(canCompareItems(wepA, wepB), true, 'Two different weapons must be comparable');
  assert.equal(canCompareItems(helmA, armorA), false, 'Helm vs Armor must NOT be comparable');
  assert.equal(canCompareItems(helmA, wepA), false, 'Gear vs Weapon must NOT be comparable');
  assert.equal(canCompareItems(helmA, helmA), false, 'Item vs itself must NOT be comparable');
});

test('formatPseudo forbids ALL-CAPS and enforces only first letter uppercase (max 12 chars)', () => {
  assert.equal(formatPseudo('BRUTUS'), 'Brutus');
  assert.equal(formatPseudo('KAELEN'), 'Kaelen');
  assert.equal(formatPseudo('sHaDoW'), 'Shadow');
  assert.equal(formatPseudo('  éaRyLiTh  '), 'Éarylith');
  assert.equal(formatPseudo('SUPERCALIFRAGILISTIC'), 'Supercalifra');
  assert.equal(formatPseudoLive('VALKOR'), 'Valkor');
});

test('expanded weapon qualities (-2 Rouillée to +4 Divine) apply multipliers safely and roll across the full spectrum', () => {
  const b = createStarterBrute('QualCheck', 777, 'gladiateur');
  assert.equal(getWeaponQuality(b, 'epee_large'), 0);
  assert.equal(getWeaponQualityMult(b, 'epee_large'), 1);

  const rusty = applyLevelUpChoice(
    { ...b, xp: getXpForNextLevel(1) },
    {
      id: 'test_rusty',
      kind: 'arsenal',
      title: 'Hache',
      subtitle: 'Rouillée',
      statDeltas: {},
      weapon: 'hache',
      quality: MIN_WEAPON_QUALITY,
    }
  );
  assert.equal(getWeaponQuality(rusty, 'hache'), -2);
  assert.equal(getWeaponQualityInfo(-2).label, 'Rouillée');
  assert.ok(getWeaponQualityMult(rusty, 'hache') < 0.9, 'Rouillée must deal less than 90% base damage');

  const divine = applyLevelUpChoice(
    { ...rusty, xp: getXpForNextLevel(2) },
    {
      id: 'test_divine',
      kind: 'arsenal',
      title: 'Hache',
      subtitle: 'Divine',
      statDeltas: {},
      weapon: 'hache',
      quality: MAX_WEAPON_QUALITY,
    }
  );
  assert.equal(getWeaponQuality(divine, 'hache'), 4);
  assert.equal(getWeaponQualityInfo(4).label, 'Divine');
  assert.ok(getWeaponQualityMult(divine, 'hache') >= 1.35, 'Divine must deal at least +35% base damage');
});

test('7-day daily streak escalates cleanly from Iron to Solar Legendary + bonus Shards and Fureur', () => {
  const b = createStarterBrute('DailyHero', 313, 'archer');
  const day7State = {
    lastClaimDate: '2026-01-06',
    streak: 6,
    totalOpened: 6,
    victoryWinsProgress: 0,
    victoryChestsReady: 0,
  };
  const res = openDailyChest(b, day7State, 4242, '2026-01-07');
  assert.ok(res, 'Day 7 daily chest should open');
  assert.equal(res.isMythicDay, true);
  assert.equal(res.chestRarity, 'legendaire');
  assert.equal(res.bonusShards, 50);
  assert.equal(res.bonusFureur, 5);
  assert.ok((res.brute.shards ?? 0) >= 50, 'Day 7 must grant at least 50 bonus Shards');
});

test('PvE Champions rework: tougher than rivals, iconic gear, Phase 2 triggers under 50% HP, Seals & Heroic mode work', () => {
  for (const boss of BOSSES) {
    assert.ok(CHAMPION_PROFILES[boss.id], `Missing ChampionProfile for ${boss.id}`);
    const bossBrute = createBossBrute(boss);
    const sameLevelRival = generateRivalBrute('RivalRef', boss.level, 4242, bossBrute.originId);
    assert.ok(
      computePowerRating(bossBrute) > computePowerRating(sameLevelRival),
      `Champion ${boss.name} (IP ${computePowerRating(bossBrute)}) must exceed same-level rival (IP ${computePowerRating(sameLevelRival)})`
    );
  }

  // Vérifie que la Phase 2 se déclenche bien en combat dès que le Champion tombe sous 50 % PV
  const strongHero = generateRivalBrute('HeroTest', 14, 999, 'gladiateur');
  const gorgon = createBossBrute(BOSSES[0]);
  const s = new CombatSession(strongHero, gorgon, 'colosseum', 1337);
  s.right.hp = Math.floor(s.right.maxHp * 0.45);
  const events = s.runToCompletion();
  const phase2Ev = events.find((e) => e.fxLabel?.startsWith('PHASE 2'));
  assert.ok(phase2Ev, 'Champion Phase 2 event must trigger when boss drops below 50% HP');
  assert.equal(s.right.bossPhase2Triggered, true);

  // Vérifie les Sceaux permanents PvE + Éveil Héroïque
  const bare = createStarterBrute('SealTester', 88, 'gladiateur');
  const bareStats = computeEffectiveStats(bare);
  const withSeals: BruteT = {
    ...bare,
    defeatedBosses: ['boss_gorgon', 'boss_sylla', 'boss_valkyrie'],
    defeatedHeroicBosses: ['boss_gorgon'],
  };
  const seals = computeChampionSealBonuses(withSeals);
  assert.equal(seals.unlockedCount, 3);
  assert.equal(seals.awakenedCount, 1);
  assert.ok(seals.hpPct >= 0.07, 'Awakened Gorgon seal must grant >= 7% HP');
  assert.ok(seals.critBonus >= 0.03, 'Sylla seal must grant >= 3% crit');
  assert.ok(seals.blockBonus >= 0.04, 'Valkyrie seal must grant >= 4% block');
  assert.ok(
    computeEffectiveStats(withSeals).hp > bareStats.hp,
    'Champion HP seals must increase computeEffectiveStats().hp'
  );

  // Vérifie le scaling du Mode Héroïque
  const hLevel = getHeroicBossLevel(BOSSES[0], 25);
  assert.equal(hLevel, 27);
  const heroicGorgon = createBossBrute(BOSSES[0], { heroicLevel: hLevel });
  assert.equal(heroicGorgon.bossHeroic, true);
  assert.equal(heroicGorgon.level, 27);
  assert.ok(heroicGorgon.name.includes('★'));
});

test('les coups énormes : un seul coup n’enlève jamais plus de 80 % des PV max, Exécution mise à part', () => {
  const classes = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'] as const;
  let freines = 0;
  for (let i = 0; i < 300; i++) {
    const level = i % 2 ? 72 : 45;
    const a = generateRivalBrute('CoupA', level, i + 1, classes[i % 5]);
    const b = generateRivalBrute('CoupB', level, i + 9001, classes[Math.floor(i / 5) % 5]);
    const s = new CombatSession(a, b, 'colosseum', i * 13 + 5);
    const max = { left: s.left.maxHp, right: s.right.maxHp };
    for (const e of s.runToCompletion()) {
      if (!e.damage || e.targetIsPet || !e.target || e.target === e.actor || e.type === 'dot_tick' || e.type === 'execution') continue;
      const share = e.damage / max[e.target];
      if (share > BIG_HIT.from) freines++;
      assert.ok(share <= BIG_HIT.most + 0.001, `${e.type} enlève ${Math.round(share * 100)} % des PV max (combat ${i})`);
    }
  }
  assert.ok(freines > 50, 'Les gros coups doivent rester possibles');
});
