from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CATEGORY_CORPUS = {
    "IT Services": (
        "software development web portal cloud hosting cybersecurity server infrastructure "
        "erp application maintenance annual technical support data center network management "
        "it consulting digitization portal mobile app database"
    ),
    "CCTV Installation": (
        "cctv surveillance ip camera nvr dvr command control center video analytics "
        "ptz camera fiber optic cabling monitoring room security camera installation"
    ),
    "Construction": (
        "civil construction building renovation concrete structural steelwork boundary wall "
        "school building hospital block pwd masonry plastering painting waterproofing"
    ),
    "Electrical Works": (
        "electrical wiring transformer substation solar rooftop led street light panel board "
        "ht lt cable dg set earthing switchgear electrification"
    ),
    "Office Supplies": (
        "stationery printer toner cartridge office furniture desk chair modular workstation "
        "desktop computer photocopier paper ream consumables"
    ),
    "Infrastructure": (
        "road widening highway drainage pipeline water supply smart city bridge culvert "
        "stormwater municipal solid waste streetlight pole"
    ),
}


def classify_tender_text(text: str) -> dict:
    """
    Classify tender text into a procurement category using TF-IDF cosine similarity
    combined with domain keyword matching. Requires zero paid APIs.
    """
    cleaned = (text or "").strip().lower()
    if not cleaned:
        return {"category": "General", "confidence": 0.0, "scores": {}}

    categories = list(CATEGORY_CORPUS.keys())
    corpus = [CATEGORY_CORPUS[c] for c in categories] + [cleaned]

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform(corpus)
    doc_vec = matrix[-1]
    cat_vecs = matrix[:-1]
    sims = cosine_similarity(doc_vec, cat_vecs).flatten()

    scores = {}
    for idx, cat in enumerate(categories):
        kw_hits = sum(1 for kw in CATEGORY_CORPUS[cat].split() if kw in cleaned)
        combined = float(sims[idx]) * 0.7 + min(kw_hits / 12.0, 1.0) * 0.3
        scores[cat] = round(combined, 4)

    best_cat = max(scores, key=scores.get)
    best_score = scores[best_cat]
    if best_score < 0.06:
        return {"category": "General", "confidence": round(best_score, 2), "scores": scores}

    return {
        "category": best_cat,
        "confidence": round(min(best_score * 1.8, 0.98), 2),
        "scores": scores,
    }
