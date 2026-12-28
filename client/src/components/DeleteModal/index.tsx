import { useState } from 'react';
import { orderTotal, type Order } from '../../../../shared/orders.ts';
import { formatDate, formatMoney } from '../../utils/format';
import { Dialog } from '../Dialog';
import styles from './DeleteModal.module.scss';

interface Props {
  order: Order;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export const DeleteModal = ({ order, onConfirm, onClose }: Props) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Удалить заказ?" busy={busy} onClose={onClose}>
      <p className={styles.text}>
        «{order.title}» от {formatDate(order.date)} на {formatMoney(orderTotal(order))} будет удалён без возможности восстановления.
      </p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.footer}>
        <button type="button" className="button" autoFocus onClick={onClose} disabled={busy}>Отмена</button>
        <button type="button" className="button buttonDanger" onClick={confirm} disabled={busy}>Удалить</button>
      </div>
    </Dialog>
  );
};
