const TOKEN_KEY = 'astroconnect_admin_access_token';

export function getAdminToken(): string | null {
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  window.sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  window.sessionStorage.removeItem(TOKEN_KEY);
}

export function getAdminAuthHeaders(): Headers {
  const headers = new Headers({ Accept: 'application/json' });
  const token = getAdminToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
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
