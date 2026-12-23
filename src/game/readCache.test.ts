import assert from 'node:assert/strict';
import test from 'node:test';
import { keepRead } from './readCache';

test('lectures de la base : gardées selon leur coût, partagées, relues quand elles sont trop vieilles', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  let reads = 0;
  const rows = (n: number) => async () => {
    reads++;
    return new Array<number>(n).fill(reads);
  };
  const wait = (seconds: number) => t.mock.timers.setTime(Date.now() + seconds * 1000);

  // deux demandes en même temps : une seule lecture
  await Promise.all([keepRead('a', 300_000, rows(30)), keepRead('a', 300_000, rows(30))]);
  assert.equal(reads, 1);
  wait(290);
  await keepRead('a', 300_000, rows(30));
  assert.equal(reads, 1, 'trente fiches : gardées cinq minutes');
  // « Actualiser » accepte une lecture plus fraîche seulement
  await keepRead('a', 60_000, rows(30));
  assert.equal(reads, 2);

  // peu de joueurs : la liste est relue presque tout de suite, un nouveau venu se voit donc vite
  await keepRead('b', 300_000, rows(3));
  wait(25);
  await keepRead('b', 300_000, rows(3));
  assert.equal(reads, 3);
  wait(10);
  await keepRead('b', 300_000, rows(0));
  assert.equal(reads, 4);
  wait(11);
  await keepRead('b', 300_000, rows(3));
  assert.equal(reads, 5, 'personne : relu au bout de dix secondes');
});

test('lectures de la base : une lecture ratée n’est pas gardée', async () => {
  let tries = 0;
  const read = async () => {
    tries++;
    if (tries === 1) throw new Error('quota dépassé');
    return ['ok'];
  };
  await assert.rejects(keepRead('c', 60_000, read));
  assert.deepEqual(await keepRead('c', 60_000, read), ['ok']);
  assert.deepEqual(await keepRead('c', 60_000, read), ['ok']);
  assert.equal(tries, 2);
});
