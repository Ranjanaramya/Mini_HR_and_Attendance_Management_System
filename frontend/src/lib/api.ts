import { ApiEnvelope } from '@/types';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  ''
);

const TOKEN_STORAGE_KEY = 'workpulse_hr_token';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors?: Array<{ field: string; message: string }>;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    errors?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const headers: Record<string, string> = {
    Accept: 'application/json'
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store'
    });
  } catch {
    throw new ApiError(
      0,
      'Unable to reach the server. Please verify the backend API is running.',
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.message || `Request failed with status ${response.status}`,
      payload?.code || 'REQUEST_FAILED',
      payload?.errors
    );
  }

  return payload as ApiEnvelope<T>;
}

export async function downloadCsvReport(employeeId: string, month: string): Promise<void> {
  const token = getStoredToken();
  const response = await fetch(
    `${API_BASE_URL}/reports/monthly/export?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`,
    {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    }
  );

  if (!response.ok) {
    let message = 'Failed to export CSV report';
    try {
      const json = await response.json();
      message = json?.message || message;
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(response.status, message, 'EXPORT_FAILED');
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] || `attendance-${month}.csv`;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
