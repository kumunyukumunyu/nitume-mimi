/**
 * Axios client — msingi wa miito ya Django API + JWT.
 */
import axios, {AxiosError, type AxiosRequestConfig} from 'axios';
import {API_CONFIG} from './config';
import {getAccessToken} from './authToken';

export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(config => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function isNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  return (
    !error.response ||
    error.code === 'ECONNABORTED' ||
    error.code === 'ERR_NETWORK'
  );
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {detail?: string; message?: string; errors?: Record<string, string | string[]>}
      | undefined;
    if (data?.errors) {
      const parts = Object.values(data.errors).flatMap(v =>
        Array.isArray(v) ? v : [v],
      );
      if (parts.length > 0) {
        return parts.join('\n');
      }
    }
    return data?.detail ?? data?.message ?? fallback;
  }
  return fallback;
}

/** Jaribu backend; rudisha true ikiwa inajibu. */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    await apiClient.get(API_CONFIG.ENDPOINTS.DRIVERS_NEARBY, {
      timeout: API_CONFIG.HEALTH_TIMEOUT_MS,
      params: {vehicle_type: 'bajaji'},
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Tekeleza ombi la API; ikiwa mtandao/server haipatikani, tumia fallback ya demo.
 */
export async function withDemoFallback<T>(
  apiCall: () => Promise<T>,
  demoFallback: () => T,
  options?: {silent?: boolean},
): Promise<{data: T; fromDemo: boolean}> {
  try {
    const data = await apiCall();
    return {data, fromDemo: false};
  } catch (error) {
    if (!options?.silent && __DEV__) {
      console.warn('[API] Tumia mode ya demo:', getApiErrorMessage(error, 'Mtandao'));
    }
    return {data: demoFallback(), fromDemo: true};
  }
}

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const {data} = await apiClient.get<T>(url, config);
  return data;
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const {data} = await apiClient.post<T>(url, body, config);
  return data;
}

export async function apiPatch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const {data} = await apiClient.patch<T>(url, body, config);
  return data;
}

/** Multipart upload (KYC documents). */
export async function apiPostForm<T>(
  url: string,
  formData: FormData,
  config?: AxiosRequestConfig,
): Promise<T> {
  const {data} = await apiClient.post<T>(url, formData, {
    ...config,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'multipart/form-data',
      ...(config?.headers ?? {}),
    },
  });
  return data;
}
