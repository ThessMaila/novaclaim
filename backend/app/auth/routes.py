# ============================================
# backend/app/auth/routes.py
# ============================================
# Routes pour l'authentification
# - Scolarité crée les comptes STUDENT (avec INE)
# - Autres rôles s'enregistrent eux-mêmes
# - Login flexible: INE (étudiant) ou Email (autres)

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, verify_jwt_in_request, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from app import db
from app.models import User
import string
import random

# Créer le blueprint pour l'authentification
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

# ============================================
# FONCTION UTILITAIRE : Générer INE unique
# ============================================
def generate_ine():
    """Génère un INE unique format: N + 12 chiffres (ex: N000000000001)"""
    while True:
        ine = 'N' + ''.join(random.choices(string.digits, k=12))
        if not User.query.filter_by(ine=ine).first():
            return ine

def generate_temp_password():
    """Génère un mot de passe temporaire"""
    return ''.join(random.choices(string.ascii_letters + string.digits, k=8))

# ============================================
# ROUTE : CREATE-STUDENT (Scolarité crée un étudiant)
# ============================================
@auth_bp.route('/create-student', methods=['POST'])
def create_student():
    """
    Créer un nouvel étudiant (Scolarité seulement)
    
    En-tête :
    Authorization: Bearer <scolarite_token>
    
    Corps de la requête :
    {
      "first_name": "Jessica",
      "last_name": "Dupont"
    }
    
    Réponse :
    {
      "message": "Etudiant créé avec succès",
      "ine": "N000000000001",
      "password": "aBc123De",
      "first_name": "Jessica",
      "last_name": "Dupont"
    }
    """
    
    from app.utils.decorators import token_required, role_required
    
    try:
        # Vérifier que l'utilisateur est authentifié et Scolarité
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        current_user = User.query.get(int(user_id))
        
        if not current_user or current_user.role != 'SCOLARITE':
            return jsonify({'message': 'Acces refusé. Seulement la Scolarité peut créer des étudiants'}), 403
        
        data = request.get_json()
        
        # Valider les champs
        if not data or not data.get('first_name') or not data.get('last_name'):
            return jsonify({'message': 'first_name et last_name requis'}), 400
        
        # Générer INE et mot de passe temporaire
        ine = generate_ine()
        temp_password = generate_temp_password()
        
        # Créer l'étudiant
        student = User(
            first_name=data['first_name'],
            last_name=data['last_name'],
            ine=ine,
            email=None,  # Les étudiants n'ont pas d'email
            password_hash=generate_password_hash(temp_password),
            role='STUDENT',
            is_active=True
        )
        
        db.session.add(student)
        db.session.commit()
        
        return jsonify({
            'message': 'Etudiant créé avec succès',
            'student_id': student.id,
            'ine': ine,
            'password': temp_password,
            'first_name': student.first_name,
            'last_name': student.last_name
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500

# ============================================
# ROUTE : REGISTER (Enregistrement des autres rôles)
# ============================================
@auth_bp.route('/register', methods=['POST'])
def register():
    """
    Enregistrer un nouvel utilisateur (TEACHER, SCOLARITE, DA seulement)
    Les STUDENT sont créés par la Scolarité via /create-student
    
    Corps de la requête :
    {
      "first_name": "Marie",
      "last_name": "Martin",
      "email": "marie.martin@univ.fr",
      "password": "secure_password123",
      "role": "TEACHER"  # TEACHER, SCOLARITE, DA (PAS STUDENT!)
    }
    """
    
    try:
        data = request.get_json()
        
        # Valider les champs obligatoires
        if not data or not all(k in data for k in ['first_name', 'last_name', 'email', 'password', 'role']):
            return jsonify({'message': 'Données incomplètes'}), 400
        
        # Interdire l'enregistrement d'étudiants
        if data.get('role') == 'STUDENT':
            return jsonify({'message': 'Les étudiants doivent être créés par la Scolarité via /create-student'}), 400
        
        # Vérifier que le rôle est valide
        if data.get('role') not in ['TEACHER', 'SCOLARITE', 'DA']:
            return jsonify({'message': 'Rôle invalide. Acceptés: TEACHER, SCOLARITE, DA'}), 400
        
        # Vérifier si l'email existe déjà
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'message': 'Cet email est déjà utilisé'}), 409
        
        # Créer l'utilisateur
        user = User(
            first_name=data['first_name'],
            last_name=data['last_name'],
            email=data['email'],
            ine=None,  # Seulement pour les étudiants
            password_hash=generate_password_hash(data['password']),
            role=data['role'],
            is_active=True
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur créé avec succès',
            'user_id': user.id,
            'email': user.email,
            'role': user.role
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500

# ============================================
# ROUTE : LOGIN (Connexion flexible)
# ============================================
@auth_bp.route('/login', methods=['POST'])
def login():
    """
    Connecter un utilisateur (flexible)
    
    Pour un ÉTUDIANT (INE) :
    {
      "ine": "N000000000001",
      "password": "aBc123De"
    }
    
    Pour les autres (Email) :
    {
      "email": "marie.martin@univ.fr",
      "password": "secure_password123"
    }
    
    Réponse :
    {
      "access_token": "eyJ0eXAiOiJKV1QiLjI...",
      "refresh_token": "...",
      "user": {
        "id": 1,
        "ine": "N000000000001" (si étudiant),
        "email": "marie@univ.fr" (si pas étudiant),
        "role": "STUDENT",
        "first_name": "Jessica"
      }
    }
    """
    
    try:
        data = request.get_json()
        
        if not data or not data.get('password'):
            return jsonify({'message': 'Mot de passe manquant'}), 400
        
        user = None
        
        # Si INE fourni → recherche étudiant
        if data.get('ine'):
            user = User.query.filter_by(ine=data['ine']).first()
            if not user:
                return jsonify({'message': 'INE ou mot de passe incorrect'}), 401
        
        # Si Email fourni → recherche par email
        elif data.get('email'):
            user = User.query.filter_by(email=data['email']).first()
            if not user:
                return jsonify({'message': 'Email ou mot de passe incorrect'}), 401
        
        # Ni INE ni Email
        else:
            return jsonify({'message': 'INE ou Email requis'}), 400
        
        # Vérifier le mot de passe
        if not check_password_hash(user.password_hash, data['password']):
            return jsonify({'message': 'Identifiant ou mot de passe incorrect'}), 401
        
        # Vérifier que l'utilisateur est actif
        if not user.is_active:
            return jsonify({'message': 'Utilisateur inactif'}), 403
        
        # Créer les tokens JWT
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'role': user.role, 'email': user.email or user.ine}
        )
        refresh_token = create_refresh_token(identity=str(user.id))
        
        # Préparer les données utilisateur de réponse
        user_data = {
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': user.role
        }
        
        # Ajouter INE si étudiant, Email sinon
        if user.role == 'STUDENT':
            user_data['ine'] = user.ine
        else:
            user_data['email'] = user.email
        
        return jsonify({
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': user_data
        }), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500

# ============================================
# ROUTE : ME (Infos de l'utilisateur courant)
# ============================================
@auth_bp.route('/me', methods=['GET'])
def get_current_user():
    """
    Récupérer les infos de l'utilisateur connecté
    
    En-tête :
    Authorization: Bearer <access_token>
    """
    
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Utilisateur non trouvé'}), 404
        
        user_data = {
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': user.role
        }
        
        # Ajouter INE si étudiant, Email sinon
        if user.role == 'STUDENT':
            user_data['ine'] = user.ine
        else:
            user_data['email'] = user.email
        
        return jsonify(user_data), 200
    
    except Exception as e:
        return jsonify({'message': 'Token invalide'}), 401
