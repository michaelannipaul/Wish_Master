"""Authenticated media upload router backed by Supabase Storage (local /uploads fallback)."""

from typing import Literal
from fastapi import APIRouter, Depends, File, UploadFile, status
from pydantic import BaseModel

from app.auth import get_current_user
from app.models import User
from app.services.storage import get_uploads_root, upload_media_object

router = APIRouter(prefix="/api/media", tags=["Media"])

__all__ = ["router", "get_uploads_root"]


class MediaUploadResponse(BaseModel):
    type: Literal["image", "video"]
    url: str
    filename: str
    storage_path: str


@router.post("/upload", response_model=MediaUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_media(
    file: UploadFile = File(...),
    _current_user: User = Depends(get_current_user),
) -> MediaUploadResponse:
    """Upload a photo (<=5 MB) or short video (<=12 MB) for a birthday surprise."""
    result = await upload_media_object(file)
    return MediaUploadResponse(**result)
