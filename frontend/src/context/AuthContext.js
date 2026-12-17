import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { useNotification } from './NotificationContext';
import { executeInitialValidation, executeValidation, resetValidationState } from '../utils/validationManager';
import authStateManager from '../utils/authStateManager';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [loginCountdown, setLoginCountdown] = useState(0);
  const [showSessionExpiration, setShowSessionExpiration] = useState(false);
  const { addNotification } = useNotification();
  const validationRef = useRef(false);

  // Subscribe to auth state changes
  useEffect(() => {
    const unsubscribe = authStateManager.subscribe((newState) => {
      console.log('Auth state changed to:', newState);
      // Handle state changes if needed
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const normalizeUser = (userData) => {
    if (!userData) return null;

    // Ensure balanceUSD is a number, defaulting to 0 if not present or invalid
    let normalizedBalance = 0;
    if (userData.balanceUSD !== undefined) {
      if (typeof userData.balanceUSD === 'number' && Number.isFinite(userData.balanceUSD)) {
        normalizedBalance = userData.balanceUSD;
      } else if (typeof userData.balanceUSD === 'string') {
        const parsed = Number.parseFloat(userData.balanceUSD);
        if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
          normalizedBalance = parsed;
        }
      }
    }

    return {
      ...userData,
      balanceUSD: normalizedBalance
    };
  };

  // Initialize auth state from localStorage without validation
  useEffect(() => {
    const initializeAuth = () => {
      const storedToken = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');
      
      if (storedToken && storedUser) {
        try {
          setToken(storedToken);
          setUser(normalizeUser(JSON.parse(storedUser)));
        } catch (error) {
          console.error('Error parsing stored user data:', error);
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          setToken(null);
          setUser(null);
        }
      } else {
        setToken(null);
        setUser(null);
      }
      setLoading(false);
    };

    initializeAuth();

    // Add event listener for storage changes to sync logout across tabs
    const handleStorageChange = (event) => {
      if (event.key === 'authToken' && !event.newValue) {
        // Token was removed, log out the user and show session expiration modal
        setToken(null);
        setUser(null);
        
        // Update auth state
        authStateManager.setState('expired');
        
        // Only show session expiration modal if not already shown
        if (!showSessionExpiration) {
          setShowSessionExpiration(true);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Login function
  const login = async (email, password, twoFactorCode = null) => {
    try {
      const loginData = { email, password };
      if (twoFactorCode) {
        loginData.twoFactorCode = twoFactorCode;
      }
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        if (data.twoFactorRequired) {
          return { success: false, error: data.error, twoFactorRequired: true };
        }
        throw new Error(data.error || 'Login failed');
      }
      
      addNotification({
        type: 'success',
        title: 'Login Successful',
        message: 'Redirecting to dashboard...'
      });

      // Return the data without setting the authentication state
      // The form components will handle setting the state after the countdown
      const normalizedUser = normalizeUser(data.user);
      return { success: true, data, token: data.token, user: normalizedUser };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  // Register function
  const register = async (email, password) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      
      console.log('Adding registration success notification');
      addNotification({
        type: 'success',
        title: 'Registration Successful',
        message: 'Your account has been created successfully.'
      });
      console.log('Registration success notification added');
      
      // Return the data without setting the authentication state
      // The form components will handle setting the state after the countdown
      const normalizedUser = normalizeUser(data.user);
      return { success: true, data, token: data.token, user: normalizedUser };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    }
  };

  // Logout function
  const logout = async (skipSessionExpiration = false, skipNotification = false) => {
    try {
      // Only call backend logout endpoint if we have a valid token
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      
      // Reset validation state
      resetValidationState();
      
      // Clear state
      setToken(null);
      setUser(null);
      
      // Update auth state
      authStateManager.setState('unauthenticated');
      
      // Only show session expiration modal if not skipped (for dropdown logout)
      if (!skipSessionExpiration) {
        setShowSessionExpiration(true);
      }
      
      // Only show notification if not skipped (for dropdown logout)
      // Also check if we're not already showing session expiration to avoid duplicate notifications
      if (!skipNotification && !showSessionExpiration) {
        console.log('Adding logout success notification');
        addNotification({
          type: 'success',
          title: 'Logout Successful',
          message: 'You will be redirected to the main page shortly.'
        });
        console.log('Logout success notification added');
      }
    }
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    // First check the global auth state
    if (authStateManager.isSessionExpired() || authStateManager.isUnauthenticated()) {
      return false;
    }
    
    // Check if we have user and token in state
    const hasStateAuth = !!user && !!token;

    // Also check localStorage for token (in case of page refresh)
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('user');
    const hasStoredAuth = !!storedToken && !!storedUser;
    console.log('isAuthenticated check:', { hasStateAuth, hasStoredAuth, user, token, storedToken, storedUser });
    return hasStateAuth || hasStoredAuth;
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return user && user.roles && user.roles.includes(role);
  };

  // Check if user has any of the specified roles
  const hasAnyRole = (roles) => {
    return user && user.roles && roles.some(role => user.roles.includes(role));
  };
  
  // Check if admin user has active admin access
  const hasActiveAdminAccess = () => {
    return user && user.roles && 
           (user.roles.includes('owner') || 
            (user.roles.includes('admin') && user.adminActive !== false));
  };
  
  // Check if user has active general access
  const hasActiveUserAccess = () => {
    return user && user.isActive !== false;
  };
  
  // Check if user can perform subscription actions (has active access)
  const canPerformSubscriptionActions = () => {
    return hasActiveUserAccess();
  };
  
  // Check if user can access subscriptions tab
  const canAccessSubscriptionsTab = () => {
    return hasActiveUserAccess();
  };
  
  // Check if user can access admin features
  const canAccessAdminFeatures = () => {
    return hasActiveAdminAccess();
  };
  
  // Check if user can access owner features
  const canAccessOwnerFeatures = () => {
    return user && user.roles && user.roles.includes('owner') && user.isActive !== false;
  };
  
  // Check if user is completely restricted (inactive)
  const isUserRestricted = () => {
    return user && user.isActive === false;
  };

  // Update profile function
  const updateProfile = async (profileData) => {
    try {
      const tokenToUse = token || localStorage.getItem('authToken');
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenToUse}`,
        },
        body: JSON.stringify(profileData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }
      
      // Update localStorage
      const updatedUser = normalizeUser({
        ...user,
        ...data.user
      });
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      // Update state
      setUser(updatedUser);
      
      return { success: true, user: updatedUser };
    } catch (error) {
      console.error('Profile update error:', error);
      throw error;
    }
  };
  
  // Change password function
  const changePassword = async (passwordData) => {
    try {
      const response = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(passwordData),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to change password';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          // The response was not JSON. Use the status text.
          errorMessage = response.statusText;
        }
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      return { success: true, message: data.message };
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, error: error.message };
    }
  };

  // Method to validate token and trigger logout if invalid
  const validateCurrentToken = async (showNotification = true) => {
    // Use validation manager to prevent duplicate requests
    return executeValidation(async () => {
      // Check if we're already processing or if session is already expired
      if (authStateManager.isCurrentlyProcessing()) {
        console.log('Token validation already in progress, skipping');
        return false;
      }
      
      // Check current auth state
      const currentState = authStateManager.getState();
      if (currentState === 'expired' || currentState === 'unauthenticated') {
        console.log('User already expired or unauthenticated, skipping validation');
        return false;
      }
      
      // Mark as processing
      authStateManager.setProcessing(true);
      
      try {
        // First check if token exists in localStorage
        const storedToken = localStorage.getItem('authToken');
        if (!storedToken) {
          // No token in localStorage, clear state and show session expiration modal
          setToken(null);
          setUser(null);
          
          // Update auth state
          authStateManager.setState('expired');
          
          // Always show session expiration modal if no token
          console.log('No token found, setting showSessionExpiration to true');
          if (!showSessionExpiration) {
            setShowSessionExpiration(true);
          }
          
          return false;
        }
        
        // If we have a token in state, use it; otherwise use the one from localStorage
        const tokenToUse = token || storedToken;

        const response = await fetch('/api/auth/validate', {
          headers: {
            'Authorization': `Bearer ${tokenToUse}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Update user data with fresh information from validate endpoint
          const updatedUser = normalizeUser({
            ...data.user,
            lastRefresh: Date.now()
          });
          localStorage.setItem('user', JSON.stringify(updatedUser));
          setUser(updatedUser);
          
          // Reset processing state
          authStateManager.setProcessing(false);
          return true;
        } else if (response.status === 401) {
          // Token is invalid or expired
          console.log('Token validation failed - forcing logout');
          
          // Clear local storage immediately
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          
          // Clear state immediately
          setToken(null);
          setUser(null);
          
          // Update auth state
          authStateManager.setState('expired');
          
          // Show session expiration modal if not already shown
          console.log('Token invalid (401), setting showSessionExpiration to true');
          if (!showSessionExpiration) {
            setShowSessionExpiration(true);
          }
          
          // Reset processing state
          authStateManager.setProcessing(false);
          return false;
        } else {
          // Reset processing state
          authStateManager.setProcessing(false);
          return true; // Other errors, keep session for now
        }
      } catch (error) {
        console.error('Token validation failed:', error);
        // Reset processing state
        authStateManager.setProcessing(false);
        return true; // Network error, keep session for now
      }
    });
  };

  // Method to refresh user data from server
  const refreshUserData = async () => {
    // Use validation manager to prevent duplicate requests
    return executeValidation(async () => {
      // Check current auth state
      const currentState = authStateManager.getState();
      if (currentState === 'expired' || currentState === 'unauthenticated') {
        console.log('User already expired or unauthenticated, skipping refresh');
        return null;
      }
      
      const tokenToUse = token || localStorage.getItem('authToken');
      if (!tokenToUse) return null;

      try {
        const response = await fetch('/api/auth/profile', {
          headers: {
            'Authorization': `Bearer ${tokenToUse}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          const updatedUser = {
            ...data.user,
            lastRefresh: Date.now()
          };
          
          // Update localStorage
          localStorage.setItem('user', JSON.stringify(updatedUser));
          
          // Update state
          setUser(updatedUser);
          
          return updatedUser;
        } else if (response.status === 401) {
          // Token is invalid, trigger logout
          await validateCurrentToken(true);
          return null;
        } else {
          console.error('Failed to refresh user data:', response.statusText);
          return user; // Return current user data on error
        }
      } catch (error) {
        console.error('Error refreshing user data:', error);
        return user; // Return current user data on network error
      }
    });
  };

  const handleSessionExpirationRedirect = () => {
    console.log('handleSessionExpirationRedirect called');
    setShowSessionExpiration(false);
    // Clear local storage
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    
    // Clear state
    setToken(null);
    setUser(null);
    
    // Update auth state
    authStateManager.setState('unauthenticated');
    authStateManager.setProcessing(false);
    
    // Redirect to main page
    console.log('Redirecting to main page');
    window.location.href = '/';
  };

  // Function to set authentication state
  const setAuthState = (token, user) => {
    // Store token and user data
    const normalizedUser = normalizeUser(user);
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(normalizedUser));

    setToken(token);
    setUser(normalizedUser);
  };

  const value = {
    user,
    token,
    loading,
    loginCountdown,
    showSessionExpiration,
    login,
    logout,
    register,
    updateProfile,
    changePassword,
    isAuthenticated,
    hasRole,
    hasAnyRole,
    hasActiveAdminAccess,
    hasActiveUserAccess,
    canPerformSubscriptionActions,
    canAccessSubscriptionsTab,
    canAccessAdminFeatures,
    canAccessOwnerFeatures,
    isUserRestricted,
    validateCurrentToken,
    refreshUserData,
    handleSessionExpirationRedirect,
    setAuthState,
    setUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
