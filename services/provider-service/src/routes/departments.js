const express = require('express');
const DepartmentModel = require('../models/Department');

const router = express.Router();

// Public list of departments
router.get('/', async (req, res, next) => {
  try {
    const { hospitalId } = req.query;
    const departments = hospitalId
      ? await DepartmentModel.getForHospital(parseInt(hospitalId))
      : await DepartmentModel.listAll();
    res.json({ departments, count: departments.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
