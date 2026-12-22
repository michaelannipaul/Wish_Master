"""Strict Pydantic v2 schemas for request validation and response serialization."""

from datetime import date, datetime
import re
from typing import Any, Literal
from zoneinfo import available_timezones
import phonenumbers
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models import ChannelStatus, DeliveryMethod, TemplateTheme, UserRole, WishStatus

HEX_COLOR_RE = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")


def _validate_hex_color(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not HEX_COLOR_RE.match(cleaned):
        raise ValueError(f"Invalid hex color '{value}'. Expected #RGB or #RRGGBB.")
    return cleaned

VALID_TIMEZONES = available_timezones()


def normalize_phone_number(raw: str | None) -> str | None:
    """Validate and normalize a phone number into E.164 format."""
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    try:
        parsed = phonenumbers.parse(cleaned, None)
    except phonenumbers.NumberParseException as exc:
        raise ValueError(
            "Invalid phone number format. Include country code, e.g. +14155552671."
        ) from exc
    if not phonenumbers.is_valid_number(parsed):
        raise ValueError("Phone number is not a valid reachable number.")
    return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)


# ---------------------------------------------------------------------------
# Auth & User Schemas
# ---------------------------------------------------------------------------


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    role: UserRole
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


# ---------------------------------------------------------------------------
# Recipient Schemas
# ---------------------------------------------------------------------------


class RecipientBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    dob: date
    phone_number: str | None = Field(default=None, max_length=32)
    email: EmailStr | None = None
    timezone: str = Field(default="Asia/Kolkata", max_length=64)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Recipient name cannot be blank.")
        return stripped

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        return normalize_phone_number(v)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v: str) -> str:
        tz = v.strip()
        if tz not in VALID_TIMEZONES:
            raise ValueError(f"Unsupported IANA timezone: '{tz}'.")
        return tz

    @field_validator("dob")
    @classmethod
    def validate_dob(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return v


class RecipientCreate(RecipientBase):
    @model_validator(mode="after")
    def require_contact_channel(self) -> "RecipientCreate":
        if not self.phone_number and not self.email:
            raise ValueError("Provide at least a phone number or an email address.")
        return self


class RecipientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    dob: date | None = None
    phone_number: str | None = Field(default=None, max_length=32)
    email: EmailStr | None = None
    timezone: str | None = Field(default=None, max_length=64)

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        return normalize_phone_number(v)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        tz = v.strip()
        if tz not in VALID_TIMEZONES:
            raise ValueError(f"Unsupported IANA timezone: '{tz}'.")
        return tz


class RecipientRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    dob: date
    phone_number: str | None
    email: str | None
    timezone: str


# ---------------------------------------------------------------------------
# Template Schemas
# ---------------------------------------------------------------------------


class TemplateBase(BaseModel):
    category: str = Field(min_length=2, max_length=64)
    content_text: str = Field(min_length=5, max_length=2000)


class TemplateCreate(TemplateBase):
    pass


class TemplateUpdate(BaseModel):
    category: str | None = Field(default=None, min_length=2, max_length=64)
    content_text: str | None = Field(default=None, min_length=5, max_length=2000)


class TemplateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str
    content_text: str
    created_by: int | None


# ---------------------------------------------------------------------------
# Scheduled Wish Schemas
# ---------------------------------------------------------------------------


class MediaItemSchema(BaseModel):
    type: Literal["image", "video"]
    url: str = Field(min_length=1, max_length=1000)
    caption: str | None = Field(default=None, max_length=200)
    storage_path: str | None = Field(default=None, max_length=500)


class TimelineChapterSchema(BaseModel):
    """Single modular chapter inside a <=60s birthday story timeline."""

    id: str = Field(min_length=1, max_length=64)
    type: Literal[
        "intro",
        "gate",
        "message",
        "photos",
        "video",
        "cake_cutting",
        "mini_notes",
        "finale",
    ]
    enabled: bool = True
    duration_sec: int = Field(ge=2, le=30)
    title: str | None = Field(default=None, max_length=160)
    body: str | None = Field(default=None, max_length=2000)
    media_indices: list[int] | None = None
    config: dict[str, Any] | None = None


class WishCustomization(BaseModel):
    """Full customization payload for interactive birthday surprise pages & email copy."""

    # Visuals & Theme
    primary_color: str | None = "#ec4899"
    secondary_color: str | None = "#8b5cf6"
    bg_style: Literal[
        "pastel-clouds",
        "midnight-rose",
        "neon-party",
        "obsidian-gold",
        "soft-sunset",
        "starry-pixel",
    ] | None = "pastel-clouds"
    font_style: Literal[
        "playful",
        "romantic-serif",
        "modern-clean",
        "elegant-display",
        "pixel-arcade",
    ] | None = "playful"
    particle_effect: Literal[
        "petals",
        "hearts",
        "confetti",
        "sparkles",
        "balloons",
        "stars",
        "none",
    ] | None = "petals"
    confetti_enabled: bool | None = True

    # Stage 1 — Intro Screen
    intro_enabled: bool | None = True
    intro_badge: str | None = Field(default="A LITTLE BIRTHDAY SECRET", max_length=80)
    intro_title: str | None = Field(default="Floating Through the Clouds", max_length=120)
    intro_subtitle: str | None = Field(
        default="Tap anywhere to part the petals...", max_length=180
    )
    intro_countdown_seconds: int | None = Field(default=3, ge=0, le=5)

    # Stage 2 — Playful Prompt Gate
    prompt_enabled: bool | None = True
    prompt_bar_url: str | None = Field(default="special.delivery.wish", max_length=80)
    prompt_badge: str | None = Field(default="SPECIAL DELIVERY", max_length=80)
    prompt_title: str | None = Field(default="I made a little surprise for you", max_length=140)
    prompt_question: str | None = Field(default="Wanna take a peek?", max_length=140)
    prompt_character: Literal[
        "bunny",
        "teddy",
        "cat",
        "cake",
        "bear",
        "heart",
        "sealed_heart",
        "moon_stars",
        "rose",
        "couple_silhouette",
        "party_shades",
        "polaroid_cam",
        "trophy",
        "lightning_star",
        "gold_crest",
        "champagne_star",
        "laurel_seal",
        "pixel_gift",
        "pixel_cake",
        "pixel_heart",
        "custom_image",
    ] | None = "bunny"
    prompt_character_image_url: str | None = Field(default=None, max_length=1000)
    yes_button_text: str | None = Field(default="YES, SHOW ME!", max_length=60)
    no_button_enabled: bool | None = True
    no_button_text: str | None = Field(default="NOPE", max_length=60)
    no_responses: list[str] | None = Field(
        default_factory=lambda: [
            "Aww pretty please? Say YES!",
            "Come on, I made this just for you!",
            "Pretty please with sprinkles on top?",
        ],
        min_length=1,
        max_length=4,
    )

    # Stage 3 — Final Birthday Reveal
    reveal_eyebrow: str | None = Field(default="HAPPY BIRTHDAY", max_length=80)
    reveal_headline: str | None = Field(default="Happy Birthday, {name}!", max_length=160)
    signature_prefix: str | None = Field(default="With lots of love,", max_length=80)
    sender_display_name: str | None = Field(default=None, max_length=80)
    show_sender_name: bool | None = True
    typewriter_effect: bool | None = True
    media_layout: Literal["polaroid", "filmstrip", "slideshow", "deck", "grid"] | None = "polaroid"
    footer_note: str | None = Field(default=None, max_length=200)
    timeline_chapters: list[TimelineChapterSchema] | None = None

    # Email Delivery Copy
    email_subject: str | None = Field(default=None, max_length=160)
    email_teaser: str | None = Field(default=None, max_length=500)

    @field_validator("primary_color", "secondary_color")
    @classmethod
    def check_hex_color(cls, v: str | None) -> str | None:
        return _validate_hex_color(v)

    @field_validator("no_responses")
    @classmethod
    def clean_no_responses(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        cleaned = [item.strip() for item in v if item and item.strip()]
        if not cleaned:
            raise ValueError("Provide at least 1 response for the NO button.")
        return cleaned[:4]

    @model_validator(mode="after")
    def validate_timeline_total(self) -> "WishCustomization":
        # Mandatory interactive opening gate can never be disabled
        self.prompt_enabled = True

        if self.timeline_chapters:
            intros = [ch for ch in self.timeline_chapters if ch.type == "intro" and ch.enabled]
            gates = [ch for ch in self.timeline_chapters if ch.type == "gate"]
            content = [
                ch for ch in self.timeline_chapters if ch.type not in ("intro", "gate")
            ]

            inserted_default_gate = not gates
            if gates:
                primary_gate = gates[0].model_copy(update={"enabled": True})
            else:
                primary_gate = TimelineChapterSchema(
                    id="ch-gate-mandatory",
                    type="gate",
                    enabled=True,
                    duration_sec=6,
                    title="Opening Gate",
                )

            ordered = [*intros, primary_gate, *content]
            total = sum(ch.duration_sec for ch in ordered if ch.enabled)

            if total > 60:
                if inserted_default_gate:
                    # Auto-trim trailing content chapters nicely to fit mandatory gate
                    for i in range(len(ordered) - 1, -1, -1):
                        if total <= 60:
                            break
                        ch = ordered[i]
                        if not ch.enabled or ch.type == "gate" or ch.duration_sec <= 2:
                            continue
                        trim = min(ch.duration_sec - 2, total - 60)
                        ordered[i] = ch.model_copy(update={"duration_sec": ch.duration_sec - trim})
                        total -= trim
                if total > 60:
                    raise ValueError(
                        f"Total enabled timeline duration ({total}s) cannot exceed 60 seconds."
                    )

            self.timeline_chapters = ordered
        return self


class ScheduledWishCreate(BaseModel):
    recipient_id: int
    template_id: int | None = None
    custom_message: str | None = Field(default=None, max_length=2000)
    sender_display_name: str | None = Field(default=None, max_length=80)
    template_theme: TemplateTheme = TemplateTheme.CUTE
    media_items: list[MediaItemSchema] = Field(default_factory=list, max_length=5)
    customization: WishCustomization | None = None
    delivery_method: DeliveryMethod
    scheduled_time: datetime

    @model_validator(mode="after")
    def validate_message_source(self) -> "ScheduledWishCreate":
        has_custom = bool(self.custom_message and self.custom_message.strip())
        if self.template_id is None and not has_custom:
            raise ValueError("Select a template or provide a custom birthday message.")
        if self.custom_message is not None:
            self.custom_message = self.custom_message.strip() or None
        if self.sender_display_name is not None:
            self.sender_display_name = self.sender_display_name.strip() or None
        return self


class ScheduledWishUpdate(BaseModel):
    template_id: int | None = None
    custom_message: str | None = Field(default=None, max_length=2000)
    sender_display_name: str | None = Field(default=None, max_length=80)
    template_theme: TemplateTheme | None = None
    media_items: list[MediaItemSchema] | None = Field(default=None, max_length=5)
    customization: WishCustomization | None = None
    delivery_method: DeliveryMethod | None = None
    scheduled_time: datetime | None = None
    status: WishStatus | None = None


class ScheduledWishRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    share_url: str = ""
    whatsapp_share_url: str = ""
    recipient_id: int
    template_id: int | None
    custom_message: str | None
    sender_display_name: str | None = None
    template_theme: TemplateTheme
    media_items: list[MediaItemSchema] = Field(default_factory=list)
    customization: WishCustomization | None = None
    delivery_method: DeliveryMethod
    status: WishStatus
    email_status: ChannelStatus = ChannelStatus.PENDING
    sms_status: ChannelStatus = ChannelStatus.PENDING
    email_error: str | None = None
    sms_error: str | None = None
    scheduled_time: datetime
    error_message: str | None = None
    sent_at: datetime | None = None
    recipient: RecipientRead | None = None
    template: TemplateRead | None = None


class PublicWishRead(BaseModel):
    slug: str
    recipient_name: str
    sender_name: str
    message: str
    template_theme: TemplateTheme
    media_items: list[MediaItemSchema] = Field(default_factory=list)
    customization: WishCustomization | None = None
    scheduled_time: datetime


class TestEmailRequest(BaseModel):
    to_email: EmailStr


class TestEmailResponse(BaseModel):
    success: bool
    message: str


class SendNowRequest(BaseModel):
    channel: DeliveryMethod | None = None


class SendNowResponse(BaseModel):
    success: bool
    status: WishStatus
    email_status: ChannelStatus
    sms_status: ChannelStatus
    email_error: str | None = None
    sms_error: str | None = None
    message: str
    wish: ScheduledWishRead


class UpcomingBirthdayItem(BaseModel):
    recipient: RecipientRead
    days_until_birthday: int
    next_birthday_date: date
    turning_age: int
    scheduled_wishes_count: int
    pending_wish: ScheduledWishRead | None = None
