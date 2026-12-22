"""CRUD endpoints for scheduling birthday wishes, instant delivery, and public surprise views."""

from datetime import date, datetime
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Body, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.config import IST
from app.database import get_db
from app.models import (
    ChannelStatus,
    DeliveryMethod,
    Recipient,
    ScheduledWish,
    Template,
    User,
    WishStatus,
    generate_wish_slug,
)
from app.schemas import (
    MediaItemSchema,
    PublicWishRead,
    RecipientRead,
    ScheduledWishCreate,
    ScheduledWishRead,
    ScheduledWishUpdate,
    SendNowRequest,
    SendNowResponse,
    TestEmailRequest,
    TestEmailResponse,
    UpcomingBirthdayItem,
    WishCustomization,
)
from app.services.notifications import (
    NotificationDeliveryError,
    build_surprise_url,
    build_whatsapp_share_url,
    send_email_via_smtp,
)
from app.services.scheduler import (
    dispatch_single_wish_now,
    invalidate_next_due_cache,
    resolve_sender_display_name,
)

router = APIRouter(prefix="/api/wishes", tags=["Scheduled Wishes"])


def _next_birthday(dob: date, today: date) -> tuple[date, int]:
    """Compute next birthday date (handling Feb 29 on non-leap years) and turning age."""
    for year_offset in (0, 1):
        target_year = today.year + year_offset
        try:
            candidate = dob.replace(year=target_year)
        except ValueError:
            candidate = date(target_year, 2, 28)
        if candidate >= today:
            return candidate, target_year - dob.year
    return date(today.year + 1, dob.month, dob.day), (today.year + 1) - dob.year


def _validate_delivery_channel(recipient: Recipient, method: DeliveryMethod) -> None:
    if method == DeliveryMethod.SMS and not recipient.phone_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Recipient '{recipient.name}' is missing a phone number for SMS delivery.",
        )
    if method in (DeliveryMethod.EMAIL, DeliveryMethod.EMAIL_PLUS_WA_REMINDER) and not recipient.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Recipient '{recipient.name}' is missing an email address for Email delivery.",
        )
    if method == DeliveryMethod.BOTH:
        missing: list[str] = []
        if not recipient.email:
            missing.append("email address")
        if not recipient.phone_number:
            missing.append("phone number")
        if missing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Recipient '{recipient.name}' is missing {' and '.join(missing)} required for Both delivery.",
            )


def _serialize_wish(wish: ScheduledWish) -> ScheduledWishRead:
    data = ScheduledWishRead.model_validate(wish)
    share_url = build_surprise_url(wish.slug)
    data.share_url = share_url
    data.whatsapp_share_url = build_whatsapp_share_url(
        phone=wish.recipient.phone_number if wish.recipient else None,
        recipient_name=wish.recipient.name if wish.recipient else "Friend",
        share_url=share_url,
        sender_display_name=resolve_sender_display_name(wish),
    )
    return data


def _get_owned_wish(wish_id: int, current_user: User, db: Session) -> ScheduledWish:
    stmt = (
        select(ScheduledWish)
        .options(joinedload(ScheduledWish.recipient), joinedload(ScheduledWish.template))
        .where(ScheduledWish.id == wish_id)
    )
    wish = db.scalar(stmt)
    if wish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scheduled wish not found.")
    if wish.recipient.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this wish.")
    return wish


@router.get("", response_model=list[ScheduledWishRead])
def list_wishes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ScheduledWishRead]:
    """List all scheduled wishes belonging to the current user."""
    stmt = (
        select(ScheduledWish)
        .join(Recipient, ScheduledWish.recipient_id == Recipient.id)
        .options(joinedload(ScheduledWish.recipient), joinedload(ScheduledWish.template))
        .where(Recipient.user_id == current_user.id)
        .order_by(ScheduledWish.scheduled_time.asc())
    )
    return [_serialize_wish(w) for w in db.scalars(stmt).all()]


@router.get("/upcoming", response_model=list[UpcomingBirthdayItem])
def list_upcoming_birthdays(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UpcomingBirthdayItem]:
    """Return all user recipients sorted by days remaining until their next birthday."""
    recipients = list(
        db.scalars(
            select(Recipient)
            .options(joinedload(Recipient.scheduled_wishes).joinedload(ScheduledWish.template))
            .where(Recipient.user_id == current_user.id)
        )
        .unique()
        .all()
    )

    items: list[UpcomingBirthdayItem] = []
    for recipient in recipients:
        try:
            tz = ZoneInfo(recipient.timezone)
        except Exception:
            tz = IST
        local_today = datetime.now(tz).date()
        next_bday, turning_age = _next_birthday(recipient.dob, local_today)
        days_until = (next_bday - local_today).days

        pending = [
            w for w in recipient.scheduled_wishes if w.status == WishStatus.PENDING
        ]
        pending.sort(key=lambda w: w.scheduled_time)

        items.append(
            UpcomingBirthdayItem(
                recipient=RecipientRead.model_validate(recipient),
                days_until_birthday=days_until,
                next_birthday_date=next_bday,
                turning_age=turning_age,
                scheduled_wishes_count=len(recipient.scheduled_wishes),
                pending_wish=_serialize_wish(pending[0]) if pending else None,
            )
        )

    items.sort(key=lambda item: item.days_until_birthday)
    return items


@router.post("", response_model=ScheduledWishRead, status_code=status.HTTP_201_CREATED)
def create_wish(
    payload: ScheduledWishCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScheduledWishRead:
    """Schedule a new birthday wish for a recipient."""
    recipient = db.get(Recipient, payload.recipient_id)
    if recipient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipient not found.")
    if recipient.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this recipient.")

    _validate_delivery_channel(recipient, payload.delivery_method)

    if payload.template_id is not None:
        template = db.get(Template, payload.template_id)
        if template is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected template not found.")

    slug = generate_wish_slug()
    while db.scalar(select(ScheduledWish.id).where(ScheduledWish.slug == slug)) is not None:
        slug = generate_wish_slug()

    cust_dict = payload.customization.model_dump(exclude_none=True) if payload.customization else None
    explicit_sender = (
        payload.sender_display_name
        or (cust_dict.get("sender_display_name") if cust_dict else None)
    )
    clean_sender = explicit_sender.strip() if isinstance(explicit_sender, str) and explicit_sender.strip() else None

    email_init = (
        ChannelStatus.PENDING
        if payload.delivery_method in (DeliveryMethod.EMAIL, DeliveryMethod.BOTH)
        else ChannelStatus.SKIPPED
    )
    sms_init = (
        ChannelStatus.PENDING
        if payload.delivery_method in (DeliveryMethod.SMS, DeliveryMethod.BOTH)
        else ChannelStatus.SKIPPED
    )

    wish = ScheduledWish(
        slug=slug,
        recipient_id=recipient.id,
        template_id=payload.template_id,
        custom_message=payload.custom_message,
        sender_display_name=clean_sender,
        template_theme=payload.template_theme,
        media_items=[item.model_dump() for item in payload.media_items],
        customization=cust_dict,
        delivery_method=payload.delivery_method,
        status=WishStatus.PENDING,
        email_status=email_init,
        sms_status=sms_init,
        scheduled_time=payload.scheduled_time,
    )
    db.add(wish)
    db.commit()
    invalidate_next_due_cache()

    return _serialize_wish(_get_owned_wish(wish.id, current_user, db))


@router.put("/{wish_id}", response_model=ScheduledWishRead)
def update_wish(
    wish_id: int,
    payload: ScheduledWishUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScheduledWishRead:
    """Update a scheduled wish."""
    wish = _get_owned_wish(wish_id, current_user, db)
    updates = payload.model_dump(exclude_unset=True)

    if "template_id" in updates and updates["template_id"] is not None:
        if db.get(Template, updates["template_id"]) is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected template not found.")

    if "delivery_method" in updates and updates["delivery_method"] is not None:
        _validate_delivery_channel(wish.recipient, updates["delivery_method"])

    for field, value in updates.items():
        if field == "media_items" and value is not None:
            value = [item.model_dump() if hasattr(item, "model_dump") else item for item in value]
        elif field == "customization" and value is not None:
            value = value.model_dump(exclude_none=True) if hasattr(value, "model_dump") else value
        setattr(wish, field, value)

    if wish.template_id is None and not (wish.custom_message and wish.custom_message.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Wish must have either a template or a custom message.",
        )

    db.commit()
    invalidate_next_due_cache()
    return _serialize_wish(_get_owned_wish(wish.id, current_user, db))


@router.delete("/{wish_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_wish(
    wish_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Cancel/delete a scheduled wish."""
    wish = _get_owned_wish(wish_id, current_user, db)
    db.delete(wish)
    db.commit()
    invalidate_next_due_cache()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/test-email", response_model=TestEmailResponse)
def send_test_email(
    payload: TestEmailRequest,
    _current_user: User = Depends(get_current_user),
) -> TestEmailResponse:
    """Immediately send a sample birthday surprise email to verify Gmail/SMTP settings."""
    sample_url = build_surprise_url("sample-preview")
    try:
        send_email_via_smtp(
            to_email=str(payload.to_email),
            subject="Wish Master Test — Birthday Surprise Email",
            recipient_name="Friend",
            surprise_url=sample_url,
            sender_display_name=None,
        )
        return TestEmailResponse(success=True, message=f"Test email sent to {payload.to_email}")
    except NotificationDeliveryError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.post("/{wish_id}/send-now", response_model=SendNowResponse)
def send_wish_now(
    wish_id: int,
    payload: SendNowRequest | None = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SendNowResponse:
    """Immediately dispatch a specific wish via EMAIL, SMS, or BOTH and persist per-channel status."""
    wish = _get_owned_wish(wish_id, current_user, db)
    target_channel = payload.channel if payload and payload.channel else wish.delivery_method
    _validate_delivery_channel(wish.recipient, target_channel)

    sent = dispatch_single_wish_now(wish, db, channel_override=target_channel)
    serialized = _serialize_wish(wish)

    if not sent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=wish.error_message or "Failed to send birthday wish.",
        )

    return SendNowResponse(
        success=True,
        status=wish.status,
        email_status=wish.email_status,
        sms_status=wish.sms_status,
        email_error=wish.email_error,
        sms_error=wish.sms_error,
        message=(
            f"Dispatched via {target_channel.value} (Email: {wish.email_status.value}, SMS: {wish.sms_status.value})"
        ),
        wish=serialized,
    )


@router.get("/public/{slug}", response_model=PublicWishRead)
def get_public_wish(slug: str, db: Session = Depends(get_db)) -> PublicWishRead:
    """Public unauthenticated endpoint returning the interactive surprise payload for a wish slug."""
    stmt = (
        select(ScheduledWish)
        .options(
            joinedload(ScheduledWish.recipient),
            joinedload(ScheduledWish.template),
        )
        .where(ScheduledWish.slug == slug)
    )
    wish = db.scalar(stmt)
    if wish is None or wish.recipient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Surprise wish not found.")

    raw_message = (
        wish.custom_message.strip()
        if wish.custom_message and wish.custom_message.strip()
        else (wish.template.content_text.strip() if wish.template else "Happy Birthday, {name}!")
    )
    resolved_message = raw_message.replace("{name}", wish.recipient.name)

    # Never leak user.email.split("@")[0] — return explicit sender_display_name or ""
    sender_name = resolve_sender_display_name(wish)

    cust_payload = dict(wish.customization) if isinstance(wish.customization, dict) else {}
    cust_payload["prompt_enabled"] = True

    return PublicWishRead(
        slug=wish.slug,
        recipient_name=wish.recipient.name,
        sender_name=sender_name,
        message=resolved_message,
        template_theme=wish.template_theme,
        media_items=[MediaItemSchema.model_validate(item) for item in (wish.media_items or [])],
        customization=WishCustomization.model_validate(cust_payload),
        scheduled_time=wish.scheduled_time,
    )
