import uuid
from datetime import timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import Subscription, db, utcnow
from utils.activity import log_activity
from utils.decorators import get_current_user

subscription_bp = Blueprint("subscription", __name__, url_prefix="/api/subscription")

PLAN_CATALOG = {
    "FREE": {
        "id": "FREE",
        "name": "Starter Free",
        "price_inr": 0,
        "analyses_limit": 3,
        "vault_limit": 3,
        "badge": "Basic",
        "features": [
            "Basic tender search & filters",
            "3 AI PDF analyses per month",
            "Basic dashboard overview",
            "Up to 3 Document Vault files",
        ],
    },
    "PRO": {
        "id": "PRO",
        "name": "Growth Pro",
        "price_inr": 499,
        "analyses_limit": 20,
        "vault_limit": 15,
        "badge": "Popular",
        "features": [
            "Advanced AI tender matching engine",
            "20 AI PDF analyses per month",
            "Side-by-side tender comparison (up to 3)",
            "Deadline tracker & calendar alerts",
            "Up to 15 Document Vault files",
        ],
    },
    "PREMIUM": {
        "id": "PREMIUM",
        "name": "Enterprise Premium",
        "price_inr": 999,
        "analyses_limit": 100,
        "vault_limit": 999,
        "badge": "Best Value",
        "features": [
            "100 AI PDF analyses per month",
            "Full Document Vault storage",
            "Advanced AI eligibility & comparison reports",
            "Priority Tender AI Assistant access",
            "Admin / team readiness features",
        ],
    },
}


@subscription_bp.get("/plans")
@jwt_required()
def get_plans():
    user = get_current_user()
    sub = user.subscription
    return jsonify(
        {
            "is_simulated": True,
            "plans": list(PLAN_CATALOG.values()),
            "current_subscription": sub.to_dict() if sub else None,
        }
    )


@subscription_bp.post("/checkout")
@jwt_required()
def simulated_checkout():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    plan_id = (data.get("plan") or "").strip().upper()
    payment_method = (data.get("payment_method") or "Demo UPI").strip()

    if plan_id not in PLAN_CATALOG:
        return jsonify({"error": "Invalid subscription plan selected."}), 400

    plan_info = PLAN_CATALOG[plan_id]
    sub = user.subscription
    if not sub:
        sub = Subscription(user_id=user.id)
        db.session.add(sub)

    sub.plan = plan_info["id"]
    sub.status = "active"
    sub.price_inr = plan_info["price_inr"]
    sub.analyses_limit = plan_info["analyses_limit"]
    sub.vault_limit = plan_info["vault_limit"]
    sub.is_simulated = True
    sub.last_payment_ref = f"SIM-{uuid.uuid4().hex[:8].upper()}"
    sub.expires_at = utcnow() + timedelta(days=30) if plan_info["price_inr"] > 0 else None

    db.session.commit()
    log_activity(
        user.id,
        "Subscription Updated (Demo)",
        f"Switched to {plan_info['id']} via {payment_method} ({sub.last_payment_ref})",
    )

    return jsonify(
        {
            "message": f"Simulated checkout complete. Plan updated to {plan_info['name']} (DEMO — no real payment processed).",
            "is_simulated": True,
            "subscription": sub.to_dict(),
        }
    )
