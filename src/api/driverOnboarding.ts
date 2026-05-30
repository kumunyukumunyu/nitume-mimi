/**
 * Driver KYC onboarding API.
 */
import {API_CONFIG} from './config';
import {apiGet, apiPost, apiPostForm} from './apiClient';

export type KycDocumentType =
  | 'selfie'
  | 'nida_front'
  | 'nida_back'
  | 'driving_license'
  | 'vehicle_photo'
  | 'vehicle_insurance'
  | 'latra_permit';

export interface UploadedFile {
  uri: string;
  type?: string;
  name?: string;
}

export interface DriverRegistrationPayload {
  full_name: string;
  phone: string;
  email: string;
  vehicle_type: 'pikipiki' | 'bajaji' | 'gari';
  plate_number: string;
  license_number: string;
  liveness_passed: boolean;
  otp: string;
  documents: Record<KycDocumentType, UploadedFile>;
}

export interface DriverRegistrationResponse {
  id: number;
  status: string;
  face_match_score: number;
  message: string;
}

export interface DriverApplicationStatusResponse {
  id?: number;
  status: 'none' | 'pending' | 'approved' | 'rejected' | 'more_info';
  full_name?: string;
  phone?: string;
  email?: string;
  face_match_score?: number | null;
  admin_notes?: string;
  rejection_reason?: string;
  is_verified?: boolean;
  message?: string;
}

function appendFile(form: FormData, key: string, file: UploadedFile) {
  form.append(key, {
    uri: file.uri,
    type: file.type ?? 'image/jpeg',
    name: file.name ?? `${key}.jpg`,
  } as unknown as Blob);
}

export async function sendDriverRegistrationOtp(
  phone: string,
): Promise<{message: string; phone: string}> {
  return apiPost(API_CONFIG.ENDPOINTS.DRIVERS_REGISTER_SEND_OTP, {phone});
}

export async function verifyDriverRegistrationOtp(
  phone: string,
  otp: string,
): Promise<{verified: boolean; message: string}> {
  return apiPost(API_CONFIG.ENDPOINTS.DRIVERS_REGISTER_VERIFY_OTP, {phone, otp});
}

export async function submitDriverRegistration(
  payload: DriverRegistrationPayload,
): Promise<DriverRegistrationResponse> {
  const form = new FormData();
  form.append('full_name', payload.full_name);
  form.append('phone', payload.phone);
  form.append('email', payload.email);
  form.append('vehicle_type', payload.vehicle_type);
  form.append('plate_number', payload.plate_number);
  form.append('license_number', payload.license_number);
  form.append('liveness_passed', payload.liveness_passed ? 'true' : 'false');
  form.append('otp', payload.otp);

  Object.entries(payload.documents).forEach(([key, file]) => {
    appendFile(form, key, file);
  });

  return apiPostForm<DriverRegistrationResponse>(
    API_CONFIG.ENDPOINTS.DRIVERS_REGISTER,
    form,
    {timeout: 60000},
  );
}

export async function fetchDriverApplicationStatus(
  phone: string,
): Promise<DriverApplicationStatusResponse> {
  const q = new URLSearchParams({phone});
  return apiGet(
    `${API_CONFIG.ENDPOINTS.DRIVERS_APPLICATION_STATUS}?${q.toString()}`,
  );
}
