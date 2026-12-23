import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyLevelUpChoice,
  countPendingLevelUps,
  createStarterBrute,
  generateArenaOpponents,
  generateLevelUpChoices,
  generateRivalBrute,
  getXpForNextLevel,
} from './bruteGenerator';
import { CombatSession } from './combatEngine';
import { computeEloDelta, getBotElo, getExpectedEloForLevel, getLadderTier, readOnlineElo, recalibrateElo } from './elo';
import { getPetStage, getPetTraitValues, getRivalPetLevel, getScaledPetCombatStats } from './pets';
import { Brute, PetId } from './types';

test('niveaux laissés passer : tous comptés, tous rattrapables, sans perdre d’expérience', () => {
  const hero = createStarterBrute('Skippeur', 77, 'gladiateur');
  const extra = 3;
  hero.xp = [1, 2, 3, 4].reduce((sum, lv) => sum + getXpForNextLevel(lv), 0) + extra;
  assert.equal(countPendingLevelUps(hero), 4);
  assert.equal(countPendingLevelUps(hero, 3), 2, 'sans compte, on s’arrête au palier invité');

  let current: Brute = hero;
  const before = Object.values(hero.stats).reduce((a, b) => a + b, 0);
  let taken = 0;
  while (countPendingLevelUps(current) > 0) {
    current = applyLevelUpChoice(current, generateLevelUpChoices(current)[0]);
    taken++;
  }
  assert.equal(taken, 4);
  assert.equal(current.level, 5);
  assert.equal(current.xp, extra);
  assert.ok(Object.values(current.stats).reduce((a, b) => a + b, 0) > before + 30, 'chaque niveau a donné ses caractéristiques');
});

test('classement : un adversaire vaut les points de son niveau, pas ceux du joueur', () => {
  // toutes les doublures portent leurs points dès leur création (tableau de l'arène, duel rapide, revanche)
  // plus ou moins selon le soin mis à leur équipement, et un peu de hasard ; en moyenne, ceux de leur niveau
  for (const level of [3, 20, 45, 70]) {
    let ecart = 0;
    for (let t = 0; t < 20; t++) {
      for (const bot of generateArenaOpponents(level, t)) {
        assert.ok(bot.elo !== undefined);
        const e = bot.elo - getExpectedEloForLevel(bot.level);
        assert.ok(e >= -125 - 40 && e <= 105 + 40, `niveau ${bot.level} : ${e}`);
        ecart += e / 120;
      }
    }
    assert.ok(Math.abs(ecart) < 20, `niveau ${level} : ${ecart.toFixed(1)} points en moyenne`);
  }
  assert.equal(getBotElo(20, 7), getBotElo(20, 7));
  for (let lv = 2; lv <= 75; lv++) assert.ok(getExpectedEloForLevel(lv) >= getExpectedEloForLevel(lv - 1));

  // battre des adversaires de son niveau ne rapporte presque plus rien quand on est très au-dessus d'eux
  assert.ok(computeEloDelta(1750, getBotElo(18), true, 18) <= 1);
  assert.ok(computeEloDelta(1750, getBotElo(18), false, 18) <= -18);
  assert.ok(computeEloDelta(1150, getBotElo(18), true, 18) >= 8);
  // un vrai joueur aux points gonflés ne sert pas de tremplin
  assert.equal(computeEloDelta(1500, 4500, true, 20), computeEloDelta(1500, 3000, true, 20));
});

test('classement : Diamant se mérite sur des centaines de combats', () => {
  let seed = 99;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  // 80 % de victoires contre des adversaires de son niveau, un niveau tous les 10 combats
  let elo = 1000;
  let diamantAt = 0;
  for (let fight = 1; fight <= 900 && !diamantAt; fight++) {
    const level = Math.min(75, 1 + Math.floor(fight / 10));
    elo += computeEloDelta(elo, getBotElo(level, Math.floor(rnd() * 1e6)), rnd() < 0.8, level);
    if (getLadderTier(elo).id === 'diamant') diamantAt = fight;
  }
  assert.ok(diamantAt === 0 || diamantAt >= 300, `Diamant atteint en ${diamantAt} combats`);
});

test('classement : les anciens points sont refaits sur le niveau et le bilan, sans jamais en donner', () => {
  const yopo = { elo: 1820, level: 18, wins: 110, losses: 12 };
  const refait = recalibrateElo(yopo);
  assert.ok(refait < 1500 && refait > getExpectedEloForLevel(18));
  assert.equal(recalibrateElo({ elo: 940, level: 9, wins: 12, losses: 9 }) <= 940, true);
  assert.equal(recalibrateElo({ elo: 1000, level: 1, wins: 0, losses: 0 }), 1000);
  assert.equal(readOnlineElo({ ...yopo, eloRev: 2 }), 1820, 'une copie au calcul actuel n’est pas touchée');
  assert.equal(readOnlineElo(yopo), refait);
});

/** Combat automatique complet entre deux doublures, familier imposé à droite. */
function fightWithPet(level: number, pet: PetId, n: number) {
  const a = { ...generateRivalBrute('Gauche' + n, level, n), pets: [] as PetId[], petLevels: undefined };
  const b = { ...generateRivalBrute('Droite' + n, level, n + 50), pets: [pet], petLevels: { [pet]: getRivalPetLevel(level) } };
  const s = new CombatSession(a, b, 'colosseum', 4000 + n);
  s.runToCompletion();
  return s;
}

test('le familier d’un adversaire attaque, à tous les niveaux', () => {
  for (const level of [6, 20, 60]) {
    for (const pet of ['chien', 'loup', 'ours'] as PetId[]) {
      let silent = 0;
      let bites = 0;
      for (let n = 0; n < 40; n++) {
        const s = fightWithPet(level, pet, n);
        const own = s.events.filter((e) => e.type === 'pet_attack' && e.actor === 'right').length;
        bites += own;
        if (own === 0) silent++;
      }
      assert.ok(silent <= 5, `${pet} niveau ${level} : ${silent} combats sur 40 sans attaque`);
      assert.ok(bites / 40 >= 1.2 && bites / 40 <= 6, `${pet} niveau ${level} : ${(bites / 40).toFixed(1)} attaques par combat`);
    }
  }
  const rivals = Array.from({ length: 30 }, (_, i) => generateRivalBrute('Maitre' + i, 42, i)).filter((r) => r.pets.length > 0);
  assert.ok(rivals.length > 5);
  assert.ok(rivals.every((r) => (r.petLevels?.[r.pets[0]] ?? 0) === getRivalPetLevel(42)), 'leur familier est entraîné');
});

test('entraîner un familier change ses chiffres, son rôle et son allure', () => {
  const young = getScaledPetCombatStats('ours', 1, 30);
  const alpha = getScaledPetCombatStats('ours', 10, 30);
  assert.ok(alpha.hp > young.hp * 1.6 && alpha.minDmg > young.minDmg * 1.3 && alpha.speed > young.speed);
  assert.ok(alpha.isAlpha && alpha.doubleBiteChance > 0);
  assert.ok(getPetTraitValues('ours', 6).guard > getPetTraitValues('ours', 5).guard);
  assert.ok(getPetTraitValues('chien', 6).posture > getPetTraitValues('chien', 1).posture);
  assert.ok(getPetTraitValues('loup', 6).bleed > getPetTraitValues('loup', 1).bleed);
  assert.deepEqual([1, 3, 6, 10].map(getPetStage), [0, 1, 2, 3]);
});
