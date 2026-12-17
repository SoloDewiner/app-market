import { useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

/**
 * Custom hook for handling tab navigation with authentication validation and data refresh
 * @param {string} tabName - Current tab name
 * @param {Function} refreshData - Function to refresh data for the current tab
 * @param {Object} options - Configuration options
 * @returns {Object} - Navigation utilities
 */
export const useTabNavigation = (tabName, refreshData = null, options = {}) => {
  const { 
    validateCurrentToken, 
    refreshUserData, 
    isAuthenticated 
  } = useAuth();
  const { addNotification } = useNotification();
  
  const {
    validateOnMount = true,
    refreshOnMount = true,
    showValidationNotifications = true,
    autoRefreshInterval = null
  } = options;

  // Track if this tab has been refreshed in current session
  const hasRefreshedRef = useRef(false);
  const mountedRef = useRef(false);

  // Validate authentication and refresh data when tab is accessed
  const handleTabAccess = useCallback(async (forceRefresh = false) => {
    if (!isAuthenticated()) {
      return false;
    }

    // Only refresh once per tab visit unless forced
    if (!forceRefresh && hasRefreshedRef.current && mountedRef.current) {
      return true;
    }

    try {
      // Validate current token
      if (validateOnMount) {
        const isValid = await validateCurrentToken(showValidationNotifications);
        if (!isValid) {
          return false;
        }
      }

      // Refresh user data
      if (refreshOnMount) {
        await refreshUserData();
      }

      // Refresh tab-specific data
      if (refreshData && typeof refreshData === 'function') {
        await refreshData();
      }

      // Mark as refreshed for this tab visit
      hasRefreshedRef.current = true;
      return true;
    } catch (error) {
      console.error(`Error accessing ${tabName} tab:`, error);
      if (showValidationNotifications) {
        addNotification({
          type: 'error',
          title: 'Access Error',
          message: `Failed to load ${tabName} data. Please try again.`,
          duration: 3000,
        });
      }
      return false;
    }
  }, [
    tabName,
    refreshData,
    validateCurrentToken,
    refreshUserData,
    isAuthenticated,
    validateOnMount,
    refreshOnMount,
    showValidationNotifications,
    addNotification
  ]);

  // Handle manual refresh (e.g., refresh button click)
  const handleManualRefresh = useCallback(async () => {
    if (!isAuthenticated()) {
      return false;
    }

    try {
      // Always validate token on manual refresh
      const isValid = await validateCurrentToken(true);
      if (!isValid) {
        return false;
      }

      // Refresh user data
      await refreshUserData();

      // Refresh tab-specific data
      if (refreshData && typeof refreshData === 'function') {
        await refreshData();
      }

      // No success notification - RefreshButton animation indicates success
      return true;
    } catch (error) {
      console.error(`Error refreshing ${tabName} tab:`, error);
      addNotification({
        type: 'error',
        title: 'Refresh Failed',
        message: `Failed to refresh ${tabName} data. Please try again.`,
        duration: 3000,
      });
      return false;
    }
  }, [
    tabName,
    refreshData,
    validateCurrentToken,
    refreshUserData,
    isAuthenticated,
    addNotification
  ]);

  // Run validation and refresh on tab mount
  useEffect(() => {
    mountedRef.current = true;
    handleTabAccess();
    
    // Reset refresh flag when component unmounts (tab change)
    return () => {
      hasRefreshedRef.current = false;
      mountedRef.current = false;
    };
  }, [handleTabAccess]);

  // Set up auto-refresh interval if specified (disabled by default to prevent repeated refreshes)
  useEffect(() => {
    if (autoRefreshInterval && autoRefreshInterval > 0) {
      const interval = setInterval(() => {
        handleTabAccess(true); // Force refresh for auto-refresh
      }, autoRefreshInterval);

      return () => clearInterval(interval);
    }
  }, [autoRefreshInterval, handleTabAccess]);

  return {
    handleTabAccess,
    handleManualRefresh
  };
};

export default useTabNavigation;
