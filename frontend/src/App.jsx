import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, AuthContext } from './context/AuthContext'
import { useContext } from 'react'
import './styles/EnterpriseTheme.css'
// Import components
import EnterpriseDashboard from './pages/EnterpriseDashboard'
import LoginPage from './pages/LoginPage'

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useContext(AuthContext)
  if (!isAuthenticated) return <Navigate to="/login" />
  if (allowedRoles && !allowedRoles.includes(user?.role)) return <Navigate to="/" />
  return children
}

function AppContent() {
  const { isAuthenticated, user } = useContext(AuthContext)
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            isAuthenticated ? (
              user?.role === 'STUDENT' ? <Navigate to="/student" /> :
              user?.role === 'TEACHER' ? <Navigate to="/teacher" /> :
              user?.role === 'SCOLARITE' ? <Navigate to="/scolarite" /> :
              user?.role === 'DA' ? <Navigate to="/da" /> : <Navigate to="/login" />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/student" element={<ProtectedRoute allowedRoles={['STUDENT']}><EnterpriseDashboard userRole="STUDENT" /></ProtectedRoute>} />
        <Route path="/teacher" element={<ProtectedRoute allowedRoles={['TEACHER']}><EnterpriseDashboard userRole="TEACHER" /></ProtectedRoute>} />
        <Route path="/scolarite" element={<ProtectedRoute allowedRoles={['SCOLARITE']}><EnterpriseDashboard userRole="SCOLARITE" /></ProtectedRoute>} />
        <Route path="/da" element={<ProtectedRoute allowedRoles={['DA']}><EnterpriseDashboard userRole="DA" /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
