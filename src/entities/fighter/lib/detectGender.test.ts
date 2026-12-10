import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectGenderBySurname } from './detectGender';

test('фамилия на «в» — мужской пол', () => {
  assert.equal(detectGenderBySurname('Иванов Иван'), 'male');
  assert.equal(detectGenderBySurname('Смирнов'), 'male');
});

test('фамилия на «а» — женский пол', () => {
  assert.equal(detectGenderBySurname('Иванова Мария'), 'female');
  assert.equal(detectGenderBySurname('Сидорова'), 'female');
});

test('неизвестное окончание или пустое имя', () => {
  assert.equal(detectGenderBySurname('Кузнец'), null);
  assert.equal(detectGenderBySurname(''), null);
  assert.equal(detectGenderBySurname('   '), null);
});
