from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from models import User


def get_current_user() -> User | None:
    identity = get_jwt_identity()
    if identity is None:
        return None
    try:
        return db_get_user(int(identity))
    except (TypeError, ValueError):
        return None


def db_get_user(user_id: int) -> User | None:
    from models import db

    return db.session.get(User, user_id)


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = get_current_user()
        if not user or user.role != "admin":
            return jsonify({"error": "Administrator access required"}), 403
        return fn(*args, **kwargs)

    return wrapper
