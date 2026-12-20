import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

# Base Directory Paths
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
load_dotenv()
DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
USERS_DATA_DIR = DATA_DIR / "users"
CHROMADB_DIR = DATA_DIR / "chromadb"

# Ensure essential data directories exist
RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DATA_DIR.mkdir(parents=True, exist_ok=True)
USERS_DATA_DIR.mkdir(parents=True, exist_ok=True)
CHROMADB_DIR.mkdir(parents=True, exist_ok=True)

# Environment Mode
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()  # development | production | test
IS_PRODUCTION = APP_ENV == "production"

# Relational Database Configuration
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR / 'app.db'}")

# Security / Authentication Settings
_DEV_FALLBACK_SECRET = "cprag_dev_secret_key_8492049182390182309128301923"
_KNOWN_WEAK_SECRETS = {
    "",
    "secret",
    "changeme",
    "default",
    "test",
    "password",
    _DEV_FALLBACK_SECRET,
}


def validate_secret_key(secret: str, app_env: str) -> str:
    """Reject missing, weak, or dev-default JWT secrets when running in production."""
    cleaned = (secret or "").strip()
    if app_env.lower() == "production":
        if cleaned in _KNOWN_WEAK_SECRETS or len(cleaned) < 32 or cleaned.startswith("REPLACE_WITH"):
            raise RuntimeError(
                "Invalid production SECRET_KEY: must be a unique random secret of at least 32 characters."
            )
        return cleaned
    return cleaned or _DEV_FALLBACK_SECRET


SECRET_KEY = validate_secret_key(os.getenv("SECRET_KEY", _DEV_FALLBACK_SECRET), APP_ENV)
ALGORITHM = "HS256"
JWT_ISSUER = os.getenv("JWT_ISSUER", "coderecall-ai")
JWT_AUDIENCE = os.getenv("JWT_AUDIENCE", "coderecall-ai-client")

# R4: Enforce short-lived access tokens (maximum 30 minutes)
_raw_access_mins = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
ACCESS_TOKEN_EXPIRE_MINUTES = max(1, min(30, _raw_access_mins))

# R4: Refresh Token & Cookie Settings
REFRESH_TOKEN_EXPIRE_DAYS = max(1, int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7")))
REFRESH_COOKIE_NAME = os.getenv("REFRESH_COOKIE_NAME", "coderecall_refresh_token")
_default_cookie_secure = "true" if IS_PRODUCTION else "false"
REFRESH_COOKIE_SECURE = os.getenv("REFRESH_COOKIE_SECURE", _default_cookie_secure).lower() in {
    "1", "true", "yes"
}
REFRESH_COOKIE_SAMESITE = os.getenv("REFRESH_COOKIE_SAMESITE", "lax").strip().lower()
if REFRESH_COOKIE_SAMESITE not in {"lax", "strict", "none"}:
    REFRESH_COOKIE_SAMESITE = "lax"

# R4: Password Policy
PASSWORD_MIN_LENGTH = max(8, int(os.getenv("PASSWORD_MIN_LENGTH", "8")))

# R4: CORS Settings
_DEFAULT_DEV_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


def parse_and_validate_cors_origins(raw_origins: str, app_env: str) -> List[str]:
    """
    Parse explicit allowed frontend origins from comma-separated FRONTEND_ORIGINS.
    Wildcards ('*') are strictly disallowed in production (and incompatible with credentials).
    """
    items = [o.strip().rstrip("/") for o in (raw_origins or "").split(",") if o.strip()]
    if app_env.lower() == "production":
        if not items:
            # Safe fail-closed production default: no origins permitted until explicitly configured
            return []
        if any(o == "*" or "*" in o for o in items):
            raise RuntimeError(
                "Wildcard origins are forbidden in FRONTEND_ORIGINS when APP_ENV=production."
            )
        return items

    if not items:
        return list(_DEFAULT_DEV_ORIGINS)
    # Never allow bare '*' alongside allow_credentials=True
    return [o for o in items if o != "*"]


FRONTEND_ORIGINS = parse_and_validate_cors_origins(
    os.getenv("FRONTEND_ORIGINS", ""), APP_ENV
)
CORS_ALLOW_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
CORS_ALLOW_HEADERS = [
    "Authorization",
    "Content-Type",
    "Accept",
    "Origin",
    "X-Requested-With",
]

# R4: Rate Limiting Settings
RATE_LIMIT_ENABLED = os.getenv("RATE_LIMIT_ENABLED", "true").lower() not in {"0", "false", "no"}
RATE_LIMIT_STORAGE_URI = os.getenv("RATE_LIMIT_STORAGE_URI", "memory://")
LOGIN_RATE_LIMIT = os.getenv("LOGIN_RATE_LIMIT", "5/minute")
CHAT_RATE_LIMIT = os.getenv("CHAT_RATE_LIMIT", "20/minute")
REGISTER_RATE_LIMIT = os.getenv("REGISTER_RATE_LIMIT", "5/hour")
REFRESH_RATE_LIMIT = os.getenv("REFRESH_RATE_LIMIT", "10/minute")
TRUSTED_PROXY_IPS = {
    ip.strip() for ip in os.getenv("TRUSTED_PROXY_IPS", "").split(",") if ip.strip()
}

# Phase 4: Vector Database & Embeddings Configuration
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")
CHROMA_PERSIST_DIR = str(CHROMADB_DIR)
CHROMA_COLLECTION_NAME = os.getenv("CHROMA_COLLECTION_NAME", "cp_submissions")
CHROMA_HNSW_SPACE = os.getenv("CHROMA_HNSW_SPACE", "cosine")
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1000"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "150"))
DEFAULT_TOP_K = int(os.getenv("DEFAULT_TOP_K", "20"))
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.22"))

# Phase 5: LLM & RAG Configuration
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "gemini").lower()  # "gemini", "openai", "groq", "mock"
LLM_MODEL = os.getenv("LLM_MODEL") or "gemini-3.5-flash-lite"
LLM_API_KEY = os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
MAX_RAG_CONTEXT_CHARS = int(os.getenv("MAX_RAG_CONTEXT_CHARS", "6000"))

# R2: Cross-Encoder Re-Ranking & Citation Verification Configuration
ENABLE_RERANKER = os.getenv("ENABLE_RERANKER", "true").lower() not in {"0", "false", "no"}
RERANKER_MODEL_NAME = os.getenv("RERANKER_MODEL_NAME", "cross-encoder/ms-marco-MiniLM-L-6-v2")
RERANKER_CANDIDATE_POOL = int(os.getenv("RERANKER_CANDIDATE_POOL", "40"))
RERANKER_TOP_K = int(os.getenv("RERANKER_TOP_K", "10"))

# R3: Automatic Incremental Sync Scheduler & Retry Configuration
SYNC_SCHEDULER_ENABLED = os.getenv("SYNC_SCHEDULER_ENABLED", "true").lower() not in {"0", "false", "no"}
SYNC_INTERVAL_MINUTES = max(1, int(os.getenv("SYNC_INTERVAL_MINUTES", "5")))
SYNC_MAX_RETRIES = max(1, int(os.getenv("SYNC_MAX_RETRIES", "3")))
SYNC_RETRY_MIN_SECONDS = float(os.getenv("SYNC_RETRY_MIN_SECONDS", "2"))
SYNC_RETRY_MAX_SECONDS = float(os.getenv("SYNC_RETRY_MAX_SECONDS", "30"))
