import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, MenuItem, Stack, CircularProgress, Box, Grid,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import '../styles/labportal.css';

// ── lifecycle ────────────────────────────────────────────────────────────────
const NEXT_STATUS = { new: 'collected', collected: 'review', review: 'completed' };
const ORDER_STEPS = ['new', 'collected', 'review', 'completed'];
const EMPTY_RESULT = { result: '', units: '', normalRange: '', status: 'resulted', notes: '', priority: 'normal', typeData: {} };

// ── inline stepper shown on each order card in the queue ─────────────────────
const STEP_LABELS = {
  new:       'Awaiting Sample',
  collected: 'Sample Collected',
  review:    'Under Review',
  completed: 'Completed',
};
function MiniStepper({ status }) {
  const stepIdx = ORDER_STEPS.indexOf(status);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginTop: 10 }}>
      {ORDER_STEPS.map((step, i) => {
        const done    = i < stepIdx;
        const current = i === stepIdx;
        const dotColor = done ? 'var(--lf-green-text)' : current ? 'var(--lf-blue-text)' : 'var(--lf-border-med)';
        const lineColor = done ? 'var(--lf-green-text)' : 'var(--lf-border-med)';
        return (
          <React.Fragment key={step}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 60 }}>
              <div style={{
                width: 12, height: 12, borderRadius: '50%',
                background: dotColor,
                border: current ? '2px solid var(--lf-blue-text)' : '2px solid ' + dotColor,
                boxShadow: current ? '0 0 0 3px var(--lf-blue-bg, #e3f0ff)' : 'none',
                flexShrink: 0,
              }} />
              <div style={{
                fontSize: 10, marginTop: 4, textAlign: 'center', lineHeight: 1.2,
                color: done ? 'var(--lf-green-text)' : current ? 'var(--lf-blue-text)' : 'var(--lf-text-3)',
                fontWeight: current ? 600 : 400,
                whiteSpace: 'nowrap',
              }}>
                {STEP_LABELS[step]}
              </div>
            </div>
            {i < ORDER_STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 2, background: lineColor,
                marginBottom: 16, minWidth: 8,
              }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── category icons & colours for test catalogue ───────────────────────────────
const CATEGORY_META = {
  Hematology:       { icon: '🩸', bg: '#fdecea', color: '#c62828' },
  Biochemistry:     { icon: '🧪', bg: '#fff8e1', color: '#e65100' },
  Endocrinology:    { icon: '🦋', bg: '#f3e5f5', color: '#6a1b9a' },
  Microbiology:     { icon: '🦠', bg: '#e0f2f1', color: '#00695c' },
  Immunology:       { icon: '🛡️', bg: '#e8eaf6', color: '#283593' },
  Oncology:         { icon: '🎗️', bg: '#fce4ec', color: '#880e4f' },
  Radiology:        { icon: '🩻', bg: '#eceff1', color: '#37474f' },
  Urinalysis:       { icon: '💧', bg: '#e3f2fd', color: '#1565c0' },
  Cardiology:       { icon: '🫀', bg: '#ffebee', color: '#b71c1c' },
  Neurology:        { icon: '🧠', bg: '#ede7f6', color: '#4527a0' },
  Pulmonology:      { icon: '🫁', bg: '#e0f7fa', color: '#006064' },
  Gastroenterology: { icon: '🧫', bg: '#efebe9', color: '#4e342e' },
  Obstetrics:       { icon: '🤰', bg: '#fce4ec', color: '#ad1457' },
  Paediatrics:      { icon: '👶', bg: '#e1f5fe', color: '#0277bd' },
  Allergy:          { icon: '🌿', bg: '#f1f8e9', color: '#33691e' },
  Stool:            { icon: '🔬', bg: '#fbe9e7', color: '#bf360c' },
  Toxicology:       { icon: '⚗️', bg: '#fff3e0', color: '#bf360c' },
  Ophthalmology:    { icon: '👁️', bg: '#f9fbe7', color: '#558b2f' },
  Vitals:           { icon: '💓', bg: '#ffebee', color: '#c62828' },
  default:          { icon: '🧬', bg: '#f5f5f5', color: '#616161' },
};

// ── category-specific dynamic fields ─────────────────────────────────────────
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
    { key: 'sample_type',         label: 'Sample Type',              type: 'select', options: ['Serum', 'Plasma', 'Whole blood'] },
    { key: 'fasting_required',    label: 'Fasting Required',         type: 'boolean' },
    { key: 'time_of_collection',  label: 'Preferred Collection Time', type: 'select', options: ['Morning (8–10 AM)', 'Afternoon', 'Random'] },
  ],
  Microbiology:     [
    { key: 'specimen_type',    label: 'Specimen Type',            type: 'select', options: ['Blood', 'Urine', 'Sputum', 'Wound swab', 'Throat swab', 'Nasal swab', 'CSF', 'Stool', 'Pus'] },
    { key: 'culture_medium',   label: 'Culture Medium',           type: 'text',   placeholder: 'e.g. Blood agar, MacConkey' },
    { key: 'sensitivity_test', label: 'Include Sensitivity (C&S)', type: 'boolean' },
  ],
  Immunology:       [
    { key: 'sample_type', label: 'Sample Type',     type: 'select', options: ['Serum', 'Plasma', 'Whole blood'] },
    { key: 'tube_type',   label: 'Collection Tube', type: 'select', options: ['SST (Gold)', 'EDTA (Purple)'] },
  ],
  Oncology:         [
    { key: 'tumour_marker', label: 'Tumour Marker',  type: 'text',   placeholder: 'e.g. PSA, CEA, CA-125, AFP' },
    { key: 'sample_type',   label: 'Sample Type',    type: 'select', options: ['Serum', 'Plasma'] },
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
    { key: 'sample_type',  label: 'Sample Type',           type: 'select', options: ['Venous blood', 'Capillary blood', 'Urine', 'Stool'] },
    { key: 'age_at_test',  label: 'Patient Age at Test',   type: 'text',   placeholder: 'e.g. 3 years 2 months' },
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
    { key: 'sample_type',       label: 'Sample Type',        type: 'select', options: ['Serum', 'Urine', 'Whole blood', 'Hair', 'Saliva'] },
    { key: 'substance_tested',  label: 'Substance(s) Tested', type: 'text',   placeholder: 'e.g. Paracetamol, Opioids, Alcohol' },
  ],
  Ophthalmology:    [
    { key: 'test_variant', label: 'Test Type',  type: 'select', options: ['Visual acuity', 'Fundoscopy', 'OCT', 'Tonometry', 'Visual fields', 'Slit lamp'] },
    { key: 'laterality',   label: 'Eye(s)',     type: 'select', options: ['Right (OD)', 'Left (OS)', 'Both (OU)'] },
  ],
  Vitals:           [
    { key: 'measurement_site',  label: 'Measurement Site',  type: 'select', options: ['Right arm', 'Left arm', 'Both arms', 'Wrist', 'Finger'] },
    { key: 'clinical_context',  label: 'Clinical Context',  type: 'text',   placeholder: 'e.g. Baseline, post-exercise' },
  ],
};

// ── result fields keyed by test-name keywords (checked before CATEGORY_FIELDS) ─
const TEST_RESULT_FIELDS = {
  ecg: [
    { key: 'heart_rate',     label: 'Heart Rate (bpm)',      type: 'number', placeholder: 'e.g. 72' },
    { key: 'rhythm',         label: 'Rhythm',                type: 'select', options: ['Normal Sinus Rhythm', 'Sinus Tachycardia', 'Sinus Bradycardia', 'Sinus Arrhythmia', 'Atrial Fibrillation', 'Atrial Flutter', 'Junctional Rhythm', 'SVT', 'Ventricular Tachycardia', 'Ventricular Fibrillation', '1st Degree AV Block', '2nd Degree AV Block – Mobitz I', '2nd Degree AV Block – Mobitz II', 'Complete Heart Block (3rd Degree)', 'Paced Rhythm', 'Other'] },
    { key: 'pr_interval',    label: 'PR Interval (ms)',      type: 'number', placeholder: 'Normal: 120–200' },
    { key: 'qrs_duration',   label: 'QRS Duration (ms)',     type: 'number', placeholder: 'Normal: 80–120' },
    { key: 'qt_interval',    label: 'QT Interval (ms)',      type: 'number', placeholder: 'e.g. 420' },
    { key: 'qtc',            label: 'QTc (ms)',              type: 'number', placeholder: 'Normal <440 (M) <460 (F)' },
    { key: 'axis',           label: 'Electrical Axis',       type: 'select', options: ['Normal (–30° to +90°)', 'Left Axis Deviation', 'Right Axis Deviation', 'Extreme Axis Deviation'] },
    { key: 'st_changes',     label: 'ST Changes',            type: 'select', options: ['Normal', 'ST Elevation', 'ST Depression', 'ST Elevation + Depression'] },
    { key: 't_wave',         label: 'T Wave Changes',        type: 'select', options: ['Normal', 'T Wave Inversion', 'Peaked T Waves', 'Flat T Waves', 'Biphasic T Waves'] },
    { key: 'bbb',            label: 'Bundle Branch Block',   type: 'select', options: ['None', 'LBBB', 'RBBB', 'Incomplete LBBB', 'Incomplete RBBB', 'LAFB', 'LPFB'] },
    { key: 'ectopics',       label: 'Ectopics',              type: 'select', options: ['None', 'Occasional APCs', 'Frequent APCs', 'Occasional VPCs', 'Frequent VPCs', 'Bigeminy', 'Trigeminy', 'Couplets'] },
    { key: 'interpretation', label: 'ECG Interpretation',    type: 'text',   placeholder: 'e.g. Normal ECG / Abnormal — ST elevation in V1-V4' },
  ],
  xray: [
    { key: 'view',               label: 'View / Projection',       type: 'select', options: ['PA (Postero-anterior)', 'AP (Antero-posterior)', 'Lateral', 'AP Erect', 'AP Supine', 'Decubitus'] },
    { key: 'lung_fields',        label: 'Lung Fields',             type: 'select', options: ['Clear', 'Haziness / Opacity', 'Consolidation', 'Pleural Effusion', 'Pneumothorax', 'Pulmonary Oedema', 'Nodule / Mass', 'Hyperinflation', 'Fibrosis'] },
    { key: 'cardiac_silhouette', label: 'Cardiac Silhouette',      type: 'select', options: ['Normal (CTR < 50%)', 'Mildly enlarged', 'Moderately enlarged', 'Grossly enlarged', 'Pericardial effusion'] },
    { key: 'mediastinum',        label: 'Mediastinum',             type: 'select', options: ['Normal', 'Widened', 'Shifted left', 'Shifted right'] },
    { key: 'hilar',              label: 'Hilar Shadows',           type: 'select', options: ['Normal', 'Prominent', 'Lymphadenopathy'] },
    { key: 'bony_cage',          label: 'Bony Cage / Ribs',        type: 'select', options: ['Normal', 'Rib fracture', 'Osteopenia', 'Scoliosis', 'Abnormal'] },
    { key: 'diaphragm',          label: 'Diaphragm',               type: 'select', options: ['Normal', 'Elevated right', 'Elevated left', 'Flattened', 'Subphrenic gas'] },
    { key: 'impression',         label: 'Radiologist Impression',  type: 'text',   placeholder: 'e.g. No active cardiopulmonary disease' },
  ],
  echo: [
    { key: 'ef',           label: 'EF — Ejection Fraction (%)', type: 'number', placeholder: 'e.g. 60' },
    { key: 'lvedd',        label: 'LVEDD (mm)',                  type: 'number', placeholder: 'e.g. 48' },
    { key: 'lvesd',        label: 'LVESD (mm)',                  type: 'number', placeholder: 'e.g. 30' },
    { key: 'ivs',          label: 'IVS Thickness (mm)',          type: 'number', placeholder: 'e.g. 9' },
    { key: 'pw',           label: 'PW Thickness (mm)',           type: 'number', placeholder: 'e.g. 9' },
    { key: 'lv_function',  label: 'LV Systolic Function',        type: 'select', options: ['Normal', 'Mildly reduced (EF 45–54%)', 'Moderately reduced (EF 30–44%)', 'Severely reduced (EF < 30%)'] },
    { key: 'wall_motion',  label: 'Wall Motion',                 type: 'select', options: ['Normal', 'Regional wall motion abnormality', 'Global hypokinesia', 'Akinesia', 'Dyskinesia', 'Aneurysm'] },
    { key: 'valves',       label: 'Valve Assessment',            type: 'text',   placeholder: 'e.g. MR mild, TR trivial, no AS/AR' },
    { key: 'pericardium',  label: 'Pericardium',                 type: 'select', options: ['Normal', 'Small pericardial effusion', 'Moderate effusion', 'Large effusion / Tamponade', 'Pericardial thickening'] },
    { key: 'impression',   label: 'Echo Impression',             type: 'text',   placeholder: 'e.g. Normal LV function, EF 60%, no RWMA' },
  ],
  cardiac_markers: [
    { key: 'troponin_i',     label: 'Troponin I (ng/mL)',                  type: 'number', placeholder: 'e.g. 0.02' },
    { key: 'troponin_t',     label: 'Troponin T (ng/mL)',                  type: 'number', placeholder: 'e.g. 0.01' },
    { key: 'ck_mb',          label: 'CK-MB (ng/mL)',                       type: 'number', placeholder: 'e.g. 5.0' },
    { key: 'pro_bnp',        label: 'pro-BNP / BNP (pg/mL)',               type: 'number', placeholder: 'e.g. 100' },
    { key: 'd_dimer',        label: 'D-Dimer (mg/L FEU)',                  type: 'number', placeholder: 'e.g. 0.5' },
    { key: 'myoglobin',      label: 'Myoglobin (ng/mL)',                   type: 'number', placeholder: 'e.g. 80' },
    { key: 'interpretation', label: 'Cardiac Biomarker Interpretation',    type: 'text',   placeholder: 'e.g. Elevated Troponin I — acute MI not excluded' },
  ],
};

/** Returns TEST_RESULT_FIELDS entry if the test name matches a known keyword. */
function getTestResultFields(testName) {
  if (!testName) return null;
  const n = testName.toLowerCase();
  if (n.includes('ecg') || n.includes('electrocardiogram')) return TEST_RESULT_FIELDS.ecg;
  if (n.includes('x-ray') || n.includes('xray') || n.includes('x ray')) return TEST_RESULT_FIELDS.xray;
  if (n.includes('echo') || n.includes('echocardiogram')) return TEST_RESULT_FIELDS.echo;
  if (n.includes('cardiac marker') || n.includes('troponin') || n.includes('ck-mb')) return TEST_RESULT_FIELDS.cardiac_markers;
  return null;
}

// ── small helpers ────────────────────────────────────────────────────────────
function fmt(dt) {
  if (!dt) return 'n/a';
  return new Date(dt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function fmtDate(dt) {
  if (!dt) return 'n/a';
  return new Date(dt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function parseRange(str) {
  if (!str) return null;
  const m = String(str).replace(/\s/g, '').match(/^([\d.]+)[-\u2013]([\d.]+)$/);
  return m ? { lo: parseFloat(m[1]), hi: parseFloat(m[2]) } : null;
}
function rangeFlag(value, normalRange) {
  const r = parseRange(normalRange);
  if (!r) return null;
  const n = parseFloat(value);
  if (isNaN(n)) return null;
  if (n < r.lo) return 'low';
  if (n > r.hi) return 'high';
  return 'normal';
}

// ── pure sub-components ──────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const { t } = useTranslation();
  const cls = {
    new: 'lf-badge-new', collected: 'lf-badge-collected',
    review: 'lf-badge-review', completed: 'lf-badge-completed',
    cancelled: 'lf-badge-cancelled',
    ordered: 'lf-badge-new', in_progress: 'lf-badge-collected',
    resulted: 'lf-badge-review', reviewed: 'lf-badge-completed',
    delivered: 'lf-badge-completed',
  }[status] || 'lf-badge-rx';
  const label = {
    new: t('lp.status.awaitingSample'), collected: t('lp.status.sampleCollected'), review: t('lp.status.inReview'),
    completed: t('lp.status.completed'), cancelled: t('lp.status.cancelled'),
    ordered: t('lp.status.ordered'), in_progress: t('lp.status.inProgress'),
    resulted: t('lp.status.resulted'), reviewed: t('lp.status.reviewed'), delivered: t('lp.status.delivered'),
  }[status] || status;
  return <span className={`lf-badge ${cls}`}>{label}</span>;
}

function PriorityBadge({ priority }) {
  if (!priority || priority === 'normal') return null;
  const cls = { high: 'lf-badge-high', urgent: 'lf-badge-high', critical: 'lf-badge-critical', low: 'lf-badge-low' }[priority] || 'lf-badge-rx';
  return <span className={`lf-badge ${cls}`} style={{ marginLeft: 6 }}>{priority}</span>;
}

function TriggerBadge({ trigger }) {
  const cls = `lf-trigger-${(trigger || 'manual').toLowerCase().replace(/\s+/g, '_')}`;
  return <span className={cls}>{trigger || 'manual'}</span>;
}

function RangeBar({ value, normalRange }) {
  const r = parseRange(normalRange);
  if (!r) return null;
  const n = parseFloat(value);
  if (isNaN(n)) return null;
  const pct = Math.min(100, Math.max(0, ((n - r.lo) / (r.hi - r.lo)) * 100));
  const color = n < r.lo ? 'var(--lf-blue-text)' : n > r.hi ? 'var(--lf-red-text)' : 'var(--lf-green-text)';
  return (
    <div className="lf-range-wrap">
      <span className="lf-range-edge">{r.lo}</span>
      <div className="lf-range-bar">
        <div className="lf-range-fill" />
        <div className="lf-range-marker" style={{ left: `${pct}%`, background: color, boxShadow: `0 0 0 2px ${color}33` }} />
      </div>
      <span className="lf-range-edge">{r.hi}</span>
    </div>
  );
}

function NavItem({ icon, label, active, badge, onClick }) {
  return (
    <div className={`lf-nav-item${active ? ' active' : ''}`} onClick={onClick}>
      <span style={{ fontSize: 15 }}>{icon}</span>
      <span style={{ flex: 1 }}>{label}</span>
      {badge > 0 && <span className="lf-nav-badge">{badge}</span>}
    </div>
  );
}

// ============================================================================
export default function LabPortal() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const NEXT_LABEL = { new: t('lp.advance.collect'), collected: t('lp.advance.review'), review: t('lp.advance.complete') };

  // provider
  const [labProvider, setLabProvider]         = useState(null);
  const [providerLoading, setProviderLoading] = useState(true);

  // data
  const [allLabs, setAllLabs]                         = useState([]);
  const [labOrders, setLabOrders]                     = useState([]);
  const [packages, setPackages]                       = useState([]);
  const [consentAssignments, setConsentAssignments]   = useState([]);
  const [catalogue, setCatalogue]                     = useState([]);
  const [auditLog, setAuditLog]                       = useState([]);

  // loading
  const [labsLoading, setLabsLoading]       = useState(false);
  const [ordersLoading, setOrdersLoading]   = useState(false);
  const [pkgsLoading, setPkgsLoading]       = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [auditLoading, setAuditLoading]     = useState(false);
  const [advancingOrder, setAdvancingOrder] = useState(null);

  // navigation
  const [view, setView]                     = useState('orderQueue');
  const [sidebarOpen, setSidebarOpen]       = useState(false);
  const [selectedOrder, setSelectedOrder]   = useState(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null); // full detail with audit

  // filters
  const [orderTab,     setOrderTab]     = useState('all');
  const [orderSearch,  setOrderSearch]  = useState('');
  const [auditDate,    setAuditDate]    = useState('');
  const [auditTrigger, setAuditTrigger] = useState('');
  const [patientQ,     setPatientQ]     = useState('');
  const [catSearch,    setCatSearch]    = useState('');
  const [catFilter,    setCatFilter]    = useState('');

  // result dialog
  const [resultOpen, setResultOpen] = useState(false);
  const [currentLab, setCurrentLab] = useState(null);
  const [resultForm, setResultForm] = useState(EMPTY_RESULT);
  const [saving,     setSaving]     = useState(false);
  const [saveError,  setSaveError]  = useState('');

  // upload dialog
  const [uploadOpen,    setUploadOpen]    = useState(false);
  const [uploadRequest, setUploadRequest] = useState(null);
  const [reportUrl,     setReportUrl]     = useState('');
  const [uploading,     setUploading]     = useState(false);
  const [uploadError,   setUploadError]   = useState('');

  // package modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg,   setEditingPkg]   = useState(null); // null = new
  const [pkgForm,      setPkgForm]      = useState({ name: '', description: '', price: '', badgeText: '', isFeatured: false, testIds: [] });
  const [pkgSaving,    setPkgSaving]    = useState(false);
  const [pkgError,     setPkgError]     = useState('');
  const [pkgTestSearch,    setPkgTestSearch]    = useState('');
  const [pkgTestCatFilter, setPkgTestCatFilter] = useState('');

  // profile edit
  const [profileForm,   setProfileForm]   = useState({ name: '', phone: '', address: '', city: '', state: '', zip_code: '', license_number: '', specialization: '', bio: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError,  setProfileError]  = useState('');
  const [profileSaved,  setProfileSaved]  = useState(false);

  // radiology AI
  const [dicomFile,       setDicomFile]       = useState(null);
  const [dicomPatientId,  setDicomPatientId]  = useState('');
  const [dicomAnalyzing,  setDicomAnalyzing]  = useState(false);
  const [dicomResult,     setDicomResult]     = useState(null);
  const [dicomError,      setDicomError]      = useState('');
  const [dicomDrag,       setDicomDrag]       = useState(false);
  const dicomAbortRef = useRef(null);

  // test catalogue add/edit modal
  const EMPTY_TEST_FORM = { name: '', code: '', category: '', cost: '', defaultUnit: '', defaultRangeLow: '', defaultRangeHigh: '', defaultRefText: '', turnaroundHours: '24', requiresPrescription: false, typeFields: {} };
  const [testModalOpen,  setTestModalOpen]  = useState(false);
  const [editingTest,    setEditingTest]    = useState(null); // null = new
  const [testForm,       setTestForm]       = useState(EMPTY_TEST_FORM);
  const [testSaving,     setTestSaving]     = useState(false);
  const [testError,      setTestError]      = useState('');

  const openAddTest = () => { setEditingTest(null); setTestForm(EMPTY_TEST_FORM); setTestError(''); setTestModalOpen(true); };
  const openEditTest = (t) => {
    setEditingTest(t);
    setTestForm({
      name: t.name || '',
      code: t.code || '',
      category: t.category || '',
      cost: t.cost != null ? String(t.cost) : '',
      defaultUnit: t.default_unit || '',
      defaultRangeLow: t.default_range_low != null ? String(t.default_range_low) : '',
      defaultRangeHigh: t.default_range_high != null ? String(t.default_range_high) : '',
      defaultRefText: t.default_ref_text || '',
      turnaroundHours: t.turnaround_hours != null ? String(t.turnaround_hours) : '24',
      requiresPrescription: !!t.requires_prescription,
      typeFields: Array.isArray(t.type_fields) ? t.type_fields : (CATEGORY_FIELDS[t.category] || []),
    });
    setTestError('');
    setTestModalOpen(true);
  };
  const saveTest = async () => {
    if (!testForm.name.trim() || !testForm.code.trim()) { setTestError('Name and Code are required.'); return; }
    setTestSaving(true); setTestError('');
    try {
      const payload = {
        name: testForm.name.trim(),
        code: testForm.code.trim(),
        category: testForm.category || null,
        cost: testForm.cost !== '' ? testForm.cost : null,
        defaultUnit: testForm.defaultUnit || null,
        defaultRangeLow: testForm.defaultRangeLow !== '' ? testForm.defaultRangeLow : null,
        defaultRangeHigh: testForm.defaultRangeHigh !== '' ? testForm.defaultRangeHigh : null,
        defaultRefText: testForm.defaultRefText || null,
        turnaroundHours: testForm.turnaroundHours ? parseInt(testForm.turnaroundHours, 10) : 24,
        requiresPrescription: testForm.requiresPrescription,
        typeFields: Array.isArray(testForm.typeFields) && testForm.typeFields.length > 0
          ? testForm.typeFields
          : (testForm.category && CATEGORY_FIELDS[testForm.category] ? CATEGORY_FIELDS[testForm.category] : []),
      };
      if (editingTest) {
        await api.put(`/lab-test-master/${editingTest.id}`, payload);
      } else {
        await api.post('/lab-test-master', payload);
      }
      setTestModalOpen(false);
      await loadCatalogue();
    } catch (e) {
      setTestError(e.response?.data?.error || 'Failed to save test.');
    } finally { setTestSaving(false); }
  };

  // ── Step 1: resolve lab provider record ───────────────────────────────────
  useEffect(() => {
    if (!user?.email) return;
    (async () => {
      setProviderLoading(true);
      try {
        const res = await api.get('/providers', { params: { type: 'lab', limit: 100 } });
        const providers = res.data?.providers || res.data || [];
        // Match strictly by email only — name-based matching caused cross-lab data leakage
        const match = providers.find(
          (p) => p.email?.toLowerCase() === user.email?.toLowerCase()
        );
        if (match) {
          if (!match.is_verified) {
            try {
              await api.put(`/providers/${match.id}`, { isVerified: true, is_active: true });
              setLabProvider({ ...match, is_verified: true });
            } catch (_) { setLabProvider(match); }
          } else {
            setLabProvider(match);
          }
        } else {
          const create = await api.post('/providers', {
            name: user.first_name || user.email,
            type: 'lab',
            email: user.email,
            phone: user.phone || '',
            is_verified: true,
            is_active: true,
          });
          setLabProvider(create.data?.provider || create.data);
        }
      } catch (_) {
        // profile load failed, non-fatal
      } finally {
        setProviderLoading(false);
      }
    })();
  }, [user]);

  // Sync profileForm whenever labProvider is first loaded or updated
  useEffect(() => {
    if (!labProvider) return;
    setProfileForm({
      name:           labProvider.name           || '',
      phone:          labProvider.phone          || '',
      address:        labProvider.address        || '',
      city:           labProvider.city           || '',
      state:          labProvider.state          || '',
      zip_code:       labProvider.zip_code       || '',
      license_number: labProvider.license_number || '',
      specialization: labProvider.specialization || '',
      bio:            labProvider.bio            || '',
    });
  }, [labProvider]);

  // ── data loaders ─────────────────────────────────────────────────────────
  const loadLabs = useCallback(async () => {
    setLabsLoading(true);
    try {
      const params = {};
      if (labProvider?.id) params.assignedLabProviderId = labProvider.id;
      const res = await api.get('/labs', { params });
      setAllLabs(res.data?.records || []);
    } catch (_) {}
    finally { setLabsLoading(false); }
  }, [labProvider]);

  const loadLabOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const params = { limit: 200 };
      if (labProvider?.id) params.labProviderId = labProvider.id;
      const res = await api.get('/lab-orders', { params });
      setLabOrders(res.data?.orders || []);
    } catch (_) {}
    finally { setOrdersLoading(false); }
  }, [labProvider]);

  const loadOrderDetail = useCallback(async (orderId) => {
    if (!orderId) return;
    try {
      const res = await api.get(`/lab-orders/${orderId}`);
      setSelectedOrderDetail(res.data);
      // Keep selectedOrder status in sync with any auto-advances
      setSelectedOrder((prev) => prev?.id === res.data.id ? { ...prev, status: res.data.status, updated_at: res.data.updated_at } : prev);
    } catch (_) {}
  }, []);

  const loadPackages = useCallback(async () => {
    setPkgsLoading(true);
    try {
      const res = await api.get('/lab-packages');
      setPackages(res.data?.packages || []);
    } catch (_) {}
    finally { setPkgsLoading(false); }
  }, []);

  const loadConsentAssignments = useCallback(async () => {
    setConsentLoading(true);
    try {
      const params = { status: 'consented' };
      if (labProvider?.id) params.labProviderId = labProvider.id;
      const res = await api.get('/lab-consent', { params });
      setConsentAssignments(res.data?.requests || []);
    } catch (_) {}
    finally { setConsentLoading(false); }
  }, [labProvider]);

  const loadCatalogue = useCallback(async () => {
    try {
      const res = await api.get('/lab-test-master');
      setCatalogue(res.data?.tests || []);
    } catch (_) {}
  }, []);

  const loadAuditLog = useCallback(async () => {
    setAuditLoading(true);
    try {
      const params = { limit: 200 };
      if (labProvider?.id) params.labProviderId = labProvider.id;
      if (auditDate)       params.date          = auditDate;
      if (auditTrigger)    params.trigger       = auditTrigger;
      const res = await api.get('/lab-orders/audit/log', { params });
      setAuditLog(res.data?.events || []);
    } catch (_) {}
    finally { setAuditLoading(false); }
  }, [labProvider, auditDate, auditTrigger]);

  // bootstrap
  useEffect(() => {
    if (!providerLoading && labProvider?.id) {
      loadLabs();
      loadLabOrders();
      loadPackages();
      loadCatalogue();
    }
  }, [providerLoading, labProvider, loadLabs, loadLabOrders, loadPackages, loadCatalogue]);

  // auto-load audit when view opens
  useEffect(() => {
    if ((view === 'auditLog' || view === 'labAnalytics') && labProvider?.id) loadAuditLog();
  }, [view, labProvider, loadAuditLog]);

  // advance order lifecycle
  const advanceOrder = async (order) => {
    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) return;
    setAdvancingOrder(order.id);
    try {
      await api.patch(`/lab-orders/${order.id}/status`, {
        status: nextStatus,
        actorLabel: labProvider?.name || user?.firstName,
        actorRole: 'lab',
        notes: `Advanced from ${order.status} to ${nextStatus}`,
      });
      loadLabOrders();
      loadOrderDetail(order.id);
    } catch (_) {}
    finally { setAdvancingOrder(null); }
  };

  // result dialog
  const openResultDialog = (lab) => {
    setCurrentLab(lab);
    setResultForm({
      result:      lab.result      || '',
      units:       lab.units       || '',
      normalRange: lab.normalRange || lab.normal_range || '',
      status:      lab.status === 'ordered' ? 'in_progress' : (lab.status || 'resulted'),
      notes:       lab.notes       || '',
      priority:    lab.priority    || 'normal',
      typeData:    (lab.type_data && typeof lab.type_data === 'object') ? lab.type_data : {},
    });
    setSaveError('');
    setResultOpen(true);
  };

  const handleSaveResult = async () => {
    if (!currentLab) return;
    setSaving(true); setSaveError('');
    try {
      await api.put(`/labs/${currentLab.id}`, {
        result:      resultForm.result,
        units:       resultForm.units,
        normalRange: resultForm.normalRange,
        status:      resultForm.status,
        notes:       resultForm.notes,
        priority:    resultForm.priority,
        typeData:    Object.keys(resultForm.typeData || {}).length > 0 ? resultForm.typeData : undefined,
      });
      setResultOpen(false);
      loadLabs();
      loadLabOrders();
      if (currentLab.lab_order_id) loadOrderDetail(currentLab.lab_order_id);
    } catch (e) {
      setSaveError(e.response?.data?.error || 'Failed to save. Please try again.');
    } finally { setSaving(false); }
  };

  // upload consent report
  const openUploadDialog = (assignment) => {
    setUploadRequest(assignment);
    setReportUrl(''); setUploadError(''); setUploadOpen(true);
  };
  const handleUploadReport = async () => {
    setUploading(true); setUploadError('');
    try {
      await api.post(`/lab-consent/${uploadRequest.id}/upload-report`, { reportUrl: reportUrl || null });
      setUploadOpen(false);
      loadLabs();
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Failed to upload report.');
    } finally { setUploading(false); }
  };

  // ── derived ───────────────────────────────────────────────────────────────
  const openOrdersCount   = labOrders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length;

  const filteredOrders = labOrders.filter((o) => {
    if (orderTab !== 'all' && o.status !== orderTab) return false;
    if (orderSearch) {
      const q = orderSearch.toLowerCase();
      return (
        (o.patient_name || '').toLowerCase().includes(q) ||
        String(o.id).includes(q) ||
        (o.test_name || o.notes || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const patientMap = {};
  labOrders.forEach((o) => {
    if (!o.patient_id) return;
    if (!patientMap[o.patient_id]) patientMap[o.patient_id] = { patient_id: o.patient_id, patient_name: o.patient_name, count: 0 };
    patientMap[o.patient_id].count++;
  });
  const allPatients      = Object.values(patientMap);
  const filteredPatients = patientQ
    ? allPatients.filter((p) => (p.patient_name || '').toLowerCase().includes(patientQ.toLowerCase()) || String(p.patient_id).includes(patientQ))
    : allPatients;

  const orderTests = selectedOrder
    ? allLabs.filter((l) => String(l.lab_order_id) === String(selectedOrder.id))
    : [];

  const newCount       = labOrders.filter((o) => o.status === 'new').length;
  const collectedCount = labOrders.filter((o) => o.status === 'collected').length;
  const reviewCount    = labOrders.filter((o) => o.status === 'review').length;
  const completedCount = labOrders.filter((o) => o.status === 'completed').length;

  // Derive the lab's own categories from the provider's specialization field
  const labCategories = labProvider?.specialization
    ? labProvider.specialization.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  // Category list for dropdowns — limited to lab's own categories when set
  const catCategories = labCategories.length > 0
    ? labCategories
    : [...new Set(catalogue.map((t) => t.category).filter(Boolean))];

  // Test catalogue filtered to lab's categories + search/filter
  const catFilteredTests = catalogue.filter((t) =>
    (labCategories.length === 0 || labCategories.includes(t.category)) &&
    (!catFilter || t.category === catFilter) &&
    (!catSearch  || (t.name || '').toLowerCase().includes(catSearch.toLowerCase()) || (t.code || '').toLowerCase().includes(catSearch.toLowerCase()))
  );

  // Packages filtered to only those whose tests overlap with the lab's categories
  const labFilteredPackages = labCategories.length === 0 ? packages : packages.filter((pkg) =>
    !pkg.tests || pkg.tests.length === 0 || pkg.tests.some((t) => labCategories.includes(t.category))
  );

  const filteredAudit = auditLog.filter((e) => {
    if (auditDate    && (e.created_at || e.timestamp || '').slice(0, 10) !== auditDate)  return false;
    if (auditTrigger && (e.trigger_type || '') !== auditTrigger)                         return false;
    return true;
  });

  // ─────────────────────────────────────────────────────────────────────────
  if (providerLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <CircularProgress size={32} />
      </div>
    );
  }

  const topbar = {
    orderQueue:    { title: t('lp.topbar.orderQueue'),    sub: t('lp.topbar.orderQueueSub', { count: labOrders.length }) },
    orderDetail:   { title: t('lp.topbar.orderDetail'),   sub: selectedOrder ? `#${selectedOrder.id} · ${selectedOrder.patient_name || ''}` : '' },
    packages:      { title: t('lp.topbar.packages'),      sub: t('lp.topbar.packagesSub', { count: packages.length }) },
    appointments:  { title: t('lp.topbar.appointments'),  sub: t('lp.topbar.appointmentsSub', { count: consentAssignments.length }) },
    patientSearch: { title: t('lp.topbar.patientSearch'), sub: t('lp.topbar.patientSearchSub', { count: filteredPatients.length }) },
    labAnalytics:  { title: t('lp.topbar.analytics'),     sub: t('lp.topbar.analyticsSub') },
    auditLog:      { title: t('lp.topbar.auditLog'),      sub: t('lp.topbar.auditLogSub') },
    catalogue:     { title: t('lp.topbar.catalogue'),     sub: t('lp.topbar.catalogueSub') },
    profile:       { title: t('lp.topbar.profile'),       sub: t('lp.topbar.profileSub') },
    radiologyAI:   { title: t('lp.topbar.radiologyAI'),   sub: t('lp.topbar.radiologyAISub') },
  }[view] || { title: t('lp.title'), sub: '' };

  // close sidebar whenever a nav item is clicked (no-op on desktop)
  const navigate = (viewName) => { setView(viewName); setSidebarOpen(false); };

  return (
    <div className="lf">

      {/* Mobile sidebar overlay */}
      <div
        className={`lf-sidebar-overlay${sidebarOpen ? ' lf-sidebar-overlay--visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* SIDEBAR */}
      <aside className={`lf-sidebar${sidebarOpen ? ' lf-sidebar--open' : ''}`}>
        <div className="lf-logo">
          <div className="lf-logo-name">&#9877; GEO-Lab Portal</div>
          <div className="lf-logo-sub">{labProvider?.name || user?.firstName || 'Lab'}</div>
          {labProvider?.specialization
            ? <div style={{ fontSize: 11, color: 'var(--lf-accent, #1976d2)', marginTop: 2, lineHeight: 1.3 }}>{labProvider.specialization}</div>
            : <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>{t('lp.noSpecialization')}</div>
          }
        </div>

        <div className="lf-nav-section">
          <div className="lf-nav-section-label">{t('lp.nav.orders')}</div>
          <NavItem icon="&#9776;" label={t('lp.nav.orderQueue')}  active={view === 'orderQueue' || view === 'orderDetail'} badge={openOrdersCount}   onClick={() => navigate('orderQueue')} />
          <NavItem icon="&#9646;" label={t('lp.nav.packages')}     active={view === 'packages'}                                                        onClick={() => navigate('packages')} />
        </div>

        <div className="lf-nav-section">
          <div className="lf-nav-section-label">{t('lp.nav.patients')}</div>
          <NavItem icon="&#128100;" label={t('lp.nav.patientSearch')} active={view === 'patientSearch'} onClick={() => navigate('patientSearch')} />
        </div>

        <div className="lf-nav-section">
          <div className="lf-nav-section-label">{t('lp.nav.reports')}</div>
          <NavItem icon="&#128202;" label={t('lp.nav.analytics')}   active={view === 'labAnalytics'} onClick={() => navigate('labAnalytics')} />
          <NavItem icon="&#128221;" label={t('lp.nav.auditLog')}     active={view === 'auditLog'}     onClick={() => navigate('auditLog')} />
          <NavItem icon="&#129516;" label={t('lp.nav.catalogue')}    active={view === 'catalogue'}    onClick={() => navigate('catalogue')} />
          <NavItem icon="&#129467;" label={t('lp.nav.radiologyAI')}  active={view === 'radiologyAI'}  onClick={() => navigate('radiologyAI')} />
        </div>

        <div className="lf-nav-section">
          <div className="lf-nav-section-label">{t('lp.nav.account')}</div>
          <NavItem icon="&#9881;" label={t('lp.nav.profile')} active={view === 'profile'} onClick={() => navigate('profile')} />
        </div>

        <div className="lf-sidebar-footer">
          <div style={{ padding: '8px 16px', cursor: 'pointer' }} onClick={() => navigate('profile')}>
            <div className="lf-text-xs lf-faint">{user?.email}</div>
            <div className="lf-text-sm lf-fw-500" style={{ marginTop: 2 }}>{labProvider?.city || 'Diagnostic Laboratory'}</div>
            {labProvider?.specialization && (
              <div className="lf-text-xs lf-faint" style={{ marginTop: 2 }}>{labProvider.specialization}</div>
            )}
            <div className="lf-text-xs" style={{ color: 'var(--lf-green-text)', marginTop: 2 }}>&#9679; {t('lp.onDuty')}</div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <div className="lf-main">

        {/* TOPBAR */}
        <div className="lf-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="lf-hamburger"
              aria-label="Toggle navigation"
              onClick={() => setSidebarOpen((o) => !o)}
            >&#9776;</button>
            <div>
              <div className="lf-topbar-title">{topbar.title}</div>
              <div className="lf-topbar-sub">{topbar.sub}</div>
            </div>
          </div>
          <div className="lf-topbar-actions">
            {view === 'orderDetail' && (
              <button className="lf-btn" onClick={() => setView('orderQueue')}>← {t('lp.topbar.backToQueue')}</button>
            )}
            {view === 'orderQueue' && (
              <button className="lf-btn lf-btn-primary" onClick={() => { loadLabOrders(); loadLabs(); }}>
                ↻ {t('lp.topbar.refresh')}
              </button>
            )}
            {view === 'auditLog' && (
              <button className="lf-btn lf-btn-primary" onClick={loadAuditLog}>↻ {t('lp.topbar.refresh')}</button>
            )}
            {view === 'packages' && (
              <button className="lf-btn lf-btn-primary" onClick={() => {
                setEditingPkg(null);
                setPkgForm({ name: '', description: '', price: '', badgeText: '', isFeatured: false, testIds: [] });
                setPkgError(''); setPkgTestSearch('');
                // Default category filter to lab's first specialization so only relevant tests show
                setPkgTestCatFilter(labCategories.length > 0 ? labCategories[0] : '');
                setPkgModalOpen(true);
              }}>+ {t('lp.topbar.newPackage')}</button>
            )}
          </div>
        </div>

        {/* CONTENT */}
        <div className="lf-content">

          {/* ORDER QUEUE */}
          {view === 'orderQueue' && (
            <div>
              <div className="lf-metrics-grid">
                {[
                  { label: t('lp.metric.allOrders'),     value: labOrders.length,              sub: t('lp.metric.total') },
                  { label: t('lp.metric.awaitingSample'),value: newCount,                       sub: t('lp.metric.new') },
                  { label: t('lp.metric.inProgress'),    value: collectedCount + reviewCount,   sub: t('lp.metric.collectedReview') },
                  { label: t('lp.metric.completed'),     value: completedCount,                 sub: t('lp.metric.done') },
                ].map((m) => (
                  <div key={m.label} className="lf-metric-card">
                    <div className="lf-metric-label">{m.label}</div>
                    <div className="lf-metric-value">{m.value}</div>
                    <div className="lf-metric-sub">{m.sub}</div>
                  </div>
                ))}
              </div>

              <div className="lf-tabs">
                {[
                  { id: 'all',       label: `${t('lp.tab.all')} (${labOrders.length})` },
                  { id: 'new',       label: `${t('lp.tab.awaiting')} (${newCount})` },
                  { id: 'collected', label: `${t('lp.tab.collected')} (${collectedCount})` },
                  { id: 'review',    label: `${t('lp.tab.inReview')} (${reviewCount})` },
                  { id: 'completed', label: `${t('lp.tab.completed')} (${completedCount})` },
                ].map((tab) => (
                  <div key={tab.id} className={`lf-tab${orderTab === tab.id ? ' active' : ''}`} onClick={() => setOrderTab(tab.id)}>
                    {tab.label}
                  </div>
                ))}
              </div>

              <div className="lf-filter-row">
                <input
                  className="lf-input lf-input-flex"
                  placeholder={t('lp.search.orders')}
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>

              {ordersLoading ? (
                <div className="lf-loading">{t('lp.loading.orders')}</div>
              ) : filteredOrders.length === 0 ? (
                <div className="lf-empty">
                  <div className="lf-empty-icon">&#128203;</div>
                  <div>{t('lp.empty.noOrders')}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="lf-card lf-card-hover"
                      style={{ padding: '14px 16px' }}
                      onClick={() => { setSelectedOrder(order); setSelectedOrderDetail(null); loadOrderDetail(order.id); setView('orderDetail'); }}
                    >
                      <div className="lf-flex-between">
                        <div>
                          <div style={{ fontWeight: 500, fontSize: 13 }}>
                            {order.patient_name || `Patient #${order.patient_id}`}
                          </div>
                          <div className="lf-text-xs lf-faint" style={{ marginTop: 2 }}>
                            Order #{order.id} &middot; {fmtDate(order.created_at)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <StatusBadge status={order.status} />
                          {NEXT_STATUS[order.status] && (
                            <button
                              className="lf-btn lf-btn-sm lf-btn-primary"
                              onClick={(e) => { e.stopPropagation(); advanceOrder(order); }}
                              disabled={advancingOrder === order.id}
                            >
                              {advancingOrder === order.id ? '...' : NEXT_LABEL[order.status]}
                            </button>
                          )}
                        </div>
                      </div>
                      <MiniStepper status={order.status} />
                      {order.notes && (
                        <div className="lf-text-xs lf-muted" style={{ marginTop: 6 }}>{order.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ORDER DETAIL */}
          {view === 'orderDetail' && selectedOrder && (
            <div className="lf-grid-2" style={{ alignItems: 'start' }}>
              <div>
                <div className="lf-card lf-mb-16">
                  <div className="lf-fw-500 lf-mb-12">Patient &amp; Order Info</div>
                  {[
                    { label: 'Patient',  value: selectedOrder.patient_name || `#${selectedOrder.patient_id}` },
                    { label: 'Order ID', value: `#${selectedOrder.id}` },
                    { label: 'Status',   value: <StatusBadge status={selectedOrder.status} /> },
                    { label: 'Created',  value: fmt(selectedOrder.created_at) },
                    { label: 'Updated',  value: fmt(selectedOrder.updated_at) },
                    { label: 'Notes',    value: selectedOrder.notes || '\u2014' },
                  ].map(({ label, value }) => (
                    <div key={label} className="lf-flex-between" style={{ padding: '6px 0', borderBottom: '0.5px solid var(--lf-border)' }}>
                      <span className="lf-text-xs lf-faint">{label}</span>
                      <span className="lf-text-sm" style={{ textAlign: 'right' }}>{value}</span>
                    </div>
                  ))}
                  {NEXT_STATUS[selectedOrder.status] && (
                    <button
                      className="lf-btn lf-btn-primary"
                      style={{ width: '100%', marginTop: 14 }}
                      onClick={() => advanceOrder(selectedOrder)}
                      disabled={advancingOrder === selectedOrder.id}
                    >
                      {advancingOrder === selectedOrder.id ? t('lp.advance.updating') : NEXT_LABEL[selectedOrder.status]}
                    </button>
                  )}
                </div>

                <div className="lf-card">
                  <div className="lf-fw-500 lf-mb-12">{t('lp.order.sampleLifecycle')}</div>
                  <div className="lf-timeline">
                    {ORDER_STEPS.map((step, i) => {
                      const liveStatus = selectedOrderDetail?.status || selectedOrder.status;
                      const stepIdx   = ORDER_STEPS.indexOf(liveStatus);
                      const doneThis  = i < stepIdx;
                      const isCurrent = i === stepIdx;
                      // Look up the exact timestamp from audit for this step
                      const audit = selectedOrderDetail?.audit || [];
                      const auditEntry = audit.find((a) => a.to_status === step);
                      const stageTime = auditEntry?.created_at ||
                        (step === 'new' ? selectedOrder.created_at : null) ||
                        (isCurrent ? (selectedOrderDetail?.updated_at || selectedOrder.updated_at) : null);
                      return (
                        <div key={step} className="lf-tl-item">
                          <div className={`lf-tl-dot${doneThis ? ' done' : isCurrent ? ' active' : ''}`} />
                          <div className="lf-tl-title" style={{
                            color: doneThis ? 'var(--lf-green-text)' : isCurrent ? 'var(--lf-blue-text)' : 'var(--lf-text-3)'
                          }}>
                            {{ new: t('lp.timeline.orderPlaced'), collected: t('lp.timeline.sampleCollected'), review: t('lp.timeline.underReview'), completed: t('lp.timeline.completed') }[step]}
                          </div>
                          <div className="lf-tl-time">
                            {(doneThis || isCurrent) ? (stageTime ? fmt(stageTime) : t('lp.metric.done')) : t('lp.timeline.pending')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lf-card">
                <div className="lf-flex-between lf-mb-12">
                  <div className="lf-fw-500">{t('lp.order.testResults')}</div>
                  <span className="lf-text-xs lf-faint">{orderTests.length} {t('lp.order.testsLinked')}</span>
                </div>
                {labsLoading ? (
                  <div className="lf-loading">{t('lp.loading.tests')}</div>
                ) : orderTests.length === 0 ? (
                  <div className="lf-empty">
                    <div className="lf-empty-icon">&#129514;</div>
                    <div className="lf-text-sm">{t('lp.order.noTests')}</div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {orderTests.map((lab) => {
                      const flag      = rangeFlag(lab.result, lab.normal_range || lab.normalRange);
                      const flagColor = { high: 'var(--lf-red-text)', low: 'var(--lf-blue-text)', normal: 'var(--lf-green-text)' }[flag] || 'var(--lf-text-1)';
                      const impressionVal = lab.type_data?.impression || lab.type_data?.interpretation || '';
                      const isAbnormal = /abnormal/i.test(String(impressionVal));
                      return (
                        <div key={lab.id} style={{ borderBottom: '0.5px solid var(--lf-border)', paddingBottom: 12, ...(isAbnormal ? { borderLeft: '3px solid #c62828', paddingLeft: 10, background: '#fff5f5', borderRadius: 4 } : {}) }}>
                          <div className="lf-flex-between">
                            <div className="lf-fw-500 lf-text-sm">{lab.name}</div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <StatusBadge status={lab.status} />
                              <PriorityBadge priority={lab.priority} />
                              <button className="lf-btn lf-btn-sm" onClick={() => openResultDialog(lab)}>
                                {lab.result ? t('lp.order.editResult') : t('lp.order.enterResult')}
                              </button>
                            </div>
                          </div>
                          {lab.result ? (
                            <div style={{ marginTop: 6 }}>
                              <span style={{ fontFamily: 'var(--lf-mono)', fontSize: 15, fontWeight: 500, color: flagColor }}>
                                {lab.result}{lab.units ? ` ${lab.units}` : ''}
                              </span>
                              {flag && flag !== 'normal' && (
                                <span style={{ marginLeft: 8, fontSize: 11, color: flagColor, fontWeight: 500 }}>
                                  {flag === 'high' ? '\u2191 HIGH' : '\u2193 LOW'}
                                </span>
                              )}
                              <RangeBar value={lab.result} normalRange={lab.normal_range || lab.normalRange} />
                              {lab.normal_range && (
                                <div className="lf-text-xs lf-faint" style={{ marginTop: 4 }}>
                                  Reference: {lab.normal_range}{lab.units ? ` ${lab.units}` : ''}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="lf-text-xs lf-faint lf-mt-4">Result pending</div>
                          )}
                          {lab.type_data && typeof lab.type_data === 'object' && Object.keys(lab.type_data).filter((k) => lab.type_data[k] !== '' && lab.type_data[k] !== null && lab.type_data[k] !== undefined).length > 0 && (() => {
                            const me = catalogue.find((t) => t.id === lab.test_master_id) || catalogue.find((t) => t.name?.toLowerCase() === lab.name?.toLowerCase());
                            const defs = (me && Array.isArray(me.type_fields)) ? me.type_fields : [];
                            return (
                              <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                {Object.entries(lab.type_data).filter(([, v]) => v !== '' && v !== null && v !== undefined).map(([k, v]) => {
                                  const def = defs.find((f) => f.key === k);
                                  const lbl = def ? def.label : k.replace(/_/g, ' ');
                                  const chipAbnormal = (k === 'impression' || k === 'interpretation') && /abnormal/i.test(String(v));
                                  return (
                                    <span key={k} style={{ fontSize: 11, background: chipAbnormal ? '#fdecea' : 'var(--lf-bg-2,#f0f4f8)', borderRadius: 4, padding: '2px 7px', color: chipAbnormal ? '#c62828' : 'var(--lf-text-2,#546e7a)', fontWeight: chipAbnormal ? 600 : 'inherit', border: chipAbnormal ? '1px solid #f5c6c6' : 'none' }}>
                                      <strong>{lbl}:</strong> {String(v === true ? 'Yes' : v === false ? 'No' : v)}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PACKAGES */}
          {view === 'packages' && (
            <div>
              {pkgsLoading ? (
                <div className="lf-loading">{t('lp.loading.packages')}</div>
              ) : labFilteredPackages.length === 0 ? (
                <div className="lf-empty">
                  <div className="lf-empty-icon">&#9646;</div>
                  <div>{t('lp.pkg.noPackages')}{labCategories.length > 0 ? ` (${labCategories.join(', ')})` : ''}</div>
                </div>
              ) : (
                <div className="lf-grid-3">
                  {labFilteredPackages.map((pkg) => {
                    const isFullBody    = /full\s*body/i.test(pkg.name || '');
                    const isHeartHealth = /heart\s*health/i.test(pkg.name || '');
                    const isCovidFlu    = /covid|flu\s*bundle/i.test(pkg.name || '');
                    const pkgImage = isFullBody ? '/fullbody.png' : isHeartHealth ? '/heart.png' : isCovidFlu ? '/flue.png' : null;
                    const pkgImgBg = isFullBody ? '#eef4ff' : isHeartHealth ? '#fff0f0' : isCovidFlu ? '#f0f7ff' : null;
                    return (
                    <div key={pkg.id} className="lf-pkg-card" style={{ opacity: pkg.is_active === false ? 0.55 : 1, overflow: 'hidden' }}>
                      {/* Package banner image */}
                      {pkgImage && (
                        <div style={{ margin: '-12px -12px 14px -12px', borderRadius: '8px 8px 0 0', overflow: 'hidden', height: 200, background: pkgImgBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img
                            src={pkgImage}
                            alt={pkg.name}
                            style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center', display: 'block', padding: '8px 0' }}
                          />
                        </div>
                      )}
                      {pkg.badge_text && (
                        <span className="lf-badge lf-badge-new" style={{ marginBottom: 8, display: 'inline-block' }}>{pkg.badge_text}</span>
                      )}
                      <div className="lf-pkg-name">{pkg.name}</div>
                      <div className="lf-pkg-count">{(pkg.tests || []).length} {t('lp.pkg.testsIncluded')}</div>
                      {pkg.description && (
                        <div className="lf-text-xs lf-muted lf-mt-4">{pkg.description}</div>
                      )}
                      <div className="lf-test-pills">
                        {(pkg.tests || []).map((t) => (
                          <span key={t.id || t.name} className="lf-test-pill">{t.name || t.code}</span>
                        ))}
                      </div>
                      <div className="lf-flex-between" style={{ marginTop: 12, alignItems: 'center' }}>
                        {pkg.price ? (
                          <div className="lf-text-sm lf-fw-500">&#8377;{pkg.price}</div>
                        ) : <div />}
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="lf-btn lf-btn-sm" onClick={() => {
                            setEditingPkg(pkg);
                            setPkgForm({
                              name: pkg.name || '',
                              description: pkg.description || '',
                              price: pkg.price || '',
                              badgeText: pkg.badge_text || '',
                              isFeatured: pkg.is_featured || false,
                              testIds: (pkg.tests || []).map((t) => String(t.id)),
                            });
                            setPkgError(''); setPkgTestSearch(''); setPkgTestCatFilter('');
                            setPkgModalOpen(true);
                          }}>{t('lp.pkg.edit')}</button>
                          <button
                            className="lf-btn lf-btn-sm"
                            style={{ color: pkg.is_active !== false ? '#c0392b' : '#27ae60', borderColor: pkg.is_active !== false ? '#c0392b' : '#27ae60' }}
                            onClick={async () => {
                              try {
                                await api.put(`/lab-packages/${pkg.id}`, { isActive: !pkg.is_active });
                                loadPackages();
                              } catch (_) {}
                            }}
                          >{pkg.is_active !== false ? t('lp.pkg.disable') : t('lp.pkg.enable')}</button>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PATIENT SEARCH */}
          {view === 'patientSearch' && (
            <div>
              <div className="lf-filter-row lf-mb-16">
                <input
                  className="lf-input lf-input-flex"
                  placeholder={t('lp.search.patients')}
                  value={patientQ}
                  onChange={(e) => setPatientQ(e.target.value)}
                  autoFocus
                />
              </div>
              {filteredPatients.length === 0 ? (
                <div className="lf-empty">
                  <div className="lf-empty-icon">&#128100;</div>
                  <div>{patientQ ? t('lp.empty.noMatch') : t('lp.empty.patients')}</div>
                </div>
              ) : (
                <div className="lf-grid-3">
                  {filteredPatients.map((p) => (
                    <div
                      key={p.patient_id}
                      className="lf-card lf-card-hover"
                      onClick={() => { setOrderSearch(p.patient_name || String(p.patient_id)); setView('orderQueue'); }}
                    >
                      <div style={{ fontSize: 26, marginBottom: 8 }}>&#128100;</div>
                      <div className="lf-fw-500">{p.patient_name || `Patient #${p.patient_id}`}</div>
                      <div className="lf-text-xs lf-faint lf-mt-4">ID: {p.patient_id}</div>
                      <div className="lf-text-xs lf-muted lf-mt-4">
                        {p.count} order{p.count !== 1 ? 's' : ''} on record
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LAB ANALYTICS — Dashboard layout */}
          {view === 'labAnalytics' && (() => {
            // Monthly bar-chart data — last 6 months
            const monthlyData = (() => {
              const months = [];
              const now = new Date();
              for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                const label = d.toLocaleString('en-US', { month: 'short' });
                const count = labOrders.filter((o) => (o.created_at || '').startsWith(key)).length;
                months.push({ label, count });
              }
              return months;
            })();
            const maxMonthCount = Math.max(...monthlyData.map((m) => m.count), 1);

            // Donut percentages
            const total    = labOrders.length || 1;
            const compPct  = Math.round((completedCount / total) * 100);
            const inProgPct = Math.round(((collectedCount + reviewCount) / total) * 100);
            const newPct   = Math.max(0, 100 - compPct - inProgPct);
            const donutBg  = `conic-gradient(#059669 0% ${compPct}%, #2563eb ${compPct}% ${compPct + inProgPct}%, #9ca3af ${compPct + inProgPct}% 100%)`;

            // Summary stats
            const totalTests    = allLabs.length;
            const resultedTests = allLabs.filter((l) => l.result).length;
            const pendingResults = allLabs.filter((l) => !l.result).length;
            const uniquePatients = allPatients.length;
            const urgentTests    = allLabs.filter((l) => l.priority === 'urgent' || l.priority === 'critical').length;

            // Recent orders & activities
            const recentOrders = [...labOrders]
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
              .slice(0, 8);
            const activityItems = auditLog.length > 0
              ? auditLog.slice(0, 5)
              : recentOrders.slice(0, 5).map((o) => ({
                  id: `o${o.id}`, label: `Order #${o.id}`, sub: o.status, date: o.created_at,
                  patient: o.patient_name || `Patient #${o.patient_id}`,
                }));

            // Shared card style
            const card = { background: '#fff', border: '0.5px solid rgba(0,0,0,.08)', borderRadius: 12, padding: 20 };

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                {/* ── Row 1: Top stat cards ── */}
                <div className="lf-analytics-4col" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
                  {[
                    { icon: '🧾', bg: '#ede9fe', label: t('lp.analytics.totalOrders'),  value: labOrders.length, sub: t('lp.analytics.allTime') },
                    { icon: '⏳', bg: '#dbeafe', label: t('lp.analytics.activeOrders'), value: openOrdersCount,   sub: t('lp.analytics.inPipeline') },
                    { icon: '✅', bg: '#d1fae5', label: t('lp.analytics.completed'),     value: completedCount,    sub: t('lp.analytics.fulfilled') },
                    { icon: '🚨', bg: '#fef3c7', label: t('lp.analytics.urgentTests'),  value: urgentTests,       sub: t('lp.analytics.flagged') },
                  ].map((m) => (
                    <div key={m.label} style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{
                        width: 52, height: 52, borderRadius: 12, background: m.bg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 24, flexShrink: 0,
                      }}>
                        {m.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, color: '#1a1a18' }}>{m.value}+</div>
                        <div style={{ fontSize: 13, color: '#5f5e5a', marginTop: 4 }}>{m.label}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Row 2: Bar chart (2/3) + Donut (1/3) ── */}
                <div className="lf-analytics-2col" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                  {/* Monthly bar chart */}
                  <div style={card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 15 }}>{t('lp.analytics.monthlyTitle')}</div>
                        <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 3 }}>{t('lp.analytics.monthlySub')}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 24 }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>{t('lp.analytics.currentMonth')}</div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1a18' }}>{monthlyData[5]?.count || 0} orders</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>{t('lp.analytics.totalTests')}</div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1a18' }}>{totalTests}</div>
                        </div>
                      </div>
                    </div>
                    {/* Bars */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 110, padding: '0 4px' }}>
                      {monthlyData.map((m, i) => {
                        const barH = Math.max(6, Math.round((m.count / maxMonthCount) * 86));
                        const isCurrent = i === monthlyData.length - 1;
                        return (
                          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                            <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: isCurrent ? 600 : 400 }}>
                              {m.count > 0 ? m.count : ''}
                            </div>
                            <div style={{
                              width: '100%', height: barH,
                              background: isCurrent ? '#7c3aed' : 'rgba(124,58,237,.2)',
                              borderRadius: '4px 4px 0 0',
                              transition: 'height .4s ease',
                            }} />
                            <div style={{ fontSize: 11, color: isCurrent ? '#7c3aed' : '#9ca3af', fontWeight: isCurrent ? 600 : 400 }}>
                              {m.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Analytics breakdown donut */}
                  <div style={card}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>Analytics Breakdown</div>
                    <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 3, marginBottom: 20 }}>Performance metrics</div>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
                      <div style={{
                        width: 130, height: 130, borderRadius: '50%',
                        background: donutBg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <div style={{
                          width: 80, height: 80, borderRadius: '50%', background: '#fff',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1, color: '#1a1a18' }}>{compPct}%</div>
                          <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>{t('lp.analytics.done')}</div>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        { label: t('lp.analytics.completed'),   pct: compPct,   color: '#059669', count: completedCount },
                        { label: t('lp.analytics.inProgress'),  pct: inProgPct, color: '#2563eb', count: collectedCount + reviewCount },
                        { label: t('lp.analytics.awaiting'),    pct: newPct,    color: '#9ca3af', count: newCount },
                      ].map((item) => (
                        <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 11, height: 11, borderRadius: 3, background: item.color, flexShrink: 0 }} />
                          <div style={{ flex: 1, fontSize: 13 }}>{item.label}</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a18' }}>{item.pct}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Row 3: Secondary stat cards ── */}
                <div className="lf-analytics-4col" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
                  {[
                    { icon: '🔬', bg: '#cffafe', label: t('lp.analytics.totalTests'),     value: totalTests },
                    { icon: '📋', bg: '#ede9fe', label: t('lp.analytics.resultsEntered'), value: resultedTests },
                    { icon: '⏱',  bg: '#ffe4e6', label: t('lp.analytics.pendingResults'), value: pendingResults },
                    { icon: '👤', bg: '#d1fae5', label: t('lp.analytics.patientsServed'), value: uniquePatients },
                  ].map((m) => (
                    <div key={m.label} style={{ ...card, display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 42, height: 42, borderRadius: 10, background: m.bg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 20, flexShrink: 0,
                      }}>
                        {m.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 2 }}>{m.label}</div>
                        <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1, color: '#1a1a18' }}>{m.value}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Row 4: Recent activities + Order table ── */}
                <div className="lf-analytics-1-2" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 14 }}>
                  {/* Recent activities */}
                  <div style={card}>
                    <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>{t('lp.analytics.recentActivities')}</div>
                    {activityItems.length === 0 ? (
                      <div style={{ textAlign: 'center', color: '#9ca3af', padding: 24, fontSize: 13 }}>{t('lp.empty.noOrders')}</div>
                    ) : activityItems.map((item, i) => {
                      const iconBgs = ['#ede9fe', '#dbeafe', '#d1fae5', '#fef3c7', '#ffe4e6'];
                      const icons   = ['🧾', '📋', '🔬', '📊', '✅'];
                      const isAudit = !!item.lab_order_id;
                      return (
                        <div key={item.id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                          <div style={{
                            width: 38, height: 38, borderRadius: '50%', background: iconBgs[i % 5],
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 16, flexShrink: 0,
                          }}>
                            {isAudit ? '🔄' : icons[i % 5]}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {isAudit ? `Order #${item.lab_order_id} → ${item.to_status}` : (item.patient || item.label)}
                            </div>
                            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>
                              {isAudit ? (item.actor_label || item.trigger_type) : item.sub}
                            </div>
                          </div>
                          <div style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                            {fmtDate(item.created_at || item.date)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order status table */}
                  <div style={card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{t('lp.analytics.orderStatus')}</div>
                      <div
                        style={{ fontSize: 12, color: '#7c3aed', cursor: 'pointer', fontWeight: 500 }}
                        onClick={() => setView('orderQueue')}
                      >
                        {t('lp.analytics.viewAll')}
                      </div>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid rgba(0,0,0,.07)' }}>
                          {[t('lp.analytics.colInvoice'), t('lp.analytics.colPatient'), t('lp.analytics.colTests'), t('lp.analytics.colPriority'), t('lp.analytics.colStatus'), t('lp.analytics.colDate')].map((h) => (
                            <th key={h} style={{
                              textAlign: 'left', padding: '6px 8px', fontSize: 11,
                              fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.5px',
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {recentOrders.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#9ca3af', fontSize: 13 }}>
                              {t('lp.empty.noOrders')}
                            </td>
                          </tr>
                        ) : recentOrders.map((o) => {
                          const testCount = allLabs.filter((l) => String(l.lab_order_id) === String(o.id)).length;
                          return (
                            <tr
                              key={o.id}
                              style={{ borderBottom: '0.5px solid rgba(0,0,0,.05)', cursor: 'pointer', transition: 'background .1s' }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                              onClick={() => { setSelectedOrder(o); setSelectedOrderDetail(null); loadOrderDetail(o.id); setView('orderDetail'); }}
                            >
                              <td style={{ padding: '11px 8px', fontFamily: 'monospace', fontSize: 12, color: '#5f5e5a' }}>#{o.id}</td>
                              <td style={{ padding: '11px 8px', fontWeight: 500 }}>{o.patient_name || `P#${o.patient_id}`}</td>
                              <td style={{ padding: '11px 8px', color: '#5f5e5a' }}>{testCount || '–'}</td>
                              <td style={{ padding: '11px 8px' }}>
                                {o.priority && o.priority !== 'normal'
                                  ? <PriorityBadge priority={o.priority} />
                                  : <span style={{ fontSize: 11, color: '#9ca3af' }}>{t('lp.order.priorityNormal')}</span>}
                              </td>
                              <td style={{ padding: '11px 8px' }}><StatusBadge status={o.status} /></td>
                              <td style={{ padding: '11px 8px', fontSize: 11, color: '#9ca3af' }}>{fmtDate(o.created_at)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            );
          })()}

          {/* AUDIT LOG */}
          {view === 'auditLog' && (
            <div>
              <div className="lf-filter-row lf-mb-16">
                <input
                  type="date"
                  className="lf-input"
                  value={auditDate}
                  onChange={(e) => setAuditDate(e.target.value)}
                  style={{ width: 160 }}
                />
                <select className="lf-select" value={auditTrigger} onChange={(e) => setAuditTrigger(e.target.value)}>
                  <option value="">{t('lp.audit.allTriggers')}</option>
                  <option value="manual">{t('lp.audit.manual')}</option>
                  <option value="system">{t('lp.audit.system')}</option>
                  <option value="consent">{t('lp.audit.consent')}</option>
                  <option value="api">{t('lp.audit.api')}</option>
                  <option value="status_change">{t('lp.audit.statusChange')}</option>
                </select>
                <button className="lf-btn" onClick={loadAuditLog}>{t('lp.audit.apply')}</button>
                {(auditDate || auditTrigger) && (
                  <button className="lf-btn" onClick={() => { setAuditDate(''); setAuditTrigger(''); }}>{t('lp.audit.clear')}</button>
                )}
              </div>

              {auditLoading ? (
                <div className="lf-loading">{t('lp.loading.audit')}</div>
              ) : (
                <div className="lf-card lf-audit-table-wrap" style={{ padding: 0, overflow: 'hidden' }}>
                  <table className="lf-audit-table">
                    <thead>
                      <tr>
                          <th style={{ width: 130 }}>{t('lp.audit.colTime')}</th>
                          <th style={{ width: 80 }}>{t('lp.audit.colOrder')}</th>
                          <th style={{ width: 120 }}>{t('lp.audit.colTrigger')}</th>
                          <th>{t('lp.audit.colChange')}</th>
                          <th>{t('lp.audit.colActor')}</th>
                          <th>{t('lp.audit.colNotes')}</th>
                        </tr>
                    </thead>
                    <tbody>
                      {filteredAudit.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--lf-text-3)' }}>
                            {t('lp.empty.noAudit')}
                          </td>
                        </tr>
                      ) : filteredAudit.map((e, idx) => (
                        <tr key={e.id || idx}>
                          <td className="lf-mono lf-text-xs">{fmt(e.created_at || e.timestamp)}</td>
                          <td className="lf-text-xs">#{e.lab_order_id || e.order_id || '\u2014'}</td>
                          <td><TriggerBadge trigger={e.trigger_type} /></td>
                          <td>
                            {e.from_status && e.to_status ? (
                              <span className="lf-text-xs">
                                <StatusBadge status={e.from_status} />
                                <span style={{ margin: '0 4px' }}>\u2192</span>
                                <StatusBadge status={e.to_status} />
                              </span>
                            ) : (
                              <span className="lf-text-xs lf-faint">{e.to_status || e.action || '\u2014'}</span>
                            )}
                          </td>
                          <td className="lf-text-xs">{e.actor_label || e.actor_user_id || '\u2014'}</td>
                          <td className="lf-text-xs lf-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {e.notes || '\u2014'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TEST CATALOGUE */}
          {view === 'catalogue' && (
            <div>
              <div className="lf-filter-row lf-mb-16">
                <input
                  className="lf-input lf-input-flex"
                  placeholder="Search test name or code..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                />
                <select className="lf-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                  <option value="">{t('lp.cat.allCategories')}</option>
                  {catCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <button className="lf-btn lf-btn-primary" onClick={openAddTest} style={{ whiteSpace: 'nowrap' }}>
                  + Add Test
                </button>
              </div>
              {catFilteredTests.length === 0 ? (
                <div className="lf-empty">
                  <div className="lf-empty-icon">&#129516;</div>
                  <div>{t('lp.empty.catalogue')}</div>
                </div>
              ) : (
                <div className="lf-grid-3">
                  {catFilteredTests.map((t) => {
                    const meta = CATEGORY_META[t.category] || CATEGORY_META.default;
                    return (
                      <div key={t.id} className="lf-card" style={{ position: 'relative', overflow: 'hidden' }}>
                        {/* coloured top strip */}
                        <div style={{ height: 4, background: meta.color, margin: '-12px -12px 12px -12px', borderRadius: '8px 8px 0 0', opacity: 0.7 }} />
                        {/* header row: icon + name + code + edit */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
                          <div style={{
                            width: 38, height: 38, minWidth: 38, borderRadius: 10,
                            background: meta.bg, display: 'flex', alignItems: 'center',
                            justifyContent: 'center', fontSize: 20, flexShrink: 0,
                          }}>
                            {meta.icon}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="lf-fw-500 lf-text-sm" style={{ lineHeight: 1.3, marginBottom: 2 }}>{t.name}</div>
                            {t.category && (
                              <div style={{ fontSize: 11, fontWeight: 600, color: meta.color, letterSpacing: '0.02em' }}>
                                {t.category}
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                            {t.code && <span className="lf-badge lf-badge-rx lf-mono" style={{ fontSize: 10 }}>{t.code}</span>}
                            <button
                              title="Edit test"
                              onClick={() => openEditTest(t)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', color: '#1976d2', fontSize: 14, lineHeight: 1 }}
                            >&#9998;</button>
                          </div>
                        </div>
                        {/* ref range */}
                        {(t.default_range_low != null || t.default_range_high != null || t.default_ref_text) && (
                          <div className="lf-text-xs lf-muted lf-mt-4">
                            Ref: {t.default_ref_text || `${t.default_range_low ?? ''}${t.default_range_high != null ? `–${t.default_range_high}` : ''}${t.default_unit ? ` ${t.default_unit}` : ''}`}
                          </div>
                        )}
                        {t.turnaround_hours && <div className="lf-text-xs lf-faint lf-mt-4">TAT: {t.turnaround_hours}h</div>}
                        {t.cost != null
                          ? <div className="lf-text-sm lf-fw-500 lf-mt-8" style={{ color: '#1976d2' }}>&#8377;{Number(t.cost).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                          : <div className="lf-text-xs lf-faint lf-mt-8">{t('lp.cat.noCost')}</div>
                        }
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* LAB PROFILE */}
          {view === 'profile' && (
            <div style={{ maxWidth: 620 }}>
              <div className="lf-card lf-mb-16">
                <div className="lf-fw-500 lf-mb-12">{t('lp.profile.labIdentity')}</div>
                {profileError && (
                  <div style={{ color: '#791f1f', fontSize: 13, background: '#fcebeb', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>{profileError}</div>
                )}
                {profileSaved && (
                  <div style={{ color: '#1b5e20', fontSize: 13, background: '#e8f5e9', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>&#10003; {t('lp.profile.savedOk')}</div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 16px' }}>
                  {[{ key: 'name', label: t('lp.profile.labName'), full: true },
                    { key: 'license_number', label: t('lp.profile.license') },
                    { key: 'phone', label: t('lp.profile.phone') },
                    { key: 'address', label: t('lp.profile.address'), full: true },
                    { key: 'city', label: t('lp.profile.city') },
                    { key: 'state', label: t('lp.profile.state') },
                    { key: 'zip_code', label: t('lp.profile.zip') },
                    { key: 'specialization', label: t('lp.profile.specialization'), full: true },
                    { key: 'bio', label: t('lp.profile.bio'), full: true, multiline: true },
                  ].map(({ key, label, full, multiline }) => (
                    <div key={key} style={full ? { gridColumn: '1 / -1' } : {}}>
                      <div className="lf-text-xs lf-faint" style={{ marginBottom: 4 }}>{label}</div>
                      {multiline ? (
                        <textarea
                          className="lf-input"
                          rows={3}
                          style={{ width: '100%', resize: 'vertical', boxSizing: 'border-box' }}
                          value={profileForm[key]}
                          onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))}
                        />
                      ) : (
                        <input
                          className="lf-input"
                          style={{ width: '100%', boxSizing: 'border-box' }}
                          value={profileForm[key]}
                          onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <button
                  className="lf-btn lf-btn-primary"
                  style={{ marginTop: 20 }}
                  disabled={profileSaving || !labProvider?.id}
                  onClick={async () => {
                    setProfileSaving(true); setProfileError(''); setProfileSaved(false);
                    try {
                      const res = await api.put(`/providers/${labProvider.id}`, profileForm);
                      const updated = res.data?.provider || res.data;
                      setLabProvider((prev) => ({ ...prev, ...updated }));
                      setProfileSaved(true);
                      setTimeout(() => setProfileSaved(false), 4000);
                    } catch (e) {
                      setProfileError(e.response?.data?.error || t('lp.profile.saveFail'));
                    } finally { setProfileSaving(false); }
                  }}
                >
                  {profileSaving ? t('lp.profile.saving') : t('lp.profile.save')}
                </button>
              </div>

              <div className="lf-card">
                <div className="lf-fw-500 lf-mb-12">{t('lp.profile.accountInfo')}</div>
                {[{ label: t('lp.profile.email'),  value: user?.email },
                  { label: t('lp.profile.role'),   value: t('lp.profile.roleLabel') },
                  { label: t('lp.profile.labId'),  value: labProvider?.id ? `#${labProvider.id}` : '\u2014' },
                  { label: t('lp.profile.spec'),   value: labProvider?.specialization || '\u2014' },
                  { label: t('lp.profile.verifiedOk'), value: labProvider?.is_verified ? `\u2713 ${t('lp.profile.verifiedOk')}` : t('lp.profile.pending') },
                ].map(({ label, value }) => (
                  <div key={label} className="lf-flex-between" style={{ padding: '6px 0', borderBottom: '0.5px solid var(--lf-border)' }}>
                    <span className="lf-text-xs lf-faint">{label}</span>
                    <span className="lf-text-sm">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RADIOLOGY AI */}
          {view === 'radiologyAI' && (() => {
            const handleDicomAnalyze = async () => {
              if (!dicomFile) { setDicomError('Please select a DICOM or image file.'); return; }
              const pid = parseInt(dicomPatientId, 10);
              if (!pid || isNaN(pid)) { setDicomError('Please enter a valid patient ID.'); return; }
              const controller = new AbortController();
              dicomAbortRef.current = controller;
              const timeoutId = setTimeout(() => controller.abort(), 150000); // 2.5 min client timeout
              setDicomAnalyzing(true); setDicomError(''); setDicomResult(null);
              try {
                const fd = new FormData();
                fd.append('file', dicomFile);
                fd.append('patientId', String(pid));
                if (labProvider?.id) fd.append('providerId', String(labProvider.id));
                const token = localStorage.getItem('token') || '';
                const resp = await fetch('/api/dicom-analysis', {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${token}` },
                  body: fd,
                  signal: controller.signal,
                });
                const data = await resp.json();
                if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
                setDicomResult(data);
              } catch (e) {
                if (e.name === 'AbortError') {
                  setDicomError('Analysis timed out or was cancelled. The AI model may be busy — please try again.');
                } else {
                  setDicomError(e.message || 'Analysis failed. Please try again.');
                }
              } finally {
                clearTimeout(timeoutId);
                dicomAbortRef.current = null;
                setDicomAnalyzing(false);
              }
            };
            const handleDicomCancel = () => {
              if (dicomAbortRef.current) dicomAbortRef.current.abort();
            };

            const sections = dicomResult?.analysis
              ? [
                  { label: 'Findings',    icon: '🔍', color: '#1565c0', bg: '#e3f2fd', text: dicomResult.analysis.findings },
                  { label: 'Root Cause',  icon: '🧬', color: '#6a1b9a', bg: '#f3e5f5', text: dicomResult.analysis.rootCause },
                  { label: 'Prevention',  icon: '🛡️', color: '#2e7d32', bg: '#e8f5e9', text: dicomResult.analysis.prevention },
                  { label: 'Diagnosis',   icon: '📋', color: '#c62828', bg: '#ffebee', text: dicomResult.analysis.diagnosis },
                ]
              : [];

            return (
              <div style={{ maxWidth: 860 }}>
                <div className="lf-card lf-mb-16">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{ fontSize: 26 }}>🩻</div>
                    <div>
                      <div className="lf-fw-500" style={{ fontSize: 15 }}>{t('lp.ai.title')}</div>
                      <div className="lf-text-xs lf-faint">{t('lp.ai.sub')}</div>
                    </div>
                  </div>

                  {/* Drag-drop zone */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDicomDrag(true); }}
                    onDragLeave={() => setDicomDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault(); setDicomDrag(false);
                      const f = e.dataTransfer.files[0];
                      if (f) { setDicomFile(f); setDicomResult(null); setDicomError(''); }
                    }}
                    onClick={() => document.getElementById('dicom-file-input').click()}
                    style={{
                      border: `2px dashed ${dicomDrag ? '#1976d2' : 'var(--lf-border)'}`,
                      borderRadius: 10, padding: '28px 24px',
                      textAlign: 'center', cursor: 'pointer',
                      background: dicomDrag ? '#e3f2fd' : 'var(--lf-bg-2, #f8fafc)',
                      transition: 'all .2s', marginBottom: 16,
                    }}
                  >
                    <input
                      id="dicom-file-input"
                      type="file"
                      accept=".dcm,.png,.jpg,.jpeg,.webp"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) { setDicomFile(f); setDicomResult(null); setDicomError(''); }
                      }}
                    />
                    {dicomFile ? (
                      <div>
                        <div style={{ fontSize: 32, marginBottom: 6 }}>📁</div>
                        <div className="lf-fw-500" style={{ fontSize: 14 }}>{dicomFile.name}</div>
                        <div className="lf-text-xs lf-faint" style={{ marginTop: 4 }}>
                          {(dicomFile.size / 1024 / 1024).toFixed(2)} MB · {t('lp.ai.clickReplace')}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div style={{ fontSize: 40, marginBottom: 8 }}>🩻</div>
                        <div className="lf-fw-500" style={{ fontSize: 14 }}>{t('lp.ai.dragDrop')}</div>
                        <div className="lf-text-xs lf-faint" style={{ marginTop: 4 }}>{t('lp.ai.formats')}</div>
                      </div>
                    )}
                  </div>

                  {/* Patient ID */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 200px' }}>
                      <div className="lf-text-xs lf-faint" style={{ marginBottom: 4 }}>{t('lp.ai.patientId')}</div>
                      <input
                        className="lf-input"
                        style={{ width: '100%', boxSizing: 'border-box' }}
                        placeholder="e.g. 123"
                        type="number"
                        min="1"
                        value={dicomPatientId}
                        onChange={(e) => setDicomPatientId(e.target.value)}
                      />
                    </div>
                    <div style={{ paddingTop: 20 }}>
                      <button
                        className="lf-btn lf-btn-primary"
                        style={{ padding: '8px 24px', fontSize: 13 }}
                        onClick={handleDicomAnalyze}
                        disabled={dicomAnalyzing || !dicomFile}
                      >
                        {dicomAnalyzing ? `⏳ ${t('lp.ai.analysing')}` : `🔬 ${t('lp.ai.analyse')}`}
                      </button>
                      {dicomAnalyzing && (
                        <button
                          className="lf-btn"
                          style={{ padding: '8px 18px', fontSize: 13, color: '#c62828', borderColor: '#c62828' }}
                          onClick={handleDicomCancel}
                        >
                          ✕ {t('lp.ai.cancel')}
                        </button>
                      )}
                    </div>
                    {(dicomFile || dicomResult) && (
                      <div style={{ paddingTop: 20 }}>
                        <button
                          className="lf-btn"
                          onClick={() => { setDicomFile(null); setDicomResult(null); setDicomError(''); setDicomPatientId(''); }}
                        >
                          ✕ Clear
                        </button>
                      </div>
                    )}
                  </div>

                  {dicomError && (
                    <div style={{ color: '#791f1f', fontSize: 13, background: '#fcebeb', padding: '8px 12px', borderRadius: 6, marginTop: 12 }}>
                      ⚠ {dicomError}
                    </div>
                  )}

                  {dicomAnalyzing && (
                    <div style={{ marginTop: 16, padding: '14px 16px', background: '#e3f2fd', borderRadius: 8, fontSize: 13, color: '#1565c0' }}>
                      <strong>{t('lp.ai.running')}</strong><br />
                      <span className="lf-faint">llava:7b is processing the medical image. This may take 30–120 seconds depending on image complexity.</span>
                    </div>
                  )}
                </div>

                {/* Results */}
                {dicomResult && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                      <span style={{ fontSize: 18 }}>✅</span>
                      <div className="lf-fw-500" style={{ fontSize: 15 }}>
                        Analysis Complete
                        {dicomResult.recordId && (
                          <span style={{ marginLeft: 8, fontSize: 12, color: '#2e7d32', fontWeight: 400 }}>
                            · {t('lp.ai.savedRecord')} #{dicomResult.recordId}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(370px, 1fr))', gap: 12 }}>
                      {sections.map(({ label, icon, color, bg, text }) => (
                        <div key={label} className="lf-card" style={{ borderTop: `3px solid ${color}` }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                              {icon}
                            </div>
                            <div style={{ fontWeight: 600, fontSize: 14, color }}>{label}</div>
                          </div>
                          <div style={{ fontSize: 13, lineHeight: 1.7, color: '#333', whiteSpace: 'pre-wrap' }}>
                            {text || 'Not provided.'}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: 12, padding: '10px 14px', background: '#fff8e1', borderRadius: 8, fontSize: 12, color: '#795548', borderLeft: '3px solid #ffc107' }}>
                      ⚠ <strong>Disclaimer:</strong> This is AI-assisted analysis only. Clinical correlation and validation by a qualified radiologist is required before any medical decision.
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        </div>{/* /lf-content */}
      </div>{/* /lf-main */}

      {/* RESULT ENTRY DIALOG */}
      <Dialog open={resultOpen} onClose={() => setResultOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: 16, fontWeight: 600 }}>
          {currentLab?.result ? 'Edit Result' : 'Enter Result'} &mdash; {currentLab?.name}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {saveError && (
              <div style={{ color: '#791f1f', fontSize: 13, background: '#fcebeb', padding: '8px 12px', borderRadius: 6 }}>
                {saveError}
              </div>
            )}
            <TextField
              label={t('lp.result.value')} name="result"
              value={resultForm.result}
              onChange={(e) => setResultForm((p) => ({ ...p, result: e.target.value }))}
              size="small" fullWidth autoFocus
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label={t('lp.result.units')} name="units"
                value={resultForm.units}
                onChange={(e) => setResultForm((p) => ({ ...p, units: e.target.value }))}
                size="small" fullWidth
              />
              <TextField
                label={t('lp.result.normalRange')} name="normalRange" placeholder="e.g. 70-100"
                value={resultForm.normalRange}
                onChange={(e) => setResultForm((p) => ({ ...p, normalRange: e.target.value }))}
                size="small" fullWidth
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                select label={t('lp.result.priority')} name="priority"
                value={resultForm.priority}
                onChange={(e) => setResultForm((p) => ({ ...p, priority: e.target.value }))}
                size="small" sx={{ minWidth: 130 }}
              >
                {['normal','low','high','urgent','critical'].map((v) => (
                  <MenuItem key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</MenuItem>
                ))}
              </TextField>
              <TextField
                select label={t('lp.result.status')} name="status"
                value={resultForm.status}
                onChange={(e) => setResultForm((p) => ({ ...p, status: e.target.value }))}
                size="small" sx={{ minWidth: 140 }}
              >
                {['ordered','in_progress','completed','delivered','resulted','reviewed'].map((v) => (
                  <MenuItem key={v} value={v}>{v.replace('_', ' ')}</MenuItem>
                ))}
              </TextField>
            </Stack>
            <TextField
              label={t('lp.result.notes')} name="notes"
              value={resultForm.notes}
              onChange={(e) => setResultForm((p) => ({ ...p, notes: e.target.value }))}
              size="small" fullWidth multiline rows={2}
            />
            {(() => {
              // 1. Check test-name-specific result fields first (ECG, X-ray, Echo, etc.)
              const nameFields = getTestResultFields(currentLab?.name);
              if (nameFields) {
                const label = currentLab.name + ' — Result Parameters';
                return (
                  <>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#455a64', marginTop: 4 }}>
                      {label}
                    </div>
                    <Grid container spacing={2}>
                      {nameFields.map((f) => (
                        <Grid item xs={12} sm={f.type === 'boolean' ? 12 : 6} key={f.key}>
                          {f.type === 'boolean' ? (
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={!!(resultForm.typeData || {})[f.key]}
                                onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.checked } }))}
                              />
                              {f.label}
                            </label>
                          ) : f.type === 'select' ? (
                            <TextField
                              select fullWidth size="small" label={f.label}
                              value={(resultForm.typeData || {})[f.key] || ''}
                              onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.value } }))}
                            >
                              <MenuItem value=""><em>— select —</em></MenuItem>
                              {f.options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                            </TextField>
                          ) : (
                            <TextField
                              fullWidth size="small" label={f.label}
                              type={f.type === 'number' ? 'number' : 'text'}
                              placeholder={f.placeholder || ''}
                              value={(resultForm.typeData || {})[f.key] || ''}
                              onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.value } }))}
                            />
                          )}
                        </Grid>
                      ))}
                    </Grid>
                  </>
                );
              }
              // 2. Fall back to catalogue type_fields or CATEGORY_FIELDS
              const masterEntry = catalogue.find((t) => t.id === currentLab?.test_master_id)
                || catalogue.find((t) => t.name?.toLowerCase() === currentLab?.name?.toLowerCase());
              const fields = masterEntry
                ? (Array.isArray(masterEntry.type_fields) && masterEntry.type_fields.length > 0
                    ? masterEntry.type_fields
                    : (masterEntry.category ? CATEGORY_FIELDS[masterEntry.category] || [] : []))
                : [];
              if (!fields.length) return null;
              return (
                <>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#455a64', marginTop: 4 }}>
                    {masterEntry.category} — Additional Fields
                  </div>
                  <Grid container spacing={2}>
                    {fields.map((f) => (
                      <Grid item xs={12} sm={f.type === 'boolean' ? 12 : 6} key={f.key}>
                        {f.type === 'boolean' ? (
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={!!(resultForm.typeData || {})[f.key]}
                              onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.checked } }))}
                            />
                            {f.label}
                          </label>
                        ) : f.type === 'select' ? (
                          <TextField
                            select fullWidth size="small" label={f.label}
                            value={(resultForm.typeData || {})[f.key] || ''}
                            onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.value } }))}
                          >
                            <MenuItem value=""><em>— select —</em></MenuItem>
                            {f.options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                          </TextField>
                        ) : (
                          <TextField
                            fullWidth size="small" label={f.label}
                            type={f.type === 'number' ? 'number' : 'text'}
                            placeholder={f.placeholder || ''}
                            value={(resultForm.typeData || {})[f.key] || ''}
                            onChange={(e) => setResultForm((p) => ({ ...p, typeData: { ...(p.typeData || {}), [f.key]: e.target.value } }))}
                          />
                        )}
                      </Grid>
                    ))}
                  </Grid>
                </>
              );
            })()}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setResultOpen(false)} disabled={saving}>{t('lp.btn.cancel')}</Button>
          <Button onClick={handleSaveResult} variant="contained" disabled={saving}>
            {saving ? t('lp.result.saving') : t('lp.result.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* UPLOAD REPORT DIALOG */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: 16, fontWeight: 600 }}>Upload Report</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {uploadError && (
              <div style={{ color: '#791f1f', fontSize: 13, background: '#fcebeb', padding: '8px 12px', borderRadius: 6 }}>
                {uploadError}
              </div>
            )}
            <TextField
              label="Report URL" placeholder="https://..."
              value={reportUrl}
              onChange={(e) => setReportUrl(e.target.value)}
              size="small" fullWidth autoFocus
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setUploadOpen(false)} disabled={uploading}>Cancel</Button>
          <Button onClick={handleUploadReport} variant="contained" disabled={uploading}>
            {uploading ? 'Uploading...' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* PACKAGE CREATE / EDIT DIALOG */}
      <Dialog open={pkgModalOpen} onClose={() => setPkgModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingPkg ? 'Edit Package' : 'New Package'}</DialogTitle>
        <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 8 }}>
          {pkgError && <div style={{ color: '#c0392b', fontSize: 13 }}>{pkgError}</div>}
          <label className="lf-text-xs lf-fw-500">Package name *
            <input className="lf-input" style={{ marginTop: 4, width: '100%' }}
              value={pkgForm.name}
              onChange={(e) => setPkgForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Full Body Checkup"
            />
          </label>
          <label className="lf-text-xs lf-fw-500">Description
            <textarea className="lf-input" style={{ marginTop: 4, width: '100%', minHeight: 64, resize: 'vertical' }}
              value={pkgForm.description}
              onChange={(e) => setPkgForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief description of what is included"
            />
          </label>
          <div style={{ display: 'flex', gap: 12 }}>
            <label className="lf-text-xs lf-fw-500" style={{ flex: 1 }}>Price (&#8377;)
              <input className="lf-input" style={{ marginTop: 4, width: '100%' }} type="number" min="0" step="0.01"
                value={pkgForm.price}
                onChange={(e) => setPkgForm((f) => ({ ...f, price: e.target.value }))}
                placeholder="0.00"
              />
            </label>
            <label className="lf-text-xs lf-fw-500" style={{ flex: 1 }}>Badge label
              <input className="lf-input" style={{ marginTop: 4, width: '100%' }}
                value={pkgForm.badgeText}
                onChange={(e) => setPkgForm((f) => ({ ...f, badgeText: e.target.value }))}
                placeholder="e.g. Popular"
              />
            </label>
          </div>
          {/* Computed total from selected tests */}
          {pkgForm.testIds.length > 0 && (() => {
            const total = pkgForm.testIds.reduce((sum, id) => {
              const t = catalogue.find((x) => String(x.id) === id);
              return sum + (t?.cost ? parseFloat(t.cost) : 0);
            }, 0);
            return total > 0 ? (
              <div style={{ background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: 6, padding: '8px 12px', fontSize: 13 }}>
                Computed total from selected tests: <strong>&#8377;{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                {' '}
                <button
                  onClick={() => setPkgForm((f) => ({ ...f, price: String(total) }))}
                  style={{ background: 'none', border: 'none', color: '#1976d2', cursor: 'pointer', fontSize: 12, textDecoration: 'underline', padding: 0, marginLeft: 4 }}
                >
                  Use this price
                </button>
              </div>
            ) : null;
          })()}
          <label className="lf-text-xs lf-fw-500" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={pkgForm.isFeatured}
              onChange={(e) => setPkgForm((f) => ({ ...f, isFeatured: e.target.checked }))}
            />
            Mark as featured
          </label>

          {/* ── Test picker with search + category filter ── */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div className="lf-text-xs lf-fw-500">
                Include tests *
                {pkgForm.testIds.length > 0 && (
                  <span style={{ marginLeft: 8, background: '#1976d2', color: '#fff', borderRadius: 10, padding: '1px 8px', fontSize: 11, fontWeight: 700 }}>
                    {pkgForm.testIds.length} selected
                  </span>
                )}
              </div>
              {pkgForm.testIds.length > 0 && (
                <button
                  onClick={() => setPkgForm((f) => ({ ...f, testIds: [] }))}
                  style={{ background: 'none', border: 'none', color: '#c0392b', fontSize: 12, cursor: 'pointer', padding: 0 }}
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Search + category filter row */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <input
                className="lf-input"
                style={{ flex: 1 }}
                placeholder="Search by name or code..."
                value={pkgTestSearch || ''}
                onChange={(e) => setPkgTestSearch(e.target.value)}
              />
              <select
                className="lf-select"
                style={{ maxWidth: 140 }}
                value={pkgTestCatFilter || ''}
                onChange={(e) => setPkgTestCatFilter(e.target.value)}
              >
                <option value="">All categories</option>
                {(labCategories.length > 0 ? labCategories : [...new Set(catalogue.map((t) => t.category).filter(Boolean))].sort()).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Selected chips (quick-remove) */}
            {pkgForm.testIds.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                {pkgForm.testIds.map((id) => {
                  const t = catalogue.find((x) => String(x.id) === id);
                  if (!t) return null;
                  return (
                    <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#e3f2fd', color: '#1565c0', borderRadius: 12, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>
                      {t.name}
                      <button
                        onClick={() => setPkgForm((f) => ({ ...f, testIds: f.testIds.filter((x) => x !== id) }))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1565c0', padding: 0, lineHeight: 1, fontSize: 13 }}
                      >×</button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Filtered checkbox list */}
            <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--lf-border)', borderRadius: 6, padding: '4px 10px' }}>
              {(() => {
                const filtered = catalogue.filter((t) => {
                  const q = (pkgTestSearch || '').toLowerCase();
                  const matchQ = !q || t.name?.toLowerCase().includes(q) || t.code?.toLowerCase().includes(q);
                  const matchCat = !pkgTestCatFilter || t.category === pkgTestCatFilter;
                  return matchQ && matchCat;
                });
                if (filtered.length === 0) return <div className="lf-text-xs lf-faint" style={{ padding: '8px 0' }}>No tests match.</div>;

                // group by category
                const groups = filtered.reduce((acc, t) => {
                  const cat = t.category || 'Other';
                  if (!acc[cat]) acc[cat] = [];
                  acc[cat].push(t);
                  return acc;
                }, {});

                return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([cat, tests]) => (
                  <div key={cat}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#888', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 0 2px', borderBottom: '1px solid var(--lf-border)', marginBottom: 2 }}>
                      {cat}
                      <button
                        onClick={() => {
                          const ids = tests.map((t) => String(t.id));
                          const allSelected = ids.every((id) => pkgForm.testIds.includes(id));
                          setPkgForm((f) => ({
                            ...f,
                            testIds: allSelected
                              ? f.testIds.filter((id) => !ids.includes(id))
                              : [...new Set([...f.testIds, ...ids])],
                          }));
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1976d2', fontSize: 10, marginLeft: 8, padding: 0, fontWeight: 600 }}
                      >
                        {tests.every((t) => pkgForm.testIds.includes(String(t.id))) ? 'Deselect all' : 'Select all'}
                      </button>
                    </div>
                    {tests.map((t) => (
                      <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', cursor: 'pointer' }}>
                        <input type="checkbox"
                          checked={pkgForm.testIds.includes(String(t.id))}
                          onChange={(e) => setPkgForm((f) => ({
                            ...f,
                            testIds: e.target.checked
                              ? [...f.testIds, String(t.id)]
                              : f.testIds.filter((id) => id !== String(t.id)),
                          }))}
                        />
                        <span className="lf-text-xs">{t.name}</span>
                        {t.code && <span className="lf-mono lf-text-xs lf-faint" style={{ fontSize: 10 }}>{t.code}</span>}
                      </label>
                    ))}
                  </div>
                ));
              })()}
            </div>
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPkgModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={pkgSaving}
            onClick={async () => {
              if (!pkgForm.name.trim()) { setPkgError('Package name is required'); return; }
              if (pkgForm.testIds.length === 0) { setPkgError('Select at least one test'); return; }
              setPkgSaving(true); setPkgError('');
              try {
                const payload = {
                  name: pkgForm.name.trim(),
                  description: pkgForm.description || null,
                  price: pkgForm.price ? parseFloat(pkgForm.price) : null,
                  badgeText: pkgForm.badgeText || null,
                  isFeatured: pkgForm.isFeatured,
                  testIds: pkgForm.testIds,
                };
                if (editingPkg) {
                  await api.put(`/lab-packages/${editingPkg.id}`, payload);
                } else {
                  await api.post('/lab-packages', payload);
                }
                setPkgModalOpen(false);
                loadPackages();
              } catch (err) {
                setPkgError(err.response?.data?.error || 'Save failed');
              } finally {
                setPkgSaving(false);
              }
            }}
          >
            {pkgSaving ? t('lp.pkg.saving') : (editingPkg ? t('lp.pkg.saveChanges') : t('lp.pkg.create'))}
          </Button>
        </DialogActions>
      </Dialog>

      {/* TEST CATALOGUE ADD / EDIT DIALOG */}
      <Dialog open={testModalOpen} onClose={() => setTestModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: 16, fontWeight: 600 }}>
          {editingTest ? `Edit Test — ${editingTest.name}` : 'Add Test to Catalogue'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {testError && (
              <Box sx={{ bgcolor: '#fcebeb', color: '#791f1f', borderRadius: 1, p: 1.5, fontSize: 13 }}>{testError}</Box>
            )}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <TextField
                label="Test Name *"
                value={testForm.name}
                onChange={(e) => setTestForm((f) => ({ ...f, name: e.target.value }))}
                size="small"
                sx={{ gridColumn: '1 / -1' }}
              />
              <TextField
                label="Test Code *"
                value={testForm.code}
                onChange={(e) => setTestForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                size="small"
                placeholder="e.g. CBC"
                disabled={!!editingTest}
                helperText={editingTest ? 'Code cannot be changed' : ''}
              />
              <TextField
                select
                label="Category"
                value={testForm.category}
                onChange={(e) => {
                  const cat = e.target.value;
                  setTestForm((f) => ({
                    ...f,
                    category: cat,
                    // For new tests, auto-populate typeFields from CATEGORY_FIELDS when category is set
                    typeFields: !editingTest && cat && CATEGORY_FIELDS[cat]
                      ? CATEGORY_FIELDS[cat]
                      : f.typeFields,
                  }));
                }}
                size="small"
              >
                <MenuItem value=""><em>— select —</em></MenuItem>
                {(labCategories.length > 0 ? labCategories : Object.keys(CATEGORY_META).filter((k) => k !== 'default')).map((cat) => (
                  <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Cost (₹)"
                value={testForm.cost}
                onChange={(e) => setTestForm((f) => ({ ...f, cost: e.target.value }))}
                size="small"
                type="number"
                inputProps={{ min: 0, step: 0.01 }}
                placeholder="e.g. 250.00"
              />
              <TextField
                label="Default Unit"
                value={testForm.defaultUnit}
                onChange={(e) => setTestForm((f) => ({ ...f, defaultUnit: e.target.value }))}
                size="small"
                placeholder="e.g. mg/dL"
              />
              <TextField
                label="Ref Range Low"
                value={testForm.defaultRangeLow}
                onChange={(e) => setTestForm((f) => ({ ...f, defaultRangeLow: e.target.value }))}
                size="small"
                type="number"
              />
              <TextField
                label="Ref Range High"
                value={testForm.defaultRangeHigh}
                onChange={(e) => setTestForm((f) => ({ ...f, defaultRangeHigh: e.target.value }))}
                size="small"
                type="number"
              />
              <TextField
                label="Ref Text (free-form)"
                value={testForm.defaultRefText}
                onChange={(e) => setTestForm((f) => ({ ...f, defaultRefText: e.target.value }))}
                size="small"
                placeholder="e.g. Negative"
              />
              <TextField
                label="Turnaround (hours)"
                value={testForm.turnaroundHours}
                onChange={(e) => setTestForm((f) => ({ ...f, turnaroundHours: e.target.value }))}
                size="small"
                type="number"
                inputProps={{ min: 1 }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="checkbox"
                  id="reqRx"
                  checked={testForm.requiresPrescription}
                  onChange={(e) => setTestForm((f) => ({ ...f, requiresPrescription: e.target.checked }))}
                />
                <label htmlFor="reqRx" style={{ fontSize: 13 }}>Requires Prescription</label>
              </Box>
            </Box>
            {/* ── Category-specific default field configuration ── */}
            {testForm.category && (() => {
              const specFields = Array.isArray(testForm.typeFields) && testForm.typeFields.length > 0
                ? testForm.typeFields
                : (CATEGORY_FIELDS[testForm.category] || []);
              return specFields.length > 0 ? (
              <>
                <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                  <Box sx={{ fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: '0.06em', textTransform: 'uppercase', mb: 1 }}>
                    {testForm.category} — Fields Collected When Ordering / Entering Results
                  </Box>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                  {specFields.map((field) => (
                    <Box key={field.key} sx={{ display: 'flex', alignItems: 'center', gap: 1, background: '#f5f5f5', borderRadius: 1, px: 1.5, py: 0.75 }}>
                      <Box sx={{ fontSize: 11, color: '#777', minWidth: 50, fontWeight: 600, textTransform: 'uppercase' }}>{field.type}</Box>
                      <Box sx={{ fontSize: 13, color: '#333' }}>{field.label}</Box>
                    </Box>
                  ))}
                </Box>
              </>
              ) : null;
            })()}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTestModalOpen(false)} disabled={testSaving}>Cancel</Button>
          <Button variant="contained" onClick={saveTest} disabled={testSaving}>
            {testSaving ? t('lp.test.saving') : (editingTest ? t('lp.test.saveChanges') : t('lp.test.add'))}
          </Button>
        </DialogActions>
      </Dialog>

    </div>
  );
}
