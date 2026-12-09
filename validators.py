import os
import re
from werkzeug.utils import secure_filename

ALLOWED_PDF_EXTENSIONS = {"pdf"}
ALLOWED_VAULT_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "doc", "docx"}

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def is_valid_email(email: str) -> bool:
    return bool(email and EMAIL_RE.match(email.strip()))


def validate_password(password: str) -> tuple[bool, str]:
    if not password or len(password) < 6:
        return False, "Password must be at least 6 characters long."
    return True, ""


def allowed_file(filename: str, allowed_extensions: set[str]) -> bool:
    if not filename or "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in allowed_extensions


def safe_unique_filename(filename: str, prefix: str) -> str:
    cleaned = secure_filename(filename) or "document.bin"
    base, ext = os.path.splitext(cleaned)
    return f"{prefix}_{base[:60]}{ext.lower()}"
