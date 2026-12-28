import { DELIVERY_LABEL, DELIVERY_RATE, type Delivery, type Summary } from '../../../../shared/orders.ts';
import { formatMoney, ordersCount } from '../../utils/format';
import { Emblem } from '../Emblem';
import styles from './EarningsCard.module.scss';

interface Props {
  summary: Summary;
}

/** Главная карточка: заработок с отгрузки, 10% самовывоз и 15% Европочта */
export const EarningsCard = ({ summary }: Props) => (
  <section className={styles.card} aria-labelledby="earnings-title">
    <Emblem className={styles.stone} />
    <div className={styles.main}>
      <h2 id="earnings-title" className={styles.title}>Заработок с отгрузки</h2>
      <p className={styles.value}>{formatMoney(summary.fee)}</p>
    </div>
    <dl className={styles.split}>
      {(Object.keys(DELIVERY_LABEL) as Delivery[]).map(d => (
        <div key={d}>
          <dt>{DELIVERY_LABEL[d]}, {DELIVERY_RATE[d]}%</dt>
          <dd>{formatMoney(summary.feeByDelivery[d])}</dd>
          <dd className={styles.count}>{ordersCount(summary.countByDelivery[d])}</dd>
        </div>
      ))}
    </dl>
  </section>
);
