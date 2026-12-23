import { createBossBrute, generateRivalBrute } from './bruteGenerator';
import { BOSSES } from './catalog';
import { getHeroicBossLevel } from './champions';
import { ArenaId, Brute, FightRecord } from './types';

/** Ce que le Journal garde d'un adversaire pour le retrouver le jour de la revanche. */
export function opponentRef(opp: Brute): Pick<FightRecord, 'opponentId' | 'opponentClassId' | 'opponentBot'> {
  if (opp.bossId) return { opponentId: opp.bossId };
  return opp.bot ? { opponentId: opp.id, opponentClassId: opp.originId, opponentBot: opp.bot } : { opponentId: opp.id };
}

/** Si l'adversaire du Journal est un vrai joueur : sa fiche, à relire en ligne (il a pu progresser depuis). */
export function getRematchPlayerId(rec: FightRecord): string | null {
  return rec.wasBoss || rec.opponentBot ? null : rec.opponentId ?? null;
}

/**
 * Le bot ou le champion du Journal, refait tel qu'on l'a affronté.
 * Un champion déjà vaincu revient en Héroïque, comme dans l'Arène.
 */
export function rebuildOpponent(rec: FightRecord, player: Brute): { opponent: Brute; arenaId?: ArenaId } {
  const boss = rec.wasBoss && BOSSES.find((b) => b.id === rec.opponentId || b.name === rec.opponentName.replace(' ★', ''));
  if (boss) {
    const beaten = player.defeatedBosses.includes(boss.id);
    return {
      opponent: createBossBrute(boss, beaten ? { heroicLevel: getHeroicBossLevel(boss, player.level) } : undefined),
      arenaId: boss.arenaId,
    };
  }
  const { salt, care } = rec.opponentBot ?? { salt: 0, care: 2 };
  return { opponent: generateRivalBrute(rec.opponentName, rec.opponentLevel, salt, rec.opponentClassId, undefined, care) };
}
