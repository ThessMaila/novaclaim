import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, AuthContext } from './context/AuthContext'
import { useContext } from 'react'
import Navbar from './components/Navbar'
import LoginPage from './pages/LoginPage'
import StudentDashboard from './pages/StudentDashboard'
import TeacherDashboard from './pages/TeacherDashboard'
import ScolariteDashboard from './pages/ScolariteDashboard'
import DADashboard from './pages/DADashboard'
import './App.css'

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
      <Navbar />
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
        <Route path="/student" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/teacher" element={<ProtectedRoute allowedRoles={['TEACHER']}><TeacherDashboard /></ProtectedRoute>} />
        <Route path="/scolarite" element={<ProtectedRoute allowedRoles={['SCOLARITE']}><ScolariteDashboard /></ProtectedRoute>} />
        <Route path="/da" element={<ProtectedRoute allowedRoles={['DA']}><DADashboard /></ProtectedRoute>} />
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
