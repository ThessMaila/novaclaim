# ============================================
# NOVACLAIM DEPLOYMENT SCRIPT
# ============================================
# Run from project root
# PS C:\Users\jessi\OneDrive\Documents\NovaClaim>

Write-Host "==== NOVACLAIM DEPLOYMENT ==== " -ForegroundColor Green
Write-Host "Location: $(Get-Location)" -ForegroundColor Yellow

# Verify at root
if (-not (Test-Path "docker-compose.yml")) {
    Write-Host "ERROR: docker-compose.yml not found" -ForegroundColor Red
    Write-Host "Navigate to: C:\Users\jessi\OneDrive\Documents\NovaClaim" -ForegroundColor Yellow
    exit 1
}

Write-Host "OK - Correct location" -ForegroundColor Green
Write-Host ""

# Menu
Write-Host "SELECT AN OPTION:" -ForegroundColor Cyan
Write-Host "1 = Docker Compose (local)" -ForegroundColor White
Write-Host "2 = Kubernetes (Minikube)" -ForegroundColor White
Write-Host "3 = Cleanup (stop services)" -ForegroundColor White
Write-Host "4 = View logs" -ForegroundColor White

$choice = Read-Host "Choice (1-4)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "=== DOCKER COMPOSE DEPLOYMENT ===" -ForegroundColor Cyan
        Write-Host ""
        
        Write-Host "Step 1 - Building images..." -ForegroundColor Yellow
        docker-compose build --no-cache
        
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Build failed" -ForegroundColor Red
            exit 1
        }
        
        Write-Host ""
        Write-Host "Step 2 - Starting services..." -ForegroundColor Yellow
        docker-compose up -d
        
        Write-Host ""
        Write-Host "Step 3 - Waiting for Postgres (~15 seconds)..." -ForegroundColor Yellow
        Start-Sleep -Seconds 15
        
        Write-Host ""
        Write-Host "Step 4 - Initialize database..." -ForegroundColor Yellow
        docker-compose exec -T backend flask --app main init-db
        
        Write-Host ""
        Write-Host "=== DEPLOYMENT COMPLETE ===" -ForegroundColor Green
        Write-Host ""
        Write-Host "Access:" -ForegroundColor Cyan
        Write-Host "  Frontend  : http://localhost:3000" -ForegroundColor White
        Write-Host "  Backend   : http://localhost:5000/api/health" -ForegroundColor White
        Write-Host "  Prometheus: http://localhost:9090" -ForegroundColor White
        Write-Host "  Grafana   : http://localhost:3001" -ForegroundColor White
        Write-Host ""
        Write-Host "View logs : docker-compose logs -f backend" -ForegroundColor Yellow
    }
    
    "2" {
        Write-Host ""
        Write-Host "=== KUBERNETES (MINIKUBE) ===" -ForegroundColor Cyan
        Write-Host ""
        
        Write-Host "Step 1 - Starting Minikube..." -ForegroundColor Yellow
        minikube start
        
        Write-Host ""
        Write-Host "Step 2 - Configure Docker daemon..." -ForegroundColor Yellow
        & minikube -p minikube docker-env --shell powershell | Invoke-Expression
        
        Write-Host ""
        Write-Host "Step 3 - Build images..." -ForegroundColor Yellow
        docker build -t novaclaim/backend:latest ./backend
        docker build -t novaclaim/frontend:latest ./frontend
        
        Write-Host ""
        Write-Host "Step 4 - Apply Kubernetes manifests..." -ForegroundColor Yellow
        kubectl apply -f k8s/namespace.yaml
        kubectl apply -f k8s/secrets.yaml
        kubectl apply -f k8s/configmap.yaml
        kubectl apply -f k8s/postgres-statefulset.yaml
        kubectl apply -f k8s/backend-deployment.yaml
        kubectl apply -f k8s/frontend-deployment.yaml
        kubectl apply -f k8s/prometheus.yaml
        kubectl apply -f k8s/grafana.yaml
        
        Write-Host ""
        Write-Host "Step 5 - Wait for Pods (10-30 seconds)..." -ForegroundColor Yellow
        kubectl get pods -n novaclaim -w
        
        Write-Host ""
        Write-Host "Step 6 - Initialize database..." -ForegroundColor Yellow
        kubectl exec -n novaclaim deploy/backend -- flask --app main init-db
        
        Write-Host ""
        Write-Host "=== KUBERNETES COMPLETE ===" -ForegroundColor Green
        Write-Host ""
        Write-Host "Access:" -ForegroundColor Cyan
        Write-Host "  minikube service frontend -n novaclaim" -ForegroundColor White
    }
    
    "3" {
        Write-Host ""
        Write-Host "=== CLEANUP ===" -ForegroundColor Yellow
        Write-Host ""
        
        Write-Host "Stopping Docker..." -ForegroundColor Yellow
        docker-compose down -v
        
        Write-Host ""
        Write-Host "Cleaning Kubernetes..." -ForegroundColor Yellow
        kubectl delete namespace novaclaim --ignore-not-found=true
        
        Write-Host ""
        Write-Host "Cleanup complete" -ForegroundColor Green
    }
    
    "4" {
        Write-Host ""
        Write-Host "=== LOGS ===" -ForegroundColor Yellow
        Write-Host ""
        docker-compose logs -f backend
    }
    
    default {
        Write-Host "Invalid choice" -ForegroundColor Red
        exit 1
    }
}
