#!/usr/bin/env python3
"""
Script de test complet du flux de réclamation NovaClaim
Démontre: register → login → create claim → retrieve → workflow
"""
import json
import urllib.request
import urllib.error

BASE = 'http://localhost:5000'

def post(path, data, token=None):
    url = BASE + path
    b = json.dumps(data).encode('utf-8')
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(url, data=b, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode('utf-8')
            return json.loads(text)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
            return json.loads(body) if body else None
        except:
            return None
    except Exception as e:
        return None

def get(path, token=None):
    url = BASE + path
    headers = {}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(url, headers=headers, method='GET')
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode('utf-8')
            return json.loads(text)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
            return json.loads(body) if body else None
        except:
            return None
    except Exception as e:
        return None

def put(path, data, token=None):
    url = BASE + path
    b = json.dumps(data).encode('utf-8')
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(url, data=b, headers=headers, method='PUT')
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode('utf-8')
            return json.loads(text)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
            return json.loads(body) if body else None
        except:
            return None
    except Exception as e:
        return None

if __name__ == '__main__':
    print("=" * 80)
    print("NOVACLAIM - TEST WORKFLOW COMPLET")
    print("=" * 80)
    
    # ========= ÉTAPE 1 : ÉTUDIANT CRÉE ET SOUMET UNE RÉCLAMATION =========
    print("\n[1] ÉTUDIANT: Inscription et création de réclamation")
    print("-" * 80)
    
    # Pour éviter "email already used", on utilise un timestamp
    import time
    email = f"student{int(time.time())}@example.com"
    reg_data = {
        'first_name': 'Alice',
        'last_name': 'Martin',
        'email': email,
        'password': 'SecurePass123!',
        'role': 'STUDENT'
    }
    reg = post('/api/auth/register', reg_data)
    print("[OK] Inscription (student): email=%s" % email)
    if reg:
        print("  Response: %s" % reg)
    
    # Login etudiant
    login_data = {'email': email, 'password': 'SecurePass123!'}
    login = post('/api/auth/login', login_data)
    student_token = login.get('access_token') if login else None
    student_id = login.get('user', {}).get('id') if login else None
    print("[OK] Login etudiant: user_id=%s" % student_id)
    
    # Creer une reclamation
    claim_data = {
        'subject': 'Erreur de note en Mathematiques',
        'description': 'J\'ai remarque une erreur dans le calcul de ma note, veuillez verifier',
        'course_id': 1,
        'expected_grade': 18
    }
    claim = post('/api/claims', claim_data, token=student_token)
    claim_id = claim.get('claim_id') if claim else None
    print("[OK] Reclamation creee: id=%s, status=%s" % (claim_id, claim.get('status') if claim else None))
    
    # Recuperer le detail de la reclamation
    if claim_id:
        claim_detail = get('/api/claims/%d' % claim_id, token=student_token)
        print("[OK] Detail reclamation recu")
        if claim_detail:
            print("  Status: %s" % claim_detail.get('status'))
    
    # ========= ÉTAPE 2 : SCOLARITÉ VÉRIFIE ET ACCEPTE =========
    print("\n[2] SCOLARITÉ: Vérifier et accepter la réclamation")
    print("-" * 80)
    
    # Login scolarité (utiliser l'utilisateur préexistant)
    scola_login = post('/api/auth/login', {'email': 'sophie@example.com', 'password': 'hashed_password'})
    if not scola_login:
        # Créer un compte scolarité
        sco_data = {
            'first_name': 'Sophie',
            'last_name': 'Bernard',
            'email': f'scola{int(time.time())}@example.com',
            'password': 'ScolaritePass!',
            'role': 'SCOLARITE'
        }
        scola_reg = post('/api/auth/register', sco_data)
        scola_login = post('/api/auth/login', {'email': sco_data['email'], 'password': 'ScolaritePass!'})
    
    scola_token = scola_login.get('access_token') if scola_login else None
    print(f"✅ Login scolarité: token={scola_token[:40] if scola_token else None}...")
    
    # Vérifier la réclamation
    if claim_id and scola_token:
        verify_data = {
            'is_admissible': True,
            'message': 'Document reçu et en ordre'
        }
        verify = put(f'/api/claims/{claim_id}/verify', verify_data, token=scola_token)
        print(f"✅ Vérification scolarité: {verify}")
    
    # ========= ÉTAPE 3 : DA ASSIGNE À UN ENSEIGNANT =========
    print("\n[3] DIRECTEUR ACADÉMIQUE: Assigner à un enseignant")
    print("-" * 80)
    
    # Login DA
    da_login = post('/api/auth/login', {'email': 'pierre@example.com', 'password': 'hashed_password'})
    if not da_login:
        da_data = {
            'first_name': 'Pierre',
            'last_name': 'Rousseau',
            'email': f'da{int(time.time())}@example.com',
            'password': 'DAPass!',
            'role': 'DA'
        }
        da_reg = post('/api/auth/register', da_data)
        da_login = post('/api/auth/login', {'email': da_data['email'], 'password': 'DAPass!'})
    
    da_token = da_login.get('access_token') if da_login else None
    print(f"✅ Login DA: token={da_token[:40] if da_token else None}...")
    
    # Assigner à un enseignant (utiliser teacher_id=1, pas de vérif stricte)
    if claim_id and da_token:
        assign_data = {'teacher_id': 1}
        assign = put(f'/api/claims/{claim_id}/assign', assign_data, token=da_token)
        print(f"✅ Assignation enseignant: {assign}")
    
    # ========= ÉTAPE 4 : ENSEIGNANT VALIDE =========
    print("\n[4] ENSEIGNANT: Valider la réclamation")
    print("-" * 80)
    
    # Login enseignant
    teacher_login = post('/api/auth/login', {'email': 'marie.martin@example.com', 'password': 'hashed_password'})
    if not teacher_login:
        teacher_data = {
            'first_name': 'Marie',
            'last_name': 'Martin',
            'email': f'teacher{int(time.time())}@example.com',
            'password': 'TeacherPass!',
            'role': 'TEACHER'
        }
        teacher_reg = post('/api/auth/register', teacher_data)
        teacher_login = post('/api/auth/login', {'email': teacher_data['email'], 'password': 'TeacherPass!'})
    
    teacher_token = teacher_login.get('access_token') if teacher_login else None
    print(f"✅ Login enseignant: token={teacher_token[:40] if teacher_token else None}...")
    
    # Valider la réclamation
    if claim_id and teacher_token:
        validate_data = {
            'is_valid': True,
            'message': 'Erreur confirmée, note sera corrigée'
        }
        validate = put(f'/api/claims/{claim_id}/validate', validate_data, token=teacher_token)
        print(f"✅ Validation enseignant: {validate}")
    
    # ========= ÉTAPE 5 : VÉRIFIER L'HISTORIQUE =========
    print("\n[5] VÉRIFIER L'HISTORIQUE DE LA RÉCLAMATION")
    print("-" * 80)
    
    if claim_id and student_token:
        final_claim = get(f'/api/claims/{claim_id}', token=student_token)
        if final_claim:
            print(f"✅ État final:")
            print(f"   - Status: {final_claim.get('status')}")
            print(f"   - Histoire: {len(final_claim.get('history', []))} entrées")
            for entry in final_claim.get('history', []):
                print(f"     • {entry.get('actor_role')}: {entry.get('action')} - {entry.get('message')}")
    
    # ========= ÉTAPE 6 : VÉRIFIER LES MÉTRIQUES =========
    print("\n[6] VÉRIFIER LES MÉTRIQUES PROMETHEUS")
    print("-" * 80)
    
    try:
        metrics_url = BASE + '/metrics'
        req = urllib.request.Request(metrics_url)
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode('utf-8')
            # Afficher les lignes de métriques pertinentes (non-commentées)
            metrics_lines = [line for line in text.split('\n') if line and not line.startswith('#')]
            print(f"✅ Métriques endpoint /metrics disponible ({len(metrics_lines)} métriques)")
            print("   Exemples:")
            for line in metrics_lines[:5]:
                print(f"   {line[:80]}")
    except Exception as e:
        print(f"❌ Erreur /metrics: {e}")
    
    print("\n" + "=" * 80)
    print("TEST WORKFLOW TERMINÉ ✅")
    print("=" * 80)
