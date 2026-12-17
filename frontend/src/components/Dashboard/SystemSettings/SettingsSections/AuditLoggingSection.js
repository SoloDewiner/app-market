import React from 'react';
import Hint from '../../../common/Hint/Hint';
import Checkbox from '../../../common/Checkbox/Checkbox';
import NumberInput from '../../../common/NumberInput/NumberInput';

const AuditLoggingSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Audit Logging</h2>
      <div className="settings-grid">
        <div className="setting-item checkbox-item">
          <Checkbox
            checked={settings.enableAuditLogging}
            onChange={(v) => handleSettingChange('enableAuditLogging', v)}
            label={<>
              Enable Audit Logging
              <Hint position="top-right" text="When enabled, system events and user actions are logged for security and compliance purposes.">
                <span className="hint-icon">ⓘ</span>
              </Hint>
            </>}
            description="Log system events and user actions for security"
          />
        </div>
        
        <div className="setting-item">
          <label>Log Retention Period</label>
          <div className="setting-control">
            <NumberInput
              value={settings.retentionPeriod}
              onChange={(val) => handleSettingChange('retentionPeriod', val)}
              min={7}
              max={365}
              label="days"
              labelPosition="right"
            />
            <Hint position="top-right" text="How long audit logs are retained before automatic deletion for storage management.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">How long to keep audit logs (7-365 days)</p>
        </div>
      </div>
    </div>
  );
};

export default AuditLoggingSection;
