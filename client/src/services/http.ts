const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const VISITOR_TOKEN_KEY = 'nq_visitor_token';
const ADMIN_TOKEN_KEY = 'nq_admin_token';

export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export function resolveAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE}${url}`;
  }
  return url;
}

function readStoredToken(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStoredToken(key: string, value: string | null): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function setAdminBearerToken(token: string | null): void {
  writeStoredToken(ADMIN_TOKEN_KEY, token);
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);

  const visitorToken = readStoredToken(VISITOR_TOKEN_KEY);
  if (visitorToken && !headers.has('x-visitor-token')) {
    headers.set('x-visitor-token', visitorToken);
  }

  const adminToken = readStoredToken(ADMIN_TOKEN_KEY);
  if (adminToken && path.startsWith('/api/admin') && !headers.has('authorization')) {
    headers.set('authorization', `Bearer ${adminToken}`);
  }

  const isFormData =
    typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const response = await fetch(buildApiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  const returnedVisitorToken = response.headers.get('x-visitor-token');
  if (returnedVisitorToken) {
    writeStoredToken(VISITOR_TOKEN_KEY, returnedVisitorToken);
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
