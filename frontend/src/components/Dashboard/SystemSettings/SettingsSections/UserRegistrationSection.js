import React from 'react';
import Hint from '../../../common/Hint/Hint';
import Checkbox from '../../../common/Checkbox/Checkbox';

const UserRegistrationSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>User Registration</h2>
      <div className="settings-grid">
        <div className="setting-item checkbox-item">
          <Checkbox
            checked={settings.enableUserRegistration}
            onChange={(v) => handleSettingChange('enableUserRegistration', v)}
            label={<>
              Enable User Registration
              <Hint position="top-right" text="When enabled, new users can create accounts on the platform. Disable this to prevent new user registrations.">
                <span className="hint-icon">ⓘ</span>
              </Hint>
            </>}
            description="Allow new users to register for accounts"
          />
        </div>

        <div className="setting-item checkbox-item">
          <Checkbox
            checked={settings.requireEmailVerification}
            onChange={(v) => handleSettingChange('requireEmailVerification', v)}
            label={<>
              Require Email Verification
              <Hint position="top-right" text="When enabled, new users must verify their email address before they can access the platform.">
                <span className="hint-icon">ⓘ</span>
              </Hint>
            </>}
            description="Require email verification for new accounts"
          />
        </div>
      </div>
    </div>
  );
};

export default UserRegistrationSection;
