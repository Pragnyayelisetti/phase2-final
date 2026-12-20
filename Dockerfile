# CodeRecall AI - Backend Dockerfile (FastAPI + SQLite/Postgres + ChromaDB + Sentence Transformers)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    APP_ENV=production \
    HF_HOME=/app/.cache/huggingface \
    SENTENCE_TRANSFORMERS_HOME=/app/.cache/sentence_transformers

WORKDIR /app

# Install minimal system deps (curl for healthcheck, build tools only if needed for wheels)
RUN apt-get update && apt-get install -y --no-install-recommends \
        curl \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first for better layer caching
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --upgrade pip && pip install -r /app/backend/requirements.txt

# Copy backend application source (no .env or user data — excluded via .dockerignore)
COPY backend/app /app/backend/app
COPY backend/evaluation /app/backend/evaluation

# Prepare writable data & model cache directories for non-root user
RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /app/backend/data/raw /app/backend/data/processed /app/backend/data/users /app/backend/data/chromadb /app/.cache \
    && chown -R appuser:appuser /app

USER appuser
WORKDIR /app/backend

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8000/health || exit 1

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
