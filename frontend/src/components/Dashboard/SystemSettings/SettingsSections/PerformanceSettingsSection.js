import React from 'react';
import Hint from '../../../common/Hint/Hint';
import NumberInput from '../../../common/NumberInput/NumberInput';

const PerformanceSettingsSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Performance Settings</h2>
      <div className="settings-grid">
        <div className="setting-item">
          <label>API Rate Limit</label>
          <div className="setting-control">
            <NumberInput
              value={settings.apiRateLimit}
              onChange={(val) => handleSettingChange('apiRateLimit', val)}
              min={100}
              max={10000}
              step={100}
              label="requests/hour"
              labelPosition="right"
            />
            <Hint position="top-right" text="Maximum number of API requests allowed per hour per IP address. Helps prevent abuse and ensures fair usage.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Maximum API requests per hour (100-10000)</p>
        </div>
        
        <div className="setting-item">
          <label>Backup Frequency</label>
          <div className="setting-control">
            <select
              value={settings.backupFrequency}
              onChange={(e) => handleSettingChange('backupFrequency', e.target.value)}
              className="setting-input"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <Hint position="top-right" text="How often automated backups of the system data are performed.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">How often to perform automated backups</p>
        </div>
      </div>
    </div>
  );
};

export default PerformanceSettingsSection;
