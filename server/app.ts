import { existsSync } from 'node:fs';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { createAuth } from './auth.ts';
import type { OrdersStore } from './db.ts';

const money = z.number().int().min(0).max(100_000_000_00);

const orderSchema = z
  .object({
    date: z.iso.date('Укажите дату'),
    title: z.string().trim().min(1, 'Укажите название заказа').max(300, 'Название слишком длинное'),
    amount: money,
    prepayment: money,
    delivery: z.enum(['pickup', 'europochta']),
    payment: z.enum(['cash', 'cashless']),
    orderNumber: z.string().trim().max(100, 'Номер заказа слишком длинный'),
  })
  .refine(o => o.amount + o.prepayment > 0, 'Укажите сумму заказа');

const idSchema = z.coerce.number().int().positive();

export function createApp(store: OrdersStore, password: string, staticDir?: string) {
  const app = express();
  app.disable('x-powered-by');
  // nginx на этом же сервере (через сеть Docker): нужно, чтобы cookie получила флаг Secure
  app.set('trust proxy', 'loopback, uniquelocal');
  app.use(express.json({ limit: '50kb' }));

  const auth = createAuth(password, store);
  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });
  app.post('/api/login', auth.login);
  app.post('/api/logout', auth.logout);
  app.use('/api', auth.requireAuth);

  app.get('/api/orders', (_req, res) => {
    res.json(store.list());
  });

  app.post('/api/orders', (req, res) => {
    res.status(201).json(store.create(orderSchema.parse(req.body)));
  });

  app.put('/api/orders/:id', (req, res) => {
    const order = store.update(idSchema.parse(req.params.id), orderSchema.parse(req.body));
    if (!order) return void res.status(404).json({ error: 'Заказ не найден' });
    res.json(order);
  });

  app.delete('/api/orders/:id', (req, res) => {
    if (!store.remove(idSchema.parse(req.params.id))) {
      return void res.status(404).json({ error: 'Заказ не найден' });
    }
    res.status(204).end();
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Не найдено' });
  });

  if (staticDir && existsSync(staticDir)) app.use(express.static(staticDir));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof z.ZodError) {
      return void res.status(400).json({ error: err.issues[0]?.message ?? 'Проверьте данные заказа' });
    }
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      return void res.status(status).json({ error: 'Некорректный запрос' });
    }
    console.error(err);
    res.status(500).json({ error: 'Ошибка сервера' });
  });

  return app;
}
