import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeStandings,
  type StandingsFighter,
  type StandingsMatch,
} from './standings';

const fighter = (
  id: number,
  place: number | null = null,
): StandingsFighter => ({
  id,
  name: `Боец ${id}`,
  club: { title: `Команда ${id}` },
  place,
});

const match = (
  round: number,
  number: number,
  fighter1: StandingsFighter | null,
  fighter2: StandingsFighter | null,
  winner: number | null = null,
  tatami: number | null = null,
): StandingsMatch => ({ round, number, fighter1, fighter2, winner, tatami });

test('олимпийская сетка на 4 бойца: места 1, 2 и два третьих', () => {
  const matches = [
    match(1, 1, fighter(1), fighter(2), 1),
    match(1, 2, fighter(3), fighter(4), 3),
    match(2, 1, fighter(1), fighter(3), 1),
  ];

  const standings = computeStandings(matches);
  assert.equal(standings.kind, 'bracket');
  if (standings.kind !== 'bracket') return;

  assert.deepEqual(
    standings.podium.map(entry => [entry.place, entry.fighterId]),
    [
      [1, 1],
      [2, 3],
      [3, 2],
      [3, 4],
    ],
  );
});

test('бой за 3 место определяет третье место', () => {
  const matches = [
    match(1, 1, fighter(1), fighter(2), 1),
    match(1, 2, fighter(3), fighter(4), 3),
    match(2, 1, fighter(1), fighter(3), 1),
    match(2, 2, fighter(2), fighter(4), 2),
  ];

  const standings = computeStandings(matches);
  assert.equal(standings.kind, 'bracket');
  if (standings.kind !== 'bracket') return;

  assert.deepEqual(
    standings.podium.map(entry => [entry.place, entry.fighterId]),
    [
      [1, 1],
      [2, 3],
      [3, 2],
    ],
  );
});

test('бой за 3 место без расписания и результата: два третьих места', () => {
  const matches = [
    match(1, 1, fighter(1), fighter(2), 1),
    match(1, 2, fighter(3), fighter(4), 3),
    match(2, 1, fighter(1), fighter(3), 1),
    // бронзовый бой существует, но не назначен и не сыгран
    match(2, 2, fighter(2), fighter(4)),
  ];

  const standings = computeStandings(matches);
  if (standings.kind !== 'bracket') return assert.fail();

  assert.deepEqual(
    standings.podium.map(entry => [entry.place, entry.fighterId]),
    [
      [1, 1],
      [2, 3],
      [3, 2],
      [3, 4],
    ],
  );
});

test('два бойца: первое и второе место', () => {
  const standings = computeStandings([match(1, 1, fighter(1), fighter(2), 2)]);
  if (standings.kind !== 'bracket') return assert.fail();
  assert.deepEqual(
    standings.podium.map(entry => [entry.place, entry.fighterId]),
    [
      [1, 2],
      [2, 1],
    ],
  );
});

test('один боец: только первое место', () => {
  const standings = computeStandings([match(1, 1, fighter(7), null, 7)]);
  if (standings.kind !== 'bracket') return assert.fail();
  assert.deepEqual(
    standings.podium.map(entry => [entry.place, entry.fighterId]),
    [[1, 7]],
  );
});

test('круговая: места по числу побед', () => {
  const matches = [
    match(1, 1, fighter(1), fighter(2), 1),
    match(1, 2, fighter(2), fighter(3), 2),
    match(1, 3, fighter(1), fighter(3), 1),
  ];

  const standings = computeStandings(matches);
  assert.equal(standings.kind, 'round-robin');
  if (standings.kind !== 'round-robin') return;

  assert.equal(standings.hasTies, false);
  assert.deepEqual(
    standings.rows.map(row => [row.fighterId, row.wins, row.place]),
    [
      [1, 2, 1],
      [2, 1, 2],
      [3, 0, 3],
    ],
  );
});

test('круговая: равенство побед требует ручного распределения', () => {
  const matches = [
    match(1, 1, fighter(1), fighter(2), 1),
    match(1, 2, fighter(2), fighter(3), 2),
    match(1, 3, fighter(1), fighter(3), 3),
  ];

  const unresolved = computeStandings(matches);
  if (unresolved.kind !== 'round-robin') return assert.fail();
  assert.equal(unresolved.hasTies, true);
  assert.ok(unresolved.rows.every(row => row.place === null));
  assert.ok(unresolved.podium.every(entry => entry.pending));

  const resolved = computeStandings([
    match(1, 1, fighter(1, 3), fighter(2, 1), 1),
    match(1, 2, fighter(2, 1), fighter(3, 2), 2),
    match(1, 3, fighter(1, 3), fighter(3, 2), 3),
  ]);
  if (resolved.kind !== 'round-robin') return assert.fail();
  assert.equal(resolved.hasTies, false);
  assert.deepEqual(
    resolved.podium.map(entry => [entry.place, entry.fighterId]),
    [
      [1, 2],
      [2, 3],
      [3, 1],
    ],
  );
});
