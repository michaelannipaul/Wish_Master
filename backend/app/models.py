"""SQLAlchemy ORM models matching the Wish Master PostgreSQL schema."""

import enum
import secrets
from datetime import date, datetime
from typing import Any
from sqlalchemy import (
    Date,
    DateTime,
    Enum as SqlEnum,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.config import IST
from app.database import Base


class UserRole(str, enum.Enum):
    """Supported authorization roles."""

    USER = "user"
    SUPERADMIN = "superadmin"


class DeliveryMethod(str, enum.Enum):
    """Supported wish delivery channels (including zero-cost WhatsApp handoff)."""

    SMS = "SMS"
    EMAIL = "EMAIL"
    BOTH = "BOTH"
    WHATSAPP_MANUAL = "WHATSAPP_MANUAL"
    EMAIL_PLUS_WA_REMINDER = "EMAIL_PLUS_WA_REMINDER"


class WishStatus(str, enum.Enum):
    """Combined lifecycle status of a scheduled birthday wish."""

    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SENT = "SENT"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


class ChannelStatus(str, enum.Enum):
    """Per-channel delivery status for Email and SMS."""

    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"
    SKIPPED = "SKIPPED"


class TemplateTheme(str, enum.Enum):
    """Interactive animated surprise page themes (14 catalog themes + legacy aliases)."""

    # Cute (4)
    SWEET_GIFT = "SWEET_GIFT"
    CUTE_PARTY = "CUTE_PARTY"
    TEDDY_CLOUDS = "TEDDY_CLOUDS"
    PASTEL_DIARY = "PASTEL_DIARY"
    # Romantic (4)
    ROMANTIC_REEL = "ROMANTIC_REEL"
    LOVE_LETTER = "LOVE_LETTER"
    STARLIGHT_US = "STARLIGHT_US"
    SUNSET_PROMISE = "SUNSET_PROMISE"
    # Friendship (4)
    FRIENDS_NEON = "FRIENDS_NEON"
    BESTIE_SCRAPBOOK = "BESTIE_SCRAPBOOK"
    ROADTRIP_FILM = "ROADTRIP_FILM"
    SQUAD_AWARDS = "SQUAD_AWARDS"
    # Cinematic & Retro (2)
    ELEGANT_GOLD = "ELEGANT_GOLD"
    RETRO_PIXEL = "RETRO_PIXEL"
    # Legacy aliases preserved for existing DB rows
    CUTE = "CUTE"
    ROMANTIC = "ROMANTIC"
    FRIENDS = "FRIENDS"
    ELEGANT = "ELEGANT"


def generate_wish_slug() -> str:
    """Generate a 10-character URL-safe unique slug for shareable surprise links."""
    return secrets.token_urlsafe(8)[:10]


def ist_now() -> datetime:
    """Return timezone-aware IST (Asia/Kolkata) timestamp."""
    return datetime.now(IST)


class User(Base):
    """Registered application user."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SqlEnum(UserRole, name="user_role_enum", native_enum=False),
        default=UserRole.USER,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=ist_now,
        nullable=False,
    )

    recipients: Mapped[list["Recipient"]] = relationship(
        "Recipient",
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    templates: Mapped[list["Template"]] = relationship(
        "Template",
        back_populates="creator",
    )


class Recipient(Base):
    """A 'Special One' whose birthday is tracked by a user."""

    __tablename__ = "recipients"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    dob: Mapped[date] = mapped_column(Date, nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata", nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="recipients")
    scheduled_wishes: Mapped[list["ScheduledWish"]] = relationship(
        "ScheduledWish",
        back_populates="recipient",
        cascade="all, delete-orphan",
    )


class Template(Base):
    """Pre-written celebratory birthday wish template."""

    __tablename__ = "templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    content_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_by: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    creator: Mapped["User | None"] = relationship("User", back_populates="templates")
    scheduled_wishes: Mapped[list["ScheduledWish"]] = relationship(
        "ScheduledWish",
        back_populates="template",
    )


class ScheduledWish(Base):
    """A scheduled birthday wish linked to a recipient, optional template, theme, and memories."""

    __tablename__ = "scheduled_wishes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(
        String(16),
        unique=True,
        index=True,
        nullable=False,
        default=generate_wish_slug,
    )
    recipient_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("recipients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    template_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("templates.id", ondelete="SET NULL"),
        nullable=True,
    )
    custom_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    sender_display_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    template_theme: Mapped[TemplateTheme] = mapped_column(
        SqlEnum(TemplateTheme, name="template_theme_enum", native_enum=False),
        default=TemplateTheme.CUTE,
        nullable=False,
    )
    media_items: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )
    customization: Mapped[dict[str, Any] | None] = mapped_column(
        JSON,
        default=None,
        nullable=True,
    )
    delivery_method: Mapped[DeliveryMethod] = mapped_column(
        SqlEnum(DeliveryMethod, name="delivery_method_enum", native_enum=False),
        nullable=False,
    )
    status: Mapped[WishStatus] = mapped_column(
        SqlEnum(WishStatus, name="wish_status_enum", native_enum=False),
        default=WishStatus.PENDING,
        nullable=False,
        index=True,
    )
    email_status: Mapped[ChannelStatus] = mapped_column(
        SqlEnum(ChannelStatus, name="email_status_enum", native_enum=False),
        default=ChannelStatus.PENDING,
        nullable=False,
    )
    sms_status: Mapped[ChannelStatus] = mapped_column(
        SqlEnum(ChannelStatus, name="sms_status_enum", native_enum=False),
        default=ChannelStatus.PENDING,
        nullable=False,
    )
    email_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    sms_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    recipient: Mapped["Recipient"] = relationship(
        "Recipient",
        back_populates="scheduled_wishes",
    )
    template: Mapped["Template | None"] = relationship(
        "Template",
        back_populates="scheduled_wishes",
    )
