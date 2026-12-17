const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { buildSearchRegex } = require('../utils/sanitizeRegex');

// Get users with pagination and search
router.get('/', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    console.log('Fetching users for user:', req.user.email);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const searchRegex = buildSearchRegex(search);

    // Build search query
    let searchQuery = {};
    if (searchRegex) {
      searchQuery = {
        $or: [
          { email: { $regex: searchRegex.regex, $options: searchRegex.options } },
          { displayName: { $regex: searchRegex.regex, $options: searchRegex.options } }
        ]
      };
    }

    // Get total count for pagination (considering search)
    const totalUsers = await User.countDocuments(searchQuery);
    console.log('Total users in DB:', totalUsers);

    // Get users with pagination and search
    const users = await User.find(searchQuery)
      .select('-password -twoFactorSecret')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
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
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -twoFactorSecret');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update user
router.put('/:id', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Prevent updating sensitive fields
    delete updates.password;
    delete updates.twoFactorSecret;

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).select('-password -twoFactorSecret');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user, message: 'User updated successfully' });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Delete user
router.delete('/:id', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Bulk operations
router.post('/bulk-update', authenticateToken, authorizeRoles('admin', 'owner'), async (req, res) => {
  try {
    const { userIds, updates } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'User IDs array is required' });
    }

    // Prevent updating sensitive fields
    delete updates.password;
    delete updates.twoFactorSecret;

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { $set: updates }
    );

    res.json({
      message: 'Users updated successfully',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk updating users:', error);
    res.status(500).json({ error: 'Failed to update users' });
  }
});

module.exports = router;
