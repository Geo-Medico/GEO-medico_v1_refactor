const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');

const router = express.Router();

const DEFAULT_SPEECH_LANGUAGE = process.env.VOICE_SPEECH_LANGUAGE || 'or-IN';
const MAX_AUDIO_BYTES = Number(process.env.VOICE_MAX_AUDIO_BYTES || 3_000_000);
const VOICE_SERVICE_URL = (process.env.VOICE_SERVICE_URL || 'http://localhost:9000').replace(/\/$/, '');
// Whisper can take a little while on larger clips, so default to a 90s axios timeout.
const VOICE_SERVICE_TIMEOUT_MS = Number(process.env.VOICE_SERVICE_TIMEOUT_MS || 90_000);

const stripBase64Prefix = (value = '') => {
  if (!value) return value;
  return value.includes(',') ? value.split(',').pop() : value;
};

const sanitizeAudio = (audioContent = '') => stripBase64Prefix(audioContent.trim());

router.post(
  ['/', '/transcribe'],
  [
    body('audioContent').isString().notEmpty(),
    body('languageCode').optional().isString(),
    body('mimeType').optional().isString(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioContent, languageCode, mimeType } = req.body;
    const sanitizedAudio = sanitizeAudio(audioContent);

    if (!sanitizedAudio) {
      return res.status(400).json({ error: 'audioContent is required' });
    }

    const estimatedBytes = sanitizedAudio.length * 0.75;
    if (estimatedBytes > MAX_AUDIO_BYTES) {
      return res.status(413).json({ error: 'Audio payload too large' });
    }

    const speechLanguage = languageCode || DEFAULT_SPEECH_LANGUAGE;

    try {
      const { data } = await axios.post(
        `${VOICE_SERVICE_URL}/transcribe`,
        {
          audioContent: sanitizedAudio,
          mimeType,
          languageCode: speechLanguage,
          translateToEnglish: true,
        },
        { timeout: VOICE_SERVICE_TIMEOUT_MS }
      );

      const originalText = (data?.originalText || '').trim();
      const translatedText = (data?.translatedText || '').trim();

      if (!originalText && !translatedText) {
        return res.status(422).json({ error: 'No speech detected' });
      }

      res.json({
        originalText: originalText || null,
        translatedText: translatedText || null,
        languageCode: data?.languageCode || speechLanguage,
        transcriptionConfidence: data?.confidence ?? null,
        model: data?.model || 'faster-whisper',
        processingMs: data?.processingMs ?? null,
      });
    } catch (error) {
      if (error.response) {
        const { status, data: errData } = error.response;
        return res.status(status).json(
          typeof errData === 'object' ? errData : { error: 'Transcription service error' }
        );
      }

      console.error('Voice symptom processing failed:', error.message);
      next(error);
    }
  }
);

module.exports = router;
