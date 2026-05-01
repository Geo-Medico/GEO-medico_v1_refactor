const express        = require('express');
const multer         = require('multer');
const axios          = require('axios');
const { spawnSync }  = require('child_process');
const os             = require('os');
const path           = require('path');
const fs             = require('fs');
const { pool }       = require('../config/database');

const router = express.Router();

// ── multer: memory storage, 10 MB limit, whitelist MIME types ─────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = [
      'application/pdf',
      'text/plain',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
    ];
    if (ok.includes(file.mimetype) || file.mimetype.startsWith('text/')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, TXT, PNG, and JPG files are supported'));
    }
  },
});

// ── text extraction ───────────────────────────────────────────────────────────
async function extractText(file) {
  const { buffer, mimetype, originalname } = file;

  // Plain text
  if (mimetype.startsWith('text/') || /\.(txt|text)$/i.test(originalname)) {
    return buffer.toString('utf8');
  }

  // PDF
  if (mimetype === 'application/pdf' || /\.pdf$/i.test(originalname)) {
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    return data.text || '';
  }

  // Image — tesseract first (great for printed text), llava fallback (for handwriting)
  if (mimetype.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(originalname)) {
    // Try tesseract first
    let tesseractText = '';
    const stamp  = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const tmpIn  = path.join(os.tmpdir(), `ocr_in_${stamp}.png`);
    const tmpOut = path.join(os.tmpdir(), `ocr_out_${stamp}`);
    try {
      fs.writeFileSync(tmpIn, buffer);
      const result = spawnSync('tesseract', [tmpIn, tmpOut, '-l', 'eng'], { timeout: 30000 });
      if (result.status === 0) {
        tesseractText = (fs.readFileSync(`${tmpOut}.txt`, 'utf8') || '').trim();
      }
    } catch {}
    finally {
      try { fs.unlinkSync(tmpIn); } catch {}
      try { fs.unlinkSync(`${tmpOut}.txt`); } catch {}
    }

    // If tesseract got enough text (printed/typed doc), use it
    if (tesseractText.length >= 40) {
      console.log('[uploadDoc] tesseract succeeded, chars:', tesseractText.length);
      return tesseractText;
    }

    // Tesseract got little/no text — likely handwriting, try llava vision
    console.log('[uploadDoc] tesseract short result, trying llava. chars:', tesseractText.length);
    try {
      const visionText = await extractTextWithVision(buffer);
      if (visionText && visionText.trim().length > 5) {
        return visionText;
      }
    } catch (err) {
      console.warn('[uploadDoc] llava vision failed:', err.message);
    }

    return tesseractText; // return whatever tesseract got (may be empty)
  }

  throw new Error('Unsupported file type: ' + mimetype);
}

// ── llava vision: extract text from image ────────────────────────────────────
async function extractTextWithVision(imageBuffer) {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://172.18.0.1:11434';
  const model     = 'llava:7b';
  const b64       = imageBuffer.toString('base64');

  const resp = await axios.post(
    `${ollamaUrl}/api/generate`,
    {
      model,
      prompt: 'This is a handwritten or printed medical document. Please read all text exactly as written, preserving the original content including dates, names, diagnoses, medications, dosages, and instructions. Output only the raw transcription of the text you can see.',
      images: [b64],
      stream: false,
    },
    { timeout: 300000 }
  );
  return (resp.data?.response || '').trim();
}

// ── Ollama structuring ────────────────────────────────────────────────────────
async function structureWithOllama(rawText, filename) {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://172.18.0.1:11434';
  const model     = process.env.OLLAMA_MODEL || 'phi3.5:latest';
  const timeout   = parseInt(process.env.OLLAMA_TIMEOUT_MS || '90000', 10);

  const prompt =
`You are a medical documentation assistant. A patient uploaded a handwritten or scanned prescription ("${filename}").
Your job is to transcribe and structure the raw text into a clean medical record.

IMPORTANT RULES:
- Copy all text EXACTLY as found - do NOT redact, omit, or mark anything as private
- Do NOT use placeholders like [Redacted] or [Not provided] for information that IS present
- Fix obvious handwriting misreads (e.g. "Cantey" likely means "Artery", "Echo Sprin" likely means "Ecosprin")
- Only use placeholders for fields genuinely absent from the source text
- Preserve all drug names, dosages, dates, and diagnoses exactly

Use these sections:
Date:
Patient:
Diagnosis / Conditions:
Medications: (list each with drug name, dose, frequency, duration)
Instructions:
Follow-up / Notes:

--- Raw text from document ---
${rawText.slice(0, 4000)}
--- End ---

Structured Record:`;

  try {
    const resp = await axios.post(
      `${ollamaUrl}/api/generate`,
      { model, prompt, stream: false },
      { timeout }
    );
    const structured = (resp.data?.response || '').trim();
    return structured.length > 20 ? structured : rawText;
  } catch (err) {
    console.warn('[uploadDoc] Ollama unavailable, using raw text:', err.message);
    return rawText; // graceful fallback
  }
}

// ── POST /api/prescriptions/upload-doc ────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const patientId = req.body.patientId ? parseInt(req.body.patientId, 10) : null;
    if (!patientId || isNaN(patientId)) {
      return res.status(400).json({ error: 'patientId is required' });
    }

    // Step 1 — extract text
    let rawText;
    const isImage = req.file.mimetype.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(req.file.originalname);
    try {
      rawText = await extractText(req.file);
    } catch (e) {
      console.error('[uploadDoc] extractText error:', e.message, e.stderr?.toString?.() || '');
      return res.status(422).json({ error: `Text extraction failed: ${e.message}` });
    }

    if (!rawText || rawText.trim().length < 5) {
      console.warn('[uploadDoc] empty text, mimetype:', req.file.mimetype, 'size:', req.file.size);
      rawText = `[Document uploaded: ${req.file.originalname}]\nText could not be extracted automatically. Please review the original document.`;
    }

    // Step 2 — AI structuring: skip phi3.5 for images (llava output is already good),
    // only run phi3.5 structuring for PDF/text where raw OCR needs cleaning
    const structuredText = isImage
      ? rawText
      : await structureWithOllama(rawText, req.file.originalname);

    // Step 3 — save as prescription
    const today  = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `INSERT INTO prescriptions
         (patient_id, doctor_id, visit_date, prescription_text, source, original_filename, created_at, updated_at)
       VALUES ($1, NULL, $2, $3, 'patient_upload', $4, NOW(), NOW())
       RETURNING *`,
      [patientId, today, structuredText, req.file.originalname]
    );

    res.status(201).json({
      message: 'Document processed and saved as prescription',
      record:  result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
