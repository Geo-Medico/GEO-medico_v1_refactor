import base64
import logging
import os
import tempfile
import time
from typing import Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from faster_whisper import WhisperModel

logger = logging.getLogger("uvicorn.error")

MODEL_SIZE = os.getenv("WHISPER_MODEL_SIZE", "small")
MODEL_DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
MODEL_COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8_float32")
DEFAULT_LANGUAGE = os.getenv("WHISPER_DEFAULT_LANGUAGE", "en")
MAX_AUDIO_BYTES = int(os.getenv("WHISPER_MAX_AUDIO_BYTES", 3_000_000))

app = FastAPI(title="Voice Transcriber", version="1.0.0")


class TranscribeRequest(BaseModel):
    audioContent: str
    languageCode: Optional[str] = None
    mimeType: Optional[str] = None
    translateToEnglish: bool = True


class TranscribeResponse(BaseModel):
    originalText: Optional[str]
    translatedText: Optional[str]
    languageCode: Optional[str]
    confidence: Optional[float]
    model: str
    processingMs: float


_model: WhisperModel | None = None
SUPPORTED_LANGUAGE_CODES = frozenset(
    {
        "af",
        "am",
        "ar",
        "as",
        "az",
        "ba",
        "be",
        "bg",
        "bn",
        "bo",
        "br",
        "bs",
        "ca",
        "cs",
        "cy",
        "da",
        "de",
        "el",
        "en",
        "es",
        "et",
        "eu",
        "fa",
        "fi",
        "fo",
        "fr",
        "gl",
        "gu",
        "ha",
        "haw",
        "he",
        "hi",
        "hr",
        "ht",
        "hu",
        "hy",
        "id",
        "is",
        "it",
        "ja",
        "jw",
        "ka",
        "kk",
        "km",
        "kn",
        "ko",
        "la",
        "lb",
        "ln",
        "lo",
        "lt",
        "lv",
        "mg",
        "mi",
        "mk",
        "ml",
        "mn",
        "mr",
        "ms",
        "mt",
        "my",
        "ne",
        "nl",
        "nn",
        "no",
        "oc",
        "or",
        "pa",
        "pl",
        "ps",
        "pt",
        "ro",
        "ru",
        "sa",
        "sd",
        "si",
        "sk",
        "sl",
        "sn",
        "so",
        "sq",
        "sr",
        "su",
        "sv",
        "sw",
        "ta",
        "te",
        "tg",
        "th",
        "tk",
        "tl",
        "tr",
        "tt",
        "uk",
        "ur",
        "uz",
        "vi",
        "yi",
        "yo",
        "zh",
        "yue",
    }
)

MIME_SUFFIX_MAP = {
    "audio/webm": ".webm",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/ogg": ".ogg",
    "audio/m4a": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
}


def get_model() -> WhisperModel:
    global _model
    if _model is None:
        _model = WhisperModel(
            MODEL_SIZE,
            device=MODEL_DEVICE,
            compute_type=MODEL_COMPUTE_TYPE,
        )
    return _model


def infer_suffix(mime_type: Optional[str]) -> str:
    if not mime_type:
        return ".webm"
    normalized = mime_type.split(";")[0].strip().lower()
    return MIME_SUFFIX_MAP.get(normalized, ".webm")


def decode_audio_to_tempfile(encoded: str, mime_type: Optional[str]) -> str:
    try:
        raw = base64.b64decode(encoded)
    except Exception as exc:  # pylint: disable=broad-except
        raise HTTPException(status_code=400, detail="Invalid audioContent encoding") from exc

    if len(raw) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio payload too large")

    suffix = infer_suffix(mime_type)
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(raw)
        return tmp.name


def normalize_language_code(language_code: Optional[str]) -> Optional[str]:
    if not language_code:
        return None

    candidate = language_code.split("-")[0].lower()
    if candidate in SUPPORTED_LANGUAGE_CODES:
        return candidate

    # Fall back to automatic language detection rather than failing outright.
    return None


def run_transcription(audio_path: str, *, language: Optional[str], task: str):
    model = get_model()
    # Pass language=None to let Whisper auto-detect; don't default to "en".
    segments, info = model.transcribe(
        audio_path,
        language=language,
        task=task,
        beam_size=5,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 500},
    )

    text = " ".join(segment.text.strip() for segment in segments).strip()
    return text, info.language, getattr(info, "duration", None)


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_SIZE}


@app.post("/transcribe", response_model=TranscribeResponse)
def transcribe(request: TranscribeRequest):
    audio_path = decode_audio_to_tempfile(request.audioContent, request.mimeType)
    started = time.perf_counter()
    normalized_language = normalize_language_code(request.languageCode)

    try:
        try:
            original_text, detected_language, _ = run_transcription(
                audio_path, language=normalized_language, task="transcribe"
            )
        except Exception as exc:  # pylint: disable=broad-except
            logger.error(
                "Whisper transcription failed (lang=%s): %s",
                normalized_language,
                exc,
                exc_info=True,
            )
            raise HTTPException(
                status_code=422, detail=f"Transcription failed: {exc}"
            ) from exc

        # When callers supply a language, treat it as authoritative for downstream
        # translation/skipping logic so the system doesn't bounce back to Whisper's
        # automatic detection (which can be overly eager to label Odia speech as
        # English). This ensures consistent behavior for the Symptom Bot.
        preferred_language = normalized_language or detected_language

        translated_text = None
        if request.translateToEnglish:
            lang = (preferred_language or "").lower()
            if lang.startswith("en"):
                translated_text = original_text
            else:
                try:
                    translated_text, _, _ = run_transcription(
                        audio_path, language=preferred_language, task="translate"
                    )
                except Exception as exc:  # pylint: disable=broad-except
                    logger.warning(
                        "Whisper translate failed (lang=%s), falling back to original: %s",
                        preferred_language,
                        exc,
                    )
                    translated_text = original_text

        elapsed = (time.perf_counter() - started) * 1000
        return TranscribeResponse(
            originalText=original_text or None,
            translatedText=(translated_text or None),
            languageCode=preferred_language or request.languageCode,
            confidence=None,
            model=f"faster-whisper-{MODEL_SIZE}",
            processingMs=elapsed,
        )
    finally:
        if os.path.exists(audio_path):
            os.remove(audio_path)
