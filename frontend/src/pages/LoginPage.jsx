// Page de connexion unique : slider Personnel | Étudiant, fond blanc, pas d'inscription
import { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/LoginPage.css'

export default function LoginPage() {
  const [isPersonnel, setIsPersonnel] = useState(true)
  const [email, setEmail] = useState('')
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
      const payload = isPersonnel ? { email, password } : { ine, password }
      const response = await axios.post(
        'http://localhost:5000/api/auth/login',
        payload
      )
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
    <div className="login-page">
      <div className="login-container">
        <div className="login-box">
          <h1>NovaClaim</h1>
          <p className="subtitle">Gestion des réclamations IBAM</p>

          <div className="toggle-buttons">
            <button
              type="button"
              className={`toggle-btn ${isPersonnel ? 'active' : ''}`}
              onClick={() => { setIsPersonnel(true); setError(''); }}
            >
              Personnel
            </button>
            <button
              type="button"
              className={`toggle-btn ${!isPersonnel ? 'active' : ''}`}
              onClick={() => { setIsPersonnel(false); setError(''); }}
            >
              Étudiant
            </button>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {isPersonnel ? (
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  className="form-input"
                  placeholder="exemple@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="ine">INE</label>
                <input
                  type="text"
                  id="ine"
                  className="form-input"
                  placeholder="N00000000000"
                  value={ine}
                  onChange={(e) => setIne(e.target.value.toUpperCase())}
                  disabled={loading}
                  required
                />
              </div>
            )}
            <div className="form-group">
              <label htmlFor="password">Mot de passe</label>
              <input
                type="password"
                id="password"
                className="form-input"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
            </div>
            {error && <div className="error-message">{error}</div>}
            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <p className="login-info">
            {isPersonnel ? 'Personnel : Scolarité, Professeur, Directeur (email + mot de passe)' : 'Étudiant : INE et mot de passe fournis par la Scolarité'}
          </p>
        </div>
      </div>
    </div>
  )
}
