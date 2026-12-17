import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { FiUser, FiLock, FiCheck, FiXCircle, FiX } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import ProfileSection from './ProfileSection/ProfileSection';
import SecuritySection from './SecuritySection/SecuritySection';
import './AccountManagement.css';

const AccountManagement = () => {
  const { user, updateProfile, changePassword, refreshUserData, validateCurrentToken } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Get initial section from URL or default to 'profile'
  const initialSection = searchParams.get('section') || 'profile';
  const [activeSection, setActiveSection] = useState(initialSection);
  const [isEditing, setIsEditing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  
  // Refs to track if validation has been done
  const hasValidatedOnMount = useRef(false);
  const previousActiveSection = useRef(activeSection);
  
  // Update active section and URL
  const updateActiveSection = (section) => {
    setActiveSection(section);
    
    // Update URL with section parameter
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set('section', section);
    navigate(`${location.pathname}?${newSearchParams.toString()}`, { replace: true });
  };
  
  // Initialize component without routing interference
  useEffect(() => {
    // Component initialization logic
  }, []);
  
  // Profile state
  const [profileData, setProfileData] = useState({
    displayName: '',
    email: '',
    profilePicture: null,
    selectedIcon: null,
    selectedIconId: null,
    selectedIconUrl: null,
  });
  
  // Store original profile data for change detection
  const [originalProfileData, setOriginalProfileData] = useState({
    displayName: '',
    email: '',
    profilePicture: null,
    selectedIcon: null,
    selectedIconId: null,
    selectedIconUrl: null,
  });
  
  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  // Store original password data for discard functionality
  const [originalPasswordData, setOriginalPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  // Password visibility state
  const [passwordVisibility, setPasswordVisibility] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });
  
  // Track if there are unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState({
    profile: false,
    password: false
  });
  
  // 2FA state
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [show2FADisable, setShow2FADisable] = useState(false);
  const [twoFactorSecret, setTwoFactorSecret] = useState('');
  const [twoFactorQR, setTwoFactorQR] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const twoFactorCodeRef = useRef(twoFactorCode);
  twoFactorCodeRef.current = twoFactorCode;

  const [disable2FACode, setDisable2FACode] = useState('');
  const disable2FACodeRef = useRef(disable2FACode);
  disable2FACodeRef.current = disable2FACode;

  // Disable body scroll when 2FA modals are open
  useEffect(() => {
    if (show2FASetup || show2FADisable) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [show2FASetup, show2FADisable]);

  // Manual refresh function - returns boolean for RefreshButton
  const handleManualRefresh = async () => {
    try {
      // Use validateCurrentToken which calls the validate endpoint and gets complete user data
      const isValid = await validateCurrentToken(true);
      if (isValid) {
        // No success notification - RefreshButton animation indicates success
        return true;
      }
      return false;
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Refresh Failed',
        message: 'Failed to refresh account data. Please try again.',
        duration: 3000,
      });
      return false;
    }
  };
  
  
  // Initialize profile data on component mount
  useEffect(() => {
    const initializeComponent = () => {
      if (user && !isEditing) {
        const initialProfileData = {
          displayName: user.displayName || user.email.split('@')[0],
          email: user.email,
          profilePicture: user.profilePicture || null,
          selectedIcon: user.selectedIcon || null,
          selectedIconId: user.selectedIconId || null,
          selectedIconUrl: user.selectedIconUrl || null,
        };
        setProfileData(initialProfileData);
        setOriginalProfileData(initialProfileData);
      }
      setInitialLoading(false);
    };

    initializeComponent();
  }, [user, isEditing]);
  
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Track unsaved changes
    setHasUnsavedChanges(prev => ({
      ...prev,
      profile: true
    }));
  };
  
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Track unsaved changes
    setHasUnsavedChanges(prev => ({
      ...prev,
      password: true
    }));
  };
  
  const togglePasswordVisibility = (field) => {
    setPasswordVisibility(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
    
    // Special handling for newPassword toggle
    if (field === 'newPassword') {
      // When toggling newPassword, also hide confirmPassword
      setPasswordVisibility(prev => ({
        ...prev,
        confirmPassword: false
      }));
    }
  };
  
  // Handle selecting a predefined icon (emoji). Passing null clears selection (fallback to initial)
  const handleSelectIcon = (icon) => {
    // icon could be: null, emoji string, or object { id, url } from API
    let next = {
      selectedIcon: null,
      selectedIconId: null,
      selectedIconUrl: null,
    };
    if (!icon) {
      // none selected -> fallback to initial
      next = { selectedIcon: null, selectedIconId: null, selectedIconUrl: null };
    } else if (typeof icon === 'string') {
      // emoji path (legacy)
      next = { selectedIcon: icon, selectedIconId: null, selectedIconUrl: null };
    } else if (typeof icon === 'object') {
      next = { selectedIcon: null, selectedIconId: icon.id || null, selectedIconUrl: icon.url || null };
    }
    setProfileData(prev => ({
      ...prev,
      ...next,
      // Clear profile picture when a predefined icon is chosen
      profilePicture: (next.selectedIcon || next.selectedIconId) ? null : prev.profilePicture,
    }));
    setHasUnsavedChanges(prev => ({ ...prev, profile: true }));
  };
  
  const handleSaveProfile = async () => {
    // Check if there are actual changes
    let hasChanges = 
      profileData.displayName !== originalProfileData.displayName ||
      profileData.profilePicture !== originalProfileData.profilePicture ||
      profileData.selectedIcon !== originalProfileData.selectedIcon ||
      profileData.selectedIconId !== originalProfileData.selectedIconId;
    if (!hasChanges && hasUnsavedChanges.profile) {
      hasChanges = true;
    }
    
    if (!hasChanges) {
      addNotification({
        type: 'info',
        title: 'No Changes',
        message: 'No changes detected. Profile not updated.'
      });
      setIsEditing(false);
      return;
    }
    
    try {
      // In a real app, this would make an API call
      // Persist only relevant fields
      await updateProfile({
        displayName: profileData.displayName,
        selectedIcon: profileData.selectedIcon,
        selectedIconId: profileData.selectedIconId,
        // profilePicture intentionally omitted
      });
      
      // Update original profile data after successful save
      setOriginalProfileData(profileData);
      
      addNotification({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your profile has been successfully updated.'
      });
      
      setIsEditing(false);
      
      // Reset unsaved changes flag
      setHasUnsavedChanges(prev => ({
        ...prev,
        profile: false
      }));
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Update Failed',
        message: error.message || 'Failed to update profile.'
      });
    }
  };
  
  const handleSavePassword = async () => {
    // Validate passwords
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'New passwords do not match.'
      });
      return;
    }
    
    if (passwordData.newPassword.length < 8) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Password must be at least 8 characters long.'
      });
      return;
    }
    
    // Check for uppercase letter
    if (!/[A-Z]/.test(passwordData.newPassword)) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Password must include at least one uppercase letter.'
      });
      return;
    }
    
    // Check for lowercase letter
    if (!/[a-z]/.test(passwordData.newPassword)) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Password must include at least one lowercase letter.'
      });
      return;
    }
    
    // Check for number
    if (!/[0-9]/.test(passwordData.newPassword)) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Password must include at least one number.'
      });
      return;
    }
    
    // Check for special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordData.newPassword)) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Password must include at least one special character.'
      });
      return;
    }
    
    if (!passwordData.currentPassword) {
      addNotification({
        type: 'error',
        title: 'Password Error',
        message: 'Please enter your current password.'
      });
      return;
    }
    
    try {
      const result = await changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      
      if (result.success) {
        addNotification({
          type: 'success',
          title: 'Password Updated',
          message: result.message || 'Your password has been successfully updated.'
        });
        
        // Reset password fields and visibility
        const resetPasswordData = {
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        };
        
        setPasswordData(resetPasswordData);
        setOriginalPasswordData(resetPasswordData);
        setPasswordVisibility({
          currentPassword: false,
          newPassword: false,
          confirmPassword: false
        });
        
        // Reset unsaved changes flag
        setHasUnsavedChanges(prev => ({
          ...prev,
          password: false
        }));
      } else {
        // Handle specific error cases
        addNotification({
          type: 'error',
          title: 'Update Failed',
          message: result.message || 'Failed to update password.'
        });
      }
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Update Failed',
        message: error.message || 'Failed to update password.'
      });
    }
  };
  
  const handleCancelEdit = () => {
    // Reset to original data
    setProfileData(originalProfileData);
    setIsEditing(false);
    
    // Reset unsaved changes flag
    setHasUnsavedChanges(prev => ({
      ...prev,
      profile: false
    }));
  };
  
  const handleDiscardPasswordChanges = () => {
    // Reset to original password data
    setPasswordData({
      currentPassword: originalPasswordData.currentPassword,
      newPassword: originalPasswordData.newPassword,
      confirmPassword: originalPasswordData.confirmPassword
    });
    
    // Reset unsaved changes flag
    setHasUnsavedChanges(prev => ({
      ...prev,
      password: false
    }));
  };
  
  // Handle enabling 2FA
  const handleEnable2FA = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to setup 2FA');
      }

      const data = await response.json();
      setTwoFactorQR(data.qrCode);
      setTwoFactorSecret(data.secret);
      setShow2FASetup(true);
      
      // Auto-focus the input field after modal opens
      setTimeout(() => {
        const input = document.querySelector('.form-control[placeholder="123456"]');
        if (input) input.focus();
      }, 100);
    } catch (error) {
      addNotification({
        type: 'error',
        title: '2FA Setup Failed',
        message: error.message
      });
    }
  };
  
  // Handle disabling 2FA
  const handleDisable2FA = () => {
    // Show the disable 2FA modal
    setShow2FADisable(true);
    
    // Auto-focus the input field after modal opens
    setTimeout(() => {
      const input = document.querySelector('.form-control[placeholder="123456"]');
      if (input) input.focus();
    }, 100);
  };
  
  // Handle confirming 2FA disable
  const handleConfirmDisable2FA = async (code) => {
    try {
      // Validate 2FA code
      const codeToValidate = code || disable2FACodeRef.current;
      if (!codeToValidate) {
        addNotification({
          type: 'error',
          title: 'Invalid Code',
          message: 'Please enter the 6-digit code from your authenticator app'
        });
        return;
      }
      
      if (codeToValidate.length !== 6 || !/^\d{6}$/.test(codeToValidate)) {
        addNotification({
          type: 'error',
          title: 'Invalid Code',
          message: 'Please enter exactly 6 digits'
        });
        return;
      }
      
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: codeToValidate })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to disable 2FA');
      }
      
      // Validate token to get updated user data with 2FA status
      await validateCurrentToken(false);
      setShow2FADisable(false);
      setDisable2FACode('');
      
      addNotification({
        type: 'success',
        title: '2FA Disabled',
        message: 'Two-factor authentication has been disabled'
      });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '2FA Disable Failed',
        message: error.message
      });
    }
  };
  
  // Handle canceling 2FA disable
  const handleCancelDisable2FA = () => {
    setShow2FADisable(false);
    setDisable2FACode('');
    
    // Additional cleanup to ensure no trace of 2FA data remains
    setTimeout(() => {
      setDisable2FACode('');
    }, 100);
  };
  
  // Handle disable 2FA code input change
  const handleDisable2FACodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6); // Only allow digits, max 6
    setDisable2FACode(value);
    
    // Auto-submit when 6 digits are entered
    if (value.length === 6) {
      setTimeout(() => handleConfirmDisable2FA(value), 0);
    }
  };
  
  // Handle disable 2FA code key press
  const handleDisable2FACodeKeyPress = (e) => {
    if (e.key === 'Enter' && disable2FACode.length === 6) {
      handleConfirmDisable2FA();
    }
  };
  
  // Handle confirming 2FA setup
  const handleConfirm2FA = async (code) => {
    try {
      // Validate 2FA code
      const codeToValidate = code || twoFactorCodeRef.current;
      if (!codeToValidate) {
        addNotification({
          type: 'error',
          title: 'Invalid Code',
          message: 'Please enter the 6-digit code from your authenticator app'
        });
        return;
      }
      
      if (codeToValidate.length !== 6 || !/^\d{6}$/.test(codeToValidate)) {
        addNotification({
          type: 'error',
          title: 'Invalid Code',
          message: 'Please enter exactly 6 digits'
        });
        return;
      }
      
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch('/api/auth/2fa/confirm', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: codeToValidate })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to confirm 2FA');
      }
      
      // Validate token to get updated user data with 2FA status
      await validateCurrentToken(false);
      setShow2FASetup(false);
      setTwoFactorCode('');
      
      addNotification({
        type: 'success',
        title: '2FA Enabled',
        message: 'Two-factor authentication has been enabled successfully'
      });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '2FA Confirmation Failed',
        message: error.message
      });
    }
  };
  
  // Handle canceling 2FA setup
  const handleCancel2FA = () => {
    setShow2FASetup(false);
    setTwoFactorCode('');
    setTwoFactorSecret('');
    setTwoFactorQR('');
    
    // Additional cleanup to ensure no trace of 2FA data remains
    setTimeout(() => {
      setTwoFactorSecret('');
      setTwoFactorQR('');
    }, 100);
  };
  
  // Handle 2FA code input change
  const handle2FACodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6); // Only allow digits, max 6
    setTwoFactorCode(value);
    
    // Auto-submit when 6 digits are entered
    if (value.length === 6) {
      setTimeout(() => handleConfirm2FA(value), 0);
    }
  };
  
  // Handle 2FA code key press
  const handle2FACodeKeyPress = (e) => {
    if (e.key === 'Enter' && twoFactorCode.length === 6) {
      handleConfirm2FA();
    }
  };
  
  // Update original password data when component mounts or when password data changes
  useEffect(() => {
    setOriginalPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
  }, []);
  
  // Show loading state while initializing
  if (initialLoading) {
    return (
      <div className="account-management">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading account information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="account-management">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader 
          icon={FiUser} 
          title="Account Management"
          subtitle="Manage your profile information and security settings"
        />
      </motion.div>
      
      <div className="account-content">
        <div className="account-sidebar">
          <ul className="account-nav">
            <li 
              className={`account-nav-item ${activeSection === 'profile' ? 'active' : ''}`}
              onClick={() => updateActiveSection('profile')}
            >
              <FiUser size={18} />
              <span>Profile Information</span>
            </li>
            <li 
              className={`account-nav-item ${activeSection === 'security' ? 'active' : ''}`}
              onClick={() => updateActiveSection('security')}
            >
              <FiLock size={18} />
              <span>Password & Security</span>
            </li>
          </ul>
        </div>
        
        <div className="account-main">
          {activeSection === 'profile' && (
            <ProfileSection
              profileData={profileData}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              handleProfileChange={handleProfileChange}
              handleSaveProfile={handleSaveProfile}
              handleCancelEdit={handleCancelEdit}
              handleSelectIcon={handleSelectIcon}
              handleManualRefresh={handleManualRefresh}
              refreshing={refreshing}
              user={user}
            />
          )}
          
          {activeSection === 'security' && (
            <SecuritySection
              passwordData={passwordData}
              passwordVisibility={passwordVisibility}
              hasUnsavedChanges={hasUnsavedChanges}
              user={user}
              show2FASetup={show2FASetup}
              show2FADisable={show2FADisable}
              twoFactorQR={twoFactorQR}
              twoFactorCode={twoFactorCode}
              twoFactorSecret={twoFactorSecret}
              disable2FACode={disable2FACode}
              handlePasswordChange={handlePasswordChange}
              togglePasswordVisibility={togglePasswordVisibility}
              handleSavePassword={handleSavePassword}
              handleDiscardPasswordChanges={handleDiscardPasswordChanges}
              handleEnable2FA={handleEnable2FA}
              handleDisable2FA={handleDisable2FA}
              handleConfirm2FA={handleConfirm2FA}
              handleCancel2FA={handleCancel2FA}
              handle2FACodeChange={handle2FACodeChange}
              handleConfirmDisable2FA={handleConfirmDisable2FA}
              handleCancelDisable2FA={handleCancelDisable2FA}
              handleDisable2FACodeChange={handleDisable2FACodeChange}
              handle2FACodeKeyPress={handle2FACodeKeyPress}
              handleDisable2FACodeKeyPress={handleDisable2FACodeKeyPress}
              addNotification={addNotification}
            />
          )}
        </div>
      </div>
      
    </div>
  );
};

export default AccountManagement;
