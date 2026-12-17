import React from 'react';
import Hint from '../../../common/Hint/Hint';
import NumberInput from '../../../common/NumberInput/NumberInput';

const SecuritySettingsSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Security Settings</h2>
      <div className="settings-grid">
        <div className="setting-item">
          <label>Max Login Attempts</label>
          <div className="setting-control">
            <NumberInput
              value={settings.maxLoginAttempts}
              onChange={(val) => handleSettingChange('maxLoginAttempts', val)}
              min={1}
              max={20}
              label="attempts"
              labelPosition="right"
            />
            <Hint position="top-right" text="Maximum number of failed login attempts before account is locked. Helps prevent brute force attacks.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Maximum failed login attempts before account lockout (1-20)</p>
        </div>
        
        <div className="setting-item">
          <label>Lockout Duration</label>
          <div className="setting-control">
            <NumberInput
              value={settings.lockoutDuration}
              onChange={(val) => handleSettingChange('lockoutDuration', val)}
              min={1}
              max={1440}
              label="minutes"
              labelPosition="right"
            />
            <Hint position="top-right" text="Duration for which an account remains locked after reaching max login attempts.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Account lockout duration (1-1440 minutes)</p>
        </div>
        
        <div className="setting-item">
          <label>Session Timeout</label>
          <div className="setting-control">
            <NumberInput
              value={settings.sessionTimeout}
              onChange={(val) => handleSettingChange('sessionTimeout', val)}
              min={5}
              max={1440}
              label="minutes"
              labelPosition="right"
            />
            <Hint position="top-right" text="Duration of user session before automatic logout for security.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Automatic logout after inactivity (5-1440 minutes)</p>
        </div>
        
        <div className="setting-item">
          <label>Logout Countdown</label>
          <div className="setting-control">
            <NumberInput
              value={settings.logoutCountdown}
              onChange={(val) => handleSettingChange('logoutCountdown', val)}
              min={1}
              max={30}
              label="seconds"
              labelPosition="right"
            />
            <Hint position="top-right" text="The countdown duration before automatic logout occurs. Users can cancel the logout during this period.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Countdown duration before automatic logout (1-30 seconds)</p>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettingsSection;
