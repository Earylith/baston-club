import test from 'node:test';
import assert from 'node:assert/strict';
import { createStarterBrute, generateRivalBrute } from './bruteGenerator';
import { BUILD_LIST } from './builds';
import { buildFor, neighbours, QUIZ_KEYS, QUIZ_POINTS, Spread } from './buildQuiz';
import { WEAPONS } from './catalog';
import { CombatSession } from './combatEngine';
import { fightFilm, tellFight } from './fightStory';
import { COMBAT_CAPS, getClassToughness, getReferenceHp, getUsualHp, HP_STACK, settleHp } from './balance';
import { STANCES } from './stances';
import type { BuildClassId, CombatStance, SkillId } from './types';

const CLASS_IDS: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];

// Les tests lisent l'état interne du moteur (postures, garde, projets de l'adversaire).
type Inside = Record<string, any>;
type Hit = ReturnType<CombatSession['advanceOrStep']>[number];

/** Un duel arrêté au moment où le joueur doit choisir. */
function duel(cls: BuildClassId, seed: number, skills: SkillId[] = [], level = 1): Inside {
  const me = level > 1 ? generateRivalBrute('Moi', level, seed, cls) : createStarterBrute('Moi', 303, cls);
  me.stats.speed = Math.max(me.stats.speed, 35 + level);
  if (skills.length) {
    me.skills = skills;
    me.equippedSpells = skills;
  }
  const foe = level > 1 ? generateRivalBrute('Rival', level, seed + 1, 'berserker') : createStarterBrute('Rival', 99, 'berserker');
  foe.pets = [];
  me.pets = [];
  const s = new CombatSession(me, foe, 'colosseum', 7000 + seed * 17) as Inside;
  while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
  s.right.effectiveStats.agility = 0;
  s.right.guardActive = false;
  s.right.stance = 'balanced';
  return s;
}
const mean = (n: number, f: (k: number) => number) => Array.from({ length: n }, (_, k) => f(k)).reduce((a, b) => a + b, 0) / n;
const near = (value: number, target: number, margin: number, label: string) =>
  assert.ok(Math.abs(value - target) <= margin, `${label} : ${value.toFixed(3)} au lieu de ${target} ± ${margin}`);

test('postures : la même règle de 20 % pour les coups, les techniques, le spécial et la Furie, donnés et reçus', () => {
  const hit = (kind: 'attack' | 'spell' | 'class_special' | 'furie', mine: CombatStance, theirs: CombatStance) =>
    mean(60, (k) => {
      const s = duel('gladiateur', k, ['lance_imperiale'], 12);
      s.right.maxHp = s.right.hp = 100000;
      s.left.resource = 100;
      s.left.classCharges = 5;
      s.setPlayerStance(mine);
      s.right.stance = theirs;
      if (kind === 'furie') {
        s.left.rage = 100;
        return s.triggerPlayerFurie()[0].damage;
      }
      const act = kind === 'spell' ? { kind, skillId: 'lance_imperiale' as SkillId } : { kind };
      return s.executeManualAction(act).reduce((t: number, e: Hit) => t + (e.target === 'right' ? e.damage : 0), 0);
    });
  for (const kind of ['attack', 'spell', 'class_special', 'furie'] as const) {
    const plain = hit(kind, 'balanced', 'balanced');
    near(hit(kind, 'aggressive', 'balanced') / plain, STANCES.aggressive.dealt, 0.04, `${kind}, Offensive`);
    near(hit(kind, 'defensive', 'balanced') / plain, STANCES.defensive.dealt, 0.04, `${kind}, Défensive`);
    near(hit(kind, 'balanced', 'aggressive') / plain, STANCES.aggressive.taken, 0.04, `${kind}, sur une cible en Offensive`);
    near(hit(kind, 'balanced', 'defensive') / plain, STANCES.defensive.taken, 0.04, `${kind}, sur une cible en Défensive`);
  }
});

test('posture prise pour attaquer : elle tient encore quand l’adversaire répond', () => {
  const s = duel('berserker', 4);
  s.setPlayerStance('aggressive');
  s.executeManualAction({ kind: 'attack' });
  // se mettre à l'abri juste après le coup ne sert à rien : le choix vaut pour le prochain tour
  s.setPlayerStance('defensive');
  const held = (): CombatStance => s.left.stance;
  assert.equal(held(), 'aggressive');
  while (!s.awaitingPlayerInput && !s.finished) s.advanceOrStep(true);
  assert.ok(s.finished || held() === 'defensive', 'la posture choisie prend effet au tour suivant');
});

test('garde levée : elle retient la moitié d’une technique ou d’une Furie, sauf celles qui la traversent', () => {
  const cast = (id: SkillId, cls: BuildClassId, guard: boolean) =>
    mean(80, (k) => {
      const s = duel(cls, k, [id], 14);
      s.right.maxHp = s.right.hp = 100000;
      s.right.gearBonuses = { ...s.right.gearBonuses, hasShield: false };
      s.left.resource = 100;
      s.right.guardActive = guard;
      return s.executeManualAction({ kind: 'spell', skillId: id })[0].damage;
    });
  near(cast('lancer_hache', 'berserker', true) / cast('lancer_hache', 'berserker', false), 0.5, 0.05, 'technique ordinaire');
  const pierce = cast('lance_imperiale', 'gladiateur', true) / cast('lance_imperiale', 'gladiateur', false);
  assert.ok(pierce >= 0.95, `la Lance impériale traverse la garde (${pierce.toFixed(2)})`);

  const furie = (guard: boolean) =>
    mean(40, (k) => {
      const s = duel('berserker', k, [], 14);
      s.right.maxHp = s.right.hp = 100000;
      s.left.rage = 100;
      s.right.guardActive = guard;
      return s.triggerPlayerFurie()[0].damage;
    });
  near(furie(true) / furie(false), 0.5, 0.05, 'Furie');
});

test('feinte : elle fait gagner la moitié d’un tour', () => {
  const s = duel('assassin', 2);
  const before = s.left.initiative;
  s.executeManualAction({ kind: 'feint' });
  assert.ok(s.left.initiative >= before + 40, `${before} → ${s.left.initiative}`);
});

test('techniques, spécial et Furie : l’arme tenue compte, avec sa forge et ses affinités', () => {
  const blow = (tier: number, kind: 'spell' | 'class_special' | 'furie') =>
    mean(40, (k) => {
      const s = duel('assassin', k, ['lancer_dagues'], 30);
      const id = s.left.activeWeapon as string;
      s.left.brute.weaponUpgrades = { [id]: tier };
      s.right.maxHp = s.right.hp = 100000;
      s.left.resource = 100;
      s.left.classCharges = 5;
      if (kind === 'furie') {
        s.left.rage = 100;
        return s.triggerPlayerFurie()[0].damage;
      }
      const act = kind === 'spell' ? { kind, skillId: 'lancer_dagues' as SkillId } : { kind };
      return s.executeManualAction(act).reduce((t: number, e: Hit) => t + (e.target === 'right' ? e.damage : 0), 0);
    });
  for (const kind of ['spell', 'class_special', 'furie'] as const) {
    const top = COMBAT_CAPS.maxUpgradeTier;
    const gain = blow(top, kind) / blow(0, kind);
    assert.ok(gain > 1.04, `${kind} : une arme +${top} ne rapporte que ×${gain.toFixed(2)}`);
  }
});

test('Brûlure : elle retient la moitié des soins, d’où qu’ils viennent', () => {
  const healed = (burnTurns: number) => {
    const s = duel('gladiateur', 3);
    s.left.maxHp = 1000;
    s.left.hp = 100;
    s.left.burnTurns = burnTurns;
    s.mend(s.left, 400);
    return s.left.hp - 100;
  };
  assert.equal(healed(0), 400);
  assert.equal(healed(2), 200);
});

test('barrière de mana : tant qu’elle tient, la Posture ne baisse pas', () => {
  const s = duel('gladiateur', 5);
  const full = s.right.posture;
  s.right.manaShieldHp = 50;
  s.applyPostureDamage(s.right, 60, 'left');
  assert.equal(s.right.posture, full);
  s.right.manaShieldHp = 0;
  s.applyPostureDamage(s.right, 60, 'left');
  assert.equal(s.right.posture, full - 60);
});

test('Fureur Sanguinaire : elle rend d’autant plus que le Berserker est blessé', () => {
  const back = (share: number) =>
    mean(20, (k) => {
      const s = duel('berserker', k, [], 20);
      s.right.maxHp = s.right.hp = 100000;
      s.left.burnTurns = 0;
      s.left.hp = Math.round(s.left.maxHp * share);
      s.left.classCharges = 5;
      return (s.executeManualAction({ kind: 'class_special' }).find((e: { type: string }) => e.type === 'blood_whirl')?.heal ?? 0) / s.left.maxHp;
    });
  assert.ok(back(0.25) > 0.2, 'blessé, il récupère beaucoup');
  assert.ok(back(0.95) < 0.05, 'presque intact, il ne récupère presque rien');
});

test('durée des duels : une classe face à elle-même ne plie pas en trois tours et ne s’éternise pas', () => {
  for (const cls of CLASS_IDS) {
    const turns = mean(40, (k) => {
      const s = new CombatSession(generateRivalBrute(`A${k}`, 45, 400 + k, cls), generateRivalBrute(`B${k}`, 45, 900 + k, cls), 'colosseum', 60 + k);
      s.runToCompletion();
      return s.turn / 2;
    });
    assert.ok(turns > 5.5 && turns < 19, `${cls} : ${turns.toFixed(1)} tours par camp`);
  }
});

test('face-à-face : à moyens égaux, aucune classe n’en écrase une autre', () => {
  const N = 140;
  CLASS_IDS.forEach((a, i) =>
    CLASS_IDS.slice(i + 1).forEach((b) => {
      const wins = mean(N, (k) => {
        const flip = k % 2 === 1;
        const mine = generateRivalBrute(`A${k}`, 30, 400 + k, a), theirs = generateRivalBrute(`B${k}`, 30, 900 + k, b);
        const s = new CombatSession(flip ? theirs : mine, flip ? mine : theirs, 'colosseum', 60 + k);
        s.runToCompletion();
        return (s.winner === 'left') !== flip ? 1 : 0;
      });
      assert.ok(wins > 0.3 && wins < 0.7, `${a} contre ${b} : ${Math.round(100 * wins)} %`);
    })
  );
});

test('combattant autonome : il se couvre quand il va prendre cher, et passe à l’offensive quand il a l’avantage', () => {
  const seen: Record<CombatStance, number> = { balanced: 0, aggressive: 0, defensive: 0 };
  const labels = new Set<string>();
  for (let k = 0; k < 60; k++) {
    const a = generateRivalBrute(`A${k}`, 30, 40 + k);
    const b = generateRivalBrute(`B${k}`, 30, 400 + k);
    const s = new CombatSession(a, b, 'colosseum', 90 + k) as Inside;
    for (let i = 0; i < 400 && !s.finished; i++) {
      s.advanceOrStep(false);
      seen[s.right.stance as CombatStance]++;
      labels.add(s.rightIntent.label);
    }
    assert.ok(s.finished, 'le combat va au bout');
  }
  const all = seen.balanced + seen.aggressive + seen.defensive;
  assert.ok(seen.aggressive / all > 0.1, `Offensive ${((100 * seen.aggressive) / all).toFixed(0)} %`);
  assert.ok(seen.defensive / all > 0.1, `Défensive ${((100 * seen.defensive) / all).toFixed(0)} %`);
  assert.ok(labels.size >= 20, `il se sert de tout son répertoire (${labels.size} actions différentes)`);
});

test('en Auto, une posture imposée tient jusqu’à ce qu’on rende le choix au combattant', () => {
  const s = new CombatSession(generateRivalBrute('A', 20, 5), generateRivalBrute('B', 20, 6), 'colosseum', 11) as Inside;
  s.setPlayerStance('defensive');
  for (let i = 0; i < 12 && !s.finished; i++) {
    s.advanceOrStep(false);
    if (s.left.stance !== 'defensive') assert.ok(i < 3, 'elle prend effet dès son tour suivant');
  }
  assert.equal(s.playerConduct, 'defensive');
  s.setPlayerStance('ia');
  assert.equal(s.playerConduct, 'ia');
});

test('récit du combat : le titre et la phrase disent ce qui s’est passé', () => {
  const film = (...p: [number, number][]) => p.map(([left, right]) => ({ left, right }));
  const tale = (won: boolean, ...p: [number, number][]) => tellFight(film(...p), won, 'Valkor', 12);
  assert.equal(tale(true, [100, 100], [60, 50], [9, 0]).title, 'Victoire arrachée !');
  assert.equal(tale(true, [100, 100], [22, 64], [18, 0]).line, 'Vous étiez à 22 % de vos PV, Valkor à 64 %.');
  assert.equal(tale(true, [100, 100], [82, 0]).title, 'Victoire écrasante !');
  assert.equal(tale(true, [100, 100], [45, 0]).title, 'Victoire !');
  assert.equal(tale(false, [100, 100], [30, 40], [0, 8]).line, 'Il ne restait que 8 % de ses PV à Valkor.');
  assert.equal(tale(false, [100, 100], [64, 22], [0, 20]).title, 'La victoire vous échappe');
  assert.equal(tale(false, [100, 100], [0, 82]).title, 'Défaite nette');
  assert.equal(tale(false, [100, 100], [0, 45]).line, 'Valkor l’emporte en 12 tours et garde 45 % de ses PV.');

  const s = new CombatSession(generateRivalBrute('A', 20, 5), generateRivalBrute('B', 20, 6), 'colosseum', 11);
  s.runToCompletion();
  const { film: real, winner } = s.getSummary();
  assert.ok(real && real.length > 4, 'le film suit les échanges');
  assert.deepEqual(real![0], { left: 100, right: 100 });
  const end = real![real!.length - 1];
  assert.equal(winner === 'left' ? end.right : end.left, 0);
  assert.equal(fightFilm([], 10, 10).length, 1);
});

test('PV : au-delà de 120 % des PV habituels, un PV de plus compte pour moitié ; la résistance de classe ne se multiplie pas', () => {
  for (const cls of CLASS_IDS) {
    const usual = getUsualHp(cls, 60), line = usual * HP_STACK.from;
    assert.equal(settleHp(usual, cls, 60), usual);
    assert.ok(Math.abs(settleHp(line + 400, cls, 60) - (line + 200)) < 1e-6);
    const own = getClassToughness(cls, 60), tank = getClassToughness(cls, 60, usual * 1.5, 0.25);
    assert.ok(own <= 1 ? tank === own : tank < own && tank > 1, cls);
  }
});

test('états : leurs dégâts ne dépendent ni des PV de celui qui les pose, ni de ceux de sa cible', () => {
  const tick = (mine: number, theirs: number) => {
    const s = duel('assassin', 4, [], 30);
    s.left.maxHp = s.left.hp = mine;
    s.right.maxHp = s.right.hp = theirs;
    s.right.poisonTurns = 1;
    return s.applyDotTicks(s.right, s.left).reduce((t: number, e: Hit) => t + e.damage, 0);
  };
  const plain = tick(900, 900);
  assert.ok(plain > 0.01 * getReferenceHp(30));
  near(tick(2400, 900) / plain, 1, 0.08, 'PV de l’attaquant');
  near(tick(900, 2400) / plain, 1, 0.25, 'PV de la cible');
});

test('« Dix points, où les mettez-vous ? » : chacune des vingt voies peut sortir', () => {
  const reached = new Set<string>();
  const walk = (i: number, left: number, s: Partial<Spread>) => {
    if (i === QUIZ_KEYS.length - 1) {
      reached.add(buildFor({ ...s, [QUIZ_KEYS[i]]: left } as Spread).id);
      return;
    }
    for (let p = 0; p <= left; p++) walk(i + 1, left - p, { ...s, [QUIZ_KEYS[i]]: p });
  };
  walk(0, QUIZ_POINTS, {});
  assert.deepEqual(BUILD_LIST.filter((b) => !reached.has(b.id)).map((b) => b.name), []);
  const even = { hp: 2, strength: 2, agility: 2, speed: 2, intelligence: 2 };
  assert.equal(neighbours(even).length, 3);
  assert.ok(neighbours(even).every((n) => QUIZ_KEYS.reduce((t, k) => t + n.spread[k], 0) === QUIZ_POINTS));
  assert.ok(Object.keys(WEAPONS).length > 180);
});
