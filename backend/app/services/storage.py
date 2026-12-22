"""Cloudinary (primary) / Supabase Storage (secondary) / local /uploads adapter + 30-day cleanup."""

import hashlib
import logging
import mimetypes
import time
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal

import httpx
from fastapi import HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import IST, get_settings
from app.models import ScheduledWish

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".webm"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_VIDEO_BYTES = 12 * 1024 * 1024  # 12 MB
CLOUDINARY_FOLDER = "wish-master"

_last_cleanup_date: str | None = None


def has_cleanup_run_today() -> bool:
    """Return True if 30-day expired media cleanup already ran for today's IST date."""
    return _last_cleanup_date == datetime.now(IST).date().isoformat()


def get_uploads_root() -> Path:
    """Resolve the local uploads directory path for local dev fallback."""
    settings = get_settings()
    root = Path(settings.UPLOADS_DIR)
    if not root.is_absolute():
        root = Path(__file__).resolve().parent.parent.parent / root
    root.mkdir(parents=True, exist_ok=True)
    return root


def _supabase_headers(content_type: str | None = None) -> dict[str, str]:
    """Build Supabase Storage headers handling both legacy JWT and new sb_secret_ keys."""
    settings = get_settings()
    key = settings.SUPABASE_SECRET_KEY.strip()
    headers: dict[str, str] = {"apikey": key}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = f"Bearer {key}"
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def _cloudinary_destroy_signature(public_id: str, timestamp: int, api_secret: str) -> str:
    """Compute SHA-1 signature for Cloudinary destroy API."""
    to_sign = f"public_id={public_id}&timestamp={timestamp}{api_secret}"
    return hashlib.sha1(to_sign.encode("utf-8")).hexdigest()


async def upload_media_object(file: UploadFile) -> dict[str, str]:
    """Validate and upload image/video to Cloudinary, Supabase Storage, or local /uploads."""
    original_name = file.filename or ""
    ext = Path(original_name).suffix.lower()

    if ext in ALLOWED_IMAGE_EXTENSIONS:
        media_type: Literal["image", "video"] = "image"
        max_bytes = MAX_IMAGE_BYTES
    elif ext in ALLOWED_VIDEO_EXTENSIONS:
        media_type = "video"
        max_bytes = MAX_VIDEO_BYTES
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Allowed: .jpg, .jpeg, .png, .webp, .mp4, .webm.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"{media_type.title()} exceeds maximum allowed size of {limit_mb} MB.",
        )

    safe_filename = f"{uuid.uuid4().hex}{ext}"
    mime_type = (
        file.content_type
        or mimetypes.guess_type(safe_filename)[0]
        or ("image/jpeg" if media_type == "image" else "video/mp4")
    )

    settings = get_settings()

    # 1. Primary: Cloudinary
    if settings.cloudinary_configured:
        cloud_name = settings.CLOUDINARY_CLOUD_NAME.strip()
        api_key = settings.CLOUDINARY_API_KEY.strip()
        api_secret = settings.CLOUDINARY_API_SECRET.strip()
        upload_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/{media_type}/upload"
        data = {
            "folder": CLOUDINARY_FOLDER,
            "public_id": Path(safe_filename).stem,
        }
        files = {"file": (safe_filename, content, mime_type)}

        try:
            async with httpx.AsyncClient(timeout=40.0) as client:
                resp = await client.post(
                    upload_url,
                    data=data,
                    files=files,
                    auth=(api_key, api_secret),
                )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Cloudinary upload failed: {exc}",
            ) from exc

        if resp.status_code not in (200, 201):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Cloudinary error ({resp.status_code}): {resp.text[:250]}",
            )

        body = resp.json()
        public_id = str(body.get("public_id") or "")
        return {
            "type": media_type,
            "url": str(body["secure_url"]),
            "filename": safe_filename,
            "storage_path": f"cloudinary:{media_type}:{public_id}",
        }

    # 2. Secondary: Supabase Storage
    if settings.supabase_storage_configured:
        base_url = settings.SUPABASE_URL.rstrip("/")
        bucket = settings.SUPABASE_STORAGE_BUCKET.strip()
        upload_url = f"{base_url}/storage/v1/object/{bucket}/{safe_filename}"
        headers = _supabase_headers(content_type=mime_type)
        headers["x-upsert"] = "false"

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(upload_url, content=content, headers=headers)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Supabase Storage upload failed: {exc}",
            ) from exc

        if resp.status_code not in (200, 201):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Supabase Storage error ({resp.status_code}): {resp.text[:250]}",
            )

        public_url = f"{base_url}/storage/v1/object/public/{bucket}/{safe_filename}"
        return {
            "type": media_type,
            "url": public_url,
            "filename": safe_filename,
            "storage_path": safe_filename,
        }

    # 3. Local dev fallback
    dest = get_uploads_root() / safe_filename
    dest.write_bytes(content)
    return {
        "type": media_type,
        "url": f"/uploads/{safe_filename}",
        "filename": safe_filename,
        "storage_path": safe_filename,
    }


def _delete_storage_object(storage_path: str) -> None:
    """Delete an asset from Cloudinary, Supabase Storage, or local /uploads."""
    if not storage_path:
        return
    settings = get_settings()

    if storage_path.startswith("cloudinary:") and settings.cloudinary_configured:
        parts = storage_path.split(":", 2)
        if len(parts) != 3:
            return
        _, resource_type, public_id = parts
        cloud_name = settings.CLOUDINARY_CLOUD_NAME.strip()
        api_key = settings.CLOUDINARY_API_KEY.strip()
        api_secret = settings.CLOUDINARY_API_SECRET.strip()
        ts = int(time.time())
        sig = _cloudinary_destroy_signature(public_id, ts, api_secret)
        destroy_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/{resource_type}/destroy"
        try:
            with httpx.Client(timeout=15.0) as client:
                client.post(
                    destroy_url,
                    data={
                        "public_id": public_id,
                        "timestamp": str(ts),
                        "api_key": api_key,
                        "signature": sig,
                    },
                )
        except Exception:
            logger.warning("[StorageCleanup] Failed deleting Cloudinary asset %s", public_id)
        return

    if settings.supabase_storage_configured:
        base_url = settings.SUPABASE_URL.rstrip("/")
        bucket = settings.SUPABASE_STORAGE_BUCKET.strip()
        delete_url = f"{base_url}/storage/v1/object/{bucket}/{storage_path.lstrip('/')}"
        try:
            with httpx.Client(timeout=15.0) as client:
                client.delete(delete_url, headers=_supabase_headers())
        except Exception:
            logger.warning("[StorageCleanup] Failed deleting Supabase object %s", storage_path)
        return

    local_path = get_uploads_root() / Path(storage_path).name
    if local_path.exists():
        try:
            local_path.unlink()
        except OSError:
            logger.warning("[StorageCleanup] Failed deleting local file %s", local_path)


def cleanup_expired_media(db: Session, force: bool = False) -> int:
    """Delete media objects older than 30 days past scheduled_time (runs at most once per IST day)."""
    global _last_cleanup_date
    today_ist_str = datetime.now(IST).date().isoformat()
    if not force and _last_cleanup_date == today_ist_str:
        return 0

    cutoff = datetime.now(IST) - timedelta(days=30)
    deleted_count = 0

    wishes = list(db.scalars(select(ScheduledWish)).all())
    for wish in wishes:
        if not wish.media_items:
            continue
        sched = (
            wish.scheduled_time.replace(tzinfo=IST)
            if wish.scheduled_time.tzinfo is None
            else wish.scheduled_time.astimezone(IST)
        )
        if sched >= cutoff:
            continue

        for item in wish.media_items:
            if not isinstance(item, dict):
                continue
            path = item.get("storage_path")
            if not path:
                url = str(item.get("url") or "")
                if "/public/" in url:
                    path = url.rsplit("/", 1)[-1]
                elif url.startswith("/uploads/"):
                    path = url.replace("/uploads/", "", 1)
            if path:
                _delete_storage_object(path)
                deleted_count += 1

        wish.media_items = []

    if deleted_count > 0:
        db.commit()
        logger.info("[StorageCleanup] Cleaned up %d expired media objects (>30d).", deleted_count)
    _last_cleanup_date = today_ist_str
    return deleted_count
