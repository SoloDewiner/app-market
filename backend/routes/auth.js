const express = require('express');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { buildSearchRegex } = require('../utils/sanitizeRegex');
const { logAdminAction } = require('../utils/adminLogger');

const router = express.Router();

// Profile icon sources
const fs = require('fs');
const path = require('path');
const PROFILE_ICON_DIR = path.join(__dirname, '..', 'public', 'profile-icons');
const PROFILE_ICON_EXTS = new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp']);

// Fallback emoji set
const PROFILE_EMOJI = [
  '🦊','🐼','🐨','🐸','🐯','🐶','🐱','🦁','🐵','🐧',
  '🐤','🦉','🦄','🐝','🐢','🐙','🦕','🦖','🦋','🐞',
  '🌟','🔥','⚡️','🌈','❄️','🌊','🌿','🍀','🍓','🍋'
];

const getProfileIconFiles = () => {
  try {
    if (!fs.existsSync(PROFILE_ICON_DIR)) return [];
    const files = fs.readdirSync(PROFILE_ICON_DIR)
      .filter(f => PROFILE_ICON_EXTS.has(path.extname(f).toLowerCase()))
      .sort();
    // Serve via express static: public/ is already mounted at app root
    return files.map(f => ({ id: path.parse(f).name, url: `/profile-icons/${f}` }));
  } catch (e) {
    console.error('Error reading profile icons directory:', e.message);
    return [];
  }
};

const isValidSelectedIcon = (value) => {
  if (typeof value !== 'string') return false;
  // Allow emojis directly
  if (PROFILE_EMOJI.includes(value)) return true;
  // Allow file paths from the served directory
  if (value.startsWith('/profile-icons/')) {
    const list = getProfileIconFiles();
    return list.some(x => x.url === value);
  }
  return false;
};

const isValidSelectedIconId = (id) => {
  if (typeof id !== 'string') return false;
  const list = getProfileIconFiles();
  return list.some(x => x.id === id);
};

const getIconUrlById = (id) => {
  const list = getProfileIconFiles();
  const found = list.find(x => x.id === id);
  return found ? found.url : null;
};

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '24h' }
  );
};

// Register a new user
router.post('/register', async (req, res) => {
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
      passwordHash: password, // Will be hashed by pre-save middleware
      roles
    });
    
    await user.save();
    
    // Generate token
    const token = generateToken(user._id);
    
    // Return user data (without sensitive fields)
    res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: {
        id: user._id,
        email: user.email,
        roles: user.roles,
        createdAt: user.createdAt,
        balanceUSD: user.balanceUSD
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Server error during registration.' 
    });
  }
});

// List predefined profile icons
router.get('/profile-icons', authenticateToken, (req, res) => {
  const files = getProfileIconFiles();
  // Always include emoji fallback for flexibility
  if (files.length) {
    res.json({ icons: files, type: 'files' });
  } else {
    // When only emoji are available, return as objects too for consistency
    res.json({ icons: PROFILE_EMOJI.map((e, i) => ({ id: `emoji-${i}`, emoji: e })), type: 'emoji' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password, twoFactorCode } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email and password are required.' 
      });
    }
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }
    
    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }
    
    // Check if 2FA is enabled for this user
    if (user.twoFactorEnabled) {
      // If 2FA is enabled, we need the 2FA code
      if (!twoFactorCode) {
        return res.status(401).json({ 
          error: 'Two-factor authentication is enabled. Please provide the 2FA code.',
          twoFactorRequired: true
        });
      }
      
      // Verify 2FA code
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: twoFactorCode,
        window: 2
      });
      
      if (!verified) {
        return res.status(401).json({ 
          error: 'Invalid 2FA code.' 
        });
      }
    }
    
    // Update last login time
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token
    const token = generateToken(user._id);
    
    // Return user data
    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        email: user.email,
        roles: user.roles,
        twoFactorEnabled: user.twoFactorEnabled,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        balanceUSD: user.balanceUSD
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Server error during login.' 
    });
  }
});

// Get current user profile (requires authentication)
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        email: req.user.email,
        roles: req.user.roles,
        displayName: req.user.displayName,
        selectedIcon: req.user.selectedIcon,
        selectedIconId: req.user.selectedIconId,
        selectedIconUrl: req.user.selectedIconId ? getIconUrlById(req.user.selectedIconId) : null,
        twoFactorEnabled: req.user.twoFactorEnabled,
        createdAt: req.user.createdAt,
        balanceUSD: await req.user.calculateBalance()
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ 
      error: 'Server error fetching profile.' 
    });
  }
});

// Validate token endpoint
router.get('/validate', authenticateToken, (req, res) => {
  console.log(`VALIDATION REQUEST: ${new Date().toISOString()} - User: ${req.user.email} - IP: ${req.ip}`);
  try {
    res.json({
      valid: true,
      user: {
        id: req.user._id,
        email: req.user.email,
        roles: req.user.roles,
        displayName: req.user.displayName,
        selectedIcon: req.user.selectedIcon, // legacy emoji
        selectedIconId: req.user.selectedIconId,
        selectedIconUrl: req.user.selectedIconId ? getIconUrlById(req.user.selectedIconId) : null,
        isActive: req.user.isActive,
        adminActive: req.user.adminActive,
        twoFactorEnabled: req.user.twoFactorEnabled,
        createdAt: req.user.createdAt,
        lastLogin: req.user.lastLogin,
        balanceUSD: req.user.balanceUSD
      }
    });
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(500).json({ 
      error: 'Server error during token validation.' 
    });
  }
});

// Get login activity for current user
const loginActivityService = require('../services/loginActivityService');

router.get('/login-activity', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const activity = await loginActivityService.getRecentActivity(req.user._id, limit);
    const stats = await loginActivityService.getLoginStats(req.user._id);
    
    res.json({
      activity: activity.map(item => ({
        id: item._id,
        success: item.success,
        failureReason: item.failureReason,
        ipAddress: item.ipAddress,
        browser: item.browser,
        os: item.os,
        deviceType: item.deviceType,
        location: item.location,
        timestamp: item.timestamp
      })),
      stats
    });
  } catch (error) {
    console.error('Error fetching login activity:', error);
    res.status(500).json({ error: 'Failed to fetch login activity' });
  }
});

// Logout user (client-side token invalidation)
router.post('/logout', authenticateToken, (req, res) => {
  // In a real app, you might want to blacklist the token
  // For now, we'll just send a success response
  res.json({
    message: 'Logout successful.'
  });
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { displayName, profilePicture, selectedIcon, selectedIconId } = req.body;
    
    // Validate input
    if (!displayName && !profilePicture && typeof selectedIcon === 'undefined' && typeof selectedIconId === 'undefined') {
      return res.status(400).json({ 
        error: 'At least one field (displayName, profilePicture, selectedIcon, or selectedIconId) is required.' 
      });
    }
    
    // Prepare update object
    const updateData = {};
    if (displayName) updateData.displayName = displayName;
    // If selectedIcon is provided (legacy emoji), validate
    if (typeof selectedIcon !== 'undefined') {
      if (selectedIcon === null || selectedIcon === '') {
        updateData.selectedIcon = null;
      } else if (!isValidSelectedIcon(selectedIcon)) {
        return res.status(400).json({ error: 'Invalid selectedIcon value' });
      } else {
        updateData.selectedIcon = selectedIcon;
        // When using a predefined icon, clear any uploaded profile picture
        updateData.profilePicture = null;
      }
    }
    // If selectedIconId is provided, validate against files. Allow null/empty to clear
    if (typeof selectedIconId !== 'undefined') {
      if (selectedIconId === null || selectedIconId === '') {
        updateData.selectedIconId = null;
      } else if (!isValidSelectedIconId(selectedIconId)) {
        return res.status(400).json({ error: 'Invalid selectedIconId value' });
      } else {
        updateData.selectedIconId = selectedIconId;
        updateData.selectedIcon = null; // prefer id over emoji
        updateData.profilePicture = null; // clear uploaded picture
      }
    }
    // Keep backward compatibility if profilePicture is explicitly sent
    if (profilePicture) updateData.profilePicture = profilePicture;
    
    // Update user
    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, select: '-passwordHash -twoFactorSecret' }
    );
    
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found.' 
      });
    }
    
    res.json({
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        selectedIcon: user.selectedIcon,
        selectedIconId: user.selectedIconId,
        selectedIconUrl: user.selectedIconId ? getIconUrlById(user.selectedIconId) : null,
        profilePicture: user.profilePicture,
        roles: user.roles,
        twoFactorEnabled: user.twoFactorEnabled,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        balanceUSD: user.balanceUSD
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      error: 'Server error updating profile.' 
    });
  }
});

// Change user password
router.put('/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        error: 'Current password and new password are required.' 
      });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ 
        error: 'New password must be at least 8 characters long.' 
      });
    }
    
    // Check for uppercase letter
    if (!/[A-Z]/.test(newPassword)) {
      return res.status(400).json({
        error: 'Password must include at least one uppercase letter (A-Z).'
      });
    }
    
    // Check for lowercase letter
    if (!/[a-z]/.test(newPassword)) {
      return res.status(400).json({
        error: 'Password must include at least one lowercase letter (a-z).'
      });
    }
    
    // Check for number
    if (!/[0-9]/.test(newPassword)) {
      return res.status(400).json({
        error: 'Password must include at least one number (0-9).'
      });
    }
    
    // Check for special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword)) {
      return res.status(400).json({
        error: 'Password must include at least one special character (!@#$%^&* etc.).'
      });
    }
    
    // Find user with password hash
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found.' 
      });
    }
    
    // Check current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Current password is incorrect.' 
      });
    }
    
    // Update password
    user.passwordHash = newPassword; // Will be hashed by pre-save middleware
    await user.save();
    
    res.json({
      message: 'Password updated successfully.'
    });
  } catch (error) {
    console.error('Password update error:', error);
    res.status(500).json({ 
      error: 'Server error updating password.' 
    });
  }
});

// Admin-only route to get all users with pagination and search
router.get('/users', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const searchRegex = buildSearchRegex(search);

    // Build search query for users (excluding admins and owners for regular admin users)
    let searchQuery = {};
    if (searchRegex) {
      searchQuery = {
        $or: [
          { email: { $regex: searchRegex.regex, $options: searchRegex.options } },
          { displayName: { $regex: searchRegex.regex, $options: searchRegex.options } }
        ]
      };
    }

    // If the requesting user is an admin (not owner), only show regular users
    const requestingUser = req.user;
    const isOwner = requestingUser.roles && requestingUser.roles.includes('owner');
    const isAdmin = requestingUser.roles && requestingUser.roles.includes('admin') && !isOwner;

    console.log('User roles check:', {
      requestingUserEmail: requestingUser.email,
      roles: requestingUser.roles,
      isOwner,
      isAdmin
    });

    // Admins can only see regular users, owners can see everyone
    if (isAdmin) {
      searchQuery.roles = { $nin: ['admin', 'owner'] };
      console.log('Admin user - filtering out admins and owners');
    } else if (isOwner) {
      console.log('Owner user - showing all users');
    }

    // Get total count for pagination (considering search)
    const totalUsers = await User.countDocuments(searchQuery);
    console.log('Total users in DB:', totalUsers);
    console.log('Search query:', JSON.stringify(searchQuery));

    // Get users with pagination and search
    const docs = await User.find(searchQuery)
      .select('-passwordHash -twoFactorSecret')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const users = docs.map(u => ({
      _id: u._id,
      id: u._id,
      email: u.email,
      displayName: u.displayName,
      roles: u.roles,
      isActive: u.isActive,
      adminActive: u.adminActive,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      lastLogin: u.lastLogin || null,
      profilePicture: u.profilePicture || null,
      selectedIcon: u.selectedIcon || null,
      selectedIconId: u.selectedIconId || null,
      selectedIconUrl: u.selectedIconId ? getIconUrlById(u.selectedIconId) : null,
    }));
    console.log('Found users:', users.length);

    res.json({
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalItems: totalUsers,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(totalUsers / limit),
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({
      error: 'Server error fetching users.'
    });
  }
});

// Admin-only route to get basic user info by ID
router.get('/users/:id', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { id } = req.params;
    const requestingUser = req.user;
    
    const user = await User.findById(id).select('-passwordHash -twoFactorSecret');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check permissions: admins can only view regular users, owner can view anyone
    const isOwner = requestingUser.roles.includes('owner');
    const isTargetAdmin = user.roles.includes('admin') || user.roles.includes('owner');
    
    if (!isOwner && isTargetAdmin) {
      return res.status(403).json({ error: 'Admins can only view regular user details' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Fetch user by ID error:', error);
    res.status(500).json({ error: 'Server error fetching user' });
  }
});

// Admin-only route to get detailed user information
router.get('/users/:id/details', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  // Disable caching for this endpoint
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  
  try {
    const { id } = req.params;
    const requestingUser = req.user;
    
    // Get the user
    const user = await User.findById(id).select('-passwordHash -twoFactorSecret');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check permissions: admins can only view regular users, owner can view anyone except themselves
    const isOwner = requestingUser.roles.includes('owner');
    const isTargetAdmin = user.roles.includes('admin') || user.roles.includes('owner');
    
    if (!isOwner && isTargetAdmin) {
      return res.status(403).json({ error: 'Admins can only view regular user details' });
    }
    
    // Get subscriptions (all statuses for richer detail)
    const ProductSubscription = require('../models/ProductSubscription');
    const Product = require('../models/Product');
    const ProductPlan = require('../models/ProductPlan');

    const subscriptions = await ProductSubscription.find({ userId: id })
      .populate('productId', 'name icon')
      .populate('planId', 'name pricing')
      .sort({ createdAt: -1 });

    const subscriptionDetails = subscriptions.map(sub => {
      const billing = sub.billing || {};
      const planPricing = sub.planId?.pricing || {};

      return {
        productName: sub.productId?.name || 'Unknown Product',
        planName: sub.planId?.name || 'Unknown Plan',
        status: sub.status,
        price: billing.amount ?? planPricing.amount ?? 0,
        currency: billing.currency ?? planPricing.currency ?? 'USD',
        billingCycle: billing.billingCycle ?? planPricing.billingCycle ?? 'monthly',
        startDate: sub.startDate,
        endDate: sub.endDate,
        nextBillingDate: billing.nextBillingDate ?? sub.nextBillingDate ?? null,
        createdAt: sub.createdAt
      };
    });

    const activeSubscriptionCount = subscriptions.filter(sub => ['active', 'trial'].includes(sub.status)).length;

    // Get invoices/payments
    const Payment = require('../models/Payment');
    const allInvoices = await Payment.find({ userId: id })
      .sort({ createdAt: -1 })
      .limit(50);

    const invoices = allInvoices
      .filter(inv => ['completed', 'cancelled', 'expired'].includes(inv.status))
      .map(inv => ({
        invoiceId: inv.orderNumber || inv.transactionId,
        date: inv.createdAt,
        amount: inv.totalAmount,
        currency: 'USD',
        status: inv.status
      }));

    const pendingInvoices = allInvoices
      .filter(inv => ['pending', 'new', 'pending_internal'].includes(inv.status))
      .map(inv => ({
        invoiceId: inv.orderNumber || inv.transactionId,
        description: inv.description,
        amount: inv.totalAmount,
        currency: 'USD',
        dueDate: inv.expireAt
      }));

    const completedInvoices = allInvoices.filter(inv => inv.status === 'completed');
    const totalSpent = completedInvoices.reduce((sum, inv) => sum + (inv.sourceAmount ?? inv.totalAmount ?? 0), 0);

    const balance = await user.calculateBalance();

    const activities = [
      { action: 'Account created', timestamp: user.createdAt },
      ...(user.lastLogin ? [{ action: 'Last login', timestamp: user.lastLogin }] : []),
      ...completedInvoices.slice(0, 8).map(inv => ({
        action: `${inv.type === 'subscription' ? 'Subscription' : 'Payment'} ${inv.status}`,
        timestamp: inv.createdAt
      }))
    ];

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        isActive: user.isActive,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        profilePicture: user.profilePicture,
        selectedIcon: user.selectedIcon,
        selectedIconUrl: user.selectedIconUrl
      },
      balance,
      subscriptions: subscriptionDetails,
      stats: {
        activeSubscriptions: activeSubscriptionCount,
        totalSubscriptions: subscriptions.length,
        totalInvoices: allInvoices.length,
        totalSpent,
        pendingInvoices: pendingInvoices.length
      },
      invoices: invoices,
      pendingInvoices: pendingInvoices,
      activities: activities
    });
    
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ error: 'Server error fetching user details' });
  }
});

// Owner-only route to get all admins with pagination and search
router.get('/admins', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    console.log('Fetching admins for user:', req.user.email);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const searchRegex = buildSearchRegex(search);

    // Build search query for admins
    let searchQuery = { roles: { $in: ['admin'] } };
    if (searchRegex) {
      searchQuery = {
        roles: { $in: ['admin'] },
        $or: [
          { email: { $regex: searchRegex.regex, $options: searchRegex.options } },
          { displayName: { $regex: searchRegex.regex, $options: searchRegex.options } }
        ]
      };
    }

    // Get total count for pagination (considering search)
    const totalAdmins = await User.countDocuments(searchQuery);
    console.log('Total admins in DB:', totalAdmins);

    // Get admins with pagination and search
    const docs = await User.find(searchQuery)
      .select('-passwordHash -twoFactorSecret')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const admins = docs.map(u => ({
      _id: u._id,
      id: u._id,
      email: u.email,
      displayName: u.displayName,
      roles: u.roles,
      isActive: u.isActive,
      adminActive: u.adminActive,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      lastLogin: u.lastLogin || null,
      profilePicture: u.profilePicture || null,
      selectedIcon: u.selectedIcon || null,
      selectedIconId: u.selectedIconId || null,
      selectedIconUrl: u.selectedIconId ? getIconUrlById(u.selectedIconId) : null,
    }));
    console.log('Found admins:', admins.length);

    res.json({
      admins,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalAdmins / limit),
        totalItems: totalAdmins,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(totalAdmins / limit),
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch admins error:', error);
    res.status(500).json({
      error: 'Server error fetching admins.'
    });
  }
});

// Owner-only route to promote existing user to admin
router.post('/admins', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { email } = req.body;
    
    // Validate input
    if (!email) {
      return res.status(400).json({ 
        error: 'Email is required.' 
      });
    }
    
    // Find existing user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found. Only existing users can be promoted to admin.' 
      });
    }
    
    // Check if user is already an admin
    if (user.roles.includes('admin')) {
      return res.status(400).json({ 
        error: 'User is already an admin.' 
      });
    }
    
    // Add admin role to existing user and enable admin access
    user.roles.push('admin');
    user.adminActive = true;
    user.isActive = true; // Also activate user access when promoted to admin
    await user.save();
    
    // Return admin data (without sensitive fields)
    // Ensure consistent structure with what frontend expects
    res.status(201).json({
      message: 'User promoted to admin successfully.',
      admin: {
        _id: user._id,
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        isActive: user.isActive,
        adminActive: user.adminActive,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin || null,
        profilePicture: user.profilePicture || null,
        selectedIcon: user.selectedIcon || null,
        selectedIconId: user.selectedIconId || null,
        selectedIconUrl: user.selectedIconId ? getIconUrlById(user.selectedIconId) : null
      }
    });
  } catch (error) {
    console.error('Promote to admin error:', error);
    res.status(500).json({ 
      error: 'Server error promoting user to admin.' 
    });
  }
});

// Owner-only route to update admin status (enable/disable admin functionality only)
router.put('/admins/:adminId/status', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { adminId } = req.params;
    const { adminActive } = req.body;
    
    if (typeof adminActive !== 'boolean') {
      return res.status(400).json({ 
        error: 'adminActive must be a boolean value.' 
      });
    }
    
    // Find admin and update admin status only
    const admin = await User.findOneAndUpdate(
      { _id: adminId, roles: { $in: ['admin'] } },
      { adminActive },
      { new: true, select: '-passwordHash -twoFactorSecret' }
    );
    
    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin not found.' 
      });
    }
    
    // Ensure consistent structure with what frontend expects
    const formattedAdmin = {
      _id: admin._id,
      id: admin._id,
      email: admin.email,
      displayName: admin.displayName,
      roles: admin.roles,
      isActive: admin.isActive,
      adminActive: admin.adminActive,
      createdAt: admin.createdAt,
      lastLogin: admin.lastLogin || null,
      profilePicture: admin.profilePicture || null,
      selectedIcon: admin.selectedIcon || null,
      selectedIconId: admin.selectedIconId || null,
      selectedIconUrl: admin.selectedIconId ? getIconUrlById(admin.selectedIconId) : null,
      updatedAt: admin.updatedAt
    };
    
    res.json({
      message: `Admin access ${adminActive ? 'enabled' : 'disabled'} successfully.`,
      admin: formattedAdmin
    });
  } catch (error) {
    console.error('Update admin status error:', error);
    res.status(500).json({ 
      error: 'Server error updating admin status.' 
    });
  }
});

// Owner-only route to delete an admin
router.delete('/admins/:adminId', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { adminId } = req.params;

    // Find admin and remove 'admin' role to demote them
    const admin = await User.findOneAndUpdate(
      { _id: adminId, roles: 'admin' },
      { $pull: { roles: 'admin' } },
      { new: true, select: '-passwordHash -twoFactorSecret' }
    );

    if (!admin) {
      return res.status(404).json({
        error: 'Admin not found or user is not an admin.'
      });
    }

    // Log the demotion action
    await logAdminAction({
      adminId: req.user._id || req.user.id,
      action: 'admin_demoted',
      description: `Demoted admin ${admin.email} to regular user`,
      targetUserId: admin._id,
      targetResourceType: 'User',
      metadata: {
        demotedUserEmail: admin.email,
        demotedUserDisplayName: admin.displayName,
        demotedBy: req.user.email
      },
      req
    });

    res.json({
      message: 'Admin role removed successfully. The user is now a regular user.',
      demotedUser: {
        id: admin._id,
        email: admin.email,
        displayName: admin.displayName,
        roles: admin.roles
      }
    });
  } catch (error) {
    console.error('Demote admin error:', error);
    res.status(500).json({
      error: 'Server error demoting admin.'
    });
  }
});

// Owner-only route to update admin details
router.put('/admins/:adminId', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { adminId } = req.params;
    const { displayName, email } = req.body;
    
    // Validate input
    if (!displayName && !email) {
      return res.status(400).json({ 
        error: 'At least one field (displayName or email) is required.' 
      });
    }
    
    // Prepare update object
    const updateData = {};
    if (displayName) updateData.displayName = displayName;
    if (email) {
      // Check if new email already exists
      const existingUser = await User.findOne({ email, _id: { $ne: adminId } });
      if (existingUser) {
        return res.status(400).json({ 
          error: 'Email already exists.' 
        });
      }
      updateData.email = email;
    }
    
    // Update admin
    const admin = await User.findOneAndUpdate(
      { _id: adminId, roles: { $in: ['admin'] } },
      updateData,
      { new: true, select: '-passwordHash -twoFactorSecret' }
    );
    
    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin not found.' 
      });
    }
    
    // Ensure consistent structure with what frontend expects
    const formattedAdmin = {
      _id: admin._id,
      id: admin._id,
      email: admin.email,
      displayName: admin.displayName,
      roles: admin.roles,
      isActive: admin.isActive,
      adminActive: admin.adminActive,
      createdAt: admin.createdAt,
      lastLogin: admin.lastLogin || null,
      profilePicture: admin.profilePicture || null,
      selectedIcon: admin.selectedIcon || null,
      selectedIconId: admin.selectedIconId || null,
      selectedIconUrl: admin.selectedIconId ? getIconUrlById(admin.selectedIconId) : null,
      updatedAt: admin.updatedAt
    };
    
    res.json({
      message: 'Admin updated successfully.',
      admin: formattedAdmin
    });
  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({ 
      error: 'Server error updating admin.' 
    });
  }
});

// Admin/Owner route to update user status (enable/disable)
router.put('/users/:userId/status', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ 
        error: 'isActive must be a boolean value.' 
      });
    }
    
    // Find the user to be modified
    const userToModify = await User.findById(userId);
    if (!userToModify) {
      return res.status(404).json({ 
        error: 'User not found.' 
      });
    }
    
    // Check if the user making the request is an admin (not owner)
    const requestingUser = req.user;
    const isRequestingUserAdmin = requestingUser.hasRole('admin') && !requestingUser.hasRole('owner');
    
    // If requesting user is admin (not owner), prevent them from modifying other admins or owners
    if (isRequestingUserAdmin) {
      if (userToModify.hasRole('admin') || userToModify.hasRole('owner')) {
        return res.status(403).json({ 
          error: 'Admins cannot modify other admins or owners. Only owners can perform this action.' 
        });
      }
    }
    
    // Prepare update object with cascading logic
    const updateData = { isActive };
    if (isActive === false) {
      updateData.adminActive = false;
    }

    // Find user and update status
    const user = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, select: '-passwordHash -twoFactorSecret' }
    );
    
    const formattedUser = {
      _id: user._id,
      id: user._id,
      email: user.email,
      displayName: user.displayName,
      roles: user.roles,
      isActive: user.isActive,
      adminActive: user.adminActive,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin || null,
      profilePicture: user.profilePicture || null,
      selectedIcon: user.selectedIcon || null,
      selectedIconId: user.selectedIconId || null,
      selectedIconUrl: user.selectedIconId ? getIconUrlById(user.selectedIconId) : null,
      updatedAt: user.updatedAt
    };
    
    res.json({
      message: `User ${isActive ? 'enabled' : 'disabled'} successfully.`,
      user: formattedUser
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ 
      error: 'Server error updating user status.' 
    });
  }
});

// Admin/Owner route to delete a user
router.delete('/users/:userId', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Find the user to be deleted
    const userToDelete = await User.findById(userId);
    if (!userToDelete) {
      return res.status(404).json({
        error: 'User not found.'
      });
    }
    
    // Check if the user making the request is an admin (not owner)
    const requestingUser = req.user;
    const isRequestingUserAdmin = requestingUser.hasRole('admin') && !requestingUser.hasRole('owner');
    
    // If requesting user is admin (not owner), prevent them from deleting other admins or owners
    if (isRequestingUserAdmin) {
      if (userToDelete.hasRole('admin') || userToDelete.hasRole('owner')) {
        return res.status(403).json({ 
          error: 'Admins cannot delete other admins or owners. Only owners can perform this action.' 
        });
      }
    }
    
    // Prevent users from deleting themselves
    if (requestingUser._id.toString() === userId) {
      return res.status(400).json({
        error: 'You cannot delete your own account.'
      });
    }

    // Find and delete user
    const user = await User.findByIdAndDelete(userId);

    res.json({
      message: 'User deleted successfully.',
      deletedUser: {
        id: user._id,
        email: user.email,
        displayName: user.displayName
      }
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Server error deleting user.'
    });
  }
});

// Owner-only route to search users for admin promotion
router.get('/users/search', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 1) {
      return res.json({ users: [] });
    }
    
    // Search users by email (excluding those who are already admins or owners)
    const users = await User.find({
      email: { $regex: q, $options: 'i' },
      roles: { $nin: ['admin', 'owner'] }
    })
    .select('email displayName createdAt')
    .limit(10)
    .sort({ email: 1 });
    
    res.json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ 
      error: 'Server error searching users.' 
    });
  }
});

// Admin/Owner route to search all users (for ticket creation, etc.)
router.get('/users/search-all', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { q, excludeAdmins } = req.query;
    const requestingUser = req.user;
    const isOwner = requestingUser.roles.includes('owner');
    
    if (!q || q.length < 2) {
      return res.json({ users: [] });
    }
    
    // Build query
    const query = {
      $or: [
        { email: { $regex: q, $options: 'i' } },
        { displayName: { $regex: q, $options: 'i' } }
      ]
    };
    
    // Non-owner admins can only search for regular users (not admins or owner)
    if (!isOwner) {
      query.roles = { $nin: ['admin', 'owner'] };
    } else if (excludeAdmins === 'true') {
      // Owner can optionally exclude admins
      query.roles = { $nin: ['admin', 'owner'] };
    }
    
    const users = await User.find(query)
      .select('email displayName roles createdAt profilePicture selectedIconUrl')
      .limit(20)
      .sort({ email: 1 });
    
    res.json({ users });
  } catch (error) {
    console.error('Search all users error:', error);
    res.status(500).json({ 
      error: 'Server error searching users.' 
    });
  }
});

// Admin/Owner route to get user analytics for admin panel
router.get('/analytics', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    // Get time range from query parameter (default to 'month')
    const range = req.query.range || 'month';
    
    // Get all users from the database
    const users = await User.find({});
    
    // Calculate basic analytics data
    const totalUsers = users.length;
    const activeUsers = users.filter(user => user.isActive).length;
    const inactiveUsers = totalUsers - activeUsers;
    const totalAdmins = users.filter(user => user.roles.includes('admin')).length;
    const activeAdmins = users.filter(user => user.roles.includes('admin') && user.adminActive).length;
    
    // Calculate date range based on the selected range
    let startDate;
    switch (range) {
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'year':
        startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      case 'month':
      default:
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }
    
    // Calculate user growth data based on selected range
    const userGrowthData = [];
    const daysInRange = range === 'week' ? 7 : range === 'year' ? 365 : 30;
    
    for (let i = 0; i < daysInRange; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      
      const count = users.filter(user => 
        new Date(user.createdAt) >= date && new Date(user.createdAt) < nextDay
      ).length;
      
      userGrowthData.push({
        date: date.toISOString().split('T')[0],
        count: count
      });
    }
    
    // Calculate role distribution
    const roleDistribution = [
      { 
        role: 'User', 
        count: users.filter(user => user.roles.includes('user') && !user.roles.includes('admin') && !user.roles.includes('owner')).length,
        percentage: totalUsers > 0 ? Math.round((users.filter(user => user.roles.includes('user') && !user.roles.includes('admin') && !user.roles.includes('owner')).length / totalUsers) * 1000) / 10 : 0
      },
      { 
        role: 'Admin', 
        count: users.filter(user => user.roles.includes('admin')).length,
        percentage: totalUsers > 0 ? Math.round((users.filter(user => user.roles.includes('admin')).length / totalUsers) * 1000) / 10 : 0
      },
      { 
        role: 'Owner', 
        count: users.filter(user => user.roles.includes('owner')).length,
        percentage: totalUsers > 0 ? Math.round((users.filter(user => user.roles.includes('owner')).length / totalUsers) * 1000) / 10 : 0
      }
    ];
    
    // Calculate login activity based on selected range
    const endDate = new Date();
    let loginActivity = [];
    
    if (range === 'week') {
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      loginActivity = daysOfWeek.map((day, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        
        const logins = users.filter(user => {
          if (!user.lastLogin) return false;
          const loginDate = new Date(user.lastLogin);
          return loginDate >= date && loginDate < nextDay;
        }).length;
        
        return { day, logins };
      });
    } else {
      // For month/year, show last 7 days
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      
      loginActivity = daysOfWeek.map((day, index) => {
        const date = new Date(sevenDaysAgo);
        date.setDate(date.getDate() + index);
        
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        
        const logins = users.filter(user => {
          if (!user.lastLogin) return false;
          const loginDate = new Date(user.lastLogin);
          return loginDate >= date && loginDate < nextDay;
        }).length;
        
        return { day, logins };
      });
    }
    
    // Calculate recent activity
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const newUsersThisWeek = users.filter(user => new Date(user.createdAt) >= oneWeekAgo).length;
    
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    const newUsersThisMonth = users.filter(user => new Date(user.createdAt) >= oneMonthAgo).length;
    
    const newAdminsThisMonth = users.filter(user => 
      user.roles.includes('admin') && new Date(user.createdAt) >= oneMonthAgo
    ).length;
    
    // Enhanced login analytics with time-based data
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const eightHoursAgo = new Date(now.getTime() - 8 * 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const oneWeekAgoForLogin = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const loginStats = {
      lastHour: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneHourAgo).length,
      last8Hours: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= eightHoursAgo).length,
      last24Hours: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneDayAgo).length,
      last3Days: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= threeDaysAgo).length,
      lastWeek: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneWeekAgoForLogin).length
    };
    
    // User activity distribution
    const userActivityDistribution = {
      activeToday: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneDayAgo).length,
      activeThisWeek: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneWeekAgoForLogin).length,
      activeThisMonth: users.filter(user => user.lastLogin && new Date(user.lastLogin) >= oneMonthAgo).length,
      neverLoggedIn: users.filter(user => !user.lastLogin).length
    };
    
    // Role-based activity
    const roleActivity = [
      {
        role: 'User',
        total: users.filter(user => user.roles.includes('user') && !user.roles.includes('admin') && !user.roles.includes('owner')).length,
        active: users.filter(user => 
          user.roles.includes('user') && 
          !user.roles.includes('admin') && 
          !user.roles.includes('owner') &&
          user.lastLogin && 
          new Date(user.lastLogin) >= oneWeekAgoForLogin
        ).length
      },
      {
        role: 'Admin',
        total: users.filter(user => user.roles.includes('admin')).length,
        active: users.filter(user => 
          user.roles.includes('admin') && 
          user.lastLogin && 
          new Date(user.lastLogin) >= oneWeekAgoForLogin
        ).length
      },
      {
        role: 'Owner',
        total: users.filter(user => user.roles.includes('owner')).length,
        active: users.filter(user => 
          user.roles.includes('owner') && 
          user.lastLogin && 
          new Date(user.lastLogin) >= oneWeekAgoForLogin
        ).length
      }
    ];
    
    res.json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalAdmins,
      activeAdmins,
      newUsersThisWeek,
      newUsersThisMonth,
      newAdminsThisMonth,
      userGrowthData,
      roleDistribution,
      loginActivity,
      loginStats,
      userActivityDistribution,
      roleActivity
    });
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ error: 'Failed to fetch user analytics' });
  }
});

// Setup 2FA
router.post('/2fa/setup', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate a secret key for 2FA
    const secret = speakeasy.generateSecret({
      name: `AppMarket (${user.email})`,
      issuer: 'AppMarket'
    });

    // Store the secret temporarily in the user document
    user.tempTwoFactorSecret = secret.base32;
    await user.save();

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      qrCode: qrCode,
      secret: secret.base32
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    console.error('Error stack:', error.stack);
    // Ensure we always return JSON
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to setup 2FA: ' + error.message });
    }
  }
});

// Confirm 2FA setup
router.post('/2fa/confirm', authenticateToken, async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user has a temporary 2FA secret
    if (!user.tempTwoFactorSecret) {
      return res.status(400).json({ error: '2FA setup not initiated' });
    }

    // Verify the token using the temporary secret
    const verified = speakeasy.totp.verify({
      secret: user.tempTwoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code' });
    }

    // Save the secret to the user and clear temporary secret
    user.twoFactorSecret = user.tempTwoFactorSecret;
    user.twoFactorEnabled = true;
    user.tempTwoFactorSecret = undefined;
    await user.save();

    res.json({ message: '2FA enabled successfully' });
  } catch (error) {
    console.error('2FA confirm error:', error);
    // Ensure we always return JSON
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to confirm 2FA: ' + error.message });
    }
  }
});

// Disable 2FA
router.post('/2fa/disable', authenticateToken, async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if 2FA is enabled
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ error: '2FA is not enabled for this user' });
    }

    // Verify the token
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code' });
    }

    // Disable 2FA
    user.twoFactorSecret = null;
    user.twoFactorEnabled = false;
    await user.save();

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    console.error('2FA disable error:', error);
    // Ensure we always return JSON
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to disable 2FA: ' + error.message });
    }
  }
});

module.exports = router;
