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
