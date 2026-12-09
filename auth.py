from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required
from models import BusinessProfile, Subscription, User, db
from utils.activity import log_activity
from utils.decorators import get_current_user
from utils.validators import is_valid_email, validate_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    company_name = (data.get("company_name") or "").strip()

    if not name or len(name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    ok, msg = validate_password(password)
    if not ok:
        return jsonify({"error": msg}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(name=name, email=email, role="user")
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    profile = BusinessProfile(
        user_id=user.id,
        company_name=company_name or f"{name} Enterprises",
        business_category="IT Services",
        state="Maharashtra",
        years_experience=1,
        annual_turnover_lakhs=25.0,
        gst_registered=False,
        certifications=[],
        previous_projects=[],
    )
    sub = Subscription(
        user_id=user.id,
        plan="FREE",
        status="active",
        analyses_used_this_month=0,
        analyses_limit=3,
        vault_limit=3,
        price_inr=0,
        is_simulated=True,
    )
    db.session.add(profile)
    db.session.add(sub)
    db.session.commit()

    log_activity(user.id, "Account Created", "Registered on TenderAI (FREE plan)")
    token = create_access_token(identity=str(user.id))

    return (
        jsonify(
            {
                "message": "Registration successful.",
                "access_token": token,
                "user": user.to_dict(),
                "business_profile": profile.to_dict(),
                "subscription": sub.to_dict(),
            }
        ),
        201,
    )


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(identity=str(user.id))
    log_activity(user.id, "Signed In", "Logged into TenderAI dashboard")

    return jsonify(
        {
            "message": "Login successful.",
            "access_token": token,
            "user": user.to_dict(),
            "business_profile": user.business_profile.to_dict() if user.business_profile else None,
            "subscription": user.subscription.to_dict() if user.subscription else None,
        }
    )


@auth_bp.post("/logout")
@jwt_required()
def logout():
    user = get_current_user()
    if user:
        log_activity(user.id, "Signed Out", "Ended active session")
    return jsonify({"message": "Logged out successfully."})


@auth_bp.get("/me")
@jwt_required()
def me():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify(
        {
            "user": user.to_dict(),
            "business_profile": user.business_profile.to_dict() if user.business_profile else None,
            "subscription": user.subscription.to_dict() if user.subscription else None,
        }
    )


@auth_bp.put("/me")
@jwt_required()
def update_account():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    new_password = data.get("new_password") or ""
    current_password = data.get("current_password") or ""

    if name:
        if len(name) < 2:
            return jsonify({"error": "Name must be at least 2 characters."}), 400
        user.name = name

    if new_password:
        if not user.check_password(current_password):
            return jsonify({"error": "Current password is incorrect."}), 400
        ok, msg = validate_password(new_password)
        if not ok:
            return jsonify({"error": msg}), 400
        user.set_password(new_password)

    db.session.commit()
    log_activity(user.id, "Account Updated", "Updated user profile credentials")
    return jsonify({"message": "Account updated.", "user": user.to_dict()})
