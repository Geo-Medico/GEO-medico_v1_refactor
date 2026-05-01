/**
 * /ambulance/api/v1/emergency
 *
 * Public endpoints — no staff auth required.
 * Used by the patient-facing EmergencyFlow UI.
 */
const express = require('express');
const router  = express.Router();
const { pool } = require('../config/database');

// ─────────────────────────────────────────────────────────────────────────────
// GET /ambulance/api/v1/emergency/nearby-ambulances
//   ?latitude=&longitude=&radius=50   (radius in km, default 50)
// Returns available drivers sorted by distance.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/nearby-ambulances', async (req, res) => {
  try {
    const lat    = parseFloat(req.query.latitude);
    const lng    = parseFloat(req.query.longitude);
    const radius = parseFloat(req.query.radius) || 50;

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, message: 'latitude and longitude are required' });
    }

    // Haversine in SQL — drivers active + available + has a last known location
    const { rows } = await pool.query(`
      SELECT
        id,
        first_name || ' ' || last_name AS name,
        phone,
        vehicle_number,
        last_lat,
        last_lng,
        last_location_at,
        ROUND((
          6371 * 2 * ASIN(SQRT(
            POWER(SIN(RADIANS(last_lat - $1) / 2), 2) +
            COS(RADIANS($1)) * COS(RADIANS(last_lat)) *
            POWER(SIN(RADIANS(last_lng - $2) / 2), 2)
          ))
        )::numeric, 2) AS distance_km
      FROM ambulance_staff
      WHERE is_active   = true
        AND is_available = true
        AND role         = 'driver'
        AND last_lat    IS NOT NULL
        AND last_lng    IS NOT NULL
        AND (
          6371 * 2 * ASIN(SQRT(
            POWER(SIN(RADIANS(last_lat - $1) / 2), 2) +
            COS(RADIANS($1)) * COS(RADIANS(last_lat)) *
            POWER(SIN(RADIANS(last_lng - $2) / 2), 2)
          ))
        ) <= $3
      ORDER BY distance_km ASC
      LIMIT 10
    `, [lat, lng, radius]);

    res.json({
      success: true,
      data: {
        ambulances: rows,
        count: rows.length,
        searchRadius: radius,
      },
    });
  } catch (err) {
    console.error('[ambu:emergency] GET /nearby-ambulances:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch nearby ambulances' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /ambulance/api/v1/emergency
// Creates a trip from a patient request. No auth — public endpoint.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const {
      patientId,
      patientName,
      patientPhone,
      patientAge,
      patientBloodGroup,
      patientAllergies,
      emergencyType,
      severity,
      chiefComplaint,
      pickupLatitude,
      pickupLongitude,
      pickupAddress,
      preferredHospitalId,
      preferredHospitalName,
      destinationAddress,
      destinationLatitude,
      destinationLongitude,
      requestedBy,
      requestedByPhone,
      requestedByRelation,
      appointmentRef,
    } = req.body;

    if (!pickupAddress) {
      return res.status(400).json({ success: false, message: 'pickupAddress is required' });
    }

    // Map severity to priority
    const priorityMap = {
      critical: 'critical',
      high:     'high',
      medium:   'medium',
      low:      'low',
    };
    const priority = priorityMap[severity] || 'high';

    const { rows } = await pool.query(`
      INSERT INTO ambulance_trips (
        status,
        priority,
        patient_name,
        patient_phone,
        pickup_address,
        pickup_lat,
        pickup_lng,
        dropoff_address,
        dropoff_lat,
        dropoff_lng,
        hospital_id,
        hospital_name,
        chief_complaint,
        patient_id,
        patient_age,
        patient_blood_group,
        patient_allergies,
        emergency_type,
        severity,
        requested_by,
        requested_by_phone,
        requested_by_relation,
        appointment_ref,
        broadcast_expires_at,
        created_at,
        updated_at
      ) VALUES (
        'broadcast',
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17, $18,
        $19, $20, $21, $22,
        NOW() + INTERVAL '5 minutes',
        NOW(), NOW()
      )
      RETURNING id, status, priority, patient_name, pickup_address, pickup_lat, pickup_lng,
                hospital_name, chief_complaint, broadcast_expires_at, created_at
    `, [
      priority,
      patientName   || null,
      patientPhone  || null,
      pickupAddress,
      pickupLatitude  ? parseFloat(pickupLatitude)  : null,
      pickupLongitude ? parseFloat(pickupLongitude) : null,
      destinationAddress  || null,
      destinationLatitude  ? parseFloat(destinationLatitude)  : null,
      destinationLongitude ? parseFloat(destinationLongitude) : null,
      preferredHospitalId ? parseInt(preferredHospitalId) : null,
      preferredHospitalName || null,
      chiefComplaint || 'Emergency',
      patientId     || null,
      patientAge    ? parseInt(patientAge) : null,
      patientBloodGroup  || null,
      patientAllergies   || null,
      emergencyType      || null,
      severity           || null,
      requestedBy        || null,
      requestedByPhone   || null,
      requestedByRelation || null,
      appointmentRef     || null,
    ]);

    const trip = rows[0];

    // Notify connected dispatchers via Socket.IO
    if (req.io) {
      req.io.emit('trip:new', { trip });
    }

    res.status(201).json({
      success: true,
      message: 'Emergency request submitted. An ambulance will be dispatched shortly.',
      data: {
        requestId:    trip.id,
        status:       trip.status,
        priority:     trip.priority,
        patientName:  trip.patient_name,
        pickupAddress: trip.pickup_address,
        hospitalName: trip.hospital_name,
        expiresAt:    trip.broadcast_expires_at,
        createdAt:    trip.created_at,
      },
    });
  } catch (err) {
    console.error('[ambu:emergency] POST /:', err.message);
    res.status(500).json({ success: false, message: 'Failed to submit emergency request' });
  }
});

module.exports = router;
