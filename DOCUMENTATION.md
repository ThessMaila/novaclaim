# NovaClaim – Documentation consolidée

**Projet MIAGE L3** · Gestion des réclamations académiques IBAM · Stack : React + Flask + PostgreSQL + Docker + Kubernetes

---

## 1. Démarrage rapide

### Prérequis
- Docker & Docker Compose
- Ports libres : 3000 (frontend), 5000 (backend), 5432 (PostgreSQL)

### Lancer l’application (une commande)
```powershell
cd C:\Users\jessi\OneDrive\Documents\NovaClaim
.\deploy.ps1
# Choisir option 1 = Docker Compose (local)
```

Ou manuellement :
```bash
docker-compose up -d
```

### Accès
- **Frontend :** http://localhost:3000  
- **Backend / Health :** http://localhost:5000/api/health  
- **Métriques :** http://localhost:5000/metrics  

### Comptes de test (à adapter selon votre `init_db` / seeds)
| Rôle       | Identifiant           | Mot de passe   |
|-----------|------------------------|----------------|
| Étudiant  | INE (ex. N110544346746) | (généré)       |
| Scolarité | scolarite@univ.fr      | scolarite123   |
| Enseignant| marie.martin@univ.fr   | marie123       |
| DA        | luc.bernard@univ.fr    | luc123         |

---

## 2. Architecture

- **Frontend :** React (Vite), port 3000, Nginx en prod.
- **Backend :** Flask (Python), API REST, JWT, RBAC, port 5000.
- **Base de données :** PostgreSQL 15, port 5432.
- **Workflow :** SUBMITTED → REVIEWING → TEACHER_REVIEW → DA_REVIEW / APPROVED / REJECTED.

Rôles : **STUDENT**, **SCOLARITE**, **TEACHER**, **DA**. Étudiants : connexion par INE + mot de passe. Personnel : email + mot de passe.

---

## 3. Déploiement

### Docker Compose (local)
```bash
docker-compose build
docker-compose up -d
docker-compose ps
```

### Kubernetes
```bash
kubectl apply -f k8s/
kubectl get all -n novaclaim
kubectl port-forward svc/frontend 3000:80 -n novaclaim
kubectl port-forward svc/backend 5000:5000 -n novaclaim
```

### Variables d’environnement (backend)
- `DATABASE_URL` : connexion PostgreSQL  
- `JWT_SECRET_KEY` : clé JWT  
- `CORS_ORIGINS` : origines autorisées (ex. http://localhost:3000)

---

## 4. Pipeline CI/CD

- **GitHub Actions** (`.github/workflows/`) : build des images backend et frontend, tests (placeholder), push vers le registre.
- Déclenchement : push sur `main` / `develop`, ou pull request.

---

## 5. Monitoring

- **Prometheus :** scrape du endpoint `/metrics` du backend (port 5000).
- **Grafana :** dashboards (manifests dans `k8s/` si déployé en K8s).
- **Health check :** `GET /api/health` retourne `{"status":"ok"}`.

---

## 6. Tests

- Tests API / workflow : ex. `python scripts/test_workflow.py` ou `python scripts/test_api.py` (si présents).
- Backend : pytest (à configurer). Frontend : build Vite dans le CI.

---

## 7. Troubleshooting

- **Docker ne démarre pas :** vérifier que Docker Desktop est lancé et que les ports 3000, 5000, 5432 sont libres.
- **Erreur 401 / token expiré :** se reconnecter (le JWT a une durée de validité limitée).
- **Frontend ne joint pas l’API :** vérifier CORS (`CORS_ORIGINS`) et l’URL de l’API (proxy Vite ou variable d’environnement).
- **Réinitialiser la base :** `docker-compose down -v` puis `docker-compose up -d` (recrée les volumes).

---

## 8. Fichiers utiles

- **README.md** : vue d’ensemble et liens.
- **ANALYSE_LOGIQUE_PROJET.md** : analyse détaillée de la logique (modèles, workflow, API, rôles) sans modifier le code.
- **DOCUMENTATION.md** : ce fichier (démarrage, architecture, déploiement, monitoring, dépannage).
- **deploy.ps1** : script de déploiement local ou Kubernetes (menu interactif).
