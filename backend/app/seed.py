"""Database seeding for the superadmin account and curated wish templates."""

import logging
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import get_settings
from app.models import Template, User, UserRole

logger = logging.getLogger(__name__)
settings = get_settings()

DEFAULT_TEMPLATES: list[tuple[str, str]] = [
    (
        "Romantic",
        "Happy Birthday, {name}! Every moment with you feels like magic. May your year ahead sparkle with joy, laughter, and all the love you bring into my life.",
    ),
    (
        "Romantic",
        "To my favorite person in the world, {name} — happy birthday! Here's to another trip around the sun hand in hand, making unforgettable memories.",
    ),
    (
        "Funny",
        "Happy Birthday, {name}! You're not getting older — you're just increasing in vintage value. Let's celebrate before we forget why we walked into the room!",
    ),
    (
        "Funny",
        "Congrats on surviving another year, {name}! Don't worry about the candles on your cake — we've already alerted the local fire department.",
    ),
    (
        "Best Friend",
        "Happy Birthday to my ride-or-die, {name}! Thank you for every inside joke, late-night chat, and adventure. Wishing you the happiest year yet!",
    ),
    (
        "Best Friend",
        "Cheers to you, {name}! Life is infinitely brighter with a best friend like you. May today bring endless cake, zero stress, and pure celebration.",
    ),
    (
        "Formal",
        "Warmest wishes on your birthday, {name}. May the coming year bring you continued success, good health, and rewarding milestones.",
    ),
    (
        "Formal",
        "Happy Birthday, {name}! Wishing you a wonderful celebration today and prosperity in every endeavor throughout the year ahead.",
    ),
]


def seed_database(db: Session) -> None:
    """Ensure the superadmin user and default templates exist in the database."""
    superadmin_email = settings.SUPERADMIN_EMAIL.strip().lower()
    superadmin = db.scalar(select(User).where(User.email == superadmin_email))

    if superadmin is None:
        superadmin = User(
            email=superadmin_email,
            password_hash=hash_password(settings.SUPERADMIN_PASSWORD),
            role=UserRole.SUPERADMIN,
        )
        db.add(superadmin)
        db.commit()
        db.refresh(superadmin)
        logger.info("Seeded superadmin account: %s", superadmin_email)
    elif superadmin.role != UserRole.SUPERADMIN:
        superadmin.role = UserRole.SUPERADMIN
        db.commit()
        logger.info("Promoted %s to superadmin.", superadmin_email)

    existing_templates_count = db.query(Template).count()
    if existing_templates_count == 0:
        for category, content_text in DEFAULT_TEMPLATES:
            db.add(
                Template(
                    category=category,
                    content_text=content_text,
                    created_by=superadmin.id,
                )
            )
        db.commit()
        logger.info("Seeded %d default birthday wish templates.", len(DEFAULT_TEMPLATES))
