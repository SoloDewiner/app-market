import React from 'react';
import Hint from '../../../common/Hint/Hint';
import Checkbox from '../../../common/Checkbox/Checkbox';

const MaintenanceSettingsSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Maintenance Settings</h2>
      <div className="settings-grid">
        <div className="setting-item checkbox-item">
          <Checkbox
            checked={settings.maintenanceMode}
            onChange={(v) => handleSettingChange('maintenanceMode', v)}
            label={<>
              Enable Maintenance Mode
              <Hint position="top-right" text="When enabled, the platform is temporarily unavailable to users for maintenance. Only admins can access the system during maintenance.">
                <span className="hint-icon">ⓘ</span>
              </Hint>
            </>}
            description="Temporarily disable user access for maintenance"
          />
        </div>
        
        <div className="setting-item">
          <label>Maintenance Message</label>
          <div className="setting-control">
            <textarea
              value={settings.maintenanceMessage}
              onChange={(e) => handleSettingChange('maintenanceMessage', e.target.value)}
              className="setting-textarea"
              rows="3"
              placeholder="Maintenance message shown to users"
            />
            <Hint position="top-right" text="Custom message displayed to users when maintenance mode is enabled.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Message shown to users during maintenance</p>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceSettingsSection;
