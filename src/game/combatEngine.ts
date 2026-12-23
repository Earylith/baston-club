import { BOSSES, CONSUMABLES, PETS, SKILLS, WEAPONS } from './catalog';
import {
  COMBAT_CAPS,
  CombatClassDef,
  computeFightRewards,
  DOT_TICK_RATIO,
  getClassPowerMult,
  getClassToughness,
  getReferenceHp,
  SPECIAL_ARMOR_SHARE,
  WEAPON_SHARE,
  getBruteCombatClass,
  getLevelPetScaleMult,
  getLevelWeaponMasteryMult,
  getSpellLevelGrowth,
  getWeaponQualityMult,
  MAX_LEVEL,
  BASE_POSTURE,
  BIG_HIT,
  BLOOD_HEAL_SHARE,
  BURN_HEAL_SHARE,
  BLOCKED_SHARE,
  NO_SHIELD_BONUS,
  FEINT_INITIATIVE,
  RAGE_GAIN_MULT,
  SPELL_SCHOOL_SCALE,
  SPELL_CLASS_SCALE,
  WEAPON_STUN_CHANCE,
} from './balance';
import {
  ARCANE_MELEE_MULT,
  ARCANE_SHOT_MULT,
  INTELLIGENCE,
  RESOURCE,
  RESOURCE_META,
  type SpellSpec,
  reservePower,
  SPELL_SPECS,
  resourceKindOf,
  spellHint,
} from './spells';
import {
  AggregatedGearBonuses,
  computeEffectiveStats,
  computeGearBonuses,
  createRng,
  getEquippedActiveSpells,
  getXpForNextLevel,
} from './bruteGenerator';
import {
  AttributeEffects,
  attributeEffects,
  BASE_CHANCE,
  HP_PER_POINT,
  scalingValue,
  techniqueValue,
  WeaponScaling,
  weaponScaling, share, shootsArrows,
} from './attributes';
import { PROPERTIES, PROPERTY_RULES, PropertyId, propertyValue } from './properties';
import { CHARGE_POINTS, DOJO_COUNTER, PASSIVE_POINTS } from './points';
import { Habits, HABITS, JUDGEMENT } from './habits';
import { ACTION_WEIGHT, Conduct, STANCE_MARGIN, STANCES } from './stances';
import { getPetLevel, getPetSpeed, getPetTraitValues, getScaledPetCombatStats } from './pets';
import { getWeaponMasteryBonuses } from './weaponMastery';
import { fightFilm } from './fightStory';
import { AggregatedSetBonuses, computeAggregatedSetBonuses } from './gearSets';
import { AggregatedTalentBonuses, computeTalentBonuses } from './talents';
import { AggregatedChampionSeals, computeChampionSealBonuses, getChampionProfile } from './champions';
import {
  ArenaId,
  ArenaRelic,
  ArenaRelicKind,
  Brute,
  BruteStats,
  CombatEvent,
  CombatStance,
  CombatSummary,
  ConsumableId,
  EnemyIntent,
  ManualAction,
  PetId,
  ResourceKind,
  Side,
  SkillId,
  StatusSnapshot,
  WeaponId,
} from './types';

/** Ce qu'un combattant qui décide seul lit du duel au moment de préparer son tour. */
interface Appraisal {
  /** ce que donnerait chacune de ses techniques, sur la même échelle que `blow` */
  spells: Partial<Record<SkillId, number>>;
  /** son coup d'arme moyen, qui sert d'unité ; puis ce qu'il enlève, en PV */
  blow: number;
  dealt: number;
  /** ce qu'un tour ordinaire de l'adversaire lui enlève, en PV ; puis ce que son prochain tour peut lui enlever */
  taken: number;
  threat: number;
  /** ses tours pour un tour d'en face */
  tempo: number;
  /** valeur de l'un de ses tours, puis d'un tour volé à l'adversaire, en coups d'arme */
  turn: number;
  stolen: number;
  /** tours qu'il lui reste sans doute à jouer avant la fin du combat : ce qui ne paie que plus tard vaut moins */
  horizon: number;
  /** chance que l'adversaire donne un simple coup d'arme : esquive et contre-attaque serviront */
  weaponShare: number;
  /** ce qu'une garde levée maintenant retiendrait sans doute, en PV */
  heldByGuard: number;
  /** dôme de l'Égide encore levé en face à son prochain tour */
  dome: boolean;
}
/** Valeur d'une action, en coups d'arme : ce qu'elle prend à l'adversaire, ce qu'elle épargne au combattant. */
interface Worth {
  give: number;
  save: number;
}

export interface FighterCombatState {
  side: Side;
  brute: Brute;
  combatClass: CombatClassDef;
  effectiveStats: BruteStats;
  gearBonuses: AggregatedGearBonuses;
  setBonuses: AggregatedSetBonuses;
  talentBonuses: AggregatedTalentBonuses;
  sealBonuses: AggregatedChampionSeals;
  /** Phase 2 Enragée du Champion (se déclenche une fois par duel dès <= 50 % PV) */
  bossPhase2Triggered: boolean;
  /** Dernière action choisie par l'IA (évite le spam de Garde/Feinte répétitif et frustrant) */
  lastAutoAction?: 'strike' | 'heavy' | 'guard' | 'feint' | 'spell';
  hp: number;
  maxHp: number;
  manaShieldHp: number;
  classCharges: number;
  classMaxCharges: number;
  hunterMarks: number;
  rage: number;
  posture: number;
  maxPosture: number;
  stance: CombatStance;
  activeWeapon: WeaponId | null;
  remainingWeapons: WeaponId[];
  equippedSpells: SkillId[];
  petId: PetId | null;
  petHp: number;
  petMaxHp: number;
  nettedTurns: number;
  stunnedTurns: number;
  /** Immunité temporaire après un étourdissement/piège pour éviter les chaînes de contrôle. */
  stunImmunityTurns: number;
  burnTurns: number;
  bleedTurns: number;
  poisonTurns: number;
  frostTurns: number;
  venomCoatTurns: number;
  guardActive: boolean;
  exposed: boolean;
  empowered: boolean;
  evadeBoost: boolean;
  vulnerable: boolean;
  /** Égide de fer : 65 % des dégâts bloqués jusqu'au prochain tour, garde incassable, contre assuré. */
  aegisActive: boolean;
  /** Tours du lanceur pendant lesquels le dôme de l’Égide tient encore. */
  aegisTurns: number;
  comboStreak: number;
  heavyCooldown: number;
  feintCooldown: number;
  spellCooldowns: Partial<Record<SkillId, number>>;
  usedSkills: Partial<Record<SkillId, boolean>>;
  /** Mana (arcaniste) ou Énergie (autres classes), de 0 à 100 : elle paie les sorts et les techniques. */
  resource: number;
  resourceKind: ResourceKind;
  /** Ressource rendue au début de chacun de ses tours. */
  resourceRegen: number;
  /** Ce que ses caractéristiques lui apportent à son niveau (voir attributes.ts). */
  attr: AttributeEffects;
  /** Élan : coups portés d'affilée sans esquive ni parade adverse, 5 au plus. */
  momentum: number;
  /** Prochain coup d'arme renforcé : après une esquive, une parade, un sort ou une technique. */
  afterDodge: boolean;
  afterBlock: boolean;
  afterSpell: boolean;
  /** Prochain sort renforcé : un coup d'arme vient de toucher (Résonance). */
  afterStrike: boolean;
  /** Regain déjà utilisé. */
  regainUsed: boolean;
  /** Tours à venir pendant lesquels il ne peut lancer ni technique ni spécial. */
  silencedTurns: number;
  /** Le silence le frappe pendant son tour en cours. */
  silencedNow: boolean;
  /** Marque posée par l'adversaire : tant qu'elle tient, il subit markBonus de dégâts en plus. */
  markedTurns: number;
  markBonus: number;
  /** Tours pendant lesquels aucun contrôle ne prend sur lui. */
  unstoppableTurns: number;
  secondWindUsed: boolean;
  initiative: number;
  petInitiative: number;
}

const RELIC_DEFS: Record<ArenaRelicKind, Omit<ArenaRelic, 'id'>> = {
  vitality: {
    kind: 'vitality',
    label: 'Fiole de Vitalité',
    sublabel: '+22 % PV, +25 Posture',
    color: '#34D399',
  },
  rage: {
    kind: 'rage',
    label: 'Orbe de Furie',
    sublabel: '+45 Furie',
    color: '#FB923C',
  },
  sharpen: {
    kind: 'sharpen',
    label: 'Lame Affûtée',
    sublabel: 'Prochain coup : +35 %',
    color: '#FACC15',
  },
};

/**
 * Écart relatif entre deux valeurs, borné entre -1 et 1. Un même écart en proportion
 * pèse autant au niveau 5 qu'au niveau 75 : sans cela, les écarts bruts de stats
 * grossissent avec le niveau et l'agilité finit par tout décider.
 */
export function relativeGap(a: number, b: number): number {
  return (a - b) / (Math.abs(a) + Math.abs(b) + 12);
}

/** La Furie coûte une jauge entière : elle doit peser bien plus qu'un coup lourd. */
export const FURIE_MULT = 1.12;
/** Un sort peut être critique : sa puissance de base est ramenée d'autant, pour la même force moyenne. */
export const SPELL_CRIT_NORM = 0.86;

/** Part de l'initiative des deux combattants que gagne la jauge d'un familier, selon sa rapidité. */
const PET_RHYTHM = { base: 0.08, perSpeed: 0.0108 };

export class CombatSession {
  public readonly left: FighterCombatState;
  public readonly right: FighterCombatState;
  public readonly arenaId: ArenaId;
  public turn = 0;
  public finished = false;
  public winner: Side | null = null;
  public awaitingPlayerInput = false;
  public events: CombatEvent[] = [];
  public rightIntent: EnemyIntent;
  /** Intention du joueur en mode Auto, tirée à la fin de son tour comme celle de l'adversaire. */
  private leftIntent: EnemyIntent | null = null;
  /** Qui choisit la posture de chaque camp : le combattant lui-même, tant que le joueur n'en impose pas une. */
  private conduct: Record<Side, Conduct> = { left: 'ia', right: 'ia' };
  public activeRelic: ArenaRelic | null = null;
  public playerConsumables: Partial<Record<ConsumableId, number>> = {};
  public consumedItems: Partial<Record<ConsumableId, number>> = {};
  public itemUsedThisTurn = false;

  protected rng: () => number;
  /** le coup adverse en cours peut être paré au bouton */
  public parryable = true;
  /** l'assaut adverse attend la parade du joueur (combat guidé) */
  public waitsForParry = false;
  private nextEventId = 1;
  private nextRelicId = 1;
  private nextRelicTurn = 4;
  private playerDamageDealt = 0;
  private opponentDamageDealt = 0;
  private playerCrits = 0;
  private playerDodges = 0;
  private playerDisarms = 0;
  private playerPerfectParries = 0;
  private playerPostureBreaks = 0;
  private playerMasteryXp = 0;

  constructor(playerBrute: Brute, opponentBrute: Brute, arenaId: ArenaId, seed: number) {
    this.arenaId = arenaId;
    this.rng = createRng(seed);
    this.left = this.initFighter('left', playerBrute);
    this.right = this.initFighter('right', opponentBrute);
    // Apply Panoply & Talent Hunter Mark openers onto opponent at duel start
    const leftStartMarks =
      this.left.setBonuses.startingHunterMarks + this.left.talentBonuses.startingHunterMarks;
    if (leftStartMarks > 0) {
      this.right.hunterMarks = Math.min(3, this.right.hunterMarks + leftStartMarks);
      if (this.left.combatClass.id === 'archer') {
        this.left.classCharges = Math.min(this.left.classMaxCharges, this.left.classCharges + leftStartMarks);
      }
    }
    const rightStartMarks =
      this.right.setBonuses.startingHunterMarks + this.right.talentBonuses.startingHunterMarks;
    if (rightStartMarks > 0) {
      this.left.hunterMarks = Math.min(3, this.left.hunterMarks + rightStartMarks);
      if (this.right.combatClass.id === 'archer') {
        this.right.classCharges = Math.min(this.right.classMaxCharges, this.right.classCharges + rightStartMarks);
      }
    }
    this.playerConsumables = { ...(playerBrute.consumables ?? {}) };
    this.rightIntent = this.plan('right');
  }

  /** La maîtrise du joueur monte à chaque coup porté, quelle que soit l'arme. */
  private recordPlayerMasteryXp(_weaponId: WeaponId | null, amount: number): void {
    if (amount <= 0) return;
    this.playerMasteryXp += Math.round(amount);
  }

  private initFighter(side: Side, brute: Brute): FighterCombatState {
    const combatClass = getBruteCombatClass(brute);
    const effectiveStats = computeEffectiveStats(brute);
    const gearBonuses = computeGearBonuses(brute);
    const setBonuses = computeAggregatedSetBonuses(brute);
    const talentBonuses = computeTalentBonuses(brute);
    const sealBonuses = computeChampionSealBonuses(brute);
    const petId = brute.pets.length > 0 ? brute.pets[0] : null;
    const petDef = petId ? PETS[petId] : null;
    const petCombat = petId
      ? getScaledPetCombatStats(petId, getPetLevel(brute, petId), brute.level, brute.skills.includes('maitre_betes'))
      : null;
    const scaledPetHp = petCombat ? petCombat.hp : 0;
    const startWeapon =
      brute.favoriteWeapon && brute.weapons.includes(brute.favoriteWeapon)
        ? brute.favoriteWeapon
        : null;
    const remaining = brute.weapons.filter((w) => w !== startWeapon);
    const maxPosture =
      BASE_POSTURE +
      gearBonuses.postureBonus +
      combatClass.postureBonus +
      (brute.skills.includes('mur_acier') ? 22 : 0);
    const baseStartingCharges =
      combatClass.id === 'arcaniste' || combatClass.id === 'assassin' || combatClass.id === 'gladiateur'
        ? 1
        : 0;
    const hasGuardianOrb = brute.skills.includes('orbe_gardien');
    const startingCharges = Math.min(
      combatClass.maxCharges,
      baseStartingCharges + (hasGuardianOrb ? 1 : 0) + setBonuses.startingClassCharges + talentBonuses.startingClassCharges
    );
    const totalManaShieldRatio = Math.min(
      0.3,
      Math.min(0.24, setBonuses.startingManaShieldRatio + talentBonuses.startingManaShieldRatio) + (hasGuardianOrb ? 0.1 : 0)
    );
    const resourceKind = resourceKindOf(combatClass.id);
    const attr = attributeEffects(effectiveStats, brute.level);
    const resourceRegen =
      RESOURCE[resourceKind].regen +
      RESOURCE[resourceKind].intRegen * attr.norm.intelligence +
      Math.min(RESOURCE.maxBonusRegen, gearBonuses.resourceRegen + (brute.skills.includes('esprit_vif') ? 4 : 0));
    const barrierRatio =
      totalManaShieldRatio + propertyValue('barriere', gearBonuses.props, startWeapon ? WEAPONS[startWeapon]?.props : null);
    const startingManaShieldHp =
      barrierRatio > 0
        ? Math.max(12, Math.round(effectiveStats.hp * barrierRatio * (1 + attr.healing)))
        : 0;

    return {
      side,
      brute,
      combatClass,
      effectiveStats,
      gearBonuses,
      setBonuses,
      talentBonuses,
      sealBonuses,
      bossPhase2Triggered: false,
      hp: effectiveStats.hp,
      maxHp: effectiveStats.hp,
      manaShieldHp: startingManaShieldHp,
      classCharges: startingCharges,
      classMaxCharges: combatClass.maxCharges,
      hunterMarks: 0,
      rage: Math.min(100, 20 + gearBonuses.startingRage),
      posture: maxPosture,
      maxPosture,
      stance: 'balanced',
      activeWeapon: startWeapon,
      remainingWeapons: remaining,
      equippedSpells: getEquippedActiveSpells(brute),
      petId,
      petHp: scaledPetHp,
      petMaxHp: scaledPetHp,
      nettedTurns: 0,
      stunnedTurns: 0,
      stunImmunityTurns: 0,
      burnTurns: 0,
      bleedTurns: 0,
      poisonTurns: 0,
      frostTurns: 0,
      venomCoatTurns: setBonuses.startingVenomTurns + talentBonuses.startingVenomTurns,
      guardActive: setBonuses.startingGuard || talentBonuses.startingGuard,
      exposed: false,
      empowered: false,
      evadeBoost: false,
      vulnerable: false,
      aegisActive: false,
      aegisTurns: 0,
      comboStreak: 0,
      heavyCooldown: 0,
      feintCooldown: 0,
      spellCooldowns: {},
      usedSkills: {},
      resource: RESOURCE[resourceKind].start,
      resourceKind,
      resourceRegen,
      attr,
      momentum: 0,
      afterDodge: false,
      afterBlock: false,
      afterSpell: false,
      afterStrike: false,
      regainUsed: false,
      silencedTurns: 0,
      silencedNow: false,
      markedTurns: 0,
      markBonus: 0,
      unstoppableTurns: 0,
      secondWindUsed: false,
      // Même base pour les deux côtés : l'initiative ne dépend que de la Rapidité et du hasard
      // (Frappe Vive donne de l'avance sur le premier tour).
      initiative:
        46 +
        Math.round(attr.opening) +
        Math.floor(this.rng() * 14) +
        (brute.skills.includes('frappe_eclair') ? 12 : 0),
      petInitiative: petCombat ? 25 + petCombat.speed * 2 : petDef ? 25 + petDef.speed * 2 : 0,
    };
  }

  /**
   * Posture imposée par le joueur, ou « ia » pour laisser son combattant décider. Pendant son tour elle s'applique
   * aussitôt ; sinon elle prend au début du suivant, pour qu'on ne puisse pas en changer entre deux coups.
   */
  public setPlayerStance(stance: Conduct): void {
    this.setConduct('left', stance);
  }

  public setConduct(side: Side, conduct: Conduct): void {
    if (this.conduct[side] === conduct) return;
    this.conduct[side] = conduct;
    if (this.finished) return;
    if (side === 'left' && this.awaitingPlayerInput) {
      if (conduct !== 'ia') this.left.stance = conduct;
      return;
    }
    // En mode Auto, l'action déjà prévue est revue selon la nouvelle conduite.
    if (side === 'left' && this.leftIntent) this.leftIntent = this.rollIntent('left');
  }

  public get playerConduct(): Conduct {
    return this.conduct.left;
  }

  public getConsumedItems(): Partial<Record<ConsumableId, number>> {
    return { ...this.consumedItems };
  }

  public usePlayerConsumable(id: ConsumableId): CombatEvent[] {
    if (this.finished || this.itemUsedThisTurn) return [];
    const qty = this.playerConsumables[id] ?? 0;
    if (qty <= 0) return [];

    this.playerConsumables[id] = qty - 1;
    this.consumedItems[id] = (this.consumedItems[id] ?? 0) + 1;
    this.itemUsedThisTurn = true;

    const p = this.left;
    const def = CONSUMABLES[id];
    let heal = 0;
    let message = '';

    if (id === 'potion_soin') {
      heal = this.mend(p, Math.max(18, p.maxHp * 0.35 * (1 + p.attr.healing)));
      p.posture = Math.min(p.maxPosture, p.posture + 25);
      message = `${p.brute.name} boit une ${def.name} (+${heal} PV, +25 Posture) !`;
    } else if (id === 'elixir_furie') {
      this.grantRage(p, 50);
      p.empowered = true;
      message = `${p.brute.name} avale un ${def.name} (+50 Furie, prochain coup renforcé) !`;
    } else {
      p.venomCoatTurns = 3;
      p.empowered = true;
      message = `${p.brute.name} enduit son arme de Venin (3 tours de Poison perce-armure) !`;
    }

    return [
      this.pushEvent({
        actor: 'left',
        target: 'left',
        type: 'use_item',
        consumableId: id,
        weaponId: p.activeWeapon,
        damage: 0,
        heal: heal > 0 ? heal : undefined,
        isCrit: false,
        isDodged: false,
        isBlocked: false,
        isCounter: false,
        isDisarm: false,
        comboIndex: 1,
        comboTotal: 1,
        message,
      }),
    ];
  }

  /** Gain de Furie au fil des coups et des sorts, ralenti par RAGE_GAIN_MULT (la jauge sert aux deux camps). */
  private addRage(f: FighterCombatState, amount: number): void {
    f.rage = Math.min(100, Math.round(f.rage + amount * RAGE_GAIN_MULT));
  }

  /** Furie donnée d'un bloc par un effet qui en annonce le montant (élixir, parade parfaite, relique, cri…). */
  private grantRage(f: FighterCombatState, amount: number): void {
    f.rage = Math.min(100, Math.round(f.rage + amount));
  }

  /**
   * Multiplicateur de tous les dégâts infligés à cet adversaire : puissance de la classe, résistance de celle d'en face,
   * bonus mains libres et Sceaux de Champion. Sans adversaire (un familier), seule compte la puissance.
   */
  private classPower(f: FighterCombatState, foe?: FighterCombatState): number {
    const noShield = f.gearBonuses.hasShield ? 1 : NO_SHIELD_BONUS.damageMult;
    return (
      (getClassPowerMult(f.combatClass.id, f.brute.level) / (foe ? this.toughness(foe) : 1)) * noShield * (1 + f.sealBonuses.allDamagePct)
    );
  }

  /** Ce par quoi se divisent les dégâts reçus : la résistance de la classe à ce niveau (CLASS_TOUGHNESS_CURVE). */
  private toughness(f: FighterCombatState): number {
    if (f.brute.bossId) return getClassToughness(f.combatClass.id, f.brute.level);
    return getClassToughness(f.combatClass.id, f.brute.level, f.maxHp, this.armorOf(f));
  }

  /** Dégâts des sorts, des techniques et du spécial de classe : l'Intelligence les fait monter pour tous. */
  private intPower(f: FighterCombatState): number {
    return 1 + f.attr.spellPower;
  }

  /** Propriété unique active : pièces, ensembles, gemmes et runes, plus l'arme en main (properties.ts). */
  private prop(f: FighterCombatState, id: PropertyId): number {
    return propertyValue(id, f.gearBonuses.props, f.activeWeapon ? WEAPONS[f.activeWeapon]?.props : null);
  }

  /** L'affinité de l'arme en main : quelles caractéristiques nourrissent ses coups. */
  private scalingOf(f: FighterCombatState): WeaponScaling {
    return weaponScaling(f.activeWeapon ? WEAPONS[f.activeWeapon] : null);
  }

  /** Propriétés qui valent pour tous les dégâts : coups d'arme, sorts, techniques, spécial et Furie. */
  private damageProps(attacker: FighterCombatState, defender: FighterCombatState): number {
    const hp = defender.hp / Math.max(1, defender.maxHp);
    const afflicted =
      defender.burnTurns > 0 || defender.bleedTurns > 0 || defender.poisonTurns > 0 || defender.frostTurns > 0;
    return (
      (hp < PROPERTY_RULES.executionBelow ? this.prop(attacker, 'execution') : 0) +
      (hp > PROPERTY_RULES.firstBloodAbove ? this.prop(attacker, 'premier_sang') : 0) +
      (afflicted ? this.prop(attacker, 'acharnement') : 0) +
      this.prop(attacker, 'sang_bouillant') * Math.max(0, 1 - attacker.hp / Math.max(1, attacker.maxHp))
    );
  }

  /** Dernier rempart : dégâts reçus quand il reste peu de PV. */
  private lastStandMult(target: FighterCombatState): number {
    return target.hp < target.maxHp * PROPERTY_RULES.rampartBelow ? 1 - this.prop(target, 'dernier_rempart') : 1;
  }

  /** Coût réel d'un sort ou d'une technique (Économie). */
  private costOf(f: FighterCombatState, cost: number): number {
    return cost > 0 ? Math.max(1, Math.round(cost * (1 - this.prop(f, 'economie')))) : cost;
  }

  /**
   * Chance de critique et multiplicateur, les mêmes pour les coups d'arme, les sorts et le spécial.
   */
  private critProfile(f: FighterCombatState, opts: { heavy?: boolean; ranged?: boolean } = {}): { chance: number; mult: number } {
    const mastery = getWeaponMasteryBonuses(f.brute, f.activeWeapon);
    const cls = f.combatClass;
    const raw =
      BASE_CHANCE.crit +
      f.gearBonuses.critBonus +
      mastery.critBonus +
      cls.critBonus +
      (cls.id === 'assassin' ? f.classCharges * CHARGE_POINTS.shadowCrit : 0) +
      (opts.ranged ? cls.rangedCritBonus : 0) +
      (f.gearBonuses.hasShield ? 0 : NO_SHIELD_BONUS.critBonus) +
      (this.hasSkill(f, 'instinct_chasseur') ? PASSIVE_POINTS.instinct_chasseur.critBonus : 0) +
      (this.hasSkill(f, 'oeil_lynx') ? PASSIVE_POINTS.oeil_lynx.critBonus : 0) +
      (this.hasSkill(f, 'ombre_mortelle') ? PASSIVE_POINTS.ombre_mortelle.critBonus : 0) +
      f.attr.crit +
      (opts.heavy ? 0.14 : 0);
    const mult =
      1.5 +
      share(
        f.gearBonuses.critDamageBonus +
          cls.critDmgBonus +
          mastery.critDamageBonus +
          (this.hasSkill(f, 'instinct_chasseur') ? PASSIVE_POINTS.instinct_chasseur.critDamageBonus : 0) +
          (this.hasSkill(f, 'ombre_mortelle') ? PASSIVE_POINTS.ombre_mortelle.critDamageBonus : 0)
      ) +
      f.attr.critDamage;
    return { chance: share(raw), mult };
  }

  /** Cible marquée : tous les dégâts qu'elle reçoit de son adversaire montent. */
  private markMult(target: FighterCombatState): number {
    return target.markedTurns > 0 ? 1 + target.markBonus : 1;
  }

  /** Part des dégâts d'un coup que l'armure arrête : pièces, Peau de Bronze et Bastions. */
  private armorOf(f: FighterCombatState): number {
    return share(
      (this.hasSkill(f, 'peau_renforcee') ? PASSIVE_POINTS.peau_renforcee.damageReduction : 0) +
        f.gearBonuses.damageReduction +
        (f.combatClass.id === 'gladiateur' ? f.classCharges * CHARGE_POINTS.bastionArmor : 0)
    );
  }

  /** Puissance des sorts venue des pièces, de la maîtrise et des passifs. */
  private spellBoostOf(f: FighterCombatState, arcane = false): number {
    return share(
      f.gearBonuses.spellBoost +
        getWeaponMasteryBonuses(f.brute, f.activeWeapon).spellBoost +
        (arcane && this.hasSkill(f, 'maitrise_arcanes') ? PASSIVE_POINTS.maitrise_arcanes.spellBoost : 0)
    );
  }

  /**
   * Part des dégâts d'un sort ou d'une technique que la cible encaisse (armure, bouclier, résistances,
   * Intelligence). La précision du lanceur, donc son Agilité, perce une partie de ces résistances.
   */
  private spellResistMult(defender: FighterCombatState, caster: FighterCombatState): number {
    const bastion = defender.combatClass.id === 'gladiateur' ? defender.classCharges * 0.03 : 0;
    return (
      1 -
      Math.min(
        0.5,
        share(defender.gearBonuses.damageReduction) * 0.6 +
          (this.hasSkill(defender, 'peau_renforcee') ? 0.08 : 0) +
          (defender.gearBonuses.hasShield ? 0.08 : 0) +
          defender.combatClass.spellResist +
          defender.setBonuses.spellResist +
          defender.talentBonuses.spellResist +
          defender.sealBonuses.spellResist +
          bastion +
          defender.attr.spellResist
      ) *
        (1 - caster.attr.precision)
    );
  }

  /**
   * Étourdissement, piège, silence, désarmement : la cible peut y résister grâce à son
   * Intelligence, ou y être insensible (Indomptable). Une posture brisée, elle, ne se résiste pas.
   */
  private tryControl(target: FighterCombatState, hardControl = false): boolean {
    if (target.unstoppableTurns > 0) return false;
    if (hardControl && target.stunImmunityTurns > 0) return false;
    return this.rng() >= Math.min(0.6, target.attr.controlResist + this.prop(target, 'tenacite'));
  }

  private gainResource(f: FighterCombatState, amount: number): void {
    f.resource = Math.max(0, Math.min(RESOURCE.max, f.resource + amount));
  }

  /** Le sort peut-il partir maintenant : ni silence, ni recharge, et de quoi le payer. */
  private canCast(f: FighterCombatState, skillId: SkillId, requireEquipped = true): boolean {
    const spec = SPELL_SPECS[skillId];
    if (!spec) return false;
    if (requireEquipped && !f.equippedSpells.includes(skillId)) return false;
    if (f.silencedNow && spec.cost > 0) return false;
    if (spec.once && f.usedSkills[skillId]) return false;
    if ((f.spellCooldowns[skillId] ?? 0) > 0) return false;
    return f.resource >= this.costOf(f, spec.cost);
  }

  private getSide(side: Side): FighterCombatState {
    return side === 'left' ? this.left : this.right;
  }

  private getOpponent(side: Side): FighterCombatState {
    return side === 'left' ? this.right : this.left;
  }

  private hasSkill(fighter: FighterCombatState, skill: SkillId): boolean {
    return fighter.brute.skills.includes(skill);
  }

  private addClassCharge(f: FighterCombatState, amount = 1, opponent?: FighterCombatState): void {
    f.classCharges = Math.min(f.classMaxCharges, Math.max(0, f.classCharges + amount));
    if (f.combatClass.id === 'archer' && opponent) {
      opponent.hunterMarks = f.classCharges;
    }
  }

  /** Ce que la barrière de chacun a encaissé depuis le dernier événement : l'affichage le montre. */
  private absorbedNow: Record<Side, number> = { left: 0, right: 0 };

  /**
   * Un coup énorme ne décide pas seul du combat : au-delà de 35 % des PV max de la cible, le surplus compte pour moitié,
   * et un coup n'en enlève jamais plus de 80 %.
   * Vaut pour chaque coup d'arme, technique, pouvoir de classe et Furie ; l'Exécution, elle, achève toujours.
   */
  private temper(target: FighterCombatState, dmg: number): number {
    const knee = target.maxHp * BIG_HIT.from;
    if (dmg <= knee) return dmg;
    return Math.round(Math.min(knee + (dmg - knee) * BIG_HIT.beyond, target.maxHp * BIG_HIT.most));
  }

  /** Rend des PV : une Brûlure en retient la moitié. Renvoie ce qui a été rendu, pour l'affichage. */
  private mend(f: FighterCombatState, amount: number): number {
    const kept = Math.round(amount * (f.burnTurns > 0 ? BURN_HEAL_SHARE : 1));
    f.hp = Math.min(f.maxHp, f.hp + kept);
    return kept;
  }

  /** La barrière d'abord, les PV ensuite. Renvoie le coup entier, comme l'affichent les attaques d'arme. */
  private applyDamageToFighter(target: FighterCombatState, rawDmg: number): number {
    if (rawDmg <= 0) return 0;
    const absorbed = Math.min(Math.max(0, target.manaShieldHp), rawDmg);
    target.manaShieldHp -= absorbed;
    this.absorbedNow[target.side] += absorbed;
    target.hp = Math.max(0, target.hp - (rawDmg - absorbed));
    return rawDmg;
  }

  public snapshotStatus(f: FighterCombatState): StatusSnapshot {
    return {
      burnTurns: f.burnTurns,
      bleedTurns: f.bleedTurns,
      poisonTurns: f.poisonTurns,
      frostTurns: f.frostTurns,
      venomCoatTurns: f.venomCoatTurns,
      guardActive: f.guardActive,
      manaShieldHp: f.manaShieldHp,
      classCharges: f.classCharges,
      classMaxCharges: f.classMaxCharges,
      hunterMarks: f.hunterMarks,
      stunned: f.stunnedTurns > 0,
      netted: f.nettedTurns > 0,
      exposed: f.exposed,
      empowered: f.empowered,
      evading: f.evadeBoost,
      vulnerable: f.vulnerable,
      aegis: f.aegisActive,
      resource: Math.round(f.resource),
      resourceKind: f.resourceKind,
      silenced: f.silencedTurns > 0 || f.silencedNow,
      marked: f.markedTurns > 0,
      unstoppable: f.unstoppableTurns > 0,
      stance: f.stance,
    };
  }

  /** Prochain tour d'un camp qui décide seul : son action, puis la posture qui va avec. Elles tiennent jusqu'à la fin de ce tour. */
  protected plan(side: Side): EnemyIntent {
    const view = this.sizeUp(this.getSide(side), this.getOpponent(side));
    const intent = this.rollIntent(side, view);
    const conduct = this.conduct[side];
    this.getSide(side).stance = conduct === 'ia' ? this.chooseStance(side, intent, view) : conduct;
    return intent;
  }

  /** Ce qu'un combattant s'apprête à donner, en coups d'arme, d'après l'action qu'il a prévue. */
  private plannedWeight(f: FighterCombatState, foe: FighterCombatState, intent: EnemyIntent, view: Appraisal): number {
    if (f.stunnedTurns > 0 || f.nettedTurns > 0 || intent.kind === 'guard' || intent.label === 'Feinte') return ACTION_WEIGHT.none;
    if (f.rage >= 100) return ACTION_WEIGHT.furie;
    if (intent.kind === 'heavy') return this.expectedStrike(f, foe, true) / view.blow;
    if (intent.kind === 'strike') return ACTION_WEIGHT.strike;
    const spec = intent.skillId ? SPELL_SPECS[intent.skillId] : null;
    if (!spec) return ACTION_WEIGHT.special;
    return spec.dmg ? (view.spells[spec.id] ?? this.expectedSpell(f, foe, spec)) / view.blow : ACTION_WEIGHT.none;
  }

  /**
   * Posture d'un combattant qui décide seul. Elle couvre d'abord ce que l'adversaire va faire, puis l'action prévue :
   * il se livre quand son coup compte plus que celui d'en face, il se couvre dans le cas contraire. Un même coup
   * compte d'autant plus que celui qui le reçoit a peu de PV.
   */
  private chooseStance(side: Side, intent: EnemyIntent, view: Appraisal): CombatStance {
    const me = this.getSide(side);
    const foe = this.getOpponent(side);
    const give = (this.plannedWeight(me, foe, intent, view) * view.dealt) / Math.max(1, foe.hp);
    const take = view.threat / view.tempo / Math.max(1, me.hp);
    if (give > take * STANCE_MARGIN) return 'aggressive';
    if (take > give * STANCE_MARGIN) return 'defensive';
    return 'balanced';
  }

  /** Dégâts selon les deux postures : ce que donne l'attaquant, ce que reçoit la cible (un familier n'en a pas). */
  private stanceMult(attacker: FighterCombatState, defender: FighterCombatState | null): number {
    return STANCES[attacker.stance].dealt * (defender ? STANCES[defender.stance].taken : 1);
  }

  /**
   * Choix d'action automatique, identique pour les deux côtés : l'adversaire
   * l'annonce à l'avance (intention affichée), le joueur en mode Auto l'utilise
   * au moment d'agir. Aucun côté n'a de logique plus favorable que l'autre.
   */
  private rollIntent(side: Side, view = this.sizeUp(this.getSide(side), this.getOpponent(side))): EnemyIntent {
    const r = this.getSide(side);
    const opp = this.getOpponent(side);
    const habits = this.habitsOf(side);

    // Jauge de Furie pleine : le coup part au prochain tour (annoncé, donc parable).
    if (r.rage >= 100) {
      return {
        kind: 'heavy',
        label: 'Furie',
        detail: 'Furie pleine : coup dévastateur au prochain tour !',
      };
    }

    // Silence : ni spécial ni technique à son prochain tour.
    const silencedNext = r.silencedTurns > 0;

    // Spécial de classe : presque toujours dès qu'il est chargé.
    const specialChance = opp.hp < opp.maxHp * 0.35 || opp.exposed ? 0.95 : habits.special;
    if (!silencedNext && r.classCharges >= r.combatClass.specialThreshold && this.rng() < specialChance) {
      return {
        kind: 'spell',
        label: r.combatClass.specialName.split(' ')[0],
        detail: `Spécial ${r.combatClass.name} : ${r.combatClass.specialName} !`,
      };
    }

    // Tout le reste se compare : chaque action possible, avec ce qu'elle vaut dans ce duel, à cet instant.
    const pressed = view.threat / view.tempo >= r.hp ? JUDGEMENT.danger : 1;
    const options: { weight: number; intent: EnemyIntent }[] = [];
    let total = 0;
    const weigh = (worth: Worth, intent: EnemyIntent, factor = 1, price = 0) => {
      const value = (worth.give * habits.give + worth.save * habits.save * pressed - price) * factor;
      if (value <= 0) return;
      const weight = value ** JUDGEMENT.focus;
      options.push({ weight, intent });
      total += weight;
    };

    const strike: EnemyIntent = { kind: 'strike', label: 'Frappe', detail: 'Attaque standard' };
    weigh(this.blowWorth(r, opp, view, false), strike);

    // La recharge baisse d'un tour au début du prochain tour.
    if (r.heavyCooldown <= 1) {
      const breaks = opp.guardActive || opp.posture <= 34;
      weigh(
        this.blowWorth(r, opp, view, true),
        breaks
          ? { kind: 'heavy', label: 'Brise-Garde', detail: 'Exploite la Garde — Parez ou Esquivez !' }
          : { kind: 'heavy', label: 'Coup Lourd', detail: 'Assaut massif — Parez ou Esquivez !' },
        habits.heavy
      );
    }

    // Une garde ne se lève jamais deux fois de suite.
    if (!r.guardActive && r.lastAutoAction !== 'guard') {
      weigh(this.guardWorth(r, view), { kind: 'guard', label: 'Garde', detail: 'Lève sa garde : Brise-Garde !' }, habits.guard);
    }

    if (r.feintCooldown <= 1 && r.lastAutoAction !== 'feint' && !opp.exposed && !opp.guardActive) {
      weigh(this.feintWorth(r, opp, view), {
        kind: 'strike',
        label: 'Feinte',
        detail: 'Feinte agile — prépare un coup critique !',
      });
    }

    const reserve = Math.min(RESOURCE.max, r.resource + r.resourceRegen);
    for (const id of r.equippedSpells) {
      const spec = SPELL_SPECS[id];
      if (!spec || (spec.once && r.usedSkills[id]) || (r.spellCooldowns[id] ?? 0) > 1) continue;
      const cost = this.costOf(r, spec.cost);
      if (cost > reserve || (silencedNext && cost > 0)) continue;
      const care = spec.ai === 'heal';
      weigh(
        this.spellWorth(r, opp, spec, view),
        {
          kind: 'spell',
          label: id === 'potion_tragique' ? 'Potion' : spec.label,
          detail: care ? 'Va se soigner !' : `Prépare ${SKILLS[id]?.name ?? spec.label}`,
          skillId: id,
        },
        1,
        (cost / RESOURCE.max) * JUDGEMENT.reserve
      );
    }

    let roll = this.rng() * total;
    for (const option of options) {
      roll -= option.weight;
      if (roll <= 0) return option.intent;
    }
    return strike;
  }

  /** Habitudes suivies par un camp : celles de la posture que le joueur impose, sinon les siennes. */
  private habitsOf(side: Side): Habits {
    const conduct = this.conduct[side];
    return HABITS[conduct === 'ia' ? 'balanced' : conduct];
  }

  /** Technique que ce combattant pourra payer à son prochain tour. */
  private affordableNext(f: FighterCombatState, id: SkillId): boolean {
    const spec = SPELL_SPECS[id];
    return (
      Boolean(spec) &&
      !(spec.once && f.usedSkills[id]) &&
      (f.spellCooldowns[id] ?? 0) <= 1 &&
      this.costOf(f, spec.cost) <= Math.min(RESOURCE.max, f.resource + f.resourceRegen)
    );
  }

  /** Le duel vu par un combattant : ce que chacun enlève à l'autre, à quel rythme, et ce qui l'attend au prochain tour. */
  private sizeUp(me: FighterCombatState, foe: FighterCombatState): Appraisal {
    const inHp = (a: FighterCombatState, b: FighterCombatState) =>
      this.classPower(a, b) * this.markMult(b) * (1 + this.damageProps(a, b));
    // Un tour ordinaire vaut un coup d'arme ou une technique, en gros une fois sur deux.
    const estimate = (a: FighterCombatState, b: FighterCombatState) => {
      const values: Partial<Record<SkillId, number>> = {};
      for (const id of a.equippedSpells) if (SPELL_SPECS[id]?.dmg) values[id] = this.expectedSpell(a, b, SPELL_SPECS[id]);
      return values;
    };
    const spells = estimate(me, foe);
    const theirs = estimate(foe, me);
    const best = (values: Partial<Record<SkillId, number>>) => Object.values(values).reduce<number>((top, value) => Math.max(top, value ?? 0), 0);
    const blow = Math.max(1, this.expectedStrike(me, foe, false));
    const theirBlow = Math.max(1, this.expectedStrike(foe, me, false));
    const theirPower = inHp(foe, me);
    const tempo = this.speedOf(me) / this.speedOf(foe);
    const turn = (JUDGEMENT.turn * (blow + Math.max(blow, best(spells)))) / 2 / blow;
    const dealt = blow * inHp(me, foe);
    const taken = ((JUDGEMENT.turn * (theirBlow + Math.max(theirBlow, best(theirs)))) / 2) * theirPower;

    let weaponShare = 0;
    let heldByGuard = 0;
    let next: number = ACTION_WEIGHT.none;
    if (foe.stunnedTurns === 0 && foe.nettedTurns === 0) {
      const silenced = foe.silencedTurns > 0;
      if (foe.rage >= 100) {
        next = ACTION_WEIGHT.furie;
        heldByGuard = next * (1 - BLOCKED_SHARE.spell) * theirBlow * theirPower;
      } else if (!silenced && foe.classCharges >= foe.combatClass.specialThreshold) next = ACTION_WEIGHT.special;
      else {
        // Il prête à l'adversaire son propre jugement : les techniques les plus fortes sont les plus probables.
        next = ACTION_WEIGHT.strike;
        let all = 1 + (foe.heavyCooldown <= 1 ? 1 : 0);
        for (const id of silenced ? [] : foe.equippedSpells) {
          const spec = SPELL_SPECS[id];
          if (!spec?.dmg || !this.affordableNext(foe, id)) continue;
          const value = (theirs[id] ?? 0) / theirBlow;
          const weight = value ** JUDGEMENT.focus;
          next = Math.max(next, value);
          all += weight;
          if (!spec.guard) heldByGuard += weight * value * (1 - BLOCKED_SHARE.spell);
        }
        if (!foe.activeWeapon || !WEAPONS[foe.activeWeapon].guardBreak) {
          weaponShare = 1 / all;
          heldByGuard += COMBAT_CAPS.maxGuardBlockChance * (1 - BLOCKED_SHARE.guard * (1 - me.attr.guard));
        }
        heldByGuard = (heldByGuard / all) * theirBlow * theirPower;
      }
    }
    return {
      spells,
      blow,
      dealt,
      taken,
      threat: next * theirBlow * theirPower,
      tempo,
      turn,
      stolen: turn * tempo,
      horizon: Math.max(1, Math.min(foe.hp / (dealt * turn), (me.hp / taken) * tempo)),
      weaponShare,
      heldByGuard,
      dome: foe.aegisTurns > 1,
    };
  }

  /** Valeur de dégâts, en coups d'arme : ce qui dépasse les PV restants ne compte pas, coucher l'adversaire compte plus. */
  private damageWorth(hp: number, foe: FighterCombatState, view: Appraisal): number {
    const left = foe.hp + foe.manaShieldHp;
    return Math.min(hp, left) / view.dealt + (hp * 0.9 >= left ? JUDGEMENT.finish : 0);
  }

  /** Valeur de dégâts de posture : la briser vole un tour et ouvre la garde. */
  private postureWorth(amount: number, foe: FighterCombatState, view: Appraisal): number {
    if (foe.manaShieldHp > view.dealt) return 0;
    const left = Math.min(foe.maxPosture, foe.posture + STANCES[foe.stance].postureRegen);
    return view.stolen * (amount >= left ? 1.2 : (0.35 * amount) / left);
  }

  /** Valeur de charges de classe et de points de Furie : ils mènent au spécial et au coup dévastateur. */
  private gaugeWorth(me: FighterCombatState, charges: number, rage: number): number {
    return (
      Math.min(charges, me.classMaxCharges - me.classCharges) * JUDGEMENT.charge +
      (Math.min(rage, 100 - me.rage) / 100) * JUDGEMENT.furie
    );
  }

  /** Valeur d'une cible exposée : le prochain coup d'arme sera critique à coup sûr. */
  private exposeWorth(me: FighterCombatState, foe: FighterCombatState): number {
    if (foe.exposed) return 0;
    const { chance, mult } = this.critProfile(me);
    return (0.8 * (mult - 1) * (1 - chance)) / (1 + chance * (mult - 1));
  }

  /** Dégâts que laisseront des états posés maintenant, en PV : seuls comptent les tours qu'ils ajoutent. */
  private lingering(me: FighterCombatState, foe: FighterCombatState, view: Appraisal, burn = 0, poison = 0, bleed = 0): number {
    const left = view.horizon / view.tempo;
    const added = (turns: number, already: number) => Math.max(0, Math.min(turns, left) - already);
    const burning = added(burn && burn + (this.hasSkill(me, 'embrasement') ? 1 : 0), foe.burnTurns);
    const ticks =
      burning * DOT_TICK_RATIO.burn +
      added(poison && poison + (this.hasSkill(me, 'venin_persistant') ? 1 : 0), foe.poisonTurns) * DOT_TICK_RATIO.poison +
      added(bleed, foe.bleedTurns) * DOT_TICK_RATIO.bleed;
    if (ticks <= 0) return 0;
    return (
      ticks *
      getReferenceHp(me.brute.level) *
      this.classPower(me, foe) *
      (1 + me.talentBonuses.dotDamageMult + me.attr.affliction + this.prop(me, 'contagion')) *
      (this.hasSkill(foe, 'cuir_tanne') ? 0.6 : 1) *
      (1 - this.prop(foe, 'tenacite')) +
      // une Brûlure retient aussi la moitié des soins de celui qui en vit
      burning * (1 - BURN_HEAL_SHARE) * this.mendingOf(foe, view)
    );
  }

  /** Ce qu'un combattant se rend à chaque tour, en gros : son vol de vie, sa Récupération, et le pouvoir du Berserker. */
  private mendingOf(f: FighterCombatState, view: Appraisal): number {
    const blood = f.combatClass.id === 'berserker' ? (0.2 * BLOOD_HEAL_SHARE * (f.maxHp - f.hp)) : 0;
    return (view.taken * this.lifestealOf(f) * 0.5 + f.maxHp * this.prop(f, 'recuperation') + blood) * (1 + f.attr.healing);
  }

  /** Valeur d'un coup d'arme, simple ou lourd. */
  private blowWorth(me: FighterCombatState, foe: FighterCombatState, view: Appraisal, isHeavy: boolean): Worth {
    const weapon = me.activeWeapon ? WEAPONS[me.activeWeapon] : null;
    const hp = (isHeavy ? (this.expectedStrike(me, foe, true) * view.dealt) / view.blow : view.dealt) * (view.dome ? BLOCKED_SHARE.guard : 1);
    const states = isHeavy
      ? 0
      : this.lingering(me, foe, view, weapon?.inflictsBurn ? 1 : 0, me.venomCoatTurns > 1 ? 3 : weapon?.inflictsPoison ? 1.65 : 0, weapon?.inflictsBleed ? 0.85 : 0);
    const posture =
      ((isHeavy ? 42 : weapon?.type === 'blunt' ? 28 : 18) + (weapon?.extraPostureDmg ?? 0)) *
      (1 + me.combatClass.guardBreakBonus + me.setBonuses.guardBreakBonus + me.talentBonuses.guardBreakBonus) *
      this.postureMult(me);
    const charges = me.combatClass.id === 'archer' ? (weapon?.type === 'ranged' ? 1 : 0) : me.combatClass.id === 'arcaniste' ? (weapon?.type === 'arcane' ? 1 : 0) : 1;
    const drunk = Math.min(me.maxHp - me.hp, hp * this.lifestealOf(me));
    return {
      give:
        this.damageWorth(hp, foe, view) +
        Math.min(states, Math.max(0, foe.hp - hp)) / view.dealt +
        this.gaugeWorth(me, charges, 18 * RAGE_GAIN_MULT) +
        (me.resourceKind === 'mana' && weapon?.type === 'arcane' ? (RESOURCE.mana.staffHit / RESOURCE.max) * JUDGEMENT.reserve : 0),
      save: this.postureWorth(posture, foe, view) + (drunk / view.taken) * view.stolen,
    };
  }

  /** Valeur d'une garde levée : une part du coup, de la technique ou de la Furie, et une contre-attaque sur un coup d'arme. Rien contre un spécial. */
  private guardWorth(me: FighterCombatState, view: Appraisal): Worth {
    return {
      give:
        0.65 * view.weaponShare * (1 + this.prop(me, 'riposte') + this.prop(me, 'represailles')) +
        this.gaugeWorth(me, me.combatClass.id === 'gladiateur' ? 1 : 0, 24 * RAGE_GAIN_MULT) +
        (RESOURCE[me.resourceKind].guard / RESOURCE.max) * JUDGEMENT.reserve,
      save: (view.heldByGuard / view.taken) * view.stolen + (0.15 * Math.min(25, me.maxPosture - me.posture)) / 25,
    };
  }

  /** Valeur d'une feinte : une esquive plus facile, puis un critique assuré. */
  private feintWorth(me: FighterCombatState, foe: FighterCombatState, view: Appraisal): Worth {
    return {
      give:
        this.exposeWorth(me, foe) * (1 + this.prop(me, 'contretemps')) +
        (FEINT_INITIATIVE / 100) * view.turn +
        this.gaugeWorth(me, me.combatClass.id === 'assassin' ? 1 : 0, 16),
      save: 0.5 * view.stolen * view.weaponShare,
    };
  }

  /** Valeur d'un sort ou d'une technique, d'après sa fiche : une seule lecture pour tous. */
  private spellWorth(me: FighterCombatState, foe: FighterCombatState, spec: SpellSpec, view: Appraisal): Worth {
    const spared = (hp: number) => (hp / view.taken) * view.stolen;
    const healMult = 1 + me.attr.healing;
    const left = view.horizon / view.tempo;
    let give = 0;
    let save = 0;

    const hp = spec.dmg
      ? (((view.spells[spec.id] ?? this.expectedSpell(me, foe, spec)) * view.dealt) / view.blow) * (view.dome && spec.guard !== 'pierce' ? BLOCKED_SHARE.dome : 1)
      : 0;
    if (hp > 0) give += this.damageWorth(hp, foe, view);
    give += Math.min(this.lingering(me, foe, view, spec.burn, spec.poison, spec.bleed), Math.max(0, foe.hp - hp)) / view.dealt;
    if (spec.posture) save += this.postureWorth(spec.posture * this.postureMult(me), foe, view);
    if (spec.frost) save += 0.2 * Math.max(0, Math.min(spec.frost, left) - foe.frostTurns) * view.stolen;

    // Contrôles : rien à gagner sur une cible qui a déjà perdu son tour, ou qui y est insensible.
    if (foe.unstoppableTurns <= 1) {
      const takes = 1 - Math.min(0.6, foe.attr.controlResist + this.prop(foe, 'tenacite'));
      const hard = foe.stunnedTurns > 0 || foe.nettedTurns > 0 || foe.stunImmunityTurns > 1 ? 0 : takes;
      save += hard * (spec.net ? 1 : spec.stun ?? 0) * view.stolen;
      if (spec.silence) {
        const special = foe.classCharges >= foe.combatClass.specialThreshold ? 0.2 : 0;
        save += takes * (0.12 * Math.max(0, Math.min(spec.silence, left) - foe.silencedTurns) + special) * view.stolen;
      }
      if (spec.disarm && foe.activeWeapon) {
        save += takes * (foe.remainingWeapons.length > 0 ? 0.2 : 0.5) * view.stolen;
      }
    }

    // Soins et protections : rien de plus que ce qui manque.
    const back = (me.maxHp * (spec.healRatio ?? 0) + hp * (spec.healFromDmg ?? 0)) * healMult * (me.burnTurns > 1 ? BURN_HEAL_SHARE : 1);
    if (back > 0) {
      const useful = Math.min(back, me.maxHp - me.hp);
      // Une fiole ne sert qu'une fois : il attend d'en avoir tout l'usage.
      save += spared(useful) * (spec.once ? (useful / back) ** 2 : 1);
    }
    if (spec.barrier) {
      const power = (spec.power ?? 1) * healMult * reservePower(Math.min(RESOURCE.max, me.resource + me.resourceRegen));
      const room = me.maxHp * (spec.barrierCap ?? spec.barrier) * power - me.manaShieldHp;
      save += spared(Math.max(0, Math.min(room, me.maxHp * spec.barrier * (1 + this.spellBoostOf(me) * 0.3) * power))) * 0.9;
    }
    if (spec.aegisTurns && !me.aegisActive) {
      give += 0.4;
      save += 0.55 * Math.min(spec.aegisTurns, view.horizon) * view.turn;
    } else if (spec.evade || spec.guardSelf) {
      save += 0.5 * view.stolen * view.weaponShare;
    }
    if (spec.cleanse) {
      const ticks = me.burnTurns * DOT_TICK_RATIO.burn + me.poisonTurns * DOT_TICK_RATIO.poison + me.bleedTurns * DOT_TICK_RATIO.bleed;
      save += spared(ticks * getReferenceHp(foe.brute.level)) + 0.2 * me.frostTurns;
    }
    if (spec.unstoppable) save += 0.1;
    if (spec.postureSelf) save += (0.15 * Math.min(spec.postureSelf, me.maxPosture - me.posture)) / 30;
    if (spec.selfDmg) save -= spared(me.hp * spec.selfDmg);

    // Ce qui prépare la suite.
    if (spec.mark) give += spec.mark.bonus * Math.max(0, Math.min(spec.mark.turns, view.horizon) - foe.markedTurns) * view.turn;
    if (spec.expose) give += this.exposeWorth(me, foe);
    if (spec.empower && !me.empowered) give += 0.35 * view.turn;
    if (spec.vulnerable && !foe.vulnerable) give += 0.35 * view.turn;
    if (spec.venomCoat) give += (0.6 * this.lingering(me, foe, view, 0, 3, 0)) / view.dealt;
    if (spec.initiative) give += (spec.initiative / 100) * view.turn;
    give += this.gaugeWorth(
      me,
      spec.charges ?? 0,
      (spec.rageGrant ?? 0) + ((spec.rage ?? 0) + (spec.dmg ? 14 + me.combatClass.spellRageBonus : 0)) * RAGE_GAIN_MULT
    );
    return { give, save };
  }

  protected maybeSpawnArenaRelic(): void {
    if (this.finished || this.activeRelic || this.turn < this.nextRelicTurn) return;
    const kinds: ArenaRelicKind[] = ['vitality', 'rage', 'sharpen'];
    const kind = kinds[Math.floor(this.rng() * kinds.length)];
    const def = RELIC_DEFS[kind];
    this.activeRelic = {
      id: this.nextRelicId++,
      ...def,
    };
    this.nextRelicTurn = this.turn + 4;
  }

  /** Dégâts de posture : la Force et la propriété Briseur. */
  private postureMult(f: FighterCombatState): number {
    return 1 + f.attr.posture + this.prop(f, 'briseur');
  }

  /** Entame la Posture ; à zéro, le tour suivant est perdu. Tant qu'une barrière de mana tient, elle ne baisse pas. */
  private applyPostureDamage(target: FighterCombatState, amount: number, bySide: Side): boolean {
    if (amount <= 0 || target.hp <= 0 || target.manaShieldHp > 0) return false;
    target.posture = Math.max(0, target.posture - Math.round(amount));
    if (target.posture <= 0) {
      target.posture = target.maxPosture;
      target.stunnedTurns = Math.max(target.stunnedTurns, 1);
      target.vulnerable = true;
      target.guardActive = false;
      if (bySide === 'left') {
        this.playerPostureBreaks++;
      }
      return true;
    }
    return false;
  }

  public canPlayerExecute(): boolean {
    return (
      !this.finished &&
      this.left.rage >= 50 &&
      this.right.hp > 0 &&
      this.right.hp <= Math.ceil(this.right.maxHp * 0.25)
    );
  }

  private pushEvent(
    partial: Omit<
      CombatEvent,
      | 'id'
      | 'turn'
      | 'leftHpAfter'
      | 'rightHpAfter'
      | 'leftPetHpAfter'
      | 'rightPetHpAfter'
      | 'leftRageAfter'
      | 'rightRageAfter'
      | 'leftPostureAfter'
      | 'rightPostureAfter'
      | 'comboStreakAfter'
      | 'leftWeaponAfter'
      | 'rightWeaponAfter'
      | 'leftStatusAfter'
      | 'rightStatusAfter'
    >
  ): CombatEvent {
    const ev: CombatEvent = {
      ...partial,
      id: this.nextEventId++,
      turn: this.turn,
      leftHpAfter: this.left.hp,
      rightHpAfter: this.right.hp,
      leftPetHpAfter: this.left.petHp,
      rightPetHpAfter: this.right.petHp,
      leftRageAfter: Math.round(this.left.rage),
      rightRageAfter: Math.round(this.right.rage),
      leftPostureAfter: Math.round(this.left.posture),
      rightPostureAfter: Math.round(this.right.posture),
      comboStreakAfter: this.left.comboStreak,
      leftWeaponAfter: this.left.activeWeapon,
      rightWeaponAfter: this.right.activeWeapon,
      leftStatusAfter: this.snapshotStatus(this.left),
      rightStatusAfter: this.snapshotStatus(this.right),
    };
    const absorbed = Math.round(this.absorbedNow[ev.target]);
    if (absorbed > 0 && !ev.targetIsPet) ev.absorbed = Math.min(absorbed, ev.damage);
    this.absorbedNow = { left: 0, right: 0 };
    this.events.push(ev);
    return ev;
  }

  /** Propriétés prêtes pour le prochain coup d'arme : « Contretemps +48 % ». */
  private readyStrike(f: FighterCombatState): string | null {
    const waiting: [boolean, PropertyId][] = [
      [f.afterDodge, 'contretemps'],
      [f.afterBlock, 'represailles'],
      [f.afterSpell, 'lame_sort'],
    ];
    const on = waiting.filter(([ready, id]) => ready && this.prop(f, id) > 0).map(([, id]) => id);
    if (on.length === 0) return null;
    const total = on.reduce((sum, id) => sum + this.prop(f, id), 0);
    return `${on.map((id) => PROPERTIES[id].name).join(' et ')} +${Math.round(total * 100)} %`;
  }

  public getAvailableManualActions(): ManualAction[] {
    const f = this.left;
    const weaponName = f.activeWeapon ? WEAPONS[f.activeWeapon].name : 'Poings';
    const ready = this.readyStrike(f);
    const resonance = f.afterStrike ? this.prop(f, 'resonance') : 0;
    const actions: ManualAction[] = [
      {
        id: 'act_attack',
        kind: 'attack',
        label: 'Attaque',
        sublabel: this.right.exposed ? (ready ? `Critique, ${ready}` : 'Critique garanti') : ready ?? weaponName,
        cooldownLeft: 0,
        disabled: this.finished,
        accent: 'red',
        hotkey: '1',
      },
      {
        id: 'act_heavy',
        kind: 'heavy',
        label: 'Brise-Garde',
        sublabel:
          f.heavyCooldown > 0
            ? `Recharge ${f.heavyCooldown}t`
            : this.right.guardActive
            ? 'Brise la Garde : +50 %'
            : ready ?? 'Coup lourd',
        cooldownLeft: f.heavyCooldown,
        disabled: this.finished || f.heavyCooldown > 0,
        accent: 'amber',
        hotkey: '2',
      },
      {
        id: 'act_guard',
        kind: 'guard',
        label: 'Garde',
        sublabel: '+25 Posture, contre',
        cooldownLeft: 0,
        disabled: this.finished,
        accent: 'blue',
        hotkey: '3',
      },
      {
        id: 'act_feint',
        kind: 'feint',
        label: 'Feinte',
        sublabel: f.feintCooldown > 0 ? `Recharge ${f.feintCooldown}t` : 'Esquive et expose',
        cooldownLeft: f.feintCooldown,
        disabled: this.finished || f.feintCooldown > 0,
        accent: 'cyan',
        hotkey: '4',
      },
    ];

    // Class Signature Special Action (unique mechanic per class!)
    const cls = f.combatClass;
    const readySpecial = f.classCharges >= cls.specialThreshold;
    actions.push({
      id: 'act_class_special',
      kind: 'class_special',
      label: cls.specialName.split(' ').slice(0, 2).join(' '),
      sublabel: f.silencedNow
        ? 'Silence'
        : readySpecial
        ? `Prêt : ${f.classCharges} sur ${cls.maxCharges} ${cls.resourceShort}`
        : `${f.classCharges} sur ${cls.specialThreshold} ${cls.resourceShort}`,
      cooldownLeft: readySpecial ? 0 : cls.specialThreshold - f.classCharges,
      disabled: this.finished || !readySpecial || f.silencedNow,
      accent:
        cls.id === 'arcaniste'
          ? 'purple'
          : cls.id === 'archer'
          ? 'emerald'
          : cls.id === 'assassin'
          ? 'cyan'
          : cls.id === 'gladiateur'
          ? 'amber'
          : 'red',
      hotkey: 'Q',
    });

    if (this.activeRelic) {
      actions.push({
        id: `act_relic_${this.activeRelic.id}`,
        kind: 'grab_relic',
        label: this.activeRelic.label.split(' ')[0] === 'Fiole' ? 'Saisir Fiole' : this.activeRelic.label.split(' ')[0] === 'Orbe' ? 'Saisir Orbe' : 'Saisir Lame',
        sublabel: this.activeRelic.sublabel,
        cooldownLeft: 0,
        disabled: this.finished,
        accent: 'emerald',
        hotkey: 'E',
      });
    } else if (f.remainingWeapons.length > 0) {
      const nextW = f.remainingWeapons[0];
      actions.push({
        id: 'act_swap',
        kind: 'swap_weapon',
        label: 'Arme',
        sublabel: WEAPONS[nextW]?.name ?? 'Arme',
        weaponId: nextW,
        cooldownLeft: 0,
        disabled: this.finished,
        accent: 'emerald',
        hotkey: '5',
      });
    }

    // Sorts et techniques équipés avant le combat (4 au plus). Le bouton montre le coût à part ;
    // le texte dit l'état du sort (recharge, silence, ressource manquante), sinon ce qu'il fait.
    const resLabel = RESOURCE_META[f.resourceKind].label;
    f.equippedSpells.slice(0, 4).forEach((skillId, idx) => {
      const spec = SPELL_SPECS[skillId];
      const cd = f.spellCooldowns[skillId] ?? 0;
      const cost = this.costOf(f, spec?.cost ?? 0);
      const usedOnce = Boolean(spec?.once && f.usedSkills[skillId]);
      const silenced = f.silencedNow && cost > 0;
      const affordable = f.resource >= cost;
      actions.push({
        id: `spell_${skillId}`,
        kind: 'spell',
        label: spec?.label ?? SKILLS[skillId]?.name ?? skillId,
        sublabel: usedOnce
          ? 'Utilisé'
          : silenced
          ? 'Silence'
          : cd > 0
          ? `Recharge ${cd} t`
          : !affordable
          ? `Manque ${Math.ceil(cost - f.resource)} ${resLabel}`
          : spec
          ? spec.dmg && resonance > 0
            ? `Résonance +${Math.round(resonance * 100)} %`
            : spellHint(spec)
          : 'Technique',
        skillId,
        cooldownLeft: cd,
        cost,
        affordable,
        disabled: this.finished || cd > 0 || usedOnce || silenced || !affordable,
        accent: spec?.accent ?? 'purple',
        hotkey: String(Math.min(9, 6 + idx)),
      });
    });

    return actions;
  }

  public triggerPlayerFurie(): CombatEvent[] {
    const canExec = this.canPlayerExecute();
    if (this.finished || (!canExec && this.left.rage < 100)) return [];
    this.turn++;
    this.awaitingPlayerInput = false;
    return this.unleashFurie('left', canExec);
  }

  /**
   * Furie (jauge pleine) pour les deux camps ; l'Exécution (jauge à 50, rival sous 25 % de PV)
   * reste un geste du joueur en mode manuel.
   */
  private unleashFurie(side: Side, canExec: boolean): CombatEvent[] {
    const attacker = this.getSide(side);
    const defender = this.getOpponent(side);
    attacker.rage = canExec ? Math.max(0, attacker.rage - 50) : 0;
    const weaponDef = attacker.activeWeapon ? WEAPONS[attacker.activeWeapon] : null;
    const mastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const levelWeaponMult = getLevelWeaponMasteryMult(attacker.brute.level);
    const base = weaponDef
      ? Math.round(
          (weaponDef.minDmg + weaponDef.maxDmg) *
            (weaponDef.guaranteedDouble ? 1.05 : 0.78) *
            (1 + (attacker.brute.weaponUpgrades?.[weaponDef.id] ?? 0) * COMBAT_CAPS.weaponDamageBonusPerTier * 0.6) *
            levelWeaponMult *
            mastery.damageMult *
            getWeaponQualityMult(attacker.brute, attacker.activeWeapon) *
            (1 + attacker.sealBonuses.weaponDamagePct)
        )
      : Math.round(18 * levelWeaponMult);
    // La Furie prend la meilleure caractéristique, PV compris (HP_PER_POINT PV = 1 point), et elle est
    // toujours critique : elle profite donc aussi des dégâts critiques.
    const st = attacker.effectiveStats;
    const statBonus =
      Math.max(st.strength, st.agility, st.speed, st.intelligence, (st.hp / HP_PER_POINT) * 0.48) * 1.15;
    const critMult = this.critProfile(attacker, { ranged: weaponDef?.type === 'ranged' }).mult;
    let dmg = canExec
      ? Math.max(defender.hp, Math.round(defender.maxHp * 0.34))
      : Math.max(
          18,
          Math.round(
            (base + statBonus) *
              FURIE_MULT *
              (0.9 + this.rng() * 0.2) *
              critMult *
              (1 + attacker.attr.impact) *
              (1 + this.damageProps(attacker, defender) + this.prop(attacker, 'dechainement')) *
              this.classPower(attacker, defender) *
              this.markMult(defender) *
              this.lastStandMult(defender) *
              this.stanceMult(attacker, defender)
          )
        );

    if (!canExec && defender.vulnerable) {
      dmg = Math.round(dmg * 1.35);
      defender.vulnerable = false;
    }
    // La Furie s'annonce un tour à l'avance : une Garde levée en retient la moitié, puis cède.
    const heldByGuard = !canExec && (defender.guardActive || defender.aegisActive);
    if (heldByGuard) {
      dmg = Math.round(dmg * (defender.aegisActive ? BLOCKED_SHARE.dome : BLOCKED_SHARE.spell));
      defender.afterBlock = true;
      if (defender.combatClass.id === 'gladiateur') this.addClassCharge(defender, 1);
    }
    if (!canExec) dmg = this.temper(defender, dmg);

    defender.guardActive = false;
    // L'Exécution achève quoi qu'il arrive ; la Furie, elle, passe par la barrière de mana.
    if (canExec) defender.hp = Math.max(0, defender.hp - dmg);
    else this.applyDamageToFighter(defender, dmg);
    this.addRage(defender, 18);
    const postureBroken =
      !canExec && this.applyPostureDamage(defender, (48 + mastery.postureBonus) * this.postureMult(attacker), side);
    attacker.comboStreak += 1;
    if (side === 'left') {
      this.playerDamageDealt += dmg;
      this.playerCrits += 1;
      this.recordPlayerMasteryXp(attacker.activeWeapon, 14);
    } else {
      this.opponentDamageDealt += dmg;
    }

    const emitted: CombatEvent[] = [];
    emitted.push(
      this.pushEvent({
        actor: side,
        target: defender.side,
        type: canExec ? 'execution' : 'furie',
        weaponId: attacker.activeWeapon,
        damage: dmg,
        isCrit: !heldByGuard,
        isDodged: false,
        isBlocked: heldByGuard,
        isGuardBreak: !heldByGuard,
        isPostureBreak: postureBroken,
        isCounter: false,
        isDisarm: false,
        comboIndex: 1,
        comboTotal: 1,
        message: canExec
          ? `EXÉCUTION ! ${attacker.brute.name} achève ${defender.brute.name} (-${dmg} PV) !`
          : `${attacker.brute.name} déchaîne sa FURIE ! (-${dmg} PV)${heldByGuard ? (defender.aegisActive ? ' · L’Égide en retient l’essentiel' : ' · La Garde en retient la moitié') : ''}${postureBroken ? ' · POSTURE BRISÉE !' : ''}`,
      })
    );

    if (defender.hp <= 0) {
      emitted.push(this.finalizeKo(side, defender.side));
    }

    return emitted;
  }

  /**
   * Called by BattleDirector when the player lands a timed Active Perfect Parry
   * during an incoming enemy melee/heavy strike!
   * Refunds 85% of the incoming damage, grants +30% Furie, shatters 42 enemy Posture,
   * and returns an instant Riposte Counter event.
   */
  public registerPlayerPerfectParry(ev: CombatEvent): CombatEvent[] {
    if (ev.actor !== 'right' || ev.target !== 'left' || ev.isDodged || ev.isPerfectParry) {
      return [];
    }
    const prevDmg = ev.damage;
    const reducedDmg = prevDmg <= 14 ? 0 : Math.max(1, Math.round(prevDmg * 0.15));
    const refunded = Math.max(0, prevDmg - reducedDmg);

    // Undo any lethal KO caused by this event
    if (this.finished && this.winner === 'right' && this.left.hp === 0 && refunded > 0) {
      this.finished = false;
      this.winner = null;
      // Remove trailing KO event if present
      if (this.events.length > 0 && this.events[this.events.length - 1].type === 'ko') {
        this.events.pop();
      }
    }

    // Ce que la barrière avait encaissé lui revient ; seuls les PV perdus reviennent aux PV.
    const absorbed = ev.absorbed ?? 0;
    const hpBack = Math.min(refunded, prevDmg - absorbed);
    this.left.hp = Math.min(this.left.maxHp, this.left.hp + hpBack);
    this.left.manaShieldHp += refunded - hpBack;
    ev.absorbed = absorbed - (refunded - hpBack) || undefined;
    this.opponentDamageDealt = Math.max(0, this.opponentDamageDealt - refunded);

    const colosseumBonus = this.arenaId === 'colosseum' ? 1.2 : 1;
    this.grantRage(this.left, Math.round(30 * colosseumBonus));
    this.left.posture = Math.min(this.left.maxPosture, this.left.posture + 15);
    if (this.left.combatClass.id === 'gladiateur') {
      this.addClassCharge(this.left, 1);
    }
    this.left.comboStreak += 1;
    this.playerPerfectParries += 1;

    const postureBroken = this.applyPostureDamage(this.right, 28 * this.postureMult(this.left), 'left');
    this.left.afterBlock = true;

    ev.damage = reducedDmg;
    ev.isBlocked = true;
    ev.isPerfectParry = true;
    ev.isPostureBreak = postureBroken;
    ev.leftHpAfter = this.left.hp;
    ev.leftRageAfter = Math.round(this.left.rage);
    ev.leftPostureAfter = Math.round(this.left.posture);
    ev.rightPostureAfter = Math.round(this.right.posture);
    ev.leftStatusAfter = this.snapshotStatus(this.left);
    ev.comboStreakAfter = this.left.comboStreak;
    ev.message = postureBroken
      ? `PARADE PARFAITE ! Posture de ${this.right.brute.name} BRISÉE !`
      : `PARADE PARFAITE ! ${this.left.brute.name} dévie l’assaut (+30 Furie) !`;

    // Instant Riposte Counter!
    const followUp: CombatEvent[] = [];
    if (!this.finished && this.right.hp > 0) {
      const counterEv = this.resolveSingleStrike(this.left, this.right, false, true, false, 1, 1);
      followUp.push(counterEv);
      if (this.right.hp <= 0) {
        followUp.push(this.finalizeKo('left', 'right'));
      }
    }
    return followUp;
  }

  /**
   * Advances initiative until the next actor is ready.
   * In manual mode, if it is the player's turn (and not stunned/netted), sets
   * awaitingPlayerInput = true and returns any DoT tick events first.
   */
  public advanceOrStep(manualMode: boolean): CombatEvent[] {
    if (this.finished) return [];
    if (manualMode && this.awaitingPlayerInput) return [];
    if (!manualMode && !this.leftIntent) this.leftIntent = this.plan('left');

    // Safety cap
    if (this.turn > 85) {
      const winner: Side = this.left.hp >= this.right.hp ? 'left' : 'right';
      const loser: Side = winner === 'left' ? 'right' : 'left';
      this.getSide(loser).hp = 0;
      return [this.finalizeKo(winner, loser)];
    }

    const { actorSide, actorIsPet } = this.pickNextActor();
    const attacker = this.getSide(actorSide);
    const defender = this.getOpponent(actorSide);

    if (actorIsPet && attacker.petId && attacker.petHp > 0) {
      this.turn++;
      return this.executePetTurn(attacker, defender);
    }

    // Start-of-turn cooldowns, passive posture recovery, & DoT ticks
    attacker.guardActive = false;
    // Le dôme de l’Égide tient jusqu’au début du deuxième tour du lanceur.
    if (attacker.aegisTurns > 0) attacker.aegisTurns--;
    attacker.aegisActive = attacker.aegisTurns > 0;
    attacker.evadeBoost = false;
    if (actorSide === 'left') this.itemUsedThisTurn = false;
    // La posture choisie par le joueur entre deux tours prend maintenant.
    const chosen = this.conduct[actorSide];
    if (chosen !== 'ia') attacker.stance = chosen;
    attacker.posture = Math.min(attacker.maxPosture, attacker.posture + STANCES[attacker.stance].postureRegen);
    if (attacker.heavyCooldown > 0) attacker.heavyCooldown--;
    if (attacker.feintCooldown > 0) attacker.feintCooldown--;
    if (attacker.frostTurns > 0) attacker.frostTurns--;
    if (attacker.venomCoatTurns > 0) attacker.venomCoatTurns--;
    for (const key of Object.keys(attacker.spellCooldowns) as SkillId[]) {
      const v = attacker.spellCooldowns[key] ?? 0;
      if (v > 0) attacker.spellCooldowns[key] = v - 1;
    }
    // Mana ou Énergie : rendue à chaque tour, même étourdi.
    this.gainResource(attacker, attacker.resourceRegen);
    attacker.silencedNow = attacker.silencedTurns > 0;
    if (attacker.silencedTurns > 0) attacker.silencedTurns--;
    defender.silencedNow = false;
    if (attacker.markedTurns > 0) attacker.markedTurns--;
    if (attacker.unstoppableTurns > 0) attacker.unstoppableTurns--;
    if (attacker.stunImmunityTurns > 0) attacker.stunImmunityTurns--;

    this.maybeSpawnArenaRelic();

    const preEvents = this.applyDotTicks(attacker, defender);
    if (this.finished) return preEvents;

    // Récupération : des PV rendus au début de chacun de ses tours.
    const recovery = this.prop(attacker, 'recuperation');
    if (recovery > 0 && attacker.hp > 0 && attacker.hp < attacker.maxHp) {
      const heal = this.mend(attacker, Math.max(1, attacker.maxHp * recovery * (1 + attacker.attr.healing)));
      preEvents.push(
        this.pushEvent({
          actor: attacker.side,
          target: attacker.side,
          type: 'dot_tick',
          damage: 0,
          heal,
          weaponId: attacker.activeWeapon,
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `${attacker.brute.name} récupère (+${heal} PV).`,
        })
      );
    }

    // PHASE 2 DU CHAMPION PvE : se déclenche dès qu'un boss passe sous 50 % PV !
    if (
      attacker.brute.bossId &&
      !attacker.bossPhase2Triggered &&
      attacker.hp > 0 &&
      attacker.hp <= attacker.maxHp * 0.52
    ) {
      const profile = getChampionProfile(attacker.brute.bossId);
      if (profile) {
        attacker.bossPhase2Triggered = true;
        let heal = 0;
        let statusApplied: CombatEvent['statusApplied'];
        switch (profile.phase2Kind) {
          case 'rock_skin':
            attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 30);
            attacker.guardActive = true;
            this.grantRage(attacker, 25);
            break;
          case 'canyon_rain':
            defender.hunterMarks = Math.min(3, defender.hunterMarks + 2);
            this.addClassCharge(attacker, 2);
            attacker.evadeBoost = true;
            attacker.empowered = true;
            break;
          case 'inferno_surge':
            this.gainResource(attacker, 45);
            this.grantRage(attacker, 30);
            defender.burnTurns = Math.max(defender.burnTurns, 2);
            statusApplied = 'burn';
            break;
          case 'shadow_dance':
            this.addClassCharge(attacker, 2);
            attacker.evadeBoost = true;
            attacker.venomCoatTurns = Math.max(attacker.venomCoatTurns, 3);
            statusApplied = 'poison';
            break;
          case 'sacred_aegis':
            heal = this.mend(attacker, attacker.maxHp * 0.12);
            attacker.aegisActive = true;
            attacker.aegisTurns = Math.max(attacker.aegisTurns, 2);
            attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 35);
            break;
          case 'imperial_fury':
            this.addClassCharge(attacker, 3);
            this.grantRage(attacker, 40);
            attacker.unstoppableTurns = Math.max(attacker.unstoppableTurns, 2);
            attacker.empowered = true;
            attacker.stunnedTurns = 0;
            break;
          case 'absolute_blizzard':
            attacker.manaShieldHp = Math.max(attacker.manaShieldHp, Math.round(attacker.maxHp * 0.16));
            this.gainResource(attacker, 50);
            defender.frostTurns = Math.max(defender.frostTurns, 2);
            statusApplied = 'frost';
            break;
          case 'dragon_breath':
            heal = this.mend(attacker, attacker.maxHp * 0.1);
            this.grantRage(attacker, 40);
            attacker.empowered = true;
            defender.burnTurns = Math.max(defender.burnTurns, 2);
            statusApplied = 'burn';
            break;
          case 'time_stop':
            heal = this.mend(attacker, attacker.maxHp * 0.14);
            this.grantRage(attacker, 50);
            attacker.aegisActive = true;
            attacker.aegisTurns = Math.max(attacker.aegisTurns, 2);
            attacker.unstoppableTurns = Math.max(attacker.unstoppableTurns, 2);
            attacker.stunnedTurns = 0;
            break;
        }
        preEvents.push(
          this.pushEvent({
            actor: attacker.side,
            target: attacker.side,
            type: 'buff',
            fxLabel: `PHASE 2 · ${profile.phase2Name}`,
            fxColor: profile.sealColor,
            weaponId: attacker.activeWeapon,
            damage: 0,
            heal: heal > 0 ? heal : undefined,
            statusApplied,
            isCrit: false,
            isDodged: false,
            isBlocked: false,
            isCounter: false,
            isDisarm: false,
            comboIndex: 1,
            comboTotal: 1,
            message: `Phase 2 : ${attacker.brute.name} déchaîne ${profile.phase2Name} ! (${profile.phase2Desc})`,
          })
        );
      }
    }

    // Second Souffle : une fois par combat, sous 30 % de PV.
    if (
      !attacker.secondWindUsed &&
      this.hasSkill(attacker, 'second_souffle') &&
      attacker.hp > 0 &&
      attacker.hp < attacker.maxHp * 0.3
    ) {
      attacker.secondWindUsed = true;
      const heal = this.mend(attacker, attacker.maxHp * 0.18 * (1 + attacker.attr.healing));
      attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 30);
      preEvents.push(
        this.pushEvent({
          actor: actorSide,
          target: actorSide,
          type: 'buff',
          skillId: 'second_souffle',
          fxLabel: 'Second Souffle',
          fxColor: '#34D399',
          weaponId: attacker.activeWeapon,
          damage: 0,
          heal,
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `${attacker.brute.name} reprend son souffle (+${heal} PV, +30 Posture) !`,
        })
      );
    }

    // Regain : le même secours, apporté par l'équipement.
    const regain = attacker.regainUsed ? 0 : this.prop(attacker, 'regain');
    if (regain > 0 && attacker.hp > 0 && attacker.hp < attacker.maxHp * PROPERTY_RULES.secondWindBelow) {
      attacker.regainUsed = true;
      const heal = this.mend(attacker, attacker.maxHp * regain * (1 + attacker.attr.healing));
      preEvents.push(
        this.pushEvent({
          actor: actorSide,
          target: actorSide,
          type: 'buff',
          fxLabel: 'Regain',
          fxColor: '#4CB782',
          weaponId: attacker.activeWeapon,
          damage: 0,
          heal,
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `${attacker.brute.name} retrouve des forces (+${heal} PV) !`,
        })
      );
    }

    // Skip if stunned or netted (grant 1 full turn of hard-CC immunity after recovering)
    if (attacker.stunnedTurns > 0) {
      attacker.stunnedTurns--;
      attacker.stunImmunityTurns = Math.max(attacker.stunImmunityTurns, 2);
      this.planNext(actorSide, manualMode);
      return preEvents.length > 0 ? preEvents : this.advanceOrStep(manualMode);
    }
    if (attacker.nettedTurns > 0) {
      attacker.nettedTurns--;
      attacker.stunImmunityTurns = Math.max(attacker.stunImmunityTurns, 2);
      this.planNext(actorSide, manualMode);
      return preEvents.length > 0 ? preEvents : this.advanceOrStep(manualMode);
    }

    if (manualMode && actorSide === 'left') {
      this.awaitingPlayerInput = true;
      return preEvents;
    }

    this.turn++;
    const turnEvents = this.executeAutoTurn(attacker, defender);
    if (!this.finished) {
      this.planNext(actorSide, manualMode);
    }
    return [...preEvents, ...turnEvents];
  }

  /** Fin de tour : le camp qui vient de jouer prépare le suivant. En manuel, c'est le joueur qui décidera du sien. */
  private planNext(side: Side, manualMode: boolean): void {
    if (side === 'right') this.rightIntent = this.plan('right');
    else this.leftIntent = manualMode ? null : this.plan('left');
  }

  public stepTurn(): CombatEvent[] {
    return this.advanceOrStep(false);
  }

  private executeRelicPickup(picker: FighterCombatState): CombatEvent[] {
    if (!this.activeRelic) return [];
    const relic = this.activeRelic;
    this.activeRelic = null;
    let heal = 0;
    let message = '';

    if (relic.kind === 'vitality') {
      heal = this.mend(picker, picker.maxHp * 0.22);
      picker.posture = Math.min(picker.maxPosture, picker.posture + 25);
      message = `${picker.brute.name} saisit la Fiole de Vitalité (+${heal} PV, +25 Posture) !`;
    } else if (relic.kind === 'rage') {
      this.grantRage(picker, 45);
      message = `${picker.brute.name} absorbe l’Orbe de Furie (+45 Furie) !`;
    } else {
      picker.empowered = true;
      this.addRage(picker, 15);
      message = `${picker.brute.name} affûte sa lame (+35 % de dégâts au prochain coup) !`;
    }

    return [
      this.pushEvent({
        actor: picker.side,
        target: picker.side,
        type: 'relic_pickup',
        relicKind: relic.kind,
        weaponId: picker.activeWeapon,
        damage: 0,
        heal: heal > 0 ? heal : undefined,
        isCrit: false,
        isDodged: false,
        isBlocked: false,
        isCounter: false,
        isDisarm: false,
        comboIndex: 1,
        comboTotal: 1,
        message,
      }),
    ];
  }

  public executeManualAction(action: Pick<ManualAction, 'kind' | 'skillId' | 'weaponId'>): CombatEvent[] {
    if (this.finished || !this.awaitingPlayerInput) return [];
    this.awaitingPlayerInput = false;
    this.leftIntent = null;
    this.turn++;

    const attacker = this.left;
    const defender = this.right;

    if (action.kind === 'furie') {
      return this.triggerPlayerFurie();
    }

    if (action.kind === 'class_special') {
      if (attacker.silencedNow) return this.executeAttackSequence(attacker, defender, false);
      return this.executeClassSpecial(attacker, defender);
    }

    if (action.kind === 'grab_relic' && this.activeRelic) {
      return this.executeRelicPickup(attacker);
    }

    if (action.kind === 'guard') {
      attacker.guardActive = true;
      this.grantRage(attacker, 28);
      this.gainResource(attacker, RESOURCE[attacker.resourceKind].guard);
      attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 25);
      if (attacker.combatClass.id === 'gladiateur') {
        this.addClassCharge(attacker, 1);
      }
      return [
        this.pushEvent({
          actor: 'left',
          target: 'left',
          type: 'guard',
          weaponId: attacker.activeWeapon,
          damage: 0,
          statusApplied: 'guard',
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message:
            attacker.combatClass.id === 'gladiateur'
              ? `${attacker.brute.name} lève son Bastion (+1 Bastion, +25 Posture) !`
              : `${attacker.brute.name} lève sa Garde (+25 Posture, +28 Furie) !`,
        }),
      ];
    }

    if (action.kind === 'feint') {
      attacker.feintCooldown = 2;
      attacker.evadeBoost = true;
      attacker.initiative += FEINT_INITIATIVE;
      this.grantRage(attacker, 16);
      defender.exposed = true;
      if (attacker.combatClass.id === 'assassin') {
        this.addClassCharge(attacker, 1);
      }
      return [
        this.pushEvent({
          actor: 'left',
          target: 'right',
          type: 'feint',
          weaponId: attacker.activeWeapon,
          damage: 0,
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `FEINTE ! ${attacker.brute.name} esquive et EXPOSE ${defender.brute.name} (prochain coup CRITIQUE) !`,
        }),
      ];
    }

    if (action.kind === 'swap_weapon') {
      const emitted: CombatEvent[] = [];
      const nextW = action.weaponId ?? attacker.remainingWeapons[0];
      if (nextW) {
        const prevW = attacker.activeWeapon;
        attacker.remainingWeapons = attacker.remainingWeapons.filter((w) => w !== nextW);
        if (prevW) attacker.remainingWeapons.push(prevW);
        attacker.activeWeapon = nextW;
        emitted.push(
          this.pushEvent({
            actor: 'left',
            target: 'right',
            type: 'draw_weapon',
            weaponId: nextW,
            damage: 0,
            isCrit: false,
            isDodged: false,
            isBlocked: false,
            isCounter: false,
            isDisarm: false,
            comboIndex: 1,
            comboTotal: 1,
            message: `${attacker.brute.name} dégaine : ${WEAPONS[nextW].name} !`,
          })
        );
      }
      emitted.push(...this.executeAttackSequence(attacker, defender, false));
      return emitted;
    }

    if (action.kind === 'spell' && action.skillId) {
      // Sort impayable, en recharge ou sous silence : le tour part en attaque simple.
      if (!this.canCast(attacker, action.skillId, false)) return this.executeAttackSequence(attacker, defender, false);
      return this.executeActiveSkill(attacker, defender, action.skillId);
    }

    if (action.kind === 'heavy') {
      attacker.heavyCooldown = 2;
      return this.executeAttackSequence(attacker, defender, true);
    }

    return this.executeAttackSequence(attacker, defender, false);
  }

  /** Vitesse à laquelle la jauge de tour se remplit : la Rapidité, puis l'arme en main. */
  private speedOf(f: FighterCombatState): number {
    return f.attr.pace + (f.activeWeapon ? WEAPONS[f.activeWeapon].speedBonus : 2) * 0.75;
  }

  protected pickNextActor(): { actorSide: Side; actorIsPet: boolean } {
    for (let guard = 0; guard < 30; guard++) {
      const lFrostMult = this.left.frostTurns > 0 ? 0.85 : 1;
      const rFrostMult = this.right.frostTurns > 0 ? 0.85 : 1;

      const lSpeedRate = this.speedOf(this.left);
      const rSpeedRate = this.speedOf(this.right);

      // Un familier dont la jauge est pleine agit tout de suite. Avant, il passait après les deux
      // combattants : plus on montait en niveau, moins il trouvait de place (88 % des combats sans un
      // seul coup de dents au niveau 60).
      const readyPet = this.pickReadyPet();
      if (readyPet) return { actorSide: readyPet, actorIsPet: true };

      this.left.initiative += Math.max(8, lSpeedRate * lFrostMult);
      this.right.initiative += Math.max(8, rSpeedRate * rFrostMult);
      this.chargePet(this.left, lSpeedRate + rSpeedRate);
      this.chargePet(this.right, lSpeedRate + rSpeedRate);

      const actor = this.right.initiative > this.left.initiative ? this.right : this.left;
      if (actor.initiative >= 100) {
        actor.initiative -= 100;
        return { actorSide: actor.side, actorIsPet: false };
      }
    }
    return { actorSide: 'left', actorIsPet: false };
  }

  /** La jauge d'un familier suit le rythme du combat : il mord aussi souvent au niveau 60 qu'au niveau 10. */
  private chargePet(owner: FighterCombatState, fightPace: number): void {
    if (!owner.petId || owner.petHp <= 0) return;
    const speed = getPetSpeed(owner.petId, getPetLevel(owner.brute, owner.petId));
    owner.petInitiative += fightPace * (PET_RHYTHM.base + speed * PET_RHYTHM.perSpeed);
  }

  private pickReadyPet(): Side | null {
    const ready = [this.left, this.right].filter((f) => f.petId && f.petHp > 0 && f.petInitiative >= 100);
    if (ready.length === 0) return null;
    const next = ready.length === 2 && ready[1].petInitiative > ready[0].petInitiative ? ready[1] : ready[0];
    next.petInitiative -= 100;
    return next.side;
  }

  private applyDotTicks(victim: FighterCombatState, other: FighterCombatState): CombatEvent[] {
    const emitted: CombatEvent[] = [];
    // Les états profitent de l'Intelligence de celui qui les a posés et de la Contagion ; la Ténacité les réduit.
    const dotTalentMult =
      (1 + other.talentBonuses.dotDamageMult + other.attr.affliction + this.prop(other, 'contagion')) *
      (this.hasSkill(victim, 'cuir_tanne') ? 0.6 : 1) *
      (1 - this.prop(victim, 'tenacite')) *
      this.lastStandMult(victim);
    const siphon = this.prop(other, 'siphon');
    const drink = (dmg: number): number | undefined => {
      if (siphon <= 0 || other.hp <= 0) return undefined;
      return this.mend(other, Math.max(1, dmg * siphon * (1 + other.attr.healing)));
    };
    const venomMult = this.hasSkill(other, 'venin_persistant') ? 1.25 : 1;
    // Les PV d'un combattant ordinaire du niveau de celui qui les a posés (voir DOT_TICK_RATIO).
    const dotRefHp = getReferenceHp(other.brute.level) * this.classPower(other, victim);
    if (victim.burnTurns > 0 && victim.hp > 0) {
      victim.burnTurns--;
      const canyonBoost = this.arenaId === 'canyon' ? 1.15 : 1;
      const gearSpellBoost = 1 + this.spellBoostOf(other) * 0.5;
      const dmg = Math.max(3, Math.round(dotRefHp * DOT_TICK_RATIO.burn * canyonBoost * gearSpellBoost * dotTalentMult));
      victim.hp = Math.max(0, victim.hp - dmg);
      if (other.side === 'left') this.playerDamageDealt += dmg;
      else this.opponentDamageDealt += dmg;

      emitted.push(
        this.pushEvent({
          actor: other.side,
          target: victim.side,
          type: 'dot_tick',
          damage: dmg,
          heal: drink(dmg),
          statusApplied: 'burn',
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `Brûlure consume ${victim.brute.name} (-${dmg} PV) !`,
        })
      );
      if (victim.hp <= 0) {
        emitted.push(this.finalizeKo(other.side, victim.side));
        return emitted;
      }
    }

    if (victim.poisonTurns > 0 && victim.hp > 0) {
      victim.poisonTurns--;
      const dmg = Math.max(3, Math.round(dotRefHp * DOT_TICK_RATIO.poison * dotTalentMult * venomMult));
      victim.hp = Math.max(0, victim.hp - dmg);
      if (other.side === 'left') this.playerDamageDealt += dmg;
      else this.opponentDamageDealt += dmg;

      emitted.push(
        this.pushEvent({
          actor: other.side,
          target: victim.side,
          type: 'dot_tick',
          damage: dmg,
          heal: drink(dmg),
          statusApplied: 'poison',
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `Poison ronge ${victim.brute.name} (-${dmg} PV perce-armure) !`,
        })
      );
      if (victim.hp <= 0) {
        emitted.push(this.finalizeKo(other.side, victim.side));
        return emitted;
      }
    }

    if (victim.bleedTurns > 0 && victim.hp > 0) {
      victim.bleedTurns--;
      const dmg = Math.max(3, Math.round(dotRefHp * DOT_TICK_RATIO.bleed * dotTalentMult));
      victim.hp = Math.max(0, victim.hp - dmg);
      if (other.side === 'left') this.playerDamageDealt += dmg;
      else this.opponentDamageDealt += dmg;

      emitted.push(
        this.pushEvent({
          actor: other.side,
          target: victim.side,
          type: 'dot_tick',
          damage: dmg,
          heal: drink(dmg),
          statusApplied: 'bleed',
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `Saignement affaiblit ${victim.brute.name} (-${dmg} PV).`,
        })
      );
      if (victim.hp <= 0) {
        emitted.push(this.finalizeKo(other.side, victim.side));
      }
    }
    return emitted;
  }

  private shouldAiGrabRelic(attacker: FighterCombatState, defender: FighterCombatState): boolean {
    if (!this.activeRelic) return false;
    const hpRatio = attacker.hp / Math.max(1, attacker.maxHp);
    const oppHpRatio = defender.hp / Math.max(1, defender.maxHp);
    // Ne rate jamais un K.O. imminent pour ramasser une relique !
    if (oppHpRatio < 0.16) return false;
    if (this.activeRelic.kind === 'vitality') {
      if (hpRatio >= 0.85) return false;
      return this.rng() < (hpRatio < 0.5 ? 0.62 : 0.32);
    }
    if (this.activeRelic.kind === 'rage') {
      if (attacker.rage >= 95) return false;
      return this.rng() < (attacker.rage >= 55 ? 0.6 : 0.35);
    }
    // sharpen
    if (attacker.empowered) return false;
    return this.rng() < 0.5;
  }

  /** La meilleure arme restante pour CE combattant : dégâts de l'arme, qualité, forge et affinité avec ses caractéristiques. */
  private pickBestRemainingWeapon(attacker: FighterCombatState): WeaponId | null {
    if (attacker.remainingWeapons.length === 0) return null;
    const levelMult = getLevelWeaponMasteryMult(attacker.brute.level);
    let bestId = attacker.remainingWeapons[0];
    let bestScore = -1;
    for (const wId of attacker.remainingWeapons) {
      const def = WEAPONS[wId];
      if (!def) continue;
      const tier = attacker.brute.weaponUpgrades?.[wId] ?? 0;
      const own =
        ((def.minDmg + def.maxDmg) / 2) *
        (1 + tier * COMBAT_CAPS.weaponDamageBonusPerTier) *
        levelMult *
        getWeaponQualityMult(attacker.brute, wId);
      const score =
        (own + scalingValue(weaponScaling(def), attacker.effectiveStats) * (def.guaranteedDouble ? 0.72 : 1)) *
        (def.guaranteedDouble ? 1.6 : 1);
      if (score > bestScore) {
        bestScore = score;
        bestId = wId;
      }
    }
    return bestId;
  }

  private executeAutoTurn(attacker: FighterCombatState, defender: FighterCombatState): CombatEvent[] {
    const emitted: CombatEvent[] = [];

    // Jauge pleine : l'ordinateur déchaîne la Furie, comme le joueur peut le faire au bouton.
    if (attacker.rage >= 100) {
      attacker.lastAutoAction = 'heavy';
      return this.unleashFurie(attacker.side, false);
    }

    // Prise de Relique d'Arène intelligente selon la situation réelle (jamais de soin gâché à 100 % PV !)
    if (this.shouldAiGrabRelic(attacker, defender)) {
      attacker.lastAutoAction = 'spell';
      return this.executeRelicPickup(attacker);
    }

    // Chaque camp suit l'intention tirée à la fin de son tour précédent (l'annonce adverse reste
    // fiable, et le joueur en mode Auto ne réagit pas plus vite que l'adversaire).
    const intent =
      attacker.side === 'right' ? this.rightIntent : (this.leftIntent ?? this.rollIntent(attacker.side));
    if (
      intent.kind === 'spell' &&
      !intent.skillId &&
      !attacker.silencedNow &&
      attacker.classCharges >= attacker.combatClass.specialThreshold
    ) {
      attacker.lastAutoAction = 'spell';
      return this.executeClassSpecial(attacker, defender);
    }
    if (intent.kind === 'spell' && intent.skillId && this.canCast(attacker, intent.skillId)) {
      attacker.lastAutoAction = 'spell';
      return this.executeActiveSkill(attacker, defender, intent.skillId);
    }
    if (intent.kind === 'guard') {
      attacker.lastAutoAction = 'guard';
      attacker.guardActive = true;
      this.addRage(attacker, 24);
      this.gainResource(attacker, RESOURCE[attacker.resourceKind].guard);
      attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 25);
      if (attacker.combatClass.id === 'gladiateur') this.addClassCharge(attacker, 1);
      return [
        this.pushEvent({
          actor: attacker.side,
          target: attacker.side,
          type: 'guard',
          weaponId: attacker.activeWeapon,
          damage: 0,
          statusApplied: 'guard',
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `${attacker.brute.name} lève sa Garde (+25 Posture) !`,
        }),
      ];
    }

    // Feinte agile de l'IA (esquive accrue + expose pour un prochain coup critique spectaculaire)
    if (intent.label === 'Feinte' && attacker.feintCooldown === 0) {
      attacker.lastAutoAction = 'feint';
      attacker.feintCooldown = 2;
      attacker.evadeBoost = true;
      attacker.initiative += FEINT_INITIATIVE;
      this.grantRage(attacker, 16);
      defender.exposed = true;
      if (attacker.combatClass.id === 'assassin') {
        this.addClassCharge(attacker, 1);
      }
      return [
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'feint',
          weaponId: attacker.activeWeapon,
          damage: 0,
          isCrit: false,
          isDodged: false,
          isBlocked: false,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `FEINTE ! ${attacker.brute.name} feinte et EXPOSE ${defender.brute.name} (prochain coup CRITIQUE) !`,
        }),
      ];
    }

    // Si désarmé, dégaine immédiatement sa MEILLEURE arme restante !
    if (!attacker.activeWeapon && attacker.remainingWeapons.length > 0 && this.rng() < 0.92) {
      const drawn = this.pickBestRemainingWeapon(attacker);
      if (drawn) {
        attacker.remainingWeapons = attacker.remainingWeapons.filter((w) => w !== drawn);
        attacker.activeWeapon = drawn;
        emitted.push(
          this.pushEvent({
            actor: attacker.side,
            target: defender.side,
            type: 'draw_weapon',
            weaponId: drawn,
            damage: 0,
            isCrit: false,
            isDodged: false,
            isBlocked: false,
            isCounter: false,
            isDisarm: false,
            comboIndex: 1,
            comboTotal: 1,
            message: `${attacker.brute.name} dégaine : ${WEAPONS[drawn].name} !`,
          })
        );
      }
    }

    const useHeavy = intent.kind === 'heavy' && attacker.heavyCooldown === 0;
    if (useHeavy) attacker.heavyCooldown = 2;
    attacker.lastAutoAction = useHeavy ? 'heavy' : 'strike';

    emitted.push(...this.executeAttackSequence(attacker, defender, useHeavy));
    return emitted;
  }

  /**
   * Executes each class's unmistakable signature gameplay mechanic!
   */
  private executeClassSpecial(
    attacker: FighterCombatState,
    defender: FighterCombatState
  ): CombatEvent[] {
    const cls = attacker.combatClass;
    const charges = Math.max(cls.specialThreshold, attacker.classCharges);
    attacker.classCharges = 0;
    if (cls.id === 'archer') defender.hunterMarks = 0;

    const mastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    // ce que l'arme tenue apporte ; sa maîtrise compte plus bas, sur tout le coup
    const held = this.heldWeapon(attacker, WEAPON_SHARE.special) / mastery.damageMult;
    const chargeMult = 1 + (charges - cls.specialThreshold) * 0.16;
    // Réglage par classe, et une partie de l'armure de la cible s'applique aux spéciaux
    // (ils l'ignoraient totalement et pesaient jusqu'à 37 % des dégâts d'une classe).
    // Le spécial est toujours critique : il profite de vos dégâts critiques (référence : × 1,5).
    const specialPower =
      (cls.specialDmgMult ?? 1) *
      this.classPower(attacker, defender) *
      this.intPower(attacker) *
      this.markMult(defender) *
      this.lastStandMult(defender) *
      this.stanceMult(attacker, defender) *
      (defender.aegisActive ? BLOCKED_SHARE.dome : 1) *
      (this.critProfile(attacker, { ranged: cls.id === 'archer' }).mult / 1.5) *
      (1 + this.damageProps(attacker, defender) + this.prop(attacker, 'surcharge'));
    const st = attacker.effectiveStats;
    const weaponSc = this.scalingOf(attacker);
    const healMult = 1 + attacker.attr.healing;
    const postureMult = this.postureMult(attacker);
    const defenderDr = this.armorOf(defender);
    const specialArmor = 1 - defenderDr * SPECIAL_ARMOR_SHARE;
    const emitted: CombatEvent[] = [];

    const recordDmg = (dmg: number, crit = false) => {
      if (attacker.side === 'left') {
        this.playerDamageDealt += dmg;
        if (crit) this.playerCrits++;
        this.recordPlayerMasteryXp(attacker.activeWeapon, 12);
      } else {
        this.opponentDamageDealt += dmg;
      }
    };

    const spellMit = this.spellResistMult(defender, attacker);

    if (cls.id === 'gladiateur') {
      const raw = Math.round(
        (20 * held + techniqueValue({ strength: 1.02 }, weaponSc, st)) *
          chargeMult *
          mastery.damageMult *
          cls.meleeDmgMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, this.temper(defender, Math.max(7, raw)));
      const heal = this.mend(attacker, attacker.maxHp * 0.1 * healMult);
      const stunned = this.rng() < 0.55 && this.tryControl(defender);
      if (stunned) defender.stunnedTurns = Math.max(defender.stunnedTurns, 1);
      attacker.guardActive = true;
      attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 28);
      const postureBroken = this.applyPostureDamage(defender, 38 * postureMult, attacker.side);
      recordDmg(dmg, true);
      emitted.push(
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'shield_charge',
          weaponId: attacker.activeWeapon,
          damage: dmg,
          heal,
          statusApplied: stunned ? 'stun' : 'guard',
          isCrit: true,
          isDodged: false,
          isBlocked: false,
          isGuardBreak: true,
          isPostureBreak: postureBroken,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `ASSAUT DU BASTION ! ${attacker.brute.name} percute ${defender.brute.name} (-${dmg} PV · +${heal} PV${stunned ? ' · Étourdi' : ''}) !`,
        })
      );
    } else if (cls.id === 'berserker') {
      const wasGuarding = defender.guardActive;
      defender.guardActive = false;
      const raw = Math.round(
        (22 * held + techniqueValue({ strength: 1.12 }, weaponSc, st)) *
          chargeMult *
          mastery.damageMult *
          cls.meleeDmgMult *
          (wasGuarding ? 1.25 : 1) *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, this.temper(defender, Math.max(8, raw)));
      const heal = this.mend(attacker, (attacker.maxHp - attacker.hp) * BLOOD_HEAL_SHARE * healMult);
      const postureBroken = this.applyPostureDamage(defender, 44 * postureMult, attacker.side);
      recordDmg(dmg, true);
      emitted.push(
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'blood_whirl',
          weaponId: attacker.activeWeapon,
          damage: dmg,
          heal,
          statusApplied: 'bleed',
          isCrit: true,
          isDodged: false,
          isBlocked: false,
          isGuardBreak: true,
          isGuardShatter: wasGuarding,
          isPostureBreak: postureBroken,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `FUREUR SANGUINAIRE ! ${attacker.brute.name} déchaîne sa Frénésie (-${dmg} PV, +${heal} PV) !`,
        })
      );
      defender.bleedTurns = Math.max(defender.bleedTurns, 2);
    } else if (cls.id === 'archer') {
      const raw = Math.round(
        (17 * held + techniqueValue({ agility: 0.72, speed: 0.3 }, weaponSc, st)) *
          chargeMult *
          mastery.damageMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, this.temper(defender, Math.max(7, raw)));
      attacker.evadeBoost = true;
      defender.bleedTurns = Math.max(defender.bleedTurns, 2);
      recordDmg(dmg, true);
      emitted.push(
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'arrow_volley',
          weaponId: attacker.activeWeapon,
          damage: dmg,
          statusApplied: 'bleed',
          isCrit: true,
          isDodged: false,
          isBlocked: false,
          isGuardBreak: true,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 3,
          message: `SALVE PERFORANTE ! ${attacker.brute.name} crible les Marques (-${dmg} PV · Bond arrière) !`,
        })
      );
    } else if (cls.id === 'arcaniste') {
      const spellMult = (1 + this.spellBoostOf(attacker)) * cls.spellDmgMult;
      const raw = Math.round(
        (15 * held + techniqueValue({ intelligence: 0.6 }, weaponSc, st)) *
          spellMult *
          SPELL_SCHOOL_SCALE.arcane *
          chargeMult *
          spellMit *
          specialPower
      );
      const dmg = this.applyDamageToFighter(defender, this.temper(defender, Math.max(6, raw)));
      const barrier = Math.round(attacker.maxHp * 0.12 * healMult);
      attacker.manaShieldHp = Math.min(Math.round(attacker.maxHp * 0.22), attacker.manaShieldHp + barrier);
      defender.burnTurns = Math.max(defender.burnTurns, 2);
      recordDmg(dmg, true);
      emitted.push(
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'arcane_meteor',
          weaponId: attacker.activeWeapon,
          damage: dmg,
          statusApplied: 'burn',
          isCrit: true,
          isDodged: false,
          isBlocked: false,
          isGuardBreak: true,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 1,
          message: `SURCHARGE COSMIQUE ! Météore (-${dmg} PV) et Barrière de Mana (+${barrier}) !`,
        })
      );
    } else {
      // Assassin: Shadow Step behind enemy + double critical slash + Bleed
      const raw = Math.round(
        (20 * held + techniqueValue({ agility: 0.78, speed: 0.5 }, weaponSc, st)) *
          chargeMult *
          mastery.damageMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, this.temper(defender, Math.max(8, raw)));
      defender.bleedTurns = Math.max(defender.bleedTurns, 3);
      attacker.evadeBoost = true;
      recordDmg(dmg, true);
      emitted.push(
        this.pushEvent({
          actor: attacker.side,
          target: defender.side,
          type: 'shadow_step',
          weaponId: attacker.activeWeapon,
          damage: dmg,
          statusApplied: 'bleed',
          isCrit: true,
          isDodged: false,
          isBlocked: false,
          isGuardBreak: true,
          isCounter: false,
          isDisarm: false,
          comboIndex: 1,
          comboTotal: 2,
          message: `ÉVISCÉRATION FANTÔME ! ${attacker.brute.name} se téléporte dans le dos (-${dmg} PV · Saignement) !`,
        })
      );
    }

    this.addRage(attacker, 18);
    attacker.afterSpell = true;
    if (defender.hp <= 0) {
      emitted.push(this.finalizeKo(attacker.side, defender.side));
    }
    return emitted;
  }

  /**
   * Lance un sort ou une technique à partir de sa fiche (spells.ts) : une seule règle pour tous,
   * avec les chiffres que la fiche affiche au joueur.
   */
  private executeActiveSkill(
    attacker: FighterCombatState,
    defender: FighterCombatState,
    skillId: SkillId
  ): CombatEvent[] {
    const spec = SPELL_SPECS[skillId];
    if (!spec) return this.executeAttackSequence(attacker, defender, false);
    const emitted: CombatEvent[] = [];
    const cls = attacker.combatClass;
    const st = attacker.effectiveStats;

    // La réserve compte avant d'être payée ; une fiole, elle, ne dépend de rien.
    const reserve = spec.cost > 0 ? reservePower(attacker.resource) : 1;
    attacker.resource = Math.max(0, attacker.resource - this.costOf(attacker, spec.cost));
    if (spec.once) attacker.usedSkills[skillId] = true;
    if (spec.cooldown) attacker.spellCooldowns[skillId] = spec.cooldown;

    const wasGuarding = defender.guardActive;
    const underDome = defender.aegisActive;
    let dmg = 0;
    /** PV vraiment retirés à la cible : on ne boit pas une barrière */
    let drawn = 0;
    let heal = 0;
    let barrier = 0;
    let blockedByDome = false;
    let heldByGuard = false;
    let isGuardShatter = false;
    let isPostureBreak = false;
    let isDisarm = false;
    let isResisted = false;
    let echoed = false;
    let isCrit = false;
    const procs: PropertyId[] = [];
    let disarmedWeapon: WeaponId | undefined;
    const tags: string[] = [];
    let status: CombatEvent['statusApplied'];

    if (spec.dmg) {
      const d = spec.dmg;
      // Les dégâts propres de l'arme tenue, puis les caractéristiques, moitié selon elle, moitié selon la technique.
      const base =
        d.base * this.heldWeapon(attacker, WEAPON_SHARE.technique) +
        techniqueValue(
          { strength: d.str, agility: d.agi, speed: d.spd, intelligence: (d.ap ?? 0) * INTELLIGENCE.arcanePower },
          this.scalingOf(attacker),
          st
        ) +
        (d.rand ? Math.floor(this.rng() * d.rand) : 0);
      let boost = this.spellBoostOf(attacker, spec.school === 'arcane');
      let mult = (spec.power ?? 1) * reserve * SPELL_SCHOOL_SCALE[spec.school] * SPELL_CLASS_SCALE[cls.id];
      if (spec.school === 'arcane') {
        boost += cls.id === 'arcaniste' ? attacker.classCharges * 0.04 : 0;
        mult *= cls.spellDmgMult * getSpellLevelGrowth(attacker.brute.level);
        if (this.hasSkill(attacker, 'embrasement') && defender.burnTurns > 0) mult *= 1.12;
        if (this.hasSkill(attacker, 'echo_arcanique') && this.rng() < 0.22) {
          mult *= 1.4;
          echoed = true;
        }
      } else if (spec.school === 'melee') {
        mult *= cls.meleeDmgMult * (1 + attacker.talentBonuses.meleeDmgMult);
      } else if (spec.school === 'ranged') {
        mult *= cls.rangedDmgMult * (1 + attacker.setBonuses.rangedDmgBonus + attacker.talentBonuses.rangedDmgMult);
      }
      mult *= (1 + boost) * this.intPower(attacker) * this.classPower(attacker, defender) * this.spellResistMult(defender, attacker) * this.markMult(defender);
      mult *= this.stanceMult(attacker, defender);

      // Garde et dôme de l'Égide : seuls les sorts perforants les ignorent.
      if (underDome && spec.guard !== 'pierce') {
        mult *= BLOCKED_SHARE.dome;
        blockedByDome = true;
      } else if (wasGuarding) {
        if (spec.guard === 'break') {
          mult *= spec.guardFactor ?? 1.25;
          isGuardShatter = true;
        } else if (spec.guard !== 'pierce') {
          mult *= BLOCKED_SHARE.spell;
          heldByGuard = true;
          defender.afterBlock = true;
          if (defender.combatClass.id === 'gladiateur') this.addClassCharge(defender, 1);
        }
      }

      if (spec.executeBonus) mult *= 1 + spec.executeBonus * (1 - defender.hp / Math.max(1, defender.maxHp));
      if (
        spec.vsControlled &&
        (defender.stunnedTurns > 0 || defender.nettedTurns > 0 || defender.frostTurns > 0 || defender.vulnerable)
      ) {
        mult *= 1 + spec.vsControlled;
      }
      if (spec.vsAfflicted && (defender.bleedTurns > 0 || defender.burnTurns > 0 || defender.poisonTurns > 0)) {
        mult *= 1 + spec.vsAfflicted;
      }
      if (spec.perCharge) mult *= 1 + spec.perCharge * attacker.classCharges;
      if (defender.vulnerable) {
        mult *= 1.35;
        defender.vulnerable = false;
      }
      if (attacker.empowered) {
        mult *= 1.35;
        attacker.empowered = false;
      }
      let props = this.damageProps(attacker, defender);
      const resonance = attacker.afterStrike ? this.prop(attacker, 'resonance') : 0;
      if (resonance > 0) {
        props += resonance;
        procs.push('resonance');
      }
      attacker.afterStrike = false;
      mult *= (1 + props) * this.lastStandMult(defender);
      // Critique assuré pour certaines techniques, sinon les chances habituelles du combattant.
      const crit = this.critProfile(attacker, { ranged: spec.school === 'ranged' });
      if (spec.crit) {
        isCrit = true;
        mult *= crit.mult / 1.5;
      } else {
        mult *= SPELL_CRIT_NORM;
        if (this.rng() < crit.chance) {
          isCrit = true;
          mult *= crit.mult;
        }
      }
      dmg = this.temper(defender, Math.max(d.min ?? 2, Math.round(base * mult)));
      const before = defender.hp;
      this.applyDamageToFighter(defender, dmg);
      drawn = before - defender.hp;
    }
    attacker.afterSpell = true;

    // États laissés sur la cible.
    if (spec.bleed) {
      defender.bleedTurns = Math.max(defender.bleedTurns, spec.bleed);
      status = 'bleed';
      tags.push('Saignement');
    }
    if (spec.poison) {
      defender.poisonTurns = Math.max(defender.poisonTurns, spec.poison + (this.hasSkill(attacker, 'venin_persistant') ? 1 : 0));
      status = 'poison';
      tags.push('Poison');
    }
    if (spec.burn) {
      defender.burnTurns = Math.max(defender.burnTurns, spec.burn + (this.hasSkill(attacker, 'embrasement') ? 1 : 0));
      status = 'burn';
      tags.push('Brûlure');
    }
    if (spec.frost) {
      defender.frostTurns = Math.max(defender.frostTurns, spec.frost);
      status = 'frost';
      tags.push('Givre');
    }
    if (!underDome && (isGuardShatter || spec.stripGuard)) defender.guardActive = false;
    else isGuardShatter = false;

    if (spec.posture) {
      const scale = spec.postureScales
        ? 1 + cls.guardBreakBonus + attacker.setBonuses.guardBreakBonus + attacker.talentBonuses.guardBreakBonus
        : 1;
      isPostureBreak = this.applyPostureDamage(defender, spec.posture * scale * this.postureMult(attacker), attacker.side);
    }

    // Contrôles : la cible peut y résister.
    if (spec.mark) {
      defender.markedTurns = spec.mark.turns + 1;
      defender.markBonus = spec.mark.bonus;
      status = 'mark';
      tags.push('Marqué');
    }
    if (spec.disarm && defender.activeWeapon) {
      const holdsOn = this.hasSkill(defender, 'maitre_armes') && this.rng() < 0.5;
      if (!holdsOn && this.tryControl(defender)) {
        isDisarm = true;
        disarmedWeapon = defender.activeWeapon;
        defender.activeWeapon = null;
        if (attacker.side === 'left') this.playerDisarms++;
        tags.push('Désarmé');
      } else {
        isResisted = true;
      }
    }
    if (spec.silence) {
      if (this.tryControl(defender)) {
        defender.silencedTurns = Math.max(defender.silencedTurns, spec.silence);
        status = 'silence';
        tags.push('Silence');
      } else {
        isResisted = true;
      }
    }
    if (spec.net) {
      if (this.tryControl(defender, true)) {
        defender.nettedTurns = Math.max(defender.nettedTurns, spec.net);
        status = 'net';
        tags.push('Immobilisé');
      } else {
        isResisted = true;
      }
    }
    if (spec.stun && !(spec.stunIfNoBreak && isPostureBreak) && this.rng() < spec.stun) {
      if (this.tryControl(defender, true)) {
        defender.stunnedTurns = Math.max(defender.stunnedTurns, 1);
        status = 'stun';
        tags.push('Étourdi');
      } else {
        isResisted = true;
      }
    }
    if (spec.expose) defender.exposed = true;
    if (spec.vulnerable) defender.vulnerable = true;

    // Effets sur le lanceur.
    if (spec.selfDmg) attacker.hp = Math.max(1, attacker.hp - Math.max(1, Math.round(attacker.hp * spec.selfDmg)));
    const healMult = 1 + attacker.attr.healing;
    if (spec.healRatio) heal += attacker.maxHp * spec.healRatio * healMult;
    if (spec.healFromDmg && drawn > 0) heal += Math.max(1, drawn * spec.healFromDmg * healMult);
    if (heal > 0) heal = this.mend(attacker, heal);
    if (spec.barrier) {
      const power = (spec.power ?? 1) * healMult * reserve;
      barrier = Math.round(attacker.maxHp * spec.barrier * (1 + this.spellBoostOf(attacker) * 0.3) * power);
      attacker.manaShieldHp = Math.min(
        Math.round(attacker.maxHp * (spec.barrierCap ?? spec.barrier) * power),
        attacker.manaShieldHp + barrier
      );
    }
    if (spec.guardSelf) {
      attacker.guardActive = true;
      if (!status) status = 'guard';
    }
    if (spec.aegisTurns) {
      attacker.aegisActive = true;
      attacker.aegisTurns = spec.aegisTurns;
    }
    if (spec.evade) attacker.evadeBoost = true;
    if (spec.cleanse) {
      attacker.burnTurns = 0;
      attacker.bleedTurns = 0;
      attacker.poisonTurns = 0;
      attacker.frostTurns = 0;
    }
    if (spec.unstoppable) attacker.unstoppableTurns = spec.unstoppable;
    if (spec.empower) attacker.empowered = true;
    if (spec.postureSelf) attacker.posture = Math.min(attacker.maxPosture, attacker.posture + spec.postureSelf);
    if (spec.venomCoat) attacker.venomCoatTurns = Math.max(attacker.venomCoatTurns, spec.venomCoat);
    if (spec.initiative) attacker.initiative += spec.initiative;
    if (spec.charges) this.addClassCharge(attacker, spec.charges, defender);

    if (spec.dmg) {
      this.addRage(attacker, 14 + cls.spellRageBonus);
      this.addRage(defender, 14);
    }
    if (spec.rage) this.addRage(attacker, spec.rage);
    if (spec.rageGrant) this.grantRage(attacker, spec.rageGrant);

    if (attacker.side === 'left') {
      this.playerDamageDealt += dmg;
      if (isCrit) this.playerCrits++;
      if (dmg > 0) this.recordPlayerMasteryXp(attacker.activeWeapon, 8);
    } else {
      this.opponentDamageDealt += dmg;
    }

    const bits: string[] = [];
    if (dmg > 0) bits.push(`-${dmg} PV`);
    if (heal > 0) bits.push(`+${heal} PV`);
    if (barrier > 0) bits.push(`barrière de ${barrier} PV`);
    bits.push(...tags);
    let message = spec.text(attacker.brute.name, defender.brute.name);
    message += bits.length > 0 ? ` (${bits.join(' · ')}) !` : ' !';
    if (echoed) message += ' Écho arcanique !';
    if (blockedByDome) message += ' L’Égide en retient l’essentiel.';
    if (heldByGuard) message += ' La Garde en retient la moitié.';
    if (isGuardShatter) message += ' GARDE BRISÉE !';
    if (isPostureBreak) message += ' POSTURE BRISÉE !';
    if (isResisted) message += ` ${defender.brute.name} résiste !`;

    const onSelf =
      spec.event === 'potion' || spec.event === 'aegis' || spec.event === 'mana_barrier' || spec.event === 'buff';
    emitted.push(
      this.pushEvent({
        actor: attacker.side,
        target: onSelf ? attacker.side : defender.side,
        type: spec.event,
        skillId,
        weaponId: attacker.activeWeapon,
        damage: dmg,
        heal: heal > 0 ? heal : undefined,
        statusApplied: status,
        isCrit,
        isDodged: false,
        isBlocked: blockedByDome || heldByGuard,
        isGuardBreak: spec.guard === 'pierce' || spec.guard === 'break',
        isGuardShatter,
        isPostureBreak,
        isCounter: false,
        isDisarm,
        disarmedWeapon,
        isResisted: isResisted || undefined,
        comboIndex: 1,
        comboTotal: spec.hits ?? 1,
        fxLabel: SKILLS[skillId]?.name ?? spec.label,
        fxColor: spec.color,
        fxTint: spec.tint,
        fxProjectile: spec.projectile,
        procs: procs.length > 0 ? procs : undefined,
        message,
      })
    );
    if (defender.hp <= 0) emitted.push(this.finalizeKo(attacker.side, defender.side));
    return emitted;
  }

  /** Part des dégâts d'un coup d'arme rendue en PV. */
  private lifestealOf(f: FighterCombatState): number {
    return share(
      (this.hasSkill(f, 'vampirisme') ? PASSIVE_POINTS.vampirisme.lifestealRatio : 0) +
        (this.hasSkill(f, 'soif_sang') ? PASSIVE_POINTS.soif_sang.lifestealRatio : 0) +
        (f.combatClass.id === 'berserker' ? f.classCharges * CHARGE_POINTS.frenzyLifesteal : 0) +
        f.gearBonuses.lifestealRatio +
        (f.activeWeapon ? WEAPONS[f.activeWeapon].lifestealRatio ?? 0 : 0)
    );
  }

  /** Chance d'enchaîner un deuxième coup d'arme. */
  private comboChance(f: FighterCombatState): number {
    const weapon = f.activeWeapon ? WEAPONS[f.activeWeapon] : null;
    return share(
      (weapon ? weapon.comboChance : 0.24) +
        getWeaponMasteryBonuses(f.brute, f.activeWeapon).comboBonus +
        f.combatClass.comboBonus +
        (f.gearBonuses.hasShield ? -f.gearBonuses.comboPenalty : NO_SHIELD_BONUS.comboBonus) +
        (this.hasSkill(f, 'tornade') ? PASSIVE_POINTS.tornade.comboBonus : 0) +
        (weapon?.type === 'ranged' && this.hasSkill(f, 'tir_jumele') ? PASSIVE_POINTS.tir_jumele.comboBonus : 0) +
        f.attr.combo
    );
  }

  /** Chance d'esquiver un coup d'arme : l'esquive du défenseur, puis la précision de l'attaquant. */
  private dodgeChance(defender: FighterCombatState, attacker: FighterCombatState, isHeavy: boolean): number {
    return Math.max(
      0.03,
      share(
        BASE_CHANCE.dodge +
          defender.gearBonuses.dodgeBonus +
          defender.combatClass.dodgeBonus +
          (defender.combatClass.id === 'assassin' ? defender.classCharges * CHARGE_POINTS.shadowDodge : 0) +
          getWeaponMasteryBonuses(defender.brute, defender.activeWeapon).dodgeBonus +
          (this.hasSkill(defender, 'felin') ? PASSIVE_POINTS.felin.dodgeBonus : 0) +
          (this.hasSkill(defender, 'ombre_fuyante') ? PASSIVE_POINTS.ombre_fuyante.dodgeBonus : 0) +
          defender.attr.dodge -
          attacker.combatClass.accuracyBonus -
          (isHeavy ? 0.04 : 0)
      ) *
        (1 - attacker.attr.precision)
    );
  }

  /** Chance de parer un coup d'arme sans avoir levé sa garde. */
  private passiveBlock(defender: FighterCombatState): number {
    return share(
      0.06 +
        (this.hasSkill(defender, 'mur_acier') ? PASSIVE_POINTS.mur_acier.blockBonus : 0) +
        defender.gearBonuses.blockBonus +
        defender.combatClass.blockBonus +
        getWeaponMasteryBonuses(defender.brute, defender.activeWeapon).blockBonus +
        (defender.activeWeapon ? WEAPONS[defender.activeWeapon].blockBonus : 0)
    );
  }

  /**
   * Ce que donne en moyenne un coup d'arme sur cet adversaire, esquive, parade, critiques et enchaînements compris.
   * Sert au combattant qui décide seul : ce qui multiplie aussi bien les coups que les sorts n'y figure pas.
   */
  /** Ce que l'arme tenue vaut par elle-même : ses dégâts, sa forge, sa qualité, sa maîtrise. */
  private weaponOwn(f: FighterCombatState): number {
    const id = f.activeWeapon;
    const weapon = id ? WEAPONS[id] : null;
    const level = getLevelWeaponMasteryMult(f.brute.level);
    if (!id || !weapon) return 9 * level;
    return (
      ((weapon.minDmg + weapon.maxDmg) / 2) *
      (1 + (f.brute.weaponUpgrades?.[id] ?? 0) * COMBAT_CAPS.weaponDamageBonusPerTier) *
      level *
      getWeaponMasteryBonuses(f.brute, id).damageMult *
      getWeaponQualityMult(f.brute, id) *
      (1 + f.sealBonuses.weaponDamagePct)
    );
  }

  /** La même, pour une technique ou un spécial : deux lames comptent pour deux, et `share` points de base la prennent une fois. */
  private heldWeapon(f: FighterCombatState, share: number): number {
    return (this.weaponOwn(f) * (f.activeWeapon && WEAPONS[f.activeWeapon]?.guaranteedDouble ? 1.6 : 1)) / share;
  }

  private expectedStrike(attacker: FighterCombatState, defender: FighterCombatState, isHeavy: boolean): number {
    const cls = attacker.combatClass;
    const weapon = attacker.activeWeapon ? WEAPONS[attacker.activeWeapon] : null;
    const own = this.weaponOwn(attacker);
    const stats =
      (scalingValue(weaponScaling(weapon), attacker.effectiveStats) + attacker.maxHp * this.prop(attacker, 'poids')) *
      (weapon?.guaranteedDouble ? 0.72 : 1);
    const kind =
      weapon?.type === 'arcane'
        ? (1 + this.spellBoostOf(attacker, true) * 0.5) * cls.arcaneDmgMult * (weapon.melee ? ARCANE_MELEE_MULT : ARCANE_SHOT_MULT)
        : weapon?.type === 'ranged'
        ? cls.rangedDmgMult * (1 + attacker.setBonuses.rangedDmgBonus + attacker.talentBonuses.rangedDmgMult)
        : cls.meleeDmgMult * (1 + attacker.talentBonuses.meleeDmgMult);
    const chargeStep = cls.id === 'berserker' ? 0.05 : cls.id === 'archer' && weapon?.type !== 'ranged' ? 0 : 0.04;
    const charges = cls.id === 'archer' ? defender.hunterMarks : cls.id === 'assassin' ? 0 : attacker.classCharges;
    const passives =
      (weapon && this.hasSkill(attacker, 'maitre_armes') ? 1.22 : 1) *
      (weapon && this.hasSkill(attacker, 'force_herculeenne') ? 1.12 : 1) *
      (this.hasSkill(attacker, 'rage_berserk') ? 1 + Math.max(0, 1 - attacker.hp / Math.max(1, attacker.maxHp)) * 0.35 : 1) *
      (attacker.comboStreak >= 5 ? 1.25 : attacker.comboStreak >= 3 ? 1.15 : 1) *
      (attacker.frostTurns > 0 ? 0.8 : 1);
    const props =
      this.prop(attacker, 'elan') * attacker.momentum +
      (isHeavy ? this.prop(attacker, 'cogneur') : 0) +
      (attacker.afterDodge ? this.prop(attacker, 'contretemps') : 0) +
      (attacker.afterBlock ? this.prop(attacker, 'represailles') : 0) +
      (attacker.afterSpell ? this.prop(attacker, 'lame_sort') : 0);

    const crit = this.critProfile(attacker, { heavy: isHeavy, ranged: weapon?.type === 'ranged' });
    const critChance = defender.exposed ? 1 : crit.chance;
    const melee = !weapon || (weapon.type !== 'ranged' && weapon.type !== 'arcane') || Boolean(weapon.melee);
    const parried =
      isHeavy || weapon?.guardBreak || defender.exposed
        ? 0
        : this.passiveBlock(defender) * (melee ? 1 - attacker.attr.precision * 0.6 : defender.gearBonuses.hasShield ? 0.6 : 0);
    const kept = defender.gearBonuses.hasShield ? BLOCKED_SHARE.shield : BLOCKED_SHARE.weapon;
    const landed = (1 - parried) * (1 + critChance * (crit.mult - 1)) + parried * kept * (1 - defender.attr.guard);
    const combo = isHeavy ? 0 : this.comboChance(attacker);
    const blows = isHeavy
      ? this.arenaId === 'canyon'
        ? 1.56
        : 1.38
      : weapon?.guaranteedDouble
      ? 1.68 + combo * 0.41
      : 1 + combo * 0.78 + combo * combo * 0.33;
    const dodged = defender.nettedTurns > 0 ? 0 : this.dodgeChance(defender, attacker, isHeavy);
    return (
      (own + stats) *
      kind *
      (1 + charges * chargeStep) *
      passives *
      (1 + props) *
      (1 + attacker.attr.impact) *
      landed *
      blows *
      (1 - dodged) *
      (1 - this.armorOf(defender))
    );
  }

  /** Ce que donne en moyenne une technique offensive sur cet adversaire, réserve comprise, sans les états qu'elle laisse. Même échelle qu'expectedStrike. */
  private expectedSpell(attacker: FighterCombatState, defender: FighterCombatState, spec: SpellSpec): number {
    const cls = attacker.combatClass;
    const d = spec.dmg;
    if (!d) return 0;
    const base =
      d.base * this.heldWeapon(attacker, WEAPON_SHARE.technique) +
      techniqueValue(
        { strength: d.str, agility: d.agi, speed: d.spd, intelligence: (d.ap ?? 0) * INTELLIGENCE.arcanePower },
        this.scalingOf(attacker),
        attacker.effectiveStats
      ) +
      (d.rand ?? 0) / 2;
    const next = Math.min(RESOURCE.max, attacker.resource + attacker.resourceRegen);
    const school =
      spec.school === 'arcane'
        ? cls.spellDmgMult * getSpellLevelGrowth(attacker.brute.level) * (this.hasSkill(attacker, 'echo_arcanique') ? 1.09 : 1)
        : spec.school === 'melee'
        ? cls.meleeDmgMult * (1 + attacker.talentBonuses.meleeDmgMult)
        : spec.school === 'ranged'
        ? cls.rangedDmgMult * (1 + attacker.setBonuses.rangedDmgBonus + attacker.talentBonuses.rangedDmgMult)
        : 1;
    const crit = this.critProfile(attacker, { ranged: spec.school === 'ranged' });
    const critical = spec.crit ? crit.mult / 1.5 : SPELL_CRIT_NORM * (1 + crit.chance * (crit.mult - 1));
    const boost = this.spellBoostOf(attacker, spec.school === 'arcane') + (cls.id === 'arcaniste' && spec.school === 'arcane' ? attacker.classCharges * 0.04 : 0);
    let when = 1;
    if (spec.executeBonus) when *= 1 + spec.executeBonus * (1 - defender.hp / Math.max(1, defender.maxHp));
    if (spec.vsControlled && (defender.stunnedTurns > 0 || defender.nettedTurns > 0 || defender.frostTurns > 0 || defender.vulnerable)) when *= 1 + spec.vsControlled;
    if (spec.vsAfflicted && (defender.bleedTurns > 0 || defender.burnTurns > 0 || defender.poisonTurns > 0)) when *= 1 + spec.vsAfflicted;
    if (spec.perCharge) when *= 1 + spec.perCharge * attacker.classCharges;
    if (attacker.afterStrike) when *= 1 + this.prop(attacker, 'resonance');
    return (
      base *
      (spec.power ?? 1) *
      reservePower(next) *
      SPELL_SCHOOL_SCALE[spec.school] *
      SPELL_CLASS_SCALE[cls.id] *
      school *
      (1 + boost) *
      this.intPower(attacker) *
      this.spellResistMult(defender, attacker) *
      critical *
      when
    );
  }

  private executeAttackSequence(
    attacker: FighterCombatState,
    defender: FighterCombatState,
    isHeavy: boolean
  ): CombatEvent[] {
    const emitted: CombatEvent[] = [];
    const targetIsPet = Boolean(
      defender.petId &&
        defender.petHp > 0 &&
        !isHeavy &&
        this.rng() < getPetTraitValues(defender.petId, getPetLevel(defender.brute, defender.petId)).guard
    );

    const weaponDef = attacker.activeWeapon ? WEAPONS[attacker.activeWeapon] : null;
    const atkMastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const baseComboChance = this.comboChance(attacker);

    let hits = 1;
    if (!isHeavy) {
      if (weaponDef?.guaranteedDouble) {
        hits = 2;
        // deux coups d'office ; le combo décide du troisième
        if (this.rng() < baseComboChance * 0.75) hits = 3;
      } else if (this.rng() < baseComboChance) {
        hits = 2;
        if (this.rng() < baseComboChance * 0.5) hits = 3;
      }
    }

    for (let i = 1; i <= hits; i++) {
      if (this.finished) break;
      if (targetIsPet && defender.petHp <= 0) break;

      const strikeEv = this.resolveSingleStrike(attacker, defender, targetIsPet, false, isHeavy, i, hits);
      emitted.push(strikeEv);

      if (defender.hp <= 0) {
        emitted.push(this.finalizeKo(attacker.side, defender.side));
        break;
      }
      if (attacker.hp <= 0) {
        emitted.push(this.finalizeKo(defender.side, attacker.side));
        break;
      }
      if (strikeEv.isDodged) break;
    }

    // Counter-attack check (guaranteed if defender had active Guard stance! easier in the Dojo arena!)
    if (!this.finished && !targetIsPet && defender.nettedTurns === 0 && defender.stunnedTurns === 0) {
      const defWeapon = defender.activeWeapon ? WEAPONS[defender.activeWeapon] : null;
      const defMastery = getWeaponMasteryBonuses(defender.brute, defender.activeWeapon);
      const dojoBonus = this.arenaId === 'dojo' ? DOJO_COUNTER : 0;
      const rawCounter = defender.aegisActive
        ? 1
        : defender.guardActive
        ? 0.92
        : share(
            BASE_CHANCE.counter +
              dojoBonus +
              defender.gearBonuses.counterBonus +
              defMastery.counterBonus +
              (defWeapon ? defWeapon.counterBonus : 0.05) +
              (this.hasSkill(defender, 'sixieme_sens') ? PASSIVE_POINTS.sixieme_sens.counterBonus : 0) +
              defender.attr.counter
          );

      if (this.rng() < rawCounter) {
        defender.guardActive = false;
        const counterEv = this.resolveSingleStrike(defender, attacker, false, true, false, 1, 1);
        emitted.push(counterEv);
        if (attacker.hp <= 0) {
          emitted.push(this.finalizeKo(defender.side, attacker.side));
        }
      }
    }

    return emitted;
  }

  private executePetTurn(attacker: FighterCombatState, defender: FighterCombatState): CombatEvent[] {
    const petId = attacker.petId!;
    const pet = PETS[petId];
    const petLevel = getPetLevel(attacker.brute, petId);
    const petStats = getScaledPetCombatStats(
      petId,
      petLevel,
      attacker.brute.level,
      this.hasSkill(attacker, 'maitre_betes')
    );

    const dodgeChance = Math.min(
      0.32,
      Math.max(0.04, 0.1 + Math.tanh(relativeGap(defender.effectiveStats.agility, petStats.agility) * 2.6) * 0.16)
    );
    const isDodged = this.rng() < dodgeChance;
    const trait = getPetTraitValues(petId, petLevel);
    let dmg = 0;
    let isCrit = false;
    let doubleBite = false;
    let postureBroken = false;
    let bled = false;

    if (!isDodged) {
      const rollHit = () => {
        const baseDmg = petStats.minDmg + Math.floor(this.rng() * (petStats.maxDmg - petStats.minDmg + 1));
        let h = Math.round(
          baseDmg *
            (this.hasSkill(attacker, 'maitre_betes') ? 1.3 : 1) *
            (1 + this.prop(attacker, 'dompteur')) *
            this.markMult(defender) *
            (this.lastStandMult(defender) / this.toughness(defender))
        );
        if (this.rng() < 0.16 + petStats.critBonus) {
          isCrit = true;
          h = Math.round(h * 1.45);
        }
        if (defender.guardActive) h = Math.max(2, Math.round(h * 0.45));
        if (this.hasSkill(defender, 'peau_renforcee')) {
          h = Math.max(2, Math.round(h * 0.85));
        }
        return h;
      };
      dmg = rollHit();
      if (petStats.doubleBiteChance > 0 && this.rng() < petStats.doubleBiteChance) {
        doubleBite = true;
        dmg += Math.max(2, Math.round(rollHit() * 0.65));
      }
      this.applyDamageToFighter(defender, dmg);
      if (trait.posture > 0) postureBroken = this.applyPostureDamage(defender, trait.posture, attacker.side);
      if (trait.bleed > 0 && isCrit && defender.hp > 0) {
        defender.bleedTurns = Math.max(defender.bleedTurns, trait.bleed);
        bled = true;
      }
      this.addRage(defender, 10);
      this.addRage(attacker, 8);
      if (attacker.side === 'left') {
        this.playerDamageDealt += dmg;
        if (isCrit) this.playerCrits++;
      } else {
        this.opponentDamageDealt += dmg;
      }
    } else {
      defender.afterDodge = true;
      if (defender.side === 'left') this.playerDodges++;
    }

    const petLabel = petStats.isAlpha ? `${pet.name} Alpha` : petLevel > 1 ? `${pet.name} niveau ${petLevel}` : pet.name;
    const ev = this.pushEvent({
      actor: attacker.side,
      actorIsPet: true,
      petId,
      target: defender.side,
      type: 'pet_attack',
      weaponId: null,
      damage: dmg,
      isCrit,
      isDodged,
      isBlocked: false,
      isCounter: false,
      isDisarm: false,
      comboIndex: 1,
      comboTotal: doubleBite ? 2 : 1,
      isPostureBreak: postureBroken || undefined,
      statusApplied: bled ? 'bleed' : undefined,
      message: isDodged
        ? `${defender.brute.name} esquive le bond de ${petLabel} !`
        : `${petLabel} ${doubleBite ? 'enchaîne 2 morsures sur' : 'mord'} ${defender.brute.name} (-${dmg} PV)${isCrit ? ' CRITIQUE !' : ''}${bled ? ' Il saigne !' : ''}${postureBroken ? ' Posture BRISÉE !' : ''}`,
    });

    const emitted = [ev];
    if (defender.hp <= 0) emitted.push(this.finalizeKo(attacker.side, defender.side));
    return emitted;
  }

  private resolveSingleStrike(
    attacker: FighterCombatState,
    defender: FighterCombatState,
    targetIsPet: boolean,
    isCounter: boolean,
    isHeavy: boolean,
    comboIndex: number,
    comboTotal: number
  ): CombatEvent {
    const weaponDef = attacker.activeWeapon ? WEAPONS[attacker.activeWeapon] : null;
    const defWeaponDef = defender.activeWeapon ? WEAPONS[defender.activeWeapon] : null;
    const atkMastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const defMastery = getWeaponMasteryBonuses(defender.brute, defender.activeWeapon);

    // Une arme arcanique de contact (lame runique…) frappe comme une épée : ni projectile, ni retrait.
    const isArcaneMelee = weaponDef?.type === 'arcane' && Boolean(weaponDef.melee);
    const isArcaneOrb =
      ((weaponDef?.type === 'arcane' && !isArcaneMelee) || weaponDef?.id === 'canon_mitraille') && !isCounter;
    const isArrow = shootsArrows(weaponDef) && !isArcaneOrb && !isCounter;
    const isThrow = Boolean(weaponDef?.throwable && !isArcaneOrb && !isArrow && !isCounter);
    const isRangedShot = isThrow || isArrow || isArcaneOrb;
    const guardBreak = isHeavy || Boolean(weaponDef?.guardBreak);

    const baseDodge = this.dodgeChance(defender, attacker, isHeavy);
    const dodgeChance = defender.evadeBoost ? Math.min(0.82, baseDodge + 0.5) : baseDodge;
    const isDodged = !targetIsPet && defender.nettedTurns === 0 && !defender.guardActive && this.rng() < dodgeChance;
    if (defender.evadeBoost && !targetIsPet) {
      defender.evadeBoost = false;
    }

    // Shields & Active Guard CAN block Ranged/Arcane shots (giving Shields clear counter-play vs Archers/Mages!)
    const rawPassiveBlock = this.passiveBlock(defender);
    let blockChance = 0;
    if (!isDodged && !targetIsPet && !guardBreak && (!defender.exposed || defender.guardActive)) {
      if (!isRangedShot) {
        // La précision de l'attaquant trouve l'ouverture ; une Garde levée, elle, ne se contourne pas.
        blockChance = defender.guardActive
          ? COMBAT_CAPS.maxGuardBlockChance
          : rawPassiveBlock * (1 - attacker.attr.precision * 0.6);
      } else if (defender.guardActive || defender.gearBonuses.hasShield) {
        // Shield or Guard blocks projectiles at ~72% effectiveness; Archer class pierces 20% of block chance
        const baseProjectileBlock = defender.guardActive
          ? COMBAT_CAPS.maxGuardBlockChance * 0.75
          : rawPassiveBlock * 0.72;
        const pierceMult =
          weaponDef?.type === 'ranged'
            ? Math.max(0.45, 1 - (attacker.combatClass.rangedArmorPierce + attacker.talentBonuses.rangedArmorPierce))
            : 1;
        blockChance = Math.max(0, baseProjectileBlock * pierceMult);
      }
    }
    // L'Égide de fer bloque tout ce qui l'atteint, coups lourds et tirs compris.
    const aegisDome = defender.aegisActive && !targetIsPet;
    const isBlocked = !isDodged && (aegisDome || this.rng() < blockChance);

    let dmg = 0;
    /** PV vraiment retirés à la cible : on ne boit pas une barrière */
    let drawn = 0;
    let heal = 0;
    let reflectDamage = 0;
    let isCrit = false;
    let isDisarm = false;
    let isGuardShatter = false;
    let isPostureBreak = false;
    let isResisted = false;
    let disarmedWeapon: WeaponId | undefined;
    let statusApplied: CombatEvent['statusApplied'];
    const procs: PropertyId[] = [];

    if (!isDodged) {
      const upgradeTier = attacker.activeWeapon ? attacker.brute.weaponUpgrades?.[attacker.activeWeapon] ?? 0 : 0;
      const upgradeMult = 1 + upgradeTier * COMBAT_CAPS.weaponDamageBonusPerTier;
      const levelWeaponMult = getLevelWeaponMasteryMult(attacker.brute.level);
      const rawWeapon = weaponDef
        ? Math.round(
            (weaponDef.minDmg + Math.floor(this.rng() * (weaponDef.maxDmg - weaponDef.minDmg + 1))) *
              upgradeMult *
              levelWeaponMult *
              atkMastery.damageMult *
              getWeaponQualityMult(attacker.brute, attacker.activeWeapon) *
              (1 + attacker.sealBonuses.weaponDamagePct)
          )
        : Math.round((7 + Math.floor(this.rng() * 5)) * levelWeaponMult);

      // L'affinité de l'arme dit quelles caractéristiques nourrissent le coup ; la Masse y ajoute des PV.
      const statScaling =
        (scalingValue(weaponScaling(weaponDef), attacker.effectiveStats) +
          attacker.maxHp * this.prop(attacker, 'poids')) *
        (weaponDef?.guaranteedDouble ? 0.72 : 1);

      let total = rawWeapon + Math.round(statScaling);

      // Class resource passive bonuses (unique feel per class!)
      if (attacker.combatClass.id === 'berserker' && attacker.classCharges > 0) {
        total = Math.round(total * (1 + attacker.classCharges * 0.05));
      } else if (attacker.combatClass.id === 'gladiateur' && attacker.classCharges > 0) {
        total = Math.round(total * (1 + attacker.classCharges * 0.04));
      } else if (attacker.combatClass.id === 'archer' && weaponDef?.type === 'ranged' && defender.hunterMarks > 0) {
        total = Math.round(total * (1 + defender.hunterMarks * 0.04));
      } else if (attacker.combatClass.id === 'arcaniste' && weaponDef?.type === 'arcane' && attacker.classCharges > 0) {
        total = Math.round(total * (1 + attacker.classCharges * 0.04));
      }

      // Arcane weapons also scale with Spell Power from Mage gear & Mastery
      if (weaponDef?.type === 'arcane') {
        const arcaneBoost = 1 + this.spellBoostOf(attacker, true) * 0.5;
        // Le tir d'une arme arcanique reste en retrait : la force d'un mage, ce sont ses sorts.
        total = Math.round(
          total * arcaneBoost * attacker.combatClass.arcaneDmgMult * (isArcaneMelee ? ARCANE_MELEE_MULT : ARCANE_SHOT_MULT)
        );
      } else if (weaponDef?.type === 'ranged') {
        total = Math.round(
          total *
            attacker.combatClass.rangedDmgMult *
            (1 + attacker.setBonuses.rangedDmgBonus + attacker.talentBonuses.rangedDmgMult)
        );
      } else {
        total = Math.round(
          total * attacker.combatClass.meleeDmgMult * (1 + attacker.talentBonuses.meleeDmgMult)
        );
      }

      // Low-HP Armor Set & Talent damage bonus (when <= 50% PV)
      const totalLowHpBonus = attacker.setBonuses.lowHpDmgBonus + attacker.talentBonuses.lowHpDmgBonus;
      if (totalLowHpBonus > 0 && attacker.hp <= attacker.maxHp * 0.5) {
        total = Math.round(total * (1 + totalLowHpBonus));
      }

      total = Math.round(total * this.stanceMult(attacker, targetIsPet ? null : defender));

      // Frost slows & weakens outgoing hits (-20%)
      if (attacker.frostTurns > 0) {
        total = Math.round(total * 0.8);
      }

      if (isHeavy) {
        total = Math.round(total * (this.arenaId === 'canyon' ? 1.56 : 1.38));
      }
      if (attacker.empowered) {
        total = Math.round(total * 1.35);
        attacker.empowered = false;
      }
      if (attacker.comboStreak >= 3) {
        total = Math.round(total * (attacker.comboStreak >= 5 ? 1.25 : 1.15));
      }
      if (weaponDef && this.hasSkill(attacker, 'maitre_armes')) total = Math.round(total * 1.22);
      if (weaponDef && this.hasSkill(attacker, 'force_herculeenne')) total = Math.round(total * 1.12);
      // Berserker rage scaling as HP drops
      if (this.hasSkill(attacker, 'rage_berserk')) {
        const missingRatio = Math.max(0, 1 - attacker.hp / Math.max(1, attacker.maxHp));
        total = Math.round(total * (1 + missingRatio * 0.35));
      }
      // Balanced diminishing returns on multi-hit combos & guaranteedDouble weapons
      if (comboIndex === 2) {
        total = Math.round(total * (weaponDef?.guaranteedDouble ? 0.68 : 0.78));
      } else if (comboIndex >= 3) {
        total = Math.round(total * (weaponDef?.guaranteedDouble ? 0.55 : 0.66));
      }
      if (isCounter) {
        total = Math.round(total * 0.95 * attacker.combatClass.counterDmgMult);
      }

      // Propriétés uniques : leurs bonus s'additionnent entre eux avant de multiplier le coup.
      let props = targetIsPet ? 0 : this.damageProps(attacker, defender);
      props += this.prop(attacker, 'elan') * attacker.momentum;
      if (comboIndex >= 2) props += this.prop(attacker, 'rafale');
      if (isCounter) props += this.prop(attacker, 'riposte');
      if (isHeavy) props += this.prop(attacker, 'cogneur');
      const readied: [boolean, PropertyId][] = [
        [attacker.afterDodge, 'contretemps'],
        [attacker.afterBlock, 'represailles'],
        [attacker.afterSpell, 'lame_sort'],
      ];
      for (const [ready, id] of readied) {
        const v = ready ? this.prop(attacker, id) : 0;
        if (v > 0) {
          props += v;
          procs.push(id);
        }
      }
      attacker.afterDodge = false;
      attacker.afterBlock = false;
      attacker.afterSpell = false;
      total = Math.round(total * (1 + props) * (1 + attacker.attr.impact));
      if (!targetIsPet) total = Math.round(total * this.lastStandMult(defender));

      total = Math.round(total * this.classPower(attacker, targetIsPet ? undefined : defender));
      if (!targetIsPet) total = Math.round(total * this.markMult(defender));

      // Vulnerable target from Posture Break takes +35% bonus damage!
      if (!targetIsPet && defender.vulnerable) {
        total = Math.round(total * 1.35);
        defender.vulnerable = false;
      }

      const crit = this.critProfile(attacker, { heavy: isHeavy, ranged: weaponDef?.type === 'ranged' });
      const forcedCrit = !targetIsPet && defender.exposed;
      if (forcedCrit) defender.exposed = false;

      if (!isBlocked && (forcedCrit || this.rng() < crit.chance)) {
        isCrit = true;
        total = Math.round(total * crit.mult);
      }

      if (isBlocked) {
        const blockFactor =
          defender.guardActive || aegisDome ? BLOCKED_SHARE.guard : defender.gearBonuses.hasShield ? BLOCKED_SHARE.shield : BLOCKED_SHARE.weapon;
        // La Force tient mieux la garde : une parade en retient davantage.
        total = Math.max(2, Math.round(total * blockFactor * (1 - defender.attr.guard)));
        if (defWeaponDef?.reflectsDamage && !isRangedShot) {
          reflectDamage = Math.max(4, Math.round(total * 0.65 + 3));
          attacker.hp = Math.max(0, attacker.hp - reflectDamage);
        }
      } else if (guardBreak && defender.guardActive) {
        // Shattering an active Guard rewards tactical reads!
        isGuardShatter = true;
        defender.guardActive = false;
        total = Math.round(total * 1.48);
      }

      // Armure : Peau de Bronze, Bastions et pièces portées.
      if (!targetIsPet) {
        const combinedDr = this.armorOf(defender);
        if (combinedDr > 0) {
          const pierce = isCrit ? this.prop(attacker, 'point_faible') : 0;
          total = Math.max(2, Math.round(total * (1 - combinedDr * (1 - pierce))));
        }
      }

      dmg = targetIsPet ? Math.max(2, total) : this.temper(defender, Math.max(2, total));

      // Renvoi de l'armure et du bouclier
      if (!targetIsPet && defender.gearBonuses.reflectRatio > 0 && !isRangedShot) {
        const armorReflect = Math.max(2, Math.round(dmg * share(defender.gearBonuses.reflectRatio)));
        reflectDamage += armorReflect;
        attacker.hp = Math.max(0, attacker.hp - armorReflect);
      }

      if (targetIsPet) {
        const defPetDr =
          defender.petId && getPetLevel(defender.brute, defender.petId) >= 6 ? 0.85 : 1;
        const petTaken = Math.max(1, Math.round(dmg * defPetDr));
        defender.petHp = Math.max(0, defender.petHp - petTaken);
        drawn = petTaken;
      } else {
        const before = defender.hp;
        this.applyDamageToFighter(defender, dmg);
        drawn = before - defender.hp;
        // Apply Posture chip damage
        const extraPosture = (weaponDef?.extraPostureDmg ?? 0) + atkMastery.postureBonus;
        const hunterPostureMult =
          (this.hasSkill(attacker, 'instinct_chasseur') ? 1.15 : 1) *
          (1 +
            attacker.combatClass.guardBreakBonus +
            attacker.setBonuses.guardBreakBonus +
            attacker.talentBonuses.guardBreakBonus);
        const postureDmg = Math.round(
          ((isGuardShatter
            ? 58
            : isHeavy
            ? 42
            : isBlocked
            ? 10
            : (weaponDef?.type === 'blunt' ? 28 : 18) + (isCrit ? 12 : 0)) +
            extraPosture) *
            hunterPostureMult *
            this.postureMult(attacker)
        );
        isPostureBreak = this.applyPostureDamage(defender, postureDmg, attacker.side);
      }

      // === CLASS MECHANIC RESOURCE GENERATION ON HIT / BLOCK ===
      if (!targetIsPet && comboIndex === 1) {
        if (attacker.combatClass.id === 'gladiateur' && !isBlocked) {
          this.addClassCharge(attacker, 1);
        } else if (attacker.combatClass.id === 'berserker') {
          this.addClassCharge(attacker, 1);
        } else if (attacker.combatClass.id === 'archer' && isRangedShot) {
          this.addClassCharge(attacker, 1, defender);
        } else if (attacker.combatClass.id === 'arcaniste' && weaponDef?.type === 'arcane') {
          this.addClassCharge(attacker, 1);
        } else if (attacker.combatClass.id === 'assassin' && (isCrit || !isHeavy)) {
          this.addClassCharge(attacker, 1);
        }
        // Un tir d'arme arcanique rend un peu de mana.
        if (attacker.resourceKind === 'mana' && weaponDef?.type === 'arcane') {
          this.gainResource(attacker, RESOURCE.mana.staffHit);
        }

        if (isBlocked && defender.combatClass.id === 'gladiateur') {
          this.addClassCharge(defender, 1);
        }
        if (!isBlocked && defender.combatClass.id === 'berserker') {
          this.addClassCharge(defender, 1);
        }
      }

      // Série de coups : la même règle pour les deux côtés. Toucher sans être paré
      // allonge la série de l'attaquant et casse celle de la cible.
      if (!isBlocked) {
        attacker.comboStreak += 1;
        attacker.momentum = Math.min(PROPERTY_RULES.momentumMax, attacker.momentum + 1);
        attacker.afterStrike = true;
        this.gainResource(attacker, this.prop(attacker, 'canalisation'));
        if (!targetIsPet) defender.comboStreak = 0;
      } else {
        attacker.momentum = 0;
        defender.afterBlock = true;
      }

      // Combined lifesteal (Vampirisme + Soif de Sang + Berserker Frenzy + Equipped Amulet + Weapon)
      const totalLifesteal = this.lifestealOf(attacker);
      if (!isBlocked && totalLifesteal > 0 && attacker.hp > 0) {
        heal = this.mend(attacker, Math.max(2, drawn * totalLifesteal));
      }

      // Status ailments from weapons & Venom Coating (Venom Vial stacks with elemental weapons!)
      if (!targetIsPet && !isBlocked) {
        if (attacker.venomCoatTurns > 0 || (weaponDef?.inflictsPoison && this.rng() < 0.55)) {
          defender.poisonTurns = Math.max(defender.poisonTurns, 3 + (this.hasSkill(attacker, 'venin_persistant') ? 1 : 0));
          statusApplied = 'poison';
        }
        if (weaponDef?.inflictsStun && this.rng() < WEAPON_STUN_CHANCE) {
          if (this.tryControl(defender, true)) {
            defender.stunnedTurns = Math.max(defender.stunnedTurns, 1);
            statusApplied = 'stun';
          } else {
            isResisted = true;
          }
        } else if (weaponDef?.inflictsFrost && this.rng() < 0.7) {
          defender.frostTurns = Math.max(defender.frostTurns, 2);
          if (!statusApplied) statusApplied = 'frost';
        } else if (weaponDef?.inflictsBurn && this.rng() < 0.52) {
          defender.burnTurns = Math.max(defender.burnTurns, 2 + (this.hasSkill(attacker, 'embrasement') ? 1 : 0));
          if (!statusApplied) statusApplied = 'burn';
        } else if (weaponDef?.inflictsBleed && this.rng() < 0.42) {
          defender.bleedTurns = Math.max(defender.bleedTurns, 2);
          if (!statusApplied) statusApplied = 'bleed';
        }
      }

      const colosseumBoost = this.arenaId === 'colosseum' && isCrit ? 1.2 : 1;
      const rageMult =
        colosseumBoost *
        (1 + attacker.gearBonuses.rageGainBonus + attacker.combatClass.rageGainBonus);
      this.addRage(attacker, Math.round((isCrit ? 24 : 15) * rageMult));
      this.addRage(
        defender,
        Math.round((isCrit ? 26 : 16) * (1 + defender.gearBonuses.rageGainBonus + defender.combatClass.rageGainBonus))
      );

      if (!targetIsPet && !isBlocked && defender.activeWeapon) {
        const disarmBase = (weaponDef ? weaponDef.disarmChance : 0.06) + atkMastery.disarmBonus + (isHeavy ? 0.14 : 0);
        const resist = this.hasSkill(defender, 'maitre_armes') ? 0.45 : 1;
        if (this.rng() < disarmBase * resist && this.tryControl(defender)) {
          isDisarm = true;
          disarmedWeapon = defender.activeWeapon;
          defender.activeWeapon = null;
          if (attacker.side === 'left') this.playerDisarms++;
        }
      }

      if (attacker.side === 'left') {
        this.playerDamageDealt += dmg;
        if (isCrit) this.playerCrits++;
        this.recordPlayerMasteryXp(attacker.activeWeapon, 7 + (isCrit ? 4 : 0) + (isHeavy ? 3 : 0) + (isDisarm ? 4 : 0));
      } else {
        this.opponentDamageDealt += dmg;
      }
    } else {
      this.addRage(defender, 10);
      attacker.momentum = 0;
      defender.afterDodge = true;
      if (defender.combatClass.id === 'assassin') {
        this.addClassCharge(defender, 1);
      } else if (defender.combatClass.id === 'archer') {
        this.addClassCharge(defender, 1, attacker);
      }
      // Dojo : une esquive rend de la ressource (mana ou énergie).
      if (this.arenaId === 'dojo') this.gainResource(defender, RESOURCE.dojoDodge);
      // Ombre Fuyante : après une esquive, le prochain coup frappe plus fort.
      if (this.hasSkill(defender, 'ombre_fuyante')) defender.empowered = true;
      if (defender.side === 'left') this.playerDodges++;
    }

    const eventType: CombatEvent['type'] = isArcaneOrb
      ? 'fireball'
      : isArrow
      ? 'arrow'
      : isThrow
      ? 'throw'
      : isHeavy
      ? 'heavy_attack'
      : 'attack';

    const targetLabel = targetIsPet && defender.petId ? PETS[defender.petId].name : defender.brute.name;
    let message: string;
    if (isDodged) {
      message = `${targetLabel} esquive l’assaut !`;
    } else if (isGuardShatter) {
      message = `GARDE BRISÉE ! ${attacker.brute.name} pulvérise la défense de ${targetLabel} (-${dmg} PV) !`;
    } else if (isPostureBreak) {
      message = `POSTURE BRISÉE ! ${targetLabel} chancelle et perd son tour (-${dmg} PV) !`;
    } else if (isDisarm && disarmedWeapon) {
      message = `${attacker.brute.name} désarme ${defender.brute.name} (${WEAPONS[disarmedWeapon].name}) · -${dmg} PV !`;
    } else if (isBlocked) {
      message = reflectDamage > 0
        ? `${targetLabel} pare et renvoie ${reflectDamage} PV d’épines !`
        : `${targetLabel} pare le coup (-${dmg} PV).`;
    } else if (isCounter) {
      message = `CONTRE ! ${attacker.brute.name} riposte sur ${targetLabel} (-${dmg} PV)`;
    } else if (isCrit) {
      message = `CRITIQUE ! ${attacker.brute.name} frappe ${targetLabel} (-${dmg} PV) !`;
    } else if (isHeavy) {
      message = `BRISE-GARDE ! ${attacker.brute.name} écrase ${targetLabel} (-${dmg} PV) !`;
    } else {
      message = `${attacker.brute.name} touche ${targetLabel} (-${dmg} PV).`;
    }

    return this.pushEvent({
      actor: attacker.side,
      target: defender.side,
      targetIsPet,
      targetPetId: targetIsPet ? defender.petId ?? undefined : undefined,
      type: eventType,
      weaponId: attacker.activeWeapon,
      damage: dmg,
      heal: heal > 0 ? heal : undefined,
      reflectDamage: reflectDamage > 0 ? reflectDamage : undefined,
      statusApplied,
      isCrit,
      isDodged,
      isBlocked,
      isGuardBreak: guardBreak && !isDodged,
      isGuardShatter,
      isPostureBreak,
      isCounter,
      isDisarm,
      disarmedWeapon,
      isResisted: isResisted || undefined,
      procs: procs.length > 0 ? procs : undefined,
      comboIndex,
      comboTotal,
      message,
    });
  }

  private finalizeKo(winner: Side, loser: Side): CombatEvent {
    this.finished = true;
    this.winner = winner;
    this.awaitingPlayerInput = false;
    const winFighter = this.getSide(winner);
    const loseFighter = this.getSide(loser);
    return this.pushEvent({
      actor: winner,
      target: loser,
      type: 'ko',
      weaponId: winFighter.activeWeapon,
      damage: 0,
      isCrit: false,
      isDodged: false,
      isBlocked: false,
      isCounter: false,
      isDisarm: false,
      comboIndex: 1,
      comboTotal: 1,
      message: `K.O. ! ${winFighter.brute.name} terrasse ${loseFighter.brute.name} !`,
    });
  }

  public runToCompletion(): CombatEvent[] {
    const newEvents: CombatEvent[] = [];
    this.awaitingPlayerInput = false;
    while (!this.finished) {
      newEvents.push(...this.advanceOrStep(false));
    }
    return newEvents;
  }

  public getSummary(): CombatSummary {
    const winner: Side = this.winner ?? (this.left.hp >= this.right.hp ? 'left' : 'right');
    const won = winner === 'left';
    const boss = this.right.brute.bossId
      ? BOSSES.find((b) => b.id === this.right.brute.bossId)
      : undefined;
    const isHeroicBoss = Boolean(boss && this.right.brute.bossHeroic);
    const firstBossClear = Boolean(
      won && boss && !isHeroicBoss && !this.left.brute.defeatedBosses.includes(boss.id)
    );
    const firstHeroicClear = Boolean(
      won && boss && isHeroicBoss && !(this.left.brute.defeatedHeroicBosses ?? []).includes(boss.id)
    );
    const profile = boss ? getChampionProfile(boss.id) : null;

    // Gains selon l'écart de niveau : moins contre plus faible (rien à 5 niveaux), plus contre plus fort.
    const fightRewards = computeFightRewards(
      this.left.brute.level,
      this.right.brute.level,
      won,
      this.left.brute.streak
    );
    const xpEarned = firstBossClear && boss
      ? boss.rewardXp
      : firstHeroicClear
      ? Math.round(fightRewards.xp * 1.45)
      : fightRewards.xp;
    const goldEarned = firstBossClear && boss
      ? boss.rewardGold
      : firstHeroicClear
      ? Math.round(fightRewards.gold * 1.35)
      : fightRewards.gold;

    const xpNeeded = getXpForNextLevel(this.left.brute.level);
    const leveledUp =
      this.left.brute.level < MAX_LEVEL && xpNeeded > 0 && this.left.brute.xp + xpEarned >= xpNeeded;

    const masteryMult = firstBossClear || firstHeroicClear ? 1 : fightRewards.mult;
    const masteryXpGained = Math.round((this.playerMasteryXp + (won ? 18 : 8)) * masteryMult);

    const bossShardsWon = won && boss && profile
      ? firstBossClear
        ? profile.firstClearShards
        : firstHeroicClear
        ? profile.heroicClearShards
        : isHeroicBoss
        ? profile.heroicRepeatShards
        : fightRewards.mult > 0
        ? 14
        : 0
      : undefined;

    const bossChestRarity = won && boss && profile
      ? firstBossClear
        ? profile.firstClearChest
        : firstHeroicClear
        ? profile.heroicClearChest
        : undefined
      : undefined;

    const bossFureurWon = won && boss && profile
      ? firstBossClear
        ? profile.firstClearFureur
        : firstHeroicClear
        ? profile.heroicClearFureur
        : undefined
      : undefined;

    const bossSealLabel = won && boss && profile
      ? firstBossClear
        ? `${profile.sealName} débloqué : ${profile.sealDesc}`
        : firstHeroicClear
        ? `${profile.sealName} éveillé : ${profile.sealAwakenedDesc}`
        : undefined
      : undefined;

    return {
      winner,
      totalTurns: this.turn,
      film: fightFilm(this.events, this.left.maxHp, this.right.maxHp),
      playerDamageDealt: this.playerDamageDealt,
      opponentDamageDealt: this.opponentDamageDealt,
      playerCrits: this.playerCrits,
      playerDodges: this.playerDodges,
      playerDisarms: this.playerDisarms,
      playerPerfectParries: this.playerPerfectParries,
      playerPostureBreaks: this.playerPostureBreaks,
      xpEarned,
      goldEarned,
      levelGapMult: firstBossClear || firstHeroicClear ? undefined : fightRewards.mult,
      leveledUp,
      bossDefeatedId: (firstBossClear || firstHeroicClear) && boss ? boss.id : undefined,
      bossHeroic: isHeroicBoss || undefined,
      bossSealLabel,
      bossChestRarity,
      bossShardsWon,
      bossFureurWon,
      masteryXpGained,
      arenaId: this.arenaId,
    };
  }
}
