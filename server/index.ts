import { join } from 'node:path';
import { createApp } from './app.ts';
import { openOrders } from './db.ts';

const root = join(import.meta.dirname, '..');
const port = Number(process.env.PORT ?? 4100);
// Доступно и с телефона в той же сети: данные закрыты паролем
const host = process.env.HOST ?? '0.0.0.0';
const password = process.env.PASSWORD;
// На экране входа ровно четыре ячейки
if (!password || !/^\d{4}$/.test(password)) throw new Error('Задайте PASSWORD из четырёх цифр в файле .env');
const dbPath = process.env.DB_PATH ?? join(root, 'data', 'zareen.db');

createApp(openOrders(dbPath), password, join(root, 'dist')).listen(port, host, error => {
  if (error) throw error;
  console.log(`Zareen: http://localhost:${port}`);
});
