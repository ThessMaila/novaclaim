// ============================================
// frontend/src/pages/LoginStaff.jsx
// ============================================
// Page login pour le STAFF (Email + Password)
// Scolarité, Professeurs, Directeur Adjoint

import { useState, useContext } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Login.css'

export default function LoginStaff() {
  const [email, setEmail] = useState('')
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
      // Appel API login avec email
      const response = await axios.post(
        'http://localhost:5000/api/auth/login',
        { email, password }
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
        <h1>Connexion Staff</h1>
        <p className="role-hint">
          Scolarité • Professeur • Directeur Adjoint
        </p>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              className="form-input"
              placeholder="example@univ.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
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
            className="login-btn staff-btn"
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
          <p className="role-info">
            <strong>Rôles:</strong> Scolarité, Professeur, Directeur Adjoint
          </p>
        </div>
      </div>
    </div>
  )
}
