import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import type { OrdersStore } from './db.ts';

const COOKIE = 'zareen_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

const sha256 = (text: string) => createHash('sha256').update(text).digest();

/** Вход по общему паролю: сессия хранится в базе, в cookie лежит случайный токен */
export function createAuth(password: string, sessions: OrdersStore['sessions']) {
  const expected = sha256(password);
  // Счётчик общий, а не по IP: короткий пароль иначе перебирают с разных адресов
  let failures = 0;
  let windowEnds = 0;

  const readToken = (req: Request) =>
    req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

  const cookieOptions = (req: Request) =>
    ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/' }) as const;

  const login: RequestHandler = (req, res) => {
    const now = Date.now();
    if (now >= windowEnds) failures = 0;
    if (failures >= MAX_FAILURES) {
      const minutes = Math.ceil((windowEnds - now) / 60_000);
      return void res.status(429).json({ error: `Слишком много попыток. Повторите через ${minutes} мин.` });
    }
    const given = req.body?.password;
    if (typeof given !== 'string' || !timingSafeEqual(sha256(given), expected)) {
      failures += 1;
      windowEnds = now + LOCK_MS;
      return void res.status(401).json({ error: 'Неверный пароль' });
    }
    failures = 0;
    const token = randomBytes(32).toString('hex');
    sessions.add(sha256(token).toString('hex'), now + SESSION_MS);
    res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_MS });
    res.status(204).end();
  };

  const logout = (req: Request, res: Response) => {
    const token = readToken(req);
    if (token) sessions.remove(sha256(token).toString('hex'));
    res.clearCookie(COOKIE, cookieOptions(req));
    res.status(204).end();
  };

  const requireAuth: RequestHandler = (req, res, next) => {
    const token = readToken(req);
    if (token && sessions.isValid(sha256(token).toString('hex'))) return next();
    res.status(401).json({ error: 'Войдите по паролю' });
  };

  return { login, logout, requireAuth };
}
