import React from 'react';
import { useAuth } from '../../context/AuthContext';
import AccessRestricted from '../common/AccessRestricted';

const AdminRoute = ({ children }) => {
  const { user, hasRole } = useAuth();
  
  // Check if user has active admin access
  const hasActiveAdminAccess = user && user.roles && 
    (user.roles.includes('owner') || (user.roles.includes('admin') && user.adminActive !== false));
  
  // Check if user is admin or owner
  const isAdmin = user && user.roles && (user.roles.includes('owner') || user.roles.includes('admin'));
  
  if (!isAdmin) {
    return (
      <div className="admin-route-wrapper">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to access this section.</p>
        </div>
      </div>
    );
  }
  
  if (!hasActiveAdminAccess) {
    return (
      <div className="admin-route-wrapper">
        <AccessRestricted 
          title="Admin Access Restricted" 
          message="Your admin access is currently inactive or limited. Please contact the system owner for assistance."
        />
      </div>
    );
  }
  
  return children;
};

export default AdminRoute;
