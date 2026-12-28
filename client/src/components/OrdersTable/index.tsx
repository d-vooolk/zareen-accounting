import {
  DELIVERY_LABEL,
  DELIVERY_RATE,
  PAYMENT_LABEL,
  orderFee,
  orderIncome,
  type Order,
  type PaymentMethod,
} from '../../../../shared/orders.ts';
import { formatDate, formatNumber, ordersCount } from '../../utils/format';
import styles from './OrdersTable.module.scss';

interface Props {
  payment: PaymentMethod;
  orders: Order[];
  onEdit: (order: Order) => void;
  onDelete: (order: Order) => void;
}

const TITLE: Record<PaymentMethod, string> = { cash: 'Оплата наличными', cashless: 'Оплата по безналу' };

export const OrdersTable = ({ payment, orders, onEdit, onDelete }: Props) => {
  const sum = (pick: (o: Order) => number) => formatNumber(orders.reduce((s, o) => s + pick(o), 0));

  return (
    <section className={`${styles.section} ${styles[payment]}`} aria-labelledby={`table-${payment}`}>
      <header className={styles.header}>
        <h2 id={`table-${payment}`}>{TITLE[payment]}</h2>
        <span>{ordersCount(orders.length)}</span>
      </header>

      {orders.length === 0 ? (
        <p className={styles.empty}>За этот период заказов нет.</p>
      ) : (
        <div className={styles.scroll}>
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Название заказа</th>
                <th className={styles.num}>Сумма, р.</th>
                <th className={styles.num}>Предоплата, р.</th>
                <th>Доставка</th>
                <th className={styles.num}>Доход, р.</th>
                <th>Способ оплаты</th>
                <th>Номер заказа</th>
                <th><span className={styles.srOnly}>Действия</span></th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td className={styles.date}>{formatDate(o.date)}</td>
                  <td className={styles.name}>{o.title}</td>
                  <td className={styles.num} data-label="Сумма">{formatNumber(o.amount)}</td>
                  <td className={styles.num} data-label="Предоплата">{o.prepayment ? formatNumber(o.prepayment) : '—'}</td>
                  <td data-label="Доставка">
                    <span>
                      {DELIVERY_LABEL[o.delivery]}
                      <small>{DELIVERY_RATE[o.delivery]}% = {formatNumber(orderFee(o))}</small>
                    </span>
                  </td>
                  <td className={`${styles.num} ${styles.income}`} data-label="Доход">{formatNumber(orderIncome(o))}</td>
                  <td data-label="Способ оплаты">{PAYMENT_LABEL[o.payment]}</td>
                  <td className={styles.number} data-label="Номер заказа">{o.orderNumber || '—'}</td>
                  <td className={styles.actions}>
                    <button type="button" onClick={() => onEdit(o)} aria-label={`Изменить: ${o.title}`} title="Изменить">
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 16 .8-3.4L13.4 4 16 6.6l-8.6 8.6L4 16Zm7.6-10.2 2.6 2.6" /></svg>
                    </button>
                    <button type="button" onClick={() => onDelete(o)} aria-label={`Удалить: ${o.title}`} title="Удалить">
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M5.5 6l.7 10h7.6l.7-10M8.5 9v4.5M11.5 9v4.5" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className={styles.totalLabel} colSpan={2}>Итого</td>
                <td className={styles.num} data-label="Сумма">{sum(o => o.amount)}</td>
                <td className={styles.num} data-label="Предоплата">{sum(o => o.prepayment)}</td>
                <td data-label="Заработок">{sum(orderFee)}</td>
                <td className={`${styles.num} ${styles.income}`} data-label="Доход">{sum(orderIncome)}</td>
                <td className={styles.filler} colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
};
