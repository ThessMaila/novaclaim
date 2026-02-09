/*
 * ============================================
 * frontend/src/pages/TeacherDashboard.jsx
 * ============================================
 * Dashboard pour les Enseignants
 * - Voir les demandes attribuées
 * - Traiter (valider/rejeter) les demandes
 * - Voir uniquement les notes de ses matières
 */

import { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Dashboard.css'

export default function TeacherDashboard() {
  const { user, logout } = useContext(AuthContext)
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedClaim, setSelectedClaim] = useState(null)
  const [statusFilter, setStatusFilter] = useState('TEACHER_REVIEW')

  // État pour la fenêtre modale d'examen
  const [examModalOpen, setExamModalOpen] = useState(false)
  const [examClaim, setExamClaim] = useState(null)

  const [responseForm, setResponseForm] = useState({
    decision: null, // true = approved, false = rejected
    comment: '',
    correctedGrade: '',
    correctedFile: null
  })

  const [uploadingCorrectedFile, setUploadingCorrectedFile] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [processedClaim, setProcessedClaim] = useState(null)

  // Charger les demandes assignées
  useEffect(() => {
    fetchAssignedClaims()
  }, [statusFilter])

  const fetchAssignedClaims = async () => {
    setLoading(true)
    try {
      const response = await axios.get(
        `http://localhost:5000/api/claims/teacher?status=${statusFilter}`,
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

  const openExamModal = (claim) => {
    setExamClaim(claim)
    setExamModalOpen(true)
    setResponseForm({ decision: null, comment: '', correctedGrade: '', correctedFile: null })
    setError('')
    setSuccessMessage('')
  }

  const closeExamModal = () => {
    setExamModalOpen(false)
    setExamClaim(null)
    setResponseForm({ decision: null, comment: '', correctedGrade: '', correctedFile: null })
    setSuccessMessage('')
  }

  const handleProcessClaim = async () => {
    if (!examClaim || responseForm.decision === null) {
      setError('Veuillez faire un choix (valider ou rejeter)')
      return
    }

    setLoading(true)
    setError('')
    setSuccessMessage('')
    
    try {
      // Le professeur décide ici : APPROVED ou REJECTED
      const newStatus = responseForm.decision ? 'APPROVED' : 'REJECTED'
      
      // D'abord charger la copie corrigée si elle existe ET si on approuve
      if (responseForm.decision && responseForm.correctedFile) {
        await uploadCorrectedFile(examClaim.id)
      }

      // Ensuite mettre à jour le statut
      await axios.patch(
        `http://localhost:5000/api/claims/${examClaim.id}`,
        {
          status: newStatus,
          teacher_comment: responseForm.comment,
          corrected_grade: responseForm.decision ? responseForm.correctedGrade : null
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } }
      )

      // Message de succès
      const action = responseForm.decision ? 'approuvée' : 'rejetée'
      setSuccessMessage(`✓ Réclamation ${action} avec succès !`)
      
      // Recharger la liste
      await fetchAssignedClaims()
      
      // Fermer le modal après succès
      setTimeout(() => {
        closeExamModal()
      }, 2000)
    } catch (err) {
      setError('Erreur lors du traitement : ' + (err.response?.data?.message || err.message))
    } finally {
      setLoading(false)
    }
  }

  const uploadCorrectedFile = async (claimId) => {
    if (!responseForm.correctedFile) return

    setUploadingCorrectedFile(true)
    try {
      const formData = new FormData()
      formData.append('file', responseForm.correctedFile)

      await axios.post(
        `http://localhost:5000/api/claims/${claimId}/corrected-attachment`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      )
    } catch (err) {
      console.error('Erreur lors du chargement du fichier:', err)
      throw new Error('Erreur lors du chargement de la copie corrigée')
    } finally {
      setUploadingCorrectedFile(false)
    }
  }

  const handleDownloadAttachment = async (claimId) => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/claims/${claimId}/attachment`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
          responseType: 'blob'
        }
      )
      
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `claim_${claimId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.parentNode.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Erreur lors du téléchargement:', err)
      setError('Impossible de télécharger la pièce jointe')
    }
  }

  const getStatusLabel = (status) => {
    const labels = {
      'TEACHER_REVIEW': 'En attente d\'examen',
      'DA_REVIEW': 'Transmise au DA',
      'APPROVED': 'Approuvée ✓',
      'REJECTED': 'Rejetée ✗'
    }
    return labels[status] || status
  }

  const getStatusColor = (status) => {
    const colors = {
      'TEACHER_REVIEW': '#8b5cf6',
      'DA_REVIEW': '#ec4899',
      'APPROVED': '#10b981',
      'REJECTED': '#ef4444'
    }
    return colors[status] || '#6b7280'
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>👨‍🏫 Espace Enseignant</h1>
          <p className="subtitle">Traitement des réclamations étudiantes</p>
        </div>
        <button className="btn-logout" onClick={logout}>Déconnexion</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="dashboard-section">
        <div className="section-header">
          <h2>Demandes assignées ({claims.length})</h2>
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
            <option value="TEACHER_REVIEW">En attente d'examen</option>
            <option value="DA_REVIEW">Transmises au DA</option>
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
                      Étudiant INE: {claim.student_ine} | {new Date(claim.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <span className="status-badge" style={{ backgroundColor: getStatusColor(claim.status) }}>
                    {getStatusLabel(claim.status)}
                  </span>
                </div>

                {selectedClaim?.id === claim.id && (
                  <div className="claim-details">
                    <hr />
                    
                    {/* Success message */}
                    {successMessage && processedClaim === claim.id && (
                      <div style={{
                        backgroundColor: '#d1fae5',
                        color: '#065f46',
                        padding: '12px',
                        borderRadius: '6px',
                        marginBottom: '15px',
                        border: '1px solid #6ee7b7'
                      }}>
                        <strong>{successMessage}</strong>
                        <p style={{ fontSize: '12px', marginTop: '5px' }}>
                          Vous pouvez fermer cette fenêtre ou traiter une autre demande.
                        </p>
                      </div>
                    )}
                    
                    <div className="details-grid">
                      {claim.course_name && (
                        <div><strong>Cours:</strong> {claim.course_name} {claim.course_code && `(${claim.course_code})`}</div>
                      )}
                      {claim.current_grade && (
                        <div><strong>Note actuelle:</strong> {claim.current_grade}/20</div>
                      )}
                      {claim.expected_grade && (
                        <div><strong>Note revendiquée:</strong> {claim.expected_grade}/20</div>
                      )}
                    </div>

                    <p><strong>Description de la réclamation:</strong></p>
                    <p>{claim.description}</p>

                    {claim.context && (
                      <>
                        <p><strong>Contexte:</strong></p>
                        <p>{claim.context}</p>
                      </>
                    )}

                    {/* Download original attachment - MANDATORY FOR TEACHER */}
                    <div style={{
                      marginTop: '15px',
                      paddingTop: '15px',
                      borderTop: '2px solid #8b5cf6',
                      backgroundColor: '#f8f5ff',
                      padding: '12px',
                      borderRadius: '6px',
                      marginBottom: '20px'
                    }}>
                      <p style={{ marginTop: 0, fontWeight: '600', color: '#6d28d9' }}>
                        📎 Copie de l'étudiant à vérifier
                      </p>
                      <button
                        className="btn-secondary"
                        onClick={() => handleDownloadAttachment(claim.id)}
                        style={{
                          fontSize: '14px',
                          padding: '10px 16px',
                          backgroundColor: '#8b5cf6',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        📥 Télécharger la copie
                      </button>
                      <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px', marginBottom: 0 }}>
                        Vérifiez l'erreur et décidez si elle est corrigeable
                      </p>
                    </div>

                    {statusFilter === 'TEACHER_REVIEW' && (
                      <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb', textAlign: 'center' }}>
                        <button
                          className="btn-primary"
                          onClick={() => openExamModal(claim)}
                          style={{
                            fontSize: '16px',
                            padding: '12px 24px',
                            backgroundColor: '#8b5cf6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '600'
                          }}
                        >
                          📋 Examen de la demande
                        </button>
                      </div>
                    )}

                    {/* Close button - always visible */}
                    <div style={{ marginTop: '15px', textAlign: 'right' }}>
                      <button
                        className="btn-secondary"
                        onClick={() => {
                          setSelectedClaim(null)
                          setResponseForm({ decision: null, comment: '', correctedGrade: '', correctedFile: null })
                          setSuccessMessage('')
                          setProcessedClaim(null)
                        }}
                        style={{ fontSize: '12px', padding: '6px 12px' }}
                      >
                        ✕ Fermer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Examen de la Demande */}
      {examModalOpen && examClaim && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '30px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px rgba(0,0,0,0.2)'
          }}>
            <h2 style={{ marginTop: 0, color: '#1f2937' }}>
              📋 Examen de la demande
            </h2>
            
            <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#6b7280' }}>
                <strong>Étudiant:</strong> {examClaim.student_ine}
              </p>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#6b7280' }}>
                <strong>Sujet:</strong> {examClaim.subject}
              </p>
              <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
                <strong>Cours:</strong> {examClaim.course_name}
              </p>
            </div>

            {error && <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '6px', marginBottom: '15px' }}>{error}</div>}
            
            {successMessage && (
              <div style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '12px', borderRadius: '6px', marginBottom: '15px' }}>
                <strong>{successMessage}</strong>
              </div>
            )}

            {!successMessage && (
              <>
                {/* Décision */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '10px', color: '#1f2937' }}>
                    Votre décision *
                  </label>
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                    <button
                      onClick={() => setResponseForm({ ...responseForm, decision: true })}
                      style={{
                        flex: 1,
                        padding: '12px',
                        backgroundColor: responseForm.decision === true ? '#10b981' : '#f3f4f6',
                        color: responseForm.decision === true ? 'white' : '#1f2937',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      ✅ Valider la demande
                    </button>
                    <button
                      onClick={() => setResponseForm({ ...responseForm, decision: false })}
                      style={{
                        flex: 1,
                        padding: '12px',
                        backgroundColor: responseForm.decision === false ? '#ef4444' : '#f3f4f6',
                        color: responseForm.decision === false ? 'white' : '#1f2937',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      ❌ Rejeter la demande
                    </button>
                  </div>
                </div>

                {/* Si approbation : note et copie corrigée */}
                {responseForm.decision === true && (
                  <>
                    <div style={{ marginBottom: '15px' }}>
                      <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#1f2937' }}>
                        Note corrigée (si applicable)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="0.5"
                        placeholder="Ex: 15.5"
                        value={responseForm.correctedGrade}
                        onChange={(e) => setResponseForm({ ...responseForm, correctedGrade: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '10px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '14px',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div style={{ marginBottom: '15px', padding: '15px', backgroundColor: '#ecfdf5', border: '2px solid #10b981', borderRadius: '8px' }}>
                      <label style={{ display: 'block', fontWeight: '600', marginBottom: '10px', color: '#065f46' }}>
                        📎 Charger la copie corrigée
                      </label>
                      <input
                        type="file"
                        onChange={(e) => setResponseForm({ 
                          ...responseForm, 
                          correctedFile: e.target.files?.[0] || null 
                        })}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.png,.jpeg"
                        style={{
                          width: '100%',
                          padding: '10px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '14px',
                          boxSizing: 'border-box'
                        }}
                      />
                      {responseForm.correctedFile && (
                        <p style={{ fontSize: '12px', color: '#065f46', marginTop: '8px', marginBottom: 0 }}>
                          ✓ {responseForm.correctedFile.name}
                        </p>
                      )}
                    </div>
                  </>
                )}

                {/* Commentaire */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#1f2937' }}>
                    Commentaire ou justification
                  </label>
                  <textarea
                    value={responseForm.comment}
                    onChange={(e) => setResponseForm({ ...responseForm, comment: e.target.value })}
                    placeholder="Expliquez votre décision..."
                    rows="4"
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      borderRadius: '6px',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Boutons d'action */}
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={closeExamModal}
                    disabled={loading}
                    style={{
                      padding: '10px 20px',
                      backgroundColor: '#f3f4f6',
                      color: '#1f2937',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    ✕ Fermer
                  </button>
                  <button
                    onClick={handleProcessClaim}
                    disabled={responseForm.decision === null || loading || uploadingCorrectedFile}
                    style={{
                      padding: '10px 20px',
                      backgroundColor: responseForm.decision === true ? '#10b981' : '#ef4444',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '14px',
                      opacity: (responseForm.decision === null || loading || uploadingCorrectedFile) ? 0.5 : 1
                    }}
                  >
                    {loading || uploadingCorrectedFile
                      ? '⏳ Traitement...'
                      : responseForm.decision === true
                        ? '✅ Approuver'
                        : '❌ Rejeter'
                    }
                  </button>
                </div>
              </>
            )}

            {successMessage && (
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  onClick={closeExamModal}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  ✓ Fermer
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
