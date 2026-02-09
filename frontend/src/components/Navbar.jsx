// ============================================
// frontend/src/components/Navbar.jsx
// ============================================
// Barre de navigation

import { useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useContext(AuthContext)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  // Si pas connecté, afficher juste le logo
  if (!isAuthenticated) {
    return (
      <nav className="navbar">
        <div className="navbar-container">
          <Link to="/" className="navbar-brand">
            📋 NovaClaim
          </Link>
        </div>
      </nav>
    )
  }

  // Si connecté, afficher la navigation selon le rôle
  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          📋 NovaClaim
        </Link>

        <div className="navbar-menu">
          {/* Navigation par rôle */}
          {user.role === 'STUDENT' && (
            <Link to="/student" className="nav-link">Mon Tableau de Bord</Link>
          )}
          {user.role === 'TEACHER' && (
            <Link to="/teacher" className="nav-link">Mes Réclamations</Link>
          )}
          {user.role === 'SCOLARITE' && (
            <Link to="/scolarite" className="nav-link">Réclamations Reçues</Link>
          )}
          {user.role === 'DA' && (
            <Link to="/da" className="nav-link">Toutes les Réclamations</Link>
          )}

          {/* Infos utilisateur */}
          <span className="user-info">
            {user.first_name} {user.last_name} ({user.role})
          </span>

          {/* Logout */}
          <button onClick={handleLogout} className="btn-logout">
            Déconnexion
          </button>
        </div>
      </div>
    </nav>
  )
}
