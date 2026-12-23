import { getScaledGearStats, getWeaponQualityInfo } from './balance';
import { CLASS_OFFHAND, OFFHAND_LABEL } from './classContent';
import { pointLines, points } from './points';
import { RESOURCE_META, resourceKindOf } from './spells';
import { BuildClassId, GearDef, GearSlot, WeaponDef } from './types';

/** Nom des emplacements. La main gauche change avec la classe : voir slotLabel. */
export const SLOT_LABEL: Record<GearSlot, string> = {
  helm: 'Tête',
  shoulders: 'Épaules',
  armor: 'Torse',
  gloves: 'Mains',
  amulet: 'Amulette',
  shield: 'Main gauche',
};

/** Bouclier, Trophée, Carquois, Grimoire ou Main-gauche selon la pièce, sinon selon la classe. */
export function slotLabel(slot: GearSlot, classId?: BuildClassId, gear?: GearDef | null): string {
  if (slot !== 'shield') return SLOT_LABEL[slot];
  const kind = gear ? gear.offhand ?? 'shield' : classId ? CLASS_OFFHAND[classId] : undefined;
  return kind ? OFFHAND_LABEL[kind] : SLOT_LABEL.shield;
}

const pc = (v: number) => `${Math.round(v * 100)} %`;

/** Tout ce qu'une pièce apporte, une entrée par bonus, écrit depuis ses chiffres. */
export function describeGearBonuses(g: GearDef, tier = 0, classId?: BuildClassId): string[] {
  const s = getScaledGearStats(g, tier);
  const out: string[] = [];
  if (s.hp) out.push(`+${s.hp} PV`);
  if (s.strength) out.push(`+${s.strength} Force`);
  if (s.agility) out.push(`+${s.agility} Agilité`);
  if (s.speed) out.push(`+${s.speed} Rapidité`);
  if (s.intelligence) out.push(`+${s.intelligence} Intelligence`);
  out.push(...pointLines(g));
  const posture = (g.postureBonus ?? 0) + tier * 5;
  if (posture) out.push(`+${posture} Posture`);
  if (g.startingRage) out.push(`+${g.startingRage} Furie au départ`);
  if (g.rageGainBonus) out.push(`+${pc(g.rageGainBonus)} gain de Furie`);
  if (g.resourceRegen) {
    const cls = g.allowedClasses?.[0] ?? classId;
    const res = cls ? RESOURCE_META[resourceKindOf(cls)].label : 'ressource';
    out.push(`+${g.resourceRegen} ${res} par tour`);
  }
  if (g.comboPenalty) out.push(`−${points(g.comboPenalty)} Combo`);
  return out;
}

/** Bilan en toutes lettres : « 12 victoires, 1 défaite ». */
export function describeRecord(wins: number, losses: number): string {
  return `${wins}\u00A0victoire${wins > 1 ? 's' : ''}, ${losses}\u00A0défaite${losses > 1 ? 's' : ''}`;
}

/** Dégâts d'une arme, sa qualité comprise. */
export function describeWeaponDamage(w: WeaponDef, quality = 0): string {
  const mult = getWeaponQualityInfo(quality).mult;
  const lo = Math.round(w.minDmg * mult);
  const hi = Math.round(w.maxDmg * mult);
  return `${lo}–${hi} dégâts${w.guaranteedDouble ? ' · frappe deux fois' : ''}`;
}

export function qualityLabel(quality = 0): { label: string; color: string; bonus: string; isBad: boolean; isJackpot: boolean } {
  const q = getWeaponQualityInfo(quality);
  const pct = Math.round((q.mult - 1) * 100);
  const bonus = pct > 0 ? `+${pct} % dégâts` : pct < 0 ? `${pct} % dégâts` : 'Standard';
  return {
    label: q.label,
    color: q.color,
    bonus,
    isBad: pct < 0,
    isJackpot: q.id >= 3,
  };
}

/** « de gladiateur », « d’assassin » : l'article devant une voyelle. */
export function deNom(nom: string): string {
  return /^[aeiouyàâéèêîôû]/i.test(nom) ? `d’${nom}` : `de ${nom}`;
}
