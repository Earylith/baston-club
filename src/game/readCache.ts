/**
 * Lectures de la base gardées quelques minutes.
 * Chaque fiche lue compte dans le quota du jour, commun à tous les joueurs, et l'arène se rouvre après chaque
 * combat : sans cette garde, elle relirait les mêmes adversaires et le même classement à chaque fois.
 *
 * Une lecture est gardée d'autant plus longtemps qu'elle a coûté cher. Tant qu'il y a peu de joueurs, un nouveau
 * venu ou un rival qui change d'équipement se voit donc presque tout de suite.
 */
const PER_DOC_MS = 10_000;

interface Kept {
  at: number;
  /** fiches lues ; infini tant que la réponse n'est pas arrivée, pour que deux demandes en même temps n'en fassent qu'une */
  docs: number;
  rows: Promise<unknown[]>;
}
const kept = new Map<string, Kept>();

/** La lecture `key` si elle est assez récente (dix secondes par fiche, `maxAgeMs` au plus), sinon une nouvelle. Une lecture ratée n'est pas gardée. */
export function keepRead<T>(key: string, maxAgeMs: number, read: () => Promise<T[]>): Promise<T[]> {
  const hit = kept.get(key);
  if (hit && Date.now() - hit.at < Math.min(maxAgeMs, hit.docs * PER_DOC_MS)) return hit.rows as Promise<T[]>;
  const rows = read();
  const entry: Kept = { at: Date.now(), docs: Infinity, rows };
  kept.set(key, entry);
  rows.then(
    (found) => {
      entry.docs = Math.max(1, found.length);
    },
    () => {
      if (kept.get(key) === entry) kept.delete(key);
    }
  );
  return rows;
}
