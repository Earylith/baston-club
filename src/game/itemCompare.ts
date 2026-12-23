import {
  COMBAT_CAPS,
  computePowerRating,
  getBruteCombatClass,
  getScaledGearStats,
  getWeaponQuality,
  getWeaponQualityInfo,
} from './balance';
import { shootsArrows } from './attributes';
import { computeFullCombatStats } from './combatStats';
import { computeActiveGearSets } from './gearSets';
import { pointLines, points } from './points';
import { PROPERTY_IDS, PropertyId, PropertyMap } from './properties';
import { RESOURCE_META, resourceKindOf } from './spells';
import { Brute, BruteStats, GearDef, WeaponDef } from './types';

export type ComparableItem =
  | { kind: 'gear'; item: GearDef }
  | { kind: 'weapon'; item: WeaponDef };

/**
 * Vérifie que deux objets peuvent être comparés :
 * - même catégorie (arme vs arme, ou équipement vs équipement)
 * - pour l'équipement, exactement le même emplacement (casque vs casque, plastron vs plastron…)
 * - deux objets distincts.
 */
export function canCompareItems(
  a: ComparableItem | null | undefined,
  b: ComparableItem | null | undefined
): boolean {
  if (!a || !b) return false;
  if (a.kind !== b.kind) return false;
  if (a.item.id === b.item.id) return false;
  if (a.kind === 'gear' && b.kind === 'gear') {
    return a.item.slot === b.item.slot;
  }
  return true;
}

export interface StatDiffRow {
  key: string;
  label: string;
  leftText: string;
  rightText: string;
  deltaText: string;
  /** 'up' = right (candidate) est meilleur, 'down' = left (actuel) est meilleur, 'same' = égal */
  direction: 'up' | 'down' | 'same';
}

/** Une propriété qui change de valeur entre les deux objets (0 : absente). */
export interface PropChange {
  id: PropertyId;
  left: number;
  right: number;
}

function propChanges(left: PropertyMap | undefined, right: PropertyMap | undefined, leftMult = 1, rightMult = 1): PropChange[] {
  return PROPERTY_IDS.map((id) => ({ id, left: (left?.[id] ?? 0) * leftMult, right: (right?.[id] ?? 0) * rightMult }))
    .filter((c) => Math.abs(c.left - c.right) > 0.0005)
    .sort((a, b) => b.right - b.left - (a.right - a.left));
}

export interface GearComparisonResult {
  ipDelta: number;
  leftIp: number;
  rightIp: number;
  rows: StatDiffRow[];
  props: PropChange[];
  setChanges: { label: string; kind: 'gained' | 'lost' }[];
}

export interface WeaponComparisonResult {
  ipDelta: number;
  leftIp: number;
  rightIp: number;
  rows: StatDiffRow[];
  props: PropChange[];
  gainedTraits: string[];
  lostTraits: string[];
  sharedTraits: string[];
}

function fmtSignedInt(delta: number, suffix = ''): string {
  const rounded = Math.round(delta);
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : ''}${rounded}${suffix}`;
}

function fmtSignedPct(deltaRatio: number): string {
  const pct = Math.round(deltaRatio * 100);
  if (pct === 0) return '0 %';
  return `${pct > 0 ? '+' : ''}${pct} %`;
}

function fmtPct(ratio: number): string {
  return `${Math.round(ratio * 100)} %`;
}

function fmtSignedOneDecimal(delta: number): string {
  const r = Math.round(delta * 10) / 10;
  if (r === 0) return '0';
  return `${r > 0 ? '+' : ''}${r.toString().replace('.', ',')}`;
}

function pushNumericDiff(
  rows: StatDiffRow[],
  key: string,
  label: string,
  leftVal: number,
  rightVal: number,
  opts?: { isPct?: boolean; isPts?: boolean; invertGood?: boolean; suffix?: string }
) {
  if (Math.abs(leftVal) < 0.0001 && Math.abs(rightVal) < 0.0001) return;
  // les bonus en points s'écrivent sans « % »
  if (opts?.isPts) {
    leftVal *= 100;
    rightVal *= 100;
  }
  const diff = rightVal - leftVal;
  const isPct = opts?.isPct ?? false;
  const invert = opts?.invertGood ?? false;
  const suffix = opts?.suffix ?? '';
  const eps = isPct ? 0.004 : 0.05;
  let direction: StatDiffRow['direction'] = 'same';
  if (Math.abs(diff) >= eps) {
    const rightHigher = diff > 0;
    direction = (invert ? !rightHigher : rightHigher) ? 'up' : 'down';
  }
  rows.push({
    key,
    label,
    leftText: isPct ? fmtPct(leftVal) : `${Math.round(leftVal)}${suffix}`,
    rightText: isPct ? fmtPct(rightVal) : `${Math.round(rightVal)}${suffix}`,
    deltaText: isPct ? fmtSignedPct(diff) : fmtSignedInt(diff, suffix),
    direction,
  });
}

/**
 * Compare deux pièces d'équipement (généralement l'actuelle portée `left` vs la candidate `right`).
 * Si `left` est null (emplacement vide), compare contre 0.
 */
export function compareGearItems(
  brute: Brute,
  left: GearDef | null,
  right: GearDef,
  options?: { leftTier?: number; rightTier?: number }
): GearComparisonResult {
  const cls = getBruteCombatClass(brute);
  const gUp = brute.gearUpgrades ?? {};
  const leftTier = options?.leftTier ?? (left ? gUp[left.id] ?? 0 : 0);
  const rightTier = options?.rightTier ?? (brute.ownedGear?.includes(right.id) ? gUp[right.id] ?? 0 : 0);

  const leftStats: Partial<BruteStats> = left ? getScaledGearStats(left, leftTier) : {};
  const rightStats: Partial<BruteStats> = getScaledGearStats(right, rightTier);

  const rows: StatDiffRow[] = [];
  pushNumericDiff(rows, 'hp', 'PV', leftStats.hp ?? 0, rightStats.hp ?? 0);
  pushNumericDiff(rows, 'strength', 'Force', leftStats.strength ?? 0, rightStats.strength ?? 0);
  pushNumericDiff(rows, 'agility', 'Agilité', leftStats.agility ?? 0, rightStats.agility ?? 0);
  pushNumericDiff(rows, 'speed', 'Rapidité', leftStats.speed ?? 0, rightStats.speed ?? 0);
  pushNumericDiff(rows, 'intelligence', 'Intelligence', leftStats.intelligence ?? 0, rightStats.intelligence ?? 0);

  pushNumericDiff(rows, 'blockBonus', 'Parade', left?.blockBonus ?? 0, right.blockBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'counterBonus', 'Contre', left?.counterBonus ?? 0, right.counterBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'dodgeBonus', 'Esquive', left?.dodgeBonus ?? 0, right.dodgeBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'critBonus', 'Critique', left?.critBonus ?? 0, right.critBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'critDamageBonus', 'Dégâts critiques', left?.critDamageBonus ?? 0, right.critDamageBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'spellBoost', 'Puissance des sorts', left?.spellBoost ?? 0, right.spellBoost ?? 0, { isPts: true });
  pushNumericDiff(rows, 'damageReduction', 'Armure', left?.damageReduction ?? 0, right.damageReduction ?? 0, { isPts: true });
  pushNumericDiff(rows, 'lifestealRatio', 'Vol de vie', left?.lifestealRatio ?? 0, right.lifestealRatio ?? 0, { isPts: true });
  pushNumericDiff(rows, 'reflectRatio', 'Renvoi', left?.reflectRatio ?? 0, right.reflectRatio ?? 0, { isPts: true });

  const leftPosture = left ? (left.postureBonus ?? 0) + leftTier * 5 : 0;
  const rightPosture = (right.postureBonus ?? 0) + rightTier * 5;
  pushNumericDiff(rows, 'postureBonus', 'Posture', leftPosture, rightPosture);
  pushNumericDiff(rows, 'startingRage', 'Furie au départ', left?.startingRage ?? 0, right.startingRage ?? 0);
  pushNumericDiff(rows, 'rageGainBonus', 'Gain de Furie', left?.rageGainBonus ?? 0, right.rageGainBonus ?? 0, { isPct: true });

  const resLabel = RESOURCE_META[resourceKindOf(cls.id)].label;
  pushNumericDiff(rows, 'resourceRegen', `${resLabel} / tour`, left?.resourceRegen ?? 0, right.resourceRegen ?? 0);
  pushNumericDiff(rows, 'comboPenalty', 'Malus Combo', left?.comboPenalty ?? 0, right.comboPenalty ?? 0, {
    isPts: true,
    invertGood: true,
  });

  // Calcul d'IP & changements de Panoplie
  const ownedGear = brute.ownedGear ?? [];
  const equipped = brute.equippedGear ?? {};
  const leftBrute: Brute = left
    ? {
        ...brute,
        ownedGear: ownedGear.includes(left.id) ? ownedGear : [...ownedGear, left.id],
        equippedGear: { ...equipped, [left.slot]: left.id },
        gearUpgrades: { ...gUp, [left.id]: leftTier },
      }
    : { ...brute, equippedGear: { ...equipped, [right.slot]: null } };

  const rightBrute: Brute = {
    ...brute,
    ownedGear: ownedGear.includes(right.id) ? ownedGear : [...ownedGear, right.id],
    equippedGear: { ...equipped, [right.slot]: right.id },
    gearUpgrades: { ...gUp, [right.id]: rightTier },
  };

  const leftIp = computePowerRating(leftBrute);
  const rightIp = computePowerRating(rightBrute);

  // Comparer les paliers de panoplies actifs avant / après
  const leftSetKeys = new Set<string>();
  const leftSetLabels = new Map<string, string>();
  for (const s of computeActiveGearSets(leftBrute)) {
    for (const tier of s.activeTiers) {
      const k = `${s.set.id}:${tier.requiredPieces}`;
      leftSetKeys.add(k);
      leftSetLabels.set(k, `${s.set.shortName} (${tier.requiredPieces}p) : ${tier.passiveTitle ?? tier.label}`);
    }
  }
  const rightSetKeys = new Set<string>();
  const rightSetLabels = new Map<string, string>();
  for (const s of computeActiveGearSets(rightBrute)) {
    for (const tier of s.activeTiers) {
      const k = `${s.set.id}:${tier.requiredPieces}`;
      rightSetKeys.add(k);
      rightSetLabels.set(k, `${s.set.shortName} (${tier.requiredPieces}p) : ${tier.passiveTitle ?? tier.label}`);
    }
  }

  const setChanges: GearComparisonResult['setChanges'] = [];
  for (const [k, label] of rightSetLabels.entries()) {
    if (!leftSetKeys.has(k)) setChanges.push({ label, kind: 'gained' });
  }
  for (const [k, label] of leftSetLabels.entries()) {
    if (!rightSetKeys.has(k)) setChanges.push({ label, kind: 'lost' });
  }

  return {
    ipDelta: rightIp - leftIp,
    leftIp,
    rightIp,
    rows,
    props: propChanges(
      left?.props,
      right.props,
      1 + leftTier * COMBAT_CAPS.propertyBonusPerTier,
      1 + rightTier * COMBAT_CAPS.propertyBonusPerTier
    ),
    setChanges,
  };
}

/** Chiffres d'une arme au-delà de ses dégâts : « +26 Contre », « +4 Rapidité »… */
export function weaponNumbers(w: WeaponDef): string[] {
  const out = pointLines({ comboBonus: w.comboChance, counterBonus: w.counterBonus, blockBonus: w.blockBonus });
  if (w.speedBonus) out.push(`${w.speedBonus > 0 ? '+' : '−'}${Math.abs(w.speedBonus)} Rapidité`);
  if (w.extraPostureDmg) out.push(`+${w.extraPostureDmg} dégâts de posture`);
  if (w.disarmChance) out.push(`Désarme : ${Math.round(w.disarmChance * 100)} %`);
  return out;
}

/** Particularités d'une arme, sans ses propriétés. */
export function weaponTraits(w: WeaponDef): string[] {
  const traits: string[] = [];
  if (w.guaranteedDouble) traits.push('Double coup garanti');
  if (w.guardBreak) traits.push('Brise-Garde');
  if (w.inflictsBleed) traits.push('Saignement');
  if (w.inflictsPoison) traits.push('Poison');
  if (w.inflictsBurn) traits.push('Brûlure');
  if (w.inflictsFrost) traits.push('Givre');
  if (w.inflictsStun) traits.push('Étourdissement');
  if (w.lifestealRatio && w.lifestealRatio > 0) {
    traits.push(`+${points(w.lifestealRatio)} Vol de vie`);
  }
  if (w.throwable && !shootsArrows(w)) traits.push('Se lance');
  return traits;
}

function getEffectiveWeaponDamageRange(
  w: WeaponDef,
  quality: number,
  upgradeTier: number
): { lo: number; hi: number; avg: number; dpt: number } {
  const qMult = getWeaponQualityInfo(quality).mult;
  const tMult = 1 + upgradeTier * COMBAT_CAPS.weaponDamageBonusPerTier;
  const lo = Math.round(w.minDmg * qMult * tMult);
  const hi = Math.round(w.maxDmg * qMult * tMult);
  const avg = (lo + hi) / 2;
  const dpt = w.guaranteedDouble ? avg * 2 : avg;
  return { lo, hi, avg, dpt };
}

/**
 * Compare deux armes (`left` = actuelle en main ou épinglée, `right` = candidate) en tenant compte
 * des dégâts effectifs (qualité + renfort + double coup), rapidité, combo, parade, contre, portée et effets.
 */
export function compareWeaponItems(
  brute: Brute,
  left: WeaponDef | null,
  right: WeaponDef,
  options?: { leftTier?: number; rightTier?: number }
): WeaponComparisonResult {
  const wUp = brute.weaponUpgrades ?? {};
  const leftOwned = left ? brute.weapons.includes(left.id) : false;
  const rightOwned = brute.weapons.includes(right.id);

  const leftTier = options?.leftTier ?? (left && leftOwned ? wUp[left.id] ?? 0 : 0);
  const rightTier = options?.rightTier ?? (rightOwned ? wUp[right.id] ?? 0 : 0);
  const leftQuality = left && leftOwned ? getWeaponQuality(brute, left.id) : 0;
  const rightQuality = rightOwned ? getWeaponQuality(brute, right.id) : 0;

  const leftDmg = left
    ? getEffectiveWeaponDamageRange(left, leftQuality, leftTier)
    : { lo: 0, hi: 0, avg: 0, dpt: 0 };
  const rightDmg = getEffectiveWeaponDamageRange(right, rightQuality, rightTier);

  const rows: StatDiffRow[] = [];
  const leftBrute: Brute = left
    ? {
        ...brute,
        weapons: leftOwned ? brute.weapons : [...brute.weapons, left.id],
        favoriteWeapon: left.id,
        weaponUpgrades: { ...wUp, [left.id]: leftTier },
      }
    : brute;
  const rightBrute: Brute = {
    ...brute,
    weapons: rightOwned ? brute.weapons : [...brute.weapons, right.id],
    favoriteWeapon: right.id,
    weaponUpgrades: { ...wUp, [right.id]: rightTier },
  };
  // Le chiffre qui compte : les dégâts de CE combattant, affinités comprises.
  const lHit = computeFullCombatStats(leftBrute).hitDmg;
  const rHit = computeFullCombatStats(rightBrute).hitDmg;
  const lTotal = lHit.avg * (left?.guaranteedDouble ? 2 : 1);
  const rTotal = rHit.avg * (right.guaranteedDouble ? 2 : 1);
  rows.push({
    key: 'yours',
    label: 'Vos dégâts par coup',
    leftText: left ? `${lHit.min} à ${lHit.max}${left.guaranteedDouble ? ' ×2' : ''}` : '—',
    rightText: `${rHit.min} à ${rHit.max}${right.guaranteedDouble ? ' ×2' : ''}`,
    deltaText: `${fmtSignedOneDecimal(rTotal - lTotal)} moy.`,
    direction: Math.abs(rTotal - lTotal) < 0.5 ? 'same' : rTotal > lTotal ? 'up' : 'down',
  });
  const dptDiff = rightDmg.dpt - leftDmg.dpt;
  rows.push({
    key: 'damage',
    label: 'Dégâts de l’arme seule',
    leftText: left
      ? `${leftDmg.lo}–${leftDmg.hi}${left.guaranteedDouble ? ' ×2' : ''}`
      : '—',
    rightText: `${rightDmg.lo}–${rightDmg.hi}${right.guaranteedDouble ? ' ×2' : ''}`,
    deltaText: `${fmtSignedOneDecimal(dptDiff)} moy.`,
    direction: Math.abs(dptDiff) < 0.15 ? 'same' : dptDiff > 0 ? 'up' : 'down',
  });

  pushNumericDiff(rows, 'speedBonus', 'Rapidité', left?.speedBonus ?? 0, right.speedBonus);
  pushNumericDiff(rows, 'comboChance', 'Combo', left?.comboChance ?? 0, right.comboChance, { isPts: true });
  pushNumericDiff(rows, 'blockBonus', 'Parade', left?.blockBonus ?? 0, right.blockBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'counterBonus', 'Contre', left?.counterBonus ?? 0, right.counterBonus ?? 0, { isPts: true });
  pushNumericDiff(rows, 'disarmChance', 'Désarmement', left?.disarmChance ?? 0, right.disarmChance ?? 0, { isPct: true });
  pushNumericDiff(rows, 'extraPostureDmg', 'Dégâts de posture', left?.extraPostureDmg ?? 0, right.extraPostureDmg ?? 0);

  if (left && Math.abs(right.reach - left.reach) >= 0.05) {
    const rDiff = right.reach - left.reach;
    rows.push({
      key: 'reach',
      label: 'Portée',
      leftText: left.reach.toFixed(1).replace('.', ','),
      rightText: right.reach.toFixed(1).replace('.', ','),
      deltaText: fmtSignedOneDecimal(rDiff),
      direction: rDiff > 0 ? 'up' : 'down',
    });
  } else if (!left) {
    rows.push({
      key: 'reach',
      label: 'Portée',
      leftText: '—',
      rightText: right.reach.toFixed(1).replace('.', ','),
      deltaText: `+${right.reach.toFixed(1).replace('.', ',')}`,
      direction: 'up',
    });
  }

  const leftTraits = left ? weaponTraits(left) : [];
  const rightTraits = weaponTraits(right);
  const leftSet = new Set(leftTraits);
  const rightSet = new Set(rightTraits);

  const gainedTraits = rightTraits.filter((t) => !leftSet.has(t));
  const lostTraits = leftTraits.filter((t) => !rightSet.has(t));
  const sharedTraits = rightTraits.filter((t) => leftSet.has(t));

  const leftIp = computePowerRating(leftBrute);
  const rightIp = computePowerRating(rightBrute);

  return {
    ipDelta: rightIp - leftIp,
    leftIp,
    rightIp,
    rows,
    props: propChanges(left?.props, right.props),
    gainedTraits,
    lostTraits,
    sharedTraits,
  };
}
