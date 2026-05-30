/**
 * Dharura — taarifa za usalama.
 */
import {API_CONFIG} from './config';
import {apiPost} from './apiClient';

export interface EmergencyPayload {
  trip_id?: string;
  latitude?: number;
  longitude?: number;
}

export async function sendEmergencyAlert(payload: EmergencyPayload) {
  return apiPost(API_CONFIG.ENDPOINTS.EMERGENCY, payload);
}
