from collections import Counter
from datetime import timedelta
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models import SavedTender, Tender, UserActivity, utcnow
from services.matching_engine import compute_tender_match
from utils.decorators import get_current_user

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.get("/summary")
@jwt_required()
def get_summary():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found"}), 404

    tenders = Tender.query.order_by(Tender.created_at.desc()).all()
    saved_ids = {s.tender_id for s in SavedTender.query.filter_by(user_id=user.id).all()}
    profile = user.business_profile
    now = utcnow()
    two_weeks = now + timedelta(days=14)

    enriched = []
    matching_count = 0
    upcoming = []
    cat_counter = Counter()

    for t in tenders:
        match = compute_tender_match(profile, t)
        if match["score"] >= 60:
            matching_count += 1
        cat_counter[t.category] += 1

        td = t.to_dict()
        td["match_score"] = match["score"]
        td["match_reasons"] = match["match_reasons"]
        td["is_saved"] = t.id in saved_ids
        enriched.append(td)

        if t.submission_deadline >= now:
            days_left = max(0, (t.submission_deadline - now).days)
            if t.submission_deadline <= two_weeks:
                upcoming.append(
                    {
                        **td,
                        "days_left": days_left,
                    }
                )

    upcoming.sort(key=lambda x: x["submission_deadline"])
    recent_tenders = enriched[:5]

    # Monthly trend (deterministic demo trend + live counts anchored to current month)
    base_months = [
        {"month": "Jul", "tenders": 14, "matching": 6},
        {"month": "Aug", "tenders": 18, "matching": 8},
        {"month": "Sep", "tenders": 16, "matching": 9},
        {"month": "Oct", "tenders": 21, "matching": 11},
        {"month": "Nov", "tenders": 23, "matching": 13},
        {"month": "Dec", "tenders": len(tenders), "matching": matching_count},
    ]

    activities = (
        UserActivity.query.filter_by(user_id=user.id)
        .order_by(UserActivity.created_at.desc())
        .limit(8)
        .all()
    )

    return jsonify(
        {
            "is_demo_data": True,
            "stats": {
                "total_tenders": len(tenders),
                "matching_tenders": matching_count,
                "saved_tenders": len(saved_ids),
                "upcoming_deadlines": len(upcoming),
            },
            "upcoming_deadlines": upcoming[:5],
            "recent_tenders": recent_tenders,
            "category_distribution": [
                {"category": k, "count": v} for k, v in cat_counter.items()
            ],
            "monthly_trend": base_months,
            "recent_activity": [a.to_dict() for a in activities],
        }
    )
