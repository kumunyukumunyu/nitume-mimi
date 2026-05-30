/**
 * API ya msimamizi — dashibodi, madereva, safari, msaada, ripoti.
 */
import {API_CONFIG, DEMO_ADMIN_PHONE} from './config';
import {apiGet, apiPatch} from './apiClient';
import {getSessionPhone, getSessionRole} from './authToken';

export interface AdminDashboardData {
  trips_today: number;
  active_drivers: number;
  total_drivers: number;
  revenue_today: number;
  pending_payments: number;
  open_support_tickets: number;
  recent_trips: AdminTripRow[];
}

export interface AdminTripRow {
  id: string;
  pickup_address: string;
  dropoff_address: string;
  status: string;
  estimated_fare: number;
  final_fare: number | null;
  is_paid: boolean;
  vehicle_type: string;
  service_type: string;
  created_at: string | null;
  driver_name: string | null;
}

export interface AdminDriverRow {
  id: number;
  name: string;
  phone: string;
  vehicle_type: string;
  plate_number: string;
  rating: number;
  total_trips: number;
  is_available: boolean;
  is_verified: boolean;
}

export interface AdminTicketRow {
  id: number;
  trip_id: string;
  subject: string;
  message: string;
  priority: string;
  status: string;
  reporter_phone: string;
  created_at: string | null;
}

export interface AdminReportsData {
  period: string;
  total_trips: number;
  completed_trips: number;
  cancelled_trips: number;
  gross_revenue: number;
  platform_commission: number;
  net_to_drivers: number;
  trips_by_status: Record<string, number>;
  mpesa_payments: number;
  cash_payments: number;
}

function adminQuery(): string {
  const phone = getSessionPhone() ?? DEMO_ADMIN_PHONE;
  return `admin_phone=${encodeURIComponent(phone)}`;
}

export function isAdminSession(): boolean {
  return getSessionRole() === 'admin';
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_DASHBOARD}?${adminQuery()}`);
}

export async function fetchAdminDrivers(): Promise<{
  count: number;
  drivers: AdminDriverRow[];
}> {
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_DRIVERS}?${adminQuery()}`);
}

export async function updateAdminDriver(
  driverId: number,
  patch: {is_verified?: boolean; is_available?: boolean},
): Promise<AdminDriverRow> {
  return apiPatch(API_CONFIG.ENDPOINTS.ADMIN_DRIVER(driverId), {
    admin_phone: getSessionPhone() ?? DEMO_ADMIN_PHONE,
    ...patch,
  });
}

export async function fetchAdminTrips(params?: {
  period?: 'today' | 'week' | 'all';
  status?: string;
}): Promise<{count: number; trips: AdminTripRow[]}> {
  const q = new URLSearchParams(adminQuery());
  if (params?.period) {
    q.set('period', params.period);
  }
  if (params?.status) {
    q.set('status', params.status);
  }
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_TRIPS}?${q.toString()}`);
}

export async function fetchAdminSupport(params?: {
  status?: string;
}): Promise<{count: number; tickets: AdminTicketRow[]}> {
  const q = new URLSearchParams(adminQuery());
  if (params?.status) {
    q.set('status', params.status);
  }
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_SUPPORT}?${q.toString()}`);
}

export async function resolveSupportTicket(
  ticketId: number,
): Promise<AdminTicketRow> {
  return apiPatch(API_CONFIG.ENDPOINTS.ADMIN_SUPPORT_TICKET(ticketId), {
    admin_phone: getSessionPhone() ?? DEMO_ADMIN_PHONE,
    status: 'resolved',
  });
}

export async function fetchAdminReports(
  period: 'today' | 'week' = 'week',
): Promise<AdminReportsData> {
  const q = new URLSearchParams(adminQuery());
  q.set('period', period);
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_REPORTS}?${q.toString()}`);
}

export interface KycDocumentRow {
  type: string;
  label: string;
  url: string | null;
  uploaded_at: string | null;
}

export interface PendingDriverApplication {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  vehicle_type: string;
  plate_number: string;
  license_number: string;
  status: 'pending' | 'approved' | 'rejected' | 'more_info';
  liveness_passed: boolean;
  face_match_score: number | null;
  admin_notes: string;
  rejection_reason: string;
  created_at: string | null;
  reviewed_at: string | null;
  document_count: number;
  documents?: KycDocumentRow[];
}

export async function fetchPendingDrivers(): Promise<{
  count: number;
  applications: PendingDriverApplication[];
}> {
  return apiGet(`${API_CONFIG.ENDPOINTS.ADMIN_PENDING_DRIVERS}?${adminQuery()}`);
}

export async function approveDriverApplication(
  applicationId: number,
): Promise<{message: string; application: PendingDriverApplication}> {
  return apiPatch(API_CONFIG.ENDPOINTS.ADMIN_DRIVER_APPROVE(applicationId), {
    admin_phone: getSessionPhone() ?? DEMO_ADMIN_PHONE,
  });
}

export async function rejectDriverApplication(
  applicationId: number,
  reason: string,
): Promise<{message: string; application: PendingDriverApplication}> {
  return apiPatch(API_CONFIG.ENDPOINTS.ADMIN_DRIVER_REJECT(applicationId), {
    admin_phone: getSessionPhone() ?? DEMO_ADMIN_PHONE,
    reason,
  });
}

export async function requestDriverMoreInfo(
  applicationId: number,
  notes: string,
): Promise<{message: string; application: PendingDriverApplication}> {
  return apiPatch(API_CONFIG.ENDPOINTS.ADMIN_DRIVER_MORE_INFO(applicationId), {
    admin_phone: getSessionPhone() ?? DEMO_ADMIN_PHONE,
    notes,
  });
}
