const crypto = require('crypto');

function parseSegments(rawMessage) {
  return rawMessage
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split('|'));
}

function toMap(segments) {
  return segments.reduce((acc, segment) => {
    const key = segment[0];
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(segment);
    return acc;
  }, {});
}

function normalizeGender(code) {
  if (!code) return 'unknown';
  const value = code.toUpperCase();
  if (value === 'M') return 'male';
  if (value === 'F') return 'female';
  if (value === 'O') return 'other';
  return 'unknown';
}

function formatHl7Date(dateString) {
  if (!dateString) return undefined;
  if (dateString.length >= 8) {
    return `${dateString.slice(0, 4)}-${dateString.slice(4, 6)}-${dateString.slice(6, 8)}`;
  }
  return undefined;
}

function pickPatientId(pidSegment) {
  const identifier = pidSegment?.[3];
  if (identifier && identifier.trim().length > 0) {
    return identifier.split('^')[0];
  }
  return `hl7-${crypto.randomUUID()}`;
}

function buildAddress(pidSegment) {
  const addressField = pidSegment?.[11];
  if (!addressField) return undefined;
  const components = addressField.split('^');
  return {
    line: [components[0]].filter(Boolean),
    city: components[2],
    state: components[3],
    postalCode: components[4],
    country: components[5]
  };
}

function buildPatient(pidSegment) {
  if (!pidSegment) {
    throw new Error('PID segment missing; cannot create Patient resource');
  }

  const patientId = pickPatientId(pidSegment);
  const nameField = pidSegment[5] || '';
  const [family, given] = nameField.split('^');

  const patient = {
    resourceType: 'Patient',
    id: patientId,
    identifier: [
      {
        system: 'urn:hl7-org:id',
        value: patientId
      }
    ],
    name: [
      {
        family: family || undefined,
        given: given ? [given] : undefined
      }
    ],
    gender: normalizeGender(pidSegment[8]),
    birthDate: formatHl7Date(pidSegment[7]),
    address: buildAddress(pidSegment) ? [buildAddress(pidSegment)] : undefined
  };

  return {
    resourceType: 'Patient',
    id: patientId,
    body: JSON.parse(JSON.stringify(patient))
  };
}

function buildEncounter(pidSegment, pv1Segment, patientId) {
  if (!pv1Segment) return undefined;
  const classCode = pv1Segment[2] || 'AMB';
  const encounterId = `enc-${patientId}`;
  const providerField = pv1Segment[7] || '';
  const [providerId] = providerField.split('^');

  const encounter = {
    resourceType: 'Encounter',
    id: encounterId,
    status: 'in-progress',
    class: {
      system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
      code: classCode,
      display: classCode
    },
    subject: {
      reference: `Patient/${patientId}`
    },
    participant: providerId
      ? [
          {
            individual: {
              identifier: {
                system: 'urn:hl7-org:provider-id',
                value: providerId
              }
            }
          }
        ]
      : undefined
  };

  return {
    resourceType: 'Encounter',
    id: encounterId,
    body: JSON.parse(JSON.stringify(encounter))
  };
}

function mapHl7ToFhirResources(rawMessage) {
  const segments = toMap(parseSegments(rawMessage));
  const mshSegment = segments.MSH?.[0];
  if (!mshSegment) {
    throw new Error('MSH segment missing; not a valid HL7 message');
  }

  const messageType = (mshSegment[8] || '').split('^')[0];
  if (!messageType.startsWith('ADT')) {
    throw new Error(`Unsupported HL7 message type ${messageType}; only ADT events are handled`);
  }

  const pidSegment = segments.PID?.[0];
  const patientResource = buildPatient(pidSegment);
  const encounterResource = buildEncounter(pidSegment, segments.PV1?.[0], patientResource.id);

  return [patientResource, encounterResource].filter(Boolean);
}

module.exports = {
  mapHl7ToFhirResources
};
