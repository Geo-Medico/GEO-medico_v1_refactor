const express       = require('express');
const multer        = require('multer');
const axios         = require('axios');
const { spawnSync } = require('child_process');
const os            = require('os');
const path          = require('path');
const fs            = require('fs');
const { pool }      = require('../config/database');

const router = express.Router();

// ── multer: accept DICOM (.dcm), PNG, JPEG — up to 20 MB ─────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isImage = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.mimetype);
    const isDicom = /\.dcm$/i.test(file.originalname)
      || file.mimetype === 'application/dicom'
      || file.mimetype === 'application/octet-stream';
    if (isImage || isDicom) {
      cb(null, true);
    } else {
      cb(new Error('Supported formats: DICOM (.dcm), PNG, JPEG'));
    }
  },
});

// ── DICOM → PNG conversion using Python3 + pydicom ───────────────────────────
const DICOM_PY = `
import sys, struct
try:
    import pydicom, numpy as np
    from PIL import Image
    ds = pydicom.dcmread(sys.argv[1])
    arr = ds.pixel_array
    if arr.ndim == 3:
        img = Image.fromarray(arr.astype('uint8'))
    else:
        mn, mx = int(arr.min()), int(arr.max())
        if mx > mn:
            arr = ((arr.astype('float32') - mn) / (mx - mn) * 255).astype('uint8')
        else:
            arr = arr.astype('uint8')
        img = Image.fromarray(arr, mode='L').convert('RGB')
    img.save(sys.argv[2], 'PNG')
except Exception as e:
    sys.stderr.write(str(e))
    sys.exit(1)
`;

function convertDicomToPng(buffer) {
  const stamp  = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const tmpIn  = path.join(os.tmpdir(), `dcm_in_${stamp}.dcm`);
  const tmpOut = path.join(os.tmpdir(), `dcm_out_${stamp}.png`);
  const tmpPy  = path.join(os.tmpdir(), `dcm_conv_${stamp}.py`);
  try {
    fs.writeFileSync(tmpIn, buffer);
    fs.writeFileSync(tmpPy, DICOM_PY);
    const result = spawnSync('python3', [tmpPy, tmpIn, tmpOut], { timeout: 30000 });
    if (result.status === 0 && fs.existsSync(tmpOut)) {
      return fs.readFileSync(tmpOut);
    }
    const stderr = result.stderr ? result.stderr.toString() : '';
    throw new Error(`DICOM conversion failed: ${stderr.slice(0, 200)}`);
  } finally {
    try { fs.unlinkSync(tmpIn);  } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}
    try { fs.unlinkSync(tmpPy);  } catch {}
  }
}

// ── llava medical imaging analysis ───────────────────────────────────────────
async function analyzeWithLlava(imageBuffer) {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://172.18.0.1:11434';
  const b64       = imageBuffer.toString('base64');

  const prompt = `You are an expert radiologist and medical imaging specialist.
Analyze this medical image carefully and provide a comprehensive clinical assessment.

Respond in EXACTLY this format with all four sections:

FINDINGS:
Describe all visible anatomical structures. Note any abnormalities, lesions, masses, calcifications, fractures, opacities, effusions, or other notable features. Be specific about location, size, density, and morphology.

ROOT CAUSE:
Based on the imaging findings, identify the likely underlying pathology or etiology. Explain the pathophysiological mechanism causing the observed changes.

PREVENTION:
Provide specific preventive measures, lifestyle modifications, screening recommendations, or risk-reduction strategies relevant to these findings.

DIAGNOSIS:
State the primary diagnosis supported by these imaging findings. List differential diagnoses in order of likelihood. Recommend any additional imaging studies or laboratory tests if warranted.

DISCLAIMER: AI-assisted analysis only. Clinical correlation and validation by a qualified radiologist is required before any medical decision.`;

  const resp = await axios.post(
    `${ollamaUrl}/api/generate`,
    { model: 'llava:7b', prompt, images: [b64], stream: false },
    { timeout: 120000 }
  );
  return (resp.data?.response || '').trim();
}

// ── parse structured sections from llava response ────────────────────────────
function parseSections(text) {
  const extract = (label) => {
    const re = new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\\n(?:FINDINGS|ROOT CAUSE|PREVENTION|DIAGNOSIS|DISCLAIMER):|$)`, 'i');
    const m  = text.match(re);
    return m ? m[1].trim() : '';
  };
  return {
    findings:   extract('FINDINGS'),
    rootCause:  extract('ROOT CAUSE'),
    prevention: extract('PREVENTION'),
    diagnosis:  extract('DIAGNOSIS'),
    raw:        text,
  };
}

// ── POST /api/dicom-analysis ──────────────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const patientId  = parseInt(req.body.patientId, 10);
    const providerId = req.body.providerId ? parseInt(req.body.providerId, 10) : null;
    if (!patientId || isNaN(patientId)) {
      return res.status(400).json({ error: 'patientId is required' });
    }

    // Determine if file is DICOM
    const isDicom = /\.dcm$/i.test(req.file.originalname)
      || req.file.mimetype === 'application/dicom'
      || (req.file.mimetype === 'application/octet-stream' && !/\.(png|jpe?g|webp)$/i.test(req.file.originalname));

    let imageBuffer = req.file.buffer;

    // Convert DICOM → PNG if needed
    if (isDicom) {
      try {
        imageBuffer = convertDicomToPng(req.file.buffer);
      } catch (convErr) {
        console.error('[dicomAnalysis] DICOM conversion error:', convErr.message);
        return res.status(422).json({ error: `DICOM conversion failed. Please ensure the file is a valid DICOM image. You may also upload a PNG or JPEG. (${convErr.message})` });
      }
    }

    // Analyze with llava
    let rawAnalysis = '';
    try {
      rawAnalysis = await analyzeWithLlava(imageBuffer);
    } catch (aiErr) {
      const msg = aiErr.message || '';
      if (aiErr.code === 'ECONNREFUSED' || msg.includes('ECONNREFUSED')) {
        return res.status(503).json({ error: 'AI analysis service is unavailable. Please try again later.' });
      }
      if (aiErr.code === 'ECONNABORTED' || msg.includes('timeout') || msg.includes('ETIMEDOUT')) {
        return res.status(503).json({ error: 'AI analysis timed out. The model is busy — please try again in a moment.' });
      }
      console.error('[dicomAnalysis] llava error:', msg);
      return res.status(503).json({ error: 'AI analysis failed: ' + msg });
    }

    const sections = parseSections(rawAnalysis);

    // Save to medical_records as imaging record
    const title     = `AI Radiology Report — ${req.file.originalname}`;
    const visitDate = new Date().toISOString().split('T')[0];
    const fullText  = [
      'FINDINGS:\n'   + (sections.findings   || 'N/A'),
      'ROOT CAUSE:\n' + (sections.rootCause  || 'N/A'),
      'PREVENTION:\n' + (sections.prevention || 'N/A'),
      'DIAGNOSIS:\n'  + (sections.diagnosis  || 'N/A'),
      '\n⚠ DISCLAIMER: AI-assisted analysis only. Clinical correlation required.',
    ].join('\n\n');

    const dbResult = await pool.query(
      `INSERT INTO medical_records
         (patient_id, provider_id, record_type, title, description, diagnosis, visit_date, created_at, updated_at)
       VALUES ($1, $2, 'imaging', $3, $4, $5, $6, NOW(), NOW())
       RETURNING id, patient_id, record_type, title, visit_date, created_at`,
      [
        patientId,
        providerId,
        title,
        fullText,
        (sections.diagnosis || '').slice(0, 1000) || null,
        visitDate,
      ]
    );

    console.log('[dicomAnalysis] saved record id:', dbResult.rows[0]?.id, 'for patient:', patientId);

    res.status(201).json({
      message:  'DICOM analysis complete',
      recordId: dbResult.rows[0]?.id,
      analysis: sections,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
