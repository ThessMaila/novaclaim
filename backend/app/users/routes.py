"""
============================================
backend/app/users/routes.py
============================================
Routes pour gérer les utilisateurs
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request, get_jwt
from werkzeug.security import generate_password_hash
from app import db
from app.models import User
from app.utils.decorators import token_required, role_required

users_bp = Blueprint('users', __name__, url_prefix='/api/users')


# ============================================
# SCOLARITE: Créer un compte étudiant
# ============================================
@users_bp.route('/create-student', methods=['POST'])
@token_required
@role_required('SCOLARITE')
def create_student():
    """
    Scolarité: Créer un nouveau compte étudiant
    
    Corps:
    {
        "ine": "N00000000001",
        "first_name": "Jean",
        "last_name": "Dupont",
        "email": "jean.dupont@exemple.com",
        "password": "motdepasse123"
    }
    """
    try:
        data = request.get_json()
        
        if not all([data.get('ine'), data.get('first_name'), data.get('last_name'), 
                    data.get('email'), data.get('password')]):
            return jsonify({'message': 'Tous les champs sont obligatoires'}), 400
        
        # Vérifier unicité de l'INE
        if User.query.filter_by(ine=data['ine'].upper()).first():
            return jsonify({'message': 'Cet INE existe déjà'}), 400
        
        # Vérifier unicité de l'email
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'message': 'Cet email existe déjà'}), 400
        
        # Créer l'utilisateur
        user = User(
            ine=data['ine'].upper(),
            first_name=data['first_name'],
            last_name=data['last_name'],
            email=data['email'],
            password_hash=generate_password_hash(data['password']),
            role='STUDENT'
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Compte étudiant créé avec succès',
            'student': {
                'id': user.id,
                'ine': user.ine,
                'name': f"{user.first_name} {user.last_name}",
                'email': user.email
            }
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# SCOLARITE: Lister tous les étudiants
# ============================================
@users_bp.route('/students', methods=['GET'])
@token_required
@role_required('SCOLARITE')
def get_students():
    """Scolarité: Récupérer la liste de tous les étudiants"""
    try:
        students = User.query.filter_by(role='STUDENT').order_by(User.created_at.desc()).all()
        
        students_data = [{
            'id': s.id,
            'ine': s.ine,
            'first_name': s.first_name,
            'last_name': s.last_name,
            'email': s.email,
            'is_active': s.is_active,
            'created_at': s.created_at.isoformat()
        } for s in students]
        
        return jsonify({'students': students_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# DA: Lister tous les enseignants
# ============================================
@users_bp.route('/teachers', methods=['GET'])
@token_required
@role_required('DA')
def get_teachers():
    """DA: Récupérer la liste de tous les enseignants pour assignation"""
    try:
        teachers = User.query.filter_by(role='TEACHER').order_by(User.first_name).all()
        
        teachers_data = [{
            'id': t.id,
            'first_name': t.first_name,
            'last_name': t.last_name,
            'email': t.email,
            'is_active': t.is_active,
            'created_at': t.created_at.isoformat()
        } for t in teachers]
        
        return jsonify({'teachers': teachers_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# TOUS: Récupérer le profil courant
# ============================================
@users_bp.route('/me', methods=['GET'])
@token_required
def get_current_user():
    """Récupérer les infos de l'utilisateur connecté"""
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Utilisateur non trouvé'}), 404
        
        return jsonify({
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'email': user.email,
            'ine': user.ine,
            'role': user.role,
            'is_active': user.is_active,
            'created_at': user.created_at.isoformat()
        }), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500

# ============================================
# SCOLARITE: Modifier un étudiant
# ============================================
@users_bp.route('/<int:user_id>', methods=['PATCH'])
@token_required
@role_required('SCOLARITE')
def update_user(user_id):
    """
    Scolarité: Modifier les infos d'un étudiant
    
    Corps:
    {
        "first_name": "Jean",
        "last_name": "Dupont",
        "email": "jean.dupont@exemple.com",
        "password": "newpassword123" (optionnel)
    }
    """
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'message': 'Utilisateur non trouvé'}), 404
        
        # Seule la scolarité peut modifier les étudiants
        if user.role != 'STUDENT':
            return jsonify({'message': 'Seuls les étudiants peuvent être modifiés'}), 403
        
        data = request.get_json()
        
        # Mettre à jour les champs
        if 'first_name' in data:
            user.first_name = data['first_name']
        if 'last_name' in data:
            user.last_name = data['last_name']
        if 'email' in data:
            # Vérifier que le nouvel email n'existe pas
            existing = User.query.filter_by(email=data['email']).first()
            if existing and existing.id != user_id:
                return jsonify({'message': 'Cet email existe déjà'}), 400
            user.email = data['email']
        if 'password' in data and data['password']:
            user.password_hash = generate_password_hash(data['password'])
        
        db.session.commit()
        
        return jsonify({
            'message': 'Étudiant modifié avec succès',
            'student': {
                'id': user.id,
                'ine': user.ine,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'email': user.email
            }
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# SCOLARITE: Supprimer un étudiant
# ============================================
@users_bp.route('/<int:user_id>', methods=['DELETE'])
@token_required
@role_required('SCOLARITE')
def delete_user(user_id):
    """
    Scolarité: Supprimer le compte d'un étudiant
    """
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'message': 'Utilisateur non trouvé'}), 404
        
        # Seule la scolarité peut supprimer les étudiants
        if user.role != 'STUDENT':
            return jsonify({'message': 'Seuls les étudiants peuvent être supprimés'}), 403
        
        # Supprimer les dépendances
        # Supprimer les réclamations de l'étudiant
        from app.models import Claim
        Claim.query.filter_by(student_id=user_id).delete()
        
        # Supprimer l'utilisateur
        db.session.delete(user)
        db.session.commit()
        
        return jsonify({'message': 'Étudiant supprimé avec succès'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500