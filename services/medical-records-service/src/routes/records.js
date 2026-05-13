const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const MedicalRecordModel = require('../models/MedicalRecord');
const { uploadFile, deleteFile } = require('../config/storage');
const { publishEvent } = require('../config/pubsub');
const { mapRecordToFhir } = require('../config/fhirMapper');
const { fhirRequest } = require('../../../shared/fhirClient');
const { logAudit } = require('../middleware/auditLog');
const { checkConsent } = require('../middleware/consentGuard');

const FHIR_SYNC_URL = process.env.FHIR_SYNC_URL || 'http://localhost:3011';

/**
 * Push a medical record to:
 *  1. GCP Cloud Healthcare FHIR store (if FHIR_BASE_URL is set)
 *  2. fhir-sync-worker local mirror via POST /ingest/fhir
 * Both are best-effort and never block the HTTP response.
 */
async function pushToFhir(record) {
  const resources = mapRecordToFhir(record);
  for (const resource of resources) {
    // 1. Push to GCP FHIR store
    if (process.env.FHIR_BASE_URL) {
      fhirRequest({
        method: 'PUT',
        resourcePath: `${resource.resourceType}/${resource.id}`,
        body: resource,
      }).catch((err) =>
        console.warn(`[fhir] GCP PUT ${resource.resourceType}/${resource.id} failed:`, err.message)
      );
    }

    // 2. Mirror to local fhir_resources table via fhir-sync-worker
    fetch(`${FHIR_SYNC_URL}/ingest/fhir`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource }),
    }).catch((err) =>
      console.warn(`[fhir] sync-worker mirror ${resource.resourceType}/${resource.id} failed:`, err.message)
    );
  }
}

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Multer wipes req.body for non-multipart requests; only run it when a file upload
// is actually happening so JSON submissions (the common path) keep their payload.
const maybeUploadSingle = (req, res, next) => {
  const type = req.headers['content-type'] || '';
  if (type.includes('multipart/form-data')) {
    return upload.single('file')(req, res, next);
  }
  return next();
};
const CONSENT_SERVICE_URL = process.env.CONSENT_SERVICE_URL || 'http://localhost:3005/api/consents';

const getActiveConsent = async (patientId, providerId) => {
  try {
    const url = `${CONSENT_SERVICE_URL}`;
    const params = new URLSearchParams({
      patientId: String(patientId),
      providerId: String(providerId),
      status: 'active',
      consentType: 'records_view',
    });
    const res = await fetch(`${url}?${params.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    const list = data.consents || [];
    const now = Date.now();
    const active = list.find((c) => !c.expires_at || new Date(c.expires_at).getTime() > now);
    return active || null;
  } catch (err) {
    console.warn('Consent check failed', err.message);
    return null;
  }
};

// Get all records
router.get('/', async (req, res, next) => {
  try {
    const { patientId, providerId, appointmentId, recordType, dateFrom, dateTo, includeConsented } = req.query;

    const requestingDoctorId = req.user?.providerId || req.user?.userId;
    const requestingRole     = req.user?.role;

    const baseFilters = {
      appointmentId: appointmentId ? parseInt(appointmentId) : undefined,
      patientId: patientId ? parseInt(patientId) : undefined,
      providerId: providerId ? parseInt(providerId) : undefined,
      recordType,
      dateFrom,
      dateTo,
    };

    let records = await MedicalRecordModel.list(baseFilters);

    // ── Hospital isolation: filter out records from other hospitals unless consent exists ──
    // Patients, admins and geo-admin see all their own records.
    // Doctors/providers only see records they created, OR records covered by active consent.
    const isDoctorRole = requestingRole && ['doctor', 'provider', 'lab', 'nurse'].includes(requestingRole);
    if (isDoctorRole && baseFilters.patientId && requestingDoctorId) {
      const consent = await getActiveConsent(baseFilters.patientId, requestingDoctorId);
      records = records.filter((r) => {
        // Doctor's own records — always visible
        if (String(r.doctor_id) === String(requestingDoctorId)) return true;
        // Cross-doctor/hospital access only if active consent exists
        return !!consent;
      });
    }

    const tryConsent = includeConsented === 'true' && baseFilters.patientId && baseFilters.providerId;
    if (tryConsent) {
      const consent = await getActiveConsent(baseFilters.patientId, baseFilters.providerId);
      if (consent) {
        const scope = consent.data_scope || {};
        const visitsLimit = Number(scope.visitsCount);
        const consentedRecords = await MedicalRecordModel.list({
          appointmentId: baseFilters.appointmentId,
          patientId: baseFilters.patientId,
          recordType,
          dateFrom,
          dateTo,
        });
        const shouldLimit = Number.isFinite(visitsLimit) && visitsLimit > 0;
        records = shouldLimit ? consentedRecords.slice(0, visitsLimit) : consentedRecords;
      }
    }

    res.json({ records, count: records.length });
  } catch (error) {
    next(error);
  }
});
      body('appointmentId').optional().isInt(),

// Get record by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = await MedicalRecordModel.findById(id);

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // ABDM M1: enforce consent for cross-provider PHI access
    const denial = await checkConsent(req, record.patient_id, record.doctor_id);
    if (denial) return res.status(denial.status).json(denial.body);

    // Audit PHI access
    await logAudit(req, 'VIEW_RECORD', 'medical_record', record.id, record.patient_id);

    // Log access for analytics
    await publishEvent('data-access-logs', {
      type: 'RECORD_ACCESSED',
      recordId: record.id,
      patientId: record.patient_id,
      userId: req.user?.userId,
      timestamp: new Date().toISOString(),
    });

    res.json({ record });
  } catch (error) {
    next(error);
  }
});

// Create record
router.post(
  '/',
  maybeUploadSingle,
  [
    body('patientId').isInt(),
    body('doctorId').isInt(),
    body('providerId').optional({ nullable: true }).isInt(),
    body('recordType').notEmpty(),
    body('title').trim().notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let fileUrl = null;
      let fileType = null;

      if (req.file) {
        fileUrl = await uploadFile(req.file, req.body.patientId);
        fileType = req.file.mimetype;
      }

      let parsedLabResults = null;
      if (req.body.labResults) {
        try {
          parsedLabResults = typeof req.body.labResults === 'string'
            ? JSON.parse(req.body.labResults)
            : req.body.labResults;
        } catch (_) {
          // ignore parse errors — plain text is not valid JSONB
        }
      }

      const recordData = {
        ...req.body,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        medications: null,
        labResults: parsedLabResults,
        fileUrl,
        fileType,
      };

      const record = await MedicalRecordModel.create(recordData);

      // Push to FHIR store (async, best-effort — does not block response)
      pushToFhir(record);

      await logAudit(req, 'CREATE_RECORD', 'medical_record', record.id, record.patient_id);
      await publishEvent('data-access-logs', {
        type: 'RECORD_CREATED',
        recordId: record.id,
        patientId: record.patient_id,
        providerId: record.provider_id,
        recordType: record.record_type,
        fhirResourceId: `${mapRecordToFhir(record)[0]?.resourceType}-${record.id}`,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Medical record created successfully',
        record,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update record
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = await MedicalRecordModel.update(id, req.body);

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Sync updated record to FHIR store (async, best-effort)
    pushToFhir(record);

    await logAudit(req, 'UPDATE_RECORD', 'medical_record', record.id, record.patient_id);
    res.json({ message: 'Record updated successfully', record });
  } catch (error) {
    next(error);
  }
});

// Delete record
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = await MedicalRecordModel.delete(id);

    if (record && record.file_url) {
      await deleteFile(record.file_url);
    }

    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
