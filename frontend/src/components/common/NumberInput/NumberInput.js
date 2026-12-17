import React, { useState, useRef, useEffect } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';
import './NumberInput.css';

/**
 * NumberInput - Reusable number input component with increment/decrement controls
 * 
 * @param {number} value - Current value
 * @param {function} onChange - Callback when value changes
 * @param {number} min - Minimum allowed value
 * @param {number} max - Maximum allowed value
 * @param {number} step - Increment/decrement step (default: 1)
 * @param {string} label - Label text to display next to input
 * @param {string} labelPosition - Position of label: 'left' or 'right' (default: 'left')
 * @param {boolean} disabled - Whether input is disabled
 * @param {string} className - Additional CSS classes
 * @param {number} holdDelay - Initial delay before hold-to-increment starts (ms, default: 500)
 * @param {number} holdInterval - Interval between increments when holding (ms, default: 100)
 */
const NumberInput = ({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label = '',
  labelPosition = 'left',
  disabled = false,
  className = '',
  holdDelay = 500,
  holdInterval = 100
}) => {
  const [localValue, setLocalValue] = useState(value);
  const valueRef = useRef(value);
  const holdTimerRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    setLocalValue(value);
    valueRef.current = value;
  }, [value]);

  const clampValue = (val) => {
    const numeric = typeof val === 'number' ? val : parseInt(val, 10);
    if (Number.isNaN(numeric)) {
      return min;
    }
    return Math.max(min, Math.min(max, numeric));
  };

  const commitValue = (next) => {
    valueRef.current = next;
    setLocalValue(next);
    onChange(next);
  };

  const adjustValue = (delta) => {
    const base = typeof valueRef.current === 'number' ? valueRef.current : min;
    const next = clampValue(base + delta);
    if (next === valueRef.current) {
      return false;
    }
    commitValue(next);
    return true;
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (val === '') {
      setLocalValue('');
      return;
    }
    const numVal = clampValue(val);
    commitValue(numVal);
  };

  const handleInputBlur = () => {
    if (localValue === '' || typeof localValue !== 'number') {
      commitValue(valueRef.current ?? min);
    }
  };

  const startHold = (delta) => {
    if (disabled) return;

    if (!adjustValue(delta)) {
      return;
    }

    holdTimerRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        if (!adjustValue(delta)) {
          stopHold();
        }
      }, holdInterval);
    }, holdDelay);
  };

  const stopHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => () => stopHold(), []);

  const currentValue = typeof localValue === 'number' ? localValue : valueRef.current ?? min;
  const containerClassName = ['number-input-container', className].filter(Boolean).join(' ');

  return (
    <div className={containerClassName}>
      <button
        className="btn-number-control"
        onMouseDown={() => startHold(-step)}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={() => startHold(-step)}
        onTouchEnd={stopHold}
        disabled={disabled || currentValue <= min}
        title="Decrease"
        type="button"
      >
        <FiMinus size={14} />
      </button>
      
      <div className="number-input-display">
        {label && labelPosition === 'left' && (
          <span className="number-input-label label-left">{label}</span>
        )}
        <input
          type="number"
          className="number-input-field"
          value={localValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
        />
        {label && labelPosition === 'right' && (
          <span className="number-input-label label-right">{label}</span>
        )}
      </div>
      
      <button
        className="btn-number-control"
        onMouseDown={() => startHold(step)}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={() => startHold(step)}
        onTouchEnd={stopHold}
        disabled={disabled || currentValue >= max}
        title="Increase"
        type="button"
      >
        <FiPlus size={14} />
      </button>
    </div>
  );
};

export default NumberInput;
