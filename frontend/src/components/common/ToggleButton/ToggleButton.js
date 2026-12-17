import React from 'react';
import { FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import './ToggleButton.css';

const ToggleButton = ({ 
  isActive, 
  onClick, 
  disabled = false, 
  activeLabel = 'Active', 
  inactiveLabel = 'Inactive',
  showIcon = true,
  showLabel = true,
  showDot = false,
  size = 'md',
  className = ''
}) => {
  return (
    <button
      className={`toggle-status-btn ${isActive ? 'active' : 'inactive'} ${size} ${className}`}
      onClick={onClick}
      disabled={disabled}
      title={isActive ? `Click to set ${inactiveLabel}` : `Click to set ${activeLabel}`}
    >
      {showDot && (
        <span className={`toggle-dot ${isActive ? 'dot-active' : 'dot-inactive'}`}></span>
      )}
      {showIcon && (
        <span className="toggle-icon">
          {isActive ? <FiToggleRight size={18} /> : <FiToggleLeft size={18} />}
        </span>
      )}
      {showLabel && (
        <span className="toggle-label">
          {isActive ? activeLabel : inactiveLabel}
        </span>
      )}
    </button>
  );
};

export default ToggleButton;
