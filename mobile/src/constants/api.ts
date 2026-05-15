// Base URL for all GeoMedico API calls.
// Change to http://10.0.2.2:3001/api for Android emulator hitting local backend.
export const API_BASE_URL = 'https://geomedico.com/api';

export const ROLES = {
  PATIENT:  'patient',
  DOCTOR:   'doctor',
  HOSPITAL: 'hospital',
  ADMIN:    'admin',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
