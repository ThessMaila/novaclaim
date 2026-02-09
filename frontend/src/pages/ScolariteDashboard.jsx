/*
 * ============================================
 * frontend/src/pages/ScolariteDashboard.jsx
 * ============================================
 * Dashboard pour la Scolarité
 * - Vérifier les demandes soumises
 * - Créer des comptes étudiants
 * - Voir toutes les demandes par statut
 */

import { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Dashboard.css'

export default function ScolariteDashboard() {
  const { user, logout } = useContext(AuthContext)
  const [tab, setTab] = useState('claims') // 'claims' ou 'students'
  const [claims, setClaims] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedClaim, setSelectedClaim] = useState(null)
  const [statusFilter, setStatusFilter] = useState('REVIEWING')
  const [showStudentForm, setShowStudentForm] = useState(false)

  const [studentForm, setStudentForm] = useState({
    ine: '',
    firstName: '',
    lastName: '',
    email: '',
    password: ''
  })

  const [verifyForm, setVerifyForm] = useState({
    recevable: null,
    comment: ''
  })

  // Modal et notifications pour la scolarité
  const [scolariteModalOpen, setScolariteModalOpen] = useState(false)
  const [scolariteClaim, setScolariteClaim] = useState(null)
  const [scolariteForm, setScolariteForm] = useState({ recevable: null, comment: '' })
  const [toasts, setToasts] = useState([])

  const openScolariteModal = (claim) => {
    setScolariteClaim(claim)
    setScolariteForm({ recevable: null, comment: claim?.scolarite_comment || '' })
    setScolariteModalOpen(true)
  }

  const closeScolariteModal = () => {
    setScolariteModalOpen(false)
    setScolariteClaim(null)
    setScolariteForm({ recevable: null, comment: '' })
  }

  const showToast = (message, type = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }

  const handleScolariteVerify = async () => {
    if (!scolariteClaim || scolariteForm.recevable === null) {
      setError('Veuillez sélectionner une réponse')
      return
    }

    setLoading(true)
    try {
      const status = scolariteForm.recevable ? 'REVIEWING' : 'REJECTED'
      await axios.patch(
        `http://localhost:5000/api/claims/${scolariteClaim.id}`,
        {
          status,
          scolarite_comment: scolariteForm.comment
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      showToast('Vérification enregistrée', 'success')
      closeScolariteModal()
      await fetchClaims()
    } catch (err) {
      setError('Erreur lors de la vérification')
      showToast('Erreur lors de la vérification', 'error')
    } finally {
      setLoading(false)
    }
  }

  const [editingStudentId, setEditingStudentId] = useState(null)
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: ''
  })
  const [showCreatePassword, setShowCreatePassword] = useState(false)
  const [showEditPassword, setShowEditPassword] = useState(false)

  // Charger les demandes
  useEffect(() => {
    if (tab === 'claims') {
      fetchClaims()
    } else {
      fetchStudents()
    }
  }, [tab, statusFilter])

  const fetchClaims = async () => {
    setLoading(true)
    try {
      const response = await axios.get(
        `http://localhost:5000/api/claims?status=${statusFilter}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )
      setClaims(response.data.claims || [])
    } catch (err) {
      setError('Erreur lors du chargement des demandes')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchStudents = async () => {
    setLoading(true)
    try {
      const response = await axios.get(
        'http://localhost:5000/api/users/students',
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )
      setStudents(response.data.students || [])
    } catch (err) {
      setError('Erreur lors du chargement des étudiants')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyClaim = async () => {
    if (!selectedClaim || verifyForm.recevable === null) {
      setError('Veuillez sélectionner une réponse')
      return
    }

    setLoading(true)
    try {
      const status = verifyForm.recevable ? 'REVIEWING' : 'REJECTED'
      await axios.patch(
        `http://localhost:5000/api/claims/${selectedClaim.id}`,
        {
          status,
          scolarite_comment: verifyForm.comment
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setSelectedClaim(null)
      setVerifyForm({ recevable: null, comment: '' })
      await fetchClaims()
    } catch (err) {
      setError('Erreur lors de la vérification')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateStudent =  async (e) => {
    e.preventDefault()
    setError('')

    if (!studentForm.ine || !studentForm.firstName || !studentForm.lastName) {
      setError('INE, Prénom et Nom sont obligatoires')
      return
    }

    setLoading(true)
    try {
      await axios.post(
        'http://localhost:5000/api/users/create-student',
        {
          ine: studentForm.ine.toUpperCase(),
          first_name: studentForm.firstName,
          last_name: studentForm.lastName,
          email: studentForm.email || '',
          password: studentForm.password || '',
          role: 'STUDENT'
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setStudentForm({ ine: '', firstName: '', lastName: '', email: '', password: '' })
      setShowStudentForm(false)
      await fetchStudents()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création')
    } finally {
      setLoading(false)
    }
  }

  const getStatusLabel = (status) => {
    const labels = {
      'SUBMITTED': 'Soumise',
      'REVIEWING': 'En vérification',
      'TEACHER_REVIEW': 'Examen enseignant',
      'DA_REVIEW': 'Examen DA',
      'APPROVED': 'Approuvée ✓',
      'REJECTED': 'Rejetée ✗'
    }
    return labels[status] || status
  }

  const getStatusColor = (status) => {
    const colors = {
      'SUBMITTED': '#3b82f6',
      'REVIEWING': '#f59e0b',
      'TEACHER_REVIEW': '#8b5cf6',
      'DA_REVIEW': '#ec4899',
      'APPROVED': '#10b981',
      'REJECTED': '#ef4444'
    }
    return colors[status] || '#6b7280'
  }

  const handleEditStudent = (student) => {
    setEditingStudentId(student.id)
    setEditForm({
      firstName: student.first_name || '',
      lastName: student.last_name || '',
      email: student.email || '',
      password: ''
    })
  }

  const handleUpdateStudent = async (studentId) => {
    if (!editForm.firstName || !editForm.lastName || !editForm.email) {
      setError('Tous les champs sont obligatoires')
      return
    }

    setLoading(true)
    try {
      const updatePayload = {
        first_name: editForm.firstName,
        last_name: editForm.lastName,
        email: editForm.email
      }
      if (editForm.password) {
        updatePayload.password = editForm.password
      }

      await axios.patch(
        `http://localhost:5000/api/users/${studentId}`,
        updatePayload,
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setEditingStudentId(null)
      setError('')
      await fetchStudents()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la modification')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteStudent = async (studentId, studentName) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le compte de ${studentName}?\n\nCette action est irréversible.`)) {
      return
    }

    setLoading(true)
    try {
      await axios.delete(
        `http://localhost:5000/api/users/${studentId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setError('')
      await fetchStudents()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadAttachment = async (claimId, type = 'original') => {
    try {
      const endpoint = type === 'corrected' 
        ? `http://localhost:5000/api/claims/${claimId}/corrected-attachment`
        : `http://localhost:5000/api/claims/${claimId}/attachment`

      const response = await axios.get(
        endpoint,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
          responseType: 'blob'
        }
      )
      
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `claim_${claimId}_${type}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.parentNode.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Erreur lors du téléchargement:', err)
      if (err.response?.status === 404) {
        setError(`Aucune ${type === 'corrected' ? 'copie corrigée' : 'pièce jointe'} disponible`)
      } else {
        setError('Impossible de télécharger la pièce jointe')
      }
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>📚 Espace Scolarité</h1>
          <p className="subtitle">Gestion des réclamations et des comptes étudiants</p>
        </div>
        <button className="btn-logout" onClick={logout}>Déconnexion</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Toaster notifications */}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 2000 }}>
        {toasts.map(t => (
          <div key={t.id} style={{ marginBottom: '8px', padding: '10px 14px', borderRadius: 8, backgroundColor: t.type === 'success' ? '#10b981' : '#ef4444', color: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
            {t.message}
          </div>
        ))}
      </div>

      {/* Scolarité modal */}
      {scolariteModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1500 }}>
          <div style={{ width: '95%', maxWidth: '720px', background: '#fff', borderRadius: '10px', padding: '20px', boxShadow: '0 6px 24px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0 }}>Examen de la demande - Scolarité</h3>
            <p style={{ margin: '6px 0 12px' }}><strong>Sujet:</strong> {scolariteClaim?.subject}</p>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontWeight: 600 }}>Cette demande est-elle recevable?</label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button
                  className={`btn-${scolariteForm.recevable === true ? 'success' : 'secondary'}`}
                  onClick={() => setScolariteForm({ ...scolariteForm, recevable: true })}
                >
                  ✅ Oui, recevable
                </button>
                <button
                  className={`btn-${scolariteForm.recevable === false ? 'danger' : 'secondary'}`}
                  onClick={() => setScolariteForm({ ...scolariteForm, recevable: false })}
                >
                  ❌ Non, rejeter
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontWeight: 600 }}>Commentaire (optionnel)</label>
              <textarea
                value={scolariteForm.comment}
                onChange={(e) => setScolariteForm({ ...scolariteForm, comment: e.target.value })}
                rows={4}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #e5e7eb' }}
                placeholder="Raison de rejet ou remarques..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={closeScolariteModal} style={{ padding: '10px 14px', background: '#e5e7eb', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Fermer</button>
              <button onClick={handleScolariteVerify} disabled={scolariteForm.recevable === null || loading} style={{ padding: '10px 14px', background: '#3b82f6', color: '#fff', borderRadius: 6, border: 'none', cursor: 'pointer' }}>{loading ? 'En cours...' : 'Confirmer la vérification'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="tabs-navigation" style={{ marginBottom: '20px' }}>
        <button
          className={`tab-btn ${tab === 'claims' ? 'active' : ''}`}
          onClick={() => setTab('claims')}
        >
          📋 Réclamations ({claims.length})
        </button>
        <button
          className={`tab-btn ${tab === 'students' ? 'active' : ''}`}
          onClick={() => setTab('students')}
        >
          👥 Gestion des Étudiants ({students.length})
        </button>
      </div>

      {/* TAB: RÉCLAMATIONS */}
      {tab === 'claims' && (
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Demandes de réclamation</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="SUBMITTED">Soumises</option>
              <option value="REVIEWING">En vérification</option>
              <option value="APPROVED">Approuvées</option>
              <option value="REJECTED">Rejetées</option>
            </select>
          </div>

          {loading ? (
            <div className="loading">Chargement...</div>
          ) : claims.length === 0 ? (
            <div className="empty-state">
              <p>Aucune demande avec ce statut</p>
            </div>
          ) : (
            <div className="claims-list">
              {claims.map(claim => (
                <div
                  key={claim.id}
                  className="claim-card"
                  onClick={() => setSelectedClaim(selectedClaim?.id === claim.id ? null : claim)}
                >
                  <div className="claim-header">
                    <div>
                      <h3>{claim.subject}</h3>
                      <p className="claim-date">
                        INE: {claim.student_ine} | {new Date(claim.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <span className="status-badge" style={{ backgroundColor: getStatusColor(claim.status) }}>
                      {getStatusLabel(claim.status)}
                    </span>
                  </div>

                  {selectedClaim?.id === claim.id && (
                    <div className="claim-details">
                      <hr />
                      <p><strong>Description:</strong></p>
                      <p>{claim.description}</p>

                      {claim.course_name && (
                        <p><strong>Cours:</strong> {claim.course_name} {claim.course_code && `(${claim.course_code})`}</p>
                      )}

                      {/* Download buttons for attachments - VERIFICATION TOOLS */}
                      <div style={{
                        marginTop: '15px',
                        paddingTop: '15px',
                        borderTop: '2px solid #0ea5e9',
                        backgroundColor: '#f0f9ff',
                        padding: '12px',
                        borderRadius: '6px'
                      }}>
                        <p style={{ marginTop: 0, fontWeight: '600', color: '#0369a1' }}>
                          🔍 Documents à vérifier
                        </p>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button
                            className="btn-secondary"
                            onClick={() => handleDownloadAttachment(claim.id, 'original')}
                            style={{
                              fontSize: '14px',
                              padding: '10px 16px',
                              backgroundColor: '#0ea5e9',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontWeight: '600'
                            }}
                          >
                            📥 Copie originale
                          </button>
                          {(claim.status === 'TEACHER_REVIEW' || claim.status === 'DA_REVIEW' || claim.status === 'APPROVED' || claim.status === 'REJECTED') && (
                            <button
                              className="btn-secondary"
                              onClick={() => handleDownloadAttachment(claim.id, 'corrected')}
                              style={{
                                fontSize: '14px',
                                padding: '10px 16px',
                                backgroundColor: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: '600'
                              }}
                            >
                              📄 Copie corrigée
                            </button>
                          )}
                        </div>
                      </div>

                      {statusFilter === 'SUBMITTED' && (
                        <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
                          <h4>Résultat de vérification</h4>
                          <button className="btn-primary" onClick={() => openScolariteModal(claim)}>Examiner la demande</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: GESTION ÉTUDIANTS */}
      {tab === 'students' && (
        <>
          <div className="dashboard-section">
            <div className="section-header">
              <h2>Créer un nouveau compte étudiant</h2>
              <button
                className={`btn-secondary ${showStudentForm ? 'active' : ''}`}
                onClick={() => setShowStudentForm(!showStudentForm)}
              >
                {showStudentForm ? 'Annuler' : '+ Nouvel étudiant'}
              </button>
            </div>

            {showStudentForm && (
              <form onSubmit={handleCreateStudent} className="claim-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>INE *</label>
                    <input
                      type="text"
                      placeholder="N00000000001"
                      value={studentForm.ine}
                      onChange={(e) => setStudentForm({ ...studentForm, ine: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Prénom *</label>
                    <input
                      type="text"
                      placeholder="Jean"
                      value={studentForm.firstName}
                      onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Nom *</label>
                    <input
                      type="text"
                      placeholder="Dupont"
                      value={studentForm.lastName}
                      onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="jean.dupont@exemple.com (optionnel)"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                    />
                    <small style={{ color: '#6b7280', marginTop: '4px', display: 'block' }}>Laissez vide pour le remplir vous-même</small>
                  </div>
                </div>

                <div className="form-group">
                  <label>Mot de passe</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showCreatePassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={studentForm.password}
                      onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                      style={{ paddingRight: '40px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword(!showCreatePassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '18px',
                        color: '#6b7280'
                      }}
                    >
                      {showCreatePassword ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  <small style={{ color: '#6b7280', marginTop: '4px', display: 'block' }}>Laissez vide pour le générer vous-même</small>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Création en cours...' : 'Créer le compte'}
                </button>
              </form>
            )}
          </div>

          <div className="dashboard-section">
            <h2>Liste des étudiants ({students.length})</h2>

            {loading ? (
              <div className="loading">Chargement...</div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <p>Aucun étudiant créé</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {students.map(student => (
                  <div
                    key={student.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '16px',
                      background: editingStudentId === student.id ? '#fafafa' : '#fff'
                    }}
                  >
                    {editingStudentId === student.id ? (
                      // Mode édition
                      <div>
                        <h4 style={{ margin: '0 0 16px 0' }}>📝 Modifier le compte étudiant</h4>
                        <div className="form-row">
                          <div className="form-group" style={{ flex: 1 }}>
                            <label style={{ fontSize: '13px', fontWeight: '600' }}>INE</label>
                            <input
                              type="text"
                              value={student.ine}
                              disabled
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                background: '#f3f4f6',
                                fontSize: '13px'
                              }}
                            />
                          </div>
                          <div className="form-group" style={{ flex: 1 }}>
                            <label style={{ fontSize: '13px', fontWeight: '600' }}>Prénom</label>
                            <input
                              type="text"
                              value={editForm.firstName}
                              onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '13px'
                              }}
                            />
                          </div>
                          <div className="form-group" style={{ flex: 1 }}>
                            <label style={{ fontSize: '13px', fontWeight: '600' }}>Nom</label>
                            <input
                              type="text"
                              value={editForm.lastName}
                              onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '13px'
                              }}
                            />
                          </div>
                        </div>

                        <div className="form-row">
                          <div className="form-group" style={{ flex: 1 }}>
                            <label style={{ fontSize: '13px', fontWeight: '600' }}>Email</label>
                            <input
                              type="email"
                              value={editForm.email}
                              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '13px'
                              }}
                            />
                          </div>
                          <div className="form-group" style={{ flex: 1 }}>
                            <label style={{ fontSize: '13px', fontWeight: '600' }}>Nouveau mot de passe (optionnel)</label>
                            <div style={{ position: 'relative' }}>
                              <input
                                type={showEditPassword ? 'text' : 'password'}
                                value={editForm.password}
                                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                                placeholder="Laisser vide pour ne pas changer"
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  paddingRight: '36px',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '6px',
                                  fontSize: '13px'
                                }}
                              />
                              {editForm.password && (
                                <button
                                  type="button"
                                  onClick={() => setShowEditPassword(!showEditPassword)}
                                  style={{
                                    position: 'absolute',
                                    right: '8px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    color: '#6b7280'
                                  }}
                                >
                                  {showEditPassword ? '👁️' : '👁️‍🗨️'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', marginTop: '16px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => setEditingStudentId(null)}
                            disabled={loading}
                            style={{
                              padding: '10px 16px',
                              background: '#e5e7eb',
                              color: '#374151',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            Annuler
                          </button>
                          <button
                            onClick={() => handleUpdateStudent(student.id)}
                            disabled={loading}
                            style={{
                              padding: '10px 16px',
                              background: '#3b82f6',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Mode affichage
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: '0 0 4px 0', fontWeight: '600', fontSize: '15px' }}>
                            {student.first_name} {student.last_name}
                          </p>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '8px', fontSize: '13px', color: '#6b7280' }}>
                            <div><strong>INE:</strong> {student.ine}</div>
                            <div><strong>Email:</strong> {student.email}</div>
                            <div><strong>Créé:</strong> {new Date(student.created_at).toLocaleDateString('fr-FR')}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
                          <button
                            onClick={() => handleEditStudent(student)}
                            style={{
                              padding: '8px 16px',
                              background: '#3b82f6',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              fontSize: '13px'
                            }}
                          >
                            ✏️ Modifier
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.id, `${student.first_name} ${student.last_name}`)}
                            style={{
                              padding: '8px 16px',
                              background: '#ef4444',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              fontSize: '13px'
                            }}
                          >
                            🗑️ Supprimer
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// Styles pour les tabs
const tabsStyle = `
.tabs-navigation {
  display: flex;
  gap: 10px;
  border-bottom: 2px solid #e5e7eb;
  background: white;
  padding: 0;
  border-radius: 8px;
}

.tab-btn {
  padding: 12px 20px;
  border: none;
  background: transparent;
  color: #6b7280;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s ease;
}

.tab-btn:hover {
  color: #374151;
}

.tab-btn.active {
  color: #3b82f6;
  border-bottom-color: #3b82f6;
  background: transparent;
}
`

