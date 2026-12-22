"""IST (Asia/Kolkata) birthday wish scheduler & atomic cron dispatcher."""

import calendar
import logging
from datetime import date, datetime
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.config import IST, get_settings
from app.database import SessionLocal
from app.models import ChannelStatus, DeliveryMethod, Recipient, ScheduledWish, WishStatus
from app.services.notifications import (
    NotificationDeliveryError,
    build_surprise_url,
    build_whatsapp_share_url,
    resolve_wish_message,
    send_email_result,
    send_sender_reminder_email,
    send_sms_via_twilio,
    send_whatsapp_api,
)
from app.services.storage import cleanup_expired_media, has_cleanup_run_today

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler(timezone=IST)

# In-memory cache preventing unnecessary Neon wake-ups every minute when no wishes are due
NEXT_DUE_AT_IST: datetime | None = None


def invalidate_next_due_cache() -> None:
    """Reset NEXT_DUE_AT_IST whenever a wish is created, edited, rescheduled, or deleted."""
    global NEXT_DUE_AT_IST
    NEXT_DUE_AT_IST = None


def format_ist(dt: datetime) -> str:
    """Format a datetime in explicit IST string representation."""
    return dt.astimezone(IST).strftime("%Y-%m-%d %H:%M:%S IST")


def is_birthday_today(dob: date, local_today: date) -> bool:
    """Return True if local_today matches dob's month and day (ignoring birth year)."""
    if dob.month == 2 and dob.day == 29 and not calendar.isleap(local_today.year):
        return local_today.month == 2 and local_today.day == 28
    return dob.month == local_today.month and dob.day == local_today.day


def _resolve_timezone(tz_name: str | None) -> ZoneInfo:
    """Resolve recipient IANA timezone, defaulting to IST (Asia/Kolkata)."""
    candidate = (tz_name or "").strip() or "Asia/Kolkata"
    try:
        return ZoneInfo(candidate)
    except Exception:
        return IST


def _to_ist(dt: datetime) -> datetime:
    """Normalize naive or aware datetime into IST."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=IST)
    return dt.astimezone(IST)


def resolve_sender_display_name(wish: ScheduledWish) -> str:
    """Return explicit sender display name without ever leaking user email prefixes."""
    cust = wish.customization if isinstance(wish.customization, dict) else {}
    raw = wish.sender_display_name or cust.get("sender_display_name") or ""
    return raw.strip()


def _deliver_wish_payload(
    wish: ScheduledWish,
    now_ist: datetime,
    channel_override: DeliveryMethod | None = None,
) -> bool:
    """Execute delivery across Brevo/SMTP Email, WhatsApp handoff, or legacy Twilio SMS."""
    recipient = wish.recipient
    if recipient is None:
        wish.status = WishStatus.FAILED
        wish.error_message = "Associated recipient record is missing."
        return False

    try:
        resolve_wish_message(wish)
    except NotificationDeliveryError as exc:
        wish.status = WishStatus.FAILED
        wish.error_message = str(exc)
        return False

    current_settings = get_settings()
    channel = channel_override or wish.delivery_method
    surprise_url = build_surprise_url(wish.slug)
    cust = wish.customization if isinstance(wish.customization, dict) else {}
    custom_subject = (cust.get("email_subject") or "").strip() if cust else ""
    custom_teaser = (cust.get("email_teaser") or "").strip() if cust else ""
    sender_name = resolve_sender_display_name(wish)
    creator_email = recipient.owner.email if recipient.owner else ""
    wa_url = build_whatsapp_share_url(recipient.phone_number, recipient.name, surprise_url, sender_name)

    run_email = channel in (
        DeliveryMethod.EMAIL,
        DeliveryMethod.BOTH,
        DeliveryMethod.EMAIL_PLUS_WA_REMINDER,
    )
    run_secondary = channel in (
        DeliveryMethod.SMS,
        DeliveryMethod.BOTH,
        DeliveryMethod.WHATSAPP_MANUAL,
        DeliveryMethod.EMAIL_PLUS_WA_REMINDER,
    )

    if run_email:
        if not recipient.email:
            wish.email_status = ChannelStatus.FAILED
            wish.email_error = "Recipient email is missing for Email delivery."
        else:
            res = send_email_result(
                to_email=recipient.email,
                subject=custom_subject or f"Happy Birthday, {recipient.name}! A Surprise Awaits",
                recipient_name=recipient.name,
                surprise_url=surprise_url,
                custom_teaser=custom_teaser or None,
                sender_display_name=sender_name or None,
            )
            if res["ok"]:
                wish.email_status = ChannelStatus.SENT
                wish.email_error = None
            else:
                wish.email_status = ChannelStatus.FAILED
                wish.email_error = str(res["error"])
    elif channel_override is None:
        wish.email_status = ChannelStatus.SKIPPED
        wish.email_error = None

    if run_secondary:
        twilio_ready = bool(
            current_settings.TWILIO_ACCOUNT_SID
            and current_settings.TWILIO_AUTH_TOKEN
            and current_settings.TWILIO_FROM_NUMBER
        )
        if channel in (DeliveryMethod.WHATSAPP_MANUAL, DeliveryMethod.EMAIL_PLUS_WA_REMINDER) or (
            channel == DeliveryMethod.BOTH and not twilio_ready
        ):
            # ₹0 WhatsApp manual handoff: send creator a reminder email with the direct wa.me link
            wa_api_res = send_whatsapp_api(
                recipient.phone_number or "", recipient.name, surprise_url, sender_name
            )
            if wa_api_res["ok"]:
                wish.sms_status = ChannelStatus.SENT
                wish.sms_error = None
            elif creator_email:
                rem = send_sender_reminder_email(creator_email, recipient.name, wa_url, surprise_url)
                if rem["ok"]:
                    wish.sms_status = ChannelStatus.SENT
                    wish.sms_error = None
                else:
                    wish.sms_status = ChannelStatus.FAILED
                    wish.sms_error = str(rem["error"])
            else:
                wish.sms_status = ChannelStatus.SKIPPED
                wish.sms_error = None
        else:
            # Legacy Twilio SMS route
            try:
                if not recipient.phone_number:
                    raise NotificationDeliveryError("Recipient phone number is missing for SMS delivery.")
                send_sms_via_twilio(
                    to_number=recipient.phone_number,
                    recipient_name=recipient.name,
                    surprise_url=surprise_url,
                    sender_display_name=sender_name or None,
                )
                wish.sms_status = ChannelStatus.SENT
                wish.sms_error = None
            except NotificationDeliveryError as exc:
                wish.sms_status = ChannelStatus.FAILED
                wish.sms_error = str(exc)
    elif channel_override is None:
        wish.sms_status = ChannelStatus.SKIPPED
        wish.sms_error = None

    attempted: list[ChannelStatus] = []
    if run_email:
        attempted.append(wish.email_status)
    if run_secondary:
        attempted.append(wish.sms_status)

    sent_any = any(s == ChannelStatus.SENT for s in attempted)
    failed_any = any(s == ChannelStatus.FAILED for s in attempted)

    if sent_any and not failed_any:
        wish.status = WishStatus.SENT
        wish.sent_at = now_ist
        wish.error_message = None
    elif sent_any and failed_any:
        wish.status = WishStatus.PARTIAL
        wish.sent_at = now_ist
        wish.error_message = "; ".join(e for e in (wish.email_error, wish.sms_error) if e)
    else:
        wish.status = WishStatus.FAILED
        wish.error_message = "; ".join(e for e in (wish.email_error, wish.sms_error) if e) or "Delivery failed."

    return sent_any


def dispatch_single_wish_now(
    wish: ScheduledWish,
    db: Session,
    channel_override: DeliveryMethod | None = None,
) -> bool:
    """Immediately dispatch a specific wish and persist per-channel statuses."""
    now_ist = datetime.now(IST)
    sent = _deliver_wish_payload(wish, now_ist, channel_override=channel_override)
    db.commit()
    db.refresh(wish)
    return sent


def claim_and_dispatch_due_wishes(db: Session | None = None) -> dict[str, object]:
    """Atomically claim due PENDING wishes, skipping DB queries when NEXT_DUE_AT_IST is in the future."""
    global NEXT_DUE_AT_IST
    now_ist = datetime.now(IST)

    # Fast-path: let Neon stay auto-suspended when nothing is due and daily cleanup already ran
    if NEXT_DUE_AT_IST is not None and now_ist < NEXT_DUE_AT_IST and has_cleanup_run_today():
        return {"skipped": True, "reason": "no_due_wishes", "checked_at_ist": format_ist(now_ist)}

    owns_session = db is None
    session = db or SessionLocal()
    today_ist = now_ist.date()
    claimed_ids: list[int] = []
    sent_count = 0
    failed_count = 0

    try:
        candidates = list(
            session.scalars(
                select(ScheduledWish)
                .options(joinedload(ScheduledWish.recipient).joinedload(Recipient.owner))
                .where(ScheduledWish.status == WishStatus.PENDING)
            ).all()
        )

        due_ids: list[int] = []
        for wish in candidates:
            if wish.recipient is None:
                continue
            tz = _resolve_timezone(wish.recipient.timezone)
            recipient_today = now_ist.astimezone(tz).date() if wish.recipient.timezone else today_ist
            if is_birthday_today(wish.recipient.dob, recipient_today) and _to_ist(wish.scheduled_time) <= now_ist:
                due_ids.append(wish.id)

        # Atomic claim inside transaction
        for wid in due_ids:
            res = session.execute(
                update(ScheduledWish)
                .where(ScheduledWish.id == wid, ScheduledWish.status == WishStatus.PENDING)
                .values(status=WishStatus.PROCESSING)
            )
            if res.rowcount == 1:
                claimed_ids.append(wid)
        session.commit()

        # Dispatch each claimed wish
        if claimed_ids:
            claimed_wishes = list(
                session.scalars(
                    select(ScheduledWish)
                    .options(
                        joinedload(ScheduledWish.recipient).joinedload(Recipient.owner),
                        joinedload(ScheduledWish.template),
                    )
                    .where(ScheduledWish.id.in_(claimed_ids))
                ).all()
            )
            for wish in claimed_wishes:
                if _deliver_wish_payload(wish, now_ist):
                    sent_count += 1
                else:
                    failed_count += 1
            session.commit()

        # Daily 30-day expired media cleanup
        cleanup_expired_media(session)

        # Refresh NEXT_DUE_AT_IST to earliest remaining PENDING wish (or next IST midnight sentinel)
        remaining = list(
            session.scalars(
                select(ScheduledWish.scheduled_time).where(ScheduledWish.status == WishStatus.PENDING)
            ).all()
        )
        if remaining:
            earliest = min(_to_ist(t) for t in remaining)
            NEXT_DUE_AT_IST = earliest
        else:
            tomorrow_midnight = datetime(
                today_ist.year, today_ist.month, today_ist.day, 0, 0, 0, tzinfo=IST
            )
            # Far-future sentinel until next IST day (invalidated immediately on any wish mutation)
            NEXT_DUE_AT_IST = tomorrow_midnight.replace(year=today_ist.year + 1)

        msg = (
            f"[Scheduler | {format_ist(now_ist)}] "
            f"claimed={len(claimed_ids)} sent={sent_count} failed={failed_count} "
            f"next_due={format_ist(NEXT_DUE_AT_IST)}"
        )
        print(msg, flush=True)
        logger.info(msg)
    except Exception:
        session.rollback()
        logger.exception("[Scheduler | %s] Unhandled error during dispatch sweep.", format_ist(now_ist))
    finally:
        if owns_session:
            session.close()

    return {
        "checked_at_ist": format_ist(now_ist),
        "claimed": len(claimed_ids),
        "sent": sent_count,
        "failed": failed_count,
    }


def dispatch_due_birthday_wishes(db: Session | None = None) -> dict[str, object]:
    """Alias kept for existing APScheduler job references."""
    return claim_and_dispatch_due_wishes(db)


def start_scheduler() -> None:
    """Start in-process APScheduler in IST only when ENABLE_LOCAL_SCHEDULER=true."""
    if not get_settings().ENABLE_LOCAL_SCHEDULER:
        print("[Scheduler] Disabled (ENABLE_LOCAL_SCHEDULER=false); using external cron endpoint.", flush=True)
        return
    if scheduler.running:
        return

    midnight_job = scheduler.add_job(
        dispatch_due_birthday_wishes,
        trigger=CronTrigger(hour=0, minute=0, timezone=IST),
        id="daily_midnight_ist_birthday_dispatch",
        replace_existing=True,
    )
    sweep_job = scheduler.add_job(
        dispatch_due_birthday_wishes,
        trigger=IntervalTrigger(minutes=1, timezone=IST),
        id="minute_ist_birthday_dispatch_sweep",
        replace_existing=True,
    )
    scheduler.start()
    startup_msg = (
        f"[Scheduler | {format_ist(datetime.now(IST))}] APScheduler started in Asia/Kolkata | "
        f"midnight_next={midnight_job.next_run_time.isoformat() if midnight_job.next_run_time else 'N/A'} | "
        f"sweep_next={sweep_job.next_run_time.isoformat() if sweep_job.next_run_time else 'N/A'}"
    )
    print(startup_msg, flush=True)
    logger.info(startup_msg)


def stop_scheduler() -> None:
    """Gracefully shut down APScheduler."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped.")
