import React from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import Checkbox from '../../../../common/Checkbox/Checkbox';

const UsageLimitsSection = ({ 
  formData, 
  handleUsageLimitChange,
  handleAddLimit,
  handleRemoveLimit,
  handleLimitChange
}) => {
  return (
    <div className="form-section">
      <h3>Usage Limits</h3>
      
      <div className="form-group">
        <Checkbox
          checked={formData.usageLimits.enabled}
          onChange={(checked) => handleUsageLimitChange('enabled', checked)}
          label="Enable Usage Limits"
        />
      </div>

      {formData.usageLimits.enabled && (
        <>
          <div className="form-group">
            <label>Reset Period</label>
            <select
              value={formData.usageLimits.resetPeriod}
              onChange={(e) => handleUsageLimitChange('resetPeriod', e.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="never">Never Reset</option>
            </select>
          </div>

          <div className="form-group">
            <label>Limits</label>
            <div className="limits-list">
              {formData.usageLimits.limits.map((limit, index) => (
                <div key={index} className="limit-item">
                  <input
                    type="text"
                    value={limit.name}
                    onChange={(e) => handleLimitChange(index, 'name', e.target.value)}
                    placeholder="Limit name (e.g., API Calls)"
                  />
                  <input
                    type="number"
                    value={limit.value}
                    onChange={(e) => handleLimitChange(index, 'value', e.target.value)}
                    placeholder="Value"
                    min="0"
                  />
                  <select
                    value={limit.unit}
                    onChange={(e) => handleLimitChange(index, 'unit', e.target.value)}
                  >
                    <option value="count">Count</option>
                    <option value="gb">GB</option>
                    <option value="mb">MB</option>
                    <option value="hours">Hours</option>
                    <option value="requests">Requests</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveLimit(index)}
                    className="remove-btn"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddLimit}
                className="add-btn"
              >
                <FiPlus /> Add Limit
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default UsageLimitsSection;
