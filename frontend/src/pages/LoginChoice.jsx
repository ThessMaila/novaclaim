// ============================================
// frontend/src/pages/LoginChoice.jsx
// ============================================
// Page pour choisir le type de connexion

import { useNavigate } from 'react-router-dom'
import '../styles/LoginChoice.css'

export default function LoginChoice() {
  const navigate = useNavigate()

  return (
    <div className="login-choice-container">
      <div className="choice-wrapper">
        <h1>NovaClaim - Portail de Connexion</h1>
        <p className="subtitle">Sélectionnez votre type d'accès</p>

        <div className="choice-buttons">
          {/* Etudiant */}
          <button
            className="choice-btn student-btn"
            onClick={() => navigate('/login/student')}
          >
            <div className="choice-icon">👤</div>
            <h2>Accès Étudiant</h2>
            <p>Se connecter avec votre INE</p>
            <span className="choice-hint">Format: N00000000000</span>
          </button>

          {/* Staff */}
          <button
            className="choice-btn staff-btn"
            onClick={() => navigate('/login/staff')}
          >
            <div className="choice-icon">👨‍💼</div>
            <h2>Accès Staff</h2>
            <p>Scolarité, Professeur, Directeur</p>
            <span className="choice-hint">Email + Mot de passe</span>
          </button>
        </div>

        <div className="help-section">
          <p>
            <strong>Vous êtes étudiant ?</strong> Utilisez l'INE reçu par la Scolarité
          </p>
          <p>
            <strong>Vous êtes staff ?</strong> Utilisez vos identifiants email
          </p>
        </div>
      </div>
    </div>
  )
}
