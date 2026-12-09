from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import BusinessProfile, db
from utils.activity import log_activity
from utils.decorators import get_current_user

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


@profile_bp.get("")
@jwt_required()
def get_profile():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404
    profile = user.business_profile
    if not profile:
        profile = BusinessProfile(user_id=user.id)
        db.session.add(profile)
        db.session.commit()
    return jsonify({"business_profile": profile.to_dict()})


@profile_bp.put("")
@jwt_required()
def update_profile():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    profile = user.business_profile
    if not profile:
        profile = BusinessProfile(user_id=user.id)
        db.session.add(profile)

    company_name = (data.get("company_name") or "").strip()
    if not company_name:
        return jsonify({"error": "Company name is required."}), 400

    try:
        years_experience = max(0, int(data.get("years_experience", 0)))
        annual_turnover_lakhs = max(0.0, float(data.get("annual_turnover_lakhs", 0.0)))
    except (TypeError, ValueError):
        return jsonify({"error": "Experience and turnover must be valid numbers."}), 400

    certs = data.get("certifications") or []
    if isinstance(certs, str):
        certs = [c.strip() for c in certs.split(",") if c.strip()]

    projects = data.get("previous_projects") or []
    if isinstance(projects, str):
        projects = [p.strip() for p in projects.splitlines() if p.strip()]

    profile.company_name = company_name
    profile.business_category = (data.get("business_category") or "IT Services").strip()
    profile.state = (data.get("state") or "Maharashtra").strip()
    profile.years_experience = years_experience
    profile.annual_turnover_lakhs = annual_turnover_lakhs
    profile.gst_registered = bool(data.get("gst_registered", False))
    profile.gst_number = (data.get("gst_number") or "").strip().upper()
    profile.certifications = certs
    profile.previous_projects = projects

    db.session.commit()
    log_activity(user.id, "Updated Business Profile", profile.company_name)
    return jsonify({"message": "Business profile saved.", "business_profile": profile.to_dict()})
