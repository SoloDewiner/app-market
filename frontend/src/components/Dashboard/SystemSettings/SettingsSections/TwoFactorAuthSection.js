import React from 'react';
import Hint from '../../../common/Hint/Hint';
import Checkbox from '../../../common/Checkbox/Checkbox';

const TwoFactorAuthSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Two-Factor Authentication</h2>
      <div className="settings-grid">
        <div className="setting-item checkbox-item">
          <Checkbox
            checked={settings.enableTwoFactorAuth}
            onChange={(v) => handleSettingChange('enableTwoFactorAuth', v)}
            label={<>
              Enable Two-Factor Authentication
              <Hint position="top-right" text="When enabled, users can enable 2FA for additional security. Recommended for production environments.">
                <span className="hint-icon">ⓘ</span>
              </Hint>
            </>}
            description="Allow users to enable two-factor authentication"
          />
        </div>
      </div>
    </div>
  );
};

export default TwoFactorAuthSection;
