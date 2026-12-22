"""Wish template gallery endpoints (public read, superadmin write)."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import require_superadmin
from app.database import get_db
from app.models import Template, User
from app.schemas import TemplateCreate, TemplateRead, TemplateUpdate

router = APIRouter(prefix="/api/templates", tags=["Templates"])


@router.get("", response_model=list[TemplateRead])
def list_templates(
    category: str | None = Query(default=None, description="Optional category filter"),
    db: Session = Depends(get_db),
) -> list[Template]:
    """Return all global birthday wish templates, optionally filtered by category."""
    stmt = select(Template).order_by(Template.category.asc(), Template.id.asc())
    if category:
        stmt = stmt.where(Template.category.ilike(category.strip()))
    return list(db.scalars(stmt).all())


@router.post("", response_model=TemplateRead, status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreate,
    admin_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> Template:
    """Create a new global birthday template (Superadmin only)."""
    template = Template(
        category=payload.category.strip(),
        content_text=payload.content_text.strip(),
        created_by=admin_user.id,
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template


@router.put("/{template_id}", response_model=TemplateRead)
def update_template(
    template_id: int,
    payload: TemplateUpdate,
    _admin_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> Template:
    """Update a global birthday template (Superadmin only)."""
    template = db.get(Template, template_id)
    if template is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(template, field, value)

    db.commit()
    db.refresh(template)
    return template


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(
    template_id: int,
    _admin_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a global template (Superadmin only)."""
    template = db.get(Template, template_id)
    if template is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found.")
    db.delete(template)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
