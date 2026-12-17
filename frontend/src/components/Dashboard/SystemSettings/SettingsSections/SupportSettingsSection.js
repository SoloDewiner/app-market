import React from 'react';
import Hint from '../../../common/Hint/Hint';
import NumberInput from '../../../common/NumberInput/NumberInput';

const SupportSettingsSection = ({ settings, handleSettingChange }) => {
  return (
    <div className="settings-section">
      <h2>Support Ticket Settings</h2>
      <div className="settings-grid">
        <div className="setting-item">
          <label>Enable Support System</label>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.supportEnabled ?? true}
                onChange={(e) => handleSettingChange('supportEnabled', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
            <Hint position="top-right" text="Enable or disable the support ticket system for all users.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Allow users to create and manage support tickets</p>
        </div>
        
        <div className="setting-item">
          <label>Minimum Balance Required</label>
          <div className="setting-control">
            <NumberInput
              value={settings.supportMinBalance ?? 0}
              onChange={(val) => handleSettingChange('supportMinBalance', val)}
              min={0}
              max={10000}
              step={0.01}
              label="USD"
              labelPosition="right"
            />
            <Hint position="top-right" text="Minimum account balance required for users to create support tickets. Set to 0 to allow all users.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Minimum balance to create tickets ($0-$10,000)</p>
        </div>
        
        <div className="setting-item">
          <label>Max Tickets Per Month</label>
          <div className="setting-control">
            <NumberInput
              value={settings.supportMaxTicketsPerMonth ?? 10}
              onChange={(val) => handleSettingChange('supportMaxTicketsPerMonth', val)}
              min={1}
              max={100}
              label="tickets"
              labelPosition="right"
            />
            <Hint position="top-right" text="Maximum number of support tickets a user can create per month.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Monthly ticket creation limit per user (1-100)</p>
        </div>
        
        <div className="setting-item">
          <label>Ticket Revival Period</label>
          <div className="setting-control">
            <NumberInput
              value={settings.supportTicketRevivalDays ?? 3}
              onChange={(val) => handleSettingChange('supportTicketRevivalDays', val)}
              min={1}
              max={30}
              label="days"
              labelPosition="right"
            />
            <Hint position="top-right" text="Number of days after closing before a ticket is automatically archived. Users can reopen tickets during this period.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Days before closed tickets are archived (1-30)</p>
        </div>
        
        <div className="setting-item">
          <label>Max Message Length</label>
          <div className="setting-control">
            <NumberInput
              value={settings.supportMaxMessageLength ?? 2000}
              onChange={(val) => handleSettingChange('supportMaxMessageLength', val)}
              min={100}
              max={10000}
              label="chars"
              labelPosition="right"
            />
            <Hint position="top-right" text="Maximum character length for support ticket messages.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Maximum message length (100-10,000 characters)</p>
        </div>
        
        <div className="setting-item">
          <label>Max Subject Length</label>
          <div className="setting-control">
            <NumberInput
              value={settings.supportMaxSubjectLength ?? 200}
              onChange={(val) => handleSettingChange('supportMaxSubjectLength', val)}
              min={20}
              max={500}
              label="chars"
              labelPosition="right"
            />
            <Hint position="top-right" text="Maximum character length for support ticket subjects.">
              <span className="hint-icon">ⓘ</span>
            </Hint>
          </div>
          <p className="setting-description">Maximum subject length (20-500 characters)</p>
        </div>
      </div>
    </div>
  );
};

export default SupportSettingsSection;
