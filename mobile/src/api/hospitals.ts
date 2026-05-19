import api from './client';

export interface HospitalProfile {
  id: number;
  userId: number;
  hospitalName?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  website?: string;
  registrationNumber?: string;
  type?: string;
  about?: string;
  facilities?: string;
  avatar?: string;
  avatarUrl?: string;
}

/** GET /api/hospitals/me */
export const getHospitalProfile = (): Promise<HospitalProfile> =>
  api.get<{ profile: HospitalProfile }>('/hospitals/me').then((r) => {
    const p = r.data.profile as any;
    return { ...p, id: p.userId ?? p.id };
  });

/** PUT /api/hospitals/me */
export const updateHospitalProfile = (data: Partial<HospitalProfile>): Promise<HospitalProfile> =>
  api.put<{ profile: HospitalProfile; message: string }>('/hospitals/me', data).then((r) => r.data.profile);
