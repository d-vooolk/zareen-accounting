import styles from './Segmented.module.scss';

interface Props<T extends string> {
  legend: string;
  /** Подпись только для программ чтения с экрана */
  hideLegend?: boolean;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Переключатель из двух и более вариантов */
export const Segmented = <T extends string>({ legend, hideLegend, name, value, options, onChange }: Props<T>) => (
  <fieldset className={styles.field}>
    <legend className={hideLegend ? 'srOnly' : undefined}>{legend}</legend>
    <div className={styles.track}>
      {options.map(o => (
        <label key={o.value}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  </fieldset>
);
