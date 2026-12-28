import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderFee, orderIncome, summarize, type Order } from './orders.ts';

const order = (p: Partial<Order>): Order => ({
  id: 1, date: '2026-12-01', title: 'Кольцо', amount: 0, prepayment: 0,
  delivery: 'pickup', payment: 'cash', orderNumber: '', ...p,
});

test('процент без предоплаты считается от суммы', () => {
  assert.equal(orderFee(order({ amount: 25000 })), 2500);
  assert.equal(orderIncome(order({ amount: 25000 })), 22500);
  assert.equal(orderFee(order({ amount: 19000, delivery: 'europochta' })), 2850);
});

test('процент с предоплатой считается от суммы + предоплаты', () => {
  const o = order({ amount: 20000, prepayment: 5000, delivery: 'europochta' });
  assert.equal(orderFee(o), 3750);
  assert.equal(orderIncome(o), 21250);
});

test('предоплата наличного заказа попадает в безнал', () => {
  const s = summarize([
    order({ amount: 20000, prepayment: 5000 }),
    order({ amount: 10000, prepayment: 1000, payment: 'cashless', delivery: 'europochta' }),
  ]);
  assert.equal(s.cash, 20000);
  assert.equal(s.cashless, 16000);
  assert.equal(s.prepaymentFromCashOrders, 5000);
  assert.equal(s.fee, 2500 + 1650);
});
