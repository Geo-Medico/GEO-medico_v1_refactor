const { pool } = require('../config/database');

const ROLE_ORDER = [
  'HOD', 'Consultant', 'Junior Doctor', 'Resident',
  'Head Nurse', 'Staff Nurse', 'Technician', 'Receptionist',
  'Billing Clerk', 'Department Admin', 'Housekeeping',
];

const DEFAULT_MATRIX = [
  { role: 'HOD',              view_patients: true,  edit_records: true,  book_appts: true,  prescribe: true,  order_tests: true,  view_reports: true,  enter_vitals: true,  billing: true,  dept_reports: true  },
  { role: 'Consultant',       view_patients: true,  edit_records: true,  book_appts: true,  prescribe: true,  order_tests: true,  view_reports: true,  enter_vitals: true,  billing: false, dept_reports: true  },
  { role: 'Junior Doctor',    view_patients: true,  edit_records: true,  book_appts: true,  prescribe: true,  order_tests: true,  view_reports: true,  enter_vitals: true,  billing: false, dept_reports: false },
  { role: 'Resident',         view_patients: true,  edit_records: true,  book_appts: true,  prescribe: false, order_tests: true,  view_reports: true,  enter_vitals: true,  billing: false, dept_reports: false },
  { role: 'Head Nurse',       view_patients: true,  edit_records: true,  book_appts: false, prescribe: false, order_tests: false, view_reports: true,  enter_vitals: true,  billing: false, dept_reports: true  },
  { role: 'Staff Nurse',      view_patients: true,  edit_records: true,  book_appts: false, prescribe: false, order_tests: false, view_reports: true,  enter_vitals: true,  billing: false, dept_reports: false },
  { role: 'Technician',       view_patients: true,  edit_records: true,  book_appts: false, prescribe: false, order_tests: false, view_reports: true,  enter_vitals: false, billing: false, dept_reports: false },
  { role: 'Receptionist',     view_patients: true,  edit_records: true,  book_appts: true,  prescribe: false, order_tests: false, view_reports: false, enter_vitals: false, billing: false, dept_reports: false },
  { role: 'Billing Clerk',    view_patients: true,  edit_records: false, book_appts: false, prescribe: false, order_tests: false, view_reports: false, enter_vitals: false, billing: true,  dept_reports: true  },
  { role: 'Department Admin', view_patients: true,  edit_records: false, book_appts: true,  prescribe: false, order_tests: false, view_reports: false, enter_vitals: false, billing: true,  dept_reports: true  },
  { role: 'Housekeeping',     view_patients: false, edit_records: false, book_appts: false, prescribe: false, order_tests: false, view_reports: false, enter_vitals: false, billing: false, dept_reports: false },
];

class DepartmentRolePolicy {
  static get roleOrder() { return ROLE_ORDER; }
  static get defaultMatrix() { return DEFAULT_MATRIX; }

  /** Return all 11 role rows for a hospital+department pair.
   *  If no rows exist yet, seed them from global defaults first. */
  static async getForDepartment(hospitalProviderId, departmentId) {
    const res = await pool.query(
      `SELECT role, view_patients, edit_records, book_appts, prescribe, order_tests,
              view_reports, enter_vitals, billing, dept_reports
       FROM department_role_policy_assignments
       WHERE hospital_provider_id = $1 AND department_id = $2
       ORDER BY id ASC`,
      [hospitalProviderId, departmentId]
    );
    if (res.rows.length > 0) {
      return DepartmentRolePolicy._order(res.rows);
    }
    return DepartmentRolePolicy.seedDefaults(hospitalProviderId, departmentId);
  }

  /** Seed default permissions for a dept when it is first linked to a hospital. */
  static async seedDefaults(hospitalProviderId, departmentId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const row of DEFAULT_MATRIX) {
        await client.query(
          `INSERT INTO department_role_policy_assignments
             (hospital_provider_id, department_id, role,
              view_patients, edit_records, book_appts, prescribe, order_tests,
              view_reports, enter_vitals, billing, dept_reports)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (hospital_provider_id, department_id, role) DO NOTHING`,
          [
            hospitalProviderId, departmentId, row.role,
            row.view_patients, row.edit_records, row.book_appts, row.prescribe, row.order_tests,
            row.view_reports, row.enter_vitals, row.billing, row.dept_reports,
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    const res = await pool.query(
      `SELECT role, view_patients, edit_records, book_appts, prescribe, order_tests,
              view_reports, enter_vitals, billing, dept_reports
       FROM department_role_policy_assignments
       WHERE hospital_provider_id = $1 AND department_id = $2
       ORDER BY id ASC`,
      [hospitalProviderId, departmentId]
    );
    return DepartmentRolePolicy._order(res.rows);
  }

  /** Upsert a single role's full permission set. permissions uses camelCase keys. */
  static async upsertRole(hospitalProviderId, departmentId, role, permissions) {
    const {
      viewPatients, editRecords, bookAppts, prescribe, orderTests,
      viewReports, enterVitals, billing, deptReports,
    } = permissions;

    const res = await pool.query(
      `INSERT INTO department_role_policy_assignments
         (hospital_provider_id, department_id, role,
          view_patients, edit_records, book_appts, prescribe, order_tests,
          view_reports, enter_vitals, billing, dept_reports, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, NOW())
       ON CONFLICT (hospital_provider_id, department_id, role) DO UPDATE SET
         view_patients = EXCLUDED.view_patients,
         edit_records  = EXCLUDED.edit_records,
         book_appts    = EXCLUDED.book_appts,
         prescribe     = EXCLUDED.prescribe,
         order_tests   = EXCLUDED.order_tests,
         view_reports  = EXCLUDED.view_reports,
         enter_vitals  = EXCLUDED.enter_vitals,
         billing       = EXCLUDED.billing,
         dept_reports  = EXCLUDED.dept_reports,
         updated_at    = NOW()
       RETURNING role, view_patients, edit_records, book_appts, prescribe, order_tests,
                 view_reports, enter_vitals, billing, dept_reports`,
      [
        hospitalProviderId, departmentId, role,
        !!viewPatients, !!editRecords, !!bookAppts, !!prescribe, !!orderTests,
        !!viewReports, !!enterVitals, !!billing, !!deptReports,
      ]
    );
    return res.rows[0];
  }

  static _order(rows) {
    const map = Object.fromEntries(rows.map((r) => [r.role, r]));
    return ROLE_ORDER.map((r) => map[r]).filter(Boolean);
  }
}

module.exports = DepartmentRolePolicy;
