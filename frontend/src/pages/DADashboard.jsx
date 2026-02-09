/*
 * ============================================
 * frontend/src/pages/DADashboard.jsx
 * ============================================
 * Dashboard pour le Directeur Académique (DA)
 * - Voir toutes les réclamations en une seule vue
 * - Assigner directement aux enseignants (inline, détails étendus)
 * - Approuver/rejeter les demandes
 * - Traçabilité complète
 */

import { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Dashboard.css'

export default function DADashboard() {
  const { user, logout } = useContext(AuthContext)
  const [claims, setClaims] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [expandedClaimId, setExpandedClaimId] = useState(null)

  // Assignation inline
  const [assigningClaimId, setAssigningClaimId] = useState(null)
  const [assignForm, setAssignForm] = useState({
    teacherId: '',
    note: ''
  })

  // Décision finale
  const [decidingClaimId, setDecidingClaimId] = useState(null)
  const [decisionForm, setDecisionForm] = useState({
    approved: null,
    finalComment: ''
  })

  // Charger les données
  useEffect(() => {
    fetchTeachers()
  }, [])

  useEffect(() => {
    fetchAllClaims()
  }, [statusFilter])

  const fetchAllClaims = async () => {
    setLoading(true)
    try {
      const url = statusFilter === 'ALL'
        ? 'http://localhost:5000/api/claims/all'
        : `http://localhost:5000/api/claims?status=${statusFilter}`
      
      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
      })
      setClaims(response.data.claims || [])
    } catch (err) {
      setError('Erreur lors du chargement des demandes')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchTeachers = async () => {
    try {
      const response = await axios.get(
        'http://localhost:5000/api/users/teachers',
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )
      setTeachers(response.data.teachers || [])
    } catch (err) {
      console.error('Erreur lors du chargement des enseignants:', err)
    }
  }

  const handleAssignTeacher = async (claimId) => {
    if (!assignForm.teacherId) {
      setError('Veuillez sélectionner un enseignant')
      return
    }

    setLoading(true)
    try {
      await axios.patch(
        `http://localhost:5000/api/claims/${claimId}`,
        {
          status: 'TEACHER_REVIEW',
          teacher_id: parseInt(assignForm.teacherId),
          da_comment: assignForm.note
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setAssigningClaimId(null)
      setAssignForm({ teacherId: '', note: '' })
      setError('')
      await fetchAllClaims()
    } catch (err) {
      setError('Erreur lors de l\'assignation: ' + (err.response?.data?.message || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleFinalDecision = async (claimId) => {
    // Au lieu d'approuver, le DA renvoie la demande à la scolarité
    setLoading(true)
    try {
      await axios.patch(
        `http://localhost:5000/api/claims/${claimId}`,
        {
          status: 'REVIEWING',
          da_final_comment: decisionForm.finalComment
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      setDecidingClaimId(null)
      setDecisionForm({ approved: null, finalComment: '' })
      setError('')
      await fetchAllClaims()
    } catch (err) {
      setError('Erreur lors de la transmission à la scolarité: ' + (err.response?.data?.message || err.message))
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
      if (err.response?.status === 404) {
        setError(`Aucune ${type === 'corrected' ? 'copie corrigée' : 'pièce jointe'} disponible`)
      } else {
        setError('Erreur lors du téléchargement')
      }
    }
  }

  const getStatusLabel = (status) => {
    const labels = {
      'SUBMITTED': '📨 Soumise',
      'REVIEWING': '🔍 Vérification scolarité',
      'TEACHER_REVIEW': '👨‍🏫 Examen enseignant',
      'DA_REVIEW': '⏳ En attente (DA)',
      'APPROVED': '✅ Approuvée',
      'REJECTED': '❌ Rejetée'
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

  // Statistiques
  const stats = {
    total: claims.length,
    approved: claims.filter(c => c.status === 'APPROVED').length,
    rejected: claims.filter(c => c.status === 'REJECTED').length,
    pending: claims.filter(c => !['APPROVED', 'REJECTED'].includes(c.status)).length,
    needsAssignment: claims.filter(c => c.status === 'REVIEWING').length,
    assigned: claims.filter(c => c.status === 'TEACHER_REVIEW').length
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>👨‍💼 Tableau de Bord Directeur Académique</h1>
          <p className="subtitle">Gestion complète de toutes les réclamations IBAM</p>
        </div>
        <button className="btn-logout" onClick={logout}>Déconnexion</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Statistiques */}
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '30px' }}>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e40af' }}>{stats.total}</div>
          <div style={{ color: '#1e3a8a', fontSize: '14px', marginTop: '5px' }}>Demandes totales</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#166534' }}>{stats.approved}</div>
          <div style={{ color: '#15803d', fontSize: '14px', marginTop: '5px' }}>Approuvées</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#991b1b' }}>{stats.rejected}</div>
          <div style={{ color: '#b91c1c', fontSize: '14px', marginTop: '5px' }}>Rejetées</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#92400e' }}>{stats.pending}</div>
          <div style={{ color: '#b45309', fontSize: '14px', marginTop: '5px' }}>En traitement</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#0369a1' }}>{stats.assigned}</div>
          <div style={{ color: '#075985', fontSize: '14px', marginTop: '5px' }}>Assignées</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#6b21a8' }}>{stats.needsAssignment}</div>
          <div style={{ color: '#7e22ce', fontSize: '14px', marginTop: '5px' }}>À assigner ⚡</div>
        </div>
      </div>

      {/* Section Principale */}
      <div className="dashboard-section">
        <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>📋 Gestion des Réclamations</h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '10px 16px',
              border: '2px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              background: '#fff',
              minWidth: '250px'
            }}
          >
            <option value="ALL">📊 Tous les statuts</option>
            <option value="SUBMITTED">📨 Soumises</option>
            <option value="REVIEWING">🔍 Vérification (Scolarité)</option>
            <option value="TEACHER_REVIEW">👨‍🏫 Examen enseignant</option>
            <option value="DA_REVIEW">⏳ En attente (DA)</option>
            <option value="APPROVED">✅ Approuvées</option>
            <option value="REJECTED">❌ Rejetées</option>
          </select>
        </div>

        {loading ? (
          <div className="loading" style={{ textAlign: 'center', padding: '40px', fontSize: '18px', color: '#6b7280' }}>
            ⏳ Chargement des demandes...
          </div>
        ) : claims.length === 0 ? (
          <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <p style={{ fontSize: '18px', fontWeight: '500' }}>Aucune demande trouvée</p>
            <p style={{ fontSize: '14px', marginTop: '8px' }}>Aucune réclamation avec le statut sélectionné</p>
          </div>
        ) : (
          <div className="claims-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {claims.map(claim => (
              <div
                key={claim.id}
                className="claim-card"
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '18px',
                  background: expandedClaimId === claim.id ? '#fafafa' : '#ffffff',
                  boxShadow: expandedClaimId === claim.id ? '0 4px 12px rgba(0,0,0,0.1)' : '0 2px 4px rgba(0,0,0,0.05)',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer'
                }}
              >
                {/* En-tête avec résumé */}
                <div
                  onClick={() => assigningClaimId !== claim.id && setExpandedClaimId(expandedClaimId === claim.id ? null : claim.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: (expandedClaimId === claim.id || (claim.status === 'REVIEWING' && (assigningClaimId === claim.id || assigningClaimId === null))) ? '16px' : '0'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>
                      {claim.subject}
                    </h3>
                    <p style={{ margin: '0', fontSize: '13px', color: '#6b7280' }}>
                      📌 INE: <strong>{claim.student_ine}</strong> | 📅 {new Date(claim.created_at).toLocaleDateString('fr-FR')} 
                      {claim.filiere && ` | Filière: ${claim.filiere}`}
                      {claim.study_level && ` | Niveau: ${claim.study_level}`}
                    </p>
                  </div>
                  <span
                    className="status-badge"
                    style={{
                      backgroundColor: getStatusColor(claim.status),
                      color: '#ffffff',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontSize: '13px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      marginLeft: '16px'
                    }}
                  >
                    {getStatusLabel(claim.status)}
                  </span>
                </div>

                {/* Assignation directe en ligne pour REVIEWING — visible sans ouvrir le détail */}
                {claim.status === 'REVIEWING' && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      padding: '14px',
                      marginBottom: '12px',
                      background: assigningClaimId === claim.id ? '#eff6ff' : '#fefce8',
                      border: `2px solid ${assigningClaimId === claim.id ? '#3b82f6' : '#eab308'}`,
                      borderRadius: '10px',
                      borderLeft: '4px solid #f59e0b'
                    }}
                  >
                    {assigningClaimId !== claim.id ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                        <span style={{ fontWeight: '600', color: '#92400e', fontSize: '14px' }}>
                          ⚡ À assigner à un enseignant
                        </span>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setAssigningClaimId(claim.id); setAssignForm({ teacherId: '', note: '' }); }}
                          style={{
                            padding: '10px 20px',
                            background: '#f59e0b',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '14px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                          }}
                        >
                          👥 Assigner maintenant
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <h4 style={{ margin: '0', fontSize: '14px', color: '#1e40af', fontWeight: '600' }}>👥 Assigner à un enseignant</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '12px' }}>
                          <div style={{ flex: '1 1 260px' }}>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '12px', color: '#374151' }}>
                              Enseignant responsable *
                            </label>
                            <select
                              value={assignForm.teacherId}
                              onChange={(e) => setAssignForm(prev => ({ ...prev, teacherId: e.target.value }))}
                              style={{
                                width: '100%',
                                maxWidth: '320px',
                                padding: '10px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                fontSize: '14px',
                                fontFamily: 'inherit',
                                background: '#fff'
                              }}
                            >
                              <option value="">-- Choisir un enseignant --</option>
                              {teachers.map(t => (
                                <option key={t.id} value={t.id}>
                                  {t.first_name} {t.last_name} {t.email ? `(${t.email})` : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div style={{ flex: '1 1 200px' }}>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '12px', color: '#374151' }}>
                              Remarques (optionnel)
                            </label>
                            <input
                              type="text"
                              value={assignForm.note}
                              onChange={(e) => setAssignForm(prev => ({ ...prev, note: e.target.value }))}
                              placeholder="Ex: urgence, note pour l'enseignant..."
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontFamily: 'inherit'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => { setAssigningClaimId(null); setAssignForm({ teacherId: '', note: '' }); }}
                              disabled={loading}
                              style={{
                                padding: '10px 16px',
                                background: '#e5e7eb',
                                color: '#374151',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                fontSize: '14px'
                              }}
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAssignTeacher(claim.id)}
                              disabled={!assignForm.teacherId || loading}
                              style={{
                                padding: '10px 20px',
                                background: assignForm.teacherId && !loading ? '#16a34a' : '#9ca3af',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: '600',
                                cursor: assignForm.teacherId && !loading ? 'pointer' : 'not-allowed',
                                fontSize: '14px',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                              }}
                            >
                              {loading ? 'Envoi...' : '✅ Assigner'}
                            </button>
                          </div>
                        </div>
                        {teachers.length === 0 && (
                          <p style={{ margin: '0', fontSize: '13px', color: '#b45309' }}>
                            Aucun enseignant enregistré. La Scolarité ou l’admin doivent créer des comptes enseignants.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Contenu développé */}
                {expandedClaimId === claim.id && (
                  <div style={{ paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                    {/* Informations IBAM */}
                    {(claim.filiere || claim.study_level || claim.module_teacher || claim.course_code || claim.course_name) && (
                      <div style={{
                        background: '#f3f4f6',
                        padding: '14px',
                        borderRadius: '8px',
                        marginBottom: '16px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px',
                        fontSize: '13px'
                      }}>
                        {claim.filiere && <div><strong>Filière:</strong> {claim.filiere}</div>}
                        {claim.study_level && <div><strong>Niveau:</strong> {claim.study_level}</div>}
                        {claim.course_code && <div><strong>Code matière:</strong> {claim.course_code}</div>}
                        {claim.course_name && <div><strong>Matière:</strong> {claim.course_name}</div>}
                        {claim.module_teacher && <div><strong>Enseignant:</strong> {claim.module_teacher}</div>}
                        {claim.current_grade !== null && <div><strong>Note actuelle:</strong> {claim.current_grade}</div>}
                        {claim.expected_grade !== null && <div><strong>Note attendue:</strong> {claim.expected_grade}</div>}
                      </div>
                    )}

                    {/* Motif et description */}
                    <div style={{ marginBottom: '16px' }}>
                      <p style={{ margin: '0 0 8px 0', fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
                        📝 Motif de la demande:
                      </p>
                      <p style={{ margin: '0', color: '#374151', lineHeight: '1.6', fontSize: '14px' }}>
                        {claim.description}
                      </p>
                    </div>

                    {claim.context && (
                      <div style={{ marginBottom: '16px' }}>
                        <p style={{ margin: '0 0 8px 0', fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
                          💬 Informations additionnelles:
                        </p>
                        <p style={{ margin: '0', color: '#6b7280', fontSize: '13px' }}>
                          {claim.context}
                        </p>
                      </div>
                    )}

                    {claim.attachment_filename && (
                      <div style={{ marginBottom: '16px', padding: '12px', background: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                        <p style={{ margin: '0 0 8px 0', fontWeight: '600', fontSize: '13px', color: '#1e40af' }}>
                          📎 Justificatif joint
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                          <div>
                            <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                              📎 Fichier soumis
                            </p>
                            <p style={{ margin: '0', fontSize: '13px', color: '#1e40af' }}>
                              {claim.attachment_filename}
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDownloadAttachment(claim.id, 'original')
                              }}
                              style={{
                                padding: '8px 14px',
                                background: '#0ea5e9',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '600',
                                whiteSpace: 'nowrap',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                              }}
                            >
                              📥 Original
                            </button>
                            {claim.status === 'TEACHER_REVIEW' || claim.status === 'DA_REVIEW' || claim.status === 'APPROVED' || claim.status === 'REJECTED' ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDownloadAttachment(claim.id, 'corrected')
                                }}
                                style={{
                                  padding: '8px 14px',
                                  background: '#10b981',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '13px',
                                  fontWeight: '600',
                                  whiteSpace: 'nowrap',
                                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                }}
                              >
                                📄 Corrigée
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bloc Décision finale (pour DA_REVIEW) */}
                    {claim.status === 'DA_REVIEW' && decidingClaimId !== claim.id && (
                      <div style={{
                        background: '#f3e8ff',
                        border: '2px solid #a78bfa',
                        borderRadius: '8px',
                        padding: '16px',
                        marginTop: '16px'
                      }}>
                        <p style={{ margin: '0 0 0 0', fontWeight: '600', color: '#6b21a8' }}>
                          ⏳ En attente de votre décision finale
                        </p>
                        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#7e22ce' }}>
                          Approuvez ou rejetez cette demande sur la base de l'examen de l'enseignant
                        </p>
                        <button
                          onClick={() => setDecidingClaimId(claim.id)}
                          style={{
                            marginTop: '12px',
                            padding: '10px 16px',
                            background: '#a78bfa',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          📋 Décider maintenant
                        </button>
                      </div>
                    )}

                    {/* Formulaire de transmission à la scolarité */}
                    {decidingClaimId === claim.id && (
                      <div style={{
                        background: '#f3f8ff',
                        border: '2px solid #60a5fa',
                        borderRadius: '8px',
                        padding: '16px',
                        marginTop: '16px'
                      }}>
                        <h4 style={{ margin: '0 0 14px 0', color: '#1e3a8a' }}>📤 Transmettre à la Scolarité</h4>

                        <div className="form-group" style={{ marginBottom: '12px' }}>
                          <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px' }}>
                            Remarques / Informations pour la scolarité (optionnel)
                          </label>
                          <textarea
                            value={decisionForm.finalComment}
                            onChange={(e) => setDecisionForm({ ...decisionForm, finalComment: e.target.value })}
                            placeholder="Indiquez les informations utiles pour la scolarité..."
                            rows="3"
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              border: '1px solid #d1d5db',
                              borderRadius: '6px',
                              fontSize: '13px',
                              fontFamily: 'inherit',
                              resize: 'vertical'
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => {
                              setDecidingClaimId(null)
                              setDecisionForm({ approved: null, finalComment: '' })
                            }}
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
                            onClick={() => handleFinalDecision(claim.id)}
                            disabled={loading}
                            style={{
                              padding: '10px 20px',
                              background: '#3b82f6',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: loading ? 'not-allowed' : 'pointer',
                              opacity: loading ? 0.6 : 1
                            }}
                          >
                            {loading ? '⏳ Envoi...' : '📤 Transmettre à la Scolarité'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
