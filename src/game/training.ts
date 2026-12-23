import { COMBAT_CLASSES, getBruteCombatClass } from './balance';
import { createStarterBrute, getXpForNextLevel } from './bruteGenerator';
import { SKILLS } from './catalog';
import { CombatSession } from './combatEngine';
import { RESOURCE_META, resourceKindOf, SPELL_SPECS } from './spells';
import { Brute, CombatEvent, ConsumableId, EnemyIntent, ManualAction } from './types';

/**
 * Le combat guidé, joué juste après la création : six gestes, un seul bouton allumé à la fois.
 * Il tourne avec le vrai moteur ; seuls l'ordre des tours, le hasard et les points de vie sont écrits d'avance,
 * pour que chaque classe vive la même leçon et finisse par un K.O.
 */

export type LessonId = 'attack' | 'heavy' | 'parry' | 'guard' | 'spell' | 'class_special';

export interface Lesson {
  id: LessonId;
  title: string;
  text: string;
}

/** Les étapes, dans l'ordre où elles se jouent. */
export const LESSON_ORDER: readonly LessonId[] = ['attack', 'heavy', 'parry', 'guard', 'spell', 'class_special'];

/** Ce que le joueur fait à chacun de ses tours (la parade, elle, se joue pendant le tour adverse). */
const MOVES: readonly Exclude<LessonId, 'parry'>[] = ['attack', 'heavy', 'guard', 'spell', 'class_special'];

const GUARD: EnemyIntent = { kind: 'guard', label: 'Garde', detail: 'Il va lever sa garde.' };
const STRIKE: EnemyIntent = { kind: 'strike', label: 'Frappe', detail: 'Un coup simple : la Garde le bloque.' };

/** Le premier sort (ou la première technique) de la classe, celui que montre la leçon. */
export function firstSpell(player: Brute): { name: string; cost: number; word: 'sort' | 'technique' } {
  const trainee = asTrainee(player);
  const id = trainee.equippedSpells?.[0] ?? trainee.skills[0];
  const mana = resourceKindOf(getBruteCombatClass(player).id) === 'mana';
  return { name: SKILLS[id].name, cost: SPELL_SPECS[id]?.cost ?? 0, word: mana ? 'sort' : 'technique' };
}

export function getLesson(id: LessonId, player: Brute): Lesson {
  switch (id) {
    case 'attack':
      return { id, title: 'À vous de jouer', text: 'Chacun joue à son tour. Touchez Attaque pour frapper.' };
    case 'heavy':
      return { id, title: 'Il lève sa garde', text: 'Elle arrête la plupart des coups simples. Brise-Garde passe au travers et frappe plus fort.' };
    case 'parry':
      return { id, title: 'Il attaque : parez !', text: 'Touchez le bouton jaune. Dans un vrai combat, vous n’aurez qu’un instant.' };
    case 'guard':
      return { id, title: 'Son prochain coup est annoncé', text: 'En haut à droite : une Frappe. Levez votre Garde pour la bloquer et riposter.' };
    case 'spell': {
      const { name, cost, word } = firstSpell(player);
      const mana = word === 'sort';
      return {
        id,
        title: mana ? 'Lancez votre sort' : 'Lancez votre technique',
        text: `${name} coûte ${cost} ${mana ? 'de Mana' : 'd’Énergie'} et frappe plus fort. ${mana ? 'Le Mana' : 'L’Énergie'} remonte à chaque tour.`,
      };
    }
    case 'class_special':
      return { id, title: 'Votre coup spécial est prêt', text: `Vos coups l’ont chargé. Touchez ${COMBAT_CLASSES[getBruteCombatClass(player).id].specialName} pour en finir.` };
  }
}

/** Le partenaire : un gladiateur débutant, toujours le même. */
export function createTrainingPartner(): Brute {
  const base = createStarterBrute('Bastien', 7301, 'gladiateur');
  return {
    ...base,
    id: 'partenaire_entrainement',
    appearance: {
      ...base.appearance,
      skinColor: '#CE8F62',
      hairStyle: 'bald',
      hairColor: '#5B321C',
      beardStyle: 'full_beard',
      warPaint: 'none',
      accessory: 'none',
      primaryColor: '#2E7D4F',
      secondaryColor: '#E6B85C',
      build: 'heavy',
    },
  };
}

/** Le joueur s'entraîne avec l'équipement de départ de sa classe, même s'il rejoue la leçon à haut niveau. */
export function asTrainee(player: Brute): Brute {
  const classId = getBruteCombatClass(player).id;
  return { ...createStarterBrute(player.name, player.seed, classId), id: player.id, appearance: player.appearance, build: player.build };
}

export class TrainingSession extends CombatSession {
  /** gestes déjà faits par le joueur */
  public step = 0;
  public parried = false;
  private turns = 0;
  /** ce qu'il doit lui rester, au plus, quand part le coup spécial */
  private readonly lastHp: number;

  constructor(player: Brute, foe = foeHealth(player)) {
    super(asTrainee(player), createTrainingPartner(), 'colosseum', 1);
    // Tirage toujours au milieu : pas d'esquive ni de critique au hasard, mais une garde levée bloque et contre.
    this.rng = () => 0.5;
    this.rightIntent = GUARD;
    this.right.stance = 'balanced';
    this.right.maxHp = this.right.hp = foe.hp;
    this.lastHp = foe.last;
    this.right.maxPosture = this.right.posture = 9999;
    this.parryable = false;
    this.waitsForParry = true;
  }

  /** Le seul geste possible maintenant, ou null une fois la leçon finie. */
  public get move(): Exclude<LessonId, 'parry'> | null {
    return MOVES[this.step] ?? null;
  }

  protected override plan(): EnemyIntent {
    return STRIKE;
  }

  protected override maybeSpawnArenaRelic(): void {}

  protected override pickNextActor(): { actorSide: 'left' | 'right'; actorIsPet: boolean } {
    const actorSide = this.turns++ % 2 === 0 ? 'left' : 'right';
    // personne ne perd son tour, et seul le premier coup adverse se pare
    for (const f of [this.left, this.right]) f.stunnedTurns = f.nettedTurns = f.silencedTurns = 0;
    this.parryable = !this.parried && this.move === 'guard';
    return { actorSide, actorIsPet: false };
  }

  public override getAvailableManualActions(): ManualAction[] {
    return super
      .getAvailableManualActions()
      .filter((a) => (MOVES as readonly string[]).includes(a.kind))
      .sort((a, b) => (MOVES as readonly string[]).indexOf(a.kind) - (MOVES as readonly string[]).indexOf(b.kind))
      .map((a) => ({ ...a, disabled: this.finished || a.kind !== this.move }));
  }

  public override executeManualAction(action: Pick<ManualAction, 'kind' | 'skillId' | 'weaponId'>): CombatEvent[] {
    if (!this.awaitingPlayerInput || action.kind !== this.move) return [];
    this.step++;
    // Même si la parade a été manquée, le coup spécial met K.O. : on ne reste jamais bloqué dans la leçon.
    if (action.kind === 'class_special') this.right.hp = Math.min(this.right.hp, this.lastHp);
    return super.executeManualAction(action);
  }

  public override registerPlayerPerfectParry(ev: CombatEvent): CombatEvent[] {
    this.parried = true;
    return super.registerPlayerPerfectParry(ev);
  }

  /* Rien d'autre que le geste demandé : ni Furie, ni potion, ni posture. */
  public override canPlayerExecute(): boolean {
    return false;
  }
  public override triggerPlayerFurie(): CombatEvent[] {
    return [];
  }
  public override usePlayerConsumable(_id: ConsumableId): CombatEvent[] {
    return [];
  }
  public override setConduct(): void {}
}

/** Joue toute la leçon d'un coup ; renvoie les PV du partenaire juste avant le coup spécial, puis juste après. */
export function rehearse(session: TrainingSession): { before: number; after: number; events: CombatEvent[] } {
  const events: CombatEvent[] = [];
  let before = session.right.hp;
  for (let i = 0; i < 40 && !session.finished && session.move; i++) {
    if (session.awaitingPlayerInput) {
      const move = session.move;
      if (move === 'class_special') before = session.right.hp;
      const action = session.getAvailableManualActions().find((a) => a.kind === move);
      if (!action) break;
      events.push(...session.executeManualAction(action));
      continue;
    }
    const played = session.advanceOrStep(true);
    events.push(...played);
    const hit = session.parryable ? played.find((e) => e.actor === 'right' && e.target === 'left' && e.type === 'attack') : undefined;
    if (hit) events.push(...session.registerPlayerPerfectParry(hit));
  }
  return { before, after: session.right.hp, events };
}

/** Les PV du partenaire : ce que retirent les premiers gestes, plus de quoi tomber sur le coup spécial, et pas avant. */
function foeHealth(player: Brute): { hp: number; last: number } {
  let hp = 400;
  let last = Infinity;
  for (let i = 0; i < 4; i++) {
    const { before, after } = rehearse(new TrainingSession(player, { hp, last: Infinity }));
    if (after === 0) break;
    last = Math.round((before - after) * 0.85);
    hp = hp - before + last;
  }
  return { hp, last };
}

/** Ce que rapporte la leçon : de quoi passer le premier niveau, et l'or d'une victoire. */
export function trainingReward(player: Brute): { xp: number; gold: number } {
  return { xp: Math.max(0, getXpForNextLevel(player.level) - player.xp), gold: 24 };
}

/* ---------- les trois premiers vrais combats ---------- */

export interface TipContext {
  firstTurn: boolean;
  /** vie du joueur, en pour cent */
  hpPct: number;
  /** une potion de soin est en poche et peut se boire maintenant */
  canHeal: boolean;
  actions: readonly ManualAction[];
  foeGuarding: boolean;
  intent: EnemyIntent;
}

/**
 * Un seul conseil par tour, le plus utile maintenant : `move` est le geste conseillé.
 * L'ordre a été mesuré : aux niveaux 1 à 3, suivre ces conseils fait bien plus souvent gagner que de toujours attaquer.
 */
export function fightTip(c: TipContext): { text: string; move: ManualAction['kind'] } {
  const ready = (kind: ManualAction['kind']) => c.actions.some((a) => a.kind === kind && !a.disabled);
  const spell = c.actions.find((a) => a.kind === 'spell' && !a.disabled && a.skillId && SPELL_SPECS[a.skillId]?.dmg);
  if (c.firstTurn) {
    return { text: 'Choisissez une action, ou « Auto » pour qu’il se batte seul.', move: spell ? 'spell' : 'attack' };
  }
  if (c.canHeal && c.hpPct <= 45) return { text: 'Une potion de soin se boit sans perdre votre tour.', move: 'use_item' };
  if (ready('class_special')) return { text: 'Votre coup spécial est prêt : lancez-le.', move: 'class_special' };
  if (c.foeGuarding && ready('heavy')) return { text: 'Il est en garde : Brise-Garde passe au travers.', move: 'heavy' };
  if (c.intent.kind === 'heavy' && ready('feint')) return { text: 'La Garde n’arrête pas son gros coup : tentez la Feinte.', move: 'feint' };
  if (spell) return { text: `Vous pouvez payer ${SKILLS[spell.skillId!].name} : plus fort qu’une Attaque.`, move: 'spell' };
  if (c.intent.label === 'Frappe') return { text: 'Il prépare une Frappe : la Garde peut la bloquer et riposter.', move: 'guard' };
  if (c.intent.kind === 'guard') return { text: 'Il va lever sa garde : frappez avant.', move: 'attack' };
  return { text: 'Attaquez : vos coups chargent votre coup spécial.', move: 'attack' };
}
