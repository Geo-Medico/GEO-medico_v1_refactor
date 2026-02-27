# Voice Transcriber Service

Small FastAPI wrapper around [`faster-whisper`](https://github.com/SYSTRAN/faster-whisper) that powers the voice intake flow without calling Google APIs. The appointment service calls this component via HTTP (default `http://localhost:9000`).

## Prerequisites

1. **Python 3.10+** (3.11 recommended)
2. **FFmpeg** available on your `PATH`
   - Windows: `choco install ffmpeg` or download from https://ffmpeg.org
3. (Optional) GPU with CUDA if you plan to run larger Whisper models.

## Installation

```powershell
cd services\voice-transcriber
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Configuration

Environment variables (all optional):

| Variable | Default | Description |
|----------|---------|-------------|
| `WHISPER_MODEL_SIZE` | `small` | Model size (`tiny`, `base`, `small`, `medium`, `large-v3`, etc.) |
| `WHISPER_DEVICE` | `cpu` | `cpu` or `cuda` |
| `WHISPER_COMPUTE_TYPE` | `int8_float32` | Precision; use `float16` on GPU |
| `WHISPER_DEFAULT_LANGUAGE` | `en` | Fallback language code when none is supplied |
| `WHISPER_MAX_AUDIO_BYTES` | `4000000` | Reject payloads above this size |

## Running the service

```powershell
cd services\voice-transcriber
.\.venv\Scripts\Activate.ps1
uvicorn app:app --host 0.0.0.0 --port 9000
```

Endpoints:

- `GET /health` – readiness probe
- `POST /transcribe` – accepts JSON `{ audioContent, languageCode?, mimeType?, translateToEnglish? }`

## Wiring it into the platform

1. Start this service **before** `start-dev.ps1` so that the appointment service can reach `VOICE_SERVICE_URL`.
2. Add the following to your root `.env` (and re-run `start-dev.ps1` to copy it everywhere):
   ```
   VOICE_SERVICE_URL=http://localhost:9000
   VOICE_SERVICE_TIMEOUT_MS=45000
   ```
3. Restart the appointment service (or re-run `start-dev.ps1`).

The web UI now records microphone audio, sends it to the appointment service, which forwards the payload to this Whisper wrapper for transcription + translation to English.
