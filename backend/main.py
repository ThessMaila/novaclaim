# ============================================
# backend/main.py
# ============================================
# Point d'entrée de l'application NovaClaim Backend

import os
from dotenv import load_dotenv
from app import create_app, db
from app.models import User, Course, Grade, Claim, ClaimNote

# Charger les variables d'environnement
load_dotenv()

# Sélectionner l'environnement (development, production, testing)
env = os.getenv('FLASK_ENV', 'development')

# Créer l'application
app = create_app(env)

# Context pour les commandes CLI
@app.shell_context_processor
def make_shell_context():
    return {
        'db': db,
        'User': User,
        'Course': Course,
        'Grade': Grade,
        'Claim': Claim,
        'ClaimNote': ClaimNote
    }

# Fonction pour initialiser la BD avec des données de test
@app.cli.command()
def init_db():
    """Initialiser la base de données avec des données de test"""
    
    # Créer toutes les tables
    db.create_all()
    
    # Créer des données de test
    # Enseignants
    teacher1 = User(
        first_name='Marie',
        last_name='Martin',
        email='marie.martin@example.com',
        password_hash='hashed_password',
        role='TEACHER',
        is_active=True
    )
    
    teacher2 = User(
        first_name='Jean',
        last_name='Dupre',
        email='jean.dupre@example.com',
        password_hash='hashed_password',
        role='TEACHER',
        is_active=True
    )
    
    # Étudiants
    student1 = User(
        first_name='Jessica',
        last_name='Dupont',
        email='jessica@example.com',
        password_hash='hashed_password',
        role='STUDENT',
        is_active=True
    )
    
    # Scolarité
    scolarite = User(
        first_name='Sophie',
        last_name='Bernard',
        email='sophie@example.com',
        password_hash='hashed_password',
        role='SCOLARITE',
        is_active=True
    )
    
    # DA
    da = User(
        first_name='Pierre',
        last_name='Rousseau',
        email='pierre@example.com',
        password_hash='hashed_password',
        role='DA',
        is_active=True
    )
    
    db.session.add_all([teacher1, teacher2, student1, scolarite, da])
    db.session.commit()
    
    # Créer des cours
    course1 = Course(
        code='MAT101',
        name='Mathématiques I',
        credits=3,
        teacher_id=teacher1.id
    )
    
    course2 = Course(
        code='INFO201',
        name='Programmation Python',
        credits=4,
        teacher_id=teacher2.id
    )
    
    db.session.add_all([course1, course2])
    db.session.commit()
    
    print('✅ Base de données initialisée avec succès !')

if __name__ == '__main__':
    app.run(
        debug=os.getenv('FLASK_DEBUG', True) == 'True',
        port=5000,
        host='0.0.0.0'
    )