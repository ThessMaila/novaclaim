#!/bin/bash

# NovaClaim Kubernetes Deployment Script
# Architecture DevOps complète pour NovaClaim

set -e

echo "🚀 Déploiement de NovaClaim sur Kubernetes..."

# Variables
NAMESPACE="novaclaim"
REGISTRY="ghcr.io"
IMAGE_TAG="latest"

# Vérifier si kubectl est installé
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl n'est pas installé. Veuillez l'installer d'abord."
    exit 1
fi

# Créer le namespace
echo "📦 Création du namespace $NAMESPACE..."
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Appliquer les secrets
echo "🔐 Application des secrets..."
kubectl apply -f k8s/secrets.yaml

# Appliquer les configmaps
echo "⚙️ Application des configurations..."
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/monitoring/prometheus-config.yaml
kubectl apply -f k8s/monitoring/grafana-dashboard.yaml

# Déployer la base de données
echo "🗄️ Déploiement de la base de données PostgreSQL..."
kubectl apply -f k8s/postgres-statefulset.yaml

# Attendre que PostgreSQL soit prêt
echo "⏳ Attente de la base de données..."
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=300s

# Déployer le backend
echo "🔧 Déploiement du backend Flask..."
kubectl apply -f k8s/backend-deployment.yaml

# Attendre que le backend soit prêt
echo "⏳ Attente du backend..."
kubectl wait --for=condition=ready pod -l app=backend -n $NAMESPACE --timeout=300s

# Déployer le frontend
echo "🎨 Déploiement du frontend React..."
kubectl apply -f k8s/frontend-deployment.yaml

# Attendre que le frontend soit prêt
echo "⏳ Attente du frontend..."
kubectl wait --for=condition=ready pod -l app=frontend -n $NAMESPACE --timeout=300s

# Déployer le monitoring
echo "📊 Déploiement de Prometheus et Grafana..."
kubectl apply -f k8s/prometheus.yaml
kubectl apply -f k8s/grafana.yaml

# Appliquer l'ingress
echo "🌐 Configuration de l'accès externe..."
kubectl apply -f k8s/ingress.yaml

# Afficher le statut
echo "📋 Statut du déploiement:"
kubectl get all -n $NAMESPACE

echo "✅ Déploiement terminé !"
echo ""
echo "🌐 Accès aux services:"
echo "   Frontend: http://localhost:3000 (ou via Ingress)"
echo "   Backend API: http://localhost:5000/api"
echo "   Grafana: http://localhost:3001 (admin/admin)"
echo "   Prometheus: http://localhost:9090"
echo ""
echo "📱 Pour accéder aux services localement:"
echo "   kubectl port-forward svc/frontend 3000:80 -n $NAMESPACE"
echo "   kubectl port-forward svc/backend 5000:5000 -n $NAMESPACE"
echo "   kubectl port-forward svc/grafana 3001:3000 -n $NAMESPACE"
echo "   kubectl port-forward svc/prometheus 9090:9090 -n $NAMESPACE"
