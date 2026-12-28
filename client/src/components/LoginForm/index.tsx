import { useLayoutEffect, useRef, useState } from 'react';
import { authApi } from '../../api/auth.api';
import { burst } from '../../utils/burst';
import styles from './LoginForm.module.scss';

interface Props {
  onLogin: () => Promise<void>;
}

const LENGTH = 4;
/** Камень сжимается перед взрывом; та же длительность в LoginForm.module.scss */
const CHARGE_MS = 550;
/** Пауза после взрыва: учёт проявляется, пока осколки ещё летят */
const REVEAL_MS = 260;

/** Камень «маркиз» по частям: каждая цифра прорисовывает следующую */
const FACETS = [
  'M60 4C96 44 114 78 114 110s-18 66-54 106C24 176 6 142 6 110S24 44 60 4Z',
  'M60 58 84 84v52l-24 26-24-26V84ZM6 110l30-26M6 110l30 26M114 110 84 84M114 110l-30 26',
  'M60 4v54M60 4 36 84M60 4l24 80M24 54l12 30M96 54 84 84M60 58 36 136M60 58l24 78',
  'M60 216v-54M60 216l-24-80M60 216l24-80M24 166l12-30M96 166l-12-30M60 162 36 84M60 162l24-78',
];

type Phase = 'input' | 'checking' | 'error' | 'open';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const LoginForm = ({ onLogin }: Props) => {
  const input = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const stone = useRef<SVGSVGElement>(null);
  const [pin, setPin] = useState('');
  const [phase, setPhase] = useState<Phase>('input');
  const [error, setError] = useState('');
  const busy = phase === 'checking' || phase === 'open';

  // Клавиатура телефона накрывает страницу, не меняя её размера, — держим форму в видимой части.
  // При раскрытии камня не двигаем: клавиатура в этот момент уезжает, и он бы прыгнул
  const opening = phase === 'open';
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport || opening) return;
    const fit = () => {
      stage.current!.style.top = `${viewport.offsetTop}px`;
      stage.current!.style.height = `${viewport.height}px`;
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [opening]);

  const check = async (password: string) => {
    setPhase('checking');
    try {
      // Пауза, чтобы последняя цифра и грань успели появиться
      await Promise.all([authApi.login(password), wait(350)]);
    } catch (e) {
      setError((e as Error).message);
      setPin('');
      setPhase('error');
      input.current?.focus();
      return;
    }
    input.current?.blur();
    setPhase('open');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await wait(CHARGE_MS);
      if (stone.current) burst(stone.current.getBoundingClientRect());
      await wait(REVEAL_MS);
    }
    await onLogin();
  };

  const change = (text: string) => {
    if (busy) return;
    const next = text.replace(/\D/g, '').slice(0, LENGTH);
    setPin(next);
    setError('');
    setPhase('input');
    if (next.length === LENGTH) check(next);
  };

  return (
    <main className={`${styles.screen} ${styles[phase]}`}>
      <div ref={stage} className={styles.stage}>
        <form className={styles.form} onSubmit={e => e.preventDefault()}>
          <div className={styles.gem}>
            <div className={styles.glow} aria-hidden="true" />
            <svg ref={stone} className={styles.stone} viewBox="0 0 120 220" aria-hidden="true">
              {FACETS.map(d => <path key={d} d={d} className={styles.ghost} />)}
              {FACETS.map((d, i) => (
                <path key={d} d={d} pathLength={1} className={`${styles.facet} ${i < pin.length ? styles.lit : ''}`} />
              ))}
            </svg>
          </div>
          <h1>Zareen</h1>
          <label htmlFor="password">Введите пароль</label>
          <div className={styles.cells}>
            {Array.from({ length: LENGTH }, (_, i) => (
              <span
                key={i}
                className={`${styles.cell} ${i < pin.length ? styles.filled : ''} ${i === pin.length ? styles.current : ''}`}
                aria-hidden="true"
              >
                <svg viewBox="0 0 12 22"><path d="M6 0c4 5 6 8 6 11s-2 6-6 11C2 17 0 14 0 11S2 5 6 0Z" /></svg>
              </span>
            ))}
            {/* Одно настоящее поле поверх ячеек: работают клавиатура телефона, вставка и автозаполнение */}
            <input
              ref={input}
              id="password"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="current-password"
              autoFocus
              readOnly={busy}
              value={pin}
              onChange={e => change(e.target.value)}
              aria-invalid={phase === 'error'}
              aria-describedby="password-error"
            />
          </div>
          <p id="password-error" className={styles.message} role="alert">{error}</p>
        </form>
      </div>
    </main>
  );
};
