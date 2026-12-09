import os
import uuid
from flask import Blueprint, current_app, jsonify, request, send_file
from flask_jwt_extended import jwt_required
from models import UploadedDocument, db
from utils.activity import log_activity
from utils.decorators import get_current_user
from utils.validators import ALLOWED_VAULT_EXTENSIONS, allowed_file, safe_unique_filename

vault_bp = Blueprint("vault", __name__, url_prefix="/api/vault")

VALID_DOC_TYPES = [
    "GST Certificate",
    "PAN Document",
    "Company Registration",
    "Experience Certificate",
    "Turnover Certificate",
    "Technical Certification",
]


@vault_bp.get("")
@jwt_required()
def list_documents():
    user = get_current_user()
    docs = (
        UploadedDocument.query.filter_by(user_id=user.id)
        .order_by(UploadedDocument.uploaded_at.desc())
        .all()
    )
    sub = user.subscription
    return jsonify(
        {
            "items": [d.to_dict() for d in docs],
            "doc_types": VALID_DOC_TYPES,
            "vault_limit": sub.vault_limit if sub else 3,
            "plan": sub.plan if sub else "FREE",
        }
    )


@vault_bp.post("/upload")
@jwt_required()
def upload_document():
    user = get_current_user()
    sub = user.subscription
    current_count = UploadedDocument.query.filter_by(user_id=user.id).count()
    vault_limit = sub.vault_limit if sub else 3

    if current_count >= vault_limit:
        return (
            jsonify(
                {
                    "error": f"Document Vault limit reached ({current_count}/{vault_limit} on {sub.plan if sub else 'FREE'} plan). Upgrade to PRO or PREMIUM for more space."
                }
            ),
            403,
        )

    if "file" not in request.files:
        return jsonify({"error": "No file attached."}), 400

    file = request.files["file"]
    doc_type = (request.form.get("doc_type") or "").strip()
    title = (request.form.get("title") or "").strip()

    if not file or not file.filename:
        return jsonify({"error": "Please select a valid file."}), 400
    if not allowed_file(file.filename, ALLOWED_VAULT_EXTENSIONS):
        return (
            jsonify(
                {
                    "error": "Unsupported file type. Allowed: PDF, PNG, JPG, JPEG, DOC, DOCX."
                }
            ),
            400,
        )
    if doc_type not in VALID_DOC_TYPES:
        return jsonify({"error": "Invalid document category selected."}), 400

    user_dir = os.path.join(current_app.config["VAULT_UPLOAD_DIR"], str(user.id))
    os.makedirs(user_dir, exist_ok=True)
    stored_name = safe_unique_filename(file.filename, uuid.uuid4().hex[:10])
    save_path = os.path.join(user_dir, stored_name)
    file.save(save_path)
    file_size = os.path.getsize(save_path)

    doc = UploadedDocument(
        user_id=user.id,
        doc_type=doc_type,
        title=title or file.filename,
        original_filename=file.filename,
        stored_filename=stored_name,
        file_size=file_size,
        mime_type=file.mimetype or "application/octet-stream",
    )
    db.session.add(doc)
    db.session.commit()
    log_activity(user.id, "Uploaded Vault Document", f"{doc_type}: {doc.title}")

    return jsonify({"message": "Document uploaded securely.", "document": doc.to_dict()}), 201


@vault_bp.get("/<int:doc_id>/download")
@jwt_required()
def download_document(doc_id: int):
    user = get_current_user()
    doc = UploadedDocument.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({"error": "Document not found or access denied."}), 404

    file_path = os.path.join(
        current_app.config["VAULT_UPLOAD_DIR"], str(user.id), doc.stored_filename
    )
    if not os.path.exists(file_path):
        return jsonify({"error": "Stored file is missing on server."}), 404

    return send_file(
        file_path,
        as_attachment=True,
        download_name=doc.original_filename,
        mimetype=doc.mime_type,
    )


@vault_bp.delete("/<int:doc_id>")
@jwt_required()
def delete_document(doc_id: int):
    user = get_current_user()
    doc = UploadedDocument.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({"error": "Document not found or access denied."}), 404

    file_path = os.path.join(
        current_app.config["VAULT_UPLOAD_DIR"], str(user.id), doc.stored_filename
    )
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    db.session.delete(doc)
    db.session.commit()
    log_activity(user.id, "Deleted Vault Document", doc.title)
    return jsonify({"message": "Document deleted from vault."})
