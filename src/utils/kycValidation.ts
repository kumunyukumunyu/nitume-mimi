/**
 * KYC field & document validation helpers.
 */
import type {UploadedFile} from '../api/driverOnboarding';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^255\d{9}$|^0\d{9}$/;

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `255${digits.slice(1)}`;
  }
  if (digits.startsWith('255') && digits.length === 12) {
    return digits;
  }
  return digits;
}

export function validateFullName(name: string): string | null {
  if (name.trim().length < 3) {
    return 'Jina kamili lazima liwe na angalau herufi 3.';
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  const normalized = normalizePhone(phone);
  if (!PHONE_RE.test(normalized) && normalized.length < 9) {
    return 'Weka nambari sahihi (mf. 2557XXXXXXXX).';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!email.trim()) {
    return 'Barua pepe inahitajika.';
  }
  if (!EMAIL_RE.test(email.trim())) {
    return 'Barua pepe si sahihi.';
  }
  return null;
}

export function validatePlate(plate: string): string | null {
  if (plate.trim().length < 4) {
    return 'Nambari ya gari inahitajika.';
  }
  return null;
}

export function validateLicense(license: string): string | null {
  if (license.trim().length < 4) {
    return 'Nambari ya leseni inahitajika.';
  }
  return null;
}

const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function validateUploadedFile(file: UploadedFile): string | null {
  if (!file.uri) {
    return 'Picha haijachaguliwa.';
  }
  const type = (file.type ?? 'image/jpeg').toLowerCase();
  if (!ALLOWED_MIME.some(m => type.includes(m.replace('image/', '')))) {
    return 'Tumia picha JPG au PNG tu.';
  }
  return null;
}

export function getRegistrationStep1Errors(fields: {
  fullName: string;
  phone: string;
  email: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameErr = validateFullName(fields.fullName);
  if (nameErr) {
    errors.fullName = nameErr;
  }
  const phoneErr = validatePhone(fields.phone);
  if (phoneErr) {
    errors.phone = phoneErr;
  }
  const emailErr = validateEmail(fields.email);
  if (emailErr) {
    errors.email = emailErr;
  }
  return errors;
}

export function getRegistrationStep2Errors(fields: {
  plateNumber: string;
  licenseNumber: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const plateErr = validatePlate(fields.plateNumber);
  if (plateErr) {
    errors.plateNumber = plateErr;
  }
  const licenseErr = validateLicense(fields.licenseNumber);
  if (licenseErr) {
    errors.licenseNumber = licenseErr;
  }
  return errors;
}

/** @deprecated use getRegistrationStep1Errors + getRegistrationStep2Errors */
export function getRegistrationStep1ErrorsLegacy(fields: {
  fullName: string;
  phone: string;
  email: string;
  plateNumber: string;
  licenseNumber: string;
}): Record<string, string> {
  return {
    ...getRegistrationStep1Errors(fields),
    ...getRegistrationStep2Errors(fields),
  };
}
