import React from 'react';
import './EnterpriseTheme.css';

const EnterpriseKPICard = ({ 
  title, 
  value, 
  change, 
  changeType = 'positive', 
  icon, 
  color = 'gold' 
}) => {
  const getIconBackground = () => {
    switch (color) {
      case 'gold':
        return 'var(--gradient-gold)';
      case 'success':
        return 'var(--gradient-success)';
      case 'primary':
        return 'var(--gradient-primary)';
      default:
        return 'var(--gradient-gold)';
    }
  };

  const getChangeColor = () => {
    switch (changeType) {
      case 'positive':
        return 'kpi-change positive';
      case 'negative':
        return 'kpi-change negative';
      default:
        return 'kpi-change positive';
    }
  };

  return (
    <div className="kpi-card">
      <div className="kpi-header">
        <h3 className="kpi-title">{title}</h3>
        <div className="kpi-icon" style={{ background: getIconBackground() }}>
          {icon}
        </div>
      </div>
      
      <div className="kpi-value">{value}</div>
      
      {change && (
        <div className={`kpi-change ${getChangeColor()}`}>
          <span>{changeType === 'positive' ? '↑' : '↓'}</span>
          <span>{Math.abs(change)}%</span>
        </div>
      )}
    </div>
  );
};

export default EnterpriseKPICard;
