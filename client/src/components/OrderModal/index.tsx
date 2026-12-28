import { useState, type FormEvent } from 'react';
import {
  DELIVERY_LABEL,
  DELIVERY_RATE,
  PAYMENT_LABEL,
  orderFee,
  orderIncome,
  orderTotal,
  type Delivery,
  type Order,
  type OrderInput,
  type PaymentMethod,
} from '../../../../shared/orders.ts';
import { formatMoney, moneyToInput, parseMoney, today } from '../../utils/format';
import { Dialog } from '../Dialog';
import { Segmented } from '../Segmented';
import styles from './OrderModal.module.scss';

interface Props {
  /** null — новый заказ */
  order: Order | null;
  onSave: (input: OrderInput) => Promise<void>;
  onClose: () => void;
}

type Errors = Partial<Record<'date' | 'title' | 'amount' | 'prepayment', string>>;

const BAD_MONEY = 'Введите число, например 250 или 250,50';

export const OrderModal = ({ order, onSave, onClose }: Props) => {
  const [date, setDate] = useState(order?.date ?? today());
  const [title, setTitle] = useState(order?.title ?? '');
  const [amountText, setAmountText] = useState(moneyToInput(order?.amount ?? 0));
  const [prepaymentText, setPrepaymentText] = useState(moneyToInput(order?.prepayment ?? 0));
  const [delivery, setDelivery] = useState<Delivery>(order?.delivery ?? 'pickup');
  const [payment, setPayment] = useState<PaymentMethod>(order?.payment ?? 'cash');
  const [orderNumber, setOrderNumber] = useState(order?.orderNumber ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const amount = parseMoney(amountText);
  const prepayment = parseMoney(prepaymentText);
  const money = { amount: amount ?? 0, prepayment: prepayment ?? 0, delivery };

  const errors: Errors = {};
  if (!date) errors.date = 'Укажите дату';
  if (!title.trim()) errors.title = 'Укажите название заказа';
  if (amount === null) errors.amount = BAD_MONEY;
  else if (prepayment !== null && amount + prepayment === 0) errors.amount = 'Укажите сумму заказа';
  if (prepayment === null) errors.prepayment = BAD_MONEY;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      document.getElementById(`order-${firstError}`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await onSave({ ...money, date, title: title.trim(), payment, orderNumber: orderNumber.trim() });
    } catch (err) {
      setSaveError((err as Error).message);
      setSaving(false);
    }
  };

  const field = (name: keyof Errors) => ({
    id: `order-${name}`,
    'aria-invalid': submitted && !!errors[name],
    'aria-describedby': `order-${name}-hint`,
  });
  const hint = (name: keyof Errors, text = '') => {
    const error = submitted ? errors[name] : undefined;
    return <span id={`order-${name}-hint`} className={error ? styles.error : styles.hint}>{error ?? text}</span>;
  };

  return (
    <Dialog title={order ? 'Изменить заказ' : 'Новый заказ'} busy={saving} onClose={onClose}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.wide}>
          <label htmlFor="order-title">Название заказа</label>
          <input {...field('title')} autoFocus maxLength={300} autoComplete="off" value={title} onChange={e => setTitle(e.target.value)} />
          {hint('title')}
        </div>
        <div>
          <label htmlFor="order-date">Дата внесения</label>
          <input {...field('date')} type="date" value={date} onChange={e => setDate(e.target.value)} />
          {hint('date')}
        </div>
        <div>
          <label htmlFor="order-number">Номер заказа</label>
          <input id="order-number" maxLength={100} autoComplete="off" value={orderNumber} onChange={e => setOrderNumber(e.target.value)} />
        </div>
        <div>
          <label htmlFor="order-amount">Сумма, р.</label>
          <input {...field('amount')} inputMode="decimal" autoComplete="off" placeholder="0,00" value={amountText} onChange={e => setAmountText(e.target.value)} />
          {hint('amount', 'Без учёта предоплаты')}
        </div>
        <div>
          <label htmlFor="order-prepayment">Предоплата, р.</label>
          <input {...field('prepayment')} inputMode="decimal" autoComplete="off" placeholder="0,00" value={prepaymentText} onChange={e => setPrepaymentText(e.target.value)} />
          {hint('prepayment', 'Всегда безналичная')}
        </div>
        <Segmented
          legend="Доставка"
          name="delivery"
          value={delivery}
          onChange={setDelivery}
          options={(['pickup', 'europochta'] as const).map(value => ({ value, label: DELIVERY_LABEL[value] }))}
        />
        <Segmented
          legend="Способ оплаты"
          name="payment"
          value={payment}
          onChange={setPayment}
          options={(['cash', 'cashless'] as const).map(value => ({ value, label: PAYMENT_LABEL[value] }))}
        />

        <dl className={styles.preview}>
          <div>
            <dt>Стоимость</dt>
            <dd>{formatMoney(orderTotal(money))}</dd>
          </div>
          <div>
            <dt>Заработок, {DELIVERY_RATE[delivery]}%</dt>
            <dd>{formatMoney(orderFee(money))}</dd>
          </div>
          <div>
            <dt>Доход</dt>
            <dd>{formatMoney(orderIncome(money))}</dd>
          </div>
        </dl>

        {saveError && <p className={`${styles.wide} ${styles.error}`} role="alert">{saveError}</p>}

        <div className={styles.footer}>
          <button type="button" className="button" onClick={onClose} disabled={saving}>Отмена</button>
          <button type="submit" className="button buttonPrimary" disabled={saving}>
            {order ? 'Сохранить' : 'Добавить заказ'}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
