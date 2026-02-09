# Identifiants de connexion (comptes test)

Après avoir lancé le script d’initialisation (voir ci-dessous), vous pouvez vous connecter avec :

## Personnel (connexion : **Email** + **Mot de passe**)

| Rôle        | Email                   | Mot de passe   |
|------------|--------------------------|----------------|
| Directeur (DA) | directeur@exemple.com  | directeur123   |
| Scolarité      | scolarite@exemple.com  | scolarite123   |
| Professeur     | professeur@exemple.com | professeur123  |

Sur la page de connexion : choisir **« Personnel »**, puis saisir l’email et le mot de passe.

## Étudiants

Les comptes étudiants sont créés par la **Scolarité** (INE au format N00000000000 + mot de passe).  
L’étudiant se connecte avec **« Étudiant »** puis son INE et son mot de passe.

## Créer les comptes en base

À faire une fois (backend + base PostgreSQL démarrés) :

```bash
# Depuis la racine du projet
cd NovaClaim
python backend/init_db.py
```

Ou depuis le dossier backend :

```bash
cd backend
python init_db.py
```

Les 3 comptes personnel (directeur, scolarité, professeur) sont créés. Vous pouvez ensuite vous connecter avec les identifiants ci-dessus.
