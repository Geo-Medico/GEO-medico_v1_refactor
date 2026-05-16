import api from './client';

export interface PatientProfile {
  id: number;        // aliased from userId at runtime
  userId: number;
  patientId?: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaVerified?: boolean;
  abhaLinkedAt?: string;
  avatar?: string;
  avatarUrl?: string;
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  };
  chronicConditions?: string[];
  permanentMedications?: string[];
  knownAllergies?: string[];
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
  api.get<{ profile: PatientProfile }>('/patients/me').then((r) => {
    const p = r.data.profile as any;
    // API returns userId (numeric user id) but not id — alias so callers can use profile.id
    return { ...p, id: p.userId ?? p.id };
  });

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

/** Fetch the patient's QR card token for scan-to-login. GET /api/patients/me/card-token */
export const getMyCardToken = (): Promise<string | null> =>
  api.get<{ cardToken: string }>('/patients/me/card-token')
     .then((r) => r.data.cardToken)
     .catch(() => null);

// ── ABHA Aadhaar OTP Linking ───────────────────────────────────────────────

/** Step 1: Send OTP to Aadhaar-linked mobile. POST /api/abha/aadhaar/init */
export const initiateAadhaarOtp = (aadhaar: string): Promise<{ txnId: string; message: string }> =>
  api.post('/abha/aadhaar/init', { aadhaar }).then((r) => r.data);

/** Step 2: Verify OTP and create/link ABHA account. POST /api/abha/aadhaar/verify */
export const verifyAadhaarOtp = (
  txnId: string,
  otp: string,
): Promise<{ abhaNumber: string; abhaAddress: string; message: string }> =>
  api.post('/abha/aadhaar/verify', { txnId, otp }).then((r) => r.data);

// ── Appointments ──────────────────────────────────────────────────────────

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  | 'served' | 'scheduled' | 'no-show' | 'proposed';

export interface Appointment {
  id: number;
  appointment_ref?: string;  // e.g. "APMT35692 89724"
  appointment_date: string;
  status: AppointmentStatus;
  type?: string;
  reason?: string;
  notes?: string;
  doctor_name?: string;      // flat joined string e.g. "Dr. Name (Dept)"
  hospital_name?: string;    // flat joined string
  department_name?: string;
  patient_id?: number;
  doctor_id?: number;
  booking_type?: string;     // e.g. "Individual/Clinical"
}

/** GET /api/appointments?patientId=<id>&role=patient */
export const getMyAppointments = (patientId?: number): Promise<Appointment[]> => {
  const params = new URLSearchParams({ role: 'patient' });
  if (patientId) params.set('patientId', String(patientId));
  return api.get<{ appointments: Appointment[] }>(`/appointments?${params}`)
     .then((r) => (r.data.appointments ?? []));
};

// ── Prescriptions ─────────────────────────────────────────────────────────

export interface Prescription {
  id: number;
  patient_id?: number;
  doctor_id?: number;
  appointment_id?: number;
  visit_date?: string;
  prescription_text?: string;
  ai_symptoms?: string;
  ai_history?: string;
  ai_meds?: string;
  created_at: string;
}

/** GET /api/prescriptions?patientId=<id> */
export const getMyPrescriptions = (patientId?: number): Promise<Prescription[]> => {
  const params = patientId ? `?patientId=${patientId}` : '';
  return api.get<{ records: Prescription[] }>(`/prescriptions${params}`)
     .then((r) => r.data.records ?? []);
};

// ── Vitals ────────────────────────────────────────────────────────────────

export interface Vital {
  id: number;
  patient_id?: number;
  visit_date?: string;
  bp?: string;       // e.g. "120/80 mmHg"
  hr?: string;       // bpm
  spo2?: string;     // %
  temp?: string;     // °C
  weight?: string;   // kg
  height?: string;   // cm
  glucose?: string;  // mg/dL
  notes?: string;
  created_at?: string;
}

/** GET /api/vitals — tries both userId and patientId to maximise hits */
export const getMyVitals = async (userId?: number, patientId?: number): Promise<Vital[]> => {
  const ids = [...new Set([userId, patientId].filter(Boolean) as number[])];
  if (!ids.length) return [];
  const results = await Promise.all(
    ids.map(id =>
      api.get<{ records: Vital[] }>(`/vitals?patientId=${id}`)
        .then(r => r.data.records ?? [])
        .catch(() => [] as Vital[])
    )
  );
  // Merge, de-duplicate by id
  const seen = new Set<number>();
  return results.flat().filter(v => { if (seen.has(v.id)) return false; seen.add(v.id); return true; });
};

// ── Labs ──────────────────────────────────────────────────────────────────

export interface Lab {
  id: number;
  name: string;       // e.g. "Blood Glucose (Fasting)"
  result?: string;    // result text
  result_value?: number;
  units?: string;
  normal_range?: string;
  status?: string;
  visit_date?: string;
  created_at?: string;
}

/** GET /api/labs?patientId=<id> */
export const getMyLabs = async (userId?: number, patientId?: number): Promise<Lab[]> => {
  const ids = [...new Set([userId, patientId].filter(Boolean) as number[])];
  if (!ids.length) return [];
  const results = await Promise.all(
    ids.map(id =>
      api.get<{ records: Lab[] }>(`/labs?patientId=${id}`)
        .then(r => r.data.records ?? [])
        .catch(() => [] as Lab[])
    )
  );
  const seen = new Set<number>();
  return results.flat().filter(l => { if (seen.has(l.id)) return false; seen.add(l.id); return true; });
};

// ── Medical Records ───────────────────────────────────────────────────────

export interface MedicalRecord {
  id: number;
  patient_id?: number;
  doctor_id?: number;
  record_type: string;
  title: string;
  description?: string;
  diagnosis?: string;
  visit_date?: string;
  file_url?: string;
  file_type?: string;
  lab_results?: any;   // JSONB: string[] | {name,result,value,unit}[]
  created_at: string;
}

/** GET /api/medical-records?patientId=<id> */
export const getMyMedicalRecords = (patientId?: number): Promise<MedicalRecord[]> => {
  const params = patientId ? `?patientId=${patientId}` : '';
  return api.get<{ records: MedicalRecord[] }>(`/medical-records${params}`)
     .then((r) => r.data.records ?? []);
};
