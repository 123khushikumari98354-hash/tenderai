from models import UserActivity, db


def log_activity(user_id: int, action: str, detail: str = "") -> None:
    """Record a user activity entry without failing the parent request on error."""
    try:
        entry = UserActivity(user_id=user_id, action=action, detail=detail[:295])
        db.session.add(entry)
        db.session.commit()
    except Exception:
        db.session.rollback()
