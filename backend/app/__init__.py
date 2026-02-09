# ============================================
# backend/app/__init__.py
# ============================================
# Ce fichier initialise l'application Flask
# et configure la base de données

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
import os
from dotenv import load_dotenv
from app.config import config

# Charger les variables d'environnement depuis .env
load_dotenv()

# Créer l'objet SQLAlchemy (gestion de la BD)
db = SQLAlchemy()

# Créer l'objet JWT
jwt = JWTManager()

def create_app(config_name='development'):
    """
    Factory function pour créer l'application Flask
    Cela permet de créer plusieurs instances de l'app si besoin
    """
    
    # Créer l'instance Flask
    app = Flask(__name__)
    
    # Charger la configuration
    app.config.from_object(config[config_name])
    
    # Initialiser SQLAlchemy avec l'app
    db.init_app(app)
    
    # Initialiser JWT
    jwt.init_app(app)
    
    # Activer CORS (pour que le frontend puisse appeler le backend)
    CORS(app, resources={
        r"/api/*": {
            "origins": app.config['CORS_ORIGINS'],
            "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True
        }
    })
    

    # Importer les modèles (IMPORTANT : doit être après db.init_app)
    from app.models import User, Course, Grade, Claim, ClaimNote
    
    # Enregistrer les blueprints (=groupes de routes)
    from app.auth.routes import auth_bp
    from app.claims.routes import claims_bp
    from app.users.routes import users_bp
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(claims_bp)
    app.register_blueprint(users_bp)
    
    # Route de métriques Prometheus
    @app.route('/metrics', methods=['GET'])
    def metrics():
        """Exporte les métriques Prometheus au format text"""
        return generate_latest(), 200, {'Content-Type': CONTENT_TYPE_LATEST}
    
    # Route de santé
    @app.route('/api/health', methods=['GET'])
    def health():
        return {'status': 'ok', 'message': 'Backend is running'}, 200
    
    return app