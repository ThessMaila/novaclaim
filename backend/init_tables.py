#!/usr/bin/env python
"""Initialiser les tables de la base de données"""

from app import create_app, db

app = create_app('production')

with app.app_context():
    print("Création des tables...")
    db.create_all()
    print("✓ Tables créées avec succès !")
    
    # Vérifier les tables
    from sqlalchemy import inspect
    inspector = inspect(db.engine)
    tables = inspector.get_table_names()
    print(f"✓ Tables créées : {', '.join(tables)}")
