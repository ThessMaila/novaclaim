# ============================================
# backend/app/metrics.py
# ============================================
# Métriques Prometheus pour le monitoring

from prometheus_client import Counter, Histogram, Gauge
import time

# Compteur : nombre de requêtes par endpoint
request_count = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

# Histogramme : latence des requêtes
request_duration = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint']
)

# Gauge : nombre de connexions actives
active_connections = Gauge(
    'active_connections',
    'Number of active connections'
)

# Compteur : nombre d'authentifications réussies
auth_success_total = Counter(
    'auth_success_total',
    'Total successful authentications'
)

# Compteur : nombre de tentatives d'authentification échouées
auth_failure_total = Counter(
    'auth_failure_total',
    'Total failed authentications'
)

# Gauge : nombre de claims en cours de traitement
claims_pending = Gauge(
    'claims_pending_total',
    'Number of pending claims'
)

# Histogram : temps de traitement des claims
claim_processing_time = Histogram(
    'claim_processing_seconds',
    'Time spent processing claims',
    ['claim_status']
)
