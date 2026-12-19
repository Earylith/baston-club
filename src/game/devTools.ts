// Outils de test en local (ignorés par le build de production).
// ?niveau=70 : le combattant actif monte jusqu'à ce niveau comme un vrai joueur
// (choix de montée alternés : armes, sorts, animal, stats), reçoit de quoi tout acheter,
// tout l'équipement de sa classe jusqu'à ce niveau, et porte le meilleur dans chaque emplacement.
import { canClassUseItem, getBruteCombatClass, getItemMinLevel, MAX_LEVEL } from './balance';
import { applyLevelUpChoice, autoPickLevelUp, generateLevelUpChoices, getXpForNextLevel } from './bruteGenerator';
import { GEAR_LIST } from './catalog';
import { type SaveData, syncActiveSlot } from './storage';
import type { Brute, ConsumableId, EquippedGear, GearSlot, Rarity } from './types';

const PARAM = 'niveau';
const RARITY_RANK: Record<Rarity, number> = { commun: 0, peu_commun: 1, rare: 2, epique: 3, legendaire: 4 };

function targetLevel(): number | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get(PARAM);
  if (!raw) return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_LEVEL, n)) : null;
}

function levelUp(brute: Brute, target: number): Brute {
  let b = brute;
  while (b.level < target) {
    b = { ...b, xp: getXpForNextLevel(b.level) };
    b = applyLevelUpChoice(b, autoPickLevelUp(b, generateLevelUpChoices(b)));
  }
  return { ...b, xp: 0 };
}

function gearUp(brute: Brute, level: number): Brute {
  const cls = getBruteCombatClass(brute).id;
  const usable = GEAR_LIST.filter((g) => canClassUseItem(g, cls) && getItemMinLevel(g) <= level);
  const owned = Array.from(new Set([...(brute.ownedGear ?? []), ...usable.map((g) => g.id)]));
  const best: EquippedGear = {};
  const slots: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
  for (const slot of slots) {
    const pick = usable
      .filter((g) => g.slot === slot)
      .sort((x, y) => RARITY_RANK[y.rarity] - RARITY_RANK[x.rarity] || getItemMinLevel(y) - getItemMinLevel(x) || y.price - x.price)[0];
    if (pick) best[slot] = pick.id;
  }
  const consumables = { ...(brute.consumables ?? {}) };
  (['potion_soin', 'elixir_furie', 'fiole_venin'] as ConsumableId[]).forEach((id) => {
    consumables[id] = Math.max(consumables[id] ?? 0, 5);
  });
  return {
    ...brute,
    ownedGear: owned,
    equippedGear: { ...(brute.equippedGear ?? {}), ...best },
    consumables,
    gold: Math.max(brute.gold, 250000),
    shards: Math.max(brute.shards ?? 0, 5000),
  };
}

/** À appeler sur la sauvegarde chargée. Sans effet hors du mode développement ou sans le paramètre. */
export function applyDevLevelParam(save: SaveData): SaveData {
  const target = targetLevel();
  if (target === null || save.player.level >= target) return save;
  const player = gearUp(levelUp(save.player, target), target);
  return syncActiveSlot({ ...save, player });
}

/** Retire le paramètre de l'adresse, pour qu'un rechargement ne le rejoue pas. */
export function clearDevLevelParam(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (!params.has(PARAM)) return;
  params.delete(PARAM);
  const q = params.toString();
  window.history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
}
