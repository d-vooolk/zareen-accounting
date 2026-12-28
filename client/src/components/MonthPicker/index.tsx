import { useEffect, useRef, useState } from 'react';
import { formatMonth, today } from '../../utils/format';
import styles from './MonthPicker.module.scss';

interface Props {
  /** YYYY-MM; null — всё время */
  value: string | null;
  /** Месяцы, в которых есть заказы: отмечены точкой */
  filled: Set<string>;
  onChange: (value: string | null) => void;
}

const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

export const MonthPicker = ({ value, filled, onChange }: Props) => {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(0);
  const current = today().slice(0, 7);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    setYear(Number((value ?? current).slice(0, 4)));
    setOpen(!open);
  };

  const pick = (next: string | null) => {
    onChange(next);
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div className={styles.picker} ref={root}>
      <button
        ref={trigger}
        type="button"
        className={`button ${styles.trigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
      >
        <span>{value ? formatMonth(value) : 'Всё время'}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 5h13v11.5h-13ZM3.5 8.5h13M7 3v3.5M13 3v3.5" /></svg>
      </button>

      {open && (
        <div className={styles.popover} role="dialog" aria-label="Выбор месяца">
          <div className={styles.year}>
            <button type="button" aria-label="Предыдущий год" onClick={() => setYear(year - 1)}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg>
            </button>
            <span aria-live="polite">{year}</span>
            <button type="button" aria-label="Следующий год" onClick={() => setYear(year + 1)}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
            </button>
          </div>
          <div className={styles.months}>
            {MONTHS.map((name, i) => {
              const month = `${year}-${String(i + 1).padStart(2, '0')}`;
              const hasOrders = filled.has(month);
              return (
                <button
                  key={month}
                  type="button"
                  className={`${hasOrders ? styles.filled : ''} ${month === current ? styles.current : ''}`}
                  aria-label={`${formatMonth(month)}${hasOrders ? ', есть заказы' : ''}`}
                  aria-pressed={month === value}
                  onClick={() => pick(month)}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <button type="button" className={styles.all} aria-pressed={value === null} onClick={() => pick(null)}>
            Всё время
          </button>
        </div>
      )}
    </div>
  );
};
