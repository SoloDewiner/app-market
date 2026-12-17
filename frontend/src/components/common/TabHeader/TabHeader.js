import React from 'react';
import './TabHeader.css';

const TabHeader = ({ icon: Icon, title, subtitle, children }) => {
  return (
    <div className="tab-header">
      <div className="tab-header-title">
        {Icon && <Icon className="tab-header-icon" />}
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="tab-header-subtitle">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="tab-header-actions">{children}</div>}
    </div>
  );
};

export default TabHeader;
