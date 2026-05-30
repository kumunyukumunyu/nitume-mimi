/**
 * Hifadhi ya JWT — kumbukumbu ya kipindi (in-memory).
 * Ongeza AsyncStorage baadaye kwa uhifadhi wa kudumu.
 */

let accessToken: string | null = null;
let refreshToken: string | null = null;
let sessionPhone: string | null = null;
let sessionRole: 'customer' | 'driver' | 'admin' | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setTokens(access: string, refresh?: string): void {
  accessToken = access;
  if (refresh) {
    refreshToken = refresh;
  }
}

export function clearTokens(): void {
  accessToken = null;
  refreshToken = null;
  sessionPhone = null;
  sessionRole = null;
}

export function setSessionUser(
  phone: string,
  role: 'customer' | 'driver' | 'admin',
): void {
  sessionPhone = phone;
  sessionRole = role;
}

export function getSessionPhone(): string | null {
  return sessionPhone;
}

export function getSessionRole(): 'customer' | 'driver' | 'admin' | null {
  return sessionRole;
}

export function isAuthenticated(): boolean {
  return Boolean(accessToken);
}
