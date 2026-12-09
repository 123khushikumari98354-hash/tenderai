def compute_tender_match(profile, tender) -> dict:
    """
    Compute a transparent 0-100 match score between a BusinessProfile and a Tender.
    Weights:
      - Business Category / Industry: 30 pts
      - Location (State): 15 pts
      - Experience (Years): 20 pts
      - Annual Turnover: 20 pts
      - Required Certifications: 15 pts
    """
    if not profile:
        return {
            "score": 0,
            "match_reasons": ["Complete your Business Profile to unlock personalized matching."],
            "breakdown": {
                "category": 0,
                "location": 0,
                "experience": 0,
                "turnover": 0,
                "certifications": 0,
            },
        }

    reasons = []
    breakdown = {}

    # 1. Category match (30 pts)
    p_cat = (profile.business_category or "").strip().lower()
    t_cat = (tender.category or "").strip().lower()
    t_ind = (tender.industry or "").strip().lower()
    if p_cat and (p_cat == t_cat or p_cat in t_ind or t_cat in p_cat):
        cat_pts = 30
        reasons.append(f"Category aligns directly with {tender.category}")
    elif (p_cat in {"it services", "cctv installation"} and t_cat in {"it services", "cctv installation"}) or (
        p_cat in {"construction", "infrastructure", "electrical works"}
        and t_cat in {"construction", "infrastructure", "electrical works"}
    ):
        cat_pts = 18
        reasons.append(f"Adjacent domain alignment ({profile.business_category} / {tender.category})")
    else:
        cat_pts = 5
    breakdown["category"] = cat_pts

    # 2. Location match (15 pts)
    p_state = (profile.state or "").strip().lower()
    t_state = (tender.state or "").strip().lower()
    if t_state in {"pan india", "all india", "national"} or (p_state and p_state == t_state):
        loc_pts = 15
        reasons.append(f"State match: {tender.state}")
    else:
        loc_pts = 6
    breakdown["location"] = loc_pts

    # 3. Experience match (20 pts)
    req_exp = tender.min_experience_years or 0
    user_exp = profile.years_experience or 0
    if req_exp == 0 or user_exp >= req_exp:
        exp_pts = 20
        reasons.append(f"Meets {req_exp}+ years experience requirement (you have {user_exp} yrs)")
    elif user_exp >= max(1, req_exp - 1):
        exp_pts = 12
        reasons.append(f"Close to experience threshold ({user_exp} vs {req_exp} yrs required)")
    else:
        exp_pts = 4
    breakdown["experience"] = exp_pts

    # 4. Turnover match (20 pts)
    req_turn = tender.min_turnover_lakhs or 0.0
    user_turn = profile.annual_turnover_lakhs or 0.0
    if req_turn == 0 or user_turn >= req_turn:
        turn_pts = 20
        reasons.append(
            f"Meets ₹{req_turn:g}L turnover requirement (your turnover: ₹{user_turn:g}L)"
        )
    elif user_turn >= req_turn * 0.7:
        turn_pts = 11
    else:
        turn_pts = 3
    breakdown["turnover"] = turn_pts

    # 5. Certifications match (15 pts)
    req_certs = [c.strip().lower() for c in (tender.required_certifications or []) if c.strip()]
    user_certs = [c.strip().lower() for c in (profile.certifications or []) if c.strip()]
    if not req_certs:
        cert_pts = 15
    else:
        matched_certs = [
            rc for rc in req_certs if any(rc in uc or uc in rc for uc in user_certs)
        ]
        ratio = len(matched_certs) / len(req_certs)
        cert_pts = round(ratio * 15)
        if matched_certs:
            reasons.append(f"Holds {len(matched_certs)}/{len(req_certs)} required certification(s)")
    breakdown["certifications"] = cert_pts

    total_score = min(100, cat_pts + loc_pts + exp_pts + turn_pts + cert_pts)
    return {
        "score": total_score,
        "match_reasons": reasons or ["Partial baseline overlap with tender specifications."],
        "breakdown": breakdown,
    }


def check_eligibility(profile, tender, uploaded_documents=None) -> dict:
    """
    Transparent rule-based preliminary eligibility assessment.
    Never represents the result as a final legal eligibility decision.
    """
    uploaded_documents = uploaded_documents or []
    match_data = compute_tender_match(profile, tender)
    score = match_data["score"]

    met = []
    not_met = []
    missing_docs = []
    suggestions = []

    if not profile or not (profile.company_name or "").strip():
        return {
            "potential_status": "Profile Incomplete",
            "match_percentage": 0,
            "requirements_met": [],
            "requirements_not_met": ["Business Profile has not been configured yet."],
            "missing_documents": tender.required_documents or [],
            "suggestions": [
                "Fill in your Company Name, Experience, Turnover, and Certifications in Business Profile."
            ],
            "breakdown": match_data["breakdown"],
            "disclaimer": (
                "AI-assisted preliminary screening only. This is NOT a final legal or official "
                "eligibility decision. Always verify the official tender document."
            ),
        }

    # Category
    if match_data["breakdown"]["category"] >= 18:
        met.append(
            f"Business Domain: {profile.business_category} aligns with tender category ({tender.category})."
        )
    else:
        not_met.append(
            f"Business Domain mismatch: Profile is '{profile.business_category}', tender requires '{tender.category}'."
        )
        suggestions.append("Verify if consortium/subcontracting is permitted or update business categories.")

    # Location
    if match_data["breakdown"]["location"] >= 15:
        met.append(f"Location Eligibility: Operating state ({profile.state}) matches {tender.state}.")
    else:
        suggestions.append(
            f"Tender is located in {tender.state}; confirm if out-of-state bidders or local branch presence is needed."
        )

    # Experience
    if (profile.years_experience or 0) >= (tender.min_experience_years or 0):
        met.append(
            f"Experience: {profile.years_experience} years meets minimum {tender.min_experience_years} years."
        )
    else:
        not_met.append(
            f"Experience shortfall: {profile.years_experience} years provided vs {tender.min_experience_years} years required."
        )
        suggestions.append("Check if MSME/Startup prior-experience relaxation applies in this tender.")

    # Turnover
    if (profile.annual_turnover_lakhs or 0) >= (tender.min_turnover_lakhs or 0):
        met.append(
            f"Annual Turnover: ₹{profile.annual_turnover_lakhs:g} Lakhs meets minimum ₹{tender.min_turnover_lakhs:g} Lakhs."
        )
    else:
        not_met.append(
            f"Turnover shortfall: ₹{profile.annual_turnover_lakhs:g}L vs ₹{tender.min_turnover_lakhs:g}L required."
        )
        suggestions.append("Consider Joint Venture (JV) bidding or check MSME turnover exemptions.")

    # GST
    if profile.gst_registered:
        met.append("GST Registration: Active GST registration declared.")
    else:
        not_met.append("GST Registration: Not marked as registered in Business Profile.")
        suggestions.append("Government tenders almost universally require valid GST registration.")

    # Certifications
    req_certs = tender.required_certifications or []
    user_certs_lower = [c.strip().lower() for c in (profile.certifications or [])]
    missing_certs = [
        rc for rc in req_certs if not any(rc.lower() in uc or uc in rc.lower() for uc in user_certs_lower)
    ]
    if req_certs and not missing_certs:
        met.append(f"Certifications: All required certifications held ({', '.join(req_certs)}).")
    elif missing_certs:
        not_met.append(f"Missing/Unlisted Certifications: {', '.join(missing_certs)}.")
        suggestions.append(f"Upload or update certifications: {', '.join(missing_certs)}.")

    # Document vault cross-check
    vault_text = " ".join(
        f"{d.doc_type} {d.title} {d.original_filename}".lower() for d in uploaded_documents
    )
    for req_doc in tender.required_documents or []:
        tokens = [t for t in req_doc.lower().replace("/", " ").split() if len(t) > 2]
        if not any(tok in vault_text for tok in tokens):
            missing_docs.append(req_doc)

    if missing_docs:
        suggestions.append(
            f"Upload {len(missing_docs)} missing checklist document(s) to your Document Vault before submission."
        )

    if not not_met and score >= 75:
        status = "Likely Eligible"
    elif score >= 50 and len(not_met) <= 2:
        status = "Partially Eligible"
    else:
        status = "Needs Review / Low Match"

    return {
        "potential_status": status,
        "match_percentage": score,
        "requirements_met": met,
        "requirements_not_met": not_met,
        "missing_documents": missing_docs,
        "suggestions": suggestions or ["Your profile looks well aligned. Prepare your technical and financial bid packet."],
        "breakdown": match_data["breakdown"],
        "disclaimer": (
            "AI-assisted preliminary screening only. This is NOT a final legal or official "
            "eligibility decision. Always verify the official tender notice and corrigenda."
        ),
    }
