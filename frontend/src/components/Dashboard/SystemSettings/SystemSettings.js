import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FiSettings } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import SecuritySettingsSection from './SettingsSections/SecuritySettingsSection';
import UserRegistrationSection from './SettingsSections/UserRegistrationSection';
import AuditLoggingSection from './SettingsSections/AuditLoggingSection';
import TwoFactorAuthSection from './SettingsSections/TwoFactorAuthSection';
import MaintenanceSettingsSection from './SettingsSections/MaintenanceSettingsSection';
import PerformanceSettingsSection from './SettingsSections/PerformanceSettingsSection';
import SupportSettingsSection from './SettingsSections/SupportSettingsSection';
import './SystemSettings.css';

const SystemSettings = () => {
  const { user, canAccessOwnerFeatures } = useAuth();
  const { addNotification } = useNotification();
  
  // Check if user is owner
  const isOwner = canAccessOwnerFeatures();
  
  // Settings state
  const [settings, setSettings] = useState({
    displayNameMaxLength: 50,
    emailMaxLength: 254,
    
    // Additional settings
    maxLoginAttempts: 5,
    lockoutDuration: 30, // minutes
    sessionTimeout: 60, // minutes
    logoutCountdown: 5, // seconds
    enableUserRegistration: true,
    requireEmailVerification: true,
    enableAuditLogging: true,
    retentionPeriod: 90, // days
    enableTwoFactorAuth: true,
    
    // New settings
    maintenanceMode: false,
    maintenanceMessage: 'The system is currently under maintenance. Please try again later.',
    apiRateLimit: 1000, // requests per hour
    backupFrequency: 'daily'
  });
  
  // Store original settings for discard functionality
  const [originalSettings, setOriginalSettings] = useState({
    displayNameMaxLength: 50,
    emailMaxLength: 254,
    
    // Additional settings
    maxLoginAttempts: 5,
    lockoutDuration: 30, // minutes
    sessionTimeout: 60, // minutes
    logoutCountdown: 5, // seconds
    enableUserRegistration: true,
    requireEmailVerification: true,
    enableAuditLogging: true,
    retentionPeriod: 90, // days
    enableTwoFactorAuth: true,
    
    // New settings
    maintenanceMode: false,
    maintenanceMessage: 'The system is currently under maintenance. Please try again later.',
    apiRateLimit: 1000, // requests per hour
    backupFrequency: 'daily'
  });
  
  const [loading, setLoading] = useState(false);
  
  // Initialize settings from backend
  const hasFetchedRef = useRef(false);
  
  useEffect(() => {
    const fetchSettings = async () => {
      // Only fetch if user is owner and we haven't fetched yet
      if (!isOwner || hasFetchedRef.current) return;
      
      try {
        console.log('Fetching system settings...');
        hasFetchedRef.current = true; // Set this before the request to prevent multiple calls
        // Get token from localStorage if not available in state
        const tokenToUse = localStorage.getItem('authToken');
        
        const response = await fetch('/api/system-settings', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${tokenToUse}`,
          },
        });
        
        console.log('System settings response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('System settings data:', data);
          console.log('Setting settings and originalSettings to:', data);
          console.log('enableUserRegistration in fetched data:', data.enableUserRegistration, typeof data.enableUserRegistration);
          setSettings(data);
          setOriginalSettings(data);
        } else {
          const errorText = await response.text();
          console.error('Failed to fetch settings:', response.status, errorText);
          throw new Error(`Failed to fetch settings: ${response.status} ${errorText}`);
        }
      } catch (error) {
        console.error('Error fetching system settings:', error);
        // DO NOT reset the ref here. This prevents repeated requests if the API call fails.
        // The user can manually refresh the page to try again.
        addNotification({
          type: 'error',
          title: 'Load Failed',
          message: `Failed to load system settings: ${error.message}`
        });
      }
    };
    
    fetchSettings();
    
    // Cleanup function - DO NOT reset the ref when component unmounts
    // This prevents repeated requests when the component remounts during transitions
    // The ref will persist across component remounts to ensure we only fetch once
  }, [isOwner, addNotification]);
  
  const handleSettingChange = (field, value) => {
    // Apply boundary checks
    if (field === 'displayNameMaxLength') {
      // Ensure display name max length is between 10 and 100
      value = Math.max(10, Math.min(100, parseInt(value) || 50));
    } else if (field === 'emailMaxLength') {
      // Ensure email max length is between 50 and 320
      value = Math.max(50, Math.min(320, parseInt(value) || 254));
    } else if (field === 'maxLoginAttempts') {
      // Ensure max login attempts is between 1 and 20
      value = Math.max(1, Math.min(20, parseInt(value) || 5));
    } else if (field === 'lockoutDuration') {
      // Ensure lockout duration is between 1 and 1440 minutes (24 hours)
      value = Math.max(1, Math.min(1440, parseInt(value) || 30));
    } else if (field === 'sessionTimeout') {
      // Ensure session timeout is between 5 and 1440 minutes (24 hours)
      value = Math.max(5, Math.min(1440, parseInt(value) || 60));
    } else if (field === 'logoutCountdown') {
      // Ensure logout countdown is between 1 and 30 seconds
      value = Math.max(1, Math.min(30, parseInt(value) || 5));
    } else if (field === 'retentionPeriod') {
      // Ensure retention period is between 7 and 365 days
      value = Math.max(7, Math.min(365, parseInt(value) || 90));
    }
    
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  const handleSaveSettings = async () => {
    if (!isOwner) {
      addNotification({
        type: 'error',
        title: 'Access Denied',
        message: 'Only owners can modify system settings.'
      });
      return;
    }
    
    // Check if there are any changes
    if (JSON.stringify(settings) === JSON.stringify(originalSettings)) {
      addNotification({
        type: 'info',
        title: 'No Changes',
        message: 'No changes detected. Settings are already up to date.'
      });
      return;
    }
    
    setLoading(true);
    
    try {
      console.log('Saving system settings:', settings);
      // Get token from localStorage if not available in state
      const tokenToUse = localStorage.getItem('authToken');
      
      const response = await fetch('/api/system-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenToUse}`,
        },
        body: JSON.stringify(settings)
      });
      
      console.log('Save settings response status:', response.status);
      
      if (response.ok) {
        // Update original settings after successful save
        setOriginalSettings(settings);
        
        addNotification({
          type: 'success',
          title: 'Settings Saved',
          message: 'System settings have been updated successfully.'
        });
      } else {
        const errorText = await response.text();
        console.error('Failed to save settings:', response.status, errorText);
        throw new Error(`Failed to save settings: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      addNotification({
        type: 'error',
        title: 'Save Failed',
        message: `Failed to save system settings: ${error.message}`
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleDiscardChanges = async () => {
    // Reset to original settings
    setSettings(originalSettings);
    
    addNotification({
      type: 'info',
      title: 'Changes Discarded',
      message: 'System settings have been reset to their last saved values.'
    });
  };
  
  // Function to check if there are unsaved changes
  const hasUnsavedChanges = (currentSettings, originalSettings) => {
    // Debugging: Log the values being compared
    console.log('Current settings:', currentSettings);
    console.log('Original settings:', originalSettings);
    console.log('enableUserRegistration in current:', currentSettings.enableUserRegistration, typeof currentSettings.enableUserRegistration);
    console.log('enableUserRegistration in original:', originalSettings.enableUserRegistration, typeof originalSettings.enableUserRegistration);
    console.log('requireEmailVerification in current:', currentSettings.requireEmailVerification, typeof currentSettings.requireEmailVerification);
    console.log('requireEmailVerification in original:', originalSettings.requireEmailVerification, typeof originalSettings.requireEmailVerification);
    console.log('Current sorted:', JSON.stringify(sortObjectKeys(currentSettings)));
    console.log('Original sorted:', JSON.stringify(sortObjectKeys(originalSettings)));
    const hasChanges = JSON.stringify(sortObjectKeys(currentSettings)) !== JSON.stringify(sortObjectKeys(originalSettings));
    console.log('Has unsaved changes:', hasChanges);
    // Deep comparison of settings objects
    return hasChanges;
  };
  
  // Helper function to sort object keys for consistent comparison
  const sortObjectKeys = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    if (Array.isArray(obj)) return obj.map(sortObjectKeys);
    
    const sortedKeys = Object.keys(obj).sort();
    const sortedObj = {};
    
    for (const key of sortedKeys) {
      sortedObj[key] = sortObjectKeys(obj[key]);
    }
    
    return sortedObj;
  };
  
  if (!isOwner) {
    return (
      <div className="system-settings">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="access-restricted"
        >
          <h2>Access Restricted</h2>
          <p>Only owners can access system settings.</p>
        </motion.div>
      </div>
    );
  }
  
  return (
    <div className="system-settings">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader 
          icon={FiSettings} 
          title="System Settings"
          subtitle="Configure global system parameters and requirements"
        />
      </motion.div>
      
      <div className="settings-content">
        <SecuritySettingsSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <UserRegistrationSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <AuditLoggingSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <TwoFactorAuthSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <MaintenanceSettingsSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <PerformanceSettingsSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <SupportSettingsSection 
          settings={settings} 
          handleSettingChange={handleSettingChange} 
        />
        
        <div className="settings-actions">
          {hasUnsavedChanges(settings, originalSettings) && (
            <button 
              className="btn-discard-settings"
              onClick={handleDiscardChanges}
            >
              Discard Changes
            </button>
          )}
          <button 
            className="btn-save-settings"
            onClick={handleSaveSettings}
            disabled={loading || !hasUnsavedChanges(settings, originalSettings)}
          >
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;
