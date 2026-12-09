import re
from services.llm_layer import OptionalLLMClient

PROCUREMENT_FAQ = [
    (
        ("emd", "earnest money", "bid security"),
        "EMD (Earnest Money Deposit) is a refundable security deposit submitted by bidders to demonstrate serious intent. "
        "It is typically 1%–3% of the estimated tender value and is refunded to unsuccessful bidders after tender finalization. "
        "Registered MSME/MSE firms are often eligible for EMD exemption if permitted by the tender notice.",
    ),
    (
        ("tender fee", "document fee", "cost of tender"),
        "Tender Fee (or Bid Document Cost) is a non-refundable fee charged by the procuring department to download or process tender documents.",
    ),
    (
        ("gem", "government e-marketplace"),
        "GeM (Government e-Marketplace) is India's national public procurement portal for ministries, departments, and PSUs to procure goods and services online.",
    ),
    (
        ("boq", "bill of quantities"),
        "BOQ (Bill of Quantities) is a detailed itemized schedule of materials, quantities, and unit rates used to prepare the financial bid.",
    ),
    (
        ("msme", "udyam", "exemption"),
        "MSME / Udyam registered small businesses frequently receive relaxations on Tender Fee, EMD, and sometimes prior turnover/experience norms under public procurement policies, subject to specific tender terms.",
    ),
    (
        ("technical bid", "financial bid", "two bid"),
        "In a Two-Bid System, Envelope-1 (Technical Bid) evaluates eligibility, experience, certifications, and technical compliance. Only technically qualified bidders have their Envelope-2 (Financial/Price Bid) opened.",
    ),
]


def _format_inr(amount: float | None) -> str:
    if amount is None:
        return "Unavailable"
    if amount >= 10000000:
        return f"₹{amount / 10000000:.2f} Crore (₹{amount:,.0f})"
    if amount >= 100000:
        return f"₹{amount / 100000:.2f} Lakhs (₹{amount:,.0f})"
    return f"₹{amount:,.0f}"


def generate_assistant_reply(question: str, tender=None, analysis=None, profile=None) -> str:
    """
    Answer user questions strictly from:
      1. Selected Tender record (if provided)
      2. Selected PDF TenderAnalysis record (if provided)
      3. Standard public procurement knowledge base (for conceptual questions)
    Never fabricates tender facts when unavailable.
    """
    q = (question or "").strip()
    q_lower = q.lower()
    if not q:
        return "Please enter a question about tender terms, deadlines, eligibility, or an uploaded tender."

    # Optional external LLM hook if user configures server-side API key
    llm = OptionalLLMClient()
    if llm.is_enabled():
        llm_reply = llm.generate(q)
        if llm_reply:
            return llm_reply

    # 1. Context-specific answers when a Tender is selected
    if tender is not None:
        if any(k in q_lower for k in ("emd", "earnest money", "security deposit")):
            return (
                f"For **{tender.title}** (`{tender.reference_code}`), the EMD is **{_format_inr(tender.emd_amount)}**. "
                f"(Note: EMD is a refundable bid security; check important terms: {tender.important_terms or 'Not specified.'})"
            )

        if any(k in q_lower for k in ("deadline", "last date", "closing", "submit by", "due date")):
            dt_str = tender.submission_deadline.strftime("%d %b %Y, %I:%M %p") if tender.submission_deadline else "Unavailable"
            return (
                f"The submission deadline for **{tender.title}** (`{tender.reference_code}`) is **{dt_str}** "
                f"(Current status: **{tender.computed_status()}**)."
            )

        if any(k in q_lower for k in ("document", "checklist", "paper", "upload", "attach")):
            docs = tender.required_documents or []
            if not docs:
                return f"No specific required documents list is recorded for `{tender.reference_code}`."
            bullet_list = "\n".join(f"- {d}" for d in docs)
            return f"Required documents for **{tender.title}** (`{tender.reference_code}`):\n{bullet_list}"

        if any(k in q_lower for k in ("eligib", "qualify", "experience", "turnover", "criteria", "certif")):
            certs = ", ".join(tender.required_certifications or []) or "None specified"
            return (
                f"Eligibility requirements for **{tender.title}** (`{tender.reference_code}`):\n"
                f"- **Minimum Experience:** {tender.min_experience_years} years\n"
                f"- **Minimum Annual Turnover:** ₹{tender.min_turnover_lakhs:g} Lakhs\n"
                f"- **Required Certifications:** {certs}\n"
                f"- **Category / State:** {tender.category} | {tender.state}\n\n"
                "_Disclaimer: Verify all criteria against the official tender notice before bidding._"
            )

        if any(k in q_lower for k in ("explain", "summary", "about", "overview", "detail", "value", "fee")):
            reqs = "\n".join(f"- {r}" for r in (tender.technical_requirements or [])) or "- Not specified"
            return (
                f"**Tender Summary — {tender.title}** (`{tender.reference_code}`)\n"
                f"- **Department:** {tender.department}\n"
                f"- **Location:** {tender.city}, {tender.state}\n"
                f"- **Estimated Value:** {_format_inr(tender.estimated_value)}\n"
                f"- **EMD / Tender Fee:** {_format_inr(tender.emd_amount)} / {_format_inr(tender.tender_fee)}\n"
                f"- **Description:** {tender.description}\n"
                f"- **Key Technical Requirements:**\n{reqs}"
            )

    # 2. Context-specific answers when an Uploaded PDF Analysis is selected
    if analysis is not None:
        fields = (analysis.analysis_result or {}).get("fields", {})

        def _fval(key: str):
            entry = fields.get(key, {})
            return entry.get("value")

        if any(k in q_lower for k in ("emd", "earnest")):
            val = _fval("emd")
            return f"From uploaded PDF **{analysis.file_name}**, extracted EMD: **{val}**."

        if any(k in q_lower for k in ("deadline", "last date", "closing")):
            val = _fval("submission_deadline")
            return f"From uploaded PDF **{analysis.file_name}**, submission deadline: **{val}**."

        if any(k in q_lower for k in ("document", "checklist")):
            docs = _fval("required_documents") or []
            if not docs:
                return f"Required documents could not be reliably extracted from **{analysis.file_name}**."
            return "Required documents found in PDF:\n" + "\n".join(f"- {d}" for d in docs)

        if any(k in q_lower for k in ("eligib", "experience", "turnover")):
            return (
                f"From uploaded PDF **{analysis.file_name}**:\n"
                f"- **Experience Requirements:** {_fval('experience_requirements')}\n"
                f"- **Turnover Requirements:** {_fval('turnover_requirements')}"
            )

        if any(k in q_lower for k in ("explain", "summary", "about", "overview")):
            return (
                f"**Uploaded PDF Summary — {analysis.file_name}**\n"
                f"- **Detected Category:** {analysis.detected_category}\n"
                f"- **Project Title:** {_fval('project_title')}\n"
                f"- **Department:** {_fval('department')}\n"
                f"- **Estimated Value:** {_fval('estimated_value')}\n"
                f"- **EMD:** {_fval('emd')} | **Tender Fee:** {_fval('tender_fee')}\n"
                f"- **Deadline:** {_fval('submission_deadline')}"
            )

        # Fallback keyword search inside extracted PDF text
        keywords = [w for w in re.findall(r"[a-z0-9]{4,}", q_lower) if w not in {"what", "when", "where", "which", "this", "that", "tender", "about", "explain"}]
        if keywords and analysis.extracted_text:
            matches = [
                line.strip()
                for line in analysis.extracted_text.splitlines()
                if any(kw in line.lower() for kw in keywords) and len(line.strip()) > 10
            ]
            if matches:
                snippet = "\n".join(f"- {m}" for m in matches[:4])
                return f"Relevant lines found in **{analysis.file_name}**:\n{snippet}"

    # 3. General procurement concepts (even if no tender selected, or general definition question)
    for triggers, answer in PROCUREMENT_FAQ:
        if any(t in q_lower for t in triggers):
            return answer

    # 4. Honest refusal when data is unavailable
    if tender is None and analysis is None:
        return (
            "I don't have a specific tender or uploaded PDF selected in context right now, and I cannot fabricate tender details. "
            "Please select a tender or an analyzed PDF from the dropdown above, or ask a general procurement question like "
            "'What is EMD?', 'What is BOQ?', or 'How does MSME exemption work?'."
        )

    return (
        "That specific detail is unavailable in the selected tender record or extracted PDF text. "
        "Please review the full official tender document or ask about EMD, Tender Fee, Submission Deadline, "
        "Required Documents, or Eligibility Requirements."
    )
