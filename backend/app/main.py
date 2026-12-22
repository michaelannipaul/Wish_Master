"""FastAPI application entrypoint with lifespan DB init, seeding, Supabase/local uploads, and atomic cron."""

from contextlib import asynccontextmanager
import hmac
import logging
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import generate_wish_slug
from app.routers import admin, auth, media, recipients, templates, wishes
from app.seed import seed_database
from app.services.scheduler import claim_and_dispatch_due_wishes, start_scheduler, stop_scheduler
from app.services.storage import get_uploads_root

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

settings = get_settings()


def _ensure_scheduled_wishes_columns() -> None:
    """Add new surprise-link & per-channel columns to existing databases without wiping rows."""
    inspector = inspect(engine)
    if "scheduled_wishes" not in inspector.get_table_names():
        return

    existing_cols = {col["name"] for col in inspector.get_columns("scheduled_wishes")}
    statements: list[str] = []
    if "slug" not in existing_cols:
        statements.append("ALTER TABLE scheduled_wishes ADD COLUMN slug VARCHAR(16)")
    if "template_theme" not in existing_cols:
        statements.append(
            "ALTER TABLE scheduled_wishes ADD COLUMN template_theme VARCHAR(32) NOT NULL DEFAULT 'CUTE'"
        )
    if "media_items" not in existing_cols:
        statements.append(
            "ALTER TABLE scheduled_wishes ADD COLUMN media_items JSON NOT NULL DEFAULT '[]'"
        )
    if "customization" not in existing_cols:
        statements.append("ALTER TABLE scheduled_wishes ADD COLUMN customization JSON")
    if "sender_display_name" not in existing_cols:
        statements.append("ALTER TABLE scheduled_wishes ADD COLUMN sender_display_name VARCHAR(80)")
    if "email_status" not in existing_cols:
        statements.append(
            "ALTER TABLE scheduled_wishes ADD COLUMN email_status VARCHAR(16) NOT NULL DEFAULT 'PENDING'"
        )
    if "sms_status" not in existing_cols:
        statements.append(
            "ALTER TABLE scheduled_wishes ADD COLUMN sms_status VARCHAR(16) NOT NULL DEFAULT 'PENDING'"
        )
    if "email_error" not in existing_cols:
        statements.append("ALTER TABLE scheduled_wishes ADD COLUMN email_error TEXT")
    if "sms_error" not in existing_cols:
        statements.append("ALTER TABLE scheduled_wishes ADD COLUMN sms_error TEXT")

    if statements:
        with engine.begin() as conn:
            for stmt in statements:
                conn.execute(text(stmt))
            rows = conn.execute(
                text("SELECT id FROM scheduled_wishes WHERE slug IS NULL OR slug = ''")
            ).fetchall()
            for (row_id,) in rows:
                conn.execute(
                    text("UPDATE scheduled_wishes SET slug = :slug WHERE id = :id"),
                    {"slug": generate_wish_slug(), "id": row_id},
                )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize tables, migrate columns, seed superadmin/templates, and optionally start APScheduler."""
    Base.metadata.create_all(bind=engine)
    _ensure_scheduled_wishes_columns()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

    start_scheduler()
    try:
        yield
    finally:
        stop_scheduler()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Automated surprise birthday wish scheduler (Brevo HTTPS Email + WhatsApp Handoff).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(get_uploads_root())), name="uploads")

app.include_router(auth.router)
app.include_router(recipients.router)
app.include_router(templates.router)
app.include_router(wishes.router)
app.include_router(media.router)
app.include_router(admin.router)


@app.get("/health", tags=["Health"])
def root_health_check() -> dict[str, str]:
    """Lightweight Render/uptime health check without touching the database."""
    return {"status": "ok"}


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """API health check endpoint."""
    return {"status": "ok", "service": settings.APP_NAME}


@app.post("/api/internal/dispatch-due", tags=["Internal Cron"])
def internal_dispatch_due(
    x_cron_secret: str | None = Header(default=None, alias="X-Cron-Secret"),
) -> dict[str, object]:
    """Atomically claim and dispatch due birthday wishes (called every minute by cron-job.org)."""
    expected_secret = get_settings().CRON_SECRET.strip()
    if not expected_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="CRON_SECRET is not configured on the server.",
        )
    if not x_cron_secret or not hmac.compare_digest(x_cron_secret, expected_secret):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Cron-Secret header.",
        )
    return claim_and_dispatch_due_wishes()
