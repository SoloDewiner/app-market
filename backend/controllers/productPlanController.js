const ProductPlan = require('../models/ProductPlan');
const Product = require('../models/Product');
const ProductSubscription = require('../models/ProductSubscription');

// Get all plans for a product
const getProductPlans = async (req, res) => {
  try {
    const { productId } = req.params;
    const { includeInactive = false } = req.query;

    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const plans = await ProductPlan.findByProduct(productId, includeInactive === 'true')
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.json(plans);
  } catch (error) {
    console.error('Error fetching product plans:', error);
    res.status(500).json({ error: 'Failed to fetch product plans' });
  }
};

// Get single plan
const getProductPlan = async (req, res) => {
  try {
    const { planId } = req.params;

    const plan = await ProductPlan.findById(planId)
      .populate('productId', 'name username')
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    res.json(plan);
  } catch (error) {
    console.error('Error fetching product plan:', error);
    res.status(500).json({ error: 'Failed to fetch product plan' });
  }
};

// Create new plan
const createProductPlan = async (req, res) => {
  try {
    const { productId } = req.params;
    
    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const planData = {
      ...req.body,
      productId,
      createdBy: req.user.id,
      updatedBy: req.user.id
    };

    // Check if planId is unique within the product
    const existingPlan = await ProductPlan.findOne({
      productId,
      planId: planData.planId
    });

    if (existingPlan) {
      return res.status(400).json({ error: 'Plan ID already exists for this product' });
    }

    const plan = new ProductPlan(planData);
    await plan.save();

    const populatedPlan = await ProductPlan.findById(plan._id)
      .populate('productId', 'name username')
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.status(201).json(populatedPlan);
  } catch (error) {
    console.error('Error creating product plan:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    res.status(500).json({ error: 'Failed to create product plan' });
  }
};

// Update plan
const updateProductPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const updateData = {
      ...req.body,
      updatedBy: req.user.id
    };

    // If planId is being updated, check uniqueness within product
    if (updateData.planId) {
      const currentPlan = await ProductPlan.findById(planId);
      if (!currentPlan) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const existingPlan = await ProductPlan.findOne({
        productId: currentPlan.productId,
        planId: updateData.planId,
        _id: { $ne: planId }
      });

      if (existingPlan) {
        return res.status(400).json({ error: 'Plan ID already exists for this product' });
      }
    }

    const plan = await ProductPlan.findByIdAndUpdate(
      planId,
      updateData,
      { new: true, runValidators: true }
    ).populate('productId', 'name username')
     .populate('createdBy', 'email displayName')
     .populate('updatedBy', 'email displayName');

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    res.json(plan);
  } catch (error) {
    console.error('Error updating product plan:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    res.status(500).json({ error: 'Failed to update product plan' });
  }
};

// Delete plan
const deleteProductPlan = async (req, res) => {
  try {
    const { planId } = req.params;

    // Check if plan has active subscriptions
    const activeSubscriptions = await ProductSubscription.countDocuments({
      planId,
      status: { $in: ['active', 'trial'] }
    });

    if (activeSubscriptions > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete plan with active subscriptions',
        activeSubscriptions 
      });
    }

    const plan = await ProductPlan.findByIdAndDelete(planId);
    
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    res.json({ message: 'Plan deleted successfully' });
  } catch (error) {
    console.error('Error deleting product plan:', error);
    res.status(500).json({ error: 'Failed to delete product plan' });
  }
};

// Get plan analytics
const getPlanAnalytics = async (req, res) => {
  try {
    const { planId } = req.params;
    const { timeRange = '30d' } = req.query;

    const plan = await ProductPlan.findById(planId).populate('productId', 'name username');
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (timeRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get subscription analytics for this plan
    const subscriptionStats = await ProductSubscription.aggregate([
      { $match: { planId: plan._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$billing.amount' }
        }
      }
    ]);

    // Get subscription growth over time for this plan
    const subscriptionGrowth = await ProductSubscription.aggregate([
      {
        $match: {
          planId: plan._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          newSubscriptions: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Calculate conversion metrics
    const totalViews = 100; // This would come from tracking system
    const conversionRate = plan.analytics.totalSubscriptions > 0 ? 
      (plan.analytics.totalSubscriptions / totalViews * 100).toFixed(2) : 0;

    res.json({
      plan: {
        id: plan._id,
        name: plan.name,
        planId: plan.planId,
        product: plan.productId
      },
      timeRange,
      subscriptionStats,
      subscriptionGrowth,
      summary: {
        totalSubscriptions: plan.analytics.totalSubscriptions,
        activeSubscriptions: plan.analytics.activeSubscriptions,
        totalRevenue: plan.analytics.totalRevenue,
        conversionRate,
        averageLifetimeValue: plan.analytics.averageLifetimeValue
      }
    });
  } catch (error) {
    console.error('Error fetching plan analytics:', error);
    res.status(500).json({ error: 'Failed to fetch plan analytics' });
  }
};

// Duplicate plan
const duplicateProductPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const { newPlanId, newName } = req.body;

    if (!newPlanId || !newName) {
      return res.status(400).json({ error: 'New plan ID and name are required' });
    }

    const originalPlan = await ProductPlan.findById(planId);
    if (!originalPlan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Check if new planId is available within the product
    const existingPlan = await ProductPlan.findOne({
      productId: originalPlan.productId,
      planId: newPlanId
    });

    if (existingPlan) {
      return res.status(400).json({ error: 'Plan ID already exists for this product' });
    }

    // Create duplicate plan
    const duplicateData = originalPlan.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    delete duplicateData.analytics;

    duplicateData.name = newName;
    duplicateData.planId = newPlanId;
    duplicateData.status = 'active';
    duplicateData.createdBy = req.user.id;
    duplicateData.updatedBy = req.user.id;

    const duplicatePlan = new ProductPlan(duplicateData);
    await duplicatePlan.save();

    const populatedPlan = await ProductPlan.findById(duplicatePlan._id)
      .populate('productId', 'name username')
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.status(201).json(populatedPlan);
  } catch (error) {
    console.error('Error duplicating product plan:', error);
    res.status(500).json({ error: 'Failed to duplicate product plan' });
  }
};

// Reorder plans
const reorderProductPlans = async (req, res) => {
  try {
    const { productId } = req.params;
    const { planOrders } = req.body; // Array of { planId, displayOrder }

    if (!Array.isArray(planOrders)) {
      return res.status(400).json({ error: 'planOrders must be an array' });
    }

    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Update display orders
    const updatePromises = planOrders.map(({ planId, displayOrder }) =>
      ProductPlan.findOneAndUpdate(
        { _id: planId, productId },
        { displayOrder, updatedBy: req.user.id },
        { new: true }
      )
    );

    await Promise.all(updatePromises);

    // Return updated plans
    const updatedPlans = await ProductPlan.findByProduct(productId)
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.json(updatedPlans);
  } catch (error) {
    console.error('Error reordering product plans:', error);
    res.status(500).json({ error: 'Failed to reorder product plans' });
  }
};

module.exports = {
  getProductPlans,
  getProductPlan,
  createProductPlan,
  updateProductPlan,
  deleteProductPlan,
  getPlanAnalytics,
  duplicateProductPlan,
  reorderProductPlans
};
