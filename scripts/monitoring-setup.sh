#!/bin/bash

# NovaClaim Monitoring Setup Script
# Configuration complète de la supervision avec Prometheus et Grafana

set -e

echo "📊 Configuration du monitoring pour NovaClaim..."

NAMESPACE="novaclaim"

# Vérifier que le namespace existe
if ! kubectl get namespace $NAMESPACE &> /dev/null; then
    echo "❌ Le namespace $NAMESPACE n'existe pas. Exécutez d'abord deploy-k8s.sh"
    exit 1
fi

# Installer Prometheus Operator si nécessaire
echo "🔍 Vérification de Prometheus Operator..."
if ! kubectl get crd prometheuses.monitoring.coreos.com &> /dev/null; then
    echo "📦 Installation de Prometheus Operator..."
    kubectl apply -f https://github.com/prometheus-operator/prometheus-operator/releases/latest/download/bundle.yaml
fi

# Configurer ServiceMonitor pour le backend
echo "🔧 Configuration du monitoring du backend..."
kubectl apply -f - <<EOF
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: novaclaim-backend-monitor
  namespace: $NAMESPACE
  labels:
    app: backend
spec:
  selector:
    matchLabels:
      app: backend
  endpoints:
  - port: http
    path: /metrics
    interval: 30s
EOF

# Configurer les alertes
echo "🚨 Configuration des alertes..."
kubectl apply -f - <<EOF
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: novaclaim-alerts
  namespace: $NAMESPACE
spec:
  groups:
  - name: novaclaim.rules
    rules:
    - alert: BackendDown
      expr: up{job="novaclaim-backend"} == 0
      for: 1m
      labels:
        severity: critical
      annotations:
        summary: "Backend NovaClaim is down"
        description: "Backend NovaClaim has been down for more than 1 minute."
    
    - alert: HighErrorRate
      expr: rate(flask_http_request_total{status=~"5.."}[5m]) > 0.1
      for: 5m
      labels:
        severity: warning
      annotations:
        summary: "High error rate detected"
        description: "Error rate is above 10% for more than 5 minutes."
    
    - alert: DatabaseConnectionFailure
      expr: flask_db_connections_active == 0
      for: 2m
      labels:
        severity: critical
      annotations:
        summary: "Database connection failure"
        description: "No active database connections detected."
    
    - alert: HighMemoryUsage
      expr: (container_memory_usage_bytes / container_spec_memory_limit_bytes) > 0.8
      for: 5m
      labels:
        severity: warning
      annotations:
        summary: "High memory usage"
        description: "Memory usage is above 80% for more than 5 minutes."
EOF

# Configurer Grafana datasources
echo "📈 Configuration de Grafana..."
kubectl apply -f - <<EOF
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-datasources
  namespace: $NAMESPACE
data:
  datasources.yaml: |
    apiVersion: 1
    datasources:
    - name: Prometheus
      type: prometheus
      access: proxy
      url: http://prometheus:9090
      isDefault: true
    - name: NovaClaim-Backend
      type: prometheus
      access: proxy
      url: http://backend:5000/metrics
EOF

# Redémarrer Grafana pour charger les nouvelles configurations
echo "🔄 Redémarrage de Grafana..."
kubectl rollout restart deployment/grafana -n $NAMESPACE

# Attendre que Grafana soit prêt
kubectl wait --for=condition=ready pod -l app=grafana -n $NAMESPACE --timeout=300s

echo "✅ Monitoring configuré avec succès !"
echo ""
echo "📊 Accès aux interfaces de monitoring:"
echo "   Prometheus: http://localhost:9090"
echo "   Grafana: http://localhost:3001 (admin/admin)"
echo ""
echo "🔧 Pour accéder localement:"
echo "   kubectl port-forward svc/prometheus 9090:9090 -n $NAMESPACE"
echo "   kubectl port-forward svc/grafana 3001:3000 -n $NAMESPACE"
echo ""
echo "📋 Vérifier le statut du monitoring:"
echo "   kubectl get servicemonitors -n $NAMESPACE"
echo "   kubectl get prometheusrules -n $NAMESPACE"
echo "   kubectl get pods -n $NAMESPACE | grep -E '(prometheus|grafana)'"
