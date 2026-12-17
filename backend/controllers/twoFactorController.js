const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const User = require('../models/User');

// Setup 2FA
exports.setup = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if 2FA is already enabled
    if (user.twoFactorEnabled) {
      return res.status(400).json({ 
        error: '2FA is already enabled for this account' 
      });
    }

    // Generate new secret
    const secret = speakeasy.generateSecret({
      name: `AppMarket (${user.email})`
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    // Store temp secret (not enabled yet)
    user.twoFactorTempSecret = secret.base32;
    await user.save();

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Failed to setup 2FA' });
  }
};

// Confirm 2FA setup
exports.confirm = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.twoFactorEnabled) {
      return res.status(400).json({ 
        error: '2FA is already enabled' 
      });
    }

    if (!user.twoFactorTempSecret) {
      return res.status(400).json({ 
        error: 'Please setup 2FA first' 
      });
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorTempSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ 
        error: 'Invalid verification code' 
      });
    }

    // Enable 2FA
    user.twoFactorSecret = user.twoFactorTempSecret;
    user.twoFactorEnabled = true;
    user.twoFactorTempSecret = undefined;
    await user.save();

    res.json({
      message: '2FA has been successfully enabled'
    });
  } catch (error) {
    console.error('2FA confirm error:', error);
    res.status(500).json({ error: 'Failed to confirm 2FA setup' });
  }
};

// Disable 2FA
exports.disable = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.twoFactorEnabled) {
      return res.status(400).json({ 
        error: '2FA is not enabled' 
      });
    }

    // Verify the code before disabling
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ 
        error: 'Invalid verification code' 
      });
    }

    // Disable 2FA
    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.twoFactorTempSecret = undefined;
    await user.save();

    res.json({
      message: '2FA has been successfully disabled'
    });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
};
