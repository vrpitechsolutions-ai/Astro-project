const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api'
).replace(/\/$/, '');

const TOKEN_KEY = 'astroconnect_admin_access_token';

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AdminApiError';
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  function getToken(): string | null {
    return window.sessionStorage.getItem(TOKEN_KEY);
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let details: unknown;
    try {
      details = await response.json();
    } catch {
      details = undefined;
    }

    const message =
      typeof details === 'object' &&
      details !== null &&
      'error' in details &&
      typeof details.error === 'string'
        ? details.error
        : typeof details === 'object' &&
            details !== null &&
            'message' in details &&
            typeof details.message === 'string'
          ? details.message
          : `Request failed (${response.status})`;

    throw new AdminApiError(message, response.status, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function loginAdmin(
  email: string,
  password: string,
  twoFactorCode?: string,
) {
  const result = await request<{
    accessToken: string;
  }>('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      ...(twoFactorCode ? { twoFactorCode } : {}),
    }),
  });

  window.sessionStorage.setItem(TOKEN_KEY, result.accessToken);
  return result;
}

export async function logoutAdmin(): Promise<void> {
  await request<void>('/auth/logout', { method: 'POST' });
  window.sessionStorage.removeItem(TOKEN_KEY);
}

export const adminApi = {
  stats: () => request<Record<string, number>>('/admin/stats'),
  liveMonitor: (filter = 'ALL') =>
    request<{
      totalLiveCalls: number;
      calls: Array<Record<string, unknown>>;
    }>(`/admin/live-monitor?filter=${encodeURIComponent(filter)}`),
  liveCall: (id: string) =>
    request<Record<string, unknown>>(`/admin/live-monitor/${id}`),
  endLiveCall: (id: string) =>
    request<Record<string, unknown>>(`/admin/live-monitor/${id}/end`, {
      method: 'POST',
    }),
  applyAstrologer: (input: {
    mobile: string;
    name: string;
    email?: string;
    experienceYears: number;
    languages: string[];
    specialities: string[];
  }) =>
    request<{ astrologer: Record<string, unknown> }>('/astrologers/apply', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  astrologers: (params: Record<string, string | number> = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)]),
    );
    return request<{ total: number; items: Array<Record<string, unknown>> }>(
      `/admin/astrologers${query.size ? `?${query}` : ''}`,
    );
  },
  astrologer: (id: string) =>
    request<Record<string, unknown>>(`/admin/astrologers/${id}`),
  updateAstrologerStatus: (
    id: string,
    status: 'ACTIVE' | 'PENDING' | 'REJECTED' | 'INACTIVE',
    note?: string,
  ) =>
    request<Record<string, unknown>>(`/admin/astrologers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  updateAstrologerConfig: (
    id: string,
    config: Record<string, unknown>,
  ) =>
    request<Record<string, unknown>>(`/admin/astrologers/${id}/config`, {
      method: 'PATCH',
      body: JSON.stringify(config),
    }),
  reviewAstrologerDocument: (
    docId: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING',
    note?: string,
  ) =>
    request<Record<string, unknown>>(`/admin/astrologers/documents/${docId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),

  users: (params: Record<string, string> = {}) => {
    const query = new URLSearchParams(params);
    return request<{ total: number; items: Array<Record<string, unknown>> }>(
      `/admin/users${query.size ? `?${query}` : ''}`,
    );
  },
  createUser: (input: { name: string; mobile: string; city?: string }) =>
    request<{ success: boolean; data: Record<string, unknown> }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  user: (id: string) =>
    request<Record<string, unknown>>(`/admin/users/${id}`),
  userConsultations: (id: string, page = 1, limit = 20) =>
    request<{
      success: boolean;
      data: Array<Record<string, unknown>>;
      pagination: Record<string, number>;
    }>(`/admin/users/${id}/consultations?page=${page}&limit=${limit}`),
  userTransactions: (id: string, page = 1, limit = 20) =>
    request<{
      success: boolean;
      data: Array<Record<string, unknown>>;
      pagination: Record<string, number>;
    }>(`/admin/users/${id}/transactions?page=${page}&limit=${limit}`),
  updateUserStatus: (
    id: string,
    status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED',
    isSpecialVideo?: boolean,
  ) =>
    request<Record<string, unknown>>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, isSpecialVideo }),
    }),
  updateUserVideoAccess: (id: string, enabled: boolean) =>
    request<{ success: boolean; data: Record<string, unknown> }>(
      `/admin/users/${id}/video-access`,
      {
        method: 'PATCH',
        body: JSON.stringify({ enabled }),
      },
    ),

  finance: (from?: string, to?: string) => {
    const query = new URLSearchParams();
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    return request<Record<string, unknown>>(
      `/admin/finance${query.size ? `?${query}` : ''}`,
    );
  },
  financeOverview: () =>
    request<{
      astrologers: number;
      platform: number;
      gst: number;
      total: number;
    }>('/admin/finance/overview'),
  payouts: (status?: string) =>
    request<{ total: number; items: Array<Record<string, unknown>> }>(
      `/admin/payouts${status ? `?status=${encodeURIComponent(status)}` : ''}`,
    ),
  updatePayout: (id: string, status: 'PENDING' | 'PAID' | 'FAILED', reference?: string) =>
    request<Record<string, unknown>>(`/admin/payouts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reference }),
    }),

  settings: () => request<Record<string, unknown>>('/admin/settings'),
  updateSettings: (settings: Record<string, unknown>) =>
    request<Record<string, unknown>>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  levels: () => request<Record<string, unknown>>('/admin/levels'),
  updateLevels: (settings: Record<string, unknown>) =>
    request<Record<string, unknown>>('/admin/levels', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  promotions: () =>
    request<Array<Record<string, unknown>>>('/admin/levels/promotions'),
  decidePromotion: (id: string, decision: 'APPROVE' | 'REJECT') =>
    request<Record<string, unknown>>(`/admin/levels/promotions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),

  ranking: (level?: string) =>
    request<{ total: number; items: Array<Record<string, unknown>> }>(
      `/admin/ranking${level ? `?level=${encodeURIComponent(level)}` : ''}`,
    ),
  recomputeRanking: () =>
    request<{ message: string; count: number }>('/admin/ranking/recompute', {
      method: 'POST',
    }),
  alerts: () =>
    request<{ total: number; items: Array<Record<string, unknown>> }>(
      '/admin/astrologers/alerts',
    ),
  resolveAlert: (id: string, note?: string) =>
    request<Record<string, unknown>>(`/admin/astrologers/alerts/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ note }),
    }),

  quotations: (status = 'ALL', page = 1, limit = 20) =>
    request<{
      success: boolean;
      data: Array<Record<string, unknown>>;
      pagination: Record<string, number>;
    }>(`/admin/quotations?status=${status}&page=${page}&limit=${limit}`),
  updateQuotation: (id: string, status: 'PENDING' | 'SENT_WHATSAPP' | 'PAID') =>
    request<{ success: boolean; data: Record<string, unknown> }>(
      `/admin/quotations/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),
  requestMoreInfo: (id: string, message: string, missingFields?: string[]) =>
    request<Record<string, unknown>>(`/admin/users/${id}/request-info`, {
      method: 'POST',
      body: JSON.stringify({ message, missingFields }),
    }),
};