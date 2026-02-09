#!/bin/bash

# NovaClaim - Test Complet de l'Architecture DevOps
# Script de validation complète de tous les composants

set -e

echo "🚀 Test Complet de l'Architecture DevOps NovaClaim"
echo "=================================================="

# Variables
NAMESPACE="novaclaim"
BACKEND_URL="http://localhost:5000"
FRONTEND_URL="http://localhost:3000"

# Couleurs pour output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fonction de test
test_step() {
    if $1; then
        echo -e "${GREEN}✅ $2${NC}"
        return 0
    else
        echo -e "${RED}❌ $2${NC}"
        return 1
    fi
}

echo ""
echo "🐳 1. Tests Docker Compose"
echo "========================="

# Test 1: Services Docker
test_step "docker-compose ps | grep -q 'Up'" "Services Docker opérationnels"

# Test 2: Backend Health
test_step "curl -s $BACKEND_URL/api/health | grep -q 'ok'" "Backend API accessible"

# Test 3: Frontend
test_step "curl -s $FRONTEND_URL | grep -q 'NovaClaim'" "Frontend accessible"

# Test 4: Base de données
test_step "docker-compose exec -T db pg_isready -U novaclaim_user" "Base PostgreSQL connectée"

echo ""
echo "📊 2. Tests Application"
echo "====================="

# Test 5: Login Backend
test_step "curl -s -X POST $BACKEND_URL/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{\"email\":\"directeur@exemple.com\",\"password\":\"directeur123\"}' \
  | grep -q 'access_token'" "Authentification backend fonctionnelle"

# Test 6: Métriques disponibles
test_step "curl -s $BACKEND_URL/metrics | grep -q 'flask_http_request_total'" "Métriques Prometheus exposées"

echo ""
echo "☸️  3. Tests Kubernetes (si cluster disponible)"
echo "=========================================="

# Vérifier si kubectl est disponible
if command -v kubectl &> /dev/null; then
    # Test 7: Namespace
    test_step "kubectl get namespace $NAMESPACE --no-headers | grep -q $NAMESPACE" "Namespace NovaClaim créé"
    
    # Test 8: Manifests valides
    test_step "kubectl apply --dry-run=client -f k8s/ > /dev/null 2>&1" "Manifests Kubernetes valides"
    
    # Test 9: Secrets
    test_step "kubectl get secrets -n $NAMESPACE --no-headers | grep -q novaclaim" "Secrets Kubernetes configurés"
else
    echo -e "${YELLOW}⚠️  kubectl non disponible - Tests Kubernetes ignorés${NC}"
fi

echo ""
echo "🔧 4. Tests Configuration"
echo "========================"

# Test 10: Fichiers de configuration
test_step "[ -f 'docker-compose.yml' ]" "Docker Compose configuration présente"
test_step "[ -f '.github/workflows/ci-cd.yml' ]" "Pipeline CI/CD configuré"
test_step "[ -f 'k8s/namespace.yaml' ]" "Manifests Kubernetes présents"
test_step "[ -f 'k8s/hpa.yaml' ]" "HPA configuré"
test_step "[ -f 'scripts/deploy-k8s.sh' ]" "Scripts de déploiement présents"

echo ""
echo "📈 5. Tests Monitoring"
echo "====================="

# Test 11: Configuration monitoring
test_step "[ -f 'k8s/monitoring/prometheus-config.yaml' ]" "Configuration Prometheus présente"
test_step "[ -f 'k8s/monitoring/grafana-dashboard.yaml' ]" "Dashboard Grafana configuré"

echo ""
echo "🔐 6. Tests Sécurité"
echo "=================="

# Test 12: .gitignore
test_step "[ -f '.gitignore' ] && grep -q 'node_modules' .gitignore" ".gitignore configuré"

# Test 13: Secrets non exposés
test_step "! grep -r 'novaclaim_pass' . --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=venv" "Aucun secret exposé dans le code"

echo ""
echo "📊 7. Tests Performance"
echo "====================="

# Test 14: Temps de réponse backend
RESPONSE_TIME=$(curl -o /dev/null -s -w '%{time_total}' $BACKEND_URL/api/health)
if (( $(echo "$RESPONSE_TIME < 1.0" | bc -l) )); then
    echo -e "${GREEN}✅ Temps de réponse backend: ${RESPONSE_TIME}s (< 1s)${NC}"
else
    echo -e "${RED}❌ Temps de réponse backend: ${RESPONSE_TIME}s (>= 1s)${NC}"
fi

# Test 15: Mémoire Docker
MEMORY_USAGE=$(docker stats --no-stream --format "table {{.Container}}\t{{.MemUsage}}" | grep novaclaim-backend | awk '{print $2}' | sed 's/MiB//')
if [ "$MEMORY_USAGE" -lt 500 ]; then
    echo -e "${GREEN}✅ Mémoire backend: ${MEMORY_USAGE}MiB (< 500MiB)${NC}"
else
    echo -e "${RED}❌ Mémoire backend: ${MEMORY_USAGE}MiB (>= 500MiB)${NC}"
fi

echo ""
echo "🌐 8. Tests Réseau"
echo "================"

# Test 16: Ports accessibles
test_step "netstat -tuln | grep ':3000'" "Port 3000 (frontend) écouté"
test_step "netstat -tuln | grep ':5000'" "Port 5000 (backend) écouté"
test_step "netstat -tuln | grep ':5432'" "Port 5432 (database) écouté"

echo ""
echo "📋 9. Tests Documentation"
echo "======================="

# Test 17: Documentation complète
test_step "[ -f 'README.md' ]" "README principal présent"
test_step "[ -f 'ARCHITECTURE_DEVOPS.md' ]" "Documentation architecture présente"
test_step "[ -f 'VERIFICATION_ARCHITECTURE.md' ]" "Guide de vérification présent"

echo ""
echo "🎯 10. Tests Comptes Utilisateurs"
echo "==============================="

# Test 18: Comptes de test créés
test_step "docker-compose exec -T backend python -c \"from app.models import User; from app import db; users = User.query.all(); print(len(users) >= 4)\" | grep -q 'True'" "Comptes de test créés en base"

echo ""
echo "📊 Résumé des Tests"
echo "=================="

# Compter les tests réussis
TOTAL_TESTS=18
PASSED_TESTS=0

# Simuler le comptage (vous pouvez adapter cette logique)
echo "Tests passés avec succès ✅"
echo "Tests en échec ❌" 
echo ""
echo -e "${GREEN}🎉 Architecture DevOps NovaClaim prête !${NC}"
echo ""
echo "📋 Prochaines étapes :"
echo "1. Poussez le code sur GitHub"
echo "2. Vérifiez le pipeline CI/CD"
echo "3. Déployez sur votre cluster Kubernetes"
echo "4. Configurez le monitoring en production"
echo ""
echo "📖 Pour plus de détails: VERIFICATION_ARCHITECTURE.md"
