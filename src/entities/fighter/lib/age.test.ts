import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getActualAge, getAgeGroup, getAgeValue, getYearAge } from './age';

const birthday = new Date(2008, 11, 31); // 31.12.2008
const tournament = new Date(2026, 5, 1); // 01.06.2026

test('возраст по году рождения и фактический', () => {
  assert.equal(getYearAge(birthday, 2026), 18);
  assert.equal(getActualAge(birthday, tournament), 17); // день рождения ещё не наступил
});

test('в ММА по году рождения, но в 18+ только с фактических 18', () => {
  assert.deepEqual(getAgeValue(birthday, 'birth-year', tournament), {
    age: 18,
    actualAge: 17,
  });

  const { age, actualAge } = getAgeValue(
    birthday,
    'birth-year',
    tournament,
  );
  assert.equal(getAgeGroup(age, ['18-20', '18+'], actualAge), '18-20');
  // Конкретный диапазон важнее открытой группы.
  assert.equal(getAgeGroup(18, ['18-20', '18+'], 18), '18-20');
  assert.equal(getAgeGroup(25, ['18-20', '18+'], 25), '18+');
});

test('20 по году, но 19 фактически → 18-19, а не 20+', () => {
  assert.equal(getAgeGroup(20, ['18-19', '20+'], 19), '18-19');
  assert.equal(getAgeGroup(20, ['18-19', '20+'], 20), '20+');
});

test('обычные возрастные диапазоны', () => {
  assert.equal(getAgeGroup(8, ['8-9', '10-11']), '8-9');
  assert.equal(getAgeGroup(12, ['10-11', '12-13']), '12-13');
  assert.equal(getAgeGroup(17, ['16-17', '18-20', '18+']), '16-17');
  assert.equal(getAgeGroup(25, ['18-20', '18+']), '18+');
});

test('нет подходящей группы', () => {
  assert.equal(getAgeGroup(7, ['8-9', '10-11']), '');
});
