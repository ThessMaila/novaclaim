# ============================================
# backend/app/models.py
# ============================================
# Définition des modèles de données (tables PostgreSQL)

from app import db
from datetime import datetime
from enum import Enum

# ============================================
# ÉNUMÉRATION DES RÔLES
# ============================================
class UserRole(str, Enum):
    """Les 4 rôles possibles dans l'application"""
    STUDENT = "STUDENT"
    SCOLARITE = "SCOLARITE"
    TEACHER = "TEACHER"
    DA = "DA"  # Directeur Académique

# ============================================
# ÉNUMÉRATION DES ÉTATS DE RÉCLAMATION
# ============================================
class ClaimStatus(str, Enum):
    """Les états possibles d'une réclamation - NOUVEAU WORKFLOW"""
    SUBMITTED = "SUBMITTED"           # 1. Soumise par l'étudiant
    REVIEWING = "REVIEWING"           # 2. En vérification par la scolarité
    TEACHER_REVIEW = "TEACHER_REVIEW" # 3. En examen par l'enseignant
    DA_REVIEW = "DA_REVIEW"           # 4. En examen par le DA
    APPROVED = "APPROVED"             # 5. Approuvée
    REJECTED = "REJECTED"             # Rejetée (peut arriver à toute étape)

# ============================================
# MODÈLE : UTILISATEUR (ABSTRAIT)
# ============================================
class User(db.Model):
    """
    Modèle abstrait pour tous les utilisateurs
    Les rôles : Student, Teacher, Scolarite, DA
    """
    __tablename__ = 'users'
    
    # Colonnes
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=True, index=True)  # Nullable pour étudiants
    ine = db.Column(db.String(15), unique=True, nullable=True, index=True)      # INE pour étudiants (ex: N00000000001)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # STUDENT, TEACHER, SCOLARITE, DA
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relation avec les réclamations (si Student)
    claims = db.relationship('Claim', back_populates='student', foreign_keys='Claim.student_id')
    
    # Relation avec les cours (si Teacher)
    courses = db.relationship('Course', back_populates='teacher')
    
    # Relation avec les notes historiques
    claim_notes = db.relationship('ClaimNote', back_populates='actor')
    
    # No polymorphic mapping; roles are stored in the `role` column

# ============================================
# MODÈLE : COURS
# ============================================
class Course(db.Model):
    """Table des cours"""
    __tablename__ = 'courses'
    
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(20), unique=True, nullable=False)  # MAT101, INFO201, etc
    name = db.Column(db.String(200), nullable=False)              # Mathématiques I, Programmation Python
    credits = db.Column(db.Integer, default=3)
    teacher_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relations
    teacher = db.relationship('User', back_populates='courses')
    grades = db.relationship('Grade', back_populates='course')
    claims = db.relationship('Claim', back_populates='course')
    
    def __repr__(self):
        return f'<Course {self.code}: {self.name}>'

# ============================================
# MODÈLE : NOTE (GRADE)
# ============================================
class Grade(db.Model):
    """Table des notes"""
    __tablename__ = 'grades'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False)
    grade = db.Column(db.Float, nullable=False)  # 0-20
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relations
    student = db.relationship('User')
    course = db.relationship('Course', back_populates='grades')
    
    def __repr__(self):
        return f'<Grade student_id={self.student_id} course_id={self.course_id} grade={self.grade}>'

# ============================================
# MODÈLE : RÉCLAMATION (Workflow complet)
# ============================================
class Claim(db.Model):
    """
    Table des réclamations
    Support du workflow académique complet :
    Étudiant → Scolarité → Enseignant → DA → Approuvée/Rejetée
    """
    __tablename__ = 'claims'
    
    id = db.Column(db.Integer, primary_key=True)
    
    # === INFORMATIONS ÉTUDIANT ===
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    student_ine = db.Column(db.String(15), nullable=False)  # Dénormalisation pour traçabilité
    
    # === INFORMATIONS RÉCLAMATION ===
    subject = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    context = db.Column(db.Text)  # Contexte/justification supplémentaire
    
    # === INFORMATIONS COURS ===
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=True)
    course_code = db.Column(db.String(20))  # Dénormalisation
    course_name = db.Column(db.String(200))  # Dénormalisation
    
    # === NOTES ===
    current_grade = db.Column(db.Float)      # Note actuelle
    expected_grade = db.Column(db.Float)     # Note revendiquée par l'étudiant
    corrected_grade = db.Column(db.Float)    # Note corrigée (si approuvée)
    
    # === WORKFLOW STATE ===
    status = db.Column(db.String(50), default='SUBMITTED', nullable=False)
    
    # === ASSIGNATION ENSEIGNANT ===
    teacher_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    # === COMMENTAIRES PAR RÔLE ===
    scolarite_comment = db.Column(db.Text)  # Commentaire de la scolarité
    teacher_comment = db.Column(db.Text)    # Commentaire de l'enseignant
    da_comment = db.Column(db.Text)         # Commentaire du DA (assignation)
    da_final_comment = db.Column(db.Text)   # Décision finale du DA
    
    # === INFORMATIONS SUPPLÉMENTAIRES (IBAM requirements) ===
    filiere = db.Column(db.String(100))     # Filière (CCA, ABF, MG, ADB, MIAGE, ...)
    study_level = db.Column(db.String(10))  # L1,L2,L3,M1,M2, etc
    module_teacher = db.Column(db.String(150))  # Enseignant qui a enseigné le module (nom)

    # === ATTACHMENT (preuve: image/pdf) ===
    attachment_filename = db.Column(db.String(255))
    attachment_path = db.Column(db.String(500))
    attachment_mimetype = db.Column(db.String(100))
    
    # === CORRECTED ATTACHMENT (copie modifiée par l'enseignant) ===
    corrected_attachment_filename = db.Column(db.String(255))
    corrected_attachment_path = db.Column(db.String(500))
    corrected_attachment_mimetype = db.Column(db.String(100))
    
    # === TIMESTAMPS ===
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime)               # Quand soumise
    scolarite_reviewed_at = db.Column(db.DateTime)      # Quand vérifiée par scolarité
    teacher_assigned_at = db.Column(db.DateTime)        # Quand assignée à enseignant
    teacher_reviewed_at = db.Column(db.DateTime)        # Quand examinée par enseignant
    da_reviewed_at = db.Column(db.DateTime)             # Quand examinée par DA
    finalized_at = db.Column(db.DateTime)               # Quand clôturée
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # === RELATIONS ===
    student = db.relationship('User', back_populates='claims', foreign_keys=[student_id])
    course = db.relationship('Course', back_populates='claims')
    teacher = db.relationship('User', foreign_keys=[teacher_id])
    notes = db.relationship('ClaimNote', back_populates='claim', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Claim {self.id}: {self.subject} [{self.status}]>'

# ============================================
# MODÈLE : NOTE DE RÉCLAMATION (HISTORIQUE)
# ============================================
class ClaimNote(db.Model):
    """
    Historique des actions sur une réclamation
    Permet de tracer qui a fait quoi et quand
    """
    __tablename__ = 'claim_notes'
    
    id = db.Column(db.Integer, primary_key=True)
    claim_id = db.Column(db.Integer, db.ForeignKey('claims.id'), nullable=False)
    actor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    actor_role = db.Column(db.String(20), nullable=False)  # Le rôle de la personne qui a agi
    action = db.Column(db.String(50), nullable=False)      # "SUBMITTED", "ASSIGNED", "VALIDATED", etc
    message = db.Column(db.Text)                           # Commentaire optionnel
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relations
    claim = db.relationship('Claim', back_populates='notes')
    actor = db.relationship('User', back_populates='claim_notes')
    
    def __repr__(self):
        return f'<ClaimNote claim_id={self.claim_id} action={self.action}>'