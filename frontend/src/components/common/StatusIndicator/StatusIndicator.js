import React from 'react';
import './StatusIndicator.css';

const StatusIndicator = ({ status, text, size = 'medium' }) => {
  return (
    <div className={`status-indicator ${status} ${size}`}>
      <span className="status-dot"></span>
      <span className="status-text">{text}</span>
    </div>
  );
};

export default StatusIndicator;
