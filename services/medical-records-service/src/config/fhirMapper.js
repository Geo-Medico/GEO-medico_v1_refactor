/**
 * Maps internal medical record objects to FHIR R4 resources.
 *
 * Mapping rules:
 *  lab / lab_result / laboratory  → DiagnosticReport
 *  prescription / medication       → MedicationRequest
 *  imaging / radiology / xray      → ImagingStudy (basic stub)
 *  everything else                 → DocumentReference
 *
 * Returns an array of FHIR resources (there may be more than one, e.g. a
 * DiagnosticReport may also produce Observation children in the future).
 */

const FHIR_SYSTEM = 'https://geomedico.com/record-type';

function safeDate(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  const d = new Date(value);
  return isNaN(d) ? new Date().toISOString().split('T')[0] : d.toISOString().split('T')[0];
}

function recordTypeCategory(recordType = '') {
  const t = recordType.toLowerCase();
  if (['lab', 'lab_result', 'laboratory', 'labs'].includes(t)) return 'lab';
  if (['prescription', 'medication', 'rx'].includes(t)) return 'prescription';
  if (['imaging', 'radiology', 'xray', 'x-ray', 'mri', 'ct'].includes(t)) return 'imaging';
  return 'document';
}

// ── DiagnosticReport (lab results) ─────────────────────────────────────────
function toDiagnosticReport(record) {
  const id = `dr-${record.id}`;
  const observations = [];

  if (record.lab_results) {
    const labs = typeof record.lab_results === 'string'
      ? JSON.parse(record.lab_results)
      : record.lab_results;

    if (Array.isArray(labs)) {
      labs.forEach((item, idx) => {
        observations.push({
          reference: `Observation/obs-${record.id}-${idx}`
        });
      });
    }
  }

  return {
    resourceType: 'DiagnosticReport',
    id,
    meta: {
      tag: [{ system: 'https://geomedico.com/source', code: 'medical-records-service' }]
    },
    status: 'final',
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/v2-0074',
            code: 'LAB',
            display: 'Laboratory'
          }
        ]
      }
    ],
    code: {
      coding: [
        {
          system: FHIR_SYSTEM,
          code: record.record_type,
          display: record.title || record.record_type
        }
      ],
      text: record.title || record.record_type
    },
    subject: { reference: `Patient/${record.patient_id}` },
    performer: record.provider_id ? [{ reference: `Practitioner/${record.provider_id}` }] : undefined,
    effectiveDateTime: safeDate(record.visit_date),
    issued: new Date(record.created_at || Date.now()).toISOString(),
    result: observations.length ? observations : undefined,
    conclusion: record.diagnosis || undefined,
    presentedForm: record.file_url
      ? [
          {
            url: record.file_url,
            contentType: record.file_type || 'application/octet-stream',
            title: record.title
          }
        ]
      : undefined
  };
}

// ── MedicationRequest (prescriptions) ──────────────────────────────────────
function toMedicationRequest(record) {
  return {
    resourceType: 'MedicationRequest',
    id: `medrx-${record.id}`,
    meta: {
      tag: [{ system: 'https://geomedico.com/source', code: 'medical-records-service' }]
    },
    status: 'active',
    intent: 'order',
    medicationCodeableConcept: {
      text: record.title || 'Medication'
    },
    subject: { reference: `Patient/${record.patient_id}` },
    requester: record.provider_id ? { reference: `Practitioner/${record.provider_id}` } : undefined,
    authoredOn: safeDate(record.visit_date || record.created_at),
    note: record.description ? [{ text: record.description }] : undefined,
    reasonCode: record.diagnosis
      ? [{ text: record.diagnosis }]
      : undefined
  };
}

// ── ImagingStudy stub ───────────────────────────────────────────────────────
function toImagingStudy(record) {
  return {
    resourceType: 'ImagingStudy',
    id: `img-${record.id}`,
    meta: {
      tag: [{ system: 'https://geomedico.com/source', code: 'medical-records-service' }]
    },
    status: 'available',
    subject: { reference: `Patient/${record.patient_id}` },
    started: safeDate(record.visit_date || record.created_at),
    description: record.title || record.description || record.record_type,
    numberOfSeries: 1,
    numberOfInstances: 1,
    series: record.file_url
      ? [
          {
            uid: `2.999.${record.id}.1`,
            number: 1,
            modality: {
              system: 'http://dicom.nema.org/resources/ontology/DCM',
              code: 'OT',
              display: 'Other'
            },
            numberOfInstances: 1,
            instance: [
              {
                uid: `2.999.${record.id}.1.1`,
                sopClass: { system: 'urn:ietf:rfc:3986', code: 'urn:oid:1.2.840.10008.5.1.4.1.1.7' },
                number: 1,
                title: record.title
              }
            ]
          }
        ]
      : undefined
  };
}

// ── DocumentReference (general records) ─────────────────────────────────────
function toDocumentReference(record) {
  return {
    resourceType: 'DocumentReference',
    id: `docref-${record.id}`,
    meta: {
      tag: [{ system: 'https://geomedico.com/source', code: 'medical-records-service' }]
    },
    status: 'current',
    docStatus: 'final',
    type: {
      coding: [
        {
          system: FHIR_SYSTEM,
          code: record.record_type,
          display: record.title || record.record_type
        }
      ],
      text: record.title || record.record_type
    },
    category: [
      {
        coding: [
          {
            system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-documentreference-category',
            code: 'clinical-note'
          }
        ]
      }
    ],
    subject: { reference: `Patient/${record.patient_id}` },
    date: new Date(record.created_at || Date.now()).toISOString(),
    author: record.provider_id ? [{ reference: `Practitioner/${record.provider_id}` }] : undefined,
    description: record.description || record.title,
    content: [
      {
        attachment: record.file_url
          ? {
              url: record.file_url,
              contentType: record.file_type || 'application/octet-stream',
              title: record.title,
              creation: safeDate(record.created_at)
            }
          : {
              contentType: 'text/plain',
              data: Buffer.from(
                [record.title, record.description, record.diagnosis]
                  .filter(Boolean)
                  .join('\n')
              ).toString('base64'),
              title: record.title,
              creation: safeDate(record.created_at)
            }
      }
    ],
    context: {
      encounter: record.appointment_id
        ? [{ reference: `Encounter/enc-${record.appointment_id}` }]
        : undefined,
      period: {
        start: safeDate(record.visit_date || record.created_at)
      }
    }
  };
}

// ── Public API ───────────────────────────────────────────────────────────────
/**
 * Maps an internal medical record row to an array of FHIR R4 resources.
 * @param {object} record  Row from the medical_records table
 * @returns {object[]}     Array of FHIR resource objects
 */
function mapRecordToFhir(record) {
  const category = recordTypeCategory(record.record_type);

  switch (category) {
    case 'lab':
      return [toDiagnosticReport(record)];
    case 'prescription':
      return [toMedicationRequest(record)];
    case 'imaging':
      return [toImagingStudy(record)];
    default:
      return [toDocumentReference(record)];
  }
}

module.exports = { mapRecordToFhir, recordTypeCategory };
