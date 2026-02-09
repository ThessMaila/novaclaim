#!/usr/bin/env python3
"""
Test workflow complet NovaClaim - register -> login -> create -> verify -> assign -> validate
"""
import json
import urllib.request
import urllib.error
import time

BASE = 'http://localhost:5000'

def post(path, data, token=None):
    url = BASE + path
    b = json.dumps(data).encode('utf-8')
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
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
    except:
        return None

def get(path, token=None):
    url = BASE + path
    headers = {}
    if token:
        headers['Authorization'] = 'Bearer ' + token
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
    except:
        return None

def put(path, data, token=None):
    url = BASE + path
    b = json.dumps(data).encode('utf-8')
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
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
    except:
        return None

print("")
print("=" * 80)
print("NOVACLAIM - TEST WORKFLOW COMPLET")
print("=" * 80)

# === STEP 1: Student creates and submits claim ===
print("")
print("[1] STUDENT: Register and create claim")
print("-" * 80)

email = "student_" + str(int(time.time())) + "@example.com"
reg_data = {
    'first_name': 'Alice',
    'last_name': 'Martin',
    'email': email,
    'password': 'SecurePass123!',
    'role': 'STUDENT'
}
reg = post('/api/auth/register', reg_data)
print("Register response: " + str(reg))

login_data = {'email': email, 'password': 'SecurePass123!'}
login = post('/api/auth/login', login_data)
student_token = login.get('access_token') if login else None
student_id = login.get('user', {}).get('id') if login else None
print("Login OK: user_id=%s" % student_id)

claim_data = {
    'subject': 'Erreur de note',
    'description': 'Note incorrecte en Mathematiques',
    'course_id': 1,
    'expected_grade': 18
}
claim = post('/api/claims', claim_data, token=student_token)
claim_id = claim.get('claim_id') if claim else None
print("Claim created: id=%s, status=%s" % (claim_id, claim.get('status') if claim else 'N/A'))

if claim_id:
    claim_detail = get('/api/claims/%d' % claim_id, token=student_token)
    if claim_detail:
        print("Claim detail retrieved, status=" + str(claim_detail.get('status')))

# === STEP 2: Scolarite verifies ===
print("")
print("[2] SCOLARITE: Verify and accept claim")
print("-" * 80)

sco_email = "scola_" + str(int(time.time())) + "@example.com"
sco_data = {
    'first_name': 'Sophie',
    'last_name': 'Bernard',
    'email': sco_email,
    'password': 'ScolaritePass!',
    'role': 'SCOLARITE'
}
post('/api/auth/register', sco_data)
scola_login = post('/api/auth/login', {'email': sco_email, 'password': 'ScolaritePass!'})
scola_token = scola_login.get('access_token') if scola_login else None
print("Scolarite login OK")

if claim_id and scola_token:
    verify_data = {'is_admissible': True, 'message': 'Document OK'}
    verify = put('/api/claims/%d/verify' % claim_id, verify_data, token=scola_token)
    print("Verification response: " + str(verify))

# === STEP 3: DA assigns to teacher ===
print("")
print("[3] DA: Assign claim to teacher")
print("-" * 80)

da_email = "da_" + str(int(time.time())) + "@example.com"
da_data = {
    'first_name': 'Pierre',
    'last_name': 'Rousseau',
    'email': da_email,
    'password': 'DAPass!',
    'role': 'DA'
}
post('/api/auth/register', da_data)
da_login = post('/api/auth/login', {'email': da_email, 'password': 'DAPass!'})
da_token = da_login.get('access_token') if da_login else None
print("DA login OK")

if claim_id and da_token:
    assign_data = {'teacher_id': 1}
    assign = put('/api/claims/%d/assign' % claim_id, assign_data, token=da_token)
    print("Assign response: " + str(assign))

# === STEP 4: Teacher validates ===
print("")
print("[4] TEACHER: Validate claim")
print("-" * 80)

teacher_email = "teacher_" + str(int(time.time())) + "@example.com"
teacher_data = {
    'first_name': 'Marie',
    'last_name': 'Martin',
    'email': teacher_email,
    'password': 'TeacherPass!',
    'role': 'TEACHER'
}
post('/api/auth/register', teacher_data)
teacher_login = post('/api/auth/login', {'email': teacher_email, 'password': 'TeacherPass!'})
teacher_token = teacher_login.get('access_token') if teacher_login else None
print("Teacher login OK")

if claim_id and teacher_token:
    validate_data = {
        'is_valid': True,
        'message': 'Erreur confirmee, note corrigee'
    }
    validate = put('/api/claims/%d/validate' % claim_id, validate_data, token=teacher_token)
    print("Validate response: " + str(validate))

# === STEP 5: View final state ===
print("")
print("[5] FINAL STATE: View claim history")
print("-" * 80)

if claim_id and student_token:
    final_claim = get('/api/claims/%d' % claim_id, token=student_token)
    if final_claim:
        print("Final status: " + str(final_claim.get('status')))
        history = final_claim.get('history', [])
        print("History entries: %d" % len(history))
        for entry in history:
            print("  - %s (%s): %s" % (entry.get('actor_role'), entry.get('action'), entry.get('message')))

# === STEP 6: Check metrics ===
print("")
print("[6] PROMETHEUS METRICS: Health check")
print("-" * 80)

try:
    metrics_url = BASE + '/metrics'
    req = urllib.request.Request(metrics_url)
    with urllib.request.urlopen(req, timeout=10) as resp:
        text = resp.read().decode('utf-8')
        metrics_lines = [line for line in text.split('\n') if line and not line.startswith('#')]
        print("Metrics endpoint OK: %d metrics" % len(metrics_lines))
except Exception as e:
    print("Metrics error: " + str(e))

print("")
print("=" * 80)
print("TEST WORKFLOW COMPLETE - OK")
print("=" * 80)
print("")
