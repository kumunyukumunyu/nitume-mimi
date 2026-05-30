/**
 * Mipangilio ya API — Django backend (Phase 2 integration).
 */
import {Platform} from 'react-native';

const DEV_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL = `http://${DEV_HOST}:8000/api/v1`;

/** Simu ya dereva wa majaribio (Kapela — bajaji) */
export const DEMO_DRIVER_PHONE = '255712000001';

/** Simu ya msimamizi wa majaribio */
export const DEMO_ADMIN_PHONE = '255700000099';

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  TIMEOUT_MS: 15000,
  HEALTH_TIMEOUT_MS: 4000,
  /** OTP ya majaribio — inalingana na backend Django */
  DEMO_OTP: '123456',
  ENDPOINTS: {
    AUTH_LOGIN: '/auth/login/',
    AUTH_REGISTER: '/auth/register/',
    TRIPS: '/trips/',
    TRIPS_REQUEST: '/trips/request/',
    TRIPS_ESTIMATE: '/trips/estimate/',
    TRIP_CONFIRM: (id: string) => `/trips/${id}/confirm/`,
    TRIP_CANCEL: (id: string) => `/trips/${id}/cancel/`,
    TRIP_ACCEPT: (id: string) => `/trips/${id}/accept/`,
    TRIP_REJECT: (id: string) => `/trips/${id}/reject/`,
    TRIP_DRIVER_STATUS: (id: string) => `/trips/${id}/driver-status/`,
    TRIP_LOCATION: (id: string) => `/trips/${id}/location/`,
    TRIP_DETAIL: (id: string) => `/trips/${id}/`,
    PAYMENTS: '/payments/',
    PAYMENTS_MPESA_STK: '/payments/mpesa/stkpush/',
    PAYMENTS_CONFIRM: '/payments/confirm/',
    PAYMENTS_CASH: '/payments/cash/',
    EMERGENCY: '/emergency/',
    DRIVERS: '/drivers/',
    DRIVERS_NEARBY: '/drivers/nearby/',
    DRIVERS_REQUESTS: '/drivers/requests/',
    DRIVERS_ME: '/drivers/me/',
    DRIVERS_EARNINGS: '/drivers/earnings/',
    ADMIN_DASHBOARD: '/admin/dashboard/',
    ADMIN_DRIVERS: '/admin/drivers/',
    ADMIN_DRIVER: (id: number) => `/admin/drivers/${id}/`,
    ADMIN_TRIPS: '/admin/trips/',
    ADMIN_SUPPORT: '/admin/support/',
    ADMIN_SUPPORT_TICKET: (id: number) => `/admin/support/${id}/`,
    ADMIN_REPORTS: '/admin/reports/',
    DRIVERS_REGISTER: '/drivers/register/',
    DRIVERS_REGISTER_SEND_OTP: '/drivers/register/send-otp/',
    DRIVERS_REGISTER_VERIFY_OTP: '/drivers/register/verify-otp/',
    DRIVERS_APPLICATION_STATUS: '/drivers/application/status/',
    ADMIN_PENDING_DRIVERS: '/admin/pending-drivers/',
    ADMIN_DRIVER_APPROVE: (id: number) => `/admin/drivers/${id}/approve/`,
    ADMIN_DRIVER_REJECT: (id: number) => `/admin/drivers/${id}/reject/`,
    ADMIN_DRIVER_MORE_INFO: (id: number) => `/admin/drivers/${id}/more-info/`,
  },
} as const;
