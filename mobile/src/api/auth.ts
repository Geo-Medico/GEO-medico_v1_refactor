import api from './client';

export interface LoginResponse {
  mfaRequired?: boolean;
  mfaToken?: string;
  message?: string;
  maskedPhone?: string;
  token?: string;
  user?: User;
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  phone?: string;
  avatar?: string;
  avatarUrl?: string;   // backend sends this key from JWT user response
}

export interface OtpResponse {
  token: string;
  user: User;
}

/**
 * Step 1 — Submit email + password.
 * On success returns { mfaRequired: true, mfaToken, maskedPhone }
 * Backend: POST /api/auth/login
 */
export const loginWithPassword = (
  email: string,
  password: string,
  expectedRole = 'patient'
): Promise<LoginResponse> =>
  api.post<LoginResponse>('/auth/login', { email, password, expectedRole })
     .then((r) => r.data);

/**
 * Step 2 — Verify OTP received by SMS/email.
 * Returns { token, user } on success.
 * Backend: POST /api/auth/verify-otp
 */
export const verifyOtp = (mfaToken: string, otp: string): Promise<OtpResponse> =>
  api.post<OtpResponse>('/auth/verify-otp', { mfaToken, otp })
     .then((r) => r.data);

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  dateOfBirth?: string;   // ISO-8601, e.g. "1990-05-15"
  gender?: string;
  role: 'patient';
}

export interface RegisterResponse {
  message: string;
  userId?: number;
}

/**
 * Register a new patient account.
 * Backend: POST /api/auth/register
 */
export const registerPatient = (payload: RegisterPayload): Promise<RegisterResponse> =>
  api.post<RegisterResponse>('/auth/register', payload)
     .then((r) => r.data);
