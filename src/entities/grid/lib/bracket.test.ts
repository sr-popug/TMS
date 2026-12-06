import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBracket } from './bracket';

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test('один боец получает матч-проход без боя', () => {
  const { matches, order } = buildBracket([7]);
  assert.deepEqual(order, [7]);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].winner, 7);
  assert.equal(matches[0].fighter1Id, 7);
  assert.equal(matches[0].fighter2Id, null);
});

test('два бойца играют один матч', () => {
  const { matches } = buildBracket([1, 2]);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].fighter1Id != null, true);
  assert.equal(matches[0].fighter2Id != null, true);
  assert.equal(matches[0].winner, null);
});

test('трое бойцов играют круговую: каждый с каждым', () => {
  const { matches } = buildBracket([1, 2, 3]);
  assert.equal(matches.length, 3);
  assert.ok(matches.every(m => m.round === 1 && m.winner === null));

  const pairs = matches.map(m =>
    [m.fighter1Id, m.fighter2Id].sort((a, b) => a! - b!).join('-'),
  );
  assert.deepEqual([...pairs].sort(), ['1-2', '1-3', '2-3']);
});

test('полная сетка на 4 и 8 бойцов: n - 1 боев + бой за 3 место', () => {
  for (const n of [4, 8]) {
    const { matches } = buildBracket(range(n));
    assert.equal(matches.length, n, `n = ${n}`);
    assert.equal(
      matches.filter(m => m.round === Math.max(...matches.map(x => x.round)) && m.number === 2).length,
      1,
      `нет боя за 3 место при n = ${n}`,
    );
  }
});

test('каждый боец присутствует в сетке для n = 1..16', () => {
  for (let n = 1; n <= 16; n++) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const ids = range(n);
      const { matches } = buildBracket(ids);

      const seen = new Set<number>();
      for (const match of matches) {
        if (match.fighter1Id != null) seen.add(match.fighter1Id);
        if (match.fighter2Id != null) seen.add(match.fighter2Id);
        if (match.winner != null) {
          assert.ok(
            match.winner === match.fighter1Id ||
              match.winner === match.fighter2Id,
            `победитель должен быть участником (n = ${n})`,
          );
        }
      }

      assert.equal(seen.size, n, `потерян боец при n = ${n}`);
    }
  }
});

test('номера матчей уникальны внутри раунда', () => {
  for (let n = 1; n <= 16; n++) {
    const { matches } = buildBracket(range(n));
    const byRound = new Map<number, Set<number>>();

    for (const match of matches) {
      const numbers = byRound.get(match.round) ?? new Set<number>();
      assert.ok(
        !numbers.has(match.number),
        `дубль номера ${match.number} в раунде ${match.round} (n = ${n})`,
      );
      numbers.add(match.number);
      byRound.set(match.round, numbers);
    }
  }
});
