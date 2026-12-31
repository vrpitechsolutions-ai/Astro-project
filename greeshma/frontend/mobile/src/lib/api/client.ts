import { buildApiUrl } from './config';
import { ApiClientError } from './errors';
import { tokenStore } from './tokenStore';

type RequestOptions = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  headers?: Record<string, string>;
  retryOn401?: boolean;
};

async function parseResponse(res: Response) {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true, headers = {}, retryOn401 = true } = options;
  const url = buildApiUrl(path, query);
  const token = tokenStore.getAccessToken();
  const res = await fetch(url, {
    credentials: 'include',
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && retryOn401) {
    const refresh = tokenStore.getRefreshHandler();
    const nextToken = refresh ? await refresh() : null;
    if (nextToken) {
      return request<T>(path, { ...options, retryOn401: false });
    }
    const onUnauthorized = tokenStore.getUnauthorizedHandler();
    if (onUnauthorized) await onUnauthorized();
  }

  const data = await parseResponse(res);
  if (!res.ok) {
    const message = typeof data === 'object' && data && 'error' in (data as any) ? String((data as any).error) : `Request failed (${res.status})`;
    throw new ApiClientError(message, res.status, data);
  }
  return data as T;
}

export const apiClient = {
  get<T>(path: string, query?: RequestOptions['query'], options?: Omit<RequestOptions, 'method' | 'query'>) {
    return request<T>(path, { ...options, method: 'GET', query });
  },
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'POST', body });
  },
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'PATCH', body });
  },
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'PUT', body });
  },
  del<T>(path: string, options?: Omit<RequestOptions, 'method'>) {
    return request<T>(path, { ...options, method: 'DELETE' });
  },
  request,
};
