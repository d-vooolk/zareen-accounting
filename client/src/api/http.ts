export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Нет связи с сервером. Проверьте, что приложение запущено.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.error ?? 'Сервер не отвечает. Попробуйте ещё раз.', res.status);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}
