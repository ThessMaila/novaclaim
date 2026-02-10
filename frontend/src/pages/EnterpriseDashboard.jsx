import React, { useState, useEffect } from 'react';
import EnterpriseLayout from '../components/EnterpriseLayout';
import EnterpriseKPICard from '../components/EnterpriseKPICard';
import EnterpriseDataTable from '../components/EnterpriseDataTable';
import { AuthContext } from '../context/AuthContext';
import './EnterpriseTheme.css';

const EnterpriseDashboard = ({ userRole }) => {
  const { user } = React.useContext(AuthContext);
  const [kpiData, setKpiData] = useState({});
  const [claimsData, setClaimsData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simuler le chargement des données
    const loadDashboardData = async () => {
      setLoading(true);
      
      // Simuler les KPIs selon le rôle
      const mockKPIs = {
        STUDENT: {
          totalClaims: '12',
          pendingClaims: '3',
          resolvedClaims: '8',
          avgResolutionTime: '4.2 jours'
        },
        TEACHER: {
          assignedClaims: '15',
          pendingReview: '5',
          completedToday: '3',
          avgResponseTime: '2.1 heures'
        },
        SCOLARITE: {
          totalReceived: '45',
          pendingValidation: '8',
          sentToDA: '12',
          processingRate: '73%'
        },
        DA: {
          totalActiveClaims: '23',
          urgentClaims: '2',
          avgProcessingTime: '3.8 jours',
          resolutionRate: '87%'
        }
      };

      setKpiData(mockKPIs[userRole] || {});
      
      // Simuler les données de réclamations
      const mockClaims = [
        {
          id: 'REQ-001',
          subject: 'Contestation note MAT101',
          student: 'Jean Dupont',
          status: 'IN_PROGRESS',
          priority: 'MEDIUM',
          submittedDate: '2024-01-15',
          assignedTo: 'Prof. Martin'
        },
        {
          id: 'REQ-002',
          subject: 'Erreur transcription BIA201',
          student: 'Marie Laurent',
          status: 'RESOLVED',
          priority: 'LOW',
          submittedDate: '2024-01-14',
          assignedTo: 'Prof. Dubois'
        },
        {
          id: 'REQ-003',
          subject: 'Demande de rattrapage',
          student: 'Pierre Bernard',
          status: 'OPEN',
          priority: 'HIGH',
          submittedDate: '2024-01-16',
          assignedTo: 'Non assigné'
        }
      ];
      
      setClaimsData(mockClaims);
      setLoading(false);
    };

    loadDashboardData();
  }, [userRole]);

  const getKPICards = () => {
    const cards = [];
    
    if (userRole === 'STUDENT') {
      cards.push(
        <EnterpriseKPICard
          key="total"
          title="Total Réclamations"
          value={kpiData.totalClaims}
          icon="📋"
          change="+12%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="pending"
          title="En Attente"
          value={kpiData.pendingClaims}
          icon="⏳"
          color="primary"
        />,
        <EnterpriseKPICard
          key="resolved"
          title="Résolues"
          value={kpiData.resolvedClaims}
          icon="✅"
          color="success"
          change="+8%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="avg-time"
          title="Temps Moyen"
          value={kpiData.avgResolutionTime}
          icon="⏱️"
          change="-15%"
          changeType="negative"
        />
      );
    } else if (userRole === 'TEACHER') {
      cards.push(
        <EnterpriseKPICard
          key="assigned"
          title="Assignées"
          value={kpiData.assignedClaims}
          icon="📝"
          change="+5%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="pending"
          title="En Révision"
          value={kpiData.pendingReview}
          icon="👀"
          color="primary"
        />,
        <EnterpriseKPICard
          key="completed"
          title="Terminées Aujourd'hui"
          value={kpiData.completedToday}
          icon="🎯"
          color="success"
        />,
        <EnterpriseKPICard
          key="response-time"
          title="Temps de Réponse"
          value={kpiData.avgResponseTime}
          icon="⚡"
          change="-22%"
          changeType="positive"
        />
      );
    } else if (userRole === 'SCOLARITE') {
      cards.push(
        <EnterpriseKPICard
          key="received"
          title="Reçues"
          value={kpiData.totalReceived}
          icon="📥"
          change="+18%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="validation"
          title="En Validation"
          value={kpiData.pendingValidation}
          icon="🔍"
          color="primary"
        />,
        <EnterpriseKPICard
          key="sent-da"
          title="Envoyées au DA"
          value={kpiData.sentToDA}
          icon="📤"
          color="gold"
        />,
        <EnterpriseKPICard
          key="processing-rate"
          title="Taux de Traitement"
          value={kpiData.processingRate}
          icon="📈"
          color="success"
          change="+5%"
          changeType="positive"
        />
      );
    } else if (userRole === 'DA') {
      cards.push(
        <EnterpriseKPICard
          key="active"
          title="Réclamations Actives"
          value={kpiData.totalActiveClaims}
          icon="🔄"
          change="+8%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="urgent"
          title="Urgentes"
          value={kpiData.urgentClaims}
          icon="🚨"
          color="danger"
        />,
        <EnterpriseKPICard
          key="avg-processing"
          title="Temps Moyen de Traitement"
          value={kpiData.avgProcessingTime}
          icon="⏱️"
          change="-12%"
          changeType="positive"
        />,
        <EnterpriseKPICard
          key="resolution-rate"
          title="Taux de Résolution"
          value={kpiData.resolutionRate}
          icon="🎯"
          color="success"
          change="+3%"
          changeType="positive"
        />
      );
    }
    
    return cards;
  };

  const getTableColumns = () => {
    const baseColumns = [
      { key: 'id', label: 'ID' },
      { key: 'subject', label: 'Sujet' },
      { key: 'student', label: 'Étudiant' },
      { key: 'status', label: 'Statut', type: 'status' },
      { key: 'priority', label: 'Priorité', type: 'priority' },
      { key: 'submittedDate', label: 'Date' }
    ];

    if (userRole === 'TEACHER') {
      baseColumns.splice(4, 0, { key: 'assignedTo', label: 'Assigné à' });
    }

    return baseColumns;
  };

  const getFilters = () => {
    return [
      {
        key: 'status',
        label: 'Statut',
        options: [
          { value: 'OPEN', label: 'Ouvert' },
          { value: 'IN_PROGRESS', label: 'En cours' },
          { value: 'RESOLVED', label: 'Résolu' },
          { value: 'ALL', label: 'Tous' }
        ]
      },
      {
        key: 'priority',
        label: 'Priorité',
        options: [
          { value: 'LOW', label: 'Bas' },
          { value: 'MEDIUM', label: 'Moyen' },
          { value: 'HIGH', label: 'Élevé' },
          { value: 'URGENT', label: 'Urgent' }
        ]
      }
    ];
  };

  const getTitle = () => {
    const titles = {
      'STUDENT': 'Tableau de Bord - Étudiant',
      'TEACHER': 'Tableau de Bord - Enseignant',
      'SCOLARITE': 'Tableau de Bord - Scolarité',
      'DA': 'Tableau de Bord - Directeur Académique'
    };
    return titles[userRole] || 'Tableau de Bord';
  };

  if (loading) {
    return (
      <EnterpriseLayout title="Chargement..." userRole={userRole}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '400px',
          fontSize: '1.2rem',
          color: 'var(--gray-600)'
        }}>
          <div>Chargement des données...</div>
        </div>
      </EnterpriseLayout>
    );
  }

  return (
    <EnterpriseLayout title={getTitle()} userRole={userRole}>
      {/* KPI Cards Grid */}
      <div className="kpi-grid">
        {getKPICards()}
      </div>

      {/* Claims Table */}
      <EnterpriseDataTable
        title="Réclamations Récentes"
        data={claimsData}
        columns={getTableColumns()}
        filters={getFilters()}
        showFilters={true}
      />

      {/* Activity Feed */}
      <div className="activity-feed" style={{ marginTop: 'var(--space-2xl)' }}>
        <h3 style={{ 
          fontFamily: 'var(--font-heading)', 
          fontSize: '1.25rem', 
          fontWeight: '600',
          marginBottom: 'var(--space-lg)',
          color: 'var(--navy-primary)'
        }}>
          Activité Récente
        </h3>
        
        {[
          { icon: '📝', title: 'Nouvelle réclamation REQ-004', time: 'Il y a 2 heures' },
          { icon: '✅', title: 'REQ-002 marquée comme résolue', time: 'Il y a 3 heures' },
          { icon: '👤', title: 'Prof. Martin assigné à REQ-001', time: 'Il y a 5 heures' }
        ].map((activity, index) => (
          <div key={index} className="activity-item">
            <div className="activity-icon">{activity.icon}</div>
            <div className="activity-content">
              <div className="activity-title">{activity.title}</div>
              <div className="activity-time">{activity.time}</div>
            </div>
          </div>
        ))}
      </div>
    </EnterpriseLayout>
  );
};

export default EnterpriseDashboard;
