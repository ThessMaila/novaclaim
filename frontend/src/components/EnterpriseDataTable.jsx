import React, { useState } from 'react';
import './EnterpriseTheme.css';

const EnterpriseDataTable = ({ 
  title, 
  data, 
  columns, 
  filters,
  onFilterChange,
  showFilters = true 
}) => {
  const [filterValues, setFilterValues] = useState({});

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filterValues, [key]: value };
    setFilterValues(newFilters);
    if (onFilterChange) {
      onFilterChange(newFilters);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'OPEN': { class: 'status-open', label: 'Ouvert' },
      'IN_PROGRESS': { class: 'status-progress', label: 'En cours' },
      'RESOLVED': { class: 'status-resolved', label: 'Résolu' },
      'DELAYED': { class: 'status-delayed', label: 'Retardé' },
      'URGENT': { class: 'status-urgent', label: 'Urgent' },
      'SUBMITTED': { class: 'status-open', label: 'Soumis' },
      'REVIEWING': { class: 'status-progress', label: 'En révision' },
      'APPROVED': { class: 'status-resolved', label: 'Approuvé' },
      'REJECTED': { class: 'status-delayed', label: 'Rejeté' }
    };
    
    const config = statusConfig[status] || { class: 'status-open', label: status };
    return <span className={`status-badge ${config.class}`}>{config.label}</span>;
  };

  const getPriorityLabel = (priority) => {
    const priorityConfig = {
      'LOW': { class: 'priority-low', label: 'Bas' },
      'MEDIUM': { class: 'priority-medium', label: 'Moyen' },
      'HIGH': { class: 'priority-high', label: 'Élevé' },
      'URGENT': { class: 'priority-urgent', label: 'Urgent' }
    };
    
    const config = priorityConfig[priority] || { class: 'priority-low', label: priority };
    return <span className={`priority-label ${config.class}`}>{config.label}</span>;
  };

  return (
    <div className="enterprise-table">
      <div className="table-header">
        <h2 className="table-title">{title}</h2>
        {showFilters && filters && (
          <div className="table-filters">
            {filters.map((filter) => (
              <select
                key={filter.key}
                className="form-input"
                style={{ width: '150px' }}
                value={filterValues[filter.key] || ''}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
              >
                <option value="">{filter.label}</option>
                {filter.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ))}
          </div>
        )}
      </div>
      
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={row.id || index}>
                {columns.map((column) => (
                  <td key={column.key}>
                    {column.render ? column.render(row) : (
                      column.type === 'status' ? getStatusBadge(row[column.key]) :
                      column.type === 'priority' ? getPriorityLabel(row[column.key]) :
                      row[column.key]
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EnterpriseDataTable;
