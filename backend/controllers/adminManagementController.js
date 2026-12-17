const User = require('../models/User');
const { buildSearchRegex } = require('../utils/sanitizeRegex');
const { logAdminAction } = require('../utils/adminLogger');

// Get all admins with pagination and search (Owner only)
exports.getAdmins = async (req, res) => {
  try {
    console.log('Fetching admins for user:', req.user.email);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';
    const includeOwner = req.query.includeOwner === 'true';
    const isOwner = req.user.roles?.includes('owner');

    // Build query - find users with admin or owner role
    let query = {
      $or: [
        { roles: 'admin' }
      ]
    };
    
    // Include owner in the list only if requested and requester is owner
    if (includeOwner && isOwner) {
      query.$or.push({ roles: 'owner' });
    }

    // Add search conditions
    if (search) {
      const searchRegex = buildSearchRegex(search);
      query.$and = [
        { $or: query.$or },
        { $or: [
          { email: searchRegex },
          { displayName: searchRegex }
        ]}
      ];
      delete query.$or;
    }

    // Get total count
    const totalAdmins = await User.countDocuments(query);

    // Get admins with pagination
    const admins = await User.find(query)
      .select('email displayName roles isActive adminActive createdAt updatedAt lastLogin profilePicture selectedIcon selectedIconUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      admins,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalAdmins / limit),
        totalAdmins,
        hasMore: page < Math.ceil(totalAdmins / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching admins:', error);
    res.status(500).json({
      error: 'Failed to fetch admins.'
    });
  }
};

// Promote existing user to admin (Owner only)
exports.promoteToAdmin = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        error: 'Email is required.'
      });
    }

    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found.'
      });
    }

    // Check if already an admin or owner
    if (user.roles.includes('admin')) {
      return res.status(400).json({
        error: 'User is already an admin.'
      });
    }

    if (user.roles.includes('owner')) {
      return res.status(400).json({
        error: 'Cannot modify owner account.'
      });
    }

    // Add admin role
    user.roles.push('admin');
    user.adminActive = true; // Enable admin functionality by default
    await user.save();

    // Log the promotion action
    await logAdminAction({
      adminId: req.user._id || req.user.id,
      action: 'admin_promoted',
      description: `Promoted user ${user.email} to admin`,
      targetUserId: user._id,
      targetResourceType: 'User',
      metadata: {
        promotedUserEmail: user.email,
        promotedUserDisplayName: user.displayName,
        promotedBy: req.user.email
      },
      req
    });

    res.status(201).json({
      message: 'User promoted to admin successfully.',
      admin: {
        id: user._id,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
        roles: user.roles,
        adminActive: user.adminActive,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Error promoting user to admin:', error);
    res.status(500).json({
      error: 'Failed to promote user to admin.'
    });
  }
};

// Update admin status (enable/disable admin functionality only)
exports.updateAdminStatus = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { adminActive } = req.body;

    if (typeof adminActive !== 'boolean') {
      return res.status(400).json({
        error: 'Invalid status value. Must be true or false.'
      });
    }

    const admin = await User.findById(adminId);
    
    if (!admin) {
      return res.status(404).json({
        error: 'Admin not found.'
      });
    }

    // Verify this is actually an admin
    if (!admin.roles.includes('admin')) {
      return res.status(400).json({
        error: 'User is not an admin.'
      });
    }

    // Cannot modify owner accounts
    if (admin.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Cannot modify owner account.'
      });
    }

    admin.adminActive = adminActive;

    // When admin access is re-enabled, ensure base user access is active
    if (adminActive && admin.isActive === false) {
      admin.isActive = true;
    }

    await admin.save();

    // Log the action
    await logAdminAction({
      adminId: req.user._id || req.user.id,
      action: adminActive ? 'admin_access_enabled' : 'admin_access_disabled',
      description: `${adminActive ? 'Enabled' : 'Disabled'} admin access for ${admin.email}`,
      targetUserId: admin._id,
      targetResourceType: 'User',
      metadata: {
        previousStatus: !adminActive,
        newStatus: adminActive,
        adminEmail: admin.email,
        adminDisplayName: admin.displayName
      },
      req
    });

    res.json({
      message: `Admin ${adminActive ? 'activated' : 'deactivated'} successfully.`,
      admin: {
        _id: admin._id,
        id: admin._id, // backward compatibility for existing consumers
        email: admin.email,
        displayName: admin.displayName,
        adminActive: admin.adminActive,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    console.error('Error updating admin status:', error);
    res.status(500).json({
      error: 'Failed to update admin status.'
    });
  }
};

// Delete an admin (Owner only)
exports.deleteAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;

    const admin = await User.findById(adminId);
    
    if (!admin) {
      return res.status(404).json({
        error: 'Admin not found.'
      });
    }

    // Cannot delete owner accounts
    if (admin.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Cannot delete owner account.'
      });
    }

    await User.findByIdAndDelete(adminId);

    res.json({
      message: 'Admin deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting admin:', error);
    res.status(500).json({
      error: 'Failed to delete admin.'
    });
  }
};

// Update admin details (Owner only)
exports.updateAdminDetails = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { displayName, email } = req.body;

    const admin = await User.findById(adminId);
    
    if (!admin) {
      return res.status(404).json({
        error: 'Admin not found.'
      });
    }

    // Verify this is actually an admin
    if (!admin.roles.includes('admin')) {
      return res.status(400).json({
        error: 'User is not an admin.'
      });
    }

    // Cannot modify owner accounts
    if (admin.roles.includes('owner')) {
      return res.status(403).json({
        error: 'Cannot modify owner account.'
      });
    }

    // Update fields if provided
    if (displayName !== undefined) {
      admin.displayName = displayName;
    }

    if (email && email !== admin.email) {
      // Check if new email is already taken
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          error: 'Email already in use.'
        });
      }
      admin.email = email;
    }

    await admin.save();

    res.json({
      message: 'Admin details updated successfully.',
      admin: {
        id: admin._id,
        email: admin.email,
        displayName: admin.displayName,
        adminActive: admin.adminActive,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    console.error('Error updating admin details:', error);
    res.status(500).json({
      error: 'Failed to update admin details.'
    });
  }
};
