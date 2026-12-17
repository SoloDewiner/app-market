const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get user subscriptions with pagination and filtering
router.get('/list', subscriptionController.getUserSubscriptions);

// Get subscription summary statistics
router.get('/summary', subscriptionController.getSubscriptionSummary);

// Get available products for subscription
router.get('/products', subscriptionController.getAvailableProducts);

// Get product plans for a specific product
router.get('/products/:productId/plans', subscriptionController.getProductPlans);

// Get specific subscription details
router.get('/:subscriptionId', subscriptionController.getSubscriptionDetails);

// Create a new subscription
router.post('/create', subscriptionController.createSubscription);

// Cancel a subscription
router.post('/:subscriptionId/cancel', subscriptionController.cancelSubscription);

// Gift a subscription to a user (Owner only)
router.post('/admin/gift', subscriptionController.giftSubscription);

module.exports = router;
