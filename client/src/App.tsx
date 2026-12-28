import { useCallback, useEffect, useMemo, useState } from 'react';
import { summarize, type Order, type OrderInput } from '../../shared/orders.ts';
import { authApi } from './api/auth.api';
import { ApiError } from './api/http';
import { ordersApi } from './api/orders.api';
import { Balances } from './components/Balances';
import { DeleteModal } from './components/DeleteModal';
import { EarningsCard } from './components/EarningsCard';
import { Emblem } from './components/Emblem';
import { LoginForm } from './components/LoginForm';
import { OrderModal } from './components/OrderModal';
import { OrdersTable } from './components/OrdersTable';
import { formatMonth, today } from './utils/format';
import styles from './App.module.scss';

const ALL = 'all';

export const App = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [locked, setLocked] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [month, setMonth] = useState(() => today().slice(0, 7));
  /** 'new' — добавление, заказ — правка */
  const [editing, setEditing] = useState<Order | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Order | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await ordersApi.list());
      setLoadError('');
      setLocked(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setLocked(true);
        setOrders(null);
        setLoadError('');
      } else setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Текущий месяц есть в списке всегда, даже пока в нём нет заказов
  const currentMonth = today().slice(0, 7);
  const months = useMemo(
    () => [...new Set([currentMonth, ...(orders ?? []).map(o => o.date.slice(0, 7))])].sort().reverse(),
    [orders, currentMonth],
  );
  // Последний заказ месяца могли удалить или перенести — тогда показываем текущий
  const period = month === ALL || months.includes(month) ? month : currentMonth;
  const visible = useMemo(
    () => (orders ?? []).filter(o => period === ALL || o.date.startsWith(period)),
    [orders, period],
  );
  const summary = useMemo(() => summarize(visible), [visible]);

  const save = async (input: OrderInput) => {
    if (editing === 'new') await ordersApi.create(input);
    else if (editing) await ordersApi.update(editing.id, input);
    setEditing(null);
    // Чтобы сохранённый заказ не скрылся за фильтром другого месяца
    if (period !== ALL) setMonth(input.date.slice(0, 7));
    await load();
  };

  const remove = async () => {
    await ordersApi.remove(deleting!.id);
    setDeleting(null);
    await load();
  };

  const logout = async () => {
    try {
      await authApi.logout();
      setOrders(null);
      setLocked(true);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  };

  if (locked) return <LoginForm onLogin={load} />;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.brand}>
          <Emblem className={styles.emblem} />
          Zareen
        </h1>
        {orders && (
          <div className={styles.controls}>
            <select aria-label="Месяц" value={period} onChange={e => setMonth(e.target.value)}>
              {months.map(m => <option key={m} value={m}>{formatMonth(m)}</option>)}
              <option value={ALL}>Всё время</option>
            </select>
            <button type="button" className={`button buttonPrimary ${styles.add}`} onClick={() => setEditing('new')}>
              Добавить заказ
            </button>
            <button type="button" className="button" onClick={logout}>Выйти</button>
          </div>
        )}
      </header>

      {loadError && (
        <div className={styles.loadError} role="alert">
          <span>{loadError}</span>
          <button type="button" className="button" onClick={load}>Повторить</button>
        </div>
      )}

      {orders && (
        <main>
          <EarningsCard summary={summary} />
          <Balances summary={summary} />
          {(['cash', 'cashless'] as const).map(payment => (
            <OrdersTable
              key={payment}
              payment={payment}
              orders={visible.filter(o => o.payment === payment)}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          ))}
        </main>
      )}

      {editing && (
        <OrderModal order={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />
      )}
      {deleting && <DeleteModal order={deleting} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </div>
  );
};
