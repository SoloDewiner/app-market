const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.' 
      });
    }
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    
    // Find user by ID
    const user = await User.findById(decoded.userId).select('-passwordHash -twoFactorSecret');
    
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid token. User not found.' 
      });
    }
    
    // Ensure owners are always active for both admin and user functions
    if (user.hasRole('owner')) {
      user.isActive = true;
      user.adminActive = true;
    }
    
    req.user = user;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Invalid token.' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expired.' 
      });
    }
    
    res.status(500).json({ 
      error: 'Server error during authentication.' 
    });
  }
};

// Middleware to check if user has specific roles and admin access
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Access denied. Authentication required.' 
      });
    }
    
    // Check if requesting admin/owner roles
    const isAdminRole = roles.some(role => ['admin', 'owner'].includes(role));
    
    if (isAdminRole) {
      // For admin routes, check both role and admin activity
      if (!req.user.hasAnyRole(roles) || !req.user.canAccessAdmin()) {
        return res.status(403).json({ 
          error: 'Access denied. Insufficient permissions.' 
        });
      }
    } else {
      // For user routes, check user activity and role
      if (!req.user.canAccessUser()) {
        return res.status(403).json({ 
          error: 'Access denied. Account inactive.' 
        });
      }
      
      if (!req.user.hasAnyRole(roles)) {
        return res.status(403).json({ 
          error: 'Access denied. Insufficient permissions.' 
        });
      }
    }
    
    next();
  };
};

// Middleware to check if user is authenticated (but any role is acceptable)
const isAuthenticated = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Access denied. Authentication required.' 
    });
  }
  next();
};

/**
 * Middleware to require active admin status for modifying actions
 * Inactive admins can view but not modify data
 * Owner is always considered active
 */
const requireActiveAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Access denied. Authentication required.' 
    });
  }
  
  // Owner is always active
  if (req.user.roles.includes('owner')) {
    return next();
  }
  
  // Check if user is an admin
  if (!req.user.roles.includes('admin')) {
    return res.status(403).json({ 
      error: 'Access denied. Admin role required.' 
    });
  }
  
  // Check if admin is active
  if (req.user.adminActive === false) {
    return res.status(403).json({ 
      error: 'Your admin access is currently disabled. You can view data but cannot make changes. Contact the owner for assistance.',
      code: 'ADMIN_INACTIVE'
    });
  }
  
  next();
};

/**
 * Middleware to require owner role specifically
 */
const requireOwner = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Access denied. Authentication required.' 
    });
  }
  
  if (!req.user.roles.includes('owner')) {
    return res.status(403).json({ 
      error: 'Access denied. Owner role required.' 
    });
  }
  
  next();
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  isAuthenticated,
  requireActiveAdmin,
  requireOwner
};
