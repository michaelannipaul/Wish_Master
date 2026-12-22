"""Notification delivery wrappers: Brevo HTTPS API, local SMTP fallback, and WhatsApp handoff."""

import html
import logging
import re
import smtplib
import traceback
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import quote

import httpx
import phonenumbers
from twilio.base.exceptions import TwilioRestException
from twilio.rest import Client as TwilioClient

from app.config import get_settings
from app.models import ScheduledWish

logger = logging.getLogger(__name__)
settings = get_settings()


class NotificationDeliveryError(RuntimeError):
    """Raised when an Email, SMS, or WhatsApp dispatch fails."""


def build_surprise_url(slug: str) -> str:
    """Build the shareable public surprise URL from configured FRONTEND_URL."""
    base_url = (settings.FRONTEND_URL or settings.FRONTEND_ORIGIN or "http://localhost:5173").rstrip("/")
    return f"{base_url}/wish/{slug}"


def build_whatsapp_share_url(
    phone: str | None,
    recipient_name: str,
    share_url: str,
    sender_display_name: str | None = None,
) -> str:
    """Build a zero-cost wa.me deep link with pre-filled birthday surprise teaser."""
    sender_clean = (sender_display_name or "").strip()
    who = sender_clean if sender_clean else "Someone special"
    text = (
        f"Happy Birthday, {recipient_name}! 🎉 {who} made an interactive birthday "
        f"surprise just for you. Tap to open: {share_url}"
    )
    encoded_text = quote(text, safe="")

    digits = re.sub(r"\D", "", phone or "")
    if len(digits) == 10:
        # Prefix Indian country code 91 for bare 10-digit numbers
        digits = f"91{digits}"

    if digits:
        return f"https://wa.me/{digits}?text={encoded_text}"
    return f"https://wa.me/?text={encoded_text}"


def send_whatsapp_api(
    to_number: str,
    recipient_name: str,
    surprise_url: str,
    sender_display_name: str | None = None,
) -> dict[str, object]:
    """Clean adapter slot for future Meta WhatsApp Cloud API integration."""
    current = get_settings()
    if not current.WHATSAPP_API_ENABLED:
        return {
            "ok": False,
            "error": "Automated WhatsApp Cloud API is disabled (WHATSAPP_API_ENABLED=false). Use the wa.me manual handoff link.",
            "provider": "whatsapp_stub",
        }
    return {
        "ok": False,
        "error": f"WhatsApp Cloud API credentials not configured for {to_number} ({recipient_name}).",
        "provider": "whatsapp_cloud",
    }


def resolve_wish_message(wish: ScheduledWish) -> str:
    """Resolve final wish text from custom_message or linked template, handling missing templates gracefully."""
    recipient_name = wish.recipient.name if wish.recipient else "Friend"

    raw_text: str | None = None
    if wish.custom_message and wish.custom_message.strip():
        raw_text = wish.custom_message.strip()
    elif wish.template is not None and wish.template.content_text.strip():
        raw_text = wish.template.content_text.strip()

    if not raw_text:
        raise NotificationDeliveryError(
            f"Wish #{wish.id} has neither a custom message nor an available template."
        )

    return raw_text.replace("{name}", recipient_name)


def _render_birthday_email_bodies(
    recipient_name: str,
    surprise_url: str,
    custom_teaser: str | None = None,
    sender_display_name: str | None = None,
) -> tuple[str, str]:
    """Return escaped (plain_text, html_content) bodies for a surprise email."""
    sender_clean = (sender_display_name or "").strip()
    default_teaser = (
        f"{sender_clean} sent you a birthday surprise filled with memories!"
        if sender_clean
        else "Someone special sent you a birthday surprise!"
    )
    teaser_copy = custom_teaser.strip() if custom_teaser and custom_teaser.strip() else default_teaser

    plain_body = (
        f"Happy Birthday, {recipient_name}!\n\n"
        f"{teaser_copy}\n"
        f"Open your surprise here: {surprise_url}\n\n"
        "— Delivered with love by Wish Master"
    )

    safe_name = html.escape(recipient_name)
    safe_teaser = html.escape(teaser_copy)
    safe_url = html.escape(surprise_url)
    html_body = f"""
    <html>
      <body style="margin:0;padding:32px;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;color:#f8fafc;">
        <div style="max-width:560px;margin:0 auto;background:linear-gradient(135deg,#1e1b4b,#311042);border:1px solid rgba(255,255,255,0.15);border-radius:20px;padding:32px;text-align:center;">
          <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#f472b6;margin-bottom:8px;">Wish Master Surprise</div>
          <h1 style="margin:0 0 12px;font-size:28px;color:#ffffff;">Happy Birthday, {safe_name}!</h1>
          <p style="font-size:15px;line-height:1.6;color:#e2e8f0;margin:0 0 28px;">
            {safe_teaser}
          </p>
          <a href="{safe_url}" style="display:inline-block;padding:14px 28px;border-radius:14px;background:linear-gradient(90deg,#ec4899,#8b5cf6);color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;">
            Tap to Open Your Surprise
          </a>
          <p style="font-size:12px;color:#94a3b8;margin-top:24px;word-break:break-all;">
            Or copy this link: <a href="{safe_url}" style="color:#f472b6;">{safe_url}</a>
          </p>
        </div>
      </body>
    </html>
    """
    return plain_body, html_body


def send_email_via_brevo(
    to_email: str,
    subject: str,
    recipient_name: str,
    html_content: str,
    text_content: str,
) -> dict[str, object]:
    """Send email over HTTPS port 443 using the Brevo Transactional Email API."""
    current = get_settings()
    api_key = current.BREVO_API_KEY.strip()
    sender_email = (current.BREVO_SENDER_EMAIL or current.effective_smtp_user).strip()
    sender_name = (current.BREVO_SENDER_NAME or "Wish Master").strip()

    if not api_key or not sender_email:
        return {
            "ok": False,
            "error": "Brevo config incomplete: set BREVO_API_KEY and BREVO_SENDER_EMAIL.",
            "provider": "brevo",
        }

    payload = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": to_email.strip(), "name": recipient_name}],
        "subject": subject,
        "htmlContent": html_content,
        "textContent": text_content,
    }
    headers = {
        "api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                "https://api.brevo.com/v3/smtp/email",
                json=payload,
                headers=headers,
            )
        if 200 <= resp.status_code < 300:
            logger.info("[Brevo] Email sent to %s (status=%s)", to_email, resp.status_code)
            return {"ok": True, "error": None, "provider": "brevo"}
        return {
            "ok": False,
            "error": f"Brevo API error ({resp.status_code}): {resp.text[:300]}",
            "provider": "brevo",
        }
    except Exception as exc:
        traceback.print_exc()
        return {
            "ok": False,
            "error": f"Brevo HTTPS error ({type(exc).__name__}): {exc}",
            "provider": "brevo",
        }


def send_email_result(
    to_email: str,
    subject: str,
    recipient_name: str,
    surprise_url: str,
    custom_teaser: str | None = None,
    sender_display_name: str | None = None,
) -> dict[str, object]:
    """Select Brevo HTTPS API when BREVO_API_KEY is set, else fallback to local Gmail SMTP."""
    if not to_email or "@" not in to_email:
        return {"ok": False, "error": f"Invalid recipient email address: '{to_email}'.", "provider": "none"}

    plain_body, html_body = _render_birthday_email_bodies(
        recipient_name=recipient_name,
        surprise_url=surprise_url,
        custom_teaser=custom_teaser,
        sender_display_name=sender_display_name,
    )

    current_settings = get_settings()
    if current_settings.BREVO_API_KEY.strip():
        return send_email_via_brevo(
            to_email=to_email,
            subject=subject,
            recipient_name=recipient_name,
            html_content=html_body,
            text_content=plain_body,
        )

    # Local development fallback: Gmail / SMTP
    smtp_host = current_settings.SMTP_HOST or "smtp.gmail.com"
    smtp_port = current_settings.SMTP_PORT or 587
    smtp_user = current_settings.effective_smtp_user
    smtp_password = current_settings.effective_smtp_password
    from_email = current_settings.SMTP_FROM_EMAIL.strip() or smtp_user

    if not (smtp_host and smtp_user and smtp_password and from_email):
        return {
            "ok": False,
            "error": "No email provider configured: set BREVO_API_KEY (prod) or SMTP_USER/SMTP_PASSWORD (local).",
            "provider": "smtp",
        }

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"Wish Master <{from_email}>"
    msg["To"] = to_email.strip()
    msg.attach(MIMEText(plain_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
            server.ehlo()
            if current_settings.SMTP_USE_TLS:
                server.starttls()
                server.ehlo()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        logger.info("[SMTP] Sent birthday surprise email to %s (%s)", to_email, surprise_url)
        return {"ok": True, "error": None, "provider": "smtp"}
    except Exception as exc:
        traceback.print_exc()
        return {"ok": False, "error": f"SMTP error ({type(exc).__name__}): {exc}", "provider": "smtp"}


def send_email_via_smtp(
    to_email: str,
    subject: str,
    recipient_name: str,
    surprise_url: str,
    custom_teaser: str | None = None,
    sender_display_name: str | None = None,
) -> None:
    """Compatibility wrapper raising NotificationDeliveryError on failure."""
    res = send_email_result(
        to_email=to_email,
        subject=subject,
        recipient_name=recipient_name,
        surprise_url=surprise_url,
        custom_teaser=custom_teaser,
        sender_display_name=sender_display_name,
    )
    if not res["ok"]:
        raise NotificationDeliveryError(str(res["error"]))


def send_sender_reminder_email(
    creator_email: str,
    recipient_name: str,
    whatsapp_url: str,
    share_url: str,
) -> dict[str, object]:
    """Email the wish creator with a direct tap-to-send wa.me link for manual WhatsApp delivery."""
    if not creator_email or "@" not in creator_email:
        return {"ok": False, "error": "Creator email is missing for WhatsApp reminder.", "provider": "none"}

    safe_name = html.escape(recipient_name)
    safe_wa = html.escape(whatsapp_url)
    safe_share = html.escape(share_url)
    subject = f"Reminder: Send {recipient_name}'s Birthday Wish on WhatsApp!"

    plain_body = (
        f"It's time to send {recipient_name}'s birthday surprise!\n\n"
        f"Tap to send via WhatsApp:\n{whatsapp_url}\n\n"
        f"Direct surprise link:\n{share_url}\n"
    )
    html_body = f"""
    <html>
      <body style="margin:0;padding:32px;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;color:#f8fafc;">
        <div style="max-width:560px;margin:0 auto;background:linear-gradient(135deg,#0f172a,#1e293b);border:1px solid rgba(255,255,255,0.15);border-radius:20px;padding:32px;text-align:center;">
          <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#34d399;margin-bottom:8px;">WhatsApp Handoff Reminder</div>
          <h2 style="margin:0 0 12px;color:#ffffff;">Time to wish {safe_name}!</h2>
          <p style="font-size:14px;color:#cbd5e1;margin:0 0 24px;">Tap the button below to open WhatsApp with your pre-filled birthday surprise message.</p>
          <a href="{safe_wa}" style="display:inline-block;padding:14px 26px;border-radius:14px;background:#10b981;color:#ffffff;font-weight:700;text-decoration:none;">
            Send on WhatsApp
          </a>
          <p style="font-size:12px;color:#94a3b8;margin-top:20px;word-break:break-all;">
            Surprise link: <a href="{safe_share}" style="color:#f472b6;">{safe_share}</a>
          </p>
        </div>
      </body>
    </html>
    """

    current = get_settings()
    if current.BREVO_API_KEY.strip():
        return send_email_via_brevo(
            to_email=creator_email,
            subject=subject,
            recipient_name="Creator",
            html_content=html_body,
            text_content=plain_body,
        )

    # Local fallback
    return send_email_result(
        to_email=creator_email,
        subject=subject,
        recipient_name=recipient_name,
        surprise_url=share_url,
        custom_teaser=f"Tap here to share on WhatsApp: {whatsapp_url}",
    )


def send_sms_via_twilio(
    to_number: str,
    recipient_name: str,
    surprise_url: str,
    sender_display_name: str | None = None,
) -> str:
    """Legacy Twilio SMS wrapper kept for backwards compatibility."""
    if not to_number or not to_number.strip():
        raise NotificationDeliveryError("Recipient phone number is missing.")

    try:
        parsed = phonenumbers.parse(to_number.strip(), None)
        if not phonenumbers.is_valid_number(parsed):
            raise NotificationDeliveryError(f"Invalid phone number: '{to_number}'.")
        e164_number = phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
    except phonenumbers.NumberParseException as exc:
        raise NotificationDeliveryError(f"Unparseable phone number '{to_number}': {exc}") from exc

    if not (settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN and settings.TWILIO_FROM_NUMBER):
        raise NotificationDeliveryError(
            "Twilio credentials are not configured. Use WhatsApp manual handoff (wa.me link) for ₹0 delivery."
        )

    sender_clean = (sender_display_name or "").strip()
    who = sender_clean if sender_clean else "Someone special"
    teaser_body = (
        f"Happy Birthday, {recipient_name}! {who} created an interactive "
        f"birthday surprise just for you. Tap to unwrap it: {surprise_url}"
    )

    try:
        client = TwilioClient(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        message = client.messages.create(
            body=teaser_body,
            from_=settings.TWILIO_FROM_NUMBER,
            to=e164_number,
        )
        return str(message.sid)
    except TwilioRestException as exc:
        raise NotificationDeliveryError(f"Twilio API error ({exc.status}): {exc.msg}") from exc
    except Exception as exc:
        raise NotificationDeliveryError(f"Unexpected Twilio error: {exc}") from exc
