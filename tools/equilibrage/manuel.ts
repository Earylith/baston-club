// Joueurs manuels scriptés contre l'IA, à niveau et soins égaux, avec les vraies commandes (postures comprises).
//   npx tsx tools/equilibrage/manuel.ts <niveau> <combats>
import { generateRivalBrute } from '../../src/game/bruteGenerator';
import { CombatSession } from '../../src/game/combatEngine';
const CLASSES = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'] as const;
const niveau = Number(process.argv[2] ?? 30), N = Number(process.argv[3] ?? 600);
type P = (s: any, tour: number) => { kind: string; skillId?: any };
const dispo = (s: any) => { const l = s.getAvailableManualActions(); return { ok: (k: string) => l.some((a: any) => a.kind === k && !a.disabled), sorts: l.filter((a: any) => a.kind === 'spell' && !a.disabled) }; };
const conseil = (s: any) => { const i = s.rollIntent('left'); if (i.kind === 'spell') return i.skillId ? (s.canCast(s.left, i.skillId, false) ? { kind: 'spell', skillId: i.skillId } : { kind: 'attack' }) : { kind: 'class_special' }; if (i.kind === 'heavy') return { kind: 'heavy' }; if (i.kind === 'guard') return { kind: 'guard' }; if (i.label === 'Feinte') return { kind: 'feint' }; return { kind: 'attack' }; };
const furie = (s: any) => (s.canPlayerExecute() || s.left.rage >= 100 ? { kind: 'furie' } : null);
const gros = (s: any) => furie(s) ?? (dispo(s).ok('class_special') ? { kind: 'class_special' } : null);
const cher = (s: any) => { const l = dispo(s).sorts; return l.length ? { kind: 'spell', skillId: l.sort((a: any, b: any) => (b.cost ?? 0) - (a.cost ?? 0))[0].skillId } : { kind: 'attack' }; };
const POL: Record<string, P> = {
  'frappe toujours': () => ({ kind: 'attack' }),
  'garde toujours': (s) => gros(s) ?? { kind: 'guard' },
  'coup, garde, coup': (s, t) => gros(s) ?? (t % 2 ? { kind: 'attack' } : { kind: 'guard' }),
  'technique la plus chère': (s) => gros(s) ?? cher(s),
  'comme l’IA': (s) => furie(s) ?? conseil(s),
  'lit l’annonce': (s) => {
    const f = furie(s); if (f) return f; const d = dispo(s); const i = s.rightIntent;
    if (s.right.guardActive || i.kind === 'guard') return d.ok('heavy') ? { kind: 'heavy' } : conseil(s);
    if (s.right.rage >= 100 || i.kind === 'heavy') return { kind: 'guard' };
    return gros(s) ?? conseil(s);
  },
};
const STANCE: Record<string, (s: any, moment: 'avant' | 'apres') => void> = {
  Équilibrée: () => {},
  danse: (s, m) => s.setPlayerStance(m === 'avant' ? 'aggressive' : 'defensive'),
  offensive: (s, m) => m === 'avant' && s.setPlayerStance('aggressive'),
  'au bon moment': (s, m) => { if (m !== 'avant') return; const v = s.sizeUp(s.left, s.right); s.setPlayerStance(s.chooseStance('left', s.rollIntent('left'), v)); },
};
const jouer = (pol: string, st: string) => {
  let g = 0;
  for (let k = 0; k < N; k++) {
    const a = generateRivalBrute(`A${k}`, niveau, 100 + k, CLASSES[Math.floor(k / 5) % 5], undefined, 1);
    const b = generateRivalBrute(`B${k}`, niveau, 700 + k, CLASSES[k % 5], undefined, 1);
    const s: any = new CombatSession(a, b, 'colosseum', 9000 + k); let tour = 0;
    for (let i = 0; i < 900 && !s.finished; i++) {
      s.advanceOrStep(true);
      if (!s.awaitingPlayerInput) continue;
      tour++; STANCE[st](s, 'avant');
      const act = POL[pol](s, tour);
      if (act.kind === 'furie') { if (s.triggerPlayerFurie().length === 0) s.executeManualAction({ kind: 'attack' }); } else s.executeManualAction(act);
      STANCE[st](s, 'apres');
    }
    if (s.winner === 'left') g++;
  }
  return Math.round((100 * g) / N);
};
const l: string[] = [];
for (const p of Object.keys(POL)) l.push(`${p} ${jouer(p, 'Équilibrée')}`);
for (const st of Object.keys(STANCE).slice(1)) l.push(`[${st}] frappe ${jouer('frappe toujours', st)}, comme l’IA ${jouer('comme l’IA', st)}, lit l’annonce ${jouer('lit l’annonce', st)}`);
console.log(`niv ${niveau} : ${l.join(' | ')}`);
