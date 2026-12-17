import React from 'react';
import './SummarySection.css';

const SummarySection = ({
  title,
  subtitle,
  stats,
  actions,
  className = '',
  compact = false
}) => {
  return (
    <div className={`summary-section ${compact ? 'summary-compact' : ''} ${className}`}>
      <div className="summary-header">
        <div className="summary-title-section">
          <h2 className="summary-title">{title}</h2>
          {subtitle && <p className="summary-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="summary-actions">{actions}</div>}
      </div>
      {stats && (
        <div className="summary-stats">
          {stats.map((stat, index) => (
            <div key={index} className="stat-item">
              <span className="stat-label">{stat.label}</span>
              <span className="stat-value">{stat.value}</span>
              {stat.description && (
                <span className="stat-description">{stat.description}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SummarySection;
