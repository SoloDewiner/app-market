const jwt = require('jsonwebtoken');
const User = require('../models/User');
const loginActivityService = require('../services/loginActivityService');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '24h' }
  );
};

// Register a new user
exports.register = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email and password are required.' 
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email already exists.' 
      });
    }
    
    // Determine user roles based on email
    console.log(`OWNER_EMAIL from env: ${process.env.OWNER_EMAIL}`);
    console.log(`Email from request: ${email}`);
    const isOwner = process.env.OWNER_EMAIL && email.trim() === process.env.OWNER_EMAIL.trim();
    console.log(`Is owner? ${isOwner}`);
    const roles = isOwner ? ['owner'] : ['user'];
    console.log(`Assigned roles: ${roles}`);
    
    // Create new user
    const user = new User({
      email,
      password, // Hashed in User model pre-save hook
      roles
    });
    
    await user.save();
    
    // Generate token
    const token = generateToken(user._id);
    
    res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: {
        id: user._id,
        email: user.email,
        roles: user.roles
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Failed to register user. Please try again later.' 
    });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password, twoFactorCode } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email and password are required.' 
      });
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }
    
    // Check if user is active
    if (!user.isActive) {
      // Log failed login attempt
      await loginActivityService.logLoginAttempt(user._id, req, false, 'account_disabled');
      return res.status(403).json({ 
        error: 'Your account has been deactivated. Please contact support.' 
      });
    }
    
    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      // Log failed login attempt
      await loginActivityService.logLoginAttempt(user._id, req, false, 'invalid_password');
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }
    
    // Handle 2FA if enabled
    if (user.twoFactorEnabled) {
      const speakeasy = require('speakeasy');
      
      if (!twoFactorCode) {
        return res.status(200).json({ 
          requiresTwoFactor: true,
          message: 'Please enter your 2FA code'
        });
      }
      
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: twoFactorCode,
        window: 2 // Allow 2 time windows for clock skew
      });
      
      if (!verified) {
        // Log failed 2FA attempt
        await loginActivityService.logLoginAttempt(user._id, req, false, 'invalid_2fa');
        return res.status(401).json({ 
          error: 'Invalid 2FA code' 
        });
      }
    }
    
    // Log successful login
    await loginActivityService.logLoginAttempt(user._id, req, true);
    
    // Update last login timestamp
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token with more user info
    const token = jwt.sign(
      { 
        userId: user._id,  // Changed from 'id' to 'userId' to match middleware
        id: user._id,      // Keep 'id' for backward compatibility
        email: user.email,
        role: user.roles.includes('owner') ? 'owner' : 
              user.roles.includes('admin') ? 'admin' : 'user'
      },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '24h' }
    );
    
    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
        roles: user.roles,
        isOwner: user.roles.includes('owner'),
        profilePicture: user.profilePicture,
        selectedIcon: user.selectedIcon,
        selectedIconId: user.selectedIconId,
        isActive: user.isActive,
        adminActive: user.adminActive,
        balanceUSD: await user.calculateBalance()
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Failed to login. Please try again later.' 
    });
  }
};

// Validate token endpoint
exports.validate = async (req, res) => {
  console.log(`VALIDATION REQUEST: ${new Date().toISOString()} - User: ${req.user.email} - IP: ${req.ip}`);
  try {
    res.json({
      valid: true,
      user: {
        id: req.user._id,
        email: req.user.email,
        displayName: req.user.displayName || req.user.email.split('@')[0],
        roles: req.user.roles,
        isOwner: req.user.roles.includes('owner'),
        profilePicture: req.user.profilePicture,
        selectedIcon: req.user.selectedIcon,
        selectedIconId: req.user.selectedIconId,
        isActive: req.user.isActive,
        adminActive: req.user.adminActive,
        twoFactorEnabled: req.user.twoFactorEnabled || false,
        balanceUSD: await req.user.calculateBalance(),
        createdAt: req.user.createdAt
      }
    });
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(500).json({ 
      valid: false,
      error: 'Failed to validate token.' 
    });
  }
};

// Logout user (client-side token invalidation)
exports.logout = async (req, res) => {
  // In a real app, you might want to blacklist the token
  // For now, we'll just send a success response
  res.json({
    message: 'Logout successful.'
  });
};
