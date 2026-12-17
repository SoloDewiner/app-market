const User = require('../models/User');
const { buildSearchRegex } = require('../utils/sanitizeRegex');
const { logAdminAction } = require('../utils/adminLogger');

// Get all users with pagination and search
exports.getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const requestingUser = req.user;
    
    console.log('User Management - Request params:', { page, limit, search, requestingUser });
    const pageInt = parseInt(page, 10) || 1;
    const limitInt = parseInt(limit, 10) || 10;
    const skip = (pageInt - 1) * limitInt;

    // Check if requesting user is owner
    const isOwner = req.user.roles && req.user.roles.includes('owner');
    const isAdmin = req.user.roles && req.user.roles.includes('admin') && !isOwner;

    console.log('User Management - User roles check:', {
      requestingUserEmail: req.user.email,
      roles: req.user.roles,
      isOwner,
      isAdmin
    });

    // Build query
    let query = {};

    // Admins and owners can see all users
    if (isAdmin) {
      console.log('Admin user - showing all users (including other admins and owner)');
    } else if (isOwner) {
      console.log('Owner user - showing all users');
    }

    // Add search conditions if search query exists
    if (search) {
      const searchRegex = buildSearchRegex(search);
      if (searchRegex) {
        query.$or = [
          { email: { $regex: searchRegex.regex, $options: searchRegex.options } },
          { displayName: { $regex: searchRegex.regex, $options: searchRegex.options } }
        ];
      }
    }

    // Get total count for pagination
    const totalUsers = await User.countDocuments(query);
    console.log('User Management - Total users in DB:', totalUsers);
    console.log('User Management - Search query:', JSON.stringify(query));

    // Get users with pagination
    const users = await User.find(query)
      .select('email displayName roles isActive adminActive createdAt profilePicture selectedIcon')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Calculate summary statistics
    const activeUsers = await User.countDocuments({ ...query, isActive: true });
    const adminUsers = await User.countDocuments({ ...query, roles: { $in: ['admin'] } });
    const activeAdminUsers = await User.countDocuments({ 
      ...query, 
      roles: { $in: ['admin'] }, 
      adminActive: true 
    });

    res.json({
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalItems: totalUsers,
        totalUsers: totalUsers,
        hasMore: page < Math.ceil(totalUsers / limit)
      },
      summary: {
        totalUsers,
        activeUsers,
        totalAdmins: adminUsers,
        activeAdmins: activeAdminUsers
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      error: 'Failed to fetch users.'
    });
  }
};

// Update user status (enable/disable)
exports.updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        error: 'Invalid status value. Must be true or false.'
      });
    }

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found.'
      });
    }

    // Only owners can modify admin accounts
    if ((user.roles.includes('admin') || user.roles.includes('owner')) && !req.user.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Only owners can modify admin or owner accounts.'
      });
    }

    // Prevent modifying any owner account status
    if (user.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Owner account status cannot be modified.'
      });
    }

    user.isActive = isActive;

    // If an admin loses user access, ensure admin access is also disabled
    if (user.roles.includes('admin') && !isActive && user.adminActive) {
      user.adminActive = false;
    }

    await user.save();

    // Log the action
    await logAdminAction({
      adminId: req.user._id || req.user.id,
      action: isActive ? 'user_access_enabled' : 'user_access_disabled',
      description: `${isActive ? 'Enabled' : 'Disabled'} user access for ${user.email}`,
      targetUserId: user._id,
      targetResourceType: 'User',
      metadata: {
        previousStatus: !isActive,
        newStatus: isActive,
        userEmail: user.email,
        userDisplayName: user.displayName
      },
      req
    });

    res.json({
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully.`,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        isActive: user.isActive,
        adminActive: user.adminActive
      }
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({
      error: 'Failed to update user status.'
    });
  }
};

// Delete a user
exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found.'
      });
    }

    // Only owners can delete admin accounts
    if ((user.roles.includes('admin') || user.roles.includes('owner')) && !req.user.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Only owners can delete admin or owner accounts.'
      });
    }

    await User.findByIdAndDelete(userId);

    // Log the action
    await logAdminAction({
      adminId: req.user._id || req.user.id,
      action: 'user_deleted',
      description: `Deleted user ${user.email}`,
      targetUserId: user._id,
      targetResourceType: 'User',
      metadata: {
        userEmail: user.email,
        userDisplayName: user.displayName,
        userRoles: user.roles
      },
      req
    });

    res.json({
      message: 'User deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      error: 'Failed to delete user.'
    });
  }
};

// Search all users (Admin/Owner - for ticket creation, etc.)
exports.searchAllUsers = async (req, res) => {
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
};

// Search users for admin promotion (Owner only)
exports.searchUsersForPromotion = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.json({ users: [] });
    }

    const searchRegex = buildSearchRegex(q);
    
    const users = await User.find({
      roles: { $nin: ['admin', 'owner'] },
      $or: [
        { email: searchRegex },
        { displayName: searchRegex }
      ]
    })
    .select('email displayName')
    .limit(10);

    res.json({ users });
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({
      error: 'Failed to search users.'
    });
  }
};

// Get detailed information about a specific user (owner/admin access)
exports.getUserDetails = async (req, res) => {
  try {
    const { userId } = req.params;
    const viewer = req.user;

    const user = await User.findById(userId).select('-passwordHash -twoFactorSecret');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const viewerIsOwner = viewer.roles.includes('owner');
    const targetIsPrivileged = user.roles.includes('admin') || user.roles.includes('owner');

    if (!viewerIsOwner && targetIsPrivileged) {
      return res.status(403).json({ error: 'Admins can only view regular user details' });
    }

    const ProductSubscription = require('../models/ProductSubscription');
    const Payment = require('../models/Payment');

    // IMPORTANT: Expire old invoices for this user before fetching data
    // This ensures invoice statuses are always up-to-date when viewing user details
    await Payment.expireOldInvoices(userId);

    // Log admin viewing user details
    await logAdminAction({
      adminId: viewer._id || viewer.id,
      action: 'user_data_viewed',
      description: `Viewed detailed information for user ${user.email}`,
      targetUserId: user._id,
      targetResourceType: 'User',
      metadata: {
        viewerEmail: viewer.email,
        targetUserEmail: user.email,
        targetUserDisplayName: user.displayName,
        targetUserRoles: user.roles
      },
      req
    });

    const subscriptions = await ProductSubscription.find({ userId })
      .populate('productId', 'name icon')
      .populate('planId', 'name pricing')
      .sort({ createdAt: -1 });

    const subscriptionDetails = subscriptions.map((sub) => {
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

    const activeSubscriptionCount = subscriptions.filter((sub) => ['active', 'trial'].includes(sub.status)).length;

    const payments = await Payment.find({ userId })
      .sort({ createdAt: -1 })
      .limit(100);

    const invoices = payments
      .filter((inv) => ['completed', 'cancelled', 'expired'].includes(inv.status))
      .map((inv) => ({
        invoiceId: inv.orderNumber || inv.transactionId,
        date: inv.createdAt,
        amount: inv.totalAmount ?? inv.sourceAmount ?? 0,
        currency: inv.sourceCurrency || 'USD',
        status: inv.status
      }));

    const pendingInvoices = payments
      .filter((inv) => ['pending', 'new', 'pending_internal'].includes(inv.status))
      .map((inv) => ({
        invoiceId: inv.orderNumber || inv.transactionId,
        description: inv.description,
        amount: inv.totalAmount ?? inv.sourceAmount ?? 0,
        currency: inv.sourceCurrency || 'USD',
        dueDate: inv.expireAt
      }));

    const completedInvoices = payments.filter((inv) => inv.status === 'completed');
    const totalSpent = completedInvoices.reduce((sum, inv) => sum + (inv.sourceAmount ?? inv.totalAmount ?? 0), 0);

    const calculatedBalance = await user.calculateBalance();
    const balance = calculatedBalance > 0 ? calculatedBalance : (user.balanceUSD || 0);

    const activities = [
      { action: 'Account created', timestamp: user.createdAt },
      ...(user.lastLogin ? [{ action: 'Last login', timestamp: user.lastLogin }] : []),
      ...completedInvoices.slice(0, 8).map((inv) => ({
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
        totalInvoices: payments.length,
        totalSpent,
        pendingInvoices: pendingInvoices.length
      },
      invoices,
      pendingInvoices,
      activities
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ error: 'Server error fetching user details' });
  }
};
