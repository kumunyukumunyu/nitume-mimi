/**
 * Uthibitishaji — simu + OTP (majaribio) au nywila + JWT.
 */
import {API_CONFIG} from './config';
import {apiPost, isNetworkError} from './apiClient';
import {setTokens, clearTokens, setSessionUser} from './authToken';

export interface LoginPayload {
  phone: string;
  password?: string;
  otp?: string;
}

export interface RegisterPayload {
  phone: string;
  password?: string;
  full_name: string;
  email?: string;
  role?: 'customer' | 'driver';
}

export interface AuthResponse {
  access: string;
  refresh: string;
  token: string;
  role: string;
  phone?: string;
  full_name?: string;
  user_id?: number;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const body: Record<string, string> = {
    phone: payload.phone.trim(),
  };
  if (payload.otp?.trim()) {
    body.otp = payload.otp.trim();
  }
  if (payload.password) {
    body.password = payload.password;
  }

  const data = await apiPost<AuthResponse>(API_CONFIG.ENDPOINTS.AUTH_LOGIN, body);
  const access = data.access ?? data.token;
  if (access) {
    setTokens(access, data.refresh);
  }
  const role =
    data.role === 'admin'
      ? 'admin'
      : data.role === 'driver'
        ? 'driver'
        : 'customer';
  setSessionUser(payload.phone.trim(), role);
  return data;
}

export async function loginWithDemoOtp(phone: string): Promise<AuthResponse> {
  return login({phone, otp: API_CONFIG.DEMO_OTP});
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const data = await apiPost<AuthResponse>(
    API_CONFIG.ENDPOINTS.AUTH_REGISTER,
    payload,
  );
  const access = data.access ?? data.token;
  if (access) {
    setTokens(access, data.refresh);
  }
  const role =
    data.role === 'admin'
      ? 'admin'
      : data.role === 'driver'
        ? 'driver'
        : 'customer';
  setSessionUser(payload.phone.trim(), role);
  return data;
}

export function logout(): void {
  clearTokens();
}

export {isNetworkError};
export {isAuthenticated, getAccessToken, clearTokens} from './authToken';
