const MAX_FAILURES = 5;
const FIRST_LOCK_MS = 15 * 60 * 1000;
const MAX_LOCK_MS = 24 * 60 * 60 * 1000;

interface Entry {
  failures: number;
  locks: number;
  lockedUntil: number;
  lastFailure: number;
}

/**
 * После пяти ошибок вход закрывается на 15 минут, и каждая следующая блокировка вдвое дольше,
 * до суток. Без этого 10 000 вариантов четырёх цифр перебираются за считаные дни.
 */
export function createLimiter(now: () => number = Date.now) {
  const entries = new Map<string, Entry>();

  return {
    waitMs: (key: string) => Math.max(0, (entries.get(key)?.lockedUntil ?? 0) - now()),
    fail(key: string) {
      let e = entries.get(key);
      // Двое суток без ошибок — начинаем отсчёт заново
      if (!e || now() - e.lastFailure > 2 * MAX_LOCK_MS) e = { failures: 0, locks: 0, lockedUntil: 0, lastFailure: 0 };
      e.failures += 1;
      e.lastFailure = now();
      if (e.failures >= MAX_FAILURES) {
        e.lockedUntil = now() + Math.min(FIRST_LOCK_MS * 2 ** e.locks, MAX_LOCK_MS);
        e.locks += 1;
        e.failures = 0;
      }
      entries.set(key, e);
    },
    reset: (key: string) => { entries.delete(key); },
  };
}
