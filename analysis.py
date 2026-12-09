import os
import uuid
from flask import Blueprint, current_app, jsonify, request, send_file
from flask_jwt_extended import jwt_required
from models import Subscription, TenderAnalysis, db
from services.pdf_analyzer import analyze_tender_pdf, ensure_sample_tender_pdf
from utils.activity import log_activity
from utils.decorators import get_current_user
from utils.validators import ALLOWED_PDF_EXTENSIONS, allowed_file, safe_unique_filename

analysis_bp = Blueprint("analysis", __name__, url_prefix="/api/analysis")


def _check_and_increment_usage(user) -> tuple[bool, str, Subscription]:
    sub = user.subscription
    if not sub:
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
        db.session.add(sub)
        db.session.flush()

    if sub.analyses_used_this_month >= sub.analyses_limit:
        return (
            False,
            f"Monthly AI analysis limit reached ({sub.analyses_used_this_month}/{sub.analyses_limit} on {sub.plan} plan). Upgrade in Subscription to continue.",
            sub,
        )
    sub.analyses_used_this_month += 1
    return True, "", sub


@analysis_bp.get("")
@jwt_required()
def list_analyses():
    user = get_current_user()
    items = (
        TenderAnalysis.query.filter_by(user_id=user.id)
        .order_by(TenderAnalysis.created_at.desc())
        .all()
    )
    return jsonify(
        {
            "items": [a.to_dict(include_text=False) for a in items],
            "subscription": user.subscription.to_dict() if user.subscription else None,
        }
    )


@analysis_bp.get("/<int:analysis_id>")
@jwt_required()
def get_analysis(analysis_id: int):
    user = get_current_user()
    item = TenderAnalysis.query.filter_by(id=analysis_id, user_id=user.id).first()
    if not item:
        return jsonify({"error": "Analysis report not found."}), 404
    return jsonify({"analysis": item.to_dict(include_text=True)})


@analysis_bp.post("/upload")
@jwt_required()
def upload_and_analyze():
    user = get_current_user()
    if "file" not in request.files:
        return jsonify({"error": "No PDF file provided in request."}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Please select a PDF file to upload."}), 400
    if not allowed_file(file.filename, ALLOWED_PDF_EXTENSIONS):
        return jsonify({"error": "Only PDF files (.pdf) are supported for tender analysis."}), 400

    ok, err_msg, sub = _check_and_increment_usage(user)
    if not ok:
        return jsonify({"error": err_msg}), 403

    upload_dir = os.path.join(current_app.config["ANALYSIS_UPLOAD_DIR"], str(user.id))
    os.makedirs(upload_dir, exist_ok=True)
    stored_name = safe_unique_filename(file.filename, uuid.uuid4().hex[:10])
    saved_path = os.path.join(upload_dir, stored_name)
    file.save(saved_path)

    try:
        result = analyze_tender_pdf(saved_path)
    except Exception as exc:
        db.session.rollback()
        return jsonify({"error": f"Failed to parse PDF document: {str(exc)}"}), 400

    record = TenderAnalysis(
        user_id=user.id,
        file_name=file.filename,
        file_path=saved_path,
        extracted_text=result["extracted_text"],
        detected_category=result["detected_category"],
        analysis_result={
            "page_count": result["page_count"],
            "category_confidence": result["category_confidence"],
            "summary_note": result["summary_note"],
            "fields": result["fields"],
        },
        uncertain_fields=result["uncertain_fields"],
    )
    db.session.add(record)
    db.session.commit()

    log_activity(user.id, "Analyzed Tender PDF", file.filename)
    return (
        jsonify(
            {
                "message": "PDF analyzed successfully.",
                "analysis": record.to_dict(include_text=True),
                "subscription": sub.to_dict(),
            }
        ),
        201,
    )


@analysis_bp.post("/demo-sample")
@jwt_required()
def analyze_demo_sample():
    user = get_current_user()
    ok, err_msg, sub = _check_and_increment_usage(user)
    if not ok:
        return jsonify({"error": err_msg}), 403

    sample_path = os.path.join(current_app.config["UPLOAD_ROOT"], "sample_demo_tender.pdf")
    ensure_sample_tender_pdf(sample_path)
    result = analyze_tender_pdf(sample_path)

    record = TenderAnalysis(
        user_id=user.id,
        file_name="DEMO_Smart_School_CCTV_Tender.pdf",
        file_path=sample_path,
        extracted_text=result["extracted_text"],
        detected_category=result["detected_category"],
        analysis_result={
            "page_count": result["page_count"],
            "category_confidence": result["category_confidence"],
            "summary_note": result["summary_note"],
            "fields": result["fields"],
        },
        uncertain_fields=result["uncertain_fields"],
    )
    db.session.add(record)
    db.session.commit()
    log_activity(user.id, "Analyzed Sample PDF", "DEMO_Smart_School_CCTV_Tender.pdf")

    return (
        jsonify(
            {
                "message": "Demo tender PDF analyzed successfully.",
                "analysis": record.to_dict(include_text=True),
                "subscription": sub.to_dict(),
            }
        ),
        201,
    )


@analysis_bp.get("/sample-pdf")
@jwt_required()
def download_sample_pdf():
    sample_path = os.path.join(current_app.config["UPLOAD_ROOT"], "sample_demo_tender.pdf")
    ensure_sample_tender_pdf(sample_path)
    return send_file(
        sample_path,
        as_attachment=True,
        download_name="DEMO_Smart_School_CCTV_Tender.pdf",
        mimetype="application/pdf",
    )


@analysis_bp.delete("/<int:analysis_id>")
@jwt_required()
def delete_analysis(analysis_id: int):
    user = get_current_user()
    record = TenderAnalysis.query.filter_by(id=analysis_id, user_id=user.id).first()
    if not record:
        return jsonify({"error": "Analysis record not found."}), 404

    if record.file_path and "sample_demo_tender.pdf" not in record.file_path and os.path.exists(record.file_path):
        try:
            os.remove(record.file_path)
        except OSError:
            pass

    db.session.delete(record)
    db.session.commit()
    return jsonify({"message": "Analysis deleted."})
