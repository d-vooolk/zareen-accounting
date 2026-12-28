import type { Summary } from '../../../../shared/orders.ts';
import { formatMoney } from '../../utils/format';
import styles from './Balances.module.scss';

interface Props {
  summary: Summary;
}

/** Сколько денег наличными и безналом */
export const Balances = ({ summary }: Props) => (
  <dl className={styles.balances}>
    <div className={styles.cash}>
      <dt>Наличные</dt>
      <dd>{formatMoney(summary.cash)}</dd>
    </div>
    <div className={styles.cashless}>
      <dt>Безналичные</dt>
      <dd>{formatMoney(summary.cashless)}</dd>
      {summary.prepaymentFromCashOrders > 0 && (
        <dd className={styles.note}>
          Включая предоплаты по наличным заказам: {formatMoney(summary.prepaymentFromCashOrders)}
        </dd>
      )}
    </div>
  </dl>
);
