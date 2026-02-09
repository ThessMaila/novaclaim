// ============================================
// frontend/src/pages/LoginStudent.jsx
// ============================================
// Page login pour les ÉTUDIANTS (INE + Password)

import { useState, useContext } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Login.css'

export default function LoginStudent() {
  const [ine, setIne] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useContext(AuthContext)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Appel API login avec INE
      const response = await axios.post(
        'http://localhost:5000/api/auth/login',
        { ine, password }
      )

      // Sauvegarder token et user
      const token = response.data.access_token
      const user = response.data.user
      
      login(token, user)
      const path = { STUDENT: '/student', TEACHER: '/teacher', SCOLARITE: '/scolarite', DA: '/da' }[user.role]
      navigate(path || '/')
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-wrapper">
        <h1>Connexion Étudiant</h1>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="ine">INE</label>
            <input
              type="text"
              id="ine"
              className="form-input"
              placeholder="N00000000001"
              value={ine}
              onChange={(e) => setIne(e.target.value.toUpperCase())}
              disabled={loading}
              required
            />
            <small className="form-hint">
              Format: N suivi de 12 chiffres (ex: N110544346746)
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="password">Mot de passe</label>
            <input
              type="password"
              id="password"
              className="form-input"
              placeholder="Entrez votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button
            type="submit"
            className="login-btn"
            disabled={loading}
          >
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        <div className="login-footer">
          <p>
            <Link to="/login" className="back-link">
              &larr; Retour au choix de connexion
            </Link>
          </p>
          <p className="help-text">
            Vous n'avez pas reçu votre INE ? Contactez la Scolarité
          </p>
        </div>
      </div>
    </div>
  )
}
