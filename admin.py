from datetime import datetime
from flask import Blueprint, jsonify, request
from models import Subscription, Tender, TenderAnalysis, UploadedDocument, User, db
from utils.decorators import admin_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/stats")
@admin_required
def admin_stats():
    total_users = User.query.count()
    total_tenders = Tender.query.count()
    total_analyses = TenderAnalysis.query.count()
    total_docs = UploadedDocument.query.count()
    subs = Subscription.query.all()
    plan_counts = {"FREE": 0, "PRO": 0, "PREMIUM": 0}
    for s in subs:
        plan_counts[s.plan] = plan_counts.get(s.plan, 0) + 1

    return jsonify(
        {
            "total_users": total_users,
            "total_tenders": total_tenders,
            "total_analyses": total_analyses,
            "total_documents": total_docs,
            "plan_breakdown": plan_counts,
        }
    )


@admin_bp.get("/users")
@admin_required
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    items = []
    for u in users:
        ud = u.to_dict()
        ud["company_name"] = u.business_profile.company_name if u.business_profile else "—"
        ud["plan"] = u.subscription.plan if u.subscription else "FREE"
        items.append(ud)
    return jsonify({"users": items})


def _parse_list(val) -> list[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    if isinstance(val, str):
        return [x.strip() for x in val.split(",") if x.strip()]
    return []


@admin_bp.post("/tenders")
@admin_required
def create_tender():
    data = request.get_json(silent=True) or {}
    required = ["reference_code", "title", "department", "category", "state", "submission_deadline"]
    for field in required:
        if not str(data.get(field) or "").strip():
            return jsonify({"error": f"Field '{field}' is required."}), 400

    if Tender.query.filter_by(reference_code=data["reference_code"].strip()).first():
        return jsonify({"error": "A tender with this reference code already exists."}), 409

    try:
        deadline = datetime.fromisoformat(data["submission_deadline"].replace("Z", ""))
    except ValueError:
        return jsonify({"error": "Invalid submission_deadline format (expected ISO date)."}), 400

    tender = Tender(
        reference_code=data["reference_code"].strip(),
        title=data["title"].strip(),
        department=data["department"].strip(),
        industry=(data.get("industry") or data["category"]).strip(),
        category=data["category"].strip(),
        state=data["state"].strip(),
        city=(data.get("city") or "").strip(),
        estimated_value=float(data.get("estimated_value") or 0),
        emd_amount=float(data.get("emd_amount") or 0),
        tender_fee=float(data.get("tender_fee") or 0),
        submission_deadline=deadline,
        min_experience_years=int(data.get("min_experience_years") or 0),
        min_turnover_lakhs=float(data.get("min_turnover_lakhs") or 0),
        required_certifications=_parse_list(data.get("required_certifications")),
        required_documents=_parse_list(data.get("required_documents")),
        technical_requirements=_parse_list(data.get("technical_requirements")),
        description=(data.get("description") or "").strip(),
        important_terms=(data.get("important_terms") or "").strip(),
        is_demo=True,
    )
    db.session.add(tender)
    db.session.commit()
    return jsonify({"message": "Tender created (DEMO DATA).", "tender": tender.to_dict()}), 201


@admin_bp.put("/tenders/<int:tender_id>")
@admin_required
def update_tender(tender_id: int):
    tender = db.session.get(Tender, tender_id)
    if not tender:
        return jsonify({"error": "Tender not found."}), 404

    data = request.get_json(silent=True) or {}
    for attr in ["title", "department", "industry", "category", "state", "city", "description", "important_terms"]:
        if attr in data and data[attr] is not None:
            setattr(tender, attr, str(data[attr]).strip())

    for num_attr in ["estimated_value", "emd_amount", "tender_fee", "min_turnover_lakhs"]:
        if num_attr in data and data[num_attr] is not None:
            setattr(tender, num_attr, float(data[num_attr]))

    if "min_experience_years" in data and data["min_experience_years"] is not None:
        tender.min_experience_years = int(data["min_experience_years"])

    if "submission_deadline" in data and data["submission_deadline"]:
        try:
            tender.submission_deadline = datetime.fromisoformat(
                str(data["submission_deadline"]).replace("Z", "")
            )
        except ValueError:
            return jsonify({"error": "Invalid submission_deadline format."}), 400

    for list_attr in ["required_certifications", "required_documents", "technical_requirements"]:
        if list_attr in data:
            setattr(tender, list_attr, _parse_list(data[list_attr]))

    db.session.commit()
    return jsonify({"message": "Tender updated.", "tender": tender.to_dict()})


@admin_bp.delete("/tenders/<int:tender_id>")
@admin_required
def delete_tender(tender_id: int):
    tender = db.session.get(Tender, tender_id)
    if not tender:
        return jsonify({"error": "Tender not found."}), 404
    db.session.delete(tender)
    db.session.commit()
    return jsonify({"message": "Tender deleted."})
