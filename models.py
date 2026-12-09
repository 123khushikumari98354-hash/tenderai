from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="user")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    business_profile = db.relationship(
        "BusinessProfile", backref="user", uselist=False, cascade="all, delete-orphan"
    )
    subscription = db.relationship(
        "Subscription", backref="user", uselist=False, cascade="all, delete-orphan"
    )
    saved_tenders = db.relationship(
        "SavedTender", backref="user", cascade="all, delete-orphan"
    )
    analyses = db.relationship(
        "TenderAnalysis", backref="user", cascade="all, delete-orphan"
    )
    documents = db.relationship(
        "UploadedDocument", backref="user", cascade="all, delete-orphan"
    )
    chat_history = db.relationship(
        "ChatHistory", backref="user", cascade="all, delete-orphan"
    )
    activities = db.relationship(
        "UserActivity", backref="user", cascade="all, delete-orphan"
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class BusinessProfile(db.Model):
    __tablename__ = "business_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    company_name = db.Column(db.String(200), nullable=False, default="")
    business_category = db.Column(db.String(120), nullable=False, default="IT Services")
    state = db.Column(db.String(100), nullable=False, default="Maharashtra")
    years_experience = db.Column(db.Integer, nullable=False, default=0)
    annual_turnover_lakhs = db.Column(db.Float, nullable=False, default=0.0)
    gst_registered = db.Column(db.Boolean, nullable=False, default=False)
    gst_number = db.Column(db.String(32), nullable=True)
    certifications = db.Column(db.JSON, nullable=False, default=list)
    previous_projects = db.Column(db.JSON, nullable=False, default=list)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "company_name": self.company_name,
            "business_category": self.business_category,
            "state": self.state,
            "years_experience": self.years_experience,
            "annual_turnover_lakhs": self.annual_turnover_lakhs,
            "gst_registered": self.gst_registered,
            "gst_number": self.gst_number or "",
            "certifications": self.certifications or [],
            "previous_projects": self.previous_projects or [],
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Tender(db.Model):
    __tablename__ = "tenders"

    id = db.Column(db.Integer, primary_key=True)
    reference_code = db.Column(db.String(80), unique=True, nullable=False, index=True)
    title = db.Column(db.String(300), nullable=False)
    department = db.Column(db.String(200), nullable=False)
    industry = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(120), nullable=False, index=True)
    state = db.Column(db.String(100), nullable=False, index=True)
    city = db.Column(db.String(100), nullable=False, default="")
    estimated_value = db.Column(db.Float, nullable=False, default=0.0)
    emd_amount = db.Column(db.Float, nullable=False, default=0.0)
    tender_fee = db.Column(db.Float, nullable=False, default=0.0)
    submission_deadline = db.Column(db.DateTime, nullable=False, index=True)
    published_date = db.Column(db.DateTime, default=utcnow, nullable=False)
    min_experience_years = db.Column(db.Integer, nullable=False, default=0)
    min_turnover_lakhs = db.Column(db.Float, nullable=False, default=0.0)
    required_certifications = db.Column(db.JSON, nullable=False, default=list)
    required_documents = db.Column(db.JSON, nullable=False, default=list)
    technical_requirements = db.Column(db.JSON, nullable=False, default=list)
    description = db.Column(db.Text, nullable=False, default="")
    important_terms = db.Column(db.Text, nullable=False, default="")
    status = db.Column(db.String(40), nullable=False, default="Open")
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def computed_status(self) -> str:
        now = utcnow()
        if self.submission_deadline < now:
            return "Closed"
        days_left = (self.submission_deadline - now).days
        if days_left <= 7:
            return "Closing Soon"
        return "Open"

    def to_dict(self):
        return {
            "id": self.id,
            "reference_code": self.reference_code,
            "title": self.title,
            "department": self.department,
            "industry": self.industry,
            "category": self.category,
            "state": self.state,
            "city": self.city,
            "estimated_value": self.estimated_value,
            "emd_amount": self.emd_amount,
            "tender_fee": self.tender_fee,
            "submission_deadline": self.submission_deadline.isoformat()
            if self.submission_deadline
            else None,
            "published_date": self.published_date.isoformat()
            if self.published_date
            else None,
            "min_experience_years": self.min_experience_years,
            "min_turnover_lakhs": self.min_turnover_lakhs,
            "required_certifications": self.required_certifications or [],
            "required_documents": self.required_documents or [],
            "technical_requirements": self.technical_requirements or [],
            "description": self.description,
            "important_terms": self.important_terms,
            "status": self.computed_status(),
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class SavedTender(db.Model):
    __tablename__ = "saved_tenders"
    __table_args__ = (
        db.UniqueConstraint("user_id", "tender_id", name="uq_user_saved_tender"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tender_id = db.Column(
        db.Integer, db.ForeignKey("tenders.id", ondelete="CASCADE"), nullable=False
    )
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    tender = db.relationship("Tender")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "tender_id": self.tender_id,
            "notes": self.notes or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class TenderAnalysis(db.Model):
    __tablename__ = "tender_analyses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    extracted_text = db.Column(db.Text, nullable=False, default="")
    detected_category = db.Column(db.String(120), nullable=False, default="General")
    analysis_result = db.Column(db.JSON, nullable=False, default=dict)
    uncertain_fields = db.Column(db.JSON, nullable=False, default=list)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self, include_text: bool = False):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "file_name": self.file_name,
            "detected_category": self.detected_category,
            "analysis_result": self.analysis_result or {},
            "uncertain_fields": self.uncertain_fields or [],
            "text_preview": (self.extracted_text[:600] + "...")
            if len(self.extracted_text or "") > 600
            else (self.extracted_text or ""),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_text:
            data["extracted_text"] = self.extracted_text
        return data


class UploadedDocument(db.Model):
    __tablename__ = "uploaded_documents"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    doc_type = db.Column(db.String(100), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    stored_filename = db.Column(db.String(255), nullable=False)
    file_size = db.Column(db.Integer, nullable=False, default=0)
    mime_type = db.Column(db.String(120), nullable=False, default="application/octet-stream")
    uploaded_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "doc_type": self.doc_type,
            "title": self.title,
            "original_filename": self.original_filename,
            "file_size": self.file_size,
            "mime_type": self.mime_type,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
        }


class Subscription(db.Model):
    __tablename__ = "subscriptions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    plan = db.Column(db.String(30), nullable=False, default="FREE")
    status = db.Column(db.String(30), nullable=False, default="active")
    analyses_used_this_month = db.Column(db.Integer, nullable=False, default=0)
    analyses_limit = db.Column(db.Integer, nullable=False, default=3)
    vault_limit = db.Column(db.Integer, nullable=False, default=3)
    price_inr = db.Column(db.Integer, nullable=False, default=0)
    is_simulated = db.Column(db.Boolean, nullable=False, default=True)
    last_payment_ref = db.Column(db.String(100), nullable=True)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "plan": self.plan,
            "status": self.status,
            "analyses_used_this_month": self.analyses_used_this_month,
            "analyses_limit": self.analyses_limit,
            "vault_limit": self.vault_limit,
            "price_inr": self.price_inr,
            "is_simulated": self.is_simulated,
            "last_payment_ref": self.last_payment_ref,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
        }


class ChatHistory(db.Model):
    __tablename__ = "chat_history"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tender_id = db.Column(
        db.Integer, db.ForeignKey("tenders.id", ondelete="SET NULL"), nullable=True
    )
    analysis_id = db.Column(
        db.Integer, db.ForeignKey("tender_analyses.id", ondelete="SET NULL"), nullable=True
    )
    role = db.Column(db.String(20), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "tender_id": self.tender_id,
            "analysis_id": self.analysis_id,
            "role": self.role,
            "message": self.message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class UserActivity(db.Model):
    __tablename__ = "user_activities"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    action = db.Column(db.String(100), nullable=False)
    detail = db.Column(db.String(300), nullable=False, default="")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "action": self.action,
            "detail": self.detail,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
