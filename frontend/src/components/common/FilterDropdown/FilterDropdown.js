import React from 'react';
import './FilterDropdown.css';

const FilterDropdown = ({
  value,
  onChange,
  options,
  placeholder = "Select filter...",
  disabled = false,
  className = '',
  size = 'medium' // small, medium, large
}) => {
  const sizeClasses = {
    small: 'filter-small',
    medium: 'filter-medium',
    large: 'filter-large'
  };

  return (
    <select
      value={value !== undefined ? value : ''}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`filter-select ${sizeClasses[size]} ${className}`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default FilterDropdown;
