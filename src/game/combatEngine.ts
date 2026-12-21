import { BOSSES, CONSUMABLES, PETS, SKILLS, WEAPONS } from './catalog';
import {
  COMBAT_CAPS,
  CombatClassDef,
  computeFightRewards,
  DOT_TICK_RATIO,
  getClassPowerMult,
  SPECIAL_ARMOR_SHARE,
  getBruteCombatClass,
  getLevelPetScaleMult,
  getLevelWeaponMasteryMult,
  getSpellLevelGrowth,
  getWeaponQualityMult,
  MAX_LEVEL,
  NO_SHIELD_BONUS,
  RAGE_GAIN_MULT,
  SPELL_SCHOOL_SCALE,
  SPELL_CLASS_SCALE,
  WEAPON_STUN_CHANCE,
} from './balance';
import { ARCANE_SHOT_MULT, INTELLIGENCE, RESOURCE, RESOURCE_META, SPELL_SPECS, resourceKindOf, spellHint } from './spells';
import {
  AggregatedGearBonuses,
  computeEffectiveStats,
  computeGearBonuses,
  createRng,
  getEquippedActiveSpells,
  getXpForNextLevel,
} from './bruteGenerator';
import { getPetLevel, getScaledPetCombatStats } from './pets';
import { getWeaponMasteryBonuses } from './weaponMastery';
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
  /** Intelligence rapportée au niveau (≈ 1,5 pour un arcaniste, ≈ 0,35 pour les autres classes). */
  intNorm: number;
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
    sublabel: '+22% PV & +25 Posture',
    color: '#34D399',
  },
  rage: {
    kind: 'rage',
    label: 'Orbe de Furie',
    sublabel: '+45% Furie',
    color: '#FB923C',
  },
  sharpen: {
    kind: 'sharpen',
    label: 'Lame Affûtée',
    sublabel: '+35% dégâts prochain coup',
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

/** Stat rapportée à ce qu'un combattant équilibré possède à ce niveau (≈ 1 pour un profil moyen). */
export function levelNormalizedStat(value: number, level: number): number {
  return Math.max(0, value) / (8 + 1.6 * Math.max(1, level));
}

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
  public activeRelic: ArenaRelic | null = null;
  public playerConsumables: Partial<Record<ConsumableId, number>> = {};
  public consumedItems: Partial<Record<ConsumableId, number>> = {};
  public itemUsedThisTurn = false;

  private rng: () => number;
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
    this.rightIntent = this.rollRightIntent();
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
      100 +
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
    const intNorm = levelNormalizedStat(effectiveStats.intelligence, brute.level);
    const resourceRegen =
      RESOURCE[resourceKind].regen +
      RESOURCE[resourceKind].intRegen * intNorm +
      Math.min(RESOURCE.maxBonusRegen, gearBonuses.resourceRegen + (brute.skills.includes('esprit_vif') ? 4 : 0));
    const startingManaShieldHp =
      totalManaShieldRatio > 0
        ? Math.max(12, Math.round(effectiveStats.hp * totalManaShieldRatio))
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
      intNorm,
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
        Math.min(54, Math.round(Math.pow(effectiveStats.speed, 0.85) * 3.1)) +
        Math.floor(this.rng() * 14) +
        (brute.skills.includes('frappe_eclair') ? 12 : 0),
      petInitiative: petCombat ? 25 + petCombat.speed * 2 : petDef ? 25 + petDef.speed * 2 : 0,
    };
  }

  public setPlayerStance(stance: CombatStance): void {
    const changed = this.left.stance !== stance;
    this.left.stance = stance;
    // En mode Auto, adapte immédiatement l'intention du prochain tour à la nouvelle posture
    if (changed && !this.finished) {
      this.leftIntent = this.rollIntent('left');
    }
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
      heal = Math.max(18, Math.round(p.maxHp * 0.35));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.posture = Math.min(p.maxPosture, p.posture + 25);
      message = `${p.brute.name} boit une ${def.name} (+${heal} PV & +25 Posture) !`;
    } else if (id === 'elixir_furie') {
      this.grantRage(p, 50);
      p.empowered = true;
      message = `${p.brute.name} avale un ${def.name} (+50% Furie & Lame Affûtée) !`;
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

  /** Réglage de puissance de la classe à ce niveau (voir CLASS_POWER_CURVE). */
  /** Gain de Furie au fil des coups et des sorts, ralenti par RAGE_GAIN_MULT (la jauge sert aux deux camps). */
  private addRage(f: FighterCombatState, amount: number): void {
    f.rage = Math.min(100, Math.round(f.rage + amount * RAGE_GAIN_MULT));
  }

  /** Furie donnée d'un bloc par un effet qui en annonce le montant (élixir, parade parfaite, relique, cri…). */
  private grantRage(f: FighterCombatState, amount: number): void {
    f.rage = Math.min(100, Math.round(f.rage + amount));
  }

  /** Multiplicateur de tous les dégâts infligés : réglage de classe, bonus mains libres et Sceaux de Champion. */
  private classPower(f: FighterCombatState): number {
    const noShield = f.gearBonuses.hasShield ? 1 : NO_SHIELD_BONUS.damageMult;
    return getClassPowerMult(f.combatClass.id, f.brute.level) * noShield * (1 + f.sealBonuses.allDamagePct);
  }

  /** Dégâts des sorts, des techniques et du spécial de classe : l'Intelligence les fait monter pour tous. */
  private intPower(f: FighterCombatState): number {
    return 1 + INTELLIGENCE.spellPower * f.intNorm;
  }

  /** Cible marquée : tous les dégâts qu'elle reçoit de son adversaire montent. */
  private markMult(target: FighterCombatState): number {
    return target.markedTurns > 0 ? 1 + target.markBonus : 1;
  }

  /** Part des dégâts d'un sort ou d'une technique que la cible encaisse (armure, bouclier, résistances, Intelligence). */
  private spellResistMult(defender: FighterCombatState): number {
    const bastion = defender.combatClass.id === 'gladiateur' ? defender.classCharges * 0.03 : 0;
    return (
      1 -
      Math.min(
        0.5,
        defender.gearBonuses.damageReduction * 0.55 +
          (this.hasSkill(defender, 'peau_renforcee') ? 0.08 : 0) +
          (defender.gearBonuses.hasShield ? 0.08 : 0) +
          Math.min(0.1, defender.effectiveStats.agility * 0.0009) +
          defender.combatClass.spellResist +
          defender.setBonuses.spellResist +
          defender.talentBonuses.spellResist +
          defender.sealBonuses.spellResist +
          bastion +
          Math.min(INTELLIGENCE.spellResistMax, INTELLIGENCE.spellResist * defender.intNorm)
      )
    );
  }

  /**
   * Étourdissement, piège, silence, désarmement : la cible peut y résister grâce à son
   * Intelligence, ou y être insensible (Indomptable). Une posture brisée, elle, ne se résiste pas.
   */
  private tryControl(target: FighterCombatState, hardControl = false): boolean {
    if (target.unstoppableTurns > 0) return false;
    if (hardControl && target.stunImmunityTurns > 0) return false;
    const resist = Math.min(INTELLIGENCE.controlResistMax, INTELLIGENCE.controlResist * target.intNorm);
    return this.rng() >= resist;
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
    return f.resource >= spec.cost;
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

  private applyDamageToFighter(target: FighterCombatState, rawDmg: number): number {
    if (rawDmg <= 0) return 0;
    let remaining = rawDmg;
    if (target.manaShieldHp > 0) {
      const absorbed = Math.min(target.manaShieldHp, remaining);
      target.manaShieldHp -= absorbed;
      remaining -= absorbed;
    }
    target.hp = Math.max(0, target.hp - remaining);
    return remaining;
  }

  private snapshotStatus(f: FighterCombatState): StatusSnapshot {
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
    };
  }

  private rollRightIntent(): EnemyIntent {
    return this.rollIntent('right');
  }

  /**
   * Choix d'action automatique, identique pour les deux côtés : l'adversaire
   * l'annonce à l'avance (intention affichée), le joueur en mode Auto l'utilise
   * au moment d'agir. Aucun côté n'a de logique plus favorable que l'autre.
   */
  private rollIntent(side: Side): EnemyIntent {
    const r = this.getSide(side);
    const opp = this.getOpponent(side);
    const hpRatio = r.hp / Math.max(1, r.maxHp);
    const oppHpRatio = opp.hp / Math.max(1, opp.maxHp);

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

    // 1) Spécial de classe : quasi-systématique sur une cible affaiblie ou exposée, sinon selon posture.
    const baseSpecialChance = r.stance === 'aggressive' ? 0.94 : r.stance === 'defensive' ? 0.68 : 0.78;
    const specialChance = oppHpRatio < 0.35 || opp.exposed ? 0.95 : baseSpecialChance;
    if (!silencedNext && r.classCharges >= r.combatClass.specialThreshold && this.rng() < specialChance) {
      return {
        kind: 'spell',
        label: r.combatClass.specialName.split(' ')[0],
        detail: `Spécial ${r.combatClass.name} : ${r.combatClass.specialName} !`,
      };
    }

    // 2) Soin d'urgence intelligent (jamais gâché si l'adversaire est à 1 coup du K.O.)
    const potionThreshold = r.stance === 'defensive' ? 0.66 : r.stance === 'aggressive' ? 0.3 : 0.45;
    if (
      r.equippedSpells.includes('potion_tragique') &&
      !r.usedSkills.potion_tragique &&
      hpRatio < potionThreshold &&
      oppHpRatio > 0.16
    ) {
      return {
        kind: 'spell',
        label: 'Potion',
        detail: 'Va se soigner !',
        skillId: 'potion_tragique',
      };
    }

    // 3) Garde défensive intelligente — anti-frustration : jamais deux Gardes d'affilée !
    const canGuardAgain = r.lastAutoAction !== 'guard' || r.posture < r.maxPosture * 0.25;
    if (
      r.stance === 'defensive' &&
      !r.guardActive &&
      canGuardAgain &&
      oppHpRatio > 0.2 &&
      (hpRatio < 0.88 || r.posture < r.maxPosture * 0.7) &&
      this.rng() < (r.combatClass.id === 'gladiateur' ? 0.5 : 0.4)
    ) {
      return {
        kind: 'guard',
        label: 'Garde',
        detail: 'Posture défensive — utilise la Garde et les contres !',
      };
    }

    // 4) Sort ou technique situationnelle (synergies, finishers, survie)
    const picked = silencedNext ? null : this.pickSpell(r, opp);
    if (picked) {
      const spec = SPELL_SPECS[picked];
      return {
        kind: 'spell',
        label: spec.label,
        detail: spec.ai === 'heal' ? 'Va se soigner !' : `Prépare ${SKILLS[picked]?.name ?? spec.label}`,
        skillId: picked,
      };
    }

    // 5) Brise-Garde opportuniste contre un adversaire en Garde (punit la Garde !) ou à Posture fissurée !
    if (r.heavyCooldown === 0 && (opp.guardActive || opp.posture <= 34)) {
      const breakChance = opp.guardActive
        ? r.stance === 'defensive'
          ? 0.65
          : 0.96
        : r.stance === 'defensive'
        ? 0.35
        : 0.65;
      if (this.rng() < breakChance) {
        return {
          kind: 'heavy',
          label: 'Brise-Garde',
          detail: 'Exploite la Garde — Parez ou Esquivez !',
        };
      }
    }

    // 6) Feinte agile (esquive + expose) : spectaculaire face à une grosse menace, jamais 2 fois de suite !
    if (
      r.feintCooldown === 0 &&
      r.lastAutoAction !== 'feint' &&
      !opp.exposed &&
      !opp.guardActive &&
      oppHpRatio > 0.3 &&
      r.stance !== 'defensive' &&
      (opp.rage >= 50 || opp.empowered || hpRatio < 0.65)
    ) {
      const feintChance =
        r.combatClass.id === 'assassin'
          ? 0.12
          : r.combatClass.id === 'archer'
          ? 0.08
          : 0.04;
      if (this.rng() < feintChance) {
        return {
          kind: 'strike',
          label: 'Feinte',
          detail: 'Feinte agile — prépare un coup critique !',
        };
      }
    }

    // 7) Garde tactique en cas de danger imminent (jamais en chaîne)
    const guardHpThreshold = r.stance === 'aggressive' ? 0.26 : 0.72;
    const guardChance =
      r.stance === 'aggressive'
        ? 0.03
        : r.combatClass.id === 'gladiateur'
        ? 0.25
        : 0.16;
    if (!r.guardActive && canGuardAgain && hpRatio < guardHpThreshold && oppHpRatio > 0.2 && this.rng() < guardChance) {
      return {
        kind: 'guard',
        label: 'Garde',
        detail: 'Posture défensive — utilisez Brise-Garde !',
      };
    }

    // 8) Coup Lourd (encore plus fréquent sur cible exposée ou en posture Offensive)
    const heavyChance =
      opp.exposed
        ? 0.68
        : r.stance === 'aggressive'
        ? 0.56
        : r.stance === 'defensive'
        ? 0.14
        : 0.32;
    if (r.heavyCooldown === 0 && this.rng() < heavyChance) {
      return {
        kind: 'heavy',
        label: 'Coup Lourd',
        detail: 'Assaut massif — Parez ou Esquivez !',
      };
    }

    return {
      kind: 'strike',
      label: 'Frappe',
      detail: 'Attaque standard',
    };
  }

  /**
   * Choix d'un sort pour le prochain tour : selon ce que la situation demande, et parmi ceux que
   * la ressource permettra de payer une fois rendue celle du début de tour.
   */
  private pickSpell(r: FighterCombatState, opp: FighterCombatState): SkillId | null {
    const castChance = r.resourceKind === 'mana' ? 0.92 : 0.72;
    const projected = Math.min(RESOURCE.max, r.resource + r.resourceRegen);
    const hp = r.hp / Math.max(1, r.maxHp);
    const oppHp = opp.hp / Math.max(1, opp.maxHp);
    const killZone = oppHp < 0.26;
    const afflicted = r.burnTurns > 0 || r.poisonTurns > 0 || r.bleedTurns > 0 || r.frostTurns > 0;
    const options: { id: SkillId; w: number }[] = [];
    let total = 0;
    for (const id of r.equippedSpells) {
      const spec = SPELL_SPECS[id];
      if (!spec || id === 'potion_tragique') continue;
      if (spec.once && r.usedSkills[id]) continue;
      // La recharge baisse d'un tour au début du prochain tour.
      if ((r.spellCooldowns[id] ?? 0) > 1) continue;
      if (spec.cost > projected) continue;
      let w: number;
      switch (spec.ai) {
        case 'heal':
          w =
            killZone && hp > 0.28
              ? 0
              : hp < (r.stance === 'defensive' ? 0.72 : r.stance === 'aggressive' ? 0.32 : 0.52)
              ? hp < 0.35
                ? 4.2
                : 2.8
              : 0;
          if (r.stance === 'defensive') w *= 1.8;
          else if (r.stance === 'aggressive') w *= 0.45;
          break;
        case 'shield':
          w =
            killZone || (spec.barrier ? r.manaShieldHp > 0 : r.aegisActive)
              ? 0
              : hp < 0.45
              ? 2.4
              : hp < 0.75
              ? 1.4
              : 0.55;
          if (r.stance === 'defensive') w *= 2.0;
          else if (r.stance === 'aggressive') w *= 0.35;
          break;
        case 'control':
          // Anti-frustration & intelligence : ne gaspille jamais un contrôle sur une cible immunisée !
          w =
            opp.stunnedTurns > 0 || opp.nettedTurns > 0 || opp.unstoppableTurns > 0 || opp.stunImmunityTurns > 0
              ? 0
              : opp.rage >= 80
              ? 1.9
              : 1.25;
          if (r.stance === 'defensive') w *= 1.4;
          break;
        case 'finisher':
          w = oppHp < 0.38 ? 4.2 : oppHp < 0.52 ? 2.1 : 0.45;
          if (opp.exposed) w *= 1.45;
          if (r.stance === 'aggressive') w *= 1.6;
          break;
        case 'mark':
          w = killZone || opp.markedTurns > 0 ? 0 : 1.6;
          if (r.stance === 'aggressive') w *= 1.4;
          break;
        case 'buff':
          w = killZone || r.empowered ? 0 : 1.0;
          if (r.stance === 'aggressive') w *= 1.5;
          break;
        case 'cleanse':
          w = killZone ? 0 : afflicted ? 1.8 : hp < 0.45 ? 0.65 : 0;
          if (r.stance === 'defensive') w *= 1.8;
          break;
        case 'disarm':
          w = killZone ? 0.3 : opp.activeWeapon ? 1.15 : 0.15;
          if (r.stance === 'defensive') w *= 1.5;
          break;
        case 'tempo':
          w = (spec.initiative ?? 0) >= 200 ? 1.3 : opp.rage >= 80 || hp < 0.48 ? 1.2 : 0.35;
          if (r.stance === 'defensive') w *= 1.45;
          break;
        default:
          w = (killZone ? 1.8 : 1.0) + spec.cost / 100;
          if (opp.exposed) w *= 1.25;
          if (r.stance === 'aggressive') w *= 1.65;
          else if (r.stance === 'defensive') w *= 0.65;
      }
      if (w > 0) {
        options.push({ id, w });
        total += w;
      }
    }
    if (options.length === 0 || this.rng() >= castChance) return null;
    let roll = this.rng() * total;
    for (const o of options) {
      roll -= o.w;
      if (roll <= 0) return o.id;
    }
    return options[options.length - 1].id;
  }

  private maybeSpawnArenaRelic(): void {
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

  private applyPostureDamage(target: FighterCombatState, amount: number, bySide: Side): boolean {
    if (amount <= 0 || target.hp <= 0) return false;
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
    this.events.push(ev);
    return ev;
  }

  public getAvailableManualActions(): ManualAction[] {
    const f = this.left;
    const weaponName = f.activeWeapon ? WEAPONS[f.activeWeapon].name : 'Poings';
    const actions: ManualAction[] = [
      {
        id: 'act_attack',
        kind: 'attack',
        label: 'Attaque',
        sublabel: this.right.exposed ? 'Critique garanti !' : weaponName,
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
            : this.right.guardActive || this.rightIntent.kind === 'guard'
            ? 'Brise Garde +50% !'
            : 'Coup lourd',
        cooldownLeft: f.heavyCooldown,
        disabled: this.finished || f.heavyCooldown > 0,
        accent: 'amber',
        hotkey: '2',
      },
      {
        id: 'act_guard',
        kind: 'guard',
        label: 'Garde',
        sublabel: '+25 Posture & Contre',
        cooldownLeft: 0,
        disabled: this.finished,
        accent: 'blue',
        hotkey: '3',
      },
      {
        id: 'act_feint',
        kind: 'feint',
        label: 'Feinte',
        sublabel: f.feintCooldown > 0 ? `Recharge ${f.feintCooldown}t` : 'Esquive & Expose',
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
        ? `PRÊT (${f.classCharges}/${cls.maxCharges} ${cls.resourceShort})`
        : `${f.classCharges}/${cls.specialThreshold} ${cls.resourceShort}`,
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
      const cost = spec?.cost ?? 0;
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
          ? spellHint(spec)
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
            levelWeaponMult *
            mastery.damageMult *
            getWeaponQualityMult(attacker.brute, attacker.activeWeapon) *
            (1 + attacker.sealBonuses.weaponDamagePct)
        )
      : Math.round(18 * levelWeaponMult);
    const bestOffStat = Math.max(
      attacker.effectiveStats.strength,
      attacker.effectiveStats.agility,
      attacker.effectiveStats.speed,
      attacker.effectiveStats.intelligence
    );
    const statBonus = Math.round(bestOffStat * 1.05);
    let dmg = canExec
      ? Math.max(defender.hp, Math.round(defender.maxHp * 0.34))
      : Math.max(
          18,
          Math.round((base + statBonus) * (1.05 + this.rng() * 0.2) * this.classPower(attacker) * this.markMult(defender))
        );

    if (!canExec && defender.vulnerable) {
      dmg = Math.round(dmg * 1.35);
      defender.vulnerable = false;
    }

    defender.guardActive = false;
    // L'Exécution achève quoi qu'il arrive ; la Furie, elle, passe par la barrière de mana.
    if (canExec) defender.hp = Math.max(0, defender.hp - dmg);
    else this.applyDamageToFighter(defender, dmg);
    this.addRage(defender, 18);
    const postureBroken = !canExec && this.applyPostureDamage(defender, 48 + mastery.postureBonus, side);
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
        isCrit: true,
        isDodged: false,
        isBlocked: false,
        isGuardBreak: true,
        isPostureBreak: postureBroken,
        isCounter: false,
        isDisarm: false,
        comboIndex: 1,
        comboTotal: 1,
        message: canExec
          ? `EXÉCUTION ! ${attacker.brute.name} achève ${defender.brute.name} (-${dmg} PV) !`
          : `${attacker.brute.name} déchaîne sa FURIE ! (-${dmg} PV)${postureBroken ? ' · POSTURE BRISÉE !' : ''}`,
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

    this.left.hp = Math.min(this.left.maxHp, this.left.hp + refunded);
    this.opponentDamageDealt = Math.max(0, this.opponentDamageDealt - refunded);

    const colosseumBonus = this.arenaId === 'colosseum' ? 1.2 : 1;
    this.grantRage(this.left, Math.round(30 * colosseumBonus));
    this.left.posture = Math.min(this.left.maxPosture, this.left.posture + 15);
    if (this.left.combatClass.id === 'gladiateur') {
      this.addClassCharge(this.left, 1);
    }
    this.left.comboStreak += 1;
    this.playerPerfectParries += 1;

    const postureBroken = this.applyPostureDamage(this.right, 42, 'left');

    ev.damage = reducedDmg;
    ev.isBlocked = true;
    ev.isPerfectParry = true;
    ev.isPostureBreak = postureBroken;
    ev.leftHpAfter = this.left.hp;
    ev.leftRageAfter = Math.round(this.left.rage);
    ev.leftPostureAfter = Math.round(this.left.posture);
    ev.rightPostureAfter = Math.round(this.right.posture);
    ev.comboStreakAfter = this.left.comboStreak;
    ev.message = postureBroken
      ? `PARADE PARFAITE ! Posture de ${this.right.brute.name} BRISÉE !`
      : `PARADE PARFAITE ! ${this.left.brute.name} dévie l’assaut (+30% Furie) !`;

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
    const postureRegen = attacker.stance === 'defensive' ? 14 : 8;
    attacker.posture = Math.min(attacker.maxPosture, attacker.posture + postureRegen);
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
            heal = Math.round(attacker.maxHp * 0.12);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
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
            heal = Math.round(attacker.maxHp * 0.1);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            this.grantRage(attacker, 40);
            attacker.empowered = true;
            defender.burnTurns = Math.max(defender.burnTurns, 2);
            statusApplied = 'burn';
            break;
          case 'time_stop':
            heal = Math.round(attacker.maxHp * 0.14);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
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
            message: `⚡ PHASE 2 — ${attacker.brute.name} déchaîne ${profile.phase2Name} ! (${profile.phase2Desc})`,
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
      const heal = Math.round(attacker.maxHp * 0.18);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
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

    // Skip if stunned or netted (grant 1 full turn of hard-CC immunity after recovering)
    if (attacker.stunnedTurns > 0) {
      attacker.stunnedTurns--;
      attacker.stunImmunityTurns = Math.max(attacker.stunImmunityTurns, 2);
      if (actorSide === 'right') this.rightIntent = this.rollRightIntent();
      else this.leftIntent = this.rollIntent('left');
      return preEvents.length > 0 ? preEvents : this.advanceOrStep(manualMode);
    }
    if (attacker.nettedTurns > 0) {
      attacker.nettedTurns--;
      attacker.stunImmunityTurns = Math.max(attacker.stunImmunityTurns, 2);
      if (actorSide === 'right') this.rightIntent = this.rollRightIntent();
      else this.leftIntent = this.rollIntent('left');
      return preEvents.length > 0 ? preEvents : this.advanceOrStep(manualMode);
    }

    if (manualMode && actorSide === 'left') {
      this.awaitingPlayerInput = true;
      return preEvents;
    }

    this.turn++;
    const turnEvents = this.executeAutoTurn(attacker, defender);
    if (!this.finished) {
      if (actorSide === 'right') this.rightIntent = this.rollRightIntent();
      else this.leftIntent = this.rollIntent('left');
    }
    return [...preEvents, ...turnEvents];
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
      heal = Math.round(picker.maxHp * 0.22);
      picker.hp = Math.min(picker.maxHp, picker.hp + heal);
      picker.posture = Math.min(picker.maxPosture, picker.posture + 25);
      message = `${picker.brute.name} saisit la Fiole de Vitalité (+${heal} PV & +25 Posture) !`;
    } else if (relic.kind === 'rage') {
      this.grantRage(picker, 45);
      message = `${picker.brute.name} absorbe l’Orbe de Furie (+45% Furie) !`;
    } else {
      picker.empowered = true;
      this.addRage(picker, 15);
      message = `${picker.brute.name} affûte sa lame (+35% dégâts au prochain coup) !`;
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
              : `${attacker.brute.name} lève sa Garde (+25 Posture, +28% Furie) !`,
        }),
      ];
    }

    if (action.kind === 'feint') {
      attacker.feintCooldown = 2;
      attacker.evadeBoost = true;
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

  private pickNextActor(): { actorSide: Side; actorIsPet: boolean } {
    for (let guard = 0; guard < 30; guard++) {
      const lWeaponSpd = this.left.activeWeapon ? WEAPONS[this.left.activeWeapon].speedBonus : 2;
      const rWeaponSpd = this.right.activeWeapon ? WEAPONS[this.right.activeWeapon].speedBonus : 2;
      const lFrostMult = this.left.frostTurns > 0 ? 0.85 : 1;
      const rFrostMult = this.right.frostTurns > 0 ? 0.85 : 1;

      const lSpeedRate = 34 + Math.pow(Math.max(1, this.left.effectiveStats.speed), 0.72) * 1.65 + lWeaponSpd * 0.75;
      const rSpeedRate = 34 + Math.pow(Math.max(1, this.right.effectiveStats.speed), 0.72) * 1.65 + rWeaponSpd * 0.75;

      this.left.initiative += Math.max(8, lSpeedRate * lFrostMult);
      this.right.initiative += Math.max(8, rSpeedRate * rFrostMult);

      if (this.left.petId && this.left.petHp > 0) {
        const lPetSpeed = PETS[this.left.petId].speed + (getPetLevel(this.left.brute, this.left.petId) - 1);
        this.left.petInitiative += 12 + lPetSpeed * 1.15 + this.left.brute.level * 0.2;
      }
      if (this.right.petId && this.right.petHp > 0) {
        const rPetSpeed = PETS[this.right.petId].speed + (getPetLevel(this.right.brute, this.right.petId) - 1);
        this.right.petInitiative += 12 + rPetSpeed * 1.15 + this.right.brute.level * 0.2;
      }

      const candidates: { side: Side; isPet: boolean; score: number }[] = [
        { side: 'left', isPet: false, score: this.left.initiative },
        { side: 'right', isPet: false, score: this.right.initiative },
      ];
      if (this.left.petId && this.left.petHp > 0) {
        candidates.push({ side: 'left', isPet: true, score: this.left.petInitiative });
      }
      if (this.right.petId && this.right.petHp > 0) {
        candidates.push({ side: 'right', isPet: true, score: this.right.petInitiative });
      }

      candidates.sort((a, b) => b.score - a.score);
      if (candidates[0].score >= 100) {
        if (candidates[0].isPet) {
          this.getSide(candidates[0].side).petInitiative -= 100;
        } else {
          this.getSide(candidates[0].side).initiative -= 100;
        }
        return { actorSide: candidates[0].side, actorIsPet: candidates[0].isPet };
      }
    }
    return { actorSide: 'left', actorIsPet: false };
  }

  private applyDotTicks(victim: FighterCombatState, other: FighterCombatState): CombatEvent[] {
    const emitted: CombatEvent[] = [];
    const dotTalentMult = (1 + other.talentBonuses.dotDamageMult) * (this.hasSkill(victim, 'cuir_tanne') ? 0.6 : 1);
    const venomMult = this.hasSkill(other, 'venin_persistant') ? 1.25 : 1;
    // Référence commune : la moyenne des PV max des deux combattants (voir DOT_TICK_RATIO).
    const dotRefHp = ((victim.maxHp + other.maxHp) / 2) * this.classPower(other);
    if (victim.burnTurns > 0 && victim.hp > 0) {
      victim.burnTurns--;
      const canyonBoost = this.arenaId === 'canyon' ? 1.15 : 1;
      const gearSpellBoost = 1 + other.gearBonuses.spellBoost * 0.5;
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

  private pickBestRemainingWeapon(attacker: FighterCombatState): WeaponId | null {
    if (attacker.remainingWeapons.length === 0) return null;
    let bestId = attacker.remainingWeapons[0];
    let bestScore = -1;
    for (const wId of attacker.remainingWeapons) {
      const def = WEAPONS[wId];
      if (!def) continue;
      const tier = attacker.brute.weaponUpgrades?.[wId] ?? 0;
      const score =
        ((def.minDmg + def.maxDmg) / 2) *
        (def.guaranteedDouble ? 1.5 : 1) *
        (1 + tier * COMBAT_CAPS.weaponDamageBonusPerTier) *
        getWeaponQualityMult(attacker.brute, wId);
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

    const levelScale = getLevelWeaponMasteryMult(attacker.brute.level);
    const mastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const chargeMult = 1 + (charges - cls.specialThreshold) * 0.16;
    // Réglage par classe, et une partie de l'armure de la cible s'applique aux spéciaux
    // (ils l'ignoraient totalement et pesaient jusqu'à 37 % des dégâts d'une classe).
    const specialPower =
      (cls.specialDmgMult ?? 1) * this.classPower(attacker) * this.intPower(attacker) * this.markMult(defender);
    const defenderDr = Math.min(
      COMBAT_CAPS.maxDamageReduction,
      (this.hasSkill(defender, 'peau_renforcee') ? 0.12 : 0) +
        defender.gearBonuses.damageReduction +
        (defender.combatClass.id === 'gladiateur' ? defender.classCharges * 0.04 : 0)
    );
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

    const spellMit = this.spellResistMult(defender);

    if (cls.id === 'gladiateur') {
      const raw = Math.round(
        (20 * levelScale + attacker.effectiveStats.strength * 1.02) *
          chargeMult *
          mastery.damageMult *
          cls.meleeDmgMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, Math.max(7, raw));
      const heal = Math.round(attacker.maxHp * 0.1);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      const stunned = this.rng() < 0.55 && this.tryControl(defender);
      if (stunned) defender.stunnedTurns = Math.max(defender.stunnedTurns, 1);
      attacker.guardActive = true;
      attacker.posture = Math.min(attacker.maxPosture, attacker.posture + 28);
      const postureBroken = this.applyPostureDamage(defender, 38, attacker.side);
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
        (22 * levelScale + attacker.effectiveStats.strength * 1.12) *
          chargeMult *
          mastery.damageMult *
          cls.meleeDmgMult *
          (wasGuarding ? 1.25 : 1) *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, Math.max(8, raw));
      const heal = Math.round(attacker.maxHp * 0.18);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      const postureBroken = this.applyPostureDamage(defender, 44, attacker.side);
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
        (17 * levelScale + attacker.effectiveStats.agility * 0.72 + attacker.effectiveStats.speed * 0.3) *
          chargeMult *
          mastery.damageMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, Math.max(7, raw));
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
      const spellMult = (1 + attacker.gearBonuses.spellBoost + mastery.spellBoost) * cls.spellDmgMult;
      const raw = Math.round(
        (15 * levelScale + attacker.effectiveStats.intelligence * 0.6) *
          spellMult *
          SPELL_SCHOOL_SCALE.arcane *
          chargeMult *
          spellMit *
          specialPower
      );
      const dmg = this.applyDamageToFighter(defender, Math.max(6, raw));
      const barrier = Math.round(attacker.maxHp * 0.12);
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
          message: `SURCHARGE COSMIQUE ! Météore (-${dmg} PV) & Barrière de Mana (+${barrier}) !`,
        })
      );
    } else {
      // Assassin: Shadow Step behind enemy + double critical slash + Bleed
      const raw = Math.round(
        (20 * levelScale + attacker.effectiveStats.agility * 0.78 + attacker.effectiveStats.speed * 0.5) *
          chargeMult *
          mastery.damageMult *
          specialPower *
          specialArmor
      );
      const dmg = this.applyDamageToFighter(defender, Math.max(8, raw));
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

    attacker.resource = Math.max(0, attacker.resource - spec.cost);
    if (spec.once) attacker.usedSkills[skillId] = true;
    if (spec.cooldown) attacker.spellCooldowns[skillId] = spec.cooldown;

    const mastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const wasGuarding = defender.guardActive;
    const underDome = defender.aegisActive;
    let dmg = 0;
    let heal = 0;
    let barrier = 0;
    let blockedByDome = false;
    let isGuardShatter = false;
    let isPostureBreak = false;
    let isDisarm = false;
    let isResisted = false;
    let echoed = false;
    let disarmedWeapon: WeaponId | undefined;
    const tags: string[] = [];
    let status: CombatEvent['statusApplied'];

    if (spec.dmg) {
      const d = spec.dmg;
      const base =
        d.base * getLevelWeaponMasteryMult(attacker.brute.level) +
        (d.str ?? 0) * st.strength +
        (d.agi ?? 0) * st.agility +
        (d.spd ?? 0) * st.speed +
        (d.ap ?? 0) * st.intelligence * INTELLIGENCE.arcanePower +
        (d.rand ? Math.floor(this.rng() * d.rand) : 0);
      let boost = attacker.gearBonuses.spellBoost + mastery.spellBoost;
      let mult = (spec.power ?? 1) * SPELL_SCHOOL_SCALE[spec.school] * SPELL_CLASS_SCALE[cls.id];
      if (spec.school === 'arcane') {
        boost += (cls.id === 'arcaniste' ? attacker.classCharges * 0.04 : 0) + (this.hasSkill(attacker, 'maitrise_arcanes') ? 0.1 : 0);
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
      mult *= (1 + boost) * this.intPower(attacker) * this.classPower(attacker) * this.spellResistMult(defender) * this.markMult(defender);
      // Modificateurs de posture (Équilibrée / Offensive / Défensive) appliqués aussi aux sorts & techniques
      if (attacker.stance === 'aggressive') mult *= 1.15;
      else if (attacker.stance === 'defensive') mult *= 0.88;
      if (defender.stance === 'aggressive') mult *= 1.12;
      else if (defender.stance === 'defensive') mult *= 0.84;

      // Garde et dôme de l'Égide : seuls les sorts perforants les ignorent.
      if (underDome && spec.guard !== 'pierce') {
        mult *= 0.35;
        blockedByDome = true;
      } else if (wasGuarding) {
        if (spec.guard === 'reduced') mult *= spec.guardFactor ?? 0.6;
        else if (spec.guard === 'break') {
          mult *= spec.guardFactor ?? 1.25;
          isGuardShatter = true;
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
      dmg = Math.max(d.min ?? 2, Math.round(base * mult));
      this.applyDamageToFighter(defender, dmg);
    }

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
      isPostureBreak = this.applyPostureDamage(defender, spec.posture * scale, attacker.side);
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
    if (spec.healRatio) heal += Math.round(attacker.maxHp * spec.healRatio);
    if (spec.healFromDmg && dmg > 0) heal += Math.max(1, Math.round(dmg * spec.healFromDmg));
    if (heal > 0) attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    if (spec.barrier) {
      const power = spec.power ?? 1;
      barrier = Math.round(attacker.maxHp * spec.barrier * (1 + attacker.gearBonuses.spellBoost * 0.3) * power);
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

    const isCrit = Boolean(spec.crit) && dmg > 0;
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
        isBlocked: blockedByDome,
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
        message,
      })
    );
    if (defender.hp <= 0) emitted.push(this.finalizeKo(attacker.side, defender.side));
    return emitted;
  }

  private executeAttackSequence(
    attacker: FighterCombatState,
    defender: FighterCombatState,
    isHeavy: boolean
  ): CombatEvent[] {
    const emitted: CombatEvent[] = [];
    const targetIsPet = Boolean(defender.petId && defender.petHp > 0 && !isHeavy && this.rng() < 0.25);

    const weaponDef = attacker.activeWeapon ? WEAPONS[attacker.activeWeapon] : null;
    const atkMastery = getWeaponMasteryBonuses(attacker.brute, attacker.activeWeapon);
    const speedDiffBonus =
      Math.tanh(relativeGap(attacker.effectiveStats.speed, defender.effectiveStats.speed) * 2.6) * 0.14;
    const shieldComboMod = attacker.gearBonuses.hasShield
      ? -attacker.gearBonuses.comboPenalty
      : NO_SHIELD_BONUS.comboBonus;
    const baseComboChance = Math.max(
      0.04,
      (weaponDef ? weaponDef.comboChance : 0.24) +
        atkMastery.comboBonus +
        attacker.combatClass.comboBonus +
        shieldComboMod +
        (this.hasSkill(attacker, 'tornade') ? 0.25 : 0) +
        (weaponDef?.type === 'ranged' && this.hasSkill(attacker, 'tir_jumele') ? 0.18 : 0) +
        Math.max(0, speedDiffBonus)
    );

    let hits = 1;
    if (!isHeavy) {
      if (weaponDef?.guaranteedDouble) {
        hits = 2;
        if (this.rng() < Math.min(0.42, 0.24 + atkMastery.comboBonus + attacker.combatClass.comboBonus)) hits = 3;
      } else if (this.rng() < Math.min(0.68, baseComboChance)) {
        hits = 2;
        if (this.rng() < Math.min(0.38, baseComboChance * 0.5)) hits = 3;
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

    // Counter-attack check (guaranteed if defender had active Guard stance! +15% in Dojo arena!)
    if (!this.finished && !targetIsPet && defender.nettedTurns === 0 && defender.stunnedTurns === 0) {
      const defWeapon = defender.activeWeapon ? WEAPONS[defender.activeWeapon] : null;
      const defMastery = getWeaponMasteryBonuses(defender.brute, defender.activeWeapon);
      const dojoBonus = this.arenaId === 'dojo' ? 0.15 : 0;
      const agiCounterDiff =
        Math.tanh(relativeGap(defender.effectiveStats.agility, attacker.effectiveStats.agility) * 2.6) * 0.12;
      const rawCounter = defender.aegisActive
        ? 1
        : defender.guardActive
        ? 0.92
        : Math.min(
            COMBAT_CAPS.maxCounterChance,
            0.1 +
              dojoBonus +
              defender.gearBonuses.counterBonus +
              defMastery.counterBonus +
              (defWeapon ? defWeapon.counterBonus : 0.05) +
              (this.hasSkill(defender, 'sixieme_sens') ? 0.18 : 0) +
              Math.max(0, agiCounterDiff)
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
    let dmg = 0;
    let isCrit = false;
    let doubleBite = false;

    if (!isDodged) {
      const rollHit = () => {
        const baseDmg = petStats.minDmg + Math.floor(this.rng() * (petStats.maxDmg - petStats.minDmg + 1));
        let h = Math.round(baseDmg * (this.hasSkill(attacker, 'maitre_betes') ? 1.3 : 1) * this.markMult(defender));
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
      this.addRage(defender, 10);
      this.addRage(attacker, 8);
      if (attacker.side === 'left') {
        this.playerDamageDealt += dmg;
        if (isCrit) this.playerCrits++;
      } else {
        this.opponentDamageDealt += dmg;
      }
    } else if (defender.side === 'left') {
      this.playerDodges++;
    }

    const petLabel = petStats.isAlpha ? `${pet.name} Alpha` : petLevel > 1 ? `${pet.name} Niv.${petLevel}` : pet.name;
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
      message: isDodged
        ? `${defender.brute.name} esquive le bond de ${petLabel} !`
        : `${petLabel} ${doubleBite ? 'enchaîne 2 morsures sur' : 'mord'} ${defender.brute.name} (-${dmg} PV)${isCrit ? ' CRITIQUE !' : ''}`,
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

    const isArcaneOrb =
      (weaponDef?.type === 'arcane' || weaponDef?.id === 'canon_mitraille') && !isCounter;
    const bowKey = weaponDef ? weaponDef.visualKey ?? weaponDef.id : '';
    const isArrow =
      weaponDef?.type === 'ranged' &&
      !isArcaneOrb &&
      (bowKey === 'arc_court' || bowKey === 'arc_chasse' || bowKey === 'arc_composite' || bowKey === 'arc_cristal' || bowKey === 'arbalete') &&
      !isCounter;
    const isThrow = Boolean(weaponDef?.throwable && !isArcaneOrb && !isArrow && !isCounter);
    const isRangedShot = isThrow || isArrow || isArcaneOrb;
    const guardBreak = isHeavy || Boolean(weaponDef?.guardBreak);

    const targetAgi =
      targetIsPet && defender.petId ? PETS[defender.petId].agility : defender.effectiveStats.agility;
    const attackerAcc = Math.max(
      attacker.effectiveStats.agility,
      attacker.effectiveStats.speed * 0.7 + attacker.effectiveStats.strength * 0.38
    );
    const agiDodgeDelta = Math.tanh(relativeGap(targetAgi, attackerAcc) * 2.6) * 0.17;
    const assassinShadowDodge = defender.combatClass.id === 'assassin' ? defender.classCharges * 0.025 : 0;
    const baseDodge = Math.min(
      COMBAT_CAPS.maxDodgeChance,
      Math.max(
        0.04,
        0.07 +
          defender.gearBonuses.dodgeBonus +
          defender.combatClass.dodgeBonus +
          assassinShadowDodge +
          defMastery.dodgeBonus +
          (this.hasSkill(defender, 'felin') ? 0.03 : 0) +
          (this.hasSkill(defender, 'ombre_fuyante') ? 0.04 : 0) +
          agiDodgeDelta -
          attacker.combatClass.accuracyBonus -
          (isHeavy ? 0.04 : 0)
      )
    );
    const dodgeChance = defender.evadeBoost ? Math.min(0.82, baseDodge + 0.5) : baseDodge;
    const isDodged = !targetIsPet && defender.nettedTurns === 0 && !defender.guardActive && this.rng() < dodgeChance;
    if (defender.evadeBoost && !targetIsPet) {
      defender.evadeBoost = false;
    }

    // Shields & Active Guard CAN block Ranged/Arcane shots (giving Shields clear counter-play vs Archers/Mages!)
    const stanceBlockBonus = defender.stance === 'defensive' ? 0.14 : 0;
    const murAcierBlock = this.hasSkill(defender, 'mur_acier') ? 0.08 : 0;
    const rawPassiveBlock = Math.min(
      COMBAT_CAPS.maxBlockChance,
      0.06 +
        stanceBlockBonus +
        murAcierBlock +
        defender.gearBonuses.blockBonus +
        defender.combatClass.blockBonus +
        defMastery.blockBonus +
        (defWeaponDef ? defWeaponDef.blockBonus : 0)
    );
    let blockChance = 0;
    if (!isDodged && !targetIsPet && !guardBreak && (!defender.exposed || defender.guardActive)) {
      if (!isRangedShot) {
        blockChance = defender.guardActive ? COMBAT_CAPS.maxGuardBlockChance : rawPassiveBlock;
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
    let heal = 0;
    let reflectDamage = 0;
    let isCrit = false;
    let isDisarm = false;
    let isGuardShatter = false;
    let isPostureBreak = false;
    let isResisted = false;
    let disarmedWeapon: WeaponId | undefined;
    let statusApplied: CombatEvent['statusApplied'];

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

      // Coherent stat scaling per playstyle:
      // - Ranged (Bows, Shurikens, Chakram, Canon) -> Agility + Speed
      // - Arcane (bâton, orbe, sceptre) -> Intelligence, un peu de Rapidité, et les bonus de sorts
      // - Nimble blades/whip/fan -> Agility + Strength
      // - Heavy melee -> Strength
      const isNimbleWeapon =
        Boolean(weaponDef) &&
        (weaponDef!.speedBonus >= 3 ||
          weaponDef!.type === 'whip' ||
          weaponDef!.type === 'exotic' ||
          weaponDef!.visualKey === 'couteau' ||
          weaponDef!.visualKey === 'dagues_venin' ||
          weaponDef!.visualKey === 'lames_doubles' ||
          weaponDef!.visualKey === 'katana');
      let statScaling: number;
      if (!weaponDef) {
        statScaling = Math.round(attacker.effectiveStats.strength * 0.92);
      } else if (weaponDef.type === 'ranged') {
        statScaling = Math.round(
          attacker.effectiveStats.agility * 0.52 + attacker.effectiveStats.speed * 0.22
        );
      } else if (weaponDef.type === 'arcane') {
        statScaling = Math.round(
          attacker.effectiveStats.intelligence * INTELLIGENCE.staffInt + attacker.effectiveStats.speed * INTELLIGENCE.staffSpeed
        );
      } else if (isNimbleWeapon) {
        statScaling = Math.round(
          attacker.effectiveStats.strength * 0.4 + attacker.effectiveStats.agility * 0.36
        );
      } else {
        statScaling = Math.round(attacker.effectiveStats.strength * 0.82);
      }

      if (weaponDef?.guaranteedDouble) {
        statScaling = Math.round(statScaling * 0.72);
      }

      let total = rawWeapon + statScaling;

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
        const arcaneBoost =
          1 +
          (attacker.gearBonuses.spellBoost +
            atkMastery.spellBoost +
            (this.hasSkill(attacker, 'maitrise_arcanes') ? 0.1 : 0)) *
            0.5;
        // Le tir d'une arme arcanique reste en retrait : la force d'un mage, ce sont ses sorts.
        total = Math.round(total * arcaneBoost * attacker.combatClass.arcaneDmgMult * ARCANE_SHOT_MULT);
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

      // Combat Stance attack/defense modifiers
      if (attacker.stance === 'aggressive') total = Math.round(total * 1.2);
      else if (attacker.stance === 'defensive') total = Math.round(total * 0.88);
      if (!targetIsPet) {
        if (defender.stance === 'aggressive') total = Math.round(total * 1.15);
        else if (defender.stance === 'defensive') total = Math.round(total * 0.8);
      }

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
      total = Math.round(total * this.classPower(attacker));
      if (!targetIsPet) total = Math.round(total * this.markMult(defender));

      // Vulnerable target from Posture Break takes +35% bonus damage!
      if (!targetIsPet && defender.vulnerable) {
        total = Math.round(total * 1.35);
        defender.vulnerable = false;
      }

      const stanceCritBonus = attacker.stance === 'aggressive' ? 0.14 : 0;
      const hunterBonus =
        (this.hasSkill(attacker, 'instinct_chasseur') ? 0.08 : 0) +
        (this.hasSkill(attacker, 'oeil_lynx') ? 0.08 : 0) +
        (this.hasSkill(attacker, 'ombre_mortelle') ? 0.07 : 0);
      const assassinShadowCrit = attacker.combatClass.id === 'assassin' ? attacker.classCharges * 0.03 : 0;
      const noShieldCrit = !attacker.gearBonuses.hasShield ? NO_SHIELD_BONUS.critBonus : 0;
      const classCrit =
        attacker.combatClass.critBonus +
        assassinShadowCrit +
        (weaponDef?.type === 'ranged' ? attacker.combatClass.rangedCritBonus : 0);
      const agiCritScale = Math.min(
        0.22,
        0.085 * levelNormalizedStat(attacker.effectiveStats.agility, attacker.brute.level)
      );
      const critChance =
        0.11 +
        attacker.gearBonuses.critBonus +
        atkMastery.critBonus +
        classCrit +
        noShieldCrit +
        hunterBonus +
        stanceCritBonus +
        agiCritScale +
        (isHeavy ? 0.14 : 0);
      const forcedCrit = !targetIsPet && defender.exposed;
      if (forcedCrit) defender.exposed = false;

      if (!isBlocked && (forcedCrit || this.rng() < Math.min(COMBAT_CAPS.maxCritChance, critChance))) {
        isCrit = true;
        const critMult =
          1.5 +
          Math.min(
            0.46,
            attacker.gearBonuses.critDamageBonus +
              attacker.combatClass.critDmgBonus +
              atkMastery.critDamageBonus +
              (this.hasSkill(attacker, 'instinct_chasseur') ? 0.12 : 0) +
              (this.hasSkill(attacker, 'ombre_mortelle') ? 0.16 : 0)
          );
        total = Math.round(total * critMult);
      }

      if (isBlocked) {
        const blockFactor =
          defender.guardActive || aegisDome ? 0.35 : defender.gearBonuses.hasShield ? 0.38 : 0.46;
        total = Math.max(2, Math.round(total * blockFactor));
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

      // Unified Damage Reduction (Peau de Bronze + Bastion Charges + Equipped Gear & Shield, capped at COMBAT_CAPS.maxDamageReduction)
      if (!targetIsPet) {
        const bastionDr = defender.combatClass.id === 'gladiateur' ? defender.classCharges * 0.04 : 0;
        const combinedDr = Math.min(
          COMBAT_CAPS.maxDamageReduction,
          (this.hasSkill(defender, 'peau_renforcee') ? 0.12 : 0) +
            defender.gearBonuses.damageReduction +
            bastionDr
        );
        if (combinedDr > 0) {
          total = Math.max(2, Math.round(total * (1 - combinedDr)));
        }
      }

      dmg = Math.max(2, total);

      // Armor / Shield thorns reflection (capped at COMBAT_CAPS.maxReflectRatio for PvP fairness)
      if (!targetIsPet && defender.gearBonuses.reflectRatio > 0 && !isRangedShot) {
        const cappedReflect = Math.min(COMBAT_CAPS.maxReflectRatio, defender.gearBonuses.reflectRatio);
        const armorReflect = Math.max(2, Math.round(dmg * cappedReflect));
        reflectDamage += armorReflect;
        attacker.hp = Math.max(0, attacker.hp - armorReflect);
      }

      if (targetIsPet) {
        const defPetDr =
          defender.petId && getPetLevel(defender.brute, defender.petId) >= 6 ? 0.85 : 1;
        const petTaken = Math.max(1, Math.round(dmg * defPetDr));
        defender.petHp = Math.max(0, defender.petHp - petTaken);
      } else {
        this.applyDamageToFighter(defender, dmg);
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
            hunterPostureMult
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
        if (!targetIsPet) defender.comboStreak = 0;
      }

      // Combined lifesteal (Vampirisme + Soif de Sang + Berserker Frenzy + Equipped Amulet + Weapon)
      const frenzyLifesteal = attacker.combatClass.id === 'berserker' ? attacker.classCharges * 0.03 : 0;
      const totalLifesteal = Math.min(
        COMBAT_CAPS.maxLifestealRatio,
        (this.hasSkill(attacker, 'vampirisme') ? 0.18 : 0) +
          (this.hasSkill(attacker, 'soif_sang') ? 0.1 : 0) +
          frenzyLifesteal +
          attacker.gearBonuses.lifestealRatio +
          (weaponDef?.lifestealRatio ?? 0)
      );
      if (!isBlocked && totalLifesteal > 0 && attacker.hp > 0) {
        heal = Math.max(2, Math.round(dmg * totalLifesteal));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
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
        ? `${profile.sealName} ÉVEILLÉ ★ : ${profile.sealAwakenedDesc}`
        : undefined
      : undefined;

    return {
      winner,
      totalTurns: this.turn,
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
