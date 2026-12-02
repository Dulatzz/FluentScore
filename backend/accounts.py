"""Accounts: password hashing, consent, export and deletion of a user's data."""
import hashlib
import hmac
import secrets
import time
from datetime import datetime
from typing import Dict, Optional

from sqlalchemy.orm import Session

from .database import (AiFeedback, Message, Notification, Payment, ProgressTracking, User, UserAttempt,
                       UserSettings)

# Raise this when the wording of the terms or the privacy policy changes; users are asked again.
TERMS_VERSION = "2026-12"
_N, _R, _P = 2 ** 14, 8, 1


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P, dklen=32)
    return f"scrypt${_N}${_R}${_P}${salt.hex()}${digest.hex()}"


def _check(password: str, stored: str) -> bool:
    if not stored.startswith("scrypt$"):
        # Accounts created before hashing; upgraded on the next successful sign-in.
        return hmac.compare_digest(password.encode(), stored.encode())
    _, n, r, p, salt, digest = stored.split("$")
    got = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=int(n), r=int(r), p=int(p), dklen=32)
    return hmac.compare_digest(got.hex(), digest)


# The app signs every request, so a verified pair is remembered for a few minutes instead of hashing each time.
_verified: Dict[str, float] = {}


def verify_password(password: str, user: User, db: Session) -> bool:
    key = hashlib.sha256(f"{user.user_id}:{user.password_hash}:{password}".encode()).hexdigest()
    now = time.monotonic()
    if _verified.get(key, 0) > now:
        return True
    if not _check(password, user.password_hash):
        return False
    if not user.password_hash.startswith("scrypt$"):
        user.password_hash = hash_password(password)
        db.commit()
    if len(_verified) > 5000:
        _verified.clear()
    _verified[hashlib.sha256(f"{user.user_id}:{user.password_hash}:{password}".encode()).hexdigest()] = now + 600
    return True


def settings_of(user: User, db: Session) -> UserSettings:
    s = db.query(UserSettings).filter(UserSettings.user_id == user.user_id).first()
    if not s:
        s = UserSettings(user_id=user.user_id, ai_consent=False)
        db.add(s)
        db.commit()
    return s


def settings_view(s: UserSettings) -> Dict:
    return {
        "ai_consent": bool(s.ai_consent),
        "ai_consent_at": s.ai_consent_at,
        "terms_accepted": s.terms_version == TERMS_VERSION,
        "terms_version": TERMS_VERSION,
        "onboarded": s.onboarded_at is not None,
    }


def set_ai_consent(s: UserSettings, value: bool, db: Session) -> None:
    s.ai_consent = value
    s.ai_consent_at = datetime.utcnow() if value else None
    db.commit()


def has_ai_consent(user: User, db: Session) -> bool:
    s = db.query(UserSettings).filter(UserSettings.user_id == user.user_id).first()
    return bool(s and s.ai_consent)


def export(user: User, db: Session) -> Dict:
    """Everything stored about the user, in plain JSON. Recordings are never stored, so there are none."""
    s = settings_of(user, db)
    rows = lambda model, *cond: db.query(model).filter(*cond).all()
    return {
        "exported_at": datetime.utcnow().isoformat() + "Z",
        "account": {"email": user.email, "full_name": user.full_name, "date_joined": user.date_joined, "role": user.role,
                    "subscription_status": user.subscription_status},
        "settings": settings_view(s),
        "progress": [{"type": p.exercise_type, "score": float(p.score) if p.score is not None else None, "date": p.date_completed,
                      "minutes": p.duration_minutes, "feedback": p.feedback} for p in rows(ProgressTracking, ProgressTracking.user_id == user.user_id)],
        "attempts": [{"task_id": a.task_id, "score": float(a.score) if a.score is not None else None, "date": a.completion_date,
                      "answers": a.answers_json, "text": a.response_text} for a in rows(UserAttempt, UserAttempt.user_id == user.user_id)],
        "messages": [{"from_me": m.sender_id == user.user_id, "content": m.content, "date": m.created_at}
                     for m in rows(Message, (Message.sender_id == user.user_id) | (Message.receiver_id == user.user_id))],
        "notifications": [{"title": n.title, "content": n.content, "date": n.created_at} for n in rows(Notification, Notification.user_id == user.user_id)],
        "ai_feedback": [{"progress_id": f.progress_id, "reason": f.reason, "date": f.created_at} for f in rows(AiFeedback, AiFeedback.user_id == user.user_id)],
    }


def erase(user_id: int, db: Session) -> None:
    """Deletes the user and everything linked to them, in one transaction."""
    for model, cond in (
        (AiFeedback, AiFeedback.user_id == user_id),
        (ProgressTracking, ProgressTracking.user_id == user_id),
        (UserAttempt, UserAttempt.user_id == user_id),
        (Notification, Notification.user_id == user_id),
        (Message, (Message.sender_id == user_id) | (Message.receiver_id == user_id)),
        (Payment, Payment.user_id == user_id),
        (UserSettings, UserSettings.user_id == user_id),
        (User, User.user_id == user_id),
    ):
        db.query(model).filter(cond).delete(synchronize_session=False)
    db.commit()


def valid_email(email: str) -> Optional[str]:
    email = email.strip().lower()
    local, _, domain = email.partition("@")
    return email if local and "." in domain and " " not in email and len(email) <= 255 else None
