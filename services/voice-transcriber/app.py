import base64
import html
import logging
import os
import time
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from google.api_core import exceptions as google_exceptions
from google.cloud import speech
from google.cloud import translate_v2 as translate
from pydantic import BaseModel

logger = logging.getLogger("uvicorn.error")

# Backwards compatibility: fall back to the old Whisper limit if VOICE_MAX_AUDIO_BYTES is unset.
MAX_AUDIO_BYTES = int(
    os.getenv(
        "VOICE_MAX_AUDIO_BYTES",
        os.getenv("WHISPER_MAX_AUDIO_BYTES", 3_000_000),
    )
)

PRIMARY_LANGUAGE = os.getenv("SPEECH_PRIMARY_LANGUAGE", "or-IN").strip() or "or-IN"
_DEFAULT_LANGS = os.getenv("SPEECH_FALLBACK_LANGUAGES", "en-IN,en-US")
FALLBACK_LANGUAGES: List[str] = [code.strip() for code in _DEFAULT_LANGS.split(",") if code.strip()]

SPEECH_MODEL = os.getenv("SPEECH_MODEL", "latest_long")
SPEECH_USE_ENHANCED = os.getenv("SPEECH_USE_ENHANCED", "true").lower() == "true"
SPEECH_ENABLE_PUNCTUATION = os.getenv("SPEECH_ENABLE_PUNCTUATION", "true").lower() == "true"
TRANSLATE_ENABLED = os.getenv("TRANSLATE_ENABLED", "true").lower() == "true"
TRANSLATE_TARGET_LANGUAGE = os.getenv("TRANSLATE_TARGET_LANGUAGE", "en")
TRANSLATE_MODEL = os.getenv("TRANSLATE_MODEL", "nmt")

app = FastAPI(title="Voice Transcriber", version="2.1.0")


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


_speech_client: speech.SpeechClient | None = None
_translation_client: translate.Client | None = None


def get_speech_client() -> speech.SpeechClient:
    global _speech_client
    if _speech_client is None:
        _speech_client = speech.SpeechClient()
    return _speech_client


def get_translation_client() -> translate.Client:
    if not TRANSLATE_ENABLED:
        raise RuntimeError("Translation disabled via TRANSLATE_ENABLED=false")

    global _translation_client
    if _translation_client is None:
        _translation_client = translate.Client()
    return _translation_client


def decode_audio(encoded: str) -> bytes:
    try:
        raw = base64.b64decode(encoded)
    except Exception as exc:  # pylint: disable=broad-except
        raise HTTPException(status_code=400, detail="Invalid audioContent encoding") from exc

    if len(raw) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio payload too large")

    return raw


# Map 2-letter ISO 639-1 codes to full BCP-47 codes required by Google Speech-to-Text
_LANG_CODE_EXPANSION = {
    "or": "or-IN",
    "hi": "hi-IN",
    "bn": "bn-IN",
    "te": "te-IN",
    "ta": "ta-IN",
    "mr": "mr-IN",
    "gu": "gu-IN",
    "kn": "kn-IN",
    "ml": "ml-IN",
    "pa": "pa-IN",
    "ur": "ur-PK",
    "en": "en-IN",
}


def normalize_language_code(language_code: Optional[str]) -> Optional[str]:
    if not language_code:
        return None

    normalized = language_code.strip().replace("_", "-")
    # Expand bare 2-letter codes to full BCP-47 tags
    if normalized.lower() in _LANG_CODE_EXPANSION:
        normalized = _LANG_CODE_EXPANSION[normalized.lower()]
    return normalized or None


def final_language_codes(language_hint: Optional[str]) -> List[str]:
    codes: List[str] = []
    if language_hint:
        codes.append(language_hint)
    if PRIMARY_LANGUAGE not in codes:
        codes.append(PRIMARY_LANGUAGE)
    for code in FALLBACK_LANGUAGES:
        if code not in codes:
            codes.append(code)
    return codes


def infer_encoding(mime_type: Optional[str]) -> speech.RecognitionConfig.AudioEncoding:
    if not mime_type:
        return speech.RecognitionConfig.AudioEncoding.ENCODING_UNSPECIFIED

    normalized = mime_type.split(";")[0].strip().lower()
    mapping = {
        "audio/webm": speech.RecognitionConfig.AudioEncoding.WEBM_OPUS,
        "audio/ogg": speech.RecognitionConfig.AudioEncoding.OGG_OPUS,
        "audio/opus": speech.RecognitionConfig.AudioEncoding.OGG_OPUS,
        "audio/mp3": speech.RecognitionConfig.AudioEncoding.MP3,
        "audio/mpeg": speech.RecognitionConfig.AudioEncoding.MP3,
        "audio/wav": speech.RecognitionConfig.AudioEncoding.LINEAR16,
        "audio/x-wav": speech.RecognitionConfig.AudioEncoding.LINEAR16,
        "audio/flac": speech.RecognitionConfig.AudioEncoding.FLAC,
        "audio/amr": speech.RecognitionConfig.AudioEncoding.AMR,
        "audio/3gpp": speech.RecognitionConfig.AudioEncoding.AMR_WB,
    }
    return mapping.get(normalized, speech.RecognitionConfig.AudioEncoding.ENCODING_UNSPECIFIED)


# Languages not supported by enhanced/latest_long models — must use "default"
_DEFAULT_MODEL_ONLY_LANGS = {"or-IN", "or", "as-IN", "sd-IN", "mai-IN"}


def _select_model(primary_language: str) -> str:
    lang = primary_language.lower().split("-")[0]
    full = primary_language.lower()
    if full in _DEFAULT_MODEL_ONLY_LANGS or lang in {l.split("-")[0] for l in _DEFAULT_MODEL_ONLY_LANGS}:
        return "default"
    return SPEECH_MODEL


def transcribe_with_google(content: bytes, language_hint: Optional[str], encoding: speech.RecognitionConfig.AudioEncoding):
    client = get_speech_client()
    primary = language_hint or PRIMARY_LANGUAGE
    alternatives = [code for code in final_language_codes(language_hint) if code != primary]

    model = _select_model(primary)

    config = speech.RecognitionConfig(
        language_code=primary,
        alternative_language_codes=alternatives,
        enable_automatic_punctuation=SPEECH_ENABLE_PUNCTUATION,
        use_enhanced=SPEECH_USE_ENHANCED if model != "default" else False,
        model=model,
        encoding=encoding,
    )

    audio = speech.RecognitionAudio(content=content)

    try:
        response = client.recognize(config=config, audio=audio)
    except (google_exceptions.GoogleAPICallError, google_exceptions.RetryError) as exc:
        logger.error("Speech API call failed: %s", exc)
        raise HTTPException(status_code=502, detail="Speech API error") from exc

    if not response.results:
        raise HTTPException(status_code=422, detail="No transcription returned")

    first_result = response.results[0]
    if not first_result.alternatives:
        raise HTTPException(status_code=422, detail="No transcription alternatives returned")

    best = first_result.alternatives[0]
    transcript = (best.transcript or "").strip()
    confidence = best.confidence if best.confidence else None

    if not transcript:
        raise HTTPException(status_code=422, detail="Transcription was empty")

    detected_language = first_result.language_code or primary
    return transcript, detected_language, confidence


def maybe_translate(text: Optional[str], source_language: Optional[str]) -> Optional[str]:
    if not text:
        return text
    if not TRANSLATE_ENABLED or not TRANSLATE_TARGET_LANGUAGE:
        return text

    source = (source_language or "").lower()
    target = TRANSLATE_TARGET_LANGUAGE.lower()
    if source.startswith(target):
        return text

    try:
        client = get_translation_client()
    except RuntimeError:
        return text

    try:
        result = client.translate(
            text,
            target_language=TRANSLATE_TARGET_LANGUAGE,
            source_language=source_language,
            model=TRANSLATE_MODEL,
            format_="text",
        )
    except Exception as exc:  # pylint: disable=broad-except
        logger.warning(
            "Translation API call failed (%s -> %s): %s",
            source_language,
            TRANSLATE_TARGET_LANGUAGE,
            exc,
        )
        return text

    translated = result.get("translatedText") if isinstance(result, dict) else None
    return html.unescape(translated) if translated else text


@app.get("/health")
def health():
    return {"status": "ok", "model": f"google-speech-v1-{SPEECH_MODEL}"}


@app.post("/transcribe", response_model=TranscribeResponse)
def transcribe(request: TranscribeRequest):
    audio_bytes = decode_audio(request.audioContent)
    started = time.perf_counter()
    normalized_language = normalize_language_code(request.languageCode)

    encoding = infer_encoding(request.mimeType)
    original_text, detected_language, confidence = transcribe_with_google(
        audio_bytes, normalized_language, encoding
    )

    translated_text = None
    if request.translateToEnglish:
        translated_text = maybe_translate(original_text, detected_language)

    elapsed = (time.perf_counter() - started) * 1000

    return TranscribeResponse(
        originalText=original_text or None,
        translatedText=translated_text if request.translateToEnglish else None,
        languageCode=detected_language or normalized_language,
        confidence=confidence,
        model=f"google-speech-{SPEECH_MODEL}",
        processingMs=elapsed,
    )
