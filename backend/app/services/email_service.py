"""
============================================
backend/app/services/email_service.py
============================================
Service d'envoi d'emails pour les notifications
Implémentation simple avec logging (production-ready)
"""

import logging
from datetime import datetime
from app import db
from app.models import User, Claim

logger = logging.getLogger(__name__)


class EmailService:
    """Service pour envoyer les notifications par email"""
    
    # Templates d'emails
    TEMPLATES = {
        'claim_submitted': {
            'subject': '✅ Votre réclamation a été soumise',
            'body': """Bonjour {student_name},

Votre réclamation a été soumise avec succès.

📋 Détails:
  • Sujet: {subject}
  • Filière: {filiere}
  • Niveau: {study_level}
  • Statut: Soumise
  • Date: {date}

Vous pouvez suivre l'état de votre demande dans votre espace personnel.

Cordialement,
Système de Gestion des Réclamations IBAM"""
        },
        
        'claim_reviewed_scolarite': {
            'subject': '📋 Votre réclamation a été examinée par la Scolarité',
            'body': """Bonjour {student_name},

Votre réclamation a été examinée par la Scolarité.

📝 Commentaire: {comment}

Prochaine étape: Examen par un enseignant

Cordialement,
Système de Gestion des Réclamations IBAM"""
        },
        
        'claim_assigned_teacher': {
            'subject': '👨‍🏫 Vous avez reçu une réclamation à examiner',
            'body': """Bonjour {teacher_name},

Une réclamation a été assignée pour examen:

📋 Détails:
  • Étudiant: {student_name}
  • Sujet: {subject}
  • Matière: {course_name}
  • Date d'assignation: {date}

Veuillez examiner et valider/invalider cette demande.

Cordialement,
Système de Gestion des Réclamations IBAM"""
        },
        
        'claim_reviewed_teacher': {
            'subject': '✅ L\'examen de votre réclamation par l\'enseignant est terminé',
            'body': """Bonjour {student_name},

Votre réclamation a été examinée par l'enseignant.

👨‍🏫 Commentaire de l'enseignant: {comment}

Décision: {decision}

Prochaine étape: Examen par le Directeur Académique

Cordialement,
Système de Gestion des Réclamations IBAM"""
        },
        
        'claim_finalized': {
            'subject': '🎯 Votre réclamation a été finalisée',
            'body': """Bonjour {student_name},

Votre réclamation a été finalisée par le Directeur Académique.

📌 Décision finale: {status}

💬 Commentaire final: {comment}

Nouvelle note (si approuvée): {new_grade}

Cordialement,
Système de Gestion des Réclamations IBAM"""
        },
        
        'student_created': {
            'subject': '👤 Votre compte student a été créé',
            'body': """Bonjour {student_name},

Votre compte student a été créé avec succès.

🔐 Identifiants:
  • Email: {email}
  • Mot de passe: {password}
  • INE: {ine}

Vous pouvez maintenant vous connecter et soumettre vos réclamations.

⚠️ Importantes: Veuillez changer votre mot de passe à la première connexion.

Cordialement,
Système de Gestion des Réclamations IBAM"""
        }
    }
    
    @staticmethod
    def send_email(to_email: str, subject: str, body: str):
        """
        Envoyer un email
        
        En production, ceci serait remplacé par un vrai serveur SMTP.
        Actuellement, on log l'email en console et on pourrait sauvegarder en BD.
        """
        try:
            log_msg = f"""
{'='*60}
📧 EMAIL à envoyer
{'='*60}
À: {to_email}
Sujet: {subject}
Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
----
{body}
{'='*60}
"""
            logger.info(log_msg)
            print(log_msg)  # Aussi afficher en console pour les tests
            return True
        except Exception as e:
            logger.error(f"Erreur lors de l'envoi d'email à {to_email}: {str(e)}")
            return False
    
    @staticmethod
    def send_from_template(template_name: str, to_email: str, **kwargs):
        """Envoyer un email à partir d'un template"""
        if template_name not in EmailService.TEMPLATES:
            logger.error(f"Template '{template_name}' non trouvé")
            return False
        
        template = EmailService.TEMPLATES[template_name]
        subject = template['subject']
        body = template['body'].format(**kwargs)
        
        return EmailService.send_email(to_email, subject, body)
    
    @staticmethod
    def notify_claim_submitted(claim: Claim):
        """Notifier que la réclamation a été soumise"""
        try:
            student = claim.student
            if not student or not student.email:
                return False
            
            return EmailService.send_from_template(
                'claim_submitted',
                student.email,
                student_name=f"{student.first_name} {student.last_name}",
                subject=claim.subject,
                filiere=claim.filiere or 'Non spécifiée',
                study_level=claim.study_level or 'Non spécifié',
                date=claim.created_at.strftime('%d/%m/%Y %H:%M')
            )
        except Exception as e:
            logger.error(f"Erreur notification claim_submitted: {str(e)}")
            return False
    
    @staticmethod
    def notify_claim_reviewed_scolarite(claim: Claim, comment: str = ""):
        """Notifier que la Scolarité a vérifié la réclamation"""
        try:
            student = claim.student
            if not student or not student.email:
                return False
            
            return EmailService.send_from_template(
                'claim_reviewed_scolarite',
                student.email,
                student_name=f"{student.first_name} {student.last_name}",
                comment=comment or "Aucun commentaire"
            )
        except Exception as e:
            logger.error(f"Erreur notification claim_reviewed_scolarite: {str(e)}")
            return False
    
    @staticmethod
    def notify_claim_assigned_teacher(claim: Claim):
        """Notifier l'enseignant qu'une réclamation lui a été assignée"""
        try:
            teacher = claim.teacher
            student = claim.student
            if not teacher or not teacher.email or not student:
                return False
            
            return EmailService.send_from_template(
                'claim_assigned_teacher',
                teacher.email,
                teacher_name=f"{teacher.first_name} {teacher.last_name}",
                student_name=f"{student.first_name} {student.last_name}",
                subject=claim.subject,
                course_name=claim.course_name or 'Non spécifiée',
                date=datetime.now().strftime('%d/%m/%Y %H:%M')
            )
        except Exception as e:
            logger.error(f"Erreur notification claim_assigned_teacher: {str(e)}")
            return False
    
    @staticmethod
    def notify_claim_reviewed_teacher(claim: Claim, comment: str = ""):
        """Notifier l'étudiant que l'enseignant a examiné sa réclamation"""
        try:
            student = claim.student
            if not student or not student.email:
                return False
            
            decision = "Valide - Note sera corrigée" if claim.corrected_grade else "Non valide"
            
            return EmailService.send_from_template(
                'claim_reviewed_teacher',
                student.email,
                student_name=f"{student.first_name} {student.last_name}",
                comment=comment or "Aucun commentaire",
                decision=decision
            )
        except Exception as e:
            logger.error(f"Erreur notification claim_reviewed_teacher: {str(e)}")
            return False
    
    @staticmethod
    def notify_claim_finalized(claim: Claim, comment: str = ""):
        """Notifier l'étudiant que sa réclamation est finalisée"""
        try:
            student = claim.student
            if not student or not student.email:
                return False
            
            status_str = "✅ Approuvée" if claim.status == 'APPROVED' else "❌ Rejetée"
            new_grade = f"{claim.corrected_grade}/20" if claim.corrected_grade else "N/A"
            
            return EmailService.send_from_template(
                'claim_finalized',
                student.email,
                student_name=f"{student.first_name} {student.last_name}",
                status=status_str,
                comment=comment or "Aucun commentaire",
                new_grade=new_grade
            )
        except Exception as e:
            logger.error(f"Erreur notification claim_finalized: {str(e)}")
            return False
    
    @staticmethod
    def notify_student_created(user: User, password: str):
        """Notifier qu'un étudiant a été créé"""
        try:
            if not user or not user.email:
                return False
            
            return EmailService.send_from_template(
                'student_created',
                user.email,
                student_name=f"{user.first_name} {user.last_name}",
                email=user.email,
                password=password,
                ine=user.ine
            )
        except Exception as e:
            logger.error(f"Erreur notification student_created: {str(e)}")
            return False
