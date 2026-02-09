# Analyse détaillée du projet NovaClaim – Logique sans modification

**Projet :** NovaClaim – Gestion des réclamations académiques IBAM  
**Chemin :** `C:\Users\jessi\OneDrive\Documents\NovaClaim`  
**Objectif :** Comprendre l’architecture, la logique métier, les flux de données et les rôles.

---

## 1. Contexte et objectif métier

- **Contexte :** Application web pour gérer les **demandes de réclamation** des étudiants à l’IBAM (notes, justificatifs, workflow multi-acteurs).
- **Acteurs :** Étudiant, Scolarité, Enseignant, Directeur Académique (DA).
- **Principe :** Une réclamation suit un **parcours défini** (soumission → vérification recevabilité → assignation à un enseignant → examen → décision → information de l’étudiant). Chaque acteur ne voit et ne fait que ce que son rôle autorise.

---

## 2. Architecture globale (N-tiers + DevOps)

```
┌─────────────────┐     HTTP/JSON      ┌─────────────────┐     SQLAlchemy      ┌─────────────────┐
│    Frontend      │  ←──────────────→  │    Backend       │  ←──────────────→   │   PostgreSQL    │
│  React (Vite)    │   CORS, JWT       │  Flask (Python)  │   ORM               │   Base de données│
│  Port 3000       │                   │  Port 5000       │                     │   Port 5432      │
└─────────────────┘                   └─────────────────┘                     └─────────────────┘
        │                                      │
        │                                      │ /metrics
        │                                      ▼
        │                              ┌─────────────────┐
        │                              │   Prometheus    │
        │                              │   Grafana       │
        └──────────────────────────────┴─────────────────┘
```

- **Frontend :** Application React (certaines pages en JSX, ex. `DADashboard.jsx`). Utilise un contexte d’auth (`AuthContext`), des appels Axios vers l’API, et des routes par rôle (étudiant, scolarité, enseignant, DA).
- **Backend :** Flask avec **blueprints** : `auth` (login, création d’étudiants), `claims` (CRUD et workflow des réclamations), `users` (liste étudiants/enseignants, création étudiants alternative). Base de données gérée par **SQLAlchemy** (tables créées via `db.create_all()`).
- **Base de données :** PostgreSQL. Connexion via variable d’environnement `DATABASE_URL` (ex. dans Docker : `postgresql://novaclaim_user:novaclaim_pass@db:5432/novaclaim_db`).
- **Conteneurisation :** `docker-compose.yml` définit 3 services (db, backend, frontend). Le frontend est servi par Nginx (build Vite). Le backend monte le code en volume pour le dev.

---

## 3. Modèles de données (logique métier)

### 3.1 Tables et rôles

- **`users`** : Tous les utilisateurs (étudiants, scolarité, enseignants, DA).
  - **Étudiants :** identifiés par `ine` (unique), `email` peut être nul. Créés par la Scolarité (via `/api/auth/create-student` ou `/api/users/create-student`).
  - **Personnel :** identifiés par `email`, rôle parmi `SCOLARITE`, `TEACHER`, `DA`.
- **`courses`** : Cours (code, nom, crédits), liés à un enseignant (`teacher_id`).
- **`grades`** : Notes (étudiant, cours, valeur). Utilisables pour croiser avec les réclamations.
- **`claims`** : Cœur métier. Une réclamation = une demande d’un étudiant avec :
  - Qui : `student_id`, `student_ine` (dénormalisé).
  - Quoi : `subject`, `description`, `context`, infos cours (`course_code`, `course_name`), filière, niveau, enseignant du module.
  - Notes : `current_grade`, `expected_grade`, `corrected_grade`.
  - **Statut** : `status` (SUBMITTED, REVIEWING, TEACHER_REVIEW, DA_REVIEW, APPROVED, REJECTED).
  - **Assignation :** `teacher_id` = enseignant à qui le DA a assigné la demande.
  - **Commentaires par rôle :** `scolarite_comment`, `teacher_comment`, `da_comment`, `da_final_comment`.
  - **Pièces jointes :** originale (`attachment_*`) et copie corrigée (`corrected_attachment_*`).
  - **Timestamps :** `submitted_at`, `scolarite_reviewed_at`, `teacher_assigned_at`, `teacher_reviewed_at`, `da_reviewed_at`, `finalized_at`.
- **`claim_notes`** : Historique d’actions (qui a fait quoi, quand) pour la traçabilité.

### 3.2 Logique des statuts

Le **workflow** est porté par les transitions de `status` et les **rôles autorisés** à les déclencher (voir section 5).

---

## 4. Authentification et autorisation

### 4.1 Double mode de connexion

- **Étudiants :** Connexion avec **INE + mot de passe** (mot de passe souvent généré à la création du compte).
- **Personnel (Scolarité, Enseignant, DA) :** Connexion avec **email + mot de passe**.

Une seule route **`POST /api/auth/login`** gère les deux cas : le corps contient soit `{ ine, password }`, soit `{ email, password }`. Le backend retrouve l’utilisateur puis vérifie le mot de passe (Werkzeug) et émet un **JWT** (access_token, refresh_token) et les infos utilisateur (id, rôle, first_name, last_name, ine ou email).

### 4.2 Création des comptes étudiants

- **`POST /api/auth/create-student`** (réservé Scolarité, JWT requis) : corps `first_name`, `last_name`. Le backend génère un INE unique (N + 12 chiffres) et un mot de passe aléatoire. L’étudiant n’a pas d’email en base.
- **`POST /api/users/create-student`** (Scolarité) : corps avec `ine`, `first_name`, `last_name`, `email`, `password`. Autre contrat, permet un étudiant avec email.

Les deux coexistent ; selon l’interface utilisée (Scolarité), l’un ou l’autre est appelé.

### 4.3 Contrôle d’accès (RBAC)

- **Backend :** Décorateurs sur les routes :
  - `@token_required` : vérifie la présence et validité du JWT.
  - `@role_required('STUDENT')`, `@role_required('DA')`, etc. : vérifie que le rôle dans le JWT est autorisé.
- Le JWT est créé avec `additional_claims={'role': user.role, ...}` ; `get_jwt()` permet de lire le rôle dans les décorateurs.
- **Frontend :** Le token est stocké (ex. `localStorage`). Les requêtes envoient `Authorization: Bearer <token>`. Les routes/dashboards sont protégés selon le rôle (ex. accès au DADashboard réservé au DA).

---

## 5. Workflow des réclamations (logique des transitions)

La **machine à états** est implémentée dans **`PATCH /api/claims/<id>`** (`update_claim`). Seul le **nouveau statut** et le **rôle** de l’appelant déterminent ce qui est mis à jour et qui a le droit d’agir.

| Nouveau statut     | Rôle autorisé | Action côté backend |
|--------------------|---------------|----------------------|
| **REVIEWING**      | SCOLARITE     | Enregistre `scolarite_reviewed_at`, `scolarite_comment`. Demande considérée recevable, envoyée “vers le DA”. |
| **REVIEWING**      | DA            | Enregistre `da_reviewed_at`, `da_final_comment`. DA renvoie la demande à la scolarité. |
| **REJECTED**       | SCOLARITE     | (via même PATCH) Rejet recevabilité. |
| **TEACHER_REVIEW** | DA            | Enregistre `teacher_id`, `teacher_assigned_at`, `da_comment`. Assignation à un enseignant. |
| **DA_REVIEW**      | TEACHER       | Enregistre `teacher_reviewed_at`, `teacher_comment`, `corrected_grade`. Enseignant a traité, renvoie au DA. |
| **APPROVED**       | TEACHER ou DA | Enregistre commentaire et note corrigée si besoin, `finalized_at`. Clôture positive. |
| **REJECTED**       | TEACHER ou DA | Enregistre commentaire, `finalized_at`. Clôture négative. |

Après chaque transition, **EmailService** peut être appelé (notification loggée en console ; pas d’envoi SMTP réel dans l’implémentation actuelle).

Flux typique :

1. **Étudiant** crée la réclamation → **SUBMITTED** (POST /api/claims avec pièce jointe optionnelle).
2. **Scolarité** vérifie → **REVIEWING** (recevable) ou **REJECTED** (non recevable).
3. **DA** assigne un enseignant → **TEACHER_REVIEW** (teacher_id renseigné).
4. **Enseignant** traite → **APPROVED** ou **REJECTED** (éventuellement avec copie corrigée), ou transition vers **DA_REVIEW** si le flux prévoit un passage par le DA avant clôture.
5. **DA** peut renvoyer à la scolarité → **REVIEWING** avec `da_final_comment`.
6. **Scolarité** (ou DA/Enseignant selon le flux) finalise → **APPROVED** / **REJECTED**, puis l’étudiant est notifié (email loggé).

---

## 6. API – Résumé des routes et de la logique

### 6.1 Auth (`/api/auth`)

- **POST /login** : Connexion INE+password ou email+password ; retourne tokens + user.
- **POST /create-student** : Création étudiant (Scolarité uniquement), INE et mot de passe générés.
- **POST /register** : Inscription des rôles TEACHER, SCOLARITE, DA (pas STUDENT).
- **GET /me** : Utilisateur courant (JWT).

### 6.2 Claims (`/api/claims`)

- **POST /** : Création réclamation (STUDENT), JSON ou multipart (fichier).
- **GET /** : Liste filtrée par statut ; filtrage par rôle (étudiant = ses réclamations, enseignant = celles où teacher_id = lui, Scolarité/DA = toutes selon filtre).
- **GET /my-claims** : Liste des réclamations de l’étudiant connecté.
- **GET /teacher** : Réclamations assignées à l’enseignant (teacher_id = user).
- **GET /all** : Toutes les réclamations (DA), avec champs enrichis (teacher_id, teacher_name, filière, commentaires, pièces jointes).
- **GET /:id** : Détail d’une réclamation.
- **PATCH /:id** : Mise à jour du statut et des commentaires (logique de la section 5).
- **GET /:id/attachment** : Téléchargement pièce jointe originale (contrôle d’accès selon rôle/étudiant).
- **GET /:id/corrected-attachment** : Téléchargement copie corrigée.
- **POST /:id/corrected-attachment** : Upload copie corrigée (TEACHER, et seulement l’enseignant assigné : `claim.teacher_id == user_id`).

### 6.3 Users (`/api/users`)

- **POST /create-student** : Création étudiant avec INE, email, mot de passe (Scolarité).
- **GET /students** : Liste des étudiants (Scolarité).
- **GET /teachers** : Liste des enseignants (DA) – utilisée par le DA pour le dropdown d’assignation.
- **GET /me** : Profil courant.
- **PATCH /:id**, **DELETE /:id** : Modification / suppression étudiant (Scolarité).

---

## 7. Frontend – Logique des écrans (exemple DA)

Le **DADashboard** illustre bien la logique côté client :

1. **Chargement des données**
   - Au montage : `fetchTeachers()` (GET /api/users/teachers) pour remplir la liste d’enseignants.
   - Quand le filtre de statut change : `fetchAllClaims()` soit GET /api/claims/all (filtre “ALL”), soit GET /api/claims?status=… pour un statut donné.

2. **Affichage**
   - Liste de cartes (une par réclamation). Chaque carte affiche sujet, INE, date, filière/niveau, badge de statut.
   - Pour les réclamations en **REVIEWING** : bloc “À assigner à un enseignant” avec bouton “Assigner maintenant”, puis formulaire **inline** (sélecteur d’enseignant, remarques, boutons Annuler / Assigner). Pas de changement d’onglet.

3. **Assignation**
   - Clic “Assigner” → **PATCH /api/claims/:id** avec `status: 'TEACHER_REVIEW'`, `teacher_id`, `da_comment`. Puis rafraîchissement de la liste.

4. **Décision finale (DA_REVIEW)**
   - Pour les réclamations en DA_REVIEW, le DA peut “Transmettre à la scolarité” : PATCH avec `status: 'REVIEWING'` et `da_final_comment`. La demande revient ainsi dans le flux Scolarité.

5. **Détail**
   - En cliquant sur une carte, on peut déplier le détail (description, motif, pièces jointes, boutons télécharger original/corrigée, formulaire de transmission à la scolarité si DA_REVIEW).

6. **Auth**
   - Le composant utilise `AuthContext` (user, logout). Le token est lu depuis `localStorage` et envoyé dans les en-têtes Axios. Les URLs d’API sont en dur (ex. `http://localhost:5000/api/...`) ; en production une variable d’environnement (ex. VITE_API_URL) serait préférable.

La **logique** est donc : un seul écran pour le DA, avec liste, filtres, assignation directe dans la liste, et détail en expansion, sans navigation vers un autre onglet pour assigner.

---

## 8. Déploiement et DevOps

- **Docker Compose :** Définit db (PostgreSQL 15), backend (Flask, dépend de db), frontend (build Vite + Nginx). Variables d’environnement pour DATABASE_URL, JWT_SECRET_KEY, CORS_ORIGINS. Volume `db_data` pour la persistance PostgreSQL.
- **Kubernetes :** Dossier `k8s/` (namespace, deployments, services, configmap, secrets, ingress, Prometheus, Grafana) pour un déploiement type cluster.
- **CI/CD :** Workflow GitHub Actions (build images backend/frontend, tests placeholder, push vers registre).
- **Monitoring :** Route `/metrics` (Prometheus) et `/api/health` (santé) côté backend.

---

## 9. Flux de données résumés

1. **Connexion**  
   Frontend envoie INE+password ou email+password → Backend vérifie, émet JWT → Frontend stocke token et user, redirige vers le dashboard du rôle.

2. **Création d’une réclamation**  
   Étudiant remplit le formulaire (sujet, description, cours, notes, filière, niveau, justificatif optionnel) → POST /api/claims (multipart si fichier) → Backend crée la réclamation en SUBMITTED, optionnellement notifie (email loggé).

3. **Assignation par le DA**  
   DA choisit une réclamation en REVIEWING, sélectionne un enseignant et envoie → PATCH /api/claims/:id (TEACHER_REVIEW, teacher_id, da_comment) → Backend met à jour claim et notifie l’enseignant (log).

4. **Traitement par l’enseignant**  
   Enseignant consulte ses réclamations (GET /api/claims/teacher), valide ou rejette, éventuellement uploade la copie corrigée (POST corrected-attachment) puis PATCH (APPROVED/REJECTED, teacher_comment, corrected_grade) → Backend finalise et notifie (log).

5. **Consultation par l’étudiant**  
   GET /api/claims/my-claims et GET /api/claims/:id pour le détail et la timeline (dates, commentaires, statut, note corrigée).

---

## 10. Fichiers clés (référence rapide)

| Rôle / thème        | Fichiers principaux |
|---------------------|---------------------|
| Modèles             | `backend/app/models.py` |
| Workflow / API      | `backend/app/claims/routes.py` |
| Auth                | `backend/app/auth/routes.py`, `backend/app/utils/decorators.py` |
| Utilisateurs        | `backend/app/users/routes.py` |
| Config              | `backend/app/config.py`, `backend/app/__init__.py` |
| Notifications       | `backend/app/services/email_service.py` |
| Frontend DA         | `frontend/src/pages/DADashboard.jsx` |
| Styles              | `frontend/src/styles/Dashboard.css` |
| Déploiement         | `docker-compose.yml`, `k8s/*` |

---

Cette analyse décrit la **logique** du projet NovaClaim telle qu’elle ressort du code (modèles, routes, workflow, rôles, frontend) **sans proposer de modification** du code.
