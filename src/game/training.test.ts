import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMBAT_CLASSES } from './balance';
import { createStarterBrute, getXpForNextLevel } from './bruteGenerator';
import { getClassBuilds } from './builds';
import { CombatSession } from './combatEngine';
import { fightTip, getLesson, LESSON_ORDER, rehearse, TipContext, TrainingSession, trainingReward } from './training';
import { Brute, BuildClassId, ManualAction } from './types';

const CLASSES = Object.keys(COMBAT_CLASSES) as BuildClassId[];
const heroes: { label: string; brute: Brute }[] = CLASSES.flatMap((classId) =>
  getClassBuilds(classId).map((b, i) => ({ label: `${classId}/${b.id}`, brute: { ...createStarterBrute('Testeur', 1000 + i * 77, classId), build: b.id } }))
);

test('la leçon se déroule pareil pour les vingt voies, et finit par un K.O. au coup spécial', () => {
  assert.equal(heroes.length, 20);
  for (const { label, brute } of heroes) {
    const s = new TrainingSession(brute);
    const start = s.right.hp;
    const { before, after, events } = rehearse(s);
    const mine = events.filter((e) => e.actor === 'left' && !e.isCounter && e.type !== 'ko');
    const his = events.filter((e) => e.actor === 'right' && !e.isCounter);

    assert.ok(mine[0].damage > 0 && !mine[0].isDodged && !mine[0].isBlocked, `${label} : le premier coup touche`);
    assert.equal(his[0].type, 'guard', `${label} : il répond en levant sa garde`);
    assert.ok(events.some((e) => e.actor === 'left' && e.isGuardShatter), `${label} : Brise-Garde casse la garde`);
    assert.ok(events.some((e) => e.actor === 'right' && e.isPerfectParry), `${label} : son attaque se pare`);
    assert.ok(events.some((e) => e.actor === 'left' && e.type === 'guard'), `${label} : la garde se lève`);
    assert.ok(his.some((e) => e.type === 'attack' && e.isBlocked && !e.isPerfectParry), `${label} : la garde bloque sa Frappe`);
    assert.ok(events.some((e) => e.actor === 'left' && e.isCounter && !e.isDodged), `${label} : et la riposte part`);

    const cast = mine.findIndex((e) => e.type === 'guard');
    assert.ok(mine.slice(cast + 1, -1).some((e) => e.damage > mine[0].damage), `${label} : sa technique frappe plus fort que l’Attaque`);

    assert.ok(before >= start * 0.08 && before <= start * 0.3, `${label} : il lui reste ${before} PV sur ${start} avant le coup spécial`);
    assert.equal(after, 0, `${label} : le coup spécial le met K.O.`);
    assert.equal(s.winner, 'left', `${label} : le joueur gagne`);
    assert.ok(s.left.hp > s.left.maxHp * 0.8, `${label} : il finit en forme (${s.left.hp} / ${s.left.maxHp})`);
  }
});

test('un seul geste est possible à chaque étape, et rien d’autre ne fait avancer le combat', () => {
  const s = new TrainingSession(createStarterBrute('Testeur', 5, 'archer'));
  assert.deepEqual(s.advanceOrStep(true), []);
  assert.ok(s.awaitingPlayerInput, 'le joueur commence');
  assert.deepEqual(s.getAvailableManualActions().filter((a) => !a.disabled).map((a) => a.kind), ['attack']);
  assert.deepEqual(s.executeManualAction({ kind: 'feint' }), []);
  assert.deepEqual(s.triggerPlayerFurie(), []);
  assert.deepEqual(s.usePlayerConsumable('potion_soin'), []);
  assert.ok(s.awaitingPlayerInput, 'toujours à lui');
  assert.ok(s.executeManualAction({ kind: 'attack' }).length > 0);
  assert.equal(s.move, 'heavy');
});

test('même sans parer, la leçon va au bout : le coup spécial met toujours K.O.', () => {
  for (const { label, brute } of heroes) {
    const s = new TrainingSession(brute);
    for (let i = 0; i < 40 && !s.finished && s.move; i++) {
      if (s.awaitingPlayerInput) s.executeManualAction(s.getAvailableManualActions().find((a) => !a.disabled)!);
      else s.advanceOrStep(true);
    }
    assert.ok(!s.parried && s.finished && s.winner === 'left', `${label} : ${s.right.hp} PV`);
  }
});

test('la charge du coup spécial est vraiment gagnée pendant la leçon', () => {
  for (const { label, brute } of heroes) {
    const s = new TrainingSession(brute);
    for (let i = 0; i < 30 && s.move !== 'class_special'; i++) {
      if (s.awaitingPlayerInput) s.executeManualAction(s.getAvailableManualActions().find((a) => !a.disabled)!);
      else {
        const hit = s.advanceOrStep(true).find((e) => e.actor === 'right' && e.type === 'attack');
        if (hit && s.parryable) s.registerPlayerPerfectParry(hit);
      }
    }
    assert.ok(s.left.classCharges >= s.left.combatClass.specialThreshold, `${label} : ${s.left.classCharges} charges`);
  }
});

test('la récompense vaut un niveau, et la leçon ne se joue jamais avec l’équipement d’un vétéran', () => {
  const fresh = createStarterBrute('Testeur', 9, 'assassin');
  assert.equal(fresh.xp + trainingReward(fresh).xp, getXpForNextLevel(1));
  const veteran: Brute = { ...fresh, level: 40, stats: { hp: 900, strength: 200, agility: 200, speed: 200, intelligence: 200 } };
  assert.equal(new TrainingSession(veteran).left.maxHp, new TrainingSession(fresh).left.maxHp);
  for (const id of LESSON_ORDER) {
    const l = getLesson(id, fresh);
    assert.ok(l.title.length <= 34 && l.text.length <= 105, `${id} : texte court (${l.title.length}, ${l.text.length})`);
  }
});

test('un seul conseil à la fois dans les premiers vrais combats, et jamais un geste impossible', () => {
  const act = (kind: ManualAction['kind'], disabled = false, skillId?: ManualAction['skillId']): ManualAction =>
    ({ id: kind, kind, label: kind, cooldownLeft: 0, disabled, accent: 'red', hotkey: '1', skillId }) as ManualAction;
  const base: TipContext = {
    firstTurn: false,
    hpPct: 90,
    canHeal: true,
    actions: [act('attack'), act('heavy'), act('guard'), act('feint'), act('spell', false, 'boule_feu'), act('class_special')],
    foeGuarding: false,
    intent: { kind: 'strike', label: 'Frappe', detail: '' },
  };
  const without = (...kinds: string[]) => base.actions.map((a) => (kinds.includes(a.kind) ? { ...a, disabled: true } : a));
  assert.match(fightTip({ ...base, firstTurn: true }).text, /Auto/);
  assert.equal(fightTip({ ...base, hpPct: 30 }).move, 'use_item');
  assert.equal(fightTip({ ...base, hpPct: 30, canHeal: false }).move, 'class_special');
  assert.equal(fightTip({ ...base, actions: without('class_special'), foeGuarding: true }).move, 'heavy');
  assert.equal(fightTip({ ...base, actions: without('class_special'), intent: { kind: 'heavy', label: 'Coup Lourd', detail: '' } }).move, 'feint');
  assert.match(fightTip({ ...base, actions: without('class_special') }).text, /Boule de Feu/);
  assert.equal(fightTip({ ...base, actions: without('class_special', 'spell') }).move, 'guard');
  assert.equal(fightTip({ ...base, actions: without('class_special', 'spell'), intent: { kind: 'strike', label: 'Feinte', detail: '' } }).move, 'attack');
});

test('suivre les conseils fait gagner bien plus souvent que de toujours attaquer', () => {
  const win = (brute: Brute, foe: Brute, seed: number, follow: boolean): boolean => {
    const s = new CombatSession(brute, foe, 'colosseum', seed);
    for (let i = 0; i < 400 && !s.finished; i++) {
      if (!s.awaitingPlayerInput) {
        s.advanceOrStep(true);
        continue;
      }
      const tip = () =>
        fightTip({
          firstTurn: false,
          hpPct: (s.left.hp / s.left.maxHp) * 100,
          canHeal: (s.playerConsumables.potion_soin ?? 0) > 0 && !s.itemUsedThisTurn,
          actions: s.getAvailableManualActions(),
          foeGuarding: s.right.guardActive,
          intent: s.rightIntent,
        });
      let move: ManualAction['kind'] = follow ? tip().move : 'attack';
      if (move === 'use_item') {
        s.usePlayerConsumable('potion_soin');
        move = tip().move;
      }
      const actions = s.getAvailableManualActions();
      s.executeManualAction(actions.find((a) => a.kind === move && !a.disabled) ?? actions[0]);
    }
    return s.winner === 'left';
  };
  let guided = 0;
  let naive = 0;
  let total = 0;
  heroes.forEach(({ brute }, i) => {
    for (let k = 0; k < 10; k++) {
      const foe = createStarterBrute('Rival', 40 + k * 13, CLASSES[(i + k) % CLASSES.length]);
      total++;
      if (win(brute, foe, 700 + i * 31 + k, true)) guided++;
      if (win(brute, foe, 700 + i * 31 + k, false)) naive++;
    }
  });
  assert.ok(guided / total > 0.7 && guided > naive * 2, `avec les conseils ${guided}, sans ${naive}, sur ${total}`);
});
