import api from './client';

export interface PatientProfile {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyPhone?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaVerified?: boolean;
  abhaLinkedAt?: string;
}

export interface AbhaCardStatus {
  hasCard: boolean;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaVerified?: boolean;
  tokenExpiry?: string;
}

/** Fetch the current patient's full profile. GET /api/patients/me */
export const getMyProfile = (): Promise<PatientProfile> =>
  api.get<{ profile: PatientProfile }>('/patients/me').then((r) => r.data.profile);

/** Update the current patient's profile. PUT /api/patients/me */
export const updateMyProfile = (data: Partial<PatientProfile>): Promise<PatientProfile> =>
  api.put<{ profile: PatientProfile; message: string }>('/patients/me', data)
     .then((r) => r.data.profile);

/** Check if a downloadable ABHA card exists. GET /api/abha/card/status */
export const getAbhaCardStatus = (): Promise<AbhaCardStatus> =>
  api.get<AbhaCardStatus>('/abha/card/status').then((r) => r.data);

/** Download ABHA card as base64 PNG data URI. GET /api/abha/card */
export const getAbhaCard = (): Promise<string> =>
  api.get<{ card: string }>('/abha/card').then((r) => r.data.card);
