import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Order, OrderInput } from '../shared/orders.ts';

const COLUMNS = 'id, date, title, amount, prepayment, delivery, payment, order_number AS orderNumber';

export function openOrders(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      date         TEXT    NOT NULL,
      title        TEXT    NOT NULL,
      amount       INTEGER NOT NULL CHECK (amount >= 0),
      prepayment   INTEGER NOT NULL DEFAULT 0 CHECK (prepayment >= 0),
      delivery     TEXT    NOT NULL CHECK (delivery IN ('pickup', 'europochta')),
      payment      TEXT    NOT NULL CHECK (payment IN ('cash', 'cashless')),
      order_number TEXT    NOT NULL DEFAULT '',
      created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT    PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS devices (
      token_hash TEXT    PRIMARY KEY,
      expires_at INTEGER NOT NULL
    )
  `);

  const listStmt = db.prepare(`SELECT ${COLUMNS} FROM orders ORDER BY date DESC, id DESC`);
  const insertStmt = db.prepare(`
    INSERT INTO orders (date, title, amount, prepayment, delivery, payment, order_number)
    VALUES (:date, :title, :amount, :prepayment, :delivery, :payment, :orderNumber)
    RETURNING ${COLUMNS}
  `);
  const updateStmt = db.prepare(`
    UPDATE orders SET date = :date, title = :title, amount = :amount, prepayment = :prepayment,
      delivery = :delivery, payment = :payment, order_number = :orderNumber
    WHERE id = :id
    RETURNING ${COLUMNS}
  `);
  const deleteStmt = db.prepare('DELETE FROM orders WHERE id = ?');

  /** Хеши токенов со сроком действия; просроченные убираются при запуске */
  const tokens = (table: 'sessions' | 'devices') => {
    db.prepare(`DELETE FROM ${table} WHERE expires_at <= ?`).run(Date.now());
    const add = db.prepare(`INSERT INTO ${table} (token_hash, expires_at) VALUES (?, ?)`);
    const find = db.prepare(`SELECT 1 FROM ${table} WHERE token_hash = ? AND expires_at > ?`);
    const remove = db.prepare(`DELETE FROM ${table} WHERE token_hash = ?`);
    return {
      add: (hash: string, expiresAt: number) => { add.run(hash, expiresAt); },
      isValid: (hash: string) => find.get(hash, Date.now()) !== undefined,
      remove: (hash: string) => { remove.run(hash); },
    };
  };

  return {
    sessions: tokens('sessions'),
    devices: tokens('devices'),
    list: () => listStmt.all() as unknown as Order[],
    create: (input: OrderInput) => insertStmt.get({ ...input }) as unknown as Order,
    update: (id: number, input: OrderInput) => updateStmt.get({ ...input, id }) as unknown as Order | undefined,
    remove: (id: number) => deleteStmt.run(id).changes > 0,
    close: () => db.close(),
  };
}

export type OrdersStore = ReturnType<typeof openOrders>;
