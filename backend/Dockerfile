FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Installer les dépendances système utiles
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential gcc libpq-dev curl \
    && rm -rf /var/lib/apt/lists/*

# Copier requirements et installer
COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copier le code
COPY . /app

EXPOSE 5000

# Utiliser le module-level app défini dans backend/main.py
CMD ["gunicorn", "main:app", "-b", "0.0.0.0:5000", "-w", "4"]
# ============================================
# DOCKERFILE - BACKEND FLASK
# ============================================

# Image de base : Python 3.11 slim (léger)
FROM python:3.11-slim

# Répertoire de travail
WORKDIR /app

# Copier les requirements
COPY requirements.txt .

# Installer les dépendances Python
# --no-cache-dir = économiser l'espace disque
RUN pip install --no-cache-dir -r requirements.txt

# Copier tout le code
COPY . .

# Exposer le port 5000
EXPOSE 5000

# Commande de démarrage
CMD ["python", "main.py"]