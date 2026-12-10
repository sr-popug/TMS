import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reorderQueue } from './reorderQueue';

type M = { id: string; tatami: number | null; slotNumber: number | null };

const m = (
  id: string,
  tatami: number | null,
  slotNumber: number | null,
): M => ({ id, tatami, slotNumber });

const queue = (list: M[], tatami: number) =>
  list
    .filter(item => item.tatami === tatami)
    .sort((a, b) => (a.slotNumber ?? 0) - (b.slotNumber ?? 0))
    .map(item => item.id);

const initial = [
  m('a', 1, 1),
  m('b', 1, 2),
  m('c', 1, 3),
  m('d', 2, 1),
];

test('перенос внутри ковра вставляет бой перед указанным', () => {
  const moved = reorderQueue(initial, 'c', 1, 'a');
  assert.deepEqual(queue(moved, 1), ['c', 'a', 'b']);
  assert.deepEqual(queue(moved, 2), ['d']);
});

test('перенос на другой ковёр перенумеровывает оба ковра', () => {
  const moved = reorderQueue(initial, 'a', 2, 'd');
  assert.deepEqual(queue(moved, 1), ['b', 'c']);
  assert.deepEqual(queue(moved, 2), ['a', 'd']);
});

test('перенос позже в том же ковре', () => {
  const moved = reorderQueue(initial, 'a', 1, 'c');
  assert.deepEqual(queue(moved, 1), ['b', 'a', 'c']);
});

test('порядок входных данных не важен', () => {
  const unordered = [m('b', 1, 2), m('c', 1, 3), m('a', 1, 1)];
  const moved = reorderQueue(unordered, 'c', 1, 'a');
  assert.deepEqual(queue(moved, 1), ['c', 'a', 'b']);
});

test('входные данные не мутируются', () => {
  reorderQueue(initial, 'a', 2, 'd');
  assert.deepEqual(
    initial.map(item => `${item.id}:${item.tatami}:${item.slotNumber}`),
    ['a:1:1', 'b:1:2', 'c:1:3', 'd:2:1'],
  );
});
