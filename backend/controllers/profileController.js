const User = require('../models/User');
const fs = require('fs');
const path = require('path');

// Profile icon configuration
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

// List predefined profile icons
exports.getProfileIcons = (req, res) => {
  const files = getProfileIconFiles();
  // Always include emoji fallback for flexibility
  if (files.length) {
    res.json({ icons: files });
  } else {
    res.json({ 
      icons: PROFILE_EMOJI.map((e, i) => ({ id: `emoji-${i}`, url: e })) 
    });
  }
};

// Get current user profile
exports.getProfile = async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        email: req.user.email,
        displayName: req.user.displayName || req.user.email.split('@')[0],
        roles: req.user.roles,
        adminActive: req.user.adminActive,
        isOwner: req.user.roles.includes('owner'),
        profilePicture: req.user.profilePicture,
        selectedIcon: req.user.selectedIcon,
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt,
        isActive: req.user.isActive,
        balanceUSD: await req.user.calculateBalance(),
        twoFactorEnabled: req.user.twoFactorEnabled || false
      }
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ 
      error: 'Failed to fetch profile.' 
    });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { displayName, profilePicture, selectedIcon, selectedIconId } = req.body;
    
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    
    // Update displayName if provided
    if (typeof displayName === 'string') {
      user.displayName = displayName.trim() || null;
    }
    
    // Handle profile picture and icon updates
    // Priority: selectedIconId > selectedIcon > profilePicture
    if (selectedIconId !== undefined) {
      // User selected a predefined icon by ID
      if (selectedIconId === null || selectedIconId === '') {
        // Clear selection
        user.selectedIcon = null;
        user.profilePicture = null;
      } else if (isValidSelectedIconId(selectedIconId)) {
        const url = getIconUrlById(selectedIconId);
        if (url) {
          user.selectedIcon = url;
          user.profilePicture = null; // Clear custom upload when icon selected
        }
      } else {
        return res.status(400).json({ error: 'Invalid icon selection' });
      }
    } else if (selectedIcon !== undefined) {
      // Direct icon value (emoji or URL)
      if (selectedIcon === null || selectedIcon === '') {
        user.selectedIcon = null;
      } else if (isValidSelectedIcon(selectedIcon)) {
        user.selectedIcon = selectedIcon;
        user.profilePicture = null; // Clear custom upload when icon selected
      } else {
        return res.status(400).json({ error: 'Invalid icon selection' });
      }
    } else if (profilePicture !== undefined) {
      // Custom profile picture upload
      if (profilePicture === null || profilePicture === '') {
        user.profilePicture = null;
      } else if (typeof profilePicture === 'string') {
        user.profilePicture = profilePicture;
        user.selectedIcon = null; // Clear icon when custom picture uploaded
      }
    }
    
    await user.save();
    
    res.json({
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
        roles: user.roles,
        profilePicture: user.profilePicture,
        selectedIcon: user.selectedIcon
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ 
      error: 'Failed to update profile.' 
    });
  }
};

// Change user password
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        error: 'Current password and new password are required.' 
      });
    }
    
    // Validate new password strength
    if (newPassword.length < 6) {
      return res.status(400).json({ 
        error: 'New password must be at least 6 characters long.' 
      });
    }
    
    // Check if new password is same as current
    if (currentPassword === newPassword) {
      return res.status(400).json({ 
        error: 'New password must be different from current password.' 
      });
    }
    
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found.' 
      });
    }
    
    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Current password is incorrect.' 
      });
    }
    
    // Update password
    user.password = newPassword; // Will be hashed by User model pre-save hook
    await user.save();
    
    res.json({
      message: 'Password updated successfully.'
    });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ 
      error: 'Failed to update password.' 
    });
  }
};
