import api from './client';

// ── Dashboard stats ───────────────────────────────────────────────────────────
export interface AshaDashboardStats {
  totalPatients:  number;
  totalVisits:    number;
  pendingReferrals: number;
  completedVisits: number;
}

export const getAshaDashboard = (_userId: string): Promise<AshaDashboardStats> =>
  api.get<AshaDashboardStats>('/asha/users/stats').then((r) => r.data);

// ── Patients ──────────────────────────────────────────────────────────────────
export interface AshaPatient {
  id:                string;
  name:              string;
  age:               number;
  gender:            string;
  phone?:            string;
  village:           string;
  status:            string;
  registration_date: string;
  last_visit_date?:  string;
  next_visit_date?:  string;
}

export const getAshaPatients = (ashaUserId: string): Promise<AshaPatient[]> =>
  api.get<{ patients: AshaPatient[] }>(`/asha/patients?ashaUserId=${ashaUserId}`)
     .then((r) => r.data?.patients ?? []);

// ── Home visits ───────────────────────────────────────────────────────────────
export interface AshaVisit {
  id:          string;
  patient_id:  string;
  patient_name?: string;
  visit_date:  string;
  visit_type:  string;
  notes?:      string;
  status:      string;
}

export const getAshaVisits = (ashaUserId: string): Promise<AshaVisit[]> =>
  api.get<{ visits: AshaVisit[] }>(`/asha/home-visits?ashaUserId=${ashaUserId}`)
     .then((r) => r.data?.visits ?? []);

// ── Profile ───────────────────────────────────────────────────────────────────
export interface AshaProfile {
  id:           string;
  name:         string;
  email:        string;
  phone?:       string;
  avatar?:      string;
  district?:    string;
  state?:       string;
  designation?: string;
  role:         string;
  village?:     string;
  block?:       string;
  ashaDiaryId?: string;
  abhaId?:      string;
  joinDate?:    string;
  status?:      string;
  population?:  number;
  training?: {
    completed:     boolean;
    phase:         number;
    completedDate: string | null;
  } | null;
}

export const getAshaProfile = (userId: string): Promise<AshaProfile> =>
  api.get<AshaProfile>(`/asha/users/${userId}`).then((r) => r.data);

export interface UpdateProfileInput {
  name?:       string;
  phone?:      string;
  village?:    string;
  block?:      string;
  district?:   string;
  state?:      string;
  population?: number;
  avatar?:     string; // base64 data URI or URL
}

export const updateAshaProfile = (userId: string, data: UpdateProfileInput): Promise<AshaProfile> =>
  api.patch<AshaProfile>(`/asha/users/${userId}`, data).then((r) => r.data);

// ── Admin: Users list ─────────────────────────────────────────────────────────
export interface AshaUser {
  id:           string;
  role:         string;
  name:         string;
  email:        string;
  phone?:       string;
  avatar?:      string;
  district?:    string;
  state?:       string;
  designation?: string;
  isActive?:    boolean;
  ashaDiaryId?: string;
  village?:     string;
  block?:       string;
  population?:  number;
  joinDate?:    string;
  status?:      string;
  training?: { completed: boolean; phase: number; completedDate: string | null } | null;
  stats?: { patientsRegistered: number; homeVisits: number; referrals: number; emergencies: number };
}

export const getAshaUsers = (): Promise<AshaUser[]> =>
  api.get<AshaUser[]>('/asha/users?role=asha').then((r) => r.data);

// ── Admin: Referrals ──────────────────────────────────────────────────────────
export interface AshaReferral {
  id:           string;
  patientName:  string;
  ashaDidiName: string;
  symptoms:     string;
  urgency:      string;
  destination:  string;
  status:       string;
  createdAt:    string;
}

export const getAshaReferrals = (): Promise<AshaReferral[]> =>
  api.get<AshaReferral[]>('/asha/referrals').then((r) => r.data);

// ── Admin: Incentives ─────────────────────────────────────────────────────────
export interface IncentiveRecord {
  id:               string;
  ashaDidiId:       string;
  ashaDidiName?:    string;
  ashaDidiVillage?: string;
  ashaDidiAvatar?:  string;
  month:            number;
  year:             number;
  totalAmount:      number;
  taskCount?:       number;
  status:           'PENDING' | 'PAID' | 'REJECTED';
  paidAt?:          string;
}

export const getAshaIncentives = (): Promise<IncentiveRecord[]> =>
  api.get<IncentiveRecord[]>('/asha/incentives').then((r) => r.data);

export const approveIncentive = (id: string): Promise<void> =>
  api.patch(`/asha/incentives/${id}/approve`).then(() => undefined);

// ── Admin: Add new ASHA worker ────────────────────────────────────────────────
export interface AddAshaInput {
  name:        string;
  email:       string;
  phone?:      string;
  password:    string;
  ashaDiaryId?: string;
  population?: number;
  village?:    string;
  block?:      string;
  district?:   string;
  state?:      string;
}

export const addAshaWorker = (data: AddAshaInput): Promise<AshaUser> =>
  api.post<AshaUser>('/asha/users', data).then((r) => r.data);
