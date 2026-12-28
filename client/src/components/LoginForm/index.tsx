import { useState, type FormEvent } from 'react';
import { authApi } from '../../api/auth.api';
import { Emblem } from '../Emblem';
import styles from './LoginForm.module.scss';

interface Props {
  onLogin: () => Promise<void>;
}

export const LoginForm = ({ onLogin }: Props) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authApi.login(password);
      await onLogin();
    } catch (err) {
      setError((err as Error).message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.screen}>
      <form className={styles.form} onSubmit={submit}>
        <Emblem className={styles.stone} />
        <h1>Zareen</h1>
        <label htmlFor="password">Пароль</label>
        <input
          id="password"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          required
          value={password}
          onChange={e => setPassword(e.target.value)}
          aria-invalid={!!error}
          aria-describedby="password-error"
        />
        <p id="password-error" className={styles.error} role="alert">{error}</p>
        <button type="submit" className="button buttonPrimary" disabled={busy}>Войти</button>
      </form>
    </main>
  );
};
