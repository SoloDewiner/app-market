const SystemSettings = require('../models/SystemSettings');
const User = require('../models/User');

// Middleware to check if system is in maintenance mode
const checkMaintenanceMode = async (req, res, next) => {
  try {
    // Skip maintenance check for health check endpoint
    if (req.path === '/health' || req.path === '/debug/db') {
      return next();
    }
    
    // Get system settings
    const settings = await SystemSettings.getSettings();
    
    // If maintenance mode is not enabled, continue
    if (!settings.maintenanceMode) {
      return next();
    }
    
    // Check if user is authenticated and is an owner
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        const user = await User.findById(decoded.userId);
        
        // Allow owners to access the system even during maintenance
        if (user && user.hasRole('owner')) {
          return next();
        }
      } catch (error) {
        // If token verification fails, continue with maintenance check
        console.log('Token verification failed during maintenance check:', error.message);
      }
    }
    
    // Return maintenance message for non-owners during maintenance
    return res.status(503).json({ 
      error: 'System is currently under maintenance',
      message: settings.maintenanceMessage || 'The system is currently under maintenance. Please try again later.'
    });
  } catch (error) {
    console.error('Error checking maintenance mode:', error);
    // Continue if there's an error checking maintenance mode
    next();
  }
};

module.exports = checkMaintenanceMode;
