import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import type { OrdersStore } from './db.ts';
import { createLimiter } from './limiter.ts';

const SESSION_COOKIE = 'zareen_session';
const DEVICE_COOKIE = 'zareen_device';
const DAY = 24 * 60 * 60 * 1000;
const SESSION_MS = 30 * DAY;
const DEVICE_MS = 365 * DAY;

const sha256 = (text: string) => createHash('sha256').update(text).digest();
const hash = (text: string) => sha256(text).toString('hex');

/** Вход по общему паролю: сессия хранится в базе, в cookie лежит случайный токен */
export function createAuth(password: string, { sessions, devices }: Pick<OrdersStore, 'sessions' | 'devices'>) {
  const expected = sha256(password);
  const limiter = createLimiter();

  const readCookie = (req: Request, name: string) =>
    req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith(`${name}=`))?.slice(name.length + 1);

  const cookieOptions = (req: Request): CookieOptions =>
    ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/' });

  const login: RequestHandler = (req, res) => {
    // Новые устройства делят один счётчик: смена IP перебору не помогает. У устройства,
    // с которого уже входили, счётчик свой — чужой перебор не закроет вход владельцу
    const device = readCookie(req, DEVICE_COOKIE);
    const known = device !== undefined && devices.isValid(hash(device));
    const key = known ? hash(device) : 'new';

    const wait = limiter.waitMs(key);
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60_000);
      const text = minutes < 60 ? `${minutes} мин.` : `${Math.ceil(minutes / 60)} ч.`;
      return void res.status(429).json({ error: `Слишком много попыток. Повторите через ${text}` });
    }
    const given = req.body?.password;
    if (typeof given !== 'string' || !timingSafeEqual(sha256(given), expected)) {
      limiter.fail(key);
      return void res.status(401).json({ error: 'Неверный пароль' });
    }
    limiter.reset(key);

    const token = randomBytes(32).toString('hex');
    sessions.add(hash(token), Date.now() + SESSION_MS);
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_MS });
    if (!known) {
      const deviceToken = randomBytes(32).toString('hex');
      devices.add(hash(deviceToken), Date.now() + DEVICE_MS);
      res.cookie(DEVICE_COOKIE, deviceToken, { ...cookieOptions(req), maxAge: DEVICE_MS });
    }
    res.status(204).end();
  };

  const logout = (req: Request, res: Response) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (token) sessions.remove(hash(token));
    res.clearCookie(SESSION_COOKIE, cookieOptions(req));
    res.status(204).end();
  };

  const requireAuth: RequestHandler = (req, res, next) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (token && sessions.isValid(hash(token))) return next();
    res.status(401).json({ error: 'Войдите по паролю' });
  };

  return { login, logout, requireAuth };
}
