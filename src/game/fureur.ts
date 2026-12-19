import { FureurState } from './types';

/**
 * Système de Fureur (énergie de combat d'Arène).
 * - 1 recharge toutes les 24 minutes = 10 combats toutes les 4 heures.
 * - Stock naturel max : 15 Fureur (6h de réserve pour ne rien perdre pendant le sommeil).
 * - +3 Fureur offerts à chaque montée de niveau (et les futurs achats boutique peuvent
 *   dépasser le plafond naturel de 15 sans jamais être perdus).
 */
export const FUREUR_CONFIG = {
  max: 15,
  rechargeMs: 24 * 60 * 1000, // 24 min = 10 combats / 4h
  fightCost: 1,
  levelUpBonus: 3,
  overflowCap: 99,
} as const;

export function createDefaultFureurState(now = Date.now()): FureurState {
  return {
    current: FUREUR_CONFIG.max,
    max: FUREUR_CONFIG.max,
    lastRechargeAt: now,
  };
}

/**
 * Recalcule la Fureur courante en fonction du temps écoulé.
 * Si le joueur est déjà au plafond naturel (ou au-dessus via un bonus/achat), la jauge reste stable.
 */
export function syncFureur(state: FureurState, now = Date.now()): FureurState {
  const max = Math.max(1, state.max || FUREUR_CONFIG.max);
  const current = Math.max(0, Math.floor(state.current));
  const lastAt = Number.isFinite(state.lastRechargeAt) ? state.lastRechargeAt : now;

  if (current >= max) {
    return {
      current: Math.min(FUREUR_CONFIG.overflowCap, current),
      max,
      lastRechargeAt: now,
    };
  }

  const elapsed = Math.max(0, now - lastAt);
  const gained = Math.floor(elapsed / FUREUR_CONFIG.rechargeMs);
  if (gained <= 0) {
    return { current, max, lastRechargeAt: lastAt };
  }

  const nextCurrent = Math.min(max, current + gained);
  const nextLastAt =
    nextCurrent >= max ? now : lastAt + gained * FUREUR_CONFIG.rechargeMs;

  return {
    current: nextCurrent,
    max,
    lastRechargeAt: nextLastAt,
  };
}

export function hasEnoughFureur(
  state: FureurState,
  cost = FUREUR_CONFIG.fightCost,
  now = Date.now()
): boolean {
  return syncFureur(state, now).current >= cost;
}

/**
 * Dépense de la Fureur pour lancer un combat. Renvoie `null` si insuffisante.
 */
export function consumeFureur(
  state: FureurState,
  cost = FUREUR_CONFIG.fightCost,
  now = Date.now()
): FureurState | null {
  const synced = syncFureur(state, now);
  if (synced.current < cost) return null;
  const wasFullOrAbove = synced.current >= synced.max;
  const nextCurrent = synced.current - cost;
  return {
    current: nextCurrent,
    max: synced.max,
    // Si on passe sous le plafond naturel, le chrono de 24 min démarre maintenant.
    lastRechargeAt: wasFullOrAbove && nextCurrent < synced.max ? now : synced.lastRechargeAt,
  };
}

/**
 * Ajoute de la Fureur (montée de niveau, récompense ou futur achat boutique).
 * Peut dépasser le plafond naturel (15) jusqu'à `overflowCap` (99) sans perte.
 */
export function grantFureur(
  state: FureurState,
  amount: number,
  now = Date.now()
): FureurState {
  if (amount <= 0) return syncFureur(state, now);
  const synced = syncFureur(state, now);
  const nextCurrent = Math.min(FUREUR_CONFIG.overflowCap, synced.current + Math.round(amount));
  return {
    current: nextCurrent,
    max: synced.max,
    lastRechargeAt: nextCurrent >= synced.max ? now : synced.lastRechargeAt,
  };
}

/** Millisecondes avant le prochain point de Fureur (0 si déjà au maximum ou au-dessus). */
export function getMsUntilNextFureur(state: FureurState, now = Date.now()): number {
  const synced = syncFureur(state, now);
  if (synced.current >= synced.max) return 0;
  const elapsed = Math.max(0, now - synced.lastRechargeAt);
  return Math.max(0, FUREUR_CONFIG.rechargeMs - elapsed);
}

/** Formate le compte à rebours en `mm:ss` (ex. `18:42`). */
export function formatFureurCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export interface FureurShopPack {
  id: string;
  name: string;
  fureurAmount: number;
  currency: 'gold' | 'eur';
  eurPriceLabel?: string;
  badge?: string;
  description: string;
  accentColor: string;
}

/** Prix en Or d'une recharge rapide (+5 Fureur), indexé sur le niveau pour rester sain dans l'économie. */
export function getGoldFureurPackPrice(level: number): number {
  return Math.round((120 + Math.max(1, level) * 8) / 5) * 5;
}

export const FUREUR_SHOP_PACKS: readonly FureurShopPack[] = [
  {
    id: 'fureur_gold_5',
    name: 'Recharge Rapide',
    fureurAmount: 5,
    currency: 'gold',
    badge: 'Disponible en Or',
    description: '+5 Fureur immédiats pour enchaîner 5 combats sans attendre.',
    accentColor: '#F97316',
  },
  {
    id: 'fureur_pack_15',
    name: 'Pack Arène',
    fureurAmount: 15,
    currency: 'eur',
    eurPriceLabel: '1,99 €',
    badge: 'Bientôt · Stripe',
    description: '+15 Fureur en sur-stock (jamais perdus, s’ajoutent au-delà de 15).',
    accentColor: '#38BDF8',
  },
  {
    id: 'fureur_pack_40',
    name: 'Pack Gladiateur',
    fureurAmount: 40,
    currency: 'eur',
    eurPriceLabel: '3,99 €',
    badge: 'Populaire · Bientôt',
    description: '+40 Fureur pour grimper vite dans le Classement ELO.',
    accentColor: '#C084FC',
  },
  {
    id: 'fureur_pack_100',
    name: 'Pack Champion',
    fureurAmount: 100,
    currency: 'eur',
    eurPriceLabel: '7,99 €',
    badge: 'Meilleure offre · Bientôt',
    description: '+100 Fureur pour les sessions marathon et tournois.',
    accentColor: '#FACC15',
  },
];
