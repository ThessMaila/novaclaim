#!/usr/bin/env python3
"""
Script pour ajouter les comptes spécifiés dans la BD
"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

from app import create_app, db
from app.models import User
from werkzeug.security import generate_password_hash

def main():
    app = create_app('production')
    
    with app.app_context():
        print("\n" + "="*60)
        print("AJOUT DES COMPTES SPÉCIFIÉS")
        print("="*60 + "\n")
        
        # 1. Directeur Adjoint
        print("[1] Ajout Directeur Adjoint...")
        try:
            da = User.query.filter_by(email="directeur@exemple.com").first()
            if not da:
                da = User(
                    first_name="Jean",
                    last_name="Directeur",
                    email="directeur@exemple.com",
                    password_hash=generate_password_hash("directeur123"),
                    role="DA",
                    is_active=True
                )
                db.session.add(da)
                db.session.commit()
                print("    ✓ directeur@exemple.com / directeur123")
            else:
                print("    (existe déjà)")
        except Exception as e:
            print(f"    ✗ Erreur: {e}")
            db.session.rollback()
        
        # 2. Scolarité
        print("[2] Ajout Scolarité...")
        try:
            scolarite = User.query.filter_by(email="scolarite@exemple.com").first()
            if not scolarite:
                scolarite = User(
                    first_name="Alice",
                    last_name="Scolarité",
                    email="scolarite@exemple.com",
                    password_hash=generate_password_hash("scolarite123"),
                    role="SCOLARITE",
                    is_active=True
                )
                db.session.add(scolarite)
                db.session.commit()
                print("    ✓ scolarite@exemple.com / scolarite123")
            else:
                print("    (existe déjà)")
        except Exception as e:
            print(f"    ✗ Erreur: {e}")
            db.session.rollback()
        
        # 3. Professeur
        print("[3] Ajout Professeur...")
        try:
            prof = User.query.filter_by(email="professeur@exemple.com").first()
            if not prof:
                prof = User(
                    first_name="Marie",
                    last_name="Professeur",
                    email="professeur@exemple.com",
                    password_hash=generate_password_hash("professeur123"),
                    role="TEACHER",
                    is_active=True
                )
                db.session.add(prof)
                db.session.commit()
                print("    ✓ professeur@exemple.com / professeur123")
            else:
                print("    (existe déjà)")
        except Exception as e:
            print(f"    ✗ Erreur: {e}")
            db.session.rollback()
        
        print("\n" + "="*60)
        print("COMPTES CRÉÉS")
        print("="*60 + "\n")
        
        print("DIRECTEUR ADJOINT:")
        print("  Email:     directeur@exemple.com")
        print("  Password:  directeur123\n")
        
        print("SCOLARITÉ:")
        print("  Email:     scolarite@exemple.com")
        print("  Password:  scolarite123\n")
        
        print("PROFESSEUR:")
        print("  Email:     professeur@exemple.com")
        print("  Password:  professeur123\n")
        
        print("="*60)

if __name__ == "__main__":
    main()
