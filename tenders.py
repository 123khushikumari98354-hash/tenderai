from datetime import timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import SavedTender, Tender, UploadedDocument, db, utcnow
from services.matching_engine import check_eligibility, compute_tender_match
from utils.activity import log_activity
from utils.decorators import get_current_user

tenders_bp = Blueprint("tenders", __name__, url_prefix="/api/tenders")


@tenders_bp.get("")
@jwt_required()
def list_tenders():
    user = get_current_user()
    profile = user.business_profile if user else None
    saved_ids = (
        {s.tender_id for s in SavedTender.query.filter_by(user_id=user.id).all()}
        if user
        else set()
    )

    q = (request.args.get("q") or "").strip().lower()
    state = (request.args.get("state") or "").strip()
    department = (request.args.get("department") or "").strip()
    industry = (request.args.get("industry") or "").strip()
    category = (request.args.get("category") or "").strip()
    min_value = request.args.get("min_value", type=float)
    max_value = request.args.get("max_value", type=float)
    deadline_days = request.args.get("deadline_days", type=int)
    saved_only = request.args.get("saved_only", "false").lower() == "true"
    sort_by = request.args.get("sort", "match_desc")
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(50, max(1, request.args.get("per_page", 9, type=int)))

    all_tenders = Tender.query.all()
    now = utcnow()

    # Build distinct filter lists from full dataset
    filter_options = {
        "states": sorted({t.state for t in all_tenders if t.state}),
        "departments": sorted({t.department for t in all_tenders if t.department}),
        "industries": sorted({t.industry for t in all_tenders if t.industry}),
        "categories": sorted({t.category for t in all_tenders if t.category}),
    }

    filtered = []
    for t in all_tenders:
        if saved_only and t.id not in saved_ids:
            continue
        if state and t.state.lower() != state.lower():
            continue
        if department and department.lower() not in t.department.lower():
            continue
        if industry and t.industry.lower() != industry.lower():
            continue
        if category and t.category.lower() != category.lower():
            continue
        if min_value is not None and t.estimated_value < min_value:
            continue
        if max_value is not None and t.estimated_value > max_value:
            continue
        if deadline_days is not None:
            cutoff = now + timedelta(days=deadline_days)
            if t.submission_deadline < now or t.submission_deadline > cutoff:
                continue
        if q:
            haystack = " ".join(
                [
                    t.title,
                    t.reference_code,
                    t.department,
                    t.category,
                    t.industry,
                    t.state,
                    t.city,
                    t.description,
                ]
            ).lower()
            if q not in haystack:
                continue

        match = compute_tender_match(profile, t)
        td = t.to_dict()
        td["match_score"] = match["score"]
        td["match_reasons"] = match["match_reasons"]
        td["is_saved"] = t.id in saved_ids
        filtered.append(td)

    if sort_by == "deadline_asc":
        filtered.sort(key=lambda x: x["submission_deadline"] or "")
    elif sort_by == "value_desc":
        filtered.sort(key=lambda x: x["estimated_value"], reverse=True)
    elif sort_by == "newest":
        filtered.sort(key=lambda x: x["published_date"] or "", reverse=True)
    else:
        filtered.sort(key=lambda x: x["match_score"], reverse=True)

    total = len(filtered)
    start = (page - 1) * per_page
    end = start + per_page

    return jsonify(
        {
            "is_demo_data": True,
            "items": filtered[start:end],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": total,
                "total_pages": max(1, (total + per_page - 1) // per_page),
            },
            "filters": filter_options,
        }
    )


@tenders_bp.get("/saved")
@jwt_required()
def get_saved_tenders():
    user = get_current_user()
    saved = SavedTender.query.filter_by(user_id=user.id).order_by(SavedTender.created_at.desc()).all()
    items = []
    for s in saved:
        if not s.tender:
            continue
        match = compute_tender_match(user.business_profile, s.tender)
        td = s.tender.to_dict()
        td["match_score"] = match["score"]
        td["match_reasons"] = match["match_reasons"]
        td["is_saved"] = True
        td["saved_notes"] = s.notes or ""
        items.append(td)
    return jsonify({"items": items})


@tenders_bp.get("/deadlines")
@jwt_required()
def get_deadlines():
    user = get_current_user()
    saved_ids = {s.tender_id for s in SavedTender.query.filter_by(user_id=user.id).all()}
    saved_only = request.args.get("saved_only", "false").lower() == "true"

    tenders = Tender.query.order_by(Tender.submission_deadline.asc()).all()
    now = utcnow()
    items = []
    for t in tenders:
        if saved_only and t.id not in saved_ids:
            continue
        delta = t.submission_deadline - now
        total_hours = int(delta.total_seconds() // 3600)
        days_left = delta.days
        match = compute_tender_match(user.business_profile, t)
        td = t.to_dict()
        td["days_left"] = days_left
        td["hours_left"] = max(0, total_hours % 24) if total_hours > 0 else 0
        td["is_expired"] = delta.total_seconds() < 0
        td["is_saved"] = t.id in saved_ids
        td["match_score"] = match["score"]
        items.append(td)

    return jsonify({"is_demo_data": True, "items": items})


@tenders_bp.get("/<int:tender_id>")
@jwt_required()
def get_tender_detail(tender_id: int):
    user = get_current_user()
    tender = db.session.get(Tender, tender_id)
    if not tender:
        return jsonify({"error": "Tender not found."}), 404

    saved = SavedTender.query.filter_by(user_id=user.id, tender_id=tender.id).first()
    match = compute_tender_match(user.business_profile, tender)
    td = tender.to_dict()
    td["match_score"] = match["score"]
    td["match_reasons"] = match["match_reasons"]
    td["match_breakdown"] = match["breakdown"]
    td["is_saved"] = saved is not None

    return jsonify({"tender": td})


@tenders_bp.post("/<int:tender_id>/save")
@jwt_required()
def save_tender(tender_id: int):
    user = get_current_user()
    tender = db.session.get(Tender, tender_id)
    if not tender:
        return jsonify({"error": "Tender not found."}), 404

    existing = SavedTender.query.filter_by(user_id=user.id, tender_id=tender_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        log_activity(user.id, "Removed Saved Tender", tender.reference_code)
        return jsonify({"is_saved": False, "message": "Tender removed from saved list."})

    data = request.get_json(silent=True) or {}
    saved = SavedTender(
        user_id=user.id, tender_id=tender_id, notes=(data.get("notes") or "")[:500]
    )
    db.session.add(saved)
    db.session.commit()
    log_activity(user.id, "Saved Tender", f"{tender.reference_code} — {tender.title[:80]}")
    return jsonify({"is_saved": True, "message": "Tender saved to your workspace."}), 201


@tenders_bp.delete("/<int:tender_id>/save")
@jwt_required()
def unsave_tender(tender_id: int):
    user = get_current_user()
    existing = SavedTender.query.filter_by(user_id=user.id, tender_id=tender_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
    return jsonify({"is_saved": False, "message": "Tender removed from saved list."})


@tenders_bp.get("/<int:tender_id>/eligibility")
@jwt_required()
def check_tender_eligibility(tender_id: int):
    user = get_current_user()
    tender = db.session.get(Tender, tender_id)
    if not tender:
        return jsonify({"error": "Tender not found."}), 404

    docs = UploadedDocument.query.filter_by(user_id=user.id).all()
    report = check_eligibility(user.business_profile, tender, docs)
    log_activity(user.id, "Checked Eligibility", f"{tender.reference_code} ({report['match_percentage']}%)")
    return jsonify({"tender_id": tender.id, "reference_code": tender.reference_code, "eligibility": report})


@tenders_bp.post("/compare")
@jwt_required()
def compare_tenders():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    tender_ids = data.get("tender_ids") or []

    if not isinstance(tender_ids, list) or len(tender_ids) < 2 or len(tender_ids) > 3:
        return jsonify({"error": "Please select 2 or 3 tenders to compare."}), 400

    docs = UploadedDocument.query.filter_by(user_id=user.id).all()
    results = []
    for tid in tender_ids:
        tender = db.session.get(Tender, int(tid))
        if not tender:
            return jsonify({"error": f"Tender ID {tid} not found."}), 404
        match = compute_tender_match(user.business_profile, tender)
        elig = check_eligibility(user.business_profile, tender, docs)
        td = tender.to_dict()
        td["match_score"] = match["score"]
        td["match_reasons"] = match["match_reasons"]
        td["eligibility_status"] = elig["potential_status"]
        td["missing_documents_count"] = len(elig["missing_documents"])
        results.append(td)

    log_activity(
        user.id,
        "Compared Tenders",
        ", ".join(r["reference_code"] for r in results),
    )
    return jsonify({"tenders": results})
