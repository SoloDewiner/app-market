const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductAnalytics,
  duplicateProduct,
  getProductSubscriptionUsers,
  exportProductForShowcase
} = require('../controllers/productController');

const {
  getProductPlans,
  getProductPlan,
  createProductPlan,
  updateProductPlan,
  deleteProductPlan,
  getPlanAnalytics,
  duplicateProductPlan,
  reorderProductPlans
} = require('../controllers/productPlanController');

const {
  getSubscriptions,
  getSubscription,
  createSubscription,
  updateSubscription,
  cancelSubscription,
  changeSubscriptionPlan,
  getSubscriptionUsage,
  trackUsage,
  renewSubscription
} = require('../controllers/productSubscriptionController');

// Middleware to check if user is owner
const requireOwner = (req, res, next) => {
  if (!req.user || !req.user.roles.includes('owner')) {
    return res.status(403).json({ error: 'Owner access required' });
  }
  next();
};

// Middleware to check if user is admin or owner
const requireAdmin = (req, res, next) => {
  if (!req.user || (!req.user.roles.includes('admin') && !req.user.roles.includes('owner'))) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Product routes - specific routes must come before parameterized routes
router.get('/', authenticateToken, getProducts);
router.post('/', authenticateToken, requireOwner, createProduct);
router.get('/:identifier/export', authenticateToken, requireOwner, exportProductForShowcase);
router.get('/:id/analytics', authenticateToken, requireAdmin, getProductAnalytics);
router.get('/:id/subscription-users', authenticateToken, getProductSubscriptionUsers);
router.post('/:id/duplicate', authenticateToken, requireOwner, duplicateProduct);
router.get('/:identifier', authenticateToken, getProduct);
router.put('/:id', authenticateToken, requireOwner, updateProduct);
router.delete('/:id', authenticateToken, requireOwner, deleteProduct);

// Product plan routes
router.get('/:productId/plans', authenticateToken, getProductPlans);
router.get('/plans/:planId', authenticateToken, getProductPlan);
router.post('/:productId/plans', authenticateToken, requireOwner, createProductPlan);
router.put('/plans/:planId', authenticateToken, requireOwner, updateProductPlan);
router.delete('/plans/:planId', authenticateToken, requireOwner, deleteProductPlan);
router.get('/plans/:planId/analytics', authenticateToken, requireAdmin, getPlanAnalytics);
router.post('/plans/:planId/duplicate', authenticateToken, requireOwner, duplicateProductPlan);
router.put('/:productId/plans/reorder', authenticateToken, requireOwner, reorderProductPlans);

// Subscription routes
router.get('/subscriptions/all', authenticateToken, requireAdmin, getSubscriptions);
router.get('/subscriptions/:id', authenticateToken, getSubscription);
router.post('/subscriptions', authenticateToken, requireAdmin, createSubscription);
router.put('/subscriptions/:id', authenticateToken, requireAdmin, updateSubscription);
router.post('/subscriptions/:id/cancel', authenticateToken, cancelSubscription);
router.post('/subscriptions/:id/change-plan', authenticateToken, requireAdmin, changeSubscriptionPlan);
router.get('/subscriptions/:id/usage', authenticateToken, getSubscriptionUsage);
router.post('/subscriptions/:id/usage', authenticateToken, trackUsage);
router.post('/subscriptions/:id/renew', authenticateToken, requireAdmin, renewSubscription);

module.exports = router;
