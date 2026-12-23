import assert from 'node:assert/strict';
import test from 'node:test';
import { canFightOpponent, recordOpponentWin } from './antiFarm';
import { createBossBrute, createStarterBrute, generateArenaOpponents, generateRivalBrute, getBoardSeed } from './bruteGenerator';
import { BOSSES } from './catalog';
import { bruteToOnlineRecord, pickRealRivals, snapshotToBrute } from './pvpService';
import { getRematchPlayerId, opponentRef, rebuildOpponent } from './rematch';
import { isWomanName, RIVAL_FULL_NAMES, RIVAL_NAMES } from './rivalNames';
import { Brute, FightRecord } from './types';

/** Un joueur qui a déjà livré `fights` combats. */
const veteran = (fights: number, level = 10, id = 'brute_moi'): Brute => ({
  ...createStarterBrute('Testeur', 7, 'gladiateur'),
  id,
  level,
  wins: Math.ceil(fights / 2),
  losses: Math.floor(fights / 2),
});
const board = (p: Brute, nonce = 0, recent: string[] = []) => generateArenaOpponents(p.level, nonce, getBoardSeed(p), recent);
const names = (list: { name: string }[]) => list.map((x) => x.name);

test('noms des bots : nombreux, courts, sans doublon ni nom de champion', () => {
  const all = [...RIVAL_NAMES, ...RIVAL_FULL_NAMES];
  assert.ok(RIVAL_NAMES.length >= 300 && RIVAL_FULL_NAMES.length >= 600, `${RIVAL_NAMES.length} + ${RIVAL_FULL_NAMES.length}`);
  assert.equal(new Set(all.map((n) => n.toLowerCase())).size, all.length);
  assert.deepEqual(all.filter((n) => Array.from(n).length > 12 || Array.from(n).length < 3), []);
  const champions = new Set(BOSSES.map((b) => b.name.split(/[ ,]/)[0].toLowerCase()));
  assert.deepEqual(all.filter((n) => /brute\b/i.test(n) || champions.has(n.toLowerCase())), []);
});

test('Arène : d’autres bots après chaque combat, les mêmes tant qu’on ne combat pas', () => {
  for (const level of [1, 12, 40]) {
    const seen = new Set<string>();
    const recent: string[] = [];
    for (let fights = 0; fights < 40; fights++) {
      const me = veteran(fights, level);
      const bots = board(me, 0, recent);
      assert.equal(new Set(names(bots)).size, 6);
      assert.deepEqual(names(bots).filter((n) => recent.includes(n)), [], 'un adversaire récent est revenu');
      assert.deepEqual(names(board(me, 0, recent)), names(bots), 'le tableau change sans combat');
      bots.forEach((b) => seen.add(b.id));
      recent.unshift(bots[fights % 6].name);
      recent.length = Math.min(recent.length, 30);
    }
    assert.equal(seen.size, 240, `niveau ${level} : ${seen.size} bots différents en 40 combats`);
  }
  const me = veteran(3);
  assert.notDeepEqual(names(board(me)), names(board(me, 1)), '« Actualiser » ne change rien');
  assert.notDeepEqual(names(board(me)), names(board(veteran(3, 10, 'brute_autre'))), 'deux joueurs voient les mêmes bots');
});

test('Arène : visages, voies, armes et familiers varient vraiment', () => {
  const bots = Array.from({ length: 30 }, (_, f) => board(veteran(f, 20))).flat();
  const count = (of: (b: Brute) => unknown) => new Set(bots.map((b) => JSON.stringify(of(b)))).size;
  assert.ok(count((b) => [b.appearance.hairStyle, b.appearance.hairColor, b.appearance.skinColor, b.appearance.beardStyle]) > 140, 'visages');
  assert.equal(count((b) => [b.originId, b.build]), 20, 'les vingt voies');
  assert.ok(count((b) => b.weapons[0]) > 25, 'armes en main');
  assert.ok(count((b) => b.pets) >= 3, 'familiers');
  assert.deepEqual(bots.filter((b) => isWomanName(b.name) && b.appearance.beardStyle !== 'none').map((b) => b.name), []);
});

test('deux victoires ferment ce bot-là, pas un autre qui porte le même nom', () => {
  let me = veteran(0, 5);
  const titus = generateRivalBrute('Titus', 5, 1);
  me = recordOpponentWin(recordOpponentWin(me, titus), titus);
  assert.equal(canFightOpponent(me, titus), false);
  assert.equal(canFightOpponent(me, generateRivalBrute('Titus', 5, 2)), true);
});

test('vrais joueurs : tous proposés quand ils sont peu, variés quand ils sont nombreux', () => {
  const players = Array.from({ length: 24 }, (_, i) =>
    bruteToOnlineRecord({ ...veteran(30, 9 + (i % 4), `brute_j${i}`), name: `Joueur${i}`, elo: 1000 + i * 12 }, `uid${i}`)
  );
  const few = pickRealRivals(players.slice(0, 5), veteran(4), 0, ['Joueur1', 'Joueur2']);
  assert.deepEqual(names(few).sort(), names(players.slice(0, 5)).sort());

  const seen = new Set<string>();
  const recent: string[] = [];
  let backTooSoon = 0;
  for (let fights = 0; fights < 24; fights++) {
    const me = { ...veteran(fights), elo: 1100 };
    const six = names(pickRealRivals(players, me, 0, recent));
    assert.equal(six.length, 6);
    assert.deepEqual(names(pickRealRivals(players, me, 0, recent)), six, 'la liste change sans combat');
    six.forEach((n) => seen.add(n));
    backTooSoon += six.filter((n) => recent.slice(0, 3).includes(n)).length;
    recent.unshift(six[0]);
  }
  assert.ok(seen.size >= 18, `${seen.size} joueurs différents sur 24`);
  assert.equal(backTooSoon, 0, 'un des trois derniers adversaires est reproposé');
  const me = { ...veteran(2), elo: 1100 };
  assert.notDeepEqual(names(pickRealRivals(players, me, 0)), names(pickRealRivals(players, me, 1)));
});

test('revanche : le Journal retrouve l’adversaire qu’on a vraiment affronté', () => {
  const record = (opp: Brute): FightRecord =>
    JSON.parse(
      JSON.stringify({
        ...{ id: 'f', timestamp: 0, arenaId: 'colosseum', won: true, damageDealt: 0, crits: 0, xpEarned: 0, goldEarned: 0 },
        opponentName: opp.name,
        opponentLevel: opp.level,
        opponentAppearance: opp.appearance,
        wasBoss: Boolean(opp.bossId),
        ...opponentRef(opp),
      })
    );
  const me = veteran(8, 22);
  for (const bot of board(me)) {
    const rec = record(bot);
    assert.equal(getRematchPlayerId(rec), null);
    assert.deepEqual(rebuildOpponent(rec, me).opponent, bot);
  }
  // deux victoires sur l'Arène ferment aussi la revanche
  const bot = board(me)[2];
  const twice = recordOpponentWin(recordOpponentWin(me, bot), bot);
  assert.equal(canFightOpponent(twice, rebuildOpponent(record(bot), twice).opponent), false);

  const player = snapshotToBrute(bruteToOnlineRecord({ ...veteran(9, 21, 'brute_yopo'), name: 'Yopo' }, 'uid'));
  assert.equal(getRematchPlayerId(record(player)), 'brute_yopo');

  const boss = createBossBrute(BOSSES[2]);
  assert.deepEqual(rebuildOpponent(record(boss), me), { opponent: boss, arenaId: BOSSES[2].arenaId });
  const again = rebuildOpponent(record(boss), { ...me, defeatedBosses: [BOSSES[2].id] }).opponent;
  assert.equal(again.bossId, BOSSES[2].id);
  assert.equal(again.bossHeroic, true);
  assert.equal(rebuildOpponent(record(again), me).opponent.bossId, BOSSES[2].id);

  // un duel d'avant, sans ces renseignements : un bot de ce nom et de ce niveau
  const { opponentId: _, opponentClassId: __, opponentBot: ___, ...old } = record(bot);
  assert.equal(getRematchPlayerId(old), null);
  assert.deepEqual([rebuildOpponent(old, me).opponent.name, rebuildOpponent(old, me).opponent.level], [bot.name, bot.level]);
});
