"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo
from pydantic_settings import BaseSettings, SettingsConfigDict

IST = ZoneInfo("Asia/Kolkata")
BACKEND_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """Strongly-typed application settings."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Wish Master API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # PostgreSQL / Supabase connection string
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/wish_master"

    # JWT Configuration
    SECRET_KEY: str = "dev-insecure-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Super Admin Seed
    SUPERADMIN_EMAIL: str = "aniruddhap626@gmail.com"
    SUPERADMIN_PASSWORD: str = "WishMasterAdmin!2026"

    # Brevo HTTPS Email API (Production on Render Free)
    BREVO_API_KEY: str = ""
    BREVO_SENDER_EMAIL: str = ""
    BREVO_SENDER_NAME: str = "Wish Master"

    # Twilio SMS Gateway (Legacy / Optional)
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""

    # WhatsApp Cloud API Adapter Slot (Disabled by default for ₹0 manual handoff)
    WHATSAPP_API_ENABLED: bool = False

    # SMTP Email Dispatcher (Local dev fallback when BREVO_API_KEY is unset)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_USE_TLS: bool = True

    # Cloudinary Storage (Free tier: 25 credits/mo — primary prod media storage)
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # Supabase Storage (Optional secondary; falls back to local /uploads when unset)
    SUPABASE_URL: str = ""
    SUPABASE_SECRET_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "wish-media"

    # Cron & Local Scheduler
    CRON_SECRET: str = ""
    ENABLE_LOCAL_SCHEDULER: bool = True

    # CORS & Public Surprise Links
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    FRONTEND_URL: str = "http://localhost:5173"

    # Media Uploads
    UPLOADS_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 25

    @property
    def effective_smtp_user(self) -> str:
        """Return SMTP_USER (or fallback SMTP_USERNAME) stripped of surrounding whitespace."""
        return (self.SMTP_USER or self.SMTP_USERNAME).strip()

    @property
    def effective_smtp_password(self) -> str:
        """Sanitize 16-char Google App Passwords by removing spaces."""
        return self.SMTP_PASSWORD.replace(" ", "").strip()

    @property
    def cloudinary_configured(self) -> bool:
        """Return True when Cloudinary credentials are present."""
        return bool(
            self.CLOUDINARY_CLOUD_NAME.strip()
            and self.CLOUDINARY_API_KEY.strip()
            and self.CLOUDINARY_API_SECRET.strip()
        )

    @property
    def supabase_storage_configured(self) -> bool:
        """Return True when Supabase Storage env vars are present."""
        return bool(
            self.SUPABASE_URL.strip()
            and self.SUPABASE_SECRET_KEY.strip()
            and self.SUPABASE_STORAGE_BUCKET.strip()
        )

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated FRONTEND_ORIGIN (plus FRONTEND_URL) stripping trailing slashes."""
        raw_items = [
            *self.FRONTEND_ORIGIN.split(","),
            self.FRONTEND_URL,
        ]
        cleaned: list[str] = []
        for item in raw_items:
            origin = item.strip().rstrip("/")
            if origin and origin not in cleaned:
                cleaned.append(origin)
        return cleaned or ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
