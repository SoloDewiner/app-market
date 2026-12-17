import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, isAuthenticated, showSessionExpiration } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();

  // Check if user is authenticated
  if (!isAuthenticated()) {
    // If session expiration modal is already shown, don't redirect immediately
    // Let the session expiration modal handle the redirect after countdown
    if (showSessionExpiration) {
      // Return null or a loading state while the session expiration modal is shown
      return null;
    }
    
    // Only show notification and redirect if session expiration modal is not already shown
    // Add session expired notification
    addNotification({
      type: 'warning',
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again to continue.',
      duration: 5000
    });
    
    // Redirect to home page with the current location as state
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // Check if admin access is required
  if (requireAdmin && user) {
    // Check if user has admin role and admin access
    const hasAdminRole = user.roles && user.roles.includes('admin');
    const hasOwnerRole = user.roles && user.roles.includes('owner');
    const hasAdminAccess = hasOwnerRole || (hasAdminRole && user.adminActive !== false);
    
    if (!hasAdminAccess) {
      addNotification({
        type: 'error',
        title: 'Access Denied',
        message: 'You do not have permission to access this page.',
        duration: 5000
      });
      
      return <Navigate to="/" replace />;
    }
  }

  // If all checks pass, render the protected content
  return children;
};

export default ProtectedRoute;
