import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMonth, moneyToInput, ordersCount, parseMoney } from './format.ts';

test('разбор суммы из поля ввода', () => {
  assert.equal(parseMoney('1 250,5'), 125050);
  assert.equal(parseMoney('19.99'), 1999);
  assert.equal(parseMoney(''), 0);
  for (const bad of ['-5', '1,2,3', '10,999', 'abc']) assert.equal(parseMoney(bad), null, bad);
  assert.equal(parseMoney(moneyToInput(18360)), 18360);
});

test('подписи на русском', () => {
  assert.equal(formatMonth('2026-12'), 'Декабрь 2026');
  assert.deepEqual([1, 3, 11, 26].map(ordersCount), ['1 заказ', '3 заказа', '11 заказов', '26 заказов']);
});
