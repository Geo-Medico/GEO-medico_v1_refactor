import api from './client';

export interface DoctorProfile {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  specialization?: string;
  experience?: number | string;
  qualification?: string;
  registrationNumber?: string;
  about?: string;
  clinicAddress?: string;
  department?: string;
  avatar?: string;
  avatarUrl?: string;
}

/** GET /api/doctors/me */
export const getDoctorProfile = (): Promise<DoctorProfile> =>
  api.get<{ profile: DoctorProfile }>('/doctors/me').then((r) => {
    const p = r.data.profile as any;
    return { ...p, id: p.userId ?? p.id };
  });

/** PUT /api/doctors/me */
export const updateDoctorProfile = (data: Partial<DoctorProfile>): Promise<DoctorProfile> =>
  api.put<{ profile: DoctorProfile; message: string }>('/doctors/me', data).then((r) => r.data.profile);
