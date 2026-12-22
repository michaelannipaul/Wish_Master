"""Superadmin dashboard endpoints for managing users and monitoring failed deliveries."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.auth import require_superadmin
from app.database import get_db
from app.models import ScheduledWish, User, UserRole, WishStatus
from app.schemas import ScheduledWishRead, UserRead

router = APIRouter(prefix="/api/admin", tags=["Superadmin"])


@router.get("/users", response_model=list[UserRead])
def list_all_users(
    _admin: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> list[User]:
    """List all registered users (Superadmin only)."""
    return list(db.scalars(select(User).order_by(User.created_at.desc())).all())


@router.patch("/users/{user_id}/role", response_model=UserRead)
def update_user_role(
    user_id: int,
    role: UserRole,
    admin_user: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> User:
    """Update a user's role (Superadmin only)."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == admin_user.id and role != UserRole.SUPERADMIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot revoke your own superadmin privileges.",
        )
    user.role = role
    db.commit()
    db.refresh(user)
    return user


@router.get("/wishes", response_model=list[ScheduledWishRead])
def list_all_wishes(
    wish_status: WishStatus | None = Query(default=None, alias="status"),
    _admin: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> list[ScheduledWish]:
    """Monitor all scheduled wishes across the platform, optionally filtered by status."""
    stmt = (
        select(ScheduledWish)
        .options(joinedload(ScheduledWish.recipient), joinedload(ScheduledWish.template))
        .order_by(ScheduledWish.scheduled_time.desc())
    )
    if wish_status is not None:
        stmt = stmt.where(ScheduledWish.status == wish_status)
    return list(db.scalars(stmt).all())


@router.get("/failed-wishes", response_model=list[ScheduledWishRead])
def list_failed_wishes(
    _admin: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> list[ScheduledWish]:
    """List all failed wish deliveries for troubleshooting and retry."""
    stmt = (
        select(ScheduledWish)
        .options(joinedload(ScheduledWish.recipient), joinedload(ScheduledWish.template))
        .where(ScheduledWish.status == WishStatus.FAILED)
        .order_by(ScheduledWish.scheduled_time.desc())
    )
    return list(db.scalars(stmt).all())


@router.post("/wishes/{wish_id}/retry", response_model=ScheduledWishRead)
def retry_failed_wish(
    wish_id: int,
    _admin: User = Depends(require_superadmin),
    db: Session = Depends(get_db),
) -> ScheduledWish:
    """Reset a failed wish back to PENDING so the scheduler picks it up."""
    stmt = (
        select(ScheduledWish)
        .options(joinedload(ScheduledWish.recipient), joinedload(ScheduledWish.template))
        .where(ScheduledWish.id == wish_id)
    )
    wish = db.scalar(stmt)
    if wish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scheduled wish not found.")

    wish.status = WishStatus.PENDING
    wish.error_message = None
    db.commit()
    db.refresh(wish)
    return wish
