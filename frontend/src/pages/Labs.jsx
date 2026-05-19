import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, IconButton, Tooltip, CircularProgress, Alert,
  Divider, Stack, InputAdornment, Tabs, Tab, Card, CardContent, CardActions,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Science as ScienceIcon,
  FilterList as FilterIcon,
  Search as SearchIcon,
  CheckCircle as CheckCircleIcon,
  SendOutlined as SendIcon,
  ViewModule as ViewModuleIcon,
  LocalOffer as LocalOfferIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import LabConsent from './LabConsent';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// ── colour constants ───────────────────────────────────────────────────────
const TEAL       = '#00796B';
const TEAL_LIGHT = '#E0F2F1';
const PURPLE     = '#6A1B9A';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';

// ── category-specific dynamic fields (same as LabPortal) ──────────────────
const CATEGORY_FIELDS = {
  Hematology:       [
    { key: 'sample_type',      label: 'Sample Type',      type: 'select', options: ['Venous blood', 'Arterial blood', 'Capillary blood'] },
    { key: 'tube_type',        label: 'Collection Tube',  type: 'select', options: ['EDTA (Purple)', 'Citrate (Blue)', 'SST (Gold)', 'Plain (Red)', 'Fluoride (Grey)'] },
    { key: 'fasting_required', label: 'Fasting Required', type: 'boolean' },
  ],
  Biochemistry:     [
    { key: 'sample_type',      label: 'Sample Type',      type: 'select', options: ['Serum', 'Plasma', 'Whole blood'] },
    { key: 'tube_type',        label: 'Collection Tube',  type: 'select', options: ['SST (Gold)', 'EDTA (Purple)', 'Fluoride (Grey)'] },
    { key: 'fasting_required', label: 'Fasting Required', type: 'boolean' },
  ],
  Endocrinology:    [
    { key: 'sample_type',         label: 'Sample Type',               type: 'select', options: ['Serum', 'Plasma', 'Whole blood'] },
    { key: 'fasting_required',    label: 'Fasting Required',          type: 'boolean' },
    { key: 'time_of_collection',  label: 'Preferred Collection Time', type: 'select', options: ['Morning (8–10 AM)', 'Afternoon', 'Random'] },
  ],
  Microbiology:     [
    { key: 'specimen_type',    label: 'Specimen Type',             type: 'select', options: ['Blood', 'Urine', 'Sputum', 'Wound swab', 'Throat swab', 'Nasal swab', 'CSF', 'Stool', 'Pus'] },
    { key: 'culture_medium',   label: 'Culture Medium',            type: 'text',   placeholder: 'e.g. Blood agar, MacConkey' },
    { key: 'sensitivity_test', label: 'Include Sensitivity (C&S)', type: 'boolean' },
  ],
  Immunology:       [
    { key: 'sample_type', label: 'Sample Type',     type: 'select', options: ['Serum', 'Plasma', 'Whole blood'] },
    { key: 'tube_type',   label: 'Collection Tube', type: 'select', options: ['SST (Gold)', 'EDTA (Purple)'] },
  ],
  Oncology:         [
    { key: 'tumour_marker', label: 'Tumour Marker', type: 'text',   placeholder: 'e.g. PSA, CEA, CA-125, AFP' },
    { key: 'sample_type',   label: 'Sample Type',   type: 'select', options: ['Serum', 'Plasma'] },
  ],
  Radiology:        [
    { key: 'imaging_modality',  label: 'Imaging Modality',   type: 'select', options: ['X-Ray', 'CT Scan', 'MRI', 'Ultrasound', 'PET Scan', 'DEXA', 'Mammography', 'Fluoroscopy'] },
    { key: 'body_part',         label: 'Body Part / Region', type: 'text',   placeholder: 'e.g. Chest, Abdomen, Head' },
    { key: 'contrast_required', label: 'Contrast Required',  type: 'boolean' },
  ],
  Urinalysis:       [
    { key: 'collection_method', label: 'Collection Method',  type: 'select', options: ['Mid-stream clean catch', 'Catheter specimen', 'Suprapubic aspiration', '24-hour collection', 'Random'] },
    { key: 'sample_volume',     label: 'Sample Volume (mL)', type: 'number', placeholder: 'e.g. 10' },
  ],
  Cardiology:       [
    { key: 'test_variant',        label: 'Test Type',           type: 'select', options: ['Resting ECG', 'Stress ECG (Treadmill)', 'Holter monitor', 'Echocardiogram', 'Stress Echo', '2D Echo', 'Doppler'] },
    { key: 'clinical_indication', label: 'Clinical Indication', type: 'text',   placeholder: 'e.g. Chest pain, palpitations' },
  ],
  Neurology:        [
    { key: 'test_variant',        label: 'Test Type',           type: 'select', options: ['EEG', 'NCS/EMG', 'Brain MRI', 'Spine MRI', 'CT Brain', 'Lumbar puncture'] },
    { key: 'clinical_indication', label: 'Clinical Indication', type: 'text',   placeholder: 'e.g. Seizures, weakness' },
  ],
  Pulmonology:      [
    { key: 'test_variant',        label: 'Test Type',           type: 'select', options: ['Spirometry', 'Peak Flow', 'ABG', 'DLCO', 'Bronchodilator test'] },
    { key: 'clinical_indication', label: 'Clinical Indication', type: 'text',   placeholder: 'e.g. Asthma, COPD' },
  ],
  Gastroenterology: [
    { key: 'test_variant',        label: 'Test Type',           type: 'select', options: ['Endoscopy', 'Colonoscopy', 'ERCP', 'H. pylori test', 'Liver biopsy', 'Capsule endoscopy'] },
    { key: 'clinical_indication', label: 'Clinical Indication', type: 'text',   placeholder: 'e.g. Dysphagia, bleeding, jaundice' },
  ],
  Obstetrics:       [
    { key: 'gestational_age', label: 'Gestational Age (weeks)', type: 'number', placeholder: 'e.g. 20' },
    { key: 'sample_type',     label: 'Sample Type',             type: 'select', options: ['Serum', 'Urine', 'Amniotic fluid', 'Chorionic villi'] },
  ],
  Paediatrics:      [
    { key: 'sample_type', label: 'Sample Type',         type: 'select', options: ['Venous blood', 'Capillary blood', 'Urine', 'Stool'] },
    { key: 'age_at_test', label: 'Patient Age at Test', type: 'text',   placeholder: 'e.g. 3 years 2 months' },
  ],
  Allergy:          [
    { key: 'allergen_panel', label: 'Allergen Panel', type: 'text',   placeholder: 'e.g. Food panel, Inhalants, RAST' },
    { key: 'test_method',    label: 'Test Method',    type: 'select', options: ['Skin prick test', 'RAST / ImmunoCAP', 'Patch test'] },
  ],
  Stool:            [
    { key: 'specimen_type', label: 'Specimen Type',  type: 'select', options: ['Fresh stool (random)', '72-hour collection', 'Rectal swab'] },
    { key: 'test_variant',  label: 'Test Requested', type: 'select', options: ['Routine examination', 'Culture & sensitivity', 'Occult blood', 'Ova & parasites', 'Calprotectin'] },
  ],
  Toxicology:       [
    { key: 'sample_type',      label: 'Sample Type',         type: 'select', options: ['Serum', 'Urine', 'Whole blood', 'Hair', 'Saliva'] },
    { key: 'substance_tested', label: 'Substance(s) Tested', type: 'text',   placeholder: 'e.g. Paracetamol, Opioids, Alcohol' },
  ],
  Ophthalmology:    [
    { key: 'test_variant', label: 'Test Type', type: 'select', options: ['Visual acuity', 'Fundoscopy', 'OCT', 'Tonometry', 'Visual fields', 'Slit lamp'] },
    { key: 'laterality',   label: 'Eye(s)',    type: 'select', options: ['Right (OD)', 'Left (OS)', 'Both (OU)'] },
  ],
  Vitals:           [
    { key: 'measurement_site', label: 'Measurement Site', type: 'select', options: ['Right arm', 'Left arm', 'Both arms', 'Wrist', 'Finger'] },
    { key: 'clinical_context', label: 'Clinical Context', type: 'text',   placeholder: 'e.g. Baseline, post-exercise' },
  ],
};

// ── status config ──────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  ordered:     { label: 'Ordered',     color: '#1565C0', bg: '#E3F2FD' },
  in_progress: { label: 'In Progress', color: '#E65100', bg: '#FFF3E0' },
  completed:   { label: 'Completed',   color: '#2E7D32', bg: '#E8F5E9' },
  delivered:   { label: 'Delivered',   color: '#00796B', bg: '#E0F2F1' },
  resulted:    { label: 'Resulted',    color: '#6A1B9A', bg: '#F3E5F5' },
  reviewed:    { label: 'Reviewed',    color: '#37474F', bg: '#ECEFF1' },
};

const statusChip = (status) => {
  const cfg = STATUS_CONFIG[status] || { label: status, color: GRAY, bg: '#F5F5F5' };
  return (
    <Chip
      label={cfg.label}
      size="small"
      sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.7rem' }}
    />
  );
};

const DOCTOR_ROLES = ['doctor', 'provider', 'admin', 'hospital', 'lab'];

// ── empty order form state ─────────────────────────────────────────────────
const EMPTY_ORDER = {
  patientId: '',
  name: '',
  visitDate: new Date().toISOString().slice(0, 10),
  notes: '',
  status: 'ordered',
};

// ── empty result form state ────────────────────────────────────────────────
const EMPTY_RESULT = {
  result: '',
  units: '',
  normalRange: '',
  status: 'completed',
  notes: '',
};

// ── common lab test types ──────────────────────────────────────────────────
const COMMON_TESTS = [
  'Complete Blood Count (CBC)',
  'Comprehensive Metabolic Panel (CMP)',
  'Lipid Panel',
  'Thyroid Function (TSH/T3/T4)',
  'HbA1c',
  'Blood Glucose (Fasting)',
  'Urinalysis',
  'Liver Function Tests (LFT)',
  'Kidney Function (BUN/Creatinine)',
  'Chest X-Ray',
  'ECG / EKG',
  'Vitamin D',
  'Iron Studies',
  'Coagulation Profile (PT/aPTT)',
  'Blood Culture',
  'Urine Culture',
  'COVID-19 PCR',
  'Dengue NS1 / IgM',
  'Typhoid Widal',
  'Malaria RDT',
  'Other',
];

// ── Lab Packages Browse Component ─────────────────────────────────────────
function LabPackagesView({ packages, loading, search, onSearchChange, onRefresh, isProvider }) {
  const filtered = packages.filter((pkg) => {
    const q = search.toLowerCase();
    return !q ||
      (pkg.name || '').toLowerCase().includes(q) ||
      (pkg.lab_name || '').toLowerCase().includes(q) ||
      (pkg.description || '').toLowerCase().includes(q) ||
      (pkg.tests || []).some((t) => (t.name || '').toLowerCase().includes(q));
  });

  // Group by lab name
  const byLab = filtered.reduce((acc, pkg) => {
    const key = pkg.lab_name || 'Global Packages';
    if (!acc[key]) acc[key] = [];
    acc[key].push(pkg);
    return acc;
  }, {});

  return (
    <Box>
      {/* Header bar */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E8EDF2', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <LocalOfferIcon sx={{ color: TEAL }} />
        <TextField
          size="small"
          placeholder="Search by package name, lab, test…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ flex: 1, minWidth: 200 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: GRAY }} /></InputAdornment> }}
        />
        <Button size="small" startIcon={<RefreshIcon />} onClick={onRefresh} disabled={loading}>
          Refresh
        </Button>
        {search && (
          <Button size="small" onClick={() => onSearchChange('')}>Clear</Button>
        )}
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: TEAL }} />
        </Box>
      ) : filtered.length === 0 ? (
        <Paper elevation={0} sx={{ p: 6, borderRadius: 3, border: '1px solid #E8EDF2', textAlign: 'center' }}>
          <LocalOfferIcon sx={{ fontSize: 56, color: '#E0E0E0', mb: 2 }} />
          <Typography variant="h6" sx={{ color: GRAY, mb: 1 }}>No packages found</Typography>
          <Typography variant="body2" sx={{ color: GRAY }}>
            {search ? 'Try a different search term.' : 'No lab packages are currently available.'}
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={3}>
          {Object.entries(byLab).map(([labName, pkgs]) => (
            <Box key={labName}>
              {/* Lab section header */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <ViewModuleIcon sx={{ color: PURPLE, fontSize: 20 }} />
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>
                  🏥 {labName}
                </Typography>
                <Chip label={`${pkgs.length} package${pkgs.length !== 1 ? 's' : ''}`} size="small"
                  sx={{ bgcolor: '#EDE7F6', color: PURPLE, fontWeight: 700, fontSize: '0.7rem' }} />
              </Box>

              <Grid container spacing={2}>
                {pkgs.map((pkg) => (
                  <Grid item xs={12} sm={6} md={4} key={pkg.id}>
                    <Card elevation={0} sx={{
                      border: pkg.is_featured ? `2px solid ${TEAL}` : '1px solid #E8EDF2',
                      borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column',
                      transition: 'box-shadow .15s', '&:hover': { boxShadow: '0 4px 20px rgba(0,0,0,.10)' },
                    }}>
                      <CardContent sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box>
                            {pkg.is_featured && (
                              <Chip
                                icon={<StarIcon sx={{ fontSize: '14px !important', color: '#F59E0B !important' }} />}
                                label="Featured"
                                size="small"
                                sx={{ bgcolor: '#FFFBEB', color: '#92400E', fontWeight: 700, fontSize: '0.68rem', mb: 0.5 }}
                              />
                            )}
                            {pkg.badge_text && !pkg.is_featured && (
                              <Chip label={pkg.badge_text} size="small"
                                sx={{ bgcolor: '#EDE7F6', color: PURPLE, fontWeight: 700, fontSize: '0.68rem', mb: 0.5 }} />
                            )}
                          </Box>
                          {pkg.price && (
                            <Typography variant="h6" fontWeight={800} sx={{ color: TEAL, flexShrink: 0, ml: 1 }}>
                              ₹{Number(pkg.price).toLocaleString('en-IN')}
                            </Typography>
                          )}
                        </Box>

                        <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY, mb: 0.5, lineHeight: 1.3 }}>
                          {pkg.name}
                        </Typography>

                        {pkg.description && (
                          <Typography variant="body2" sx={{ color: GRAY, mb: 1.5, fontSize: '0.82rem', lineHeight: 1.5 }}>
                            {pkg.description}
                          </Typography>
                        )}

                        {/* Tests list */}
                        {(pkg.tests || []).length > 0 && (
                          <Box>
                            <Typography variant="caption" fontWeight={700} sx={{ color: GRAY, textTransform: 'uppercase', letterSpacing: .5 }}>
                              {pkg.tests.length} test{pkg.tests.length !== 1 ? 's' : ''} included
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, mt: 0.75 }}>
                              {pkg.tests.map((t) => (
                                <Chip key={t.id || t.name} label={t.name || t.code}
                                  size="small" variant="outlined"
                                  sx={{ fontSize: '0.72rem', height: 22, color: NAVY, borderColor: '#D1D5DB' }} />
                              ))}
                            </Box>
                          </Box>
                        )}
                      </CardContent>

                      <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                        {isProvider ? (
                          <Button
                            size="small" variant="outlined" fullWidth
                            sx={{ borderColor: TEAL, color: TEAL, fontWeight: 600, borderRadius: 2 }}
                            onClick={() => {
                              const testNames = (pkg.tests || []).map((t) => t.name).filter(Boolean).join(', ');
                              alert(`Package: ${pkg.name}\nLab: ${labName}\nTests: ${testNames || 'See list above'}\n\nUse "Order Lab Test" and reference this package when ordering for your patient.`);
                            }}
                          >
                            View Details
                          </Button>
                        ) : (
                          <Button
                            size="small" variant="contained" fullWidth
                            sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#004D40' }, fontWeight: 600, borderRadius: 2 }}
                            onClick={() => {
                              const testNames = (pkg.tests || []).map((t) => t.name).filter(Boolean).join(', ');
                              alert(`Package: ${pkg.name}\nLab: ${labName}${pkg.price ? `\nPrice: ₹${pkg.price}` : ''}\nTests: ${testNames || 'See list above'}\n\nAsk your doctor to order this package at your next appointment.`);
                            }}
                          >
                            Ask Doctor to Order
                          </Button>
                        )}
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}

export default function Labs() {
  const { user } = useAuth();
  const isProvider = DOCTOR_ROLES.includes(user?.role);

  // resolved provider record id (not in login response — fetched separately)
  const [doctorProviderId, setDoctorProviderId] = useState(null);

  useEffect(() => {
    if (!isProvider || !user?.email) return;
    api.get('/providers')
      .then((res) => {
        const list = res.data?.providers || [];
        const match = list.find(
          (p) => p.email && p.email.toLowerCase() === user.email.toLowerCase()
        );
        setDoctorProviderId(match?.id || null);
      })
      .catch(() => {});
  }, [isProvider, user?.email]);

  // ── data state ─────────────────────────────────────────────────────────
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ── filter state ───────────────────────────────────────────────────────
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  // ── order dialog ───────────────────────────────────────────────────────
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderForm, setOrderForm] = useState(EMPTY_ORDER);
  const [orderErrors, setOrderErrors] = useState({});
  const [orderSaving, setOrderSaving] = useState(false);

  // ── catalogue for order dialog ─────────────────────────────────────────
  const [catalogue, setCatalogue]               = useState([]);
  const [catLoading, setCatLoading]             = useState(false);
  const [catSearch, setCatSearch]               = useState('');
  const [selectedMasterTest, setSelectedMasterTest] = useState(null);
  const [typeData, setTypeData]                 = useState({});

  // Load catalogue when order dialog opens
  useEffect(() => {
    if (!orderOpen) return;
    setCatLoading(true);
    api.get('/lab-test-master').then((r) => {
      setCatalogue(r.data?.tests || []);
    }).catch(() => {}).finally(() => setCatLoading(false));
  }, [orderOpen]);

  // ── result dialog ──────────────────────────────────────────────────────
  const [resultOpen, setResultOpen] = useState(false);
  const [resultTarget, setResultTarget] = useState(null);      // lab row
  const [resultForm, setResultForm] = useState(EMPTY_RESULT);
  const [resultSaving, setResultSaving] = useState(false);

  // ── delete confirm ─────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── lab consent request ───────────────────────────────────────────────
  const [consentSending, setConsentSending] = useState({});
  const [consentSuccess, setConsentSuccess] = useState({});
  // ── APMT trace ────────────────────────────────────────────────
  const [traceOpen,   setTraceOpen]   = useState(false);
  const [traceInput,  setTraceInput]  = useState('');
  const [tracing,     setTracing]     = useState(false);
  const [traceResult, setTraceResult] = useState(null);
  const [traceError,  setTraceError]  = useState('');

  const handleTrace = async () => {
    const apmt = traceInput.trim().toUpperCase();
    if (!apmt) return;
    setTracing(true); setTraceError(''); setTraceResult(null);
    try {
      const res = await api.get('/lab-trace', { params: { apmt } });
      setTraceResult(res.data);
    } catch (err) {
      setTraceError(err.response?.data?.error || 'Trace failed.');
    } finally {
      setTracing(false);
    }
  };
  // ── patient tab (0 = My Lab Tests, 1 = Lab Consent, 2 = Lab Packages) ────
  const [tab, setTab] = useState(0);
  const [pendingConsentCount, setPendingConsentCount] = useState(0);

  // ── packages browse ───────────────────────────────────────────────────────
  const [packages, setPackages]         = useState([]);
  const [pkgLoading, setPkgLoading]     = useState(false);
  const [pkgSearch, setPkgSearch]       = useState('');
  const [showPackages, setShowPackages] = useState(false); // provider toggle

  useEffect(() => {
    if (isProvider || !user?.id) return;
    api.get('/lab-consent', { params: { patientId: user.id, status: 'pending' } })
      .then((r) => {
        const count = (r.data.requests || []).length;
        setPendingConsentCount(count);
        if (count > 0) setTab(1);
      })
      .catch(() => {});
  }, [isProvider, user?.id]);

  // ── fetch packages (all labs) ─────────────────────────────────────────
  const fetchPackages = useCallback(async () => {
    setPkgLoading(true);
    try {
      const res = await api.get('/lab-packages');
      setPackages(res.data.packages || []);
    } catch (_) {
    } finally {
      setPkgLoading(false);
    }
  }, []);

  useEffect(() => {
    if ((!isProvider && tab === 2) || (isProvider && showPackages)) {
      fetchPackages();
    }
  }, [tab, showPackages, isProvider, fetchPackages]);

  // ── fetch ──────────────────────────────────────────────────────────────
  const fetchLabs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (!isProvider && user?.id) params.patientId = user.id;
      if (isProvider && doctorProviderId) params.providerId = doctorProviderId;
      const res = await api.get('/labs', { params });
      setLabs(res.data.records || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load lab tests.');
    } finally {
      setLoading(false);
    }
  }, [isProvider, user, doctorProviderId]);

  useEffect(() => {
    fetchLabs();
  }, [fetchLabs]);

  // ── SSE: auto-refresh when the lab updates any result ─────────────────
  useEffect(() => {
    if (!user?.id) return;
    const token = localStorage.getItem('token') || '';
    const es = new EventSource(`/api/labs/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('lab_result_updated', () => {
      fetchLabs();
    });
    return () => es.close();
  }, [user?.id, fetchLabs]);


  const displayed = labs.filter((lab) => {
    if (filterStatus && lab.status !== filterStatus) return false;
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      return (
        (lab.name || '').toLowerCase().includes(q) ||
        (lab.patient_name || String(lab.patient_id || '')).toLowerCase().includes(q) ||
        (lab.result || '').toLowerCase().includes(q) ||
        (lab.assigned_lab_provider_name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── group patient labs by appointment ────────────────────────────────────
  const labsByAppointment = useMemo(() => {
    const map = new Map();
    displayed.forEach((lab) => {
      const key = lab.appointment_id ?? '__none__';
      if (!map.has(key)) map.set(key, { meta: lab, tests: [] });
      map.get(key).tests.push(lab);
    });
    return [...map.values()];
  }, [displayed]);

  // ── summary counts ─────────────────────────────────────────────────────
  const counts = {
    total:       labs.length,
    ordered:     labs.filter((l) => l.status === 'ordered').length,
    in_progress: labs.filter((l) => l.status === 'in_progress').length,
    completed:   labs.filter((l) => ['completed', 'delivered', 'resulted', 'reviewed'].includes(l.status)).length,
  };

  // ── order handlers ─────────────────────────────────────────────────────
  const handleOrderChange = (e) => {
    const { name, value } = e.target;
    setOrderForm((p) => ({ ...p, [name]: value }));
    if (orderErrors[name]) setOrderErrors((p) => ({ ...p, [name]: '' }));
  };

  const validateOrder = () => {
    const errs = {};
    if (!orderForm.patientId) errs.patientId = 'Patient ID is required.';
    if (!orderForm.name.trim()) errs.name = 'Test name is required.';
    return errs;
  };

  const handleOrderSubmit = async () => {
    const errs = validateOrder();
    if (Object.keys(errs).length) { setOrderErrors(errs); return; }
    setOrderSaving(true);
    try {
      await api.post('/labs', {
        patientId: parseInt(orderForm.patientId, 10),
        ...(doctorProviderId ? { providerId: doctorProviderId } : {}),
        name: orderForm.name,
        visitDate: orderForm.visitDate || null,
        notes: orderForm.notes || null,
        status: orderForm.status,
        ...(selectedMasterTest ? {
          testMasterId: selectedMasterTest.id,
          units: selectedMasterTest.default_unit || null,
          normalRange: (selectedMasterTest.default_range_low != null && selectedMasterTest.default_range_high != null)
            ? `${selectedMasterTest.default_range_low}–${selectedMasterTest.default_range_high}`
            : (selectedMasterTest.default_ref_text || null),
          typeData: Object.keys(typeData).length > 0 ? typeData : null,
        } : {}),
      });
      setOrderOpen(false);
      setOrderForm(EMPTY_ORDER);
      setSelectedMasterTest(null);
      setTypeData({});
      setCatSearch('');
      fetchLabs();
    } catch (err) {
      setOrderErrors({ submit: err.response?.data?.error || 'Failed to create lab order.' });
    } finally {
      setOrderSaving(false);
    }
  };

  // ── result handlers ────────────────────────────────────────────────────
  const openResult = (lab) => {
    setResultTarget(lab);
    setResultForm({
      result:      lab.result      || '',
      units:       lab.units       || '',
      normalRange: lab.normal_range || '',
      status:      lab.status === 'ordered' ? 'completed' : lab.status,
      notes:       lab.notes       || '',
    });
    setResultOpen(true);
  };

  const handleResultChange = (e) => {
    const { name, value } = e.target;
    setResultForm((p) => ({ ...p, [name]: value }));
  };

  const handleResultSubmit = async () => {
    if (!resultTarget) return;
    setResultSaving(true);
    try {
      await api.put(`/labs/${resultTarget.id}`, {
        result:      resultForm.result      || null,
        units:       resultForm.units       || null,
        normalRange: resultForm.normalRange || null,
        status:      resultForm.status,
        notes:       resultForm.notes       || null,
      });
      setResultOpen(false);
      setResultTarget(null);
      fetchLabs();
    } catch (err) {
      console.error(err);
    } finally {
      setResultSaving(false);
    }
  };

  // ── request lab consent handler ──────────────────────────────────────
  const handleRequestConsent = async (lab) => {
    if (!doctorProviderId) {
      setError('Your provider profile could not be found. Please contact your administrator.');
      return;
    }
    setConsentSending((p) => ({ ...p, [lab.id]: true }));
    try {
      await api.post('/lab-consent', {
        patientId:     lab.patient_id,
        doctorId:      doctorProviderId,
        appointmentId: lab.appointment_id || null,
        labIds:        [lab.id],
      });
      setConsentSuccess((p) => ({ ...p, [lab.id]: true }));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send lab consent request.');
    } finally {
      setConsentSending((p) => ({ ...p, [lab.id]: false }));
    }
  };

  // ── delete handler ─────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/labs/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchLabs();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteLoading(false);
    }
  };

  // ── result vs normal-range helper ─────────────────────────────────────
  // Tries to parse "result" and "normalRange" as numeric to flag high/low.
  // Falls back to a neutral display when values are non-numeric (e.g. "Positive").
  const resultBadge = (result, normalRange, units) => {
    if (!result) return <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>Pending</Typography>;

    // Try numeric comparison
    const numResult = parseFloat(result);
    let flag = null; // null | 'high' | 'low' | 'normal'
    if (!isNaN(numResult) && normalRange) {
      const rangeParts = String(normalRange).replace(/\s/g, '').split(/[-–]/);
      if (rangeParts.length === 2) {
        const lo = parseFloat(rangeParts[0]);
        const hi = parseFloat(rangeParts[1]);
        if (!isNaN(lo) && !isNaN(hi)) {
          if (numResult < lo) flag = 'low';
          else if (numResult > hi) flag = 'high';
          else flag = 'normal';
        }
      }
    }

    const colorMap = { high: '#C62828', low: '#1565C0', normal: '#2E7D32', null: NAVY };
    const bgMap    = { high: '#FFEBEE', low: '#E3F2FD', normal: '#E8F5E9', null: '#F5F5F5' };
    const labelMap = { high: '↑ HIGH', low: '↓ LOW', normal: '✓', null: null };

    return (
      <Box sx={{ display: 'inline-flex', alignItems: 'baseline', gap: 0.75 }}>
        <Typography
          variant="body2"
          fontWeight={700}
          sx={{
            color: colorMap[flag],
            bgcolor: bgMap[flag],
            px: 0.75,
            py: 0.25,
            borderRadius: 1,
            fontFamily: 'monospace',
            fontSize: '0.85rem',
          }}
        >
          {result}{units ? ` ${units}` : ''}
        </Typography>
        {flag && flag !== 'normal' && (
          <Typography variant="caption" fontWeight={700} sx={{ color: colorMap[flag] }}>
            {labelMap[flag]}
          </Typography>
        )}
        {flag === 'normal' && (
          <Typography variant="caption" sx={{ color: '#2E7D32' }}>✓ Normal</Typography>
        )}
      </Box>
    );
  };

  // ── render ─────────────────────────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh', py: 3 }}>
      <Container maxWidth="xl">

        {/* ── header ── */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ScienceIcon sx={{ fontSize: 32, color: PURPLE }} />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY }}>Lab Tests</Typography>
              <Typography variant="body2" sx={{ color: GRAY }}>
                {isProvider ? 'Manage diagnostic orders and enter results' : 'View your lab test results'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Tooltip title="Refresh">
              <IconButton onClick={fetchLabs} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            {isProvider && (
              <Button
                variant="outlined"
                startIcon={<SearchIcon />}
                onClick={() => { setTraceOpen(true); setTraceInput(''); setTraceResult(null); setTraceError(''); }}
                sx={{ fontWeight: 600, borderRadius: 2, borderColor: NAVY, color: NAVY }}
              >
                Trace APMT
              </Button>
            )}
            {isProvider && (
              <Button
                variant={showPackages ? 'contained' : 'outlined'}
                startIcon={<LocalOfferIcon />}
                onClick={() => setShowPackages((v) => !v)}
                sx={showPackages
                  ? { bgcolor: TEAL, '&:hover': { bgcolor: '#004D40' }, fontWeight: 600, borderRadius: 2 }
                  : { fontWeight: 600, borderRadius: 2, borderColor: TEAL, color: TEAL }}
              >
                {showPackages ? 'Back to Tests' : 'Lab Packages'}
              </Button>
            )}
            {isProvider && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setOrderOpen(true)}
                sx={{ bgcolor: PURPLE, '&:hover': { bgcolor: '#4A148C' }, fontWeight: 600, borderRadius: 2 }}
              >
                Order Lab Test
              </Button>
            )}
          </Box>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* ── Patient Tabs ── */}
        {!isProvider && (
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{ mb: 3, borderBottom: `2px solid ${TEAL_LIGHT}` }}
            TabIndicatorProps={{ style: { backgroundColor: TEAL } }}
          >
            <Tab label={`My Lab Tests (${labs.length})`} sx={{ fontWeight: 700 }} />
            <Tab
              label={pendingConsentCount > 0 ? `Lab Consent (${pendingConsentCount} pending)` : 'Lab Consent'}
              sx={{ fontWeight: 700, color: pendingConsentCount > 0 ? '#E65100' : undefined }}
            />
            <Tab
              icon={<LocalOfferIcon sx={{ fontSize: 16 }} />}
              iconPosition="start"
              label="Browse Lab Packages"
              sx={{ fontWeight: 700 }}
            />
          </Tabs>
        )}

        {/* ── Patient Tab 1: Lab Consent ── */}
        {!isProvider && tab === 1 && <LabConsent embedded />}

        {/* ── Patient Tab 2 / Provider toggle: Lab Packages ── */}
        {((!isProvider && tab === 2) || (isProvider && showPackages)) && (
          <LabPackagesView
            packages={packages}
            loading={pkgLoading}
            search={pkgSearch}
            onSearchChange={setPkgSearch}
            onRefresh={fetchPackages}
            isProvider={isProvider}
          />
        )}

        {/* ── Stats + Filters + Lab list — providers always; patients on Tab 0 only ── */}
        {(isProvider || tab === 0) && !showPackages && (<>

        {/* ── summary stats ── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Total',       value: counts.total,       color: NAVY,      bg: '#fff' },
            { label: 'Ordered',     value: counts.ordered,     color: '#1565C0', bg: '#E3F2FD' },
            { label: 'In Progress', value: counts.in_progress, color: '#E65100', bg: '#FFF3E0' },
            { label: 'Completed',   value: counts.completed,   color: '#2E7D32', bg: '#E8F5E9' },
          ].map((s) => (
            <Grid item xs={6} sm={3} key={s.label}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid #E8EDF2', bgcolor: s.bg, textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: s.color }}>{s.value}</Typography>
                <Typography variant="caption" sx={{ color: GRAY }}>{s.label}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {/* ── filters ── */}
        <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E8EDF2', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <FilterIcon sx={{ color: GRAY }} />
          <TextField
            size="small"
            placeholder="Search test name, patient, result, diagnostic center…"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            sx={{ minWidth: { xs: 'unset', sm: 240 }, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: GRAY }} /></InputAdornment> }}
          />
          <TextField
            select size="small" label="Status" value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)} sx={{ minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <MenuItem key={k} value={k}>{v.label}</MenuItem>
            ))}
          </TextField>
          {(filterStatus || filterSearch) && (
            <Button size="small" onClick={() => { setFilterStatus(''); setFilterSearch(''); }}>
              Clear
            </Button>
          )}
        </Paper>

        {/* ── content ── */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: PURPLE }} />
          </Box>
        ) : displayed.length === 0 ? (
          <Paper elevation={0} sx={{ p: 6, borderRadius: 3, border: '1px solid #E8EDF2', textAlign: 'center' }}>
            <ScienceIcon sx={{ fontSize: 56, color: '#E0E0E0', mb: 2 }} />
            <Typography variant="h6" sx={{ color: GRAY, mb: 1 }}>No lab tests found</Typography>
            <Typography variant="body2" sx={{ color: GRAY }}>
              {isProvider ? 'Use "Order Lab Test" to create a new test order.' : 'Your lab results will appear here once ordered by your doctor.'}
            </Typography>
          </Paper>
        ) : isProvider ? (
          /* ──────── PROVIDER TABLE VIEW ──────── */
          <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8EDF2' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: TEAL_LIGHT }}>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Test Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Patient</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Appt #</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Diagnostic Center</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Visit Date</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Result (units)</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Normal Range</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY, textAlign: 'right' }}>Actions</TableCell>
                  {/* Send = Request Lab Consent */}
                </TableRow>
              </TableHead>
              <TableBody>
                {displayed.map((lab) => (
                  <TableRow key={lab.id} hover>
                    <TableCell sx={{ fontWeight: 600, color: NAVY }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ScienceIcon sx={{ fontSize: 16, color: PURPLE }} />
                        {lab.name}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.patient_name || lab.patient_id}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.appointment_number || (lab.appointment_id ? `#${lab.appointment_id}` : '—')}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.assigned_lab_provider_name || '—'}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.visit_date ? new Date(lab.visit_date).toLocaleDateString() : '—'}</TableCell>
                    <TableCell>{statusChip(lab.status)}</TableCell>
                    <TableCell>{resultBadge(lab.result, lab.normal_range, lab.units)}</TableCell>
                    <TableCell sx={{ color: GRAY, fontSize: '0.8rem' }}>{lab.normal_range || '—'}</TableCell>
                    <TableCell sx={{ textAlign: 'right' }}>
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Enter / Update Result">
                          <IconButton size="small" onClick={() => openResult(lab)} sx={{ color: TEAL }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {(() => {
                          const labDate = lab.visit_date || lab.created_at;
                          const isPreCutoffCompleted =
                            lab.status === 'completed' &&
                            labDate &&
                            new Date(labDate) < new Date('2026-04-13');
                          const consentTooltip = consentSuccess[lab.id]
                            ? 'Consent request sent!'
                            : isPreCutoffCompleted
                              ? 'Consent not available — appointment served and completed before 13 Apr 2026'
                              : 'Send Lab Consent Request to Patient';
                          return (
                        <Tooltip title={consentTooltip}>
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleRequestConsent(lab)}
                              disabled={!!consentSending[lab.id] || !!consentSuccess[lab.id] || !doctorProviderId || isPreCutoffCompleted}
                              sx={{ color: consentSuccess[lab.id] ? '#2E7D32' : '#1565C0' }}
                            >
                              {consentSending[lab.id]
                                ? <CircularProgress size={16} />
                                : consentSuccess[lab.id]
                                  ? <CheckCircleIcon fontSize="small" />
                                  : <SendIcon fontSize="small" />}
                            </IconButton>
                          </span>
                        </Tooltip>
                          );
                        })()}
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => setDeleteTarget(lab)} sx={{ color: '#c62828' }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          /* ── Patient grouped by appointment ── */
          <Stack spacing={3}>
            {labsByAppointment.map(({ meta, tests }, gIdx) => (
              <Paper key={meta.appointment_id || `none-${gIdx}`} elevation={1} sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid #E8EDF2' }}>
                {/* Group header */}
                <Box sx={{ bgcolor: NAVY, color: 'white', px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <ScienceIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  <Typography variant="subtitle2" fontWeight={700}>
                    {meta.appointment_id
                      ? `Appointment #${meta.appointment_number || meta.appointment_id}`
                      : 'Other Tests'}
                  </Typography>
                  {meta.visit_date && (
                    <Chip
                      label={`Visit: ${new Date(meta.visit_date).toLocaleDateString()}`}
                      size="small"
                      sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 600 }}
                    />
                  )}
                  {meta.doctor_name && (
                    <Chip
                      label={`Dr. ${meta.doctor_name}`}
                      size="small"
                      sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: 'white' }}
                    />
                  )}
                  {meta.department_name && (
                    <Chip
                      label={meta.department_name}
                      size="small"
                      sx={{ bgcolor: 'rgba(77,208,225,0.2)', color: '#4DD0E1' }}
                    />
                  )}
                  {meta.hospital_name && (
                    <Chip
                      label={meta.hospital_name}
                      size="small"
                      sx={{ bgcolor: 'rgba(77,208,225,0.15)', color: '#4DD0E1' }}
                    />
                  )}
                  <Chip
                    label={`${tests.length} test${tests.length !== 1 ? 's' : ''}`}
                    size="small"
                    sx={{ bgcolor: 'rgba(106,27,154,0.2)', color: '#CE93D8', ml: 'auto', fontWeight: 700 }}
                  />
                </Box>

                {/* Tests table */}
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: TEAL_LIGHT }}>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Test</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Result</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Units</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Normal Range</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Diagnostic Center</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>Notes</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tests.map((lab, idx) => {
                      const _impVal = lab.type_data?.impression || lab.type_data?.interpretation || '';
                      const _isAbn = /abnormal/i.test(String(_impVal));
                      return (
                      <React.Fragment key={lab.id}>
                      <TableRow sx={{ bgcolor: _isAbn ? '#fff5f5' : (idx % 2 === 0 ? 'white' : '#FAFAFA'), ...(_isAbn ? { borderLeft: '3px solid #c62828' } : {}) }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <ScienceIcon sx={{ fontSize: 14, color: PURPLE, flexShrink: 0 }} />
                            <Typography variant="body2" fontWeight={600}>{lab.name}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{statusChip(lab.status)}</TableCell>
                        <TableCell>{resultBadge(lab.result, lab.normal_range, lab.units)}</TableCell>
                        <TableCell sx={{ color: GRAY, fontSize: '0.8rem' }}>{lab.units || '—'}</TableCell>
                        <TableCell sx={{ color: GRAY, fontSize: '0.8rem' }}>{lab.normal_range || '—'}</TableCell>
                        <TableCell sx={{ color: GRAY, fontSize: '0.8rem' }}>{lab.assigned_lab_provider_name || '—'}</TableCell>
                        <TableCell sx={{ color: GRAY, fontSize: '0.8rem', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {lab.notes || '—'}
                        </TableCell>
                      </TableRow>
                      {lab.type_data && typeof lab.type_data === 'object' && Object.keys(lab.type_data).filter((k) => lab.type_data[k] !== '' && lab.type_data[k] !== null && lab.type_data[k] !== undefined).length > 0 && (
                        <TableRow sx={{ bgcolor: _isAbn ? '#fff5f5' : (idx % 2 === 0 ? '#fafffe' : '#f5f9f8') }}>
                          <TableCell colSpan={7} sx={{ pt: 0.5, pb: 1, pl: 5 }}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                              {Object.entries(lab.type_data).filter(([, v]) => v !== '' && v !== null && v !== undefined).map(([k, v]) => {
                                const chipAbn = (k === 'impression' || k === 'interpretation') && /abnormal/i.test(String(v));
                                return (
                                <Chip key={k} size="small" variant="outlined"
                                  label={`${k.replace(/_/g, ' ')}: ${v === true ? 'Yes' : v === false ? 'No' : v}`}
                                  sx={{ fontSize: '0.7rem', height: 22, color: chipAbn ? '#c62828' : '#546e7a', borderColor: chipAbn ? '#f5c6c6' : '#b2dfdb', bgcolor: chipAbn ? '#fdecea' : 'transparent', fontWeight: chipAbn ? 700 : 400 }}
                                />
                              )})}
                            </Box>
                          </TableCell>
                        </TableRow>
                      )}
                      </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </Paper>
            ))}
          </Stack>
        )}
        </>)}
      </Container>

      {/* ═══════════════ ORDER LAB TEST DIALOG ═══════════════ */}
      <Dialog
        open={orderOpen}
        onClose={() => { setOrderOpen(false); setOrderErrors({}); setSelectedMasterTest(null); setTypeData({}); setCatSearch(''); }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScienceIcon sx={{ color: PURPLE }} />
            Order Lab Test
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          {orderErrors.submit && <Alert severity="error" sx={{ mb: 2 }}>{orderErrors.submit}</Alert>}
          <Grid container spacing={2}>
            {/* Patient ID + Visit Date */}
            <Grid item xs={12} sm={6}>
              <TextField
                required fullWidth size="small"
                label="Patient ID (numeric)"
                name="patientId"
                type="number"
                value={orderForm.patientId}
                onChange={handleOrderChange}
                error={!!orderErrors.patientId}
                helperText={orderErrors.patientId}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth size="small" type="date"
                label="Visit Date"
                name="visitDate"
                value={orderForm.visitDate}
                onChange={handleOrderChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            {/* Catalogue test picker */}
            <Grid item xs={12}>
              <Typography variant="caption" sx={{ color: GRAY, fontWeight: 600, mb: 0.5, display: 'block' }}>
                Select from Test Catalogue
              </Typography>
              {catLoading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
                  <CircularProgress size={16} sx={{ color: PURPLE }} />
                  <Typography variant="caption" sx={{ color: GRAY }}>Loading catalogue…</Typography>
                </Box>
              ) : (
                <Box sx={{ border: '1px solid #E8EDF2', borderRadius: 1.5, p: 1.5 }}>
                  <TextField
                    size="small" fullWidth
                    placeholder="Search by test name or code…"
                    value={catSearch}
                    onChange={(e) => setCatSearch(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 16, color: GRAY }} /></InputAdornment> }}
                    sx={{ mb: 1 }}
                  />
                  <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                    {(() => {
                      const q = catSearch.toLowerCase();
                      const filtered = catalogue.filter((t) =>
                        !q || (t.name || '').toLowerCase().includes(q) || (t.code || '').toLowerCase().includes(q)
                      );
                      if (filtered.length === 0) {
                        return (
                          <Typography variant="caption" sx={{ color: GRAY, py: 1, display: 'block', textAlign: 'center' }}>
                            {catalogue.length === 0 ? 'No tests in catalogue yet' : 'No tests match your search'}
                          </Typography>
                        );
                      }
                      const groups = filtered.reduce((acc, t) => {
                        const cat = t.category || 'Other';
                        if (!acc[cat]) acc[cat] = [];
                        acc[cat].push(t);
                        return acc;
                      }, {});
                      return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([cat, tests]) => (
                        <Box key={cat}>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: GRAY, textTransform: 'uppercase', fontSize: '0.65rem', display: 'block', py: 0.5, borderBottom: '1px solid #E8EDF2', mb: 0.25 }}>
                            {cat}
                          </Typography>
                          {tests.map((t) => (
                            <Box
                              key={t.id}
                              onClick={() => {
                                setSelectedMasterTest(t);
                                setOrderForm((p) => ({ ...p, name: t.name }));
                                setTypeData(t.type_fields && typeof t.type_fields === 'object' ? { ...t.type_fields } : {});
                              }}
                              sx={{
                                py: 0.75, px: 1, cursor: 'pointer', borderRadius: 0.75,
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                bgcolor: selectedMasterTest?.id === t.id ? '#EDE7F6' : 'transparent',
                                '&:hover': { bgcolor: selectedMasterTest?.id === t.id ? '#EDE7F6' : '#F5F5F5' },
                              }}
                            >
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedMasterTest?.id === t.id ? 700 : 400, color: NAVY, fontSize: '0.85rem', lineHeight: 1.2 }}>
                                  {t.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: GRAY }}>
                                  {t.code}{t.turnaround_hours ? ` · TAT ${t.turnaround_hours}h` : ''}
                                </Typography>
                              </Box>
                              {t.cost != null && (
                                <Typography variant="caption" sx={{ color: TEAL, fontWeight: 700, flexShrink: 0, ml: 1 }}>
                                  ₹{Number(t.cost).toLocaleString('en-IN')}
                                </Typography>
                              )}
                            </Box>
                          ))}
                        </Box>
                      ));
                    })()}
                  </Box>
                </Box>
              )}
            </Grid>

            {/* Selected test chip + cost badge, or manual entry */}
            {selectedMasterTest ? (
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={`${selectedMasterTest.name}${selectedMasterTest.category ? ` (${selectedMasterTest.category})` : ''}`}
                    onDelete={() => { setSelectedMasterTest(null); setTypeData({}); setOrderForm((p) => ({ ...p, name: '' })); }}
                    size="small"
                    sx={{ bgcolor: '#EDE7F6', color: PURPLE, fontWeight: 700 }}
                  />
                  {selectedMasterTest.cost != null && (
                    <Chip
                      label={`₹${Number(selectedMasterTest.cost).toLocaleString('en-IN')}`}
                      size="small"
                      sx={{ bgcolor: TEAL_LIGHT, color: TEAL, fontWeight: 700 }}
                    />
                  )}
                </Box>
              </Grid>
            ) : (
              <Grid item xs={12}>
                <TextField
                  fullWidth size="small"
                  label="Test Name (manual entry)"
                  name="name"
                  value={orderForm.name}
                  onChange={handleOrderChange}
                  error={!!orderErrors.name}
                  helperText={orderErrors.name || 'Or select from catalogue above'}
                  placeholder="Enter test name"
                />
              </Grid>
            )}

            {/* Category-specific dynamic fields */}
            {selectedMasterTest && (() => {
              const dynFields = (Array.isArray(selectedMasterTest.type_fields) && selectedMasterTest.type_fields.length > 0)
                ? selectedMasterTest.type_fields
                : (selectedMasterTest.category ? CATEGORY_FIELDS[selectedMasterTest.category] || [] : []);
              return dynFields.length > 0 ? (
              <Grid item xs={12}>
                <Divider sx={{ mb: 1.5 }}>
                  <Typography variant="caption" sx={{ color: GRAY, fontWeight: 700, textTransform: 'uppercase', fontSize: '0.65rem' }}>
                    {selectedMasterTest.category} — order details
                  </Typography>
                </Divider>
                <Grid container spacing={1.5}>
                  {dynFields.map((field) => {
                    const val = typeData[field.key] ?? '';
                    if (field.type === 'boolean') {
                      return (
                        <Grid item xs={12} sm={6} key={field.key}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <input
                              type="checkbox"
                              id={`td-${field.key}`}
                              checked={!!typeData[field.key]}
                              onChange={(e) => setTypeData((p) => ({ ...p, [field.key]: e.target.checked }))}
                            />
                            <label htmlFor={`td-${field.key}`} style={{ fontSize: 13, color: NAVY }}>{field.label}</label>
                          </Box>
                        </Grid>
                      );
                    }
                    if (field.type === 'select') {
                      return (
                        <Grid item xs={12} sm={6} key={field.key}>
                          <TextField
                            select size="small" fullWidth
                            label={field.label}
                            value={val}
                            onChange={(e) => setTypeData((p) => ({ ...p, [field.key]: e.target.value }))}
                          >
                            <MenuItem value="">— not set —</MenuItem>
                            {field.options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                          </TextField>
                        </Grid>
                      );
                    }
                    return (
                      <Grid item xs={12} sm={6} key={field.key}>
                        <TextField
                          size="small" fullWidth
                          label={field.label}
                          type={field.type === 'number' ? 'number' : 'text'}
                          placeholder={field.placeholder || ''}
                          value={val}
                          onChange={(e) => setTypeData((p) => ({ ...p, [field.key]: e.target.value }))}
                        />
                      </Grid>
                    );
                  })}
                </Grid>
              </Grid>
              ) : null;
            })()}

            {/* Status + Notes */}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth select size="small"
                label="Initial Status"
                name="status"
                value={orderForm.status}
                onChange={handleOrderChange}
              >
                <MenuItem value="ordered">Ordered</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth multiline rows={2} size="small"
                label="Notes (optional)"
                name="notes"
                value={orderForm.notes}
                onChange={handleOrderChange}
                placeholder="Clinical indication, urgency, special instructions…"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setOrderOpen(false); setOrderErrors({}); setSelectedMasterTest(null); setTypeData({}); setCatSearch(''); }}>Cancel</Button>
          <Button
            variant="contained" onClick={handleOrderSubmit} disabled={orderSaving}
            sx={{ bgcolor: PURPLE, '&:hover': { bgcolor: '#4A148C' } }}
          >
            {orderSaving ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Create Order'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══════════════ ENTER RESULT DIALOG ═══════════════ */}
      <Dialog open={resultOpen} onClose={() => setResultOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
          Enter / Update Result
          {resultTarget && (
            <Typography variant="body2" sx={{ color: GRAY, fontWeight: 400 }}>{resultTarget.name}</Typography>
          )}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth size="small"
                label="Result Value"
                name="result"
                value={resultForm.result}
                onChange={handleResultChange}
                placeholder="e.g. 120, Positive, Normal"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth size="small"
                label="Units"
                name="units"
                value={resultForm.units}
                onChange={handleResultChange}
                placeholder="mg/dL"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth size="small"
                label="Normal Range"
                name="normalRange"
                value={resultForm.normalRange}
                onChange={handleResultChange}
                placeholder="70–100"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth select size="small"
                label="Status"
                name="status"
                value={resultForm.status}
                onChange={handleResultChange}
              >
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <MenuItem key={k} value={k}>{v.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth multiline rows={2} size="small"
                label="Notes"
                name="notes"
                value={resultForm.notes}
                onChange={handleResultChange}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResultOpen(false)}>Cancel</Button>
          <Button
            variant="contained" onClick={handleResultSubmit} disabled={resultSaving}
            sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#004D40' } }}
          >
            {resultSaving ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Save Result'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══════════════ DELETE CONFIRM DIALOG ═══════════════ */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700, color: '#c62828' }}>Delete Lab Test?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the test <strong>{deleteTarget?.name}</strong>?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="contained" color="error" onClick={handleDelete} disabled={deleteLoading}
          >
            {deleteLoading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══════════════ APMT TRACE DIALOG ═══════════════ */}
      <Dialog open={traceOpen} onClose={() => setTraceOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY, display: 'flex', alignItems: 'center', gap: 1 }}>
          <SearchIcon sx={{ color: PURPLE }} /> Trace Appointment Lab Journey
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                fullWidth size="small" label="Appointment Reference (e.g. APMT5672023025)"
                value={traceInput}
                onChange={(e) => setTraceInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if (e.key === 'Enter') handleTrace(); }}
                inputProps={{ style: { fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1 } }}
              />
              <Button variant="contained" onClick={handleTrace} disabled={tracing || !traceInput.trim()}
                sx={{ bgcolor: NAVY, '&:hover': { bgcolor: '#0d1520' }, whiteSpace: 'nowrap', fontWeight: 700 }}>
                {tracing ? <CircularProgress size={18} sx={{ color: 'white' }} /> : 'Trace'}
              </Button>
            </Stack>

            {traceError && <Alert severity="error">{traceError}</Alert>}

            {traceResult && !traceResult.found && (
              <Alert severity="warning">
                No appointment found for <strong>{traceResult.apmt}</strong>. Check the reference and try again.
              </Alert>
            )}

            {traceResult?.found && (() => {
              const { appointment: appt, labs, consentRequests, labOrders, summary } = traceResult;
              const statusColor = { served: '#2E7D32', scheduled: '#1565C0', cancelled: '#c62828', pending: '#E65100' };
              return (
                <Stack spacing={2}>
                  {/* Summary banner */}
                  <Paper elevation={0} sx={{ p: 1.5, bgcolor: summary.startsWith('No lab') ? '#FFF3E0' : '#E8F5E9', border: `1px solid ${summary.startsWith('No lab') ? '#FFB74D' : '#A5D6A7'}`, borderRadius: 2 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ color: summary.startsWith('No lab') ? '#E65100' : '#2E7D32' }}>
                      {summary}
                    </Typography>
                  </Paper>

                  {/* Appointment */}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ color: NAVY, mb: 1 }}>📅 Appointment</Typography>
                    <Paper elevation={0} sx={{ p: 2, border: '1px solid #E8EDF2', borderRadius: 2 }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                        <Chip label={appt.appointment_id} size="small" sx={{ fontFamily: 'monospace', fontWeight: 700, bgcolor: '#E3F2FD', color: '#1565C0' }} />
                        <Chip label={appt.status} size="small" sx={{ fontWeight: 700, bgcolor: '#E8F5E9', color: statusColor[appt.status] || GRAY }} />
                        {appt.type && <Chip label={appt.type} size="small" variant="outlined" />}
                      </Stack>
                      <Typography variant="body2"><strong>Patient:</strong> {appt.patient_name || `ID ${appt.patient_id}`} {appt.patient_email ? `(${appt.patient_email})` : ''}</Typography>
                      <Typography variant="body2"><strong>Doctor:</strong> {appt.doctor_name || `ID ${appt.doctor_id}`}</Typography>
                      {appt.department_name && <Typography variant="body2"><strong>Department:</strong> {appt.department_name}</Typography>}
                      <Typography variant="body2"><strong>Date:</strong> {new Date(appt.appointment_date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Typography>
                      {appt.reason && <Typography variant="body2"><strong>Reason:</strong> {appt.reason}</Typography>}
                    </Paper>
                  </Box>

                  {/* Labs ordered */}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ color: NAVY, mb: 1 }}>🧪 Labs Ordered ({labs.length})</Typography>
                    {labs.length === 0 ? (
                      <Alert severity="info" sx={{ fontSize: 13 }}>No lab tests ordered for this appointment.</Alert>
                    ) : (
                      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E8EDF2', borderRadius: 2 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: TEAL_LIGHT }}>
                              <TableCell sx={{ fontWeight: 700 }}>Test</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Result</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Assigned Lab</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {labs.map((l) => (
                              <TableRow key={l.id}>
                                <TableCell>{l.name}</TableCell>
                                <TableCell><Chip label={l.status} size="small" /></TableCell>
                                <TableCell sx={{ fontFamily: 'monospace' }}>{l.result ? `${l.result}${l.units ? ' ' + l.units : ''}` : '—'}</TableCell>
                                <TableCell sx={{ color: GRAY, fontSize: '0.8rem' }}>{l.assigned_lab_name || '—'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>

                  {/* Consent requests */}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ color: NAVY, mb: 1 }}>📋 Lab Consent Requests ({consentRequests.length})</Typography>
                    {consentRequests.length === 0 ? (
                      <Alert severity="warning" sx={{ fontSize: 13 }}>No lab consent request sent for this appointment. Use the <strong>"Lab Request"</strong> button on the Appointments page to send one.</Alert>
                    ) : (
                      <Stack spacing={1}>
                        {consentRequests.map((cr) => (
                          <Paper key={cr.id} elevation={0} sx={{ p: 1.5, border: '1px solid #E8EDF2', borderRadius: 2 }}>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                              <Typography variant="body2" fontWeight={700}>Request #{cr.id}</Typography>
                              <Chip label={cr.status} size="small" sx={{ fontWeight: 700 }} />
                            </Stack>
                            <Typography variant="caption" sx={{ color: GRAY }}>Sent: {new Date(cr.created_at).toLocaleString('en-IN')}</Typography>
                            {cr.selected_lab_name && <Typography variant="body2">Selected Lab: <strong>{cr.selected_lab_name}</strong></Typography>}
                            {cr.consent_given_at && <Typography variant="caption" sx={{ color: '#2E7D32' }}>Consented: {new Date(cr.consent_given_at).toLocaleString('en-IN')}</Typography>}
                            {cr.report_url && <Typography variant="body2"><a href={cr.report_url} target="_blank" rel="noopener noreferrer">View Report</a></Typography>}
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </Box>

                  {/* Lab orders */}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ color: NAVY, mb: 1 }}>🏥 Lab Portal Orders ({labOrders.length})</Typography>
                    {labOrders.length === 0 ? (
                      <Alert severity="info" sx={{ fontSize: 13 }}>No lab orders created in the lab portal for this appointment.</Alert>
                    ) : (
                      <Stack spacing={1}>
                        {labOrders.map((lo) => (
                          <Paper key={lo.id} elevation={0} sx={{ p: 1.5, border: '1px solid #E8EDF2', borderRadius: 2 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Typography variant="body2" fontWeight={700}>Order #{lo.id}</Typography>
                              <Chip label={lo.status} size="small" />
                              {lo.lab_provider_name && <Chip label={lo.lab_provider_name} size="small" variant="outlined" />}
                            </Stack>
                            <Typography variant="caption" sx={{ color: GRAY }}>{new Date(lo.created_at).toLocaleString('en-IN')}</Typography>
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </Box>
                </Stack>
              );
            })()}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTraceOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
