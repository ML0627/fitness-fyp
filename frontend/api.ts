import { Platform } from 'react-native';

// Shared HTTP client for the Flask backend.

// Set EXPO_PUBLIC_API_URL in your .env file (see .env.example). Defaults:
//  - Android emulator: http://10.0.2.2:5000/api  (10.0.2.2 = your computer)
//    (or http://localhost:5000/api if you also run: adb reverse tcp:5000 tcp:5000)
//  - iOS simulator:    http://localhost:5000/api
//  - Physical device:  http://<your-computer-LAN-IP>:5000/api
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api');

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let authToken: string | null = null;

// Call after log in so every request carries the admin's token
export const setAuthToken = (token: string | null) => {
  authToken = token;
};

export interface ApiResponse<T> {
  status: number;
  ok: boolean;
  data: T | null;
}

// Sends a JSON request. Statuses listed in `tolerate` (e.g. 404, 409) are returned
// to the caller instead of throwing, so entities can turn them into false / null.
export async function apiRequest<T = unknown>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  tolerate: number[] = [],
  timeoutMs = 3000,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  let data: T | null = null;
  try {
    const text = await res.text();
    data = text ? (JSON.parse(text) as T) : null;
  } catch {
    data = null; // non-JSON body (e.g. an HTML error page)
  }

  if (!res.ok && !tolerate.includes(res.status)) {
    const message =
      (data as { error?: string } | null)?.error ?? res.statusText ?? 'Request failed';
    throw new ApiError(res.status, message);
  }

  return { status: res.status, ok: res.ok, data };
}

export const toDateOnly = (d: Date): string => {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const fromDateOnly = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
