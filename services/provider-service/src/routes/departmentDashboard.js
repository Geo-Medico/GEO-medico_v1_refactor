const express = require('express');
const axios = require('axios');
const ProviderModel = require('../models/Provider');
const { departmentAuth } = require('../middleware/departmentAuth');

const router = express.Router();

router.get('/:departmentId', departmentAuth, async (req, res) => {
  try {
    const { departmentId } = req.params;
    const authDeptId = req.departmentAuth?.departmentId;
    if (String(authDeptId) !== String(departmentId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Doctors/providers in this department
    const providers = await ProviderModel.list({ departmentId });
    const doctorCount = providers.filter((p) => p.type === 'doctor').length;

    // Appointment counts aggregated across providers in this department (best-effort)
    let appointments = 0;
    const apptBase = process.env.APPOINTMENT_SERVICE_URL || 'http://localhost:3003';
    if (providers.length) {
      const ids = providers.map((p) => p.id).filter(Boolean);
      const chunks = [ids]; // simple single batch to avoid over-complicating
      for (const chunk of chunks) {
        for (const pid of chunk) {
          try {
            const resp = await axios.get(`${apptBase}/api/appointments`, { params: { providerId: pid } });
            const count = resp.data?.count ?? (resp.data?.appointments?.length || 0) ?? 0;
            appointments += Number(count) || 0;
          } catch (err) {
            // Ignore per-provider failures, continue
          }
        }
      }
    }
    const beds = 0;

    res.json({
      departmentId: Number(departmentId),
      doctors: doctorCount,
      appointments,
      beds,
    });
  } catch (err) {
    console.error('Department dashboard failed', err);
    res.status(500).json({ error: 'Failed to load department dashboard' });
  }
});

module.exports = router;
