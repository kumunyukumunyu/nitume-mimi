/**
 * Malipo — M-Pesa STK Push (simulated) na fedha taslimu.
 */
import {API_CONFIG} from './config';
import {apiPost} from './apiClient';

export type PaymentMethod = 'mpesa' | 'cash';

export interface StkPushResponse {
  payment_id: number;
  trip_id: string;
  checkout_request_id: string;
  merchant_request_id: string;
  transaction_id: string;
  amount: number;
  phone: string;
  status: string;
  customer_message: string;
  response_description: string;
  simulated_delay_seconds: number;
}

export interface PaymentReceipt {
  payment_id: number;
  trip_id: string;
  method: PaymentMethod;
  amount: number;
  status: string;
  reference: string;
  mpesa_receipt: string;
  phone: string;
  completed_at: string | null;
  trip_is_paid: boolean;
}

export async function initiateMpesaStkPush(payload: {
  trip_id: string;
  phone: string;
  amount: number;
}): Promise<StkPushResponse> {
  return apiPost<StkPushResponse>(API_CONFIG.ENDPOINTS.PAYMENTS_MPESA_STK, payload);
}

export async function confirmPayment(payload: {
  payment_id?: number;
  checkout_request_id?: string;
  simulate_success?: boolean;
}): Promise<PaymentReceipt> {
  return apiPost<PaymentReceipt>(API_CONFIG.ENDPOINTS.PAYMENTS_CONFIRM, payload);
}

export async function payWithCash(payload: {
  trip_id: string;
  amount: number;
}): Promise<PaymentReceipt> {
  return apiPost<PaymentReceipt>(API_CONFIG.ENDPOINTS.PAYMENTS_CASH, {
    trip_id: payload.trip_id,
    method: 'cash',
    amount: payload.amount,
  });
}