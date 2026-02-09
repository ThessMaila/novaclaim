# 🎓 NovaClaim - Système de Gestion des Réclamations Académiques

**Projet MIAGE L3 - Architecture DevOps Complète**  
**Stack:** React + Flask + PostgreSQL + Docker + Kubernetes

---

## 🚀 Démarrage Rapide

### Prérequis
- Docker & Docker Compose
- Python 3.11+
- Node.js 18+

### Lancer l'application

```bash
# Démarrer tous les services
docker-compose up -d

# Accès
Frontend:  http://localhost:3000
Backend:   http://localhost:5000
API Health: http://localhost:5000/api/health
```

### Comptes de test

| Rôle | Email | Password |
|------|-------|----------|
| Étudiant | etudiant@ibam.ma | password |
| Scolarité | scolarite@ibam.ma | password |
| Enseignant | enseignant@ibam.ma | password |
| DA | da@ibam.ma | password |

---

## 📁 Structure du Projet

```
NovaClaim/
├── backend/          # Flask API + SQLAlchemy
├── frontend/         # React (Vite)
├── k8s/              # Kubernetes manifests
├── docker-compose.yml
├── deploy.ps1        # Script de déploiement (menu)
├── README.md         # Ce fichier
├── DOCUMENTATION.md  # Guide consolidé (démarrage, déploiement, monitoring)
└── ANALYSE_LOGIQUE_PROJET.md  # Analyse détaillée de la logique
```

---

## 🏗️ Architecture

```
Frontend (React) → Backend (Flask) → PostgreSQL
                      ↓
                  Prometheus → Grafana
```

### Workflow de Réclamation

```
1. Étudiant → Crée réclamation (DRAFT)
2. Étudiant → Soumet (SUBMITTED)
3. Scolarité → Vérifie (SENT_TO_DA ou REJECTED)
4. DA → Assigne enseignant (ASSIGNED_TEACHER)
5. Enseignant → Valide/Rejette (VALIDATED/REJECTED)
6. Scolarité → Finalise (CLOSED)
```

---

## 🐳 Docker

### Développement local
```bash
docker-compose up -d
docker-compose logs -f backend
docker-compose down
```

### Build images
```bash
docker-compose build
```

---

## ☸️ Kubernetes

### Déploiement
```bash
kubectl apply -f k8s/
kubectl get all -n novaclaim
```

### Accès aux services
```bash
kubectl port-forward svc/frontend 3000:80 -n novaclaim
kubectl port-forward svc/backend 5000:5000 -n novaclaim
```

---

## 🧪 Tests

### Test workflow complet
```bash
python scripts/test_workflow.py
```

### Test API
```bash
python scripts/test_api.py
```

---

## 📊 Monitoring

- **Prometheus:** http://localhost:9090
- **Grafana:** http://localhost:3000 (admin/admin)
- **Métriques:** http://localhost:5000/metrics

---

## 📚 Documentation

- **DOCUMENTATION.md** – Démarrage, architecture, déploiement, monitoring, dépannage
- **ANALYSE_LOGIQUE_PROJET.md** – Analyse détaillée de la logique (modèles, workflow, API)
- **DELIVERABLES_CHECKLIST.csv** – Checklist des livrables (optionnel)

---

## 🔧 Commandes Utiles

```bash
# Logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Rebuild
docker-compose build --no-cache

# Clean
docker-compose down -v

# Kubernetes
kubectl get pods -n novaclaim
kubectl logs deploy/backend -n novaclaim -f
```

---

## ✅ Checklist DevOps

- [x] Conteneurisation Docker
- [x] Orchestration Kubernetes
- [x] Pipeline CI/CD (GitHub Actions)
- [x] Monitoring Prometheus + Grafana
- [x] Tests automatisés
- [x] Documentation complète
- [x] Workflow fonctionnel

---

## 📞 Support

**Documentation :** DOCUMENTATION.md  
**Logique du projet :** ANALYSE_LOGIQUE_PROJET.md

---

**© 2026 IBAM - Projet MIAGE L3**
