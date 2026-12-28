import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter } from './limiter.ts';

const MIN = 60_000;

test('блокировка удваивается до суток и сбрасывается после входа', () => {
  let time = 1_000;
  const limiter = createLimiter(() => time);
  const locks: number[] = [];
  for (let i = 0; i < 9; i++) {
    for (let n = 0; n < 4; n++) limiter.fail('new');
    assert.equal(limiter.waitMs('new'), 0);
    limiter.fail('new');
    locks.push(limiter.waitMs('new') / MIN);
    time += limiter.waitMs('new');
  }
  assert.deepEqual(locks, [15, 30, 60, 120, 240, 480, 960, 1440, 1440]);
  assert.equal(limiter.waitMs('other'), 0);

  limiter.reset('new');
  for (let n = 0; n < 5; n++) limiter.fail('new');
  assert.equal(limiter.waitMs('new'), 15 * MIN);
});
