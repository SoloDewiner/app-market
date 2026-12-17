const ProductSubscription = require('../models/ProductSubscription');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const UsageTracking = require('../models/UsageTracking');
const User = require('../models/User');

// Get all subscriptions (with filtering and pagination)
const getSubscriptions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      productId,
      userId,
      planId,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (status) filter.status = status;
    if (productId) filter.productId = productId;
    if (userId) filter.userId = userId;
    if (planId) filter.planId = planId;
    
    if (search) {
      // Search in subscription ID or user email
      const users = await User.find({
        email: new RegExp(search, 'i')
      }).select('_id');
      
      filter.$or = [
        { subscriptionId: new RegExp(search, 'i') },
        { userId: { $in: users.map(u => u._id) } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;
    
    const subscriptions = await ProductSubscription.find(filter)
      .populate('userId', 'email displayName')
      .populate('productId', 'name username')
      .populate('planId', 'name planId pricing.amount pricing.currency pricing.billingCycle')
      .populate('createdBy', 'email displayName')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ProductSubscription.countDocuments(filter);

    res.json({
      subscriptions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
};

// Get single subscription
const getSubscription = async (req, res) => {
  try {
    const { id } = req.params;

    const subscription = await ProductSubscription.findById(id)
      .populate('userId', 'email displayName profilePicture')
      .populate('productId', 'name username description icon')
      .populate('planId', 'name planId pricing features usageLimits')
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json(subscription);
  } catch (error) {
    console.error('Error fetching subscription:', error);
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
};

// Create new subscription
const createSubscription = async (req, res) => {
  try {
    const {
      userId,
      productId,
      planId,
      paymentMethod,
      trialDays = 0,
      customBilling
    } = req.body;

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify product exists and is active
    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      return res.status(404).json({ error: 'Product not found or inactive' });
    }

    // Verify plan exists and is active
    const plan = await ProductPlan.findById(planId);
    if (!plan || plan.status !== 'active' || plan.productId.toString() !== productId) {
      return res.status(404).json({ error: 'Plan not found or inactive' });
    }

    // Check if user already has an active subscription for this product
    const existingSubscription = await ProductSubscription.findOne({
      userId,
      productId,
      status: { $in: ['active', 'trial'] }
    });

    if (existingSubscription) {
      return res.status(400).json({ error: 'User already has an active subscription for this product' });
    }

    // Calculate subscription dates
    const now = new Date();
    let startDate = now;
    let endDate;
    let trialEndDate;

    // Handle trial period
    if (trialDays > 0) {
      trialEndDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
      startDate = trialEndDate;
    }

    // Calculate end date based on billing cycle
    const billingCycle = customBilling?.billingCycle || plan.pricing.billingCycle;
    switch (billingCycle) {
      case 'daily':
        endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + 1);
        break;
      case 'quarterly':
        endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + 3);
        break;
      case 'yearly':
        endDate = new Date(startDate);
        endDate.setFullYear(endDate.getFullYear() + 1);
        break;
      case 'one_time':
        endDate = null; // No expiration for one-time purchases
        break;
      default:
        endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + 1);
    }

    // Create subscription
    const subscriptionData = {
      userId,
      productId,
      planId,
      status: trialDays > 0 ? 'trial' : 'active',
      billing: {
        amount: customBilling?.amount || plan.pricing.amount,
        currency: customBilling?.currency || plan.pricing.currency,
        billingCycle,
        paymentMethod,
        nextBillingDate: endDate,
        billingDayOfMonth: endDate ? endDate.getDate() : null
      },
      startDate: now,
      endDate,
      trial: trialDays > 0 ? {
        isTrialPeriod: true,
        trialStartDate: now,
        trialEndDate,
        trialDays
      } : {},
      usage: {
        currentPeriodStart: now,
        currentPeriodEnd: endDate,
        metrics: plan.usageLimits.map(limit => ({
          name: limit.name,
          value: 0,
          limit: limit.value,
          unit: limit.unit
        }))
      },
      createdBy: req.user.id
    };

    const subscription = new ProductSubscription(subscriptionData);
    
    // Generate access token
    subscription.generateAccessToken();
    
    await subscription.save();

    // Update product analytics
    await Product.findByIdAndUpdate(productId, {
      $inc: { 
        'analytics.totalSubscriptions': 1,
        'analytics.activeSubscriptions': 1
      }
    });

    // Update plan analytics
    await ProductPlan.findByIdAndUpdate(planId, {
      $inc: { 
        'analytics.totalSubscriptions': 1,
        'analytics.activeSubscriptions': 1,
        'analytics.totalRevenue': subscription.billing.amount
      }
    });

    const populatedSubscription = await ProductSubscription.findById(subscription._id)
      .populate('userId', 'email displayName')
      .populate('productId', 'name username')
      .populate('planId', 'name planId pricing')
      .populate('createdBy', 'email displayName');

    res.status(201).json(populatedSubscription);
  } catch (error) {
    console.error('Error creating subscription:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    res.status(500).json({ error: 'Failed to create subscription' });
  }
};

// Update subscription
const updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = {
      ...req.body,
      updatedBy: req.user.id
    };

    const subscription = await ProductSubscription.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('userId', 'email displayName')
     .populate('productId', 'name username')
     .populate('planId', 'name planId pricing')
     .populate('updatedBy', 'email displayName');

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json(subscription);
  } catch (error) {
    console.error('Error updating subscription:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    res.status(500).json({ error: 'Failed to update subscription' });
  }
};

// Cancel subscription
const cancelSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, cancelAtPeriodEnd = true, refundAmount = 0 } = req.body;

    const subscription = await ProductSubscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    if (!['active', 'trial'].includes(subscription.status)) {
      return res.status(400).json({ error: 'Subscription is not active' });
    }

    // Cancel the subscription
    subscription.cancel(reason, cancelAtPeriodEnd, req.user.id);
    
    if (refundAmount > 0) {
      subscription.cancellation.refundAmount = refundAmount;
      subscription.cancellation.refundReason = 'Manual refund processed';
    }

    await subscription.save();

    // Update analytics if cancelled immediately
    if (!cancelAtPeriodEnd) {
      await Product.findByIdAndUpdate(subscription.productId, {
        $inc: { 'analytics.activeSubscriptions': -1 }
      });

      await ProductPlan.findByIdAndUpdate(subscription.planId, {
        $inc: { 'analytics.activeSubscriptions': -1 }
      });
    }

    const populatedSubscription = await ProductSubscription.findById(subscription._id)
      .populate('userId', 'email displayName')
      .populate('productId', 'name username')
      .populate('planId', 'name planId pricing');

    res.json(populatedSubscription);
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
};

// Upgrade/downgrade subscription
const changeSubscriptionPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPlanId, effectiveDate, reason } = req.body;

    const subscription = await ProductSubscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    if (!['active', 'trial'].includes(subscription.status)) {
      return res.status(400).json({ error: 'Subscription is not active' });
    }

    // Verify new plan exists and belongs to same product
    const newPlan = await ProductPlan.findById(newPlanId);
    if (!newPlan || newPlan.productId.toString() !== subscription.productId.toString()) {
      return res.status(404).json({ error: 'Plan not found or belongs to different product' });
    }

    const oldPlan = await ProductPlan.findById(subscription.planId);
    
    // Calculate proration if needed
    let prorationAmount = 0;
    if (effectiveDate && new Date(effectiveDate) > new Date()) {
      // Future change - no immediate proration
    } else {
      // Immediate change - calculate proration
      const remainingDays = subscription.daysRemaining;
      if (remainingDays > 0) {
        const dailyOldRate = oldPlan.pricing.amount / 30; // Simplified daily rate
        const dailyNewRate = newPlan.pricing.amount / 30;
        prorationAmount = (dailyNewRate - dailyOldRate) * remainingDays;
      }
    }

    // Record the modification
    subscription.modifications.push({
      type: newPlan.pricing.amount > oldPlan.pricing.amount ? 'upgrade' : 'downgrade',
      fromPlanId: subscription.planId,
      toPlanId: newPlanId,
      effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
      reason,
      prorationAmount,
      processedBy: req.user.id
    });

    // Update subscription
    subscription.planId = newPlanId;
    subscription.billing.amount = newPlan.pricing.amount;
    subscription.billing.currency = newPlan.pricing.currency;
    subscription.billing.billingCycle = newPlan.pricing.billingCycle;
    subscription.updatedBy = req.user.id;

    // Update usage limits based on new plan
    subscription.usage.metrics = newPlan.usageLimits.map(limit => {
      const existingMetric = subscription.usage.metrics.find(m => m.name === limit.name);
      return {
        name: limit.name,
        value: existingMetric ? existingMetric.value : 0,
        limit: limit.value,
        unit: limit.unit,
        lastUpdated: new Date()
      };
    });

    await subscription.save();

    const populatedSubscription = await ProductSubscription.findById(subscription._id)
      .populate('userId', 'email displayName')
      .populate('productId', 'name username')
      .populate('planId', 'name planId pricing');

    res.json({
      subscription: populatedSubscription,
      prorationAmount
    });
  } catch (error) {
    console.error('Error changing subscription plan:', error);
    res.status(500).json({ error: 'Failed to change subscription plan' });
  }
};

// Get subscription usage
const getSubscriptionUsage = async (req, res) => {
  try {
    const { id } = req.params;
    const { period = 'current' } = req.query;

    const subscription = await ProductSubscription.findById(id)
      .populate('productId', 'name username')
      .populate('planId', 'name usageLimits');

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    let startDate, endDate;
    
    if (period === 'current') {
      startDate = subscription.usage.currentPeriodStart;
      endDate = subscription.usage.currentPeriodEnd;
    } else {
      // Parse custom period (e.g., "2024-01" for January 2024)
      const [year, month] = period.split('-');
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0);
    }

    // Get detailed usage tracking
    const usageDetails = await UsageTracking.find({
      subscriptionId: id,
      timestamp: { $gte: startDate, $lte: endDate }
    }).sort({ timestamp: -1 });

    // Get usage summary
    const usageSummary = await UsageTracking.getUsageSummary(id, startDate, endDate);

    res.json({
      subscription: {
        id: subscription._id,
        subscriptionId: subscription.subscriptionId,
        product: subscription.productId,
        plan: subscription.planId
      },
      period: {
        start: startDate,
        end: endDate,
        type: period
      },
      currentUsage: subscription.usage.metrics,
      usageDetails,
      usageSummary
    });
  } catch (error) {
    console.error('Error fetching subscription usage:', error);
    res.status(500).json({ error: 'Failed to fetch subscription usage' });
  }
};

// Track usage event
const trackUsage = async (req, res) => {
  try {
    const { id } = req.params;
    const { eventType, metrics, context = {} } = req.body;

    const subscription = await ProductSubscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    if (!subscription.isActive()) {
      return res.status(400).json({ error: 'Subscription is not active' });
    }

    // Track the usage
    const usage = await UsageTracking.trackUsage(id, eventType, metrics, {
      ...context,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Check for usage limit violations
    const violations = [];
    for (const metric of metrics) {
      if (subscription.isUsageLimitExceeded(metric.name)) {
        violations.push({
          metric: metric.name,
          current: subscription.getCurrentUsage(metric.name),
          limit: subscription.usage.metrics.find(m => m.name === metric.name)?.limit
        });
      }
    }

    res.json({
      usage,
      violations,
      currentUsage: subscription.usage.metrics
    });
  } catch (error) {
    console.error('Error tracking usage:', error);
    res.status(500).json({ error: 'Failed to track usage' });
  }
};

// Renew subscription
const renewSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMethod } = req.body;

    const subscription = await ProductSubscription.findById(id)
      .populate('planId', 'pricing');

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    if (subscription.status !== 'active') {
      return res.status(400).json({ error: 'Subscription is not active' });
    }

    // Calculate new end date
    const currentEnd = subscription.endDate || new Date();
    let newEndDate;

    switch (subscription.billing.billingCycle) {
      case 'daily':
        newEndDate = new Date(currentEnd.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        newEndDate = new Date(currentEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        newEndDate = new Date(currentEnd);
        newEndDate.setMonth(newEndDate.getMonth() + 1);
        break;
      case 'quarterly':
        newEndDate = new Date(currentEnd);
        newEndDate.setMonth(newEndDate.getMonth() + 3);
        break;
      case 'yearly':
        newEndDate = new Date(currentEnd);
        newEndDate.setFullYear(newEndDate.getFullYear() + 1);
        break;
      default:
        return res.status(400).json({ error: 'Invalid billing cycle' });
    }

    // Update subscription
    subscription.endDate = newEndDate;
    subscription.billing.nextBillingDate = newEndDate;
    subscription.billing.lastBillingDate = new Date();
    subscription.renewal.renewalAttempts += 1;
    subscription.renewal.lastRenewalAttempt = new Date();
    
    if (paymentMethod) {
      subscription.billing.paymentMethod = paymentMethod;
    }

    // Reset usage metrics for new period
    subscription.usage.currentPeriodStart = new Date();
    subscription.usage.currentPeriodEnd = newEndDate;
    subscription.usage.metrics.forEach(metric => {
      metric.value = 0;
      metric.lastUpdated = new Date();
    });

    subscription.updatedBy = req.user.id;
    await subscription.save();

    const populatedSubscription = await ProductSubscription.findById(subscription._id)
      .populate('userId', 'email displayName')
      .populate('productId', 'name username')
      .populate('planId', 'name planId pricing');

    res.json(populatedSubscription);
  } catch (error) {
    console.error('Error renewing subscription:', error);
    res.status(500).json({ error: 'Failed to renew subscription' });
  }
};

module.exports = {
  getSubscriptions,
  getSubscription,
  createSubscription,
  updateSubscription,
  cancelSubscription,
  changeSubscriptionPlan,
  getSubscriptionUsage,
  trackUsage,
  renewSubscription
};
