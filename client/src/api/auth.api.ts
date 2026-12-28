import { request } from './http';

export const authApi = {
  login: (password: string) => request<void>('/login', 'POST', { password }),
  logout: () => request<void>('/logout', 'POST'),
};
