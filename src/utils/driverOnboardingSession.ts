/**
 * In-memory session for driver onboarding (persist with AsyncStorage in production).
 */
export type DriverApplicationStatus =
  | 'none'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'more_info';

interface DriverOnboardingSession {
  phone: string;
  applicationId: number | null;
  status: DriverApplicationStatus;
}

let session: DriverOnboardingSession | null = null;

export function setDriverOnboardingSession(
  phone: string,
  applicationId: number,
  status: DriverApplicationStatus = 'pending',
): void {
  session = {phone, applicationId, status};
}

export function updateDriverOnboardingStatus(
  status: DriverApplicationStatus,
): void {
  if (session) {
    session.status = status;
  }
}

export function getDriverOnboardingSession(): DriverOnboardingSession | null {
  return session;
}

export function clearDriverOnboardingSession(): void {
  session = null;
}

export function isDriverOnboardingApproved(): boolean {
  return session?.status === 'approved';
}
