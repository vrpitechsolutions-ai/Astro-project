const TOKEN_KEY = 'astroconnect_admin_access_token';
let inMemoryToken: string | null = null;

export function getAdminToken(): string | null {
  return inMemoryToken;
}

export function setAdminToken(token: string): void {
  inMemoryToken = token;
}

export function clearAdminToken(): void {
  inMemoryToken = null;
  void TOKEN_KEY;
}

export function getAdminAuthHeaders(): Headers {
  const headers = new Headers({ Accept: 'application/json' });
  const token = getAdminToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
}

export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  const token = getAdminToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 401) {
    clearAdminToken();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin:unauthorized'));
    }
  }

  return response;
}

export async function parseBackendResponse<T>(response: Response): Promise<T> {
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

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
