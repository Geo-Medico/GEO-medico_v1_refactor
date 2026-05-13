/**
 * ABDM M1 Consent Guard
 * Enforces that PHI access by provider roles requires active patient consent.
 * Admins, superadmins, and patients viewing their own data bypass the check.
 */

const CONSENT_SERVICE_URL = process.env.CONSENT_SERVICE_URL || 'http://consent-service:3005/api/consents';

// Roles that can access any PHI without consent (platform admins)
const BYPASS_ROLES = new Set(['admin', 'superadmin', 'geo_admin', 'staff']);

// Provider roles that must have consent for cross-doctor PHI access
const PROVIDER_ROLES = new Set(['doctor', 'provider', 'nurse', 'lab', 'lab_admin']);

/**
 * Fetch an active consent record for a patient-provider pair.
 * Returns the consent row or null.
 */
async function getActiveConsent(patientId, providerId) {
  try {
    const params = new URLSearchParams({
      patientId: String(patientId),
      providerId: String(providerId),
      status: 'active',
      consentType: 'records_view',
    });
    const res = await fetch(`${CONSENT_SERVICE_URL}?${params.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    const list = data.consents || [];
    const now = Date.now();
    return list.find((c) => !c.expires_at || new Date(c.expires_at).getTime() > now) || null;
  } catch {
    return null;
  }
}

/**
 * Check whether the requesting user may access PHI for the given patient.
 *
 * @param {Request}   req                - Express request (req.user populated by authMiddleware)
 * @param {number}    patientId          - Patient whose data is being accessed
 * @param {number}    [creatingProviderId] - Provider who originally created the record (null = unknown)
 * @returns {object|null} null = allowed; { status, body } = denied
 */
async function checkConsent(req, patientId, creatingProviderId = null) {
  const role = req.user?.role;
  const requesterId = req.user?.providerId || req.user?.userId;

  // Platform admins always have access
  if (BYPASS_ROLES.has(role)) return null;

  // Patients can see their own data
  if (role === 'patient') return null;

  // Hospital role can see their own hospital's data
  if (role === 'hospital') return null;

  // Provider viewing a record they created — always allowed
  if (creatingProviderId && String(requesterId) === String(creatingProviderId)) return null;

  // Provider roles require active consent for cross-doctor access
  if (PROVIDER_ROLES.has(role)) {
    const consent = await getActiveConsent(patientId, requesterId);
    if (consent) return null;

    return {
      status: 403,
      body: {
        error: 'Consent required to access this patient\'s records',
        needsConsent: true,
        patientId,
        providerId: requesterId,
      },
    };
  }

  // Unknown role — deny by default
  return {
    status: 403,
    body: { error: 'Access denied' },
  };
}

/**
 * Filter a list of PHI records for a provider role:
 * - Own records (matching providerId field) are always included
 * - Other providers' records are only included if active consent exists
 * Returns the filtered array.
 */
async function filterByConsent(req, records, patientId, providerIdField = 'provider_id') {
  const role = req.user?.role;
  const requesterId = req.user?.providerId || req.user?.userId;

  if (BYPASS_ROLES.has(role) || role === 'patient' || role === 'hospital') return records;
  if (!PROVIDER_ROLES.has(role) || !patientId || !requesterId) return records;

  const consent = await getActiveConsent(patientId, requesterId);
  return records.filter((r) => {
    const creatorId = r[providerIdField] ?? r.doctor_id ?? r.provider_id;
    if (String(creatorId) === String(requesterId)) return true;
    return !!consent;
  });
}

module.exports = { checkConsent, filterByConsent, getActiveConsent };
