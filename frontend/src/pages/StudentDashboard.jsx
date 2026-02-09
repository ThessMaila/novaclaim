/*
 * ============================================
 * frontend/src/pages/StudentDashboard.jsx
 * ============================================
 * Dashboard pour les Étudiants
 * - Soumettre une demande de réclamation
 * - Suivre l'état de leurs demandes
 * - Consulter l'historique
 */

import { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import '../styles/Dashboard.css'

export default function StudentDashboard() {
  const { user, logout } = useContext(AuthContext)
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedClaim, setSelectedClaim] = useState(null)

  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    courseCode: '',
    courseName: '',
    expectedGrade: '',
    currentGrade: '',
    context: '',
    filiere: '',
    study_level: '',
    module_teacher: ''
  })

  // Charger les demandes de l'étudiant
  useEffect(() => {
    fetchMyClaims()
  }, [])

  const fetchMyClaims = async () => {
    setLoading(true)
    try {
      const response = await axios.get('http://localhost:5000/api/claims/my-claims', {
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

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmitClaim = async (e) => {
    e.preventDefault()
    setError('')
    
    if (!formData.subject.trim() || !formData.description.trim()) {
      setError('Tous les champs obligatoires doivent être remplis')
      return
    }

    try {
      // Use FormData to send file
      const payload = new FormData()
      payload.append('subject', formData.subject)
      payload.append('description', formData.description)
      payload.append('courseCode', formData.courseCode)
      payload.append('courseName', formData.courseName)
      payload.append('currentGrade', formData.currentGrade)
      payload.append('expectedGrade', formData.expectedGrade)
      payload.append('context', formData.context)
      payload.append('filiere', formData.filiere)
      payload.append('study_level', formData.study_level)
      payload.append('module_teacher', formData.module_teacher)
      // attach file input (if present)
      const fileInput = document.getElementById('attachment')
      if (fileInput && fileInput.files && fileInput.files[0]) {
        payload.append('attachment', fileInput.files[0])
      }

      const response = await axios.post(
        'http://localhost:5000/api/claims',
        payload,
        { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` , 'Content-Type': 'multipart/form-data' } }
      )
      
      // Ajouter la nouvelle demande à la liste
      setClaims(prev => [response.data.claim, ...prev])
      
      // Reset le formulaire
      setFormData({
        subject: '',
        description: '',
        courseCode: '',
        courseName: '',
        expectedGrade: '',
        currentGrade: '',
        context: '',
        filiere: '',
        study_level: '',
        module_teacher: ''
      })
      setShowForm(false)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la soumission')
    }
  }

  const getStatusBadgeColor = (status) => {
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

  const getStatusLabel = (status) => {
    const labels = {
      'SUBMITTED': 'Soumise',
      'REVIEWING': 'En vérification (Scolarité)',
      'TEACHER_REVIEW': 'Examen par l\'enseignant',
      'DA_REVIEW': 'Examen par le DA',
      'APPROVED': 'Approuvée ✓',
      'REJECTED': 'Rejetée ✗'
    }
    return labels[status] || status
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Mon Espace Étudiant</h1>
          <p className="subtitle">INE: {user?.ine}</p>
        </div>
        <button className="btn-logout" onClick={logout}>Déconnexion</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Section: Soumettre une nouvelle demande */}
      <div className="dashboard-section">
        <div className="section-header">
          <h2>📝 Soumettre une demande</h2>
          <button 
            className={`btn-secondary ${showForm ? 'active' : ''}`}
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Annuler' : '+ Nouvelle demande'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmitClaim} className="claim-form">
            <div className="form-group">
              <label>Objet de la réclamation *</label>
              <input
                type="text"
                name="subject"
                placeholder="Ex: Contestation de note, Correction d'erreur..."
                value={formData.subject}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Code du cours</label>
                <input
                  type="text"
                  name="courseCode"
                  placeholder="Ex: INF101"
                  value={formData.courseCode}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Nom du cours</label>
                <input
                  type="text"
                  name="courseName"
                  placeholder="Ex: Programmation Python"
                  value={formData.courseName}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Note actuelle</label>
                <input
                  type="number"
                  name="currentGrade"
                  placeholder="Ex: 12"
                  min="0"
                  max="20"
                  value={formData.currentGrade}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Note attendue</label>
                <input
                  type="number"
                  name="expectedGrade"
                  placeholder="Ex: 16"
                  min="0"
                  max="20"
                  value={formData.expectedGrade}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Motif de la demande (Pourquoi?) *</label>
              <textarea
                name="description"
                placeholder="Expliquez pourrquoi vous déposez cette réclamation (erreur de correction, erreur de paramètres, etc.)..."
                rows="4"
                value={formData.description}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Informations additionnelles</label>
              <textarea
                name="context"
                placeholder="Toute autre information pertinente pour votre réclamation..."
                rows="3"
                value={formData.context}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Filière (IBAM) *</label>
                <select name="filiere" value={formData.filiere} onChange={handleInputChange} required>
                  <option value="">-- Sélectionner --</option>
                  <optgroup label="Licences">
                    <option value="Comptabilité-Contrôle-Audit (CCA)">CCA - Comptabilité-Contrôle-Audit</option>
                    <option value="Assurance-Banque-Finance (ABF)">ABF - Assurance-Banque-Finance</option>
                    <option value="Marketing et Gestion (MG)">MG - Marketing et Gestion</option>
                    <option value="Assistance de Direction Bilingue (ADB)">ADB - Assistance de Direction Bilingue</option>
                    <option value="Méthodes Informatiques Appliquées à la Gestion (MIAGE)">MIAGE - Méthodes Informatiques Appliquées à la Gestion</option>
                  </optgroup>
                  <optgroup label="Masters">
                    <option value="Master en Comptabilité-Contrôle-Audit (MCCA)">MCCA - Master en Comptabilité-Contrôle-Audit</option>
                    <option value="Master en Banque Finance (MBF)">MBF - Master en Banque Finance</option>
                    <option value="Master en Méthodes Informatiques Appliquées à la Gestion (MIAGE)">Master MIAGE</option>
                    <option value="Master en Administration et Gestion des Entreprises (MAGE)">MAGE - Master en Administration et Gestion des Entreprises</option>
                  </optgroup>
                </select>
              </div>
              <div className="form-group">
                <label>Niveau d'étude *</label>
                <select name="study_level" value={formData.study_level} onChange={handleInputChange} required>
                  <option value="">-- Sélectionner --</option>
                  <option value="L1">L1 (Licence 1ère année)</option>
                  <option value="L2">L2 (Licence 2ème année)</option>
                  <option value="L3">L3 (Licence 3ème année)</option>
                  <option value="M1">M1 (Master 1ère année)</option>
                  <option value="M2">M2 (Master 2ème année)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Enseignant qui a enseigné le module *</label>
              <input
                type="text"
                name="module_teacher"
                placeholder="Nom et prénom de l'enseignant"
                value={formData.module_teacher}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Justificatif / Copie de preuve (image ou PDF) *</label>
              <input id="attachment" type="file" accept="image/*,.pdf" required />
              <small>Téléchargez la copie (image ou PDF) montrant l'erreur de nota</small>
            </div>

            <button type="submit" className="btn-primary">
              Soumettre ma demande
            </button>
          </form>
        )}
      </div>

      {/* Section: Historique des demandes */}
      <div className="dashboard-section">
        <h2>📋 Mes demandes ({claims.length})</h2>
        
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : claims.length === 0 ? (
          <div className="empty-state">
            <p>Aucune demande soumise</p>
            <p className="text-small">Cliquez sur "Nouvelle demande" pour en créer une</p>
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
                      📅 Soumise le {new Date(claim.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getStatusBadgeColor(claim.status) }}
                  >
                    {getStatusLabel(claim.status)}
                  </span>
                </div>

                {selectedClaim?.id === claim.id && (
                  <div className="claim-details">
                    <hr />
                    <div className="details-grid">
                      {claim.course_name && (
                        <>
                          <div><strong>Cours:</strong> {claim.course_name} {claim.course_code && `(${claim.course_code})`}</div>
                        </>
                      )}
                      {claim.current_grade && (
                        <>
                          <div><strong>Note actuelle:</strong> {claim.current_grade}</div>
                        </>
                      )}
                      {claim.expected_grade && (
                        <>
                          <div><strong>Note attendue:</strong> {claim.expected_grade}</div>
                        </>
                      )}
                    </div>
                    <p><strong>Description:</strong></p>
                    <p>{claim.description}</p>
                    
                    {claim.context && (
                      <>
                        <p><strong>Contexte:</strong></p>
                        <p>{claim.context}</p>
                      </>
                    )}

                    {claim.attachment_filename && (
                      <div style={{
                        marginTop: '16px',
                        padding: '14px',
                        background: '#f0f9ff',
                        border: '2px solid #0ea5e9',
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(14, 165, 233, 0.1)'
                      }}>
                        <p style={{ marginTop: 0, marginBottom: '10px', fontWeight: '600', color: '#0369a1' }}>
                          📎 Pièce jointe soumise
                        </p>
                        <div style={{ fontSize: '14px', color: '#475569', marginBottom: '12px' }}>
                          {claim.attachment_filename}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            const token = localStorage.getItem('access_token')
                            const downloadUrl = `http://localhost:5000/api/claims/${claim.id}/attachment`
                            const link = document.createElement('a')
                            link.href = downloadUrl
                            link.setAttribute('Authorization', `Bearer ${token}`)
                            fetch(downloadUrl, {
                              headers: { Authorization: `Bearer ${token}` }
                            })
                              .then(res => res.blob())
                              .then(blob => {
                                const url = window.URL.createObjectURL(blob)
                                const a = document.createElement('a')
                                a.href = url
                                a.download = claim.attachment_filename
                                document.body.appendChild(a)
                                a.click()
                                window.URL.revokeObjectURL(url)
                              })
                          }}
                          style={{
                            padding: '10px 16px',
                            background: '#0ea5e9',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600',
                            width: '100%'
                          }}
                        >
                          📥 Télécharger la copie
                        </button>
                      </div>
                    )}

                    {/* Timeline du workflow - détaillée */}
                    <div style={{
                      marginTop: '20px',
                      paddingTop: '20px',
                      borderTop: '2px solid #e5e7eb'
                    }}>
                      <h4>📊 Suivi de votre demande</h4>
                      
                      {/* Étape 1: Soumission */}
                      <div style={{
                        padding: '12px',
                        marginBottom: '12px',
                        borderLeft: '4px solid #3b82f6',
                        backgroundColor: '#f0f9ff',
                        borderRadius: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>📝 Étape 1: Votre demande</strong>
                          <span style={{ fontSize: '12px', color: '#6b7280' }}>
                            {claim.created_at ? new Date(claim.created_at).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        </div>
                        <p style={{ fontSize: '12px', marginTop: '4px', color: '#374151' }}>
                          Demande soumise et en attente d'examen
                        </p>
                      </div>

                      {/* Étape 2: Scolarité */}
                      <div style={{
                        padding: '12px',
                        marginBottom: '12px',
                        borderLeft: '4px solid ' + (claim.status !== 'SUBMITTED' ? '#10b981' : '#d1d5db'),
                        backgroundColor: claim.status !== 'SUBMITTED' ? '#f0fdf4' : '#f3f4f6',
                        borderRadius: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>✔️ Étape 2: Vérification par la Scolarité</strong>
                          <span style={{ fontSize: '12px', color: '#6b7280' }}>
                            {claim.scolarite_reviewed_at ? new Date(claim.scolarite_reviewed_at).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        </div>
                        {claim.scolarite_comment && (
                          <p style={{ fontSize: '12px', marginTop: '4px', color: '#374151', fontStyle: 'italic' }}>
                            💬 {claim.scolarite_comment}
                          </p>
                        )}
                        <p style={{ fontSize: '12px', marginTop: '4px', color: '#6b7280' }}>
                          {['SUBMITTED'].includes(claim.status) && 'En attente de vérification...'}
                          {['REVIEWING', 'TEACHER_REVIEW', 'DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) && 'Demande vérifiée et acceptée'}
                        </p>
                      </div>

                      {/* Étape 3: Enseignant */}
                      <div style={{
                        padding: '12px',
                        marginBottom: '12px',
                        borderLeft: '4px solid ' + (['TEACHER_REVIEW', 'DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) ? '#10b981' : '#d1d5db'),
                        backgroundColor: ['TEACHER_REVIEW', 'DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) ? '#f0fdf4' : '#f3f4f6',
                        borderRadius: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>📖 Étape 3: Traitement par l'Enseignant</strong>
                          <span style={{ fontSize: '12px', color: '#6b7280' }}>
                            {claim.teacher_reviewed_at ? new Date(claim.teacher_reviewed_at).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        </div>
                        {claim.teacher_comment && (
                          <p style={{ fontSize: '12px', marginTop: '4px', color: '#374151', fontStyle: 'italic' }}>
                            💬 {claim.teacher_comment}
                          </p>
                        )}
                        {claim.corrected_grade && (
                          <p style={{ fontSize: '12px', marginTop: '4px', color: '#059669' }}>
                            ✓ <strong>Nouvelle note:</strong> {claim.corrected_grade}/20
                          </p>
                        )}
                        <p style={{ fontSize: '12px', marginTop: '4px', color: '#6b7280' }}>
                          {['SUBMITTED', 'REVIEWING'].includes(claim.status) && 'En attente de traitement...'}
                          {['TEACHER_REVIEW', 'DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) && 'Demande traitée par l\'enseignant'}
                        </p>
                      </div>

                      {/* Étape 4: Directeur Académique */}
                      <div style={{
                        padding: '12px',
                        marginBottom: '12px',
                        borderLeft: '4px solid ' + (['DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) ? '#10b981' : '#d1d5db'),
                        backgroundColor: ['DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) ? '#f0fdf4' : '#f3f4f6',
                        borderRadius: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>👔 Étape 4: Décision du Directeur</strong>
                          <span style={{ fontSize: '12px', color: '#6b7280' }}>
                            {claim.da_reviewed_at ? new Date(claim.da_reviewed_at).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        </div>
                        {claim.da_comment && (
                          <p style={{ fontSize: '12px', marginTop: '4px', color: '#374151', fontStyle: 'italic' }}>
                            💬 {claim.da_comment}
                          </p>
                        )}
                        <p style={{ fontSize: '12px', marginTop: '4px', color: '#6b7280' }}>
                          {['SUBMITTED', 'REVIEWING', 'TEACHER_REVIEW'].includes(claim.status) && 'En attente de validation...'}
                          {['DA_REVIEW', 'APPROVED', 'REJECTED'].includes(claim.status) && 'Décision validée'}
                        </p>
                      </div>

                      {/* Étape 5: Résultat Final */}
                      <div style={{
                        padding: '12px',
                        marginBottom: '12px',
                        borderLeft: '4px solid ' + (['APPROVED', 'REJECTED'].includes(claim.status) ? '#10b981' : '#d1d5db'),
                        backgroundColor: ['APPROVED', 'REJECTED'].includes(claim.status) ? '#f0fdf4' : '#f3f4f6',
                        borderRadius: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>
                            {claim.status === 'APPROVED' ? '🎉 Demande Approuvée' : claim.status === 'REJECTED' ? '❌ Demande Rejetée' : '⏳ Résultat final'}
                          </strong>
                          <span style={{ fontSize: '12px', color: '#6b7280' }}>
                            {claim.finalized_at ? new Date(claim.finalized_at).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        </div>
                        <p style={{ fontSize: '12px', marginTop: '4px', color: '#6b7280' }}>
                          {['SUBMITTED', 'REVIEWING', 'TEACHER_REVIEW', 'DA_REVIEW'].includes(claim.status) && 'En attente du résultat final...'}
                          {claim.status === 'APPROVED' && 'Votre demande a été approuvée. La note a été mise à jour dans le système.'}
                          {claim.status === 'REJECTED' && 'Votre demande a été rejetée. Consulter les commentaires de l\'enseignant pour plus de détails.'}
                        </p>
                      </div>
                    </div>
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
