const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const systemController = require('../controllers/systemController');

// System monitoring routes (Owner only)
router.get('/metrics', authenticateToken, systemController.getMetrics);
router.get('/containers', authenticateToken, systemController.getContainers);
router.get('/logs', authenticateToken, systemController.getLogs);
router.get('/db-size', authenticateToken, systemController.getDatabaseSize);

module.exports = router;
