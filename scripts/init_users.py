#!/usr/bin/env python3
# ============================================
# scripts/init_users.py
# ============================================
# Script pour initialiser les comptes des
# différents rôles (Scolarité, Enseignants, DA, Étudiants)

import requests
import json

BASE_URL = "http://localhost:5000/api"

def register_staff(first_name, last_name, email, password, role):
    """Enregistrer un membre du staff (TEACHER, SCOLARITE, DA)"""
    url = f"{BASE_URL}/auth/register"
    payload = {
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "password": password,
        "role": role
    }
    response = requests.post(url, json=payload)
    return response.status_code, response.json()

def create_student_via_scolarite(access_token, first_name, last_name):
    """Créer un étudiant via Scolarité"""
    url = f"{BASE_URL}/auth/create-student"
    headers = {"Authorization": f"Bearer {access_token}"}
    payload = {
        "first_name": first_name,
        "last_name": last_name
    }
    response = requests.post(url, json=payload, headers=headers)
    return response.status_code, response.json()

def main():
    print("\n" + "="*60)
    print("INITIALISATION DES COMPTES - NovaClaim")
    print("="*60 + "\n")
    
    # ============================================
    # 1. Création de la Scolarité (Admin)
    # ============================================
    print("[1] Création du compte Scolarité (Admin)...")
    status, data = register_staff(
        "Jessica", "Scolarite",
        "scolarite@univ.fr", "scolarite123",
        "SCOLARITE"
    )
    if status == 201:
        scolarite_user_id = data['user_id']
        print(f"    OK - Scolarité créée (ID: {scolarite_user_id})")
    else:
        print(f"    ERREUR: {data.get('message')} (Status: {status})")
        return
    
    # ============================================
    # 2. Login de la Scolarité pour obtenir token
    # ============================================
    print("\n[2] Login de la Scolarité...")
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={"email": "scolarite@univ.fr", "password": "scolarite123"}
    )
    if response.status_code == 200:
        scolarite_token = response.json()['access_token']
        print(f"    OK - Token obtenu")
    else:
        print(f"    ERREUR: {response.json()}")
        return
    
    # ============================================
    # 3. Création des Enseignants
    # ============================================
    print("\n[3] Création des comptes Enseignants...")
    teachers = [
        ("Marie", "Martin", "marie.martin@univ.fr", "marie123"),
        ("Pierre", "Dupont", "pierre.dupont@univ.fr", "pierre123")
    ]
    
    for first_name, last_name, email, password in teachers:
        status, data = register_staff(first_name, last_name, email, password, "TEACHER")
        if status == 201:
            print(f"    OK - Prof.{first_name} {last_name} créé(e)")
        else:
            print(f"    ERREUR: {data.get('message')}")
    
    # ============================================
    # 4. Création du Directeur Adjoint
    # ============================================
    print("\n[4] Création du compte Directeur Adjoint...")
    status, data = register_staff(
        "Luc", "Bernard",
        "luc.bernard@univ.fr", "luc123",
        "DA"
    )
    if status == 201:
        print(f"    OK - DA créé")
    else:
        print(f"    ERREUR: {data.get('message')}")
    
    # ============================================
    # 5. Création des Étudiants par la Scolarité
    # ============================================
    print("\n[5] Création des comptes Étudiants (via Scolarité)...")
    students = [
        ("Julien", "Dufour"),
        ("Sarah", "Garcia"),
        ("Thomas", "Leclerc"),
        ("Anne", "Moreau"),
        ("Raphaela", "Rolland")
    ]
    
    student_credentials = []
    for first_name, last_name in students:
        status, data = create_student_via_scolarite(
            scolarite_token,
            first_name, last_name
        )
        if status == 201:
            ine = data['ine']
            password = data['password']
            student_credentials.append({
                'name': f"{first_name} {last_name}",
                'ine': ine,
                'password': password
            })
            print(f"    OK - {first_name} {last_name} créé(e)")
            print(f"         INE: {ine}")
            print(f"         Password: {password}")
        else:
            print(f"    ERREUR: {data.get('message')}")
    
    # ============================================
    # RÉSUMÉ
    # ============================================
    print("\n" + "="*60)
    print("RÉSUMÉ DES COMPTES CRÉÉS")
    print("="*60)
    
    print("\n[SCOLARITÉ] (Admin - crée les étudiants)")
    print("  Email:    scolarite@univ.fr")
    print("  Password: scolarite123")
    
    print("\n[ENSEIGNANTS]")
    print("  1. marie.martin@univ.fr / marie123")
    print("  2. pierre.dupont@univ.fr / pierre123")
    
    print("\n[DIRECTEUR ADJOINT]")
    print("  Email:    luc.bernard@univ.fr")
    print("  Password: luc123")
    
    print("\n[ÉTUDIANTS] (Se connectent avec INE + Password)")
    for student in student_credentials:
        print(f"  • {student['name']}")
        print(f"    INE: {student['ine']}")
        print(f"    PWD: {student['password']}")
    
    print("\n" + "="*60)
    print("✅ Initialisation complète !")
    print("="*60 + "\n")

if __name__ == "__main__":
    main()
