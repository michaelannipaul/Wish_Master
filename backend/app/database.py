"""Neon / PostgreSQL IPv4 & pooler-safe database engine."""

from collections.abc import Generator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import get_settings

settings = get_settings()


def _normalize_database_url(raw_url: str) -> str:
    """Normalize postgres:// URLs, preserve sslmode=require for Neon, and strip channel_binding."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]

    if url.startswith("sqlite"):
        return url

    parts = urlsplit(url)
    query_items = parse_qsl(parts.query, keep_blank_values=True)

    # Strip channel_binding=require so PgBouncer / psycopg never fail
    filtered: list[tuple[str, str]] = [
        (k, v) for k, v in query_items if k.lower() != "channel_binding"
    ]

    is_neon_or_ssl = "-pooler" in parts.netloc.lower() or "neon.tech" in parts.netloc.lower()
    has_sslmode = any(k.lower() == "sslmode" for k, _ in filtered)
    if is_neon_or_ssl and not has_sslmode:
        filtered.append(("sslmode", "require"))

    new_query = urlencode(filtered)
    return urlunsplit((parts.scheme, parts.netloc, parts.path, new_query, parts.fragment))


DATABASE_URL = _normalize_database_url(settings.DATABASE_URL)

engine_kwargs: dict[str, object] = {
    "pool_pre_ping": True,
    "pool_recycle": 300,
}

if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
elif ":6543" in DATABASE_URL:
    engine_kwargs["poolclass"] = NullPool
    if "postgresql+psycopg" in DATABASE_URL:
        engine_kwargs["connect_args"] = {"prepare_threshold": None}
else:
    engine_kwargs["pool_size"] = 10
    engine_kwargs["max_overflow"] = 20

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    class_=Session,
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and ensure cleanup."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
