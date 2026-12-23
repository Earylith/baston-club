// Carrières simulées : combien de combats pour chaque rang, ancien calcul contre nouveau.
import { computeEloDelta, applyEloDelta, getBotElo, getCareElo, getLadderTier, recalibrateElo, getExpectedEloForLevel } from '../../src/game/elo';
import { computeFightRewards } from '../../src/game/balance';
import { getXpForNextLevel } from '../../src/game/bruteGenerator';

const oldDelta = (p: number, o: number, won: boolean) => {
  const e = 1 / (1 + Math.pow(10, (o - p) / 400));
  const raw = Math.round(28 * ((won ? 1 : 0) - e));
  return won ? Math.max(6, Math.min(45, raw)) : Math.min(-4, Math.max(-36, raw));
};
let s = 12345;
const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

function career(p: number, mode: 'old' | 'new', maxFights = 2500) {
  let level = 1, xp = 0, elo = 1000, streak = 0;
  const reach: Record<string, [number, number]> = {};
  const at: string[] = [];
  for (let n = 1; n <= maxFights; n++) {
    const gap = [-1, 0, 0, 1, 1, 2][Math.floor(rnd() * 6)];
    const oppLevel = Math.max(1, Math.min(75, level + gap));
    // un niveau de plus chez l'adversaire coûte environ 4 points de victoires ; un équipement soigné en coûte aussi
    const care = ([0, 0, 1, 1, 1, 2] as const)[Math.floor(rnd() * 6)];
    const odds = Math.pow(10, getCareElo(oppLevel, care) / 400) * ((1 - p) / p);
    const won = rnd() < Math.max(0.05, Math.min(0.98, 1 / (1 + odds) - gap * 0.04));
    const opp = mode === 'old' ? Math.max(850, elo + gap * 35) : getBotElo(oppLevel, Math.floor(rnd() * 1e6), care);
    elo = applyEloDelta(elo, mode === 'old' ? oldDelta(elo, opp, won) : computeEloDelta(elo, opp, won, oppLevel));
    const r = computeFightRewards(level, oppLevel, won, streak);
    streak = won ? streak + 1 : 0;
    xp += r.xp;
    while (level < 75 && xp >= getXpForNextLevel(level)) { xp -= getXpForNextLevel(level); level++; }
    const t = getLadderTier(elo).label;
    if (!reach[t]) reach[t] = [n, level];
    if ([50, 100, 200, 400, 800, 1600].includes(n)) at.push(`${n}c: niv.${level} ${elo} ${t}`);
  }
  return { reach, at, level, elo };
}
for (const mode of ['old', 'new'] as const) {
  console.log('\n=== ' + (mode === 'old' ? 'ANCIEN' : 'NOUVEAU') + ' ===');
  for (const p of [0.5, 0.65, 0.8, 0.9]) {
    const runs = Array.from({ length: 40 }, () => career(p, mode));
    const med = (t: string) => {
      const v = runs.map((r) => r.reach[t]).filter(Boolean).sort((a, b) => a[0] - b[0]);
      return v.length < 20 ? 'jamais' : `${v[Math.floor(v.length / 2)][0]} (niv.${v[Math.floor(v.length / 2)][1]})`;
    };
    console.log(`${Math.round(p * 100)} % : Argent ${med('Argent')} · Or ${med('Or')} · Platine ${med('Platine')} · Diamant ${med('Diamant')} · Légende ${med('Légende')}`);
    console.log('   ' + runs[0].at.join(' | '));
  }
}
console.log('\n=== Recalcul des anciens classements ===');
for (const f of [
  { elo: 1820, level: 18, wins: 110, losses: 12 }, { elo: 1820, level: 25, wins: 160, losses: 20 },
  { elo: 1900, level: 30, wins: 260, losses: 40 }, { elo: 1400, level: 15, wins: 60, losses: 15 },
  { elo: 1100, level: 8, wins: 20, losses: 6 }, { elo: 1000, level: 1, wins: 0, losses: 0 }, { elo: 940, level: 9, wins: 12, losses: 22 },
]) {
  const n = recalibrateElo(f);
  console.log(`niv.${f.level} ${f.wins}V/${f.losses}D : ${f.elo} (${getLadderTier(f.elo).label}) -> ${n} (${getLadderTier(n).label}) ; moyenne du niveau ${getExpectedEloForLevel(f.level)}`);
}
