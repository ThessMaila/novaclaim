import React from 'react';
import { AuthContext } from '../context/AuthContext';
import './EnterpriseTheme.css';

const EnterpriseLayout = ({ children, title, userRole }) => {
  const { user, logout } = React.useContext(AuthContext);

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Tableau de bord',
      icon: '📊',
      path: userRole === 'STUDENT' ? '/student' : 
              userRole === 'TEACHER' ? '/teacher' : 
              userRole === 'SCOLARITE' ? '/scolarite' : '/da'
    },
    {
      id: 'claims',
      label: 'Réclamations',
      icon: '📋',
      path: userRole === 'STUDENT' ? '/student' : 
              userRole === 'TEACHER' ? '/teacher' : 
              userRole === 'SCOLARITE' ? '/scolarite' : '/da'
    },
    ...(userRole === 'DA' ? [{
      id: 'users',
      label: 'Utilisateurs',
      icon: '👥',
      path: '/da'
    }] : []),
    ...(userRole === 'SCOLARITE' ? [{
      id: 'students',
      label: 'Étudiants',
      icon: '🎓',
      path: '/scolarite'
    }] : [])
  ];

  const getRoleDisplayName = (role) => {
    const roleNames = {
      'STUDENT': 'Étudiant',
      'TEACHER': 'Enseignant',
      'SCOLARITE': 'Scolarité',
      'DA': 'Directeur Académique'
    };
    return roleNames[role] || role;
  };

  return (
    <div className="enterprise-layout">
      {/* Sidebar */}
      <div className="enterprise-sidebar">
        <div className="sidebar-logo">
          <div className="logo-content">
            <div className="logo-icon">N</div>
            <div className="logo-text">NovaClaim</div>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <a
              key={item.id}
              href={item.path}
              className={`nav-item ${window.location.pathname.includes(item.id) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        
        <div style={{ marginTop: 'auto', padding: 'var(--space-lg)' }}>
          <div className="nav-item" onClick={logout} style={{ cursor: 'pointer' }}>
            <span className="nav-icon">🚪</span>
            <span>Déconnexion</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="enterprise-main">
        {/* Header */}
        <header className="main-header">
          <div>
            <h1 className="header-title">{title}</h1>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: 'var(--space-xs)' }}>
              {getRoleDisplayName(userRole)}
            </div>
          </div>
          
          <div className="header-actions">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                {user?.first_name} {user?.last_name}
              </span>
              <div 
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  background: 'var(--gradient-gold)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  color: 'var(--navy-primary)',
                  fontWeight: '600',
                  fontSize: '0.875rem'
                }}
              >
                {user?.first_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default EnterpriseLayout;
