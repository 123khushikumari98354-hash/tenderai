import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models import db
from routes.admin import admin_bp
from routes.analysis import analysis_bp
from routes.assistant import assistant_bp
from routes.auth import auth_bp
from routes.dashboard import dashboard_bp
from routes.profile import profile_bp
from routes.subscription import subscription_bp
from routes.tenders import tenders_bp
from routes.vault import vault_bp
from seed import seed_database


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    os.makedirs(app.config["ANALYSIS_UPLOAD_DIR"], exist_ok=True)
    os.makedirs(app.config["VAULT_UPLOAD_DIR"], exist_ok=True)

    db.init_app(app)
    JWTManager(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(tenders_bp)
    app.register_blueprint(analysis_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(assistant_bp)
    app.register_blueprint(vault_bp)
    app.register_blueprint(subscription_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "service": "TenderAI API",
                "tagline": "Discover. Analyse. Qualify. Win.",
            }
        )

    @app.errorhandler(413)
    def file_too_large(_err):
        return (
            jsonify(
                {
                    "error": f"Uploaded file exceeds maximum allowed size ({app.config['MAX_UPLOAD_MB']} MB)."
                }
            ),
            413,
        )

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Requested API endpoint was not found."}), 404

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "An unexpected server error occurred."}), 500

    with app.app_context():
        db.create_all()
        seed_database()

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=not Config.IS_PROD)
