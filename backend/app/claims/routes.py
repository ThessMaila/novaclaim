"""
============================================
backend/app/claims/routes.py (NEW VERSION)
============================================
Routes pour gérer le workflow complet des réclamations

Workflow:
1. Étudiant soumet → SUBMITTED
2. Scolarité vérifie → REVIEWING ou REJECTED
3. DA assigne à enseignant → TEACHER_REVIEW
4. Enseignant traite → DA_REVIEW ou REJECTED
5. DA décide → APPROVED ou REJECTED
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request, get_jwt
from app import db
from app.models import Claim, ClaimNote, User, Course
from app.utils.decorators import token_required, role_required
from app.services.email_service import EmailService
from datetime import datetime

claims_bp = Blueprint('claims', __name__, url_prefix='/api/claims')

# ============================================
# 1. ÉTUDIANT: Créer une réclamation
# ============================================
@claims_bp.route('', methods=['POST'])
@token_required
@role_required('STUDENT')
def create_claim():
    """
    Créer une nouvelle réclamation
    
    Corps:
    {
        "subject": "Contestation de note",
        "description": "Je conteste ma note en MAT101...",
        "courseCode": "MAT101",
        "courseName": "Mathématiques I",
        "currentGrade": 12,
        "expectedGrade": 16,
        "context": "Contexte supplémentaire..."
    }
    """
    try:
        # Accept form-data to allow file upload
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)

        # support both JSON and form-data
        if request.content_type and request.content_type.startswith('multipart/form-data'):
            form = request.form
            subject = form.get('subject')
            description = form.get('description')
            course_code = form.get('courseCode')
            course_name = form.get('courseName')
            current_grade = form.get('currentGrade')
            expected_grade = form.get('expectedGrade')
            filiere = form.get('filiere')
            study_level = form.get('study_level')
            module_teacher = form.get('module_teacher')
            context = form.get('context')
        else:
            data = request.get_json() or {}
            subject = data.get('subject')
            description = data.get('description')
            course_code = data.get('courseCode')
            course_name = data.get('courseName')
            current_grade = data.get('currentGrade')
            expected_grade = data.get('expectedGrade')
            filiere = data.get('filiere')
            study_level = data.get('study_level')
            module_teacher = data.get('module_teacher')
            context = data.get('context')

        if not subject or not description:
            return jsonify({'message': 'Sujet et description obligatoires'}), 400

        # Handle file upload (optional)
        attachment = None
        attachment_filename = None
        attachment_path = None
        attachment_mimetype = None
        if 'attachment' in request.files:
            attachment = request.files['attachment']
            if attachment and attachment.filename:
                # ensure uploads dir exists
                import os
                upload_dir = os.path.join(os.getcwd(), 'uploads')
                os.makedirs(upload_dir, exist_ok=True)
                safe_name = f"claim_{int(datetime.utcnow().timestamp())}_{attachment.filename}"
                file_path = os.path.join(upload_dir, safe_name)
                attachment.save(file_path)
                attachment_filename = attachment.filename
                attachment_path = file_path
                attachment_mimetype = attachment.mimetype

        # Create claim
        claim = Claim(
            student_id=user_id,
            student_ine=user.ine,
            subject=subject,
            description=description,
            context=context,
            course_code=course_code,
            course_name=course_name,
            current_grade=float(current_grade) if current_grade not in (None, '') else None,
            expected_grade=float(expected_grade) if expected_grade not in (None, '') else None,
            filiere=filiere,
            study_level=study_level,
            module_teacher=module_teacher,
            attachment_filename=attachment_filename,
            attachment_path=attachment_path,
            attachment_mimetype=attachment_mimetype,
            status='SUBMITTED',
            submitted_at=datetime.utcnow()
        )

        db.session.add(claim)
        db.session.commit()
        
        # Envoyer email de notification
        EmailService.notify_claim_submitted(claim)
        
        return jsonify({
            'message': 'Réclamation créée avec succès',
            'claim': {
                'id': claim.id,
                'subject': claim.subject,
                'status': claim.status,
                'created_at': claim.created_at.isoformat()
            }
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 2. ÉTUDIANT: Lister mes réclamations
# ============================================
@claims_bp.route('/my-claims', methods=['GET'])
@token_required
@role_required('STUDENT')
def get_my_claims():
    """Récupérer toutes mes réclamations"""
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        
        claims = Claim.query.filter_by(student_id=user_id).order_by(Claim.created_at.desc()).all()
        
        claims_data = [{
            'id': c.id,
            'subject': c.subject,
            'description': c.description,
            'course_code': c.course_code,
            'course_name': c.course_name,
            'current_grade': c.current_grade,
            'expected_grade': c.expected_grade,
            'status': c.status,
            'created_at': c.created_at.isoformat(),
            'student_ine': c.student_ine,
            'filiere': c.filiere,
            'study_level': c.study_level,
            'attachment_filename': c.attachment_filename
        } for c in claims]
        
        return jsonify({'claims': claims_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 3. TOUS LES RÔLES: Lister par statut
# ============================================
@claims_bp.route('', methods=['GET'])
@token_required
def get_claims():
    """
    Lister les réclamations filtrées par statut
    Query: ?status=SUBMITTED&status=REVIEWING
    """
    try:
        verify_jwt_in_request()
        user = User.query.get(int(get_jwt_identity()))
        status_filter = request.args.getlist('status')
        
        if status_filter:
            claims = Claim.query.filter(Claim.status.in_(status_filter))
        else:
            claims = Claim.query
        
        # Filtrer selon le rôle
        if user.role == 'STUDENT':
            claims = claims.filter_by(student_id=user.id)
        elif user.role == 'TEACHER':
            claims = claims.filter_by(teacher_id=user.id)
        # SCOLARITE et DA voient tout (s'il y a un filtre)
        
        claims = claims.order_by(Claim.created_at.desc()).all()
        
        claims_data = [{
            'id': c.id,
            'subject': c.subject,
            'description': c.description,
            'course_code': c.course_code,
            'course_name': c.course_name,
            'current_grade': c.current_grade,
            'expected_grade': c.expected_grade,
            'student_ine': c.student_ine,
            'status': c.status,
            'created_at': c.created_at.isoformat()
        } for c in claims]
        
        return jsonify({'claims': claims_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 4. TOUS LES RÔLES: Mettre à jour une réclamation
# ============================================
@claims_bp.route('/<int:claim_id>', methods=['PATCH'])
@token_required
def update_claim(claim_id):
    """
    Mettre à jour le statut et les commentaires d'une réclamation
    
    Corps:
    {
        "status": "REVIEWING" | "TEACHER_REVIEW" | "DA_REVIEW" | "APPROVED" | "REJECTED",
        "scolarite_comment": "...",
        "teacher_comment": "...",
        "da_comment": "...",
        "da_final_comment": "...",
        "corrected_grade": 16,
        "teacher_id": 3
    }
    """
    try:
        verify_jwt_in_request()
        user = User.query.get(int(get_jwt_identity()))
        claim = Claim.query.get(claim_id)
        
        if not claim:
            return jsonify({'message': 'Réclamation non trouvée'}), 404
        
        data = request.get_json()
        new_status = data.get('status')
        
        # Vérifier les droits selon le statut
        if new_status == 'REVIEWING':
            # La scolarité marque une réclamation comme recevable, mais le DA
            # peut aussi renvoyer la demande à la scolarité après traitement.
            if user.role == 'SCOLARITE':
                claim.scolarite_reviewed_at = datetime.utcnow()
                claim.scolarite_comment = data.get('scolarite_comment')
            elif user.role == 'DA':
                # DA renvoie la demande à la scolarité avec un commentaire final
                claim.da_reviewed_at = datetime.utcnow()
                claim.da_final_comment = data.get('da_final_comment')
            else:
                return jsonify({'message': 'Non autorisé'}), 403
        
        elif new_status == 'TEACHER_REVIEW':
            if user.role != 'DA':
                return jsonify({'message': 'Non autorisé'}), 403
            claim.teacher_id = data.get('teacher_id')
            claim.teacher_assigned_at = datetime.utcnow()
            claim.da_comment = data.get('da_comment')
        
        elif new_status == 'DA_REVIEW':
            if user.role != 'TEACHER':
                return jsonify({'message': 'Non autorisé'}), 403
            claim.teacher_reviewed_at = datetime.utcnow()
            claim.teacher_comment = data.get('teacher_comment')
            claim.corrected_grade = data.get('corrected_grade')
        
        elif new_status in ['APPROVED', 'REJECTED']:
            # Allow either the DA or the assigned teacher to finalize the claim
            if user.role not in ['DA', 'TEACHER']:
                return jsonify({'message': 'Non autorisé'}), 403
            # If teacher finalizes, record teacher's review info
            if user.role == 'TEACHER':
                claim.teacher_reviewed_at = datetime.utcnow()
                claim.teacher_comment = data.get('teacher_comment') or data.get('da_final_comment')
                claim.corrected_grade = data.get('corrected_grade') or claim.corrected_grade
            else:
                claim.da_reviewed_at = datetime.utcnow()
                claim.da_final_comment = data.get('da_final_comment')
            claim.finalized_at = datetime.utcnow()
        
        # Mettre à jour le statut
        if new_status:
            claim.status = new_status
        
        claim.updated_at = datetime.utcnow()
        db.session.commit()
        
        # Envoyer les notifications par email selon la transition de statut
        if new_status == 'REVIEWING':
            # Si la Scolarité a vérifié, on envoie son commentaire, sinon
            # si le DA renvoie la demande on transmet son commentaire.
            comment_for_scolarite = claim.scolarite_comment or claim.da_final_comment or ''
            EmailService.notify_claim_reviewed_scolarite(claim, comment_for_scolarite)
        elif new_status == 'TEACHER_REVIEW':
            EmailService.notify_claim_assigned_teacher(claim)
        elif new_status == 'DA_REVIEW':
            EmailService.notify_claim_reviewed_teacher(claim, claim.teacher_comment)
        elif new_status in ['APPROVED', 'REJECTED']:
            # Use teacher comment if present, otherwise DA final comment
            final_comment = claim.teacher_comment or claim.da_final_comment or ''
            EmailService.notify_claim_finalized(claim, final_comment)
        
        return jsonify({
            'message': 'Mise à jour effectuée',
            'claim': {
                'id': claim.id,
                'status': claim.status,
                'updated_at': claim.updated_at.isoformat()
            }
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 5. ENSEIGNANT: Lister ses réclamations assignées
# ============================================
@claims_bp.route('/teacher', methods=['GET'])
@token_required
@role_required('TEACHER')
def get_teacher_claims():
    """
    Lister les réclamations assignées à cet enseignant
    Query: ?status=TEACHER_REVIEW
    """
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        status_filter = request.args.getlist('status')
        
        if status_filter:
            claims = Claim.query.filter_by(teacher_id=user_id).filter(Claim.status.in_(status_filter))
        else:
            claims = Claim.query.filter_by(teacher_id=user_id).filter(Claim.status == 'TEACHER_REVIEW')
        
        claims = claims.order_by(Claim.created_at.desc()).all()
        
        claims_data = [{
            'id': c.id,
            'subject': c.subject,
            'description': c.description,
            'course_code': c.course_code,
            'course_name': c.course_name,
            'current_grade': c.current_grade,
            'expected_grade': c.expected_grade,
            'student_ine': c.student_ine,
            'status': c.status,
            'context': c.context,
            'created_at': c.created_at.isoformat()
        } for c in claims]
        
        return jsonify({'claims': claims_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 6. DA: Lister TOUTES les réclamations
# ============================================
@claims_bp.route('/all', methods=['GET'])
@token_required
@role_required('DA')
def get_all_claims():
    """Lister TOUTES les réclamations (avec infos pour assignation et suivi)"""
    try:
        claims = Claim.query.order_by(Claim.created_at.desc()).all()
        
        claims_data = []
        for c in claims:
            teacher_name = None
            if c.teacher_id and c.teacher:
                teacher_name = f"{c.teacher.first_name} {c.teacher.last_name}"
            claims_data.append({
                'id': c.id,
                'subject': c.subject,
                'description': c.description,
                'course_code': c.course_code,
                'course_name': c.course_name,
                'current_grade': c.current_grade,
                'expected_grade': c.expected_grade,
                'corrected_grade': c.corrected_grade,
                'student_ine': c.student_ine,
                'status': c.status,
                'teacher_id': c.teacher_id,
                'teacher_name': teacher_name,
                'filiere': c.filiere,
                'study_level': c.study_level,
                'module_teacher': c.module_teacher,
                'scolarite_comment': c.scolarite_comment,
                'teacher_comment': c.teacher_comment,
                'da_comment': c.da_comment,
                'da_final_comment': c.da_final_comment,
                'attachment_filename': c.attachment_filename,
                'corrected_attachment_filename': c.corrected_attachment_filename,
                'created_at': c.created_at.isoformat()
            })
        
        return jsonify({'claims': claims_data}), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# 7. Détail complet d'une réclamation
# ============================================
@claims_bp.route('/<int:claim_id>', methods=['GET'])
@token_required
def get_claim_detail(claim_id):
    """Récupérer le détail complet d'une réclamation"""
    try:
        claim = Claim.query.get(claim_id)
        if not claim:
            return jsonify({'message': 'Réclamation non trouvée'}), 404
        
        return jsonify({
            'id': claim.id,
            'subject': claim.subject,
            'description': claim.description,
            'context': claim.context,
            'course_code': claim.course_code,
            'course_name': claim.course_name,
            'current_grade': claim.current_grade,
            'expected_grade': claim.expected_grade,
            'corrected_grade': claim.corrected_grade,
            'student_ine': claim.student_ine,
            'status': claim.status,
            'scolarite_comment': claim.scolarite_comment,
            'teacher_comment': claim.teacher_comment,
            'da_comment': claim.da_comment,
            'da_final_comment': claim.da_final_comment,
            'created_at': claim.created_at.isoformat(),
            'submitted_at': claim.submitted_at.isoformat() if claim.submitted_at else None,
            'scolarite_reviewed_at': claim.scolarite_reviewed_at.isoformat() if claim.scolarite_reviewed_at else None,
            'teacher_assigned_at': claim.teacher_assigned_at.isoformat() if claim.teacher_assigned_at else None,
            'teacher_reviewed_at': claim.teacher_reviewed_at.isoformat() if claim.teacher_reviewed_at else None,
            'da_reviewed_at': claim.da_reviewed_at.isoformat() if claim.da_reviewed_at else None,
            'finalized_at': claim.finalized_at.isoformat() if claim.finalized_at else None
        }), 200
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500

# ============================================
# TOUS: Télécharger une pièce jointe
# ============================================
@claims_bp.route('/<int:claim_id>/attachment', methods=['GET'])
@token_required
def get_claim_attachment(claim_id):
    """
    Télécharger la pièce jointe d'une réclamation
    
    GET /api/claims/<claim_id>/attachment
    """
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        claim = Claim.query.get(claim_id)
        if not claim:
            return jsonify({'message': 'Réclamation introuvable'}), 404
        
        # Vérifier les permissions
        # L'étudiant peut télécharger sa propre pièce
        # Les autres rôles (DA, Scolarité, Professeur) peuvent aussi
        if user.role == 'STUDENT' and claim.student_id != user_id:
            return jsonify({'message': 'Accès non autorisé'}), 403
        
        if not claim.attachment_path or not claim.attachment_filename:
            return jsonify({'message': 'Aucune pièce jointe trouvée'}), 404
        
        # Vérifier que le fichier existe
        import os
        if not os.path.exists(claim.attachment_path):
            return jsonify({'message': 'Le fichier n\'existe plus'}), 404
        
        # Retourner le fichier
        from flask import send_file
        return send_file(
            claim.attachment_path,
            as_attachment=True,
            download_name=claim.attachment_filename,
            mimetype=claim.attachment_mimetype or 'application/octet-stream'
        )
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# TEACHER: Charger la copie corrigée
# ============================================
@claims_bp.route('/<int:claim_id>/corrected-attachment', methods=['POST'])
@token_required
@role_required('TEACHER')
def upload_corrected_attachment(claim_id):
    """
    Charger la copie corrigée (pour l'enseignant)
    
    POST /api/claims/<claim_id>/corrected-attachment
    """
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        claim = Claim.query.get(claim_id)
        if not claim:
            return jsonify({'message': 'Réclamation introuvable'}), 404
        
        # Vérifier que c'est bien l'enseignant assigné à cette réclamation
        if claim.teacher_id != user_id:
            return jsonify({'message': 'Vous n\'êtes pas l\'enseignant assigné à cette réclamation'}), 403
        
        # Vérifier que la réclamation est au stade du traitement (TEACHER_REVIEW ou APPROVED)
        if claim.status not in ['TEACHER_REVIEW', 'APPROVED']:
            return jsonify({'message': f'La réclamation n\'est pas au stade de traitement (status: {claim.status})'}), 400
        
        # Vérifier que un fichier a été envoyé
        if 'file' not in request.files:
            return jsonify({'message': 'Aucun fichier n\'a été envoyé'}), 400
        
        corrected_file = request.files['file']
        if not corrected_file or not corrected_file.filename:
            return jsonify({'message': 'Le fichier est vide'}), 400
        
        try:
            import os
            from werkzeug.utils import secure_filename
            
            # Créer le répertoire uploads s'il n'existe pas
            uploads_dir = os.path.join(os.path.dirname(__file__), '..', 'uploads')
            if not os.path.exists(uploads_dir):
                os.makedirs(uploads_dir)
            
            # Générer un nom sûr avec timestamp
            safe_name = f"corrected_claim_{claim_id}_{int(datetime.utcnow().timestamp())}_{secure_filename(corrected_file.filename)}"
            file_path = os.path.join(uploads_dir, safe_name)
            
            # Sauvegarder le fichier
            corrected_file.save(file_path)
            
            # Mettre à jour la réclamation avec les infos du fichier corrigé
            claim.corrected_attachment_filename = corrected_file.filename
            claim.corrected_attachment_path = file_path
            claim.corrected_attachment_mimetype = corrected_file.mimetype or 'application/octet-stream'
            
            db.session.commit()
            
            return jsonify({
                'message': 'Copie corrigée chargée avec succès',
                'claim_id': claim.id,
                'filename': corrected_file.filename
            }), 201
        
        except Exception as e:
            return jsonify({'message': f'Erreur lors de l\'enregistrement du fichier: {str(e)}'}), 500
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500


# ============================================
# TOUS: Télécharger la copie corrigée
# ============================================
@claims_bp.route('/<int:claim_id>/corrected-attachment', methods=['GET'])
@token_required
def get_corrected_attachment(claim_id):
    """
    Télécharger la copie corrigée d'une réclamation
    
    GET /api/claims/<claim_id>/corrected-attachment
    """
    try:
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        claim = Claim.query.get(claim_id)
        if not claim:
            return jsonify({'message': 'Réclamation introuvable'}), 404
        
        # Vérifier les permissions
        # L'étudiant peut télécharger sa propre copie corrigée
        # Les autres rôles (DA, Scolarité, Professeur) peuvent aussi
        if user.role == 'STUDENT' and claim.student_id != user_id:
            return jsonify({'message': 'Accès non autorisé'}), 403
        
        if not claim.corrected_attachment_path or not claim.corrected_attachment_filename:
            return jsonify({'message': 'Aucune copie corrigée trouvée'}), 404
        
        # Vérifier que le fichier existe
        import os
        if not os.path.exists(claim.corrected_attachment_path):
            return jsonify({'message': 'Le fichier n\'existe plus'}), 404
        
        # Retourner le fichier
        from flask import send_file
        return send_file(
            claim.corrected_attachment_path,
            as_attachment=True,
            download_name=claim.corrected_attachment_filename,
            mimetype=claim.corrected_attachment_mimetype or 'application/octet-stream'
        )
    
    except Exception as e:
        return jsonify({'message': f'Erreur: {str(e)}'}), 500