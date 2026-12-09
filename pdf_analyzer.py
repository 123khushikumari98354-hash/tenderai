import os
import re
import pymupdf as fitz  # PyMuPDF
from services.nlp_classifier import classify_tender_text

UNCERTAIN_LABEL = "Uncertain / Not found in document"


def extract_pdf_text(file_path: str) -> tuple[str, int]:
    """Extract text page-by-page from a PDF using PyMuPDF."""
    doc = fitz.open(file_path)
    pages = []
    for page in doc:
        pages.append(page.get_text("text"))
    page_count = len(doc)
    doc.close()
    return "\n".join(pages).strip(), page_count


def _extract_first(patterns: list[str], text: str, flags=re.IGNORECASE) -> str | None:
    for pattern in patterns:
        match = re.search(pattern, text, flags)
        if match:
            val = match.group(1).strip(" :-\n\t.")
            if val:
                return re.sub(r"\s+", " ", val)
    return None


def _extract_bullets_after(header_patterns: list[str], text: str, max_items: int = 8) -> list[str]:
    lines = [line.strip() for line in text.splitlines()]
    collected = []
    capturing = False
    stop_headers = re.compile(
        r"^(?:important terms|terms and conditions|submission deadline|estimated|emd|"
        r"tender fee|eligibility|experience|turnover|technical|required documents|annexure|section\s+\d+)",
        re.IGNORECASE,
    )

    for line in lines:
        if not line:
            if capturing and len(collected) >= 2:
                break
            continue

        if not capturing:
            if any(re.search(pat, line, re.IGNORECASE) for pat in header_patterns):
                capturing = True
                # Handle inline colon content on the header line
                if ":" in line:
                    after = line.split(":", 1)[1].strip()
                    if len(after) > 4:
                        collected.append(after)
            continue

        if stop_headers.match(line) and not line.startswith(("-", "*", "•")):
            break

        cleaned = re.sub(r"^[\-\*•\d\.\)]+\s*", "", line).strip()
        if len(cleaned) > 3:
            collected.append(cleaned)
        if len(collected) >= max_items:
            break

    return collected


def analyze_tender_pdf(file_path: str) -> dict:
    """
    Extract text from PDF with PyMuPDF and run transparent rule-based + NLP extraction.
    Any missing field is explicitly marked as uncertain/unavailable.
    """
    raw_text, page_count = extract_pdf_text(file_path)
    if not raw_text:
        return {
            "extracted_text": "",
            "page_count": page_count,
            "detected_category": "General",
            "category_confidence": 0.0,
            "uncertain_fields": [
                "project_title",
                "department",
                "estimated_value",
                "emd",
                "tender_fee",
                "submission_deadline",
                "experience_requirements",
                "turnover_requirements",
                "technical_requirements",
                "required_documents",
                "important_terms",
            ],
            "fields": {
                "project_title": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "department": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "estimated_value": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "emd": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "tender_fee": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "submission_deadline": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "experience_requirements": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "turnover_requirements": {"value": UNCERTAIN_LABEL, "confidence": "unavailable"},
                "technical_requirements": {"value": [], "confidence": "unavailable"},
                "required_documents": {"value": [], "confidence": "unavailable"},
                "important_terms": {"value": [], "confidence": "unavailable"},
            },
            "summary_note": "No selectable text could be extracted from this PDF (it may be scanned or image-only).",
        }

    classification = classify_tender_text(raw_text)

    title = _extract_first(
        [
            r"(?:Name of Work|Project Title|Tender Title|Subject)\s*[:\-]\s*(.+)",
            r"(?:RFP|NIT|Tender Notice)\s*(?:for|regarding)\s+(.+)",
        ],
        raw_text,
    )
    if not title:
        first_lines = [l.strip() for l in raw_text.splitlines() if len(l.strip()) > 12]
        title = first_lines[0][:180] if first_lines else None

    department = _extract_first(
        [
            r"(?:Issuing Department|Department|Organization|Authority|Procuring Entity)\s*[:\-]\s*(.+)",
            r"(?:Government of [A-Za-z\s]+,\s*[A-Za-z\s&]+Department)",
        ],
        raw_text,
    )

    estimated_value = _extract_first(
        [
            r"(?:Estimated (?:Project )?(?:Value|Cost)|Tender Value|Put to Tender)\s*[:\-]\s*((?:Rs\.?|INR|₹)?\s*[\d,\.]+\s*(?:Crore|Cr|Lakh|Lakhs|Million)?)",
        ],
        raw_text,
    )

    emd = _extract_first(
        [
            r"(?:EMD|Earnest Money Deposit|Bid Security)\s*[:\-]?\s*((?:Rs\.?|INR|₹)\s*[\d,\.]+\s*(?:Lakh|Lakhs|Crore|Cr)?)",
            r"(?:EMD|Earnest Money Deposit)\s*[:\-]\s*([^\n]+)",
        ],
        raw_text,
    )

    tender_fee = _extract_first(
        [
            r"(?:Tender Fee|Document Fee|Bid Processing Fee|Cost of Tender Document)\s*[:\-]?\s*((?:Rs\.?|INR|₹)\s*[\d,\.]+(?:\s*\+?\s*GST)?)",
            r"(?:Tender Fee|Document Fee)\s*[:\-]\s*([^\n]+)",
        ],
        raw_text,
    )

    deadline = _extract_first(
        [
            r"(?:Last Date(?:\s+of|\s+for)?\s+(?:Bid\s+)?Submission|Submission Deadline|Closing Date|Bid End Date)\s*[:\-]\s*([^\n]+)",
        ],
        raw_text,
    )

    experience_req = _extract_first(
        [
            r"(?:Experience Requirement[s]?|Prior Experience|Work Experience)\s*[:\-]\s*([^\n]+)",
            r"(Minimum\s+\d+\s+years?\s+(?:of\s+)?experience[^\n\.]+)",
        ],
        raw_text,
    )

    turnover_req = _extract_first(
        [
            r"(?:Annual Turnover|Average Annual Turnover|Turnover Requirement[s]?)\s*[:\-]\s*([^\n]+)",
            r"(Minimum\s+(?:average\s+)?annual\s+turnover[^\n\.]+)",
        ],
        raw_text,
    )

    tech_reqs = _extract_bullets_after(
        [r"Technical Requirements", r"Technical Specifications", r"Scope of Work"],
        raw_text,
    )
    req_docs = _extract_bullets_after(
        [r"Required Documents", r"Mandatory Documents", r"Document Checklist", r"Documents to be Submitted"],
        raw_text,
    )
    important_terms = _extract_bullets_after(
        [r"Important Terms", r"Terms and Conditions", r"Key Conditions", r"General Terms"],
        raw_text,
    )

    raw_fields = {
        "project_title": title,
        "department": department,
        "estimated_value": estimated_value,
        "emd": emd,
        "tender_fee": tender_fee,
        "submission_deadline": deadline,
        "experience_requirements": experience_req,
        "turnover_requirements": turnover_req,
        "technical_requirements": tech_reqs,
        "required_documents": req_docs,
        "important_terms": important_terms,
    }

    fields = {}
    uncertain = []
    for key, val in raw_fields.items():
        if isinstance(val, list):
            if val:
                fields[key] = {"value": val, "confidence": "high"}
            else:
                fields[key] = {"value": [], "confidence": "unavailable"}
                uncertain.append(key)
        else:
            if val:
                fields[key] = {"value": val, "confidence": "high"}
            else:
                fields[key] = {"value": UNCERTAIN_LABEL, "confidence": "unavailable"}
                uncertain.append(key)

    return {
        "extracted_text": raw_text,
        "page_count": page_count,
        "detected_category": classification["category"],
        "category_confidence": classification["confidence"],
        "uncertain_fields": uncertain,
        "fields": fields,
        "summary_note": (
            f"Extracted {page_count} page(s) using PyMuPDF. "
            f"{11 - len(uncertain)}/11 key fields identified; "
            f"{len(uncertain)} field(s) marked uncertain or unavailable."
        ),
    }


def ensure_sample_tender_pdf(target_path: str) -> str:
    """Create a realistic fictional DEMO tender PDF using PyMuPDF if it does not exist."""
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    if os.path.exists(target_path):
        return target_path

    doc = fitz.open()
    page = doc.new_page()
    sample_lines = [
        "DEMO GOVERNMENT TENDER NOTICE (FICTIONAL SAMPLE FOR PROTOTYPE TESTING)",
        "Tender Reference No: DEMO-MH-2026-CCTV-099",
        "Project Title: Supply, Installation and AMC of Smart IP CCTV Surveillance Network for Municipal Schools",
        "Department: Directorate of Smart Municipal Education, Maharashtra",
        "Estimated Value: Rs. 1,85,00,000 (1.85 Crore)",
        "EMD: Rs. 3,70,000",
        "Tender Fee: Rs. 5,900 + GST",
        "Submission Deadline: 28-12-2026 at 17:00 IST",
        "",
        "Eligibility Criteria:",
        "Experience Requirements: Minimum 3 years of experience in IP CCTV surveillance or IT network projects",
        "Turnover Requirements: Minimum average annual turnover of Rs. 90 Lakhs during the last 3 financial years",
        "",
        "Technical Requirements:",
        "- Supply and commissioning of 250 units of 4MP IR Bullet IP Cameras (ONVIF compliant)",
        "- 16-channel and 32-channel Enterprise NVR with minimum 30 days RAID-5 retention",
        "- Cat6 armored cabling, PoE+ managed switches, and centralized Command Monitoring Dashboard",
        "- 3-year comprehensive onsite Annual Maintenance Contract (AMC) with 99% uptime SLA",
        "",
        "Required Documents:",
        "- Valid GST Registration Certificate and PAN Card copy",
        "- Certificate of Incorporation / Firm Registration and MSME Udyam Certificate",
        "- Audited Balance Sheets & CA-certified Turnover Certificate for last 3 years",
        "- Work Completion / Experience Certificates for similar CCTV or IT infrastructure projects",
        "- ISO 9001:2015 and ISO 27001 / BIS Camera Compliance Certificates",
        "",
        "Important Terms:",
        "- Earnest Money Deposit (EMD) exempt for valid MSME/MSE registered bidders upon certificate upload",
        "- Bid validity shall be 120 days from the date of technical bid opening",
        "- Performance Security Deposit of 5% of contract value applicable upon Letter of Award",
        "- Liquidated damages at 0.5% per week of delay up to maximum 10%",
    ]
    y = 50
    for line in sample_lines:
        page.insert_text((45, y), line, fontsize=10)
        y += 20
    doc.save(target_path)
    doc.close()
    return target_path
