#!/usr/bin/env python3
"""
Script d'initialisation des comptes NovaClaim.
Lancer depuis la racine du projet : python backend/init_db.py
Ou depuis backend/ : python init_db.py
"""
import sys
import os

# S'assurer que le backend est dans le path (pour import app)
_backend_dir = os.path.dirname(os.path.abspath(__file__))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)

from app import create_app, db
from app.models import User
from werkzeug.security import generate_password_hash
import string
import random

def generate_ine():
    """Générer un INE unique (format N + 12 chiffres)"""
    while True:
        ine = 'N' + ''.join(random.choices(string.digits, k=12))
        if not User.query.filter_by(ine=ine).first():
            return ine

def main():
    app = create_app(os.getenv('FLASK_ENV', 'production'))
    
    with app.app_context():
        db.create_all()
        print("\n" + "="*60)
        print("INITIALISATION DES COMPTES NOVACLAIM")
        print("="*60 + "\n")
        
        # 1. Directeur Adjoint (DA)
        print("[1] Création Directeur Adjoint...")
        if not User.query.filter_by(email="directeur@exemple.com").first():
            da = User(
                first_name="Directeur",
                last_name="Adjoint",
                email="directeur@exemple.com",
                password_hash=generate_password_hash("directeur123"),
                role="DA",
                is_active=True
            )
            db.session.add(da)
            db.session.commit()
            print("    OK - directeur@exemple.com / directeur123")
        else:
            print("    Déjà existant - directeur@exemple.com / directeur123")
        
        # 2. Scolarité (admin)
        print("\n[2] Création Scolarité...")
        if not User.query.filter_by(email="scolarite@exemple.com").first():
            scolarite = User(
                first_name="Scolarité",
                last_name="Admin",
                email="scolarite@exemple.com",
                password_hash=generate_password_hash("scolarite123"),
                role="SCOLARITE",
                is_active=True
            )
            db.session.add(scolarite)
            db.session.commit()
            print("    OK - scolarite@exemple.com / scolarite123")
        else:
            print("    Déjà existant - scolarite@exemple.com / scolarite123")
        
        # 3. Professeur
        print("\n[3] Création Professeur...")
        if not User.query.filter_by(email="professeur@exemple.com").first():
            prof = User(
                first_name="Professeur",
                last_name="Test",
                email="professeur@exemple.com",
                password_hash=generate_password_hash("professeur123"),
                role="TEACHER",
                is_active=True
            )
            db.session.add(prof)
            db.session.commit()
            print("    OK - professeur@exemple.com / professeur123")
        else:
            print("    Déjà existant - professeur@exemple.com / professeur123")
        
        # 4. Étudiants (optionnel, pour tests)
        print("\n[4] Création de 2 étudiants de test...")
        for first, last in [("Julien", "Dufour"), ("Sarah", "Garcia")]:
            if User.query.filter(User.first_name == first, User.last_name == last, User.role == "STUDENT").first():
                continue
            ine = generate_ine()
            pwd = ''.join(random.choices(string.ascii_letters + string.digits, k=8))
            student = User(
                first_name=first,
                last_name=last,
                ine=ine,
                email=None,
                password_hash=generate_password_hash(pwd),
                role="STUDENT",
                is_active=True
            )
            db.session.add(student)
            db.session.commit()
            print(f"    {first} {last}: INE={ine} PWD={pwd}")
        
        print("\n" + "="*60)
        print("✅ Initialisation terminée !")
        print("="*60 + "\n")
        print("CONNEXION PERSONNEL (Email + Mot de passe) :")
        print("  DA         : directeur@exemple.com  / directeur123")
        print("  Scolarité  : scolarite@exemple.com  / scolarite123")
        print("  Professeur : professeur@exemple.com / professeur123")
        print("\nÉtudiants : créés par la Scolarité (INE + mot de passe).")

if __name__ == "__main__":
    main()
