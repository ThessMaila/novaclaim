# 🚀 Architecture DevOps NovaClaim - Documentation Complète

## 📋 Vue d'Ensemble

NovaClaim est une application de gestion des réclamations académiques avec une architecture DevOps complète basée sur des microservices conteneurisés.

---

## 🏗️ Architecture Globale

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                        │
│                    Port: 3000                              │
│                    Nginx + Vite Build                      │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTP/JSON
┌─────────────────────▼───────────────────────────────────────┐
│                    Backend (Flask)                         │
│                    Port: 5000                              │
│                    API REST + JWT + SQLAlchemy             │
└─────────────────────┬───────────────────────────────────────┘
                      │ PostgreSQL
┌─────────────────────▼───────────────────────────────────────┐
│                  Base de Données                           │
│                    Port: 5432                              │
│                    PostgreSQL 15                           │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Monitoring                               │
│  Prometheus (9090) ←→ Grafana (3001)                       │
│  Métriques, Alertes, Dashboards                            │
└─────────────────────────────────────────────────────────────┘
```

---

## 🐳 Conteneurisation Docker

### Services Docker Compose
```yaml
services:
  db:          # PostgreSQL 15
  backend:     # Flask Python 3.11
  frontend:    # React + Nginx (multi-stage build)
```

### Images Optimisées
- **Backend**: Python 3.11-slim + multi-stage
- **Frontend**: Node.js build + Nginx Alpine
- **Base de données**: PostgreSQL 15 Alpine

---

## ☸️ Déploiement Kubernetes

### Namespace Isolé
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: novaclaim
```

### Composants K8s
- **Deployments**: Backend (Flask), Frontend (Nginx)
- **StatefulSet**: PostgreSQL (avec persistance)
- **Services**: Communication interne et externe
- **Ingress**: Accès depuis l'extérieur
- **ConfigMaps**: Configuration applicative
- **Secrets**: Credentials et clés secrètes

### Manifests Principaux
```
k8s/
├── namespace.yaml
├── secrets.yaml
├── configmap.yaml
├── postgres-statefulset.yaml
├── backend-deployment.yaml
├── frontend-deployment.yaml
├── ingress.yaml
├── prometheus.yaml
├── grafana.yaml
└── monitoring/
    ├── prometheus-config.yaml
    └── grafana-dashboard.yaml
```

---

## 🔄 Pipeline CI/CD (GitHub Actions)

### Workflow Complet
```yaml
jobs:
  test-backend      # Tests unitaires Python
  test-frontend     # Tests et build React
  build-and-push    # Build images Docker
  deploy-k8s        # Déploiement Kubernetes
```

### Déclencheurs
- Push sur `main`/`develop`
- Pull Requests vers `main`

### Registry
- GitHub Container Registry (`ghcr.io`)
- Images tagguées par branche et SHA

---

## 📊 Monitoring et Supervision

### Prometheus
- **Endpoint**: `/metrics` sur le backend
- **Scrape interval**: 15s
- **Métriques custom**: Claims créés, temps de réponse, connexions DB

### Grafana
- **Dashboard**: NovaClaim Application Dashboard
- **Panels**: Status backend, taux de requêtes, temps de réponse, connexions DB
- **Alertes**: Backend down, haute latence, erreurs DB

### Alertes Configurées
```yaml
- BackendDown: Service indisponible > 1min
- HighResponseTime: Latence > 2s > 5min
- DatabaseConnectionFailure: Pas de connexions DB > 2min
- HighMemoryUsage: Mémoire > 80% > 5min
```

---

## 🔧 Scripts de Déploiement

### `deploy-k8s.sh`
- Déploiement complet de l'infrastructure
- Vérification des prérequis
- Déploiement séquentiel (DB → Backend → Frontend → Monitoring)
- Affichage des accès et statuts

### `monitoring-setup.sh`
- Configuration Prometheus Operator
- ServiceMonitors
- PrometheusRules (alertes)
- Configuration Grafana datasources

---

## 🌐 Accès et Endpoints

### Application
- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`

### Monitoring
- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3001` (admin/admin)

### Port Forwarding (développement)
```bash
kubectl port-forward svc/frontend 3000:80 -n novaclaim
kubectl port-forward svc/backend 5000:5000 -n novaclaim
kubectl port-forward svc/grafana 3001:3000 -n novaclaim
```

---

## 🔐 Sécurité

### Secrets Kubernetes
- Credentials base de données
- Clés JWT et Flask
- Isolés par namespace

### Réseaux
- Namespace isolé
- Services internes uniquement
- Ingress contrôlé

### Images
- Base images officielles
- Scans de vulnérabilités (CI/CD)
- Tags immuables

---

## 📈 Scalabilité

### Horizontal Pod Autoscaler (HPA)
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: backend-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: backend
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### Persistance
- **PostgreSQL**: PersistentVolumeClaim
- **Backups**: Scripts de backup automatiques
- **Logs**: Centralisés dans Prometheus

---

## 🚨 Gestion des Incidents

### Health Checks
- **Liveness**: `/api/health`
- **Readiness**: Connexion DB
- **Startup**: Timeout 30s

### Alertes
- Notification Slack/Email (configurable)
- Escalade automatique
- Procédures de runbook

### Recovery
- Auto-restart des pods
- Rolling updates sans downtime
- Rollback automatique en cas d'échec

---

## 🔄 Environnements

### Développement
```bash
docker-compose up -d
```

### Production
```bash
./scripts/deploy-k8s.sh
./scripts/monitoring-setup.sh
```

### Tests
```bash
npm test                    # Frontend
python -m pytest           # Backend
```

---

## 📚 Documentation Complémentaire

- **README.md**: Vue d'ensemble et quick-start
- **ANALYSE_LOGIQUE_PROJET.md**: Logique métier détaillée
- **DOCUMENTATION.md**: Guide utilisateur
- **DELIVERABLES_CHECKLIST.csv**: Checklist des livrables

---

## 🎯 Bonnes Pratiques DevOps

### ✅ Implémentées
- [x] Infrastructure as Code (Kubernetes manifests)
- [x] CI/CD automatisé
- [x] Monitoring et alertes
- [x] Sécurité des secrets
- [x] Images optimisées
- [x] Health checks
- [x] Logging structuré
- [x] Backup persistance

### 🔄 Améliorations futures
- [ ] Helm charts pour déploiement simplifié
- [ ] ArgoCD pour GitOps
- [ ] Tests E2E automatisés
- [ ] Blue-green deployments
- [ ] Service mesh (Istio)

---

**© 2026 IBAM - Architecture DevOps NovaClaim**
