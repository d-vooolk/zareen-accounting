import { useCallback, useEffect, useMemo, useState } from 'react';
import { summarize, type Order, type OrderInput, type PaymentMethod } from '../../shared/orders.ts';
import { authApi } from './api/auth.api';
import { ApiError } from './api/http';
import { ordersApi } from './api/orders.api';
import { Balances } from './components/Balances';
import { DeleteModal } from './components/DeleteModal';
import { EarningsCard } from './components/EarningsCard';
import { Emblem } from './components/Emblem';
import { LoginForm } from './components/LoginForm';
import { MonthPicker } from './components/MonthPicker';
import { OrderModal } from './components/OrderModal';
import { OrdersTable } from './components/OrdersTable';
import { today } from './utils/format';
import { Segmented } from './components/Segmented';
import styles from './App.module.scss';

export const App = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [locked, setLocked] = useState(false);
  const [loadError, setLoadError] = useState('');
  /** YYYY-MM; null — всё время */
  const [month, setMonth] = useState<string | null>(() => today().slice(0, 7));
  /** Какая таблица открыта на телефоне; на широком экране видны обе */
  const [tab, setTab] = useState<PaymentMethod>('cash');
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

  const filledMonths = useMemo(() => new Set((orders ?? []).map(o => o.date.slice(0, 7))), [orders]);
  const visible = useMemo(
    () => (orders ?? []).filter(o => month === null || o.date.startsWith(month)),
    [orders, month],
  );
  const summary = useMemo(() => summarize(visible), [visible]);

  const save = async (input: OrderInput) => {
    if (editing === 'new') await ordersApi.create(input);
    else if (editing) await ordersApi.update(editing.id, input);
    setEditing(null);
    // Чтобы сохранённый заказ не скрылся за фильтром другого месяца
    if (month !== null) setMonth(input.date.slice(0, 7));
    setTab(input.payment);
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
            <MonthPicker value={month} filled={filledMonths} onChange={setMonth} />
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
          <div className={styles.tabs}>
            <Segmented
              legend="Таблица"
              hideLegend
              name="table"
              value={tab}
              onChange={setTab}
              options={[{ value: 'cash', label: 'Наличные' }, { value: 'cashless', label: 'Безнал' }]}
            />
          </div>
          <div className={styles.tables}>
            {(['cash', 'cashless'] as const).map(payment => (
              <div key={payment} className={payment === tab ? undefined : styles.otherTab}>
                <OrdersTable
                  payment={payment}
                  orders={visible.filter(o => o.payment === payment)}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                />
              </div>
            ))}
          </div>
        </main>
      )}

      {editing && (
        <OrderModal order={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />
      )}
      {deleting && <DeleteModal order={deleting} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </div>
  );
};
