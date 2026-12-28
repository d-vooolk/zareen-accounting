const number = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

/** Копейки → «1 250,50» */
export const formatNumber = (kopecks: number) => number.format(kopecks / 100);

/** Копейки → «1 250,50 р.» */
export const formatMoney = (kopecks: number) => `${formatNumber(kopecks)}\u00a0р.`;

/** YYYY-MM-DD → ДД.ММ.ГГГГ */
export const formatDate = (date: string) => date.split('-').reverse().join('.');

/** YYYY-MM → «Декабрь 2026» */
export function formatMonth(month: string) {
  const [y, m] = month.split('-').map(Number);
  const text = monthName.format(new Date(y, m - 1, 1)).replace(/\s*г\.$/, '');
  return text[0].toUpperCase() + text.slice(1);
}

/** Сегодня по местному времени, YYYY-MM-DD */
export function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** «1 250,5» → 125050; пустая строка → 0; не число → null */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/\s/g, '').replace(',', '.');
  if (!clean) return 0;
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** Копейки → значение для поля ввода */
export const moneyToInput = (kopecks: number) => (kopecks ? String(kopecks / 100).replace('.', ',') : '');

/** «1 заказ», «2 заказа», «5 заказов» */
export function ordersCount(n: number) {
  const form = new Intl.PluralRules('ru').select(n);
  return `${n} ${form === 'one' ? 'заказ' : form === 'few' ? 'заказа' : 'заказов'}`;
}
