FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

COPY app.py ./

EXPOSE 9100

ENV WHISPER_MODEL_SIZE=small \
    WHISPER_DEVICE=cpu \
    WHISPER_COMPUTE_TYPE=int8_float32 \
    WHISPER_DEFAULT_LANGUAGE=en \
    WHISPER_MAX_AUDIO_BYTES=3000000

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "9100"]
