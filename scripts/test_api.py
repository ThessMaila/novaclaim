#!/usr/bin/env python3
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
            print(f'RESPONSE {path}:', text)
            return json.loads(text)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
        except:
            body = ''
        print(f'HTTP ERROR {path}:', e.code, body)
        return None
    except Exception as e:
        print(f'ERROR {path}:', str(e))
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
            print(f'RESPONSE GET {path}:', text)
            return json.loads(text)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
        except:
            body = ''
        print(f'HTTP ERROR GET {path}:', e.code, body)
        return None
    except Exception as e:
        print(f'ERROR GET {path}:', str(e))
        return None

if __name__ == '__main__':
    # Register
    reg_data = {
        'first_name': 'Test',
        'last_name': 'Student',
        'email': 'test.student@example.com',
        'password': 'Test1234!',
        'role': 'STUDENT'
    }
    reg = post('/api/auth/register', reg_data)

    # Login
    login_data = {'email': 'test.student@example.com', 'password': 'Test1234!'}
    login = post('/api/auth/login', login_data)
    token = None
    if login and 'access_token' in login:
        token = login['access_token']
        print('TOKEN:', token[:40] + '...' if token else None)
    else:
        print('Login failed or no token in response')

    # Check current user
    if token:
        me = get('/api/auth/me', token=token)
        print('CURRENT USER:', me)

    # Create claim
    if token:
        claim_data = {
            'subject': 'Erreur de note',
            'description': 'Test claim',
            'course_id': 1,
            'expected_grade': 15
        }
        claim = post('/api/claims', claim_data, token=token)
        print('CREATE CLAIM result:', claim)
    else:
        print('Skipping create claim due to missing token')
