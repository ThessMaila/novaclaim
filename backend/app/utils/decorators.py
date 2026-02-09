# ============================================
# backend/app/utils/decorators.py
# ============================================
# Décorateurs pour protéger les routes par rôle

from functools import wraps
from flask import request, jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt

def token_required(f):
    """
    Décorateur pour vérifier qu'un JWT valide est fourni
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
        except Exception as e:
            print('JWT VERIFY ERROR:', repr(e))
            return jsonify({'message': 'Token invalide ou expiré'}), 401
        return f(*args, **kwargs)
    return decorated

def role_required(*roles):
    """
    Décorateur pour vérifier que l'utilisateur a un des rôles spécifiés
    
    Usage:
    @role_required('STUDENT', 'DA')
    def my_route():
        pass
    """
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            try:
                verify_jwt_in_request()
                # get_jwt() retourne les claims actuels (nouvelle API de flask_jwt_extended)
                claims = get_jwt()
                user_role = claims.get('role')
                
                if user_role not in roles:
                    return jsonify({
                        'message': f'Accès refusé. Les rôles autorisés sont: {", ".join(roles)}'
                    }), 403
                
            except Exception as e:
                print('JWT ROLE ERROR:', repr(e))
                return jsonify({'message': 'Token invalide'}), 401
            
            return f(*args, **kwargs)
        return decorated
    return decorator

def student_only(f):
    """Vérifier que l'utilisateur est étudiant"""
    return role_required('STUDENT')(f)

def teacher_only(f):
    """Vérifier que l'utilisateur est enseignant"""
    return role_required('TEACHER')(f)

def scolarite_only(f):
    """Vérifier que l'utilisateur est à la scolarité"""
    return role_required('SCOLARITE')(f)

def da_only(f):
    """Vérifier que l'utilisateur est DA"""
    return role_required('DA')(f)

def admin_only(f):
    """Vérifier que l'utilisateur est DA (admin)"""
    return role_required('DA')(f)
