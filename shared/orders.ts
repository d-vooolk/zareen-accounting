export type Delivery = 'pickup' | 'europochta';
export type PaymentMethod = 'cash' | 'cashless';

/** Все суммы — целые копейки, чтобы не копить ошибки округления */
export interface OrderInput {
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** Сумма к оплате без учёта предоплаты */
  amount: number;
  /** Предоплата, всегда безналичная */
  prepayment: number;
  delivery: Delivery;
  payment: PaymentMethod;
  orderNumber: string;
}

export interface Order extends OrderInput {
  id: number;
}

/** Процент заработка с отгрузки */
export const DELIVERY_RATE: Record<Delivery, number> = { pickup: 10, europochta: 15 };

export const DELIVERY_LABEL: Record<Delivery, string> = { pickup: 'Самовывоз', europochta: 'Европочта' };

export const PAYMENT_LABEL: Record<PaymentMethod, string> = { cash: 'Наличные', cashless: 'Безнал' };

type OrderMoney = Pick<OrderInput, 'amount' | 'prepayment' | 'delivery'>;

/** Полная стоимость заказа: сумма + предоплата */
export const orderTotal = (o: OrderMoney): number => o.amount + o.prepayment;

/** Заработок с отгрузки: 10% или 15% от полной стоимости */
export const orderFee = (o: OrderMoney): number => Math.round((orderTotal(o) * DELIVERY_RATE[o.delivery]) / 100);

/** Доход: полная стоимость за вычетом процента */
export const orderIncome = (o: OrderMoney): number => orderTotal(o) - orderFee(o);

export interface Summary {
  fee: number;
  feeByDelivery: Record<Delivery, number>;
  countByDelivery: Record<Delivery, number>;
  cash: number;
  /** Безнал вместе со всеми предоплатами */
  cashless: number;
  /** Предоплаты по заказам из таблицы наличных: они входят в безнал */
  prepaymentFromCashOrders: number;
}

export function summarize(orders: Order[]): Summary {
  const s: Summary = {
    fee: 0,
    feeByDelivery: { pickup: 0, europochta: 0 },
    countByDelivery: { pickup: 0, europochta: 0 },
    cash: 0,
    cashless: 0,
    prepaymentFromCashOrders: 0,
  };
  for (const o of orders) {
    const fee = orderFee(o);
    s.fee += fee;
    s.feeByDelivery[o.delivery] += fee;
    s.countByDelivery[o.delivery] += 1;
    s.cashless += o.prepayment;
    if (o.payment === 'cash') {
      s.cash += o.amount;
      s.prepaymentFromCashOrders += o.prepayment;
    } else {
      s.cashless += o.amount;
    }
  }
  return s;
}
