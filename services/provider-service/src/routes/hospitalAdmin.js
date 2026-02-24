const express = require('express');
const ProviderModel = require('../models/Provider');
const DepartmentModel = require('../models/Department');

const router = express.Router();

router.get('/departments', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.json(departments);
  } catch (err) {
    console.error('Error fetching hospital departments', err);
    res.status(500).json({ error: 'Failed to fetch hospital departments' });
  }
});

router.post('/departments', async (req, res) => {
  try {
    const { hospitalProviderId, departmentId, name, description, phone } = req.body;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    let targetDepartmentId = departmentId;
    if (!targetDepartmentId) {
      if (!name) {
        return res.status(400).json({ error: 'name is required when creating a department' });
      }
      const department = await DepartmentModel.upsert(name, description, phone);
      targetDepartmentId = department.id;
    }
    await DepartmentModel.linkHospitalDepartment(hospitalProviderId, targetDepartmentId);
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.status(201).json(departments);
  } catch (err) {
    console.error('Error adding hospital department', err);
    res.status(500).json({ error: 'Failed to add department' });
  }
});

router.delete('/departments/:departmentId', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { departmentId } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    await DepartmentModel.unlinkHospitalDepartment(hospitalProviderId, departmentId);
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.json(departments);
  } catch (err) {
    console.error('Error removing hospital department', err);
    res.status(500).json({ error: 'Failed to remove department' });
  }
});

router.get('/providers', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const providers = await ProviderModel.list({ hospitalId: hospitalProviderId });
    res.json(providers);
  } catch (err) {
    console.error('Error fetching hospital providers', err);
    res.status(500).json({ error: 'Failed to fetch providers' });
  }
});

router.post('/providers', async (req, res) => {
  try {
    const { hospitalProviderId, name, type, email, phone, departmentId } = req.body;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    if (!name || !type) {
      return res.status(400).json({ error: 'name and type are required' });
    }
    const provider = await ProviderModel.create({
      name,
      type,
      email,
      phone,
      hospitalId: hospitalProviderId,
      departmentId: departmentId || null,
    });
    res.status(201).json(provider);
  } catch (err) {
    console.error('Error creating hospital provider', err);
    res.status(500).json({ error: 'Failed to create provider' });
  }
});

router.put('/providers/:id', async (req, res) => {
  try {
    const { hospitalProviderId, name, type, email, phone, departmentId } = req.body;
    const { id } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const updated = await ProviderModel.update(id, {
      name,
      type,
      email,
      phone,
      hospitalId: hospitalProviderId,
      departmentId: departmentId || null,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    res.json(updated);
  } catch (err) {
    console.error('Error updating hospital provider', err);
    res.status(500).json({ error: 'Failed to update provider' });
  }
});

router.delete('/providers/:id', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { id } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    await ProviderModel.remove(id);
    res.status(204).end();
  } catch (err) {
    console.error('Error deleting hospital provider', err);
    res.status(500).json({ error: 'Failed to delete provider' });
  }
});

module.exports = router;
