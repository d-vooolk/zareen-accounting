import { useEffect, useRef, type ReactNode } from 'react';
import styles from './Dialog.module.scss';

interface Props {
  title: string;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Модальное окно на нативном dialog: фокус и Esc обрабатывает браузер */
export const Dialog = ({ title, busy = false, onClose, children }: Props) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="dialog-title"
      onCancel={e => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header className={styles.header}>
        <h2 id="dialog-title">{title}</h2>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Закрыть">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg>
        </button>
      </header>
      {children}
    </dialog>
  );
};
