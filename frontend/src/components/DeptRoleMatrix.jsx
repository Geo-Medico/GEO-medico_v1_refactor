import React, { useCallback, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  CircularProgress,
  Switch,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Tooltip,
  Typography,
  Chip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import api from '../utils/api';

const COLUMNS = [
  { key: 'viewPatients', dbKey: 'view_patients', label: 'View Patients' },
  { key: 'editRecords',  dbKey: 'edit_records',  label: 'Edit Records'  },
  { key: 'bookAppts',    dbKey: 'book_appts',    label: 'Book Appts'    },
  { key: 'prescribe',    dbKey: 'prescribe',     label: 'Prescribe'     },
  { key: 'orderTests',   dbKey: 'order_tests',   label: 'Order Tests'   },
  { key: 'viewReports',  dbKey: 'view_reports',  label: 'View Reports'  },
  { key: 'enterVitals',  dbKey: 'enter_vitals',  label: 'Enter Vitals'  },
  { key: 'billing',      dbKey: 'billing',       label: 'Billing'       },
  { key: 'deptReports',  dbKey: 'dept_reports',  label: 'Dept Reports'  },
];

// Static fallback used before API responds and in read-only mode
const STATIC_DEFAULTS = [
  { role: 'HOD',              viewPatients: true,  editRecords: true,  bookAppts: true,  prescribe: true,  orderTests: true,  viewReports: true,  enterVitals: true,  billing: true,  deptReports: true  },
  { role: 'Consultant',       viewPatients: true,  editRecords: true,  bookAppts: true,  prescribe: true,  orderTests: true,  viewReports: true,  enterVitals: true,  billing: false, deptReports: true  },
  { role: 'Junior Doctor',    viewPatients: true,  editRecords: true,  bookAppts: true,  prescribe: true,  orderTests: true,  viewReports: true,  enterVitals: true,  billing: false, deptReports: false },
  { role: 'Resident',         viewPatients: true,  editRecords: true,  bookAppts: true,  prescribe: false, orderTests: true,  viewReports: true,  enterVitals: true,  billing: false, deptReports: false },
  { role: 'Head Nurse',       viewPatients: true,  editRecords: true,  bookAppts: false, prescribe: false, orderTests: false, viewReports: true,  enterVitals: true,  billing: false, deptReports: true  },
  { role: 'Staff Nurse',      viewPatients: true,  editRecords: true,  bookAppts: false, prescribe: false, orderTests: false, viewReports: true,  enterVitals: true,  billing: false, deptReports: false },
  { role: 'Technician',       viewPatients: true,  editRecords: true,  bookAppts: false, prescribe: false, orderTests: false, viewReports: true,  enterVitals: false, billing: false, deptReports: false },
  { role: 'Receptionist',     viewPatients: true,  editRecords: true,  bookAppts: true,  prescribe: false, orderTests: false, viewReports: false, enterVitals: false, billing: false, deptReports: false },
  { role: 'Billing Clerk',    viewPatients: true,  editRecords: false, bookAppts: false, prescribe: false, orderTests: false, viewReports: false, enterVitals: false, billing: true,  deptReports: true  },
  { role: 'Department Admin', viewPatients: true,  editRecords: false, bookAppts: true,  prescribe: false, orderTests: false, viewReports: false, enterVitals: false, billing: true,  deptReports: true  },
  { role: 'Housekeeping',     viewPatients: false, editRecords: false, bookAppts: false, prescribe: false, orderTests: false, viewReports: false, enterVitals: false, billing: false, deptReports: false },
];

function dbRowToCamel(row) {
  return {
    role:         row.role,
    viewPatients: !!row.view_patients,
    editRecords:  !!row.edit_records,
    bookAppts:    !!row.book_appts,
    prescribe:    !!row.prescribe,
    orderTests:   !!row.order_tests,
    viewReports:  !!row.view_reports,
    enterVitals:  !!row.enter_vitals,
    billing:      !!row.billing,
    deptReports:  !!row.dept_reports,
  };
}

/**
 * DeptRoleMatrix
 *
 * Props:
 *   departmentName     (string)  — shown in the accordion header
 *   departmentId       (number)  — required for API mode
 *   hospitalProviderId (number)  — required for API mode
 *   editable           (bool)    — show Switch toggles and persist to API (default false)
 *   defaultExpanded    (bool)    — whether the accordion starts open
 */
export default function DeptRoleMatrix({
  departmentName,
  departmentId,
  hospitalProviderId,
  editable = false,
  defaultExpanded = false,
}) {
  const [matrix, setMatrix] = useState(STATIC_DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(new Set()); // roles currently being saved
  const [savedFlash, setSavedFlash] = useState({}); // { 'HOD:viewPatients': true } for 1-sec flash
  const [error, setError] = useState('');

  const canFetch = editable && departmentId && hospitalProviderId;

  // Fetch persisted policies from API when in editable mode
  useEffect(() => {
    if (!canFetch) return;
    setLoading(true);
    setError('');
    api
      .get(`/hospital-admin/departments/${departmentId}/role-policies`, {
        params: { hospitalProviderId },
      })
      .then((res) => {
        const rows = (res.data?.policies || []).map(dbRowToCamel);
        if (rows.length > 0) setMatrix(rows);
      })
      .catch((err) => {
        console.error('Failed to load role policies', err);
        setError('Could not load saved policies — showing defaults.');
      })
      .finally(() => setLoading(false));
  }, [departmentId, hospitalProviderId, canFetch]);

  const handleToggle = useCallback(
    async (role, permKey) => {
      if (!editable) return;

      // Optimistic update
      setMatrix((prev) =>
        prev.map((row) =>
          row.role === role ? { ...row, [permKey]: !row[permKey] } : row
        )
      );

      setSaving((s) => new Set(s).add(role));
      try {
        const updatedRow = matrix.find((r) => r.role === role);
        const payload = {
          hospitalProviderId,
          ...updatedRow,
          [permKey]: !updatedRow[permKey],
        };
        const encodedRole = encodeURIComponent(role);
        const res = await api.put(
          `/hospital-admin/departments/${departmentId}/role-policies/${encodedRole}`,
          payload
        );
        if (res.data?.policy) {
          setMatrix((prev) =>
            prev.map((row) =>
              row.role === role ? dbRowToCamel(res.data.policy) : row
            )
          );
        }
        // Flash saved indicator for 1.2 s
        const flashKey = `${role}:${permKey}`;
        setSavedFlash((f) => ({ ...f, [flashKey]: true }));
        setTimeout(() => setSavedFlash((f) => { const n = { ...f }; delete n[flashKey]; return n; }), 1200);
      } catch (err) {
        console.error('Failed to save role policy', err);
        // Revert optimistic update on failure
        setMatrix((prev) =>
          prev.map((row) =>
            row.role === role ? { ...row, [permKey]: !row[permKey] } : row
          )
        );
        setError(`Failed to save change for ${role}.`);
      } finally {
        setSaving((s) => { const n = new Set(s); n.delete(role); return n; });
      }
    },
    [departmentId, hospitalProviderId, matrix, editable]
  );

  return (
    <Accordion defaultExpanded={defaultExpanded} disableGutters>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="subtitle2" fontWeight={600}>
            Access Levels by Role
            {departmentName ? ` — ${departmentName}` : ''}
          </Typography>
          {editable && (
            <Chip label="Editable" size="small" color="primary" variant="outlined" sx={{ fontSize: 10 }} />
          )}
          {loading && <CircularProgress size={14} />}
        </Box>
      </AccordionSummary>

      <AccordionDetails sx={{ p: 0 }}>
        {error && (
          <Typography variant="caption" color="error" sx={{ px: 2, py: 0.5, display: 'block' }}>
            {error}
          </Typography>
        )}
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.100' }}>
                <TableCell sx={{ fontWeight: 700, minWidth: 150, position: 'sticky', left: 0, bgcolor: 'grey.100', zIndex: 1 }}>
                  Role
                </TableCell>
                {COLUMNS.map((c) => (
                  <TableCell
                    key={c.key}
                    align="center"
                    sx={{ fontWeight: 700, whiteSpace: 'nowrap', fontSize: 11, py: 1, minWidth: editable ? 80 : 56 }}
                  >
                    {c.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {matrix.map((row, idx) => {
                const isSaving = saving.has(row.role);
                return (
                  <TableRow
                    key={row.role}
                    sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : 'grey.50' }}
                  >
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        fontSize: 13,
                        position: 'sticky',
                        left: 0,
                        bgcolor: idx % 2 === 0 ? 'background.paper' : 'grey.50',
                        zIndex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      {row.role}
                      {isSaving && <CircularProgress size={10} />}
                    </TableCell>

                    {COLUMNS.map((c) => {
                      const flashKey = `${row.role}:${c.key}`;
                      const isFlashing = !!savedFlash[flashKey];
                      return (
                        <TableCell key={c.key} align="center" sx={{ py: 0.5, position: 'relative' }}>
                          {editable ? (
                            <Tooltip title={row[c.key] ? 'Enabled — click to disable' : 'Disabled — click to enable'}>
                              <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                                <Switch
                                  size="small"
                                  checked={!!row[c.key]}
                                  onChange={() => handleToggle(row.role, c.key)}
                                  disabled={isSaving}
                                  color={row[c.key] ? 'success' : 'default'}
                                  sx={{
                                    m: 0,
                                    '& .MuiSwitch-switchBase.Mui-checked': { color: 'success.main' },
                                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: 'success.light' },
                                  }}
                                />
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontSize: 9,
                                    lineHeight: 1,
                                    color: isFlashing ? 'success.main' : row[c.key] ? 'success.dark' : 'text.disabled',
                                    fontWeight: isFlashing ? 700 : 400,
                                    transition: 'color 0.3s',
                                  }}
                                >
                                  {isFlashing ? 'Saved ✓' : row[c.key] ? 'ON' : 'OFF'}
                                </Typography>
                              </Box>
                            </Tooltip>
                          ) : (
                            <Typography sx={{ fontSize: 14 }}>{row[c.key] ? '✅' : '❌'}</Typography>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}

