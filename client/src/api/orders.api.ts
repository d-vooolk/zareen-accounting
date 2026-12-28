import type { Order, OrderInput } from '../../../shared/orders.ts';
import { request } from './http';

export const ordersApi = {
  list: () => request<Order[]>('/orders'),
  create: (input: OrderInput) => request<Order>('/orders', 'POST', input),
  update: (id: number, input: OrderInput) => request<Order>(`/orders/${id}`, 'PUT', input),
  remove: (id: number) => request<void>(`/orders/${id}`, 'DELETE'),
};
