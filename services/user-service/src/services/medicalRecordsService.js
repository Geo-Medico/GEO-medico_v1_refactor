const baseUrl = (process.env.MEDICAL_RECORDS_SERVICE_URL || 'http://localhost:3004').replace(/\/$/, '');
const apiBase = `${baseUrl}/api`;

const fallbackProviderId = () => {
  const raw = process.env.PATIENT_PORTAL_PROVIDER_ID;
  if (raw === undefined || raw === null || raw === '') {
    return 1;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    console.warn('[patient-health] Invalid PATIENT_PORTAL_PROVIDER_ID. Defaulting to 1.');
    return 1;
  }
  return parsed;
};

const PATIENT_PORTAL_PROVIDER_ID = fallbackProviderId();
const PROFILE_RECORD_TYPE = process.env.PATIENT_PROFILE_RECORD_TYPE || 'patient_profile';
const PROFILE_RECORD_TITLE = process.env.PATIENT_PROFILE_TITLE || 'Patient Clinical Summary';

const hasFetch = typeof fetch !== 'undefined';
const fetchFn = hasFetch ? fetch : null;

const ensureFetch = async () => {
  if (fetchFn) return fetchFn;
  const { default: polyfill } = await import('node-fetch');
  return polyfill;
};

const safeNumber = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const ensureArrayOfStrings = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry))).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\n|,/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  if (typeof value === 'object') {
    return Object.values(value)
      .map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry)))
      .filter(Boolean);
  }
  return [];
};

const httpRequest = async (path, { method = 'GET', token, body } = {}) => {
  const fetcher = await ensureFetch();
  const url = `${apiBase}${path}`;
  const headers = {};
  if (token) headers.Authorization = token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetcher(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Medical Records service ${method} ${path} failed: ${response.status} ${text}`);
  }
  try {
    return text ? JSON.parse(text) : null;
  } catch (err) {
    console.warn('[patient-health] Failed to parse response JSON:', err.message);
    return null;
  }
};

const buildSummaryText = (sections) => {
  const blocks = [];
  if (sections.chronicConditions?.length) {
    blocks.push(['Chronic Conditions:', ...sections.chronicConditions.map((entry) => `- ${entry}`)].join('\n'));
  }
  if (sections.medications?.length) {
    blocks.push(['Current Medications:', ...sections.medications.map((entry) => `- ${entry}`)].join('\n'));
  }
  if (sections.allergies?.length) {
    blocks.push(['Allergies:', ...sections.allergies.map((entry) => `- ${entry}`)].join('\n'));
  }
  if (!blocks.length) {
    return 'Patient reports no current chronic conditions, medications, or allergies.';
  }
  return blocks.join('\n\n');
};

const latestVitals = async (patientId, token) => {
  const params = new URLSearchParams({ patientId: String(patientId), providerId: String(PATIENT_PORTAL_PROVIDER_ID) });
  try {
    const data = await httpRequest(`/vitals?${params.toString()}`, { token });
    if (!data?.records?.length) return null;
    return data.records[0];
  } catch (err) {
    console.warn('[patient-health] Failed to fetch vitals:', err.message);
    return null;
  }
};

const clinicalSummaryRecord = async (patientId, token) => {
  const params = new URLSearchParams({
    patientId: String(patientId),
    providerId: String(PATIENT_PORTAL_PROVIDER_ID),
    recordType: PROFILE_RECORD_TYPE,
  });
  try {
    const data = await httpRequest(`/records?${params.toString()}`, { token });
    if (!data?.records?.length) return null;
    return data.records[0];
  } catch (err) {
    console.warn('[patient-health] Failed to fetch clinical summary:', err.message);
    return null;
  }
};

const syncVitals = async ({ patientId, heightCm, weightKg, authToken }) => {
  const vitals = {};
  const height = heightCm !== undefined ? heightCm : null;
  const weight = weightKg !== undefined ? weightKg : null;

  if (height !== null && height !== undefined) vitals.height = String(height);
  if (weight !== null && weight !== undefined) vitals.weight = String(weight);

  if (!Object.keys(vitals).length) {
    return null;
  }

  vitals.notes = 'Baseline vitals captured via patient portal';

  await httpRequest('/vitals/sync', {
    method: 'POST',
    token: authToken,
    body: {
      patientId,
      providerId: PATIENT_PORTAL_PROVIDER_ID,
      visitDate: new Date().toISOString().slice(0, 10),
      vitals,
    },
  });
};

const upsertClinicalSummary = async ({ patientId, chronicConditions, medications, allergies, authToken }) => {
  const payload = {
    patientId,
    providerId: PATIENT_PORTAL_PROVIDER_ID,
    recordType: PROFILE_RECORD_TYPE,
    title: PROFILE_RECORD_TITLE,
    description: buildSummaryText({ chronicConditions, medications, allergies }),
    diagnosis: chronicConditions.length ? chronicConditions.join(', ') : null,
    visitDate: new Date().toISOString().slice(0, 10),
    labResults: {
      chronicConditions,
      medications,
      allergies,
      source: 'patient-portal',
      updatedAt: new Date().toISOString(),
    },
    medications,
  };

  const existing = await clinicalSummaryRecord(patientId, authToken);
  if (existing) {
    await httpRequest(`/records/${existing.id}`, {
      method: 'PUT',
      token: authToken,
      body: payload,
    });
  } else {
    await httpRequest('/records', {
      method: 'POST',
      token: authToken,
      body: payload,
    });
  }
};

const hydrateProfile = async (baseProfile, { patientId, authToken }) => {
  if (!baseProfile) return null;
  const merged = { ...baseProfile };

  const [vitalsRecord, clinicalRecord] = await Promise.all([
    latestVitals(patientId, authToken),
    clinicalSummaryRecord(patientId, authToken),
  ]);

  if (vitalsRecord) {
    merged.baselineHeightCm = safeNumber(vitalsRecord.height) || merged.baselineHeightCm || null;
    merged.baselineWeightKg = safeNumber(vitalsRecord.weight) || merged.baselineWeightKg || null;
  }

  if (clinicalRecord) {
    const labResults = clinicalRecord.lab_results || clinicalRecord.labResults || {};
    merged.chronicConditions = ensureArrayOfStrings(labResults.chronicConditions || merged.chronicConditions);
    merged.permanentMedications = ensureArrayOfStrings(labResults.medications || merged.permanentMedications);
    merged.knownAllergies = ensureArrayOfStrings(labResults.allergies || merged.knownAllergies);
  }

  return merged;
};

module.exports = {
  hydrateProfile,
  syncPatientVitals: syncVitals,
  syncClinicalSummary: async ({ patientId, chronicConditions = [], medications = [], allergies = [], authToken }) =>
    upsertClinicalSummary({ patientId, chronicConditions, medications, allergies, authToken }),
  getPatientPortalProviderId: () => PATIENT_PORTAL_PROVIDER_ID,
};
