import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiLock, FiEye, FiEyeOff, FiSave, FiXCircle, FiCheck, FiX, FiCopy, FiCheckCircle, FiMonitor, FiSmartphone, FiTablet, FiGlobe } from 'react-icons/fi';
import RefreshButton from '../../../common/RefreshButton/RefreshButton';
import StatusIndicator from '../../../common/StatusIndicator/StatusIndicator';
import './SecuritySection.css';

const SecuritySection = ({
  passwordData,
  passwordVisibility,
  hasUnsavedChanges,
  user,
  show2FASetup,
  show2FADisable,
  twoFactorQR,
  twoFactorSecret,
  twoFactorCode,
  disable2FACode,
  handlePasswordChange,
  togglePasswordVisibility,
  handleSavePassword,
  handleDiscardPasswordChanges,
  handleEnable2FA,
  handleDisable2FA,
  handleConfirm2FA,
  handleCancel2FA,
  handle2FACodeChange,
  handleConfirmDisable2FA,
  handleCancelDisable2FA,
  handleDisable2FACodeChange,
  handle2FACodeKeyPress,
  handleDisable2FACodeKeyPress,
  addNotification
}) => {
  // State for copy button feedback
  const [copiedSecret, setCopiedSecret] = useState(false);
  
  // State for login activity
  const [loginActivity, setLoginActivity] = useState([]);
  const [loginStats, setLoginStats] = useState(null);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [activityError, setActivityError] = useState(null);

  // Fetch login activity on mount
  useEffect(() => {
    fetchLoginActivity();
  }, []);

  const fetchLoginActivity = async () => {
    setLoadingActivity(true);
    setActivityError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/auth/login-activity?limit=10', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch login activity');
      }
      
      const data = await response.json();
      setLoginActivity(data.activity || []);
      setLoginStats(data.stats || null);
    } catch (error) {
      console.error('Error fetching login activity:', error);
      setActivityError('Unable to load login activity');
    } finally {
      setLoadingActivity(false);
    }
  };

  // Format timestamp for display
  const formatActivityTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  };

  // Get device icon based on device type
  const getDeviceIcon = (deviceType) => {
    switch (deviceType) {
      case 'mobile': return <FiSmartphone size={16} />;
      case 'tablet': return <FiTablet size={16} />;
      default: return <FiMonitor size={16} />;
    }
  };

  // Format login description
  const formatLoginDescription = (item) => {
    const browser = item.browser?.name || 'Unknown browser';
    const os = item.os?.name || 'Unknown OS';
    return `${browser} on ${os}`;
  };

  // Function to copy text to clipboard with feedback
  const handleCopySecret = async () => {
    try {
      if (!twoFactorSecret) {
        if (addNotification) {
          addNotification({
            type: 'error',
            title: 'Error',
            message: 'Secret not available. Please try setting up 2FA again.'
          });
        }
        return;
      }

      // Use the modern clipboard API with fallback
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(twoFactorSecret);
      } else {
        // Fallback method for older browsers or non-HTTPS contexts
        const textArea = document.createElement('textarea');
        textArea.value = twoFactorSecret;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (!successful) {
          throw new Error('Fallback copy failed');
        }
      }

      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);

      // Use the existing notification system
      if (addNotification) {
        addNotification({
          type: 'success',
          title: 'Copied!',
          message: 'Secret copied to clipboard successfully!'
        });
      }
    } catch (err) {
      if (addNotification) {
        addNotification({
          type: 'error',
          title: 'Copy Failed',
          message: 'Failed to copy to clipboard. Please copy manually: ' + twoFactorSecret.substring(0, 20) + '...'
        });
      }
    }
  };

  return (
    <motion.div 
      className="account-section"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
    >
      
      <div className="security-content">
        <div className="security-card">
          <h3>Change Password</h3>
          <p>Update your password to keep your account secure</p>
          
          <div className="password-form">
            <div className="form-group">
              <label>Current Password</label>
              <div className="password-input-container">
                <input
                  type={passwordVisibility.currentPassword ? "text" : "password"}
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className="password-input"
                  placeholder="Enter current password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => togglePasswordVisibility('currentPassword')}
                  aria-label={passwordVisibility.currentPassword ? "Hide password" : "Show password"}
                >
                  {passwordVisibility.currentPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>
            
            <div className="form-group">
              <label>New Password</label>
              <div className="password-input-container">
                <input
                  type={passwordVisibility.newPassword ? "text" : "password"}
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  className="password-input"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => togglePasswordVisibility('newPassword')}
                  aria-label={passwordVisibility.newPassword ? "Hide password" : "Show password"}
                >
                  {passwordVisibility.newPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>
            
            {passwordVisibility.newPassword === false && (
              <div className="form-group">
                <label>Confirm New Password</label>
                <div className="password-input-container">
                  <input
                    type={passwordVisibility.confirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    className="password-input"
                    placeholder="Confirm new password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => togglePasswordVisibility('confirmPassword')}
                    aria-label={passwordVisibility.confirmPassword ? "Hide password" : "Show password"}
                  >
                    {passwordVisibility.confirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>
            )}
            
            <div className="password-requirements">
              <h4>Password Requirements:</h4>
              <ul>
                <li>At least 8 characters long</li>
                <li>Include at least one uppercase letter (A-Z)</li>
                <li>Include at least one lowercase letter (a-z)</li>
                <li>Include at least one number (0-9)</li>
                <li>Include at least one special character (!@#$%^&* etc.)</li>
              </ul>
            </div>
            
            <div className="password-form-actions">
              <button 
                className="btn-save-password"
                onClick={handleSavePassword}
              >
                <FiSave size={16} />
                Update Password
              </button>
              {hasUnsavedChanges.password && (
                <button 
                  className="btn-discard-password"
                  onClick={handleDiscardPasswordChanges}
                >
                  <FiXCircle size={16} />
                  Discard Changes
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="security-card">
          <h3>Two-Factor Authentication</h3>
          <p>Add an extra layer of security to your account</p>
          
          <div className="two-factor-status">
            <StatusIndicator 
              status={user?.twoFactorEnabled ? 'enabled' : 'disabled'} 
              text={user?.twoFactorEnabled ? 'Enabled' : 'Disabled'} 
            />
            <button 
              className={`btn-2fa ${user?.twoFactorEnabled ? 'btn-2fa-disable' : 'btn-2fa-enable'}`}
              onClick={user?.twoFactorEnabled ? handleDisable2FA : handleEnable2FA}
            >
              {user?.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
            </button>
          </div>
          
          {user?.twoFactorEnabled && (
            <div className="two-factor-info">
              <p>Your account is protected with two-factor authentication.</p>
              <p>You'll need to enter a code from your authenticator app when logging in.</p>
            </div>
          )}
        </div>
        
        <div className="security-card">
          <div className="security-card-header">
            <div>
              <h3>Login Activity</h3>
              <p>Recent login attempts to your account</p>
            </div>
            <RefreshButton
              onRefresh={async () => { await fetchLoginActivity(); return true; }}
              size={16}
              title="Refresh activity"
            />
          </div>
          
          <div className="login-activity">
            {loadingActivity ? (
              <div className="activity-loading">
                <div className="loading-spinner-small"></div>
                <p>Loading activity...</p>
              </div>
            ) : activityError ? (
              <div className="activity-error">
                <p>{activityError}</p>
                <button onClick={fetchLoginActivity} className="retry-btn">Try Again</button>
              </div>
            ) : loginActivity.length === 0 ? (
              <div className="activity-empty">
                <FiGlobe size={32} />
                <p>No login activity recorded yet</p>
              </div>
            ) : (
              loginActivity.map((item) => (
                <div key={item.id} className="login-item">
                  <div className="login-device-icon">
                    {getDeviceIcon(item.deviceType)}
                  </div>
                  <div className="login-info">
                    <p className="login-description">
                      {item.success ? 'Login from ' : 'Failed login attempt from '}
                      {formatLoginDescription(item)}
                    </p>
                    <div className="login-meta">
                      <span className="login-time">{formatActivityTime(item.timestamp)}</span>
                      {item.location?.country && item.location.country !== 'Unknown' && (
                        <span className="login-location">
                          <FiGlobe size={12} />
                          {item.location.city ? `${item.location.city}, ` : ''}{item.location.country}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`login-status ${item.success ? 'success' : 'failed'}`}>
                    {item.success ? 'Success' : 'Failed'}
                  </span>
                </div>
              ))
            )}
          </div>
          
          {loginStats && (
            <div className="login-stats">
              <div className="login-stat">
                <span className="stat-value">{loginStats.totalLogins}</span>
                <span className="stat-label">Total (30d)</span>
              </div>
              <div className="login-stat success">
                <span className="stat-value">{loginStats.successfulLogins}</span>
                <span className="stat-label">Successful</span>
              </div>
              <div className="login-stat failed">
                <span className="stat-value">{loginStats.failedLogins}</span>
                <span className="stat-label">Failed</span>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* 2FA Setup Modal */}
      {show2FASetup && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Setup Two-Factor Authentication</h2>
              <button className="modal-close" onClick={handleCancel2FA}>
                <FiX size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p>Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.):</p>

              <div className="qr-code-container">
                {twoFactorQR && (
                  <div className="qr-code-wrapper">
                    <img src={twoFactorQR} alt="2FA QR Code" className="qr-code" />
                    <button
                      className={`copy-qr-btn ${copiedSecret ? 'copied' : ''}`}
                      onClick={handleCopySecret}
                      title="Copy secret to clipboard"
                    >
                      {copiedSecret ? <FiCheckCircle size={20} /> : <FiCopy size={20} />}
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Enter 6-digit code from your authenticator app:</label>
                <input
                  type="text"
                  value={twoFactorCode}
                  onChange={handle2FACodeChange}
                  onKeyPress={handle2FACodeKeyPress}
                  className="form-control"
                  placeholder="123456"
                  maxLength="6"
                />
              </div>
              <div className="modal-actions">
                <button className="btn-secondary" onClick={handleCancel2FA}>
                  Cancel
                </button>
                <button className="btn-primary" onClick={handleConfirm2FA}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* 2FA Disable Modal */}
      {show2FADisable && (
        <div className="modal-overlay">
          <div className="modal-content-2fa-disable">
            <div className="modal-header">
              <h2>Disable Two-Factor Authentication</h2>
              <button className="modal-close" onClick={handleCancelDisable2FA}>
                <FiX size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p>Enter a code from your authenticator app to disable two-factor authentication:</p>
              <div className="form-group">
                <label>6-digit code from your authenticator app:</label>
                <input
                  type="text"
                  value={disable2FACode}
                  onChange={handleDisable2FACodeChange}
                  onKeyPress={handleDisable2FACodeKeyPress}
                  className="form-control"
                  placeholder="123456"
                  maxLength="6"
                />
              </div>
              <div className="modal-actions">
                <button className="btn-secondary" onClick={handleCancelDisable2FA}>
                  Cancel
                </button>
                <button className="btn-primary" onClick={handleConfirmDisable2FA}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default SecuritySection;
