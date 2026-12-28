import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';
import { openOrders } from './db.ts';

const store = openOrders(':memory:');
let server: Server;
let url: string;
let base: string;
let cookie = '';

before(async () => {
  server = createApp(store, 'secret').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  url = `${base}/orders`;
  const res = await login('secret');
  assert.equal(res.status, 204);
  assert.match(res.headers.get('set-cookie')!, /HttpOnly; SameSite=Strict/);
  cookie = res.headers.get('set-cookie')!.split(';')[0];
});
after(() => { server.close(); store.close(); });

const login = (password: unknown, cookie = '') =>
  fetch(`${base}/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ password }),
  });

const list = async () => (await fetch(url, { headers: { cookie } })).json();

const send = (method: string, path: string, body?: unknown) =>
  fetch(url + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });

const valid = {
  date: '2026-12-01', title: ' Кольцо ', amount: 25000, prepayment: 5000,
  delivery: 'pickup', payment: 'cash', orderNumber: 'A-1/б',
};

test('создание, правка и удаление заказа', async () => {
  const created = await (await send('POST', '', valid)).json();
  assert.equal(created.title, 'Кольцо');
  assert.equal(created.orderNumber, 'A-1/б');

  const updated = await send('PUT', `/${created.id}`, { ...valid, payment: 'cashless' });
  assert.equal((await updated.json()).payment, 'cashless');
  assert.equal((await list()).length, 1);

  assert.equal((await send('DELETE', `/${created.id}`)).status, 204);
  assert.equal((await send('DELETE', `/${created.id}`)).status, 404);
  assert.equal((await send('PUT', `/${created.id}`, valid)).status, 404);
});

test('некорректные данные отклоняются', async () => {
  for (const bad of [
    { title: '  ' }, { date: '2026-02-31' }, { amount: -1 }, { amount: 10.5 },
    { amount: 0, prepayment: 0 }, { delivery: 'dhl' }, { payment: 'card' },
  ]) {
    assert.equal((await send('POST', '', { ...valid, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.deepEqual(await list(), []);
});

test('без входа данные закрыты', async () => {
  for (const [method, path] of [['GET', ''], ['POST', ''], ['PUT', '/1'], ['DELETE', '/1']]) {
    const res = await fetch(url + path, { method, headers: { cookie: 'zareen_session=fake' } });
    assert.equal(res.status, 401, method);
  }
});

test('выход завершает сессию на сервере', async () => {
  const own = (await login('secret')).headers.get('set-cookie')!.split(';')[0];
  assert.equal((await fetch(url, { headers: { cookie: own } })).status, 200);
  await fetch(`${base}/logout`, { method: 'POST', headers: { cookie: own } });
  assert.equal((await fetch(url, { headers: { cookie: own } })).status, 401);
});

test('перебор закрывает вход новым устройствам, но не знакомому', async () => {
  const device = (await login('secret')).headers.getSetCookie().find(c => c.startsWith('zareen_device='))!.split(';')[0];
  for (const bad of ['1', '', null, 1234, 'Secret']) assert.equal((await login(bad)).status, 401);
  assert.equal((await login('secret')).status, 429);
  assert.equal((await login('secret', 'zareen_device=fake')).status, 429);
  assert.equal((await login('secret', device)).status, 204);
  assert.equal((await fetch(url, { headers: { cookie } })).status, 200);
});

test('за HTTPS-прокси cookie получает флаг Secure', async () => {
  const res = await fetch(`${base}/logout`, { method: 'POST', headers: { 'X-Forwarded-Proto': 'https' } });
  assert.match(res.headers.get('set-cookie')!, /Secure/);
});
