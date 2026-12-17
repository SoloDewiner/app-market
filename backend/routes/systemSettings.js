const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const SystemSettings = require('../models/SystemSettings');

// Get system settings - handle both root and trailing slash
router.get('/', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    res.json(settings);
  } catch (error) {
    console.error('Error fetching system settings:', error);
    res.status(500).json({ error: 'Failed to fetch system settings' });
  }
});

router.get('', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    res.json(settings);
  } catch (error) {
    console.error('Error fetching system settings:', error);
    res.status(500).json({ error: 'Failed to fetch system settings' });
  }
});

// Update system settings - handle both root and trailing slash
router.put('/', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const updates = req.body;
    
    // Remove any fields that shouldn't be updated
    delete updates._id;
    delete updates.__v;
    delete updates.createdAt;
    
    const settings = await SystemSettings.updateSettings(updates);
    res.json(settings);
  } catch (error) {
    console.error('Error updating system settings:', error);
    res.status(500).json({ error: 'Failed to update system settings' });
  }
});

router.put('', authenticateToken, authorizeRoles('owner'), async (req, res) => {
  try {
    const updates = req.body;
    
    // Remove any fields that shouldn't be updated
    delete updates._id;
    delete updates.__v;
    delete updates.createdAt;
    
    const settings = await SystemSettings.updateSettings(updates);
    res.json(settings);
  } catch (error) {
    console.error('Error updating system settings:', error);
    res.status(500).json({ error: 'Failed to update system settings' });
  }
});

module.exports = router;
