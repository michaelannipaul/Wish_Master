"""CRUD endpoints for managing 'Special One' birthday recipients."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Recipient, User
from app.schemas import RecipientCreate, RecipientRead, RecipientUpdate

router = APIRouter(prefix="/api/recipients", tags=["Recipients"])


def _get_owned_recipient(recipient_id: int, current_user: User, db: Session) -> Recipient:
    recipient = db.get(Recipient, recipient_id)
    if recipient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipient not found.")
    if recipient.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this recipient.")
    return recipient


@router.get("", response_model=list[RecipientRead])
def list_recipients(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Recipient]:
    """List all recipients belonging to the authenticated user."""
    stmt = (
        select(Recipient)
        .where(Recipient.user_id == current_user.id)
        .order_by(Recipient.name.asc())
    )
    return list(db.scalars(stmt).all())


@router.post("", response_model=RecipientRead, status_code=status.HTTP_201_CREATED)
def create_recipient(
    payload: RecipientCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Recipient:
    """Create a new birthday recipient for the authenticated user."""
    recipient = Recipient(
        user_id=current_user.id,
        name=payload.name,
        dob=payload.dob,
        phone_number=payload.phone_number,
        email=str(payload.email) if payload.email else None,
        timezone=payload.timezone,
    )
    db.add(recipient)
    db.commit()
    db.refresh(recipient)
    return recipient


@router.get("/{recipient_id}", response_model=RecipientRead)
def get_recipient(
    recipient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Recipient:
    """Fetch a single recipient by ID."""
    return _get_owned_recipient(recipient_id, current_user, db)


@router.put("/{recipient_id}", response_model=RecipientRead)
def update_recipient(
    recipient_id: int,
    payload: RecipientUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Recipient:
    """Update an existing recipient's details."""
    recipient = _get_owned_recipient(recipient_id, current_user, db)
    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if field == "email" and value is not None:
            value = str(value)
        setattr(recipient, field, value)

    if not recipient.phone_number and not recipient.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Recipient must retain at least a phone number or an email address.",
        )

    db.commit()
    db.refresh(recipient)
    return recipient


@router.delete("/{recipient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recipient(
    recipient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a recipient and all associated scheduled wishes."""
    recipient = _get_owned_recipient(recipient_id, current_user, db)
    db.delete(recipient)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
