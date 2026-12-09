from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import ChatHistory, Tender, TenderAnalysis, db
from services.ai_assistant import generate_assistant_reply
from utils.activity import log_activity
from utils.decorators import get_current_user

assistant_bp = Blueprint("assistant", __name__, url_prefix="/api/assistant")


@assistant_bp.get("/history")
@jwt_required()
def get_history():
    user = get_current_user()
    messages = (
        ChatHistory.query.filter_by(user_id=user.id)
        .order_by(ChatHistory.created_at.asc())
        .limit(60)
        .all()
    )
    return jsonify({"messages": [m.to_dict() for m in messages]})


@assistant_bp.post("/chat")
@jwt_required()
def chat():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    tender_id = data.get("tender_id")
    analysis_id = data.get("analysis_id")

    if not message:
        return jsonify({"error": "Message cannot be empty."}), 400

    tender = db.session.get(Tender, int(tender_id)) if tender_id else None
    analysis = (
        TenderAnalysis.query.filter_by(id=int(analysis_id), user_id=user.id).first()
        if analysis_id
        else None
    )

    user_msg = ChatHistory(
        user_id=user.id,
        tender_id=tender.id if tender else None,
        analysis_id=analysis.id if analysis else None,
        role="user",
        message=message,
    )
    reply_text = generate_assistant_reply(
        message, tender=tender, analysis=analysis, profile=user.business_profile
    )
    bot_msg = ChatHistory(
        user_id=user.id,
        tender_id=tender.id if tender else None,
        analysis_id=analysis.id if analysis else None,
        role="assistant",
        message=reply_text,
    )

    db.session.add(user_msg)
    db.session.add(bot_msg)
    db.session.commit()
    log_activity(user.id, "Asked AI Assistant", message[:80])

    return jsonify({"user_message": user_msg.to_dict(), "assistant_message": bot_msg.to_dict()})


@assistant_bp.delete("/history")
@jwt_required()
def clear_history():
    user = get_current_user()
    ChatHistory.query.filter_by(user_id=user.id).delete()
    db.session.commit()
    return jsonify({"message": "Chat history cleared."})
