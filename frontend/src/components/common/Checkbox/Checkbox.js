import React from 'react';
import './Checkbox.css';

/*
  Reusable styled Checkbox component
  Props:
  - checked: boolean
  - onChange: (checked:boolean) => void
  - label: string | node
  - description?: string
  - disabled?: boolean
  - name?: string
*/
const Checkbox = ({ checked, onChange, label, description, disabled = false, name }) => {
  return (
    <label className={`ui-checkbox ${disabled ? 'disabled' : ''}`}>{/* eslint-disable-line jsx-a11y/label-has-associated-control */}
      <input
        type="checkbox"
        className="ui-checkbox-input"
        checked={!!checked}
        onChange={(e) => !disabled && onChange(e.target.checked)}
        disabled={disabled}
        name={name}
      />
      <span className="ui-checkbox-box" aria-hidden="true">
        <svg className="ui-checkbox-check" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="ui-checkbox-label">
        <span className="ui-checkbox-title">{label}</span>
        {description && <span className="ui-checkbox-desc">{description}</span>}
      </span>
    </label>
  );
};

export default Checkbox;
