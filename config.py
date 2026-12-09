import os
import secrets
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


def _get_or_create_dev_secret(filename: str) -> str:
    """
    Generate and persist a local-only random secret in instance/ for dev runs
    when environment variables are not explicitly configured, avoiding hardcoded keys.
    """
    instance_dir = os.path.join(BASE_DIR, "instance")
    os.makedirs(instance_dir, exist_ok=True)
    secret_path = os.path.join(instance_dir, filename)
    if os.path.exists(secret_path):
        with open(secret_path, "r", encoding="utf-8") as f:
            value = f.read().strip()
            if value:
                return value
    value = secrets.token_hex(32)
    with open(secret_path, "w", encoding="utf-8") as f:
        f.write(value)
    return value


def _normalize_database_url(raw_url: str | None) -> str:
    if not raw_url:
        sqlite_path = os.path.join(BASE_DIR, "instance", "tenderai.db")
        os.makedirs(os.path.dirname(sqlite_path), exist_ok=True)
        return f"sqlite:///{sqlite_path}"
    # Render / Heroku sometimes supply postgres:// which SQLAlchemy 2.x requires as postgresql://
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql://", 1)
    return raw_url


class Config:
    FLASK_ENV = os.environ.get("FLASK_ENV", "development")
    IS_PROD = FLASK_ENV == "production"

    SECRET_KEY = os.environ.get("SECRET_KEY") or (
        None if IS_PROD else _get_or_create_dev_secret(".flask_secret")
    )
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY") or (
        None if IS_PROD else _get_or_create_dev_secret(".jwt_secret")
    )

    if IS_PROD and (not SECRET_KEY or not JWT_SECRET_KEY):
        raise RuntimeError(
            "SECRET_KEY and JWT_SECRET_KEY environment variables must be set in production."
        )

    SQLALCHEMY_DATABASE_URI = _normalize_database_url(os.environ.get("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "10"))
    MAX_CONTENT_LENGTH = MAX_UPLOAD_MB * 1024 * 1024

    UPLOAD_ROOT = os.path.join(BASE_DIR, "uploads")
    ANALYSIS_UPLOAD_DIR = os.path.join(UPLOAD_ROOT, "analysis")
    VAULT_UPLOAD_DIR = os.path.join(UPLOAD_ROOT, "vault")

    LLM_PROVIDER = os.environ.get("LLM_PROVIDER", "none")
    LLM_API_KEY = os.environ.get("LLM_API_KEY", "")
    LLM_MODEL = os.environ.get("LLM_MODEL", "")
