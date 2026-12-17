const ProductSubscription = require('../models/ProductSubscription');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const { NOTIFICATION_CODES } = require('../models/Notification');
const mongoose = require('mongoose');
const { calculateCancellationFee } = require('../utils/cancellationFees');

// Get user subscriptions with pagination and filtering
const getUserSubscriptions = async (req, res) => {
  try {
    const userId = req.user._id || req.user.userId;
    const {
      page = 1,
      limit = 10,
      status = 'all',
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;
    
    // Build query
    const query = { userId };
    
    // Add status filter
    if (status !== 'all') {
      query.status = status;
    }
    
    // Add search filter if provided
    if (search) {
      query.$or = [
        { subscriptionId: { $regex: search, $options: 'i' } },
        { 'notes.content': { $regex: search, $options: 'i' } }
      ];
    }

    // Get total count for pagination
    const totalItems = await ProductSubscription.countDocuments(query);
    
    // Build sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Fetch subscriptions with population
    const subscriptions = await ProductSubscription
      .find(query)
      .populate('productId', 'name description icon username')
      .populate('planId', 'name pricing features')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    // Calculate statistics
    const stats = await ProductSubscription.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$billing.amount' }
        }
      }
    ]);

    // Format stats
    const formattedStats = {
      active: 0,
      cancelled: 0,
      expired: 0,
      suspended: 0,
      pending: 0,
      trial: 0,
      totalActive: 0,
      monthlyRevenue: 0
    };

    stats.forEach(stat => {
      formattedStats[stat._id] = stat.count;
      if (['active', 'trial'].includes(stat._id)) {
        formattedStats.totalActive += stat.count;
      }
    });

    // Calculate monthly revenue and next billing amount (exclude one-time purchases)
    const recurringSubscriptions = subscriptions.filter(sub => 
      ['active', 'trial'].includes(sub.status) && 
      sub.billing?.billingCycle !== 'one_time' &&
      sub.billing?.nextBillingDate
    );

    // Calculate monthly equivalent revenue
    let monthlyRevenue = 0;
    recurringSubscriptions.forEach(sub => {
      const amount = sub.billing.amount || 0;
      const cycle = sub.billing.billingCycle;
      
      // Convert to monthly equivalent
      switch(cycle) {
        case 'daily':
          monthlyRevenue += amount * 30;
          break;
        case 'weekly':
          monthlyRevenue += amount * 4.33; // Average weeks per month
          break;
        case 'monthly':
          monthlyRevenue += amount;
          break;
        case 'quarterly':
          monthlyRevenue += amount / 3;
          break;
        case 'yearly':
          monthlyRevenue += amount / 12;
          break;
      }
    });

    formattedStats.monthlyRevenue = monthlyRevenue;

    // Calculate next billing amount (sum of all recurring subscriptions)
    const nextBillingAmount = recurringSubscriptions
      .reduce((sum, sub) => sum + (sub.billing.amount || 0), 0);

    res.json({
      success: true,
      subscriptions,
      pagination: {
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit),
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
      },
      stats: formattedStats,
      summary: {
        totalActive: formattedStats.totalActive,
        monthlyRevenue: formattedStats.monthlyRevenue,
        nextBillingAmount
      }
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subscriptions',
      error: error.message
    });
  }
};

// Get available products for subscription
const getAvailableProducts = async (req, res) => {
  try {
    const { search = '', category = '', page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    const query = {
      status: 'active',
      isPublic: true
    };

    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } }
      ];
    }

    // Add category filter
    if (category) {
      query.category = category;
    }

    // Get total count
    const totalItems = await Product.countDocuments(query);

    // Fetch products
    const products = await Product
      .find(query)
      .select('name description icon username category tags pricingModel productType')
      .sort({ name: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      products,
      pagination: {
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit),
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: error.message
    });
  }
};

// Get product plans
const getProductPlans = async (req, res) => {
  try {
    const { productId } = req.params;

    // Verify product exists and is active
    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Product not found or inactive'
      });
    }

    // Fetch active plans for the product
    const plans = await ProductPlan
      .find({
        productId,
        status: 'active',
        isPublic: true
      })
      .sort({ displayOrder: 1, 'pricing.amount': 1 });

    res.json({
      success: true,
      product: {
        _id: product._id,
        name: product.name,
        description: product.description,
        icon: product.icon,
        category: product.category
      },
      plans
    });
  } catch (error) {
    console.error('Error fetching product plans:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product plans',
      error: error.message
    });
  }
};

// Create a new subscription
const createSubscription = async (req, res) => {
  // Only use transactions if MongoDB is configured as replica set
  const useTransaction = process.env.NODE_ENV === 'production';
  let session = null;
  
  if (useTransaction) {
    session = await mongoose.startSession();
    session.startTransaction();
  }
  
  try {
    const userId = req.user._id || req.user.userId;
    const { productId, planId } = req.body;

    // Validate input
    if (!productId || !planId) {
      if (session) await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Product and plan are required'
      });
    }

    // Fetch user and calculate balance
    const user = session ? 
      await User.findById(userId).session(session) :
      await User.findById(userId);
    if (!user) {
      if (session) await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userBalance = await user.calculateBalance();

    // Fetch product and plan
    const product = session ?
      await Product.findById(productId).session(session) :
      await Product.findById(productId);
    const plan = session ?
      await ProductPlan.findById(planId).session(session) :
      await ProductPlan.findById(planId);

    if (!product || !plan) {
      if (session) await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Product or plan not found'
      });
    }

    // Check if product and plan are active
    if (product.status !== 'active' || plan.status !== 'active') {
      if (session) await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Product or plan is not active'
      });
    }

    // Calculate effective price
    const effectivePrice = plan.getEffectivePrice();
    const totalCost = effectivePrice + (plan.pricing.setupFee || 0);

    // Check if user has sufficient balance
    if (userBalance < totalCost) {
      if (session) await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance',
        required: totalCost,
        balance: userBalance
      });
    }

    // Check for existing active subscription for the same product
    const existingSubscriptionQuery = ProductSubscription.findOne({
      userId,
      productId,
      status: { $in: ['active', 'trial', 'pending'] }
    });
    const existingSubscription = session ? 
      await existingSubscriptionQuery.session(session) :
      await existingSubscriptionQuery;

    if (existingSubscription) {
      if (session) await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription for this product'
      });
    }

    // Calculate subscription dates
    const now = new Date();
    let endDate = new Date(now);
    let nextBillingDate = null;

    switch (plan.pricing.billingCycle) {
      case 'daily':
        endDate.setDate(endDate.getDate() + 1);
        nextBillingDate = new Date(endDate);
        break;
      case 'weekly':
        endDate.setDate(endDate.getDate() + 7);
        nextBillingDate = new Date(endDate);
        break;
      case 'monthly':
        endDate.setMonth(endDate.getMonth() + 1);
        nextBillingDate = new Date(endDate);
        break;
      case 'quarterly':
        endDate.setMonth(endDate.getMonth() + 3);
        nextBillingDate = new Date(endDate);
        break;
      case 'yearly':
        endDate.setFullYear(endDate.getFullYear() + 1);
        nextBillingDate = new Date(endDate);
        break;
      case 'one_time':
        endDate = null; // No expiry for one-time purchases
        nextBillingDate = null;
        break;
    }

    // Create the subscription
    const subscription = new ProductSubscription({
      userId,
      productId,
      planId,
      status: plan.pricing.trialEnabled ? 'trial' : 'active',
      billing: {
        amount: effectivePrice,
        currency: plan.pricing.currency,
        billingCycle: plan.pricing.billingCycle,
        nextBillingDate,
        lastBillingDate: now,
        billingDayOfMonth: now.getDate(),
        paymentMethod: {
          type: 'manual'
        }
      },
      startDate: now,
      endDate,
      trial: plan.pricing.trialEnabled ? {
        isTrialPeriod: true,
        trialStartDate: now,
        trialEndDate: new Date(now.getTime() + (plan.pricing.trialDays * 24 * 60 * 60 * 1000)),
        trialDays: plan.pricing.trialDays
      } : {},
      usage: {
        currentPeriodStart: now,
        currentPeriodEnd: endDate,
        metrics: plan.usageLimits.map(limit => ({
          name: limit.name,
          value: 0,
          limit: limit.value,
          unit: limit.unit,
          lastUpdated: now
        }))
      },
      renewal: {
        autoRenew: plan.pricing.billingCycle !== 'one_time'
      },
      createdBy: userId
    });

    if (session) {
      await subscription.save({ session });
    } else {
      await subscription.save();
    }

    // Deduct balance by creating a subscription payment record
    const orderNumber = `SUB-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const subscriptionPayment = new Payment({
      userId,
      type: 'subscription', // Subscription type to deduct balance
      status: 'completed',
      method: 'Balance',
      sourceAmount: totalCost,
      sourceCurrency: plan.pricing.currency,
      description: `Subscription to ${product.name} - ${plan.name}`,
      metadata: {
        subscriptionId: subscription._id,
        productId: product._id,
        planId: plan._id,
        productName: product.name,
        planName: plan.name
      },
      transactionId: `SUB-TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      orderNumber,
      feeAmount: 0,
      feePercentage: 0,
      totalAmount: totalCost,
      expireAt: new Date(Date.now() + 86400000), // 24 hours from now
      completedAt: new Date() // Mark as completed immediately
    });

    if (session) {
      await subscriptionPayment.save({ session });
    } else {
      await subscriptionPayment.save();
    }

    // Update product analytics
    const productUpdate = {
      $inc: {
        'analytics.totalSubscriptions': 1,
        'analytics.activeSubscriptions': 1,
        'analytics.totalRevenue': totalCost
      }
    };
    if (session) {
      await Product.findByIdAndUpdate(productId, productUpdate, { session });
    } else {
      await Product.findByIdAndUpdate(productId, productUpdate);
    }

    // Update plan analytics
    const planUpdate = {
      $inc: {
        'analytics.totalSubscriptions': 1,
        'analytics.activeSubscriptions': 1,
        'analytics.totalRevenue': totalCost
      }
    };
    if (session) {
      await ProductPlan.findByIdAndUpdate(planId, planUpdate, { session });
    } else {
      await ProductPlan.findByIdAndUpdate(planId, planUpdate);
    }

    if (session) {
      await session.commitTransaction();
    }

    // Create notification for subscription purchase
    try {
      await Notification.createNotification(userId, NOTIFICATION_CODES.SUB_ACTIVATED, {
        link: '/dashboard/subscriptions',
        data: {
          productName: product.name,
          planName: plan.name,
          amount: totalCost
        }
      });
    } catch (notifError) {
      console.error('Failed to create subscription notification:', notifError);
      // Don't fail the subscription creation if notification fails
    }

    // Populate the subscription before sending response
    const populatedSubscription = await ProductSubscription
      .findById(subscription._id)
      .populate('productId', 'name description icon username')
      .populate('planId', 'name pricing features');

    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      subscription: populatedSubscription,
      newBalance: userBalance - totalCost
    });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
    }
    console.error('Error creating subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create subscription',
      error: error.message
    });
  } finally {
    if (session) {
      session.endSession();
    }
  }
};

// Cancel a subscription
const cancelSubscription = async (req, res) => {
  const useTransaction = process.env.NODE_ENV === 'production';
  let session = null;
  
  if (useTransaction) {
    session = await mongoose.startSession();
    session.startTransaction();
  }
  
  try {
    const currentUserId = req.user._id || req.user.userId;
    const { subscriptionId } = req.params;
    const { reason = 'User requested cancellation', cancelAtPeriodEnd = true, targetUserId } = req.body;
    
    const isOwner = req.user.roles?.includes('owner');
    const isAdmin = req.user.roles?.includes('admin');
    const isActiveAdmin = isAdmin && req.user.adminActive !== false;
    
    // Determine which user's subscription to cancel
    let queryUserId = currentUserId;
    let isCancellingForOtherUser = false;
    
    // Admin/Owner can cancel other users' subscriptions
    if (targetUserId && targetUserId.toString() !== currentUserId.toString()) {
      if (!isOwner && !isActiveAdmin) {
        if (session) await session.abortTransaction();
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to cancel this subscription'
        });
      }
      
      // Additional security: admins cannot cancel other admins' or owner's subscriptions
      if (isActiveAdmin && !isOwner) {
        const User = require('../models/User');
        const targetUser = await User.findById(targetUserId);
        if (targetUser && (targetUser.roles.includes('admin') || targetUser.roles.includes('owner'))) {
          if (session) await session.abortTransaction();
          return res.status(403).json({
            success: false,
            message: 'Admins cannot cancel other admins\' or owner\'s subscriptions'
          });
        }
      }
      
      queryUserId = targetUserId;
      isCancellingForOtherUser = true;
    }

    // Find the subscription with populated fields
    const subscriptionQuery = ProductSubscription.findOne({
      _id: subscriptionId,
      userId: queryUserId
    })
      .populate('productId', 'name pricing username')
      .populate('planId', 'name pricing');
    
    let subscription = session ? 
      await subscriptionQuery.session(session) :
      await subscriptionQuery;

    if (!subscription) {
      if (session) await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // Check if subscription can be cancelled
    if (['cancelled', 'expired'].includes(subscription.status)) {
      if (session) await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Subscription is already cancelled or expired'
      });
    }

    // Determine cancellation reason
    const cancellationReason = isCancellingForOtherUser 
      ? `Cancelled by ${isOwner ? 'owner' : 'admin'}: ${reason}`
      : reason;

    // Cancel the subscription
    subscription.cancel(cancellationReason, cancelAtPeriodEnd, currentUserId);
    if (session) {
      await subscription.save({ session });
    } else {
      await subscription.save();
    }

    let refundPayment = null;

    // If cancelling immediately, process refund with 10% fee
    if (!cancelAtPeriodEnd) {
      // Find the original subscription payment
      const subscriptionObjectId = mongoose.Types.ObjectId.isValid(subscriptionId)
        ? new mongoose.Types.ObjectId(subscriptionId)
        : null;

      const paymentQuery = {
        userId: queryUserId,
        type: 'subscription',
        status: 'completed',
        $or: []
      };

      if (subscriptionObjectId) {
        paymentQuery.$or.push({ 'metadata.subscriptionId': subscriptionObjectId });
      }
      paymentQuery.$or.push({ 'metadata.subscriptionId': subscriptionId });

      // If for some reason subscriptionId metadata was not stored, fallback to plan/product match
      paymentQuery.$or.push({
        'metadata.productId': subscription.productId,
        'metadata.planId': subscription.planId
      });

      const originalPayment = await Payment.findOne(paymentQuery).sort({ createdAt: -1 });

      const baseAmount = originalPayment?.sourceAmount
        ?? subscription.billing?.amount
        ?? subscription.planId?.pricing?.amount
        ?? 0;

      if (baseAmount > 0) {
        // Calculate cancellation fee based on billing cycle
        const billingCycle = subscription.billing?.billingCycle || 'monthly';
        const cancellationFee = calculateCancellationFee(baseAmount, billingCycle);
        
        const refundAmount = cancellationFee.refundAmount;
        const feeAmount = cancellationFee.feeAmount;
        const refundFeePercentage = cancellationFee.feePercentage;
        const orderNumber = `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        refundPayment = new Payment({
          userId: queryUserId,
          type: 'refund',
          status: 'completed',
          method: 'balance',
          sourceAmount: refundAmount,
          sourceCurrency: originalPayment?.sourceCurrency
            ?? subscription.billing?.currency
            ?? subscription.planId?.pricing?.currency
            ?? 'USD',
          description: `Refund for cancelled subscription: ${subscription.productId?.name || 'Product'} - ${subscription.planId?.name || 'Plan'}`,
          metadata: {
            subscriptionId: subscription._id,
            originalPaymentId: originalPayment?._id || null,
            productId: subscription.productId?._id || subscription.productId,
            planId: subscription.planId?._id || subscription.planId,
            originalAmount: baseAmount,
            feePercentage: refundFeePercentage,
            feeAmount,
            reason
          },
          transactionId: `REF-TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          orderNumber,
          feeAmount,
          feePercentage: refundFeePercentage,
          totalAmount: refundAmount,
          expireAt: new Date(Date.now() + 86400000)
        });

        if (session) {
          await refundPayment.save({ session });
        } else {
          await refundPayment.save();
        }
      }

      // Update product and plan analytics
      const analyticsUpdate = { $inc: { 'analytics.activeSubscriptions': -1 } };
      
      if (session) {
        await Product.findByIdAndUpdate(subscription.productId, analyticsUpdate, { session });
        await ProductPlan.findByIdAndUpdate(subscription.planId, analyticsUpdate, { session });
      } else {
        await Product.findByIdAndUpdate(subscription.productId, analyticsUpdate);
        await ProductPlan.findByIdAndUpdate(subscription.planId, analyticsUpdate);
      }
    }

    if (session) {
      await session.commitTransaction();
    }

    // Create notification for subscription cancellation
    try {
      const productName = subscription.productId?.name || 'Product';
      const planName = subscription.planId?.name || 'Plan';
      
      if (cancelAtPeriodEnd) {
        await Notification.createNotification(queryUserId, NOTIFICATION_CODES.SUB_CANCELLED_END_PERIOD, {
          link: '/dashboard/subscriptions',
          data: {
            productName,
            planName,
            cancelledBy: isCancellingForOtherUser ? (isOwner ? 'owner' : 'admin') : null
          }
        });
      } else {
        await Notification.createNotification(queryUserId, NOTIFICATION_CODES.SUB_CANCELLED, {
          link: '/dashboard/subscriptions',
          data: {
            productName,
            planName,
            refundAmount: refundPayment?.sourceAmount || 0,
            cancelledBy: isCancellingForOtherUser ? (isOwner ? 'owner' : 'admin') : null
          }
        });
      }
    } catch (notifError) {
      console.error('Failed to create cancellation notification:', notifError);
    }

    res.json({
      success: true,
      message: cancelAtPeriodEnd 
        ? 'Subscription will be cancelled at the end of the billing period'
        : 'Subscription cancelled immediately and refund processed',
      subscription,
      refund: refundPayment ? {
        amount: refundPayment.sourceAmount,
        feePercentage: refundPayment.feePercentage,
        feeAmount: refundPayment.feeAmount
      } : null
    });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
    }
    console.error('Error cancelling subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel subscription',
      error: error.message
    });
  } finally {
    if (session) {
      session.endSession();
    }
  }
};

// Get subscription details
// Admin/Owner can view any user's subscription by providing userId query param
// Security: Only active admins/owner can view other users' subscriptions
const getSubscriptionDetails = async (req, res) => {
  try {
    const currentUserId = req.user._id || req.user.userId;
    const { subscriptionId } = req.params;
    const { userId: targetUserId } = req.query;
    const isOwner = req.user.roles?.includes('owner');
    const isAdmin = req.user.roles?.includes('admin');
    const isActiveAdmin = isAdmin && req.user.adminActive !== false;

    // Determine which user's subscription to fetch
    let queryUserId = currentUserId;
    
    // Security checks for viewing other users' subscriptions
    if (targetUserId && targetUserId.toString() !== currentUserId.toString()) {
      // Only owner or active admins can view other users' subscriptions
      if (!isOwner && !isActiveAdmin) {
        return res.status(403).json({ 
          success: false,
          message: 'You do not have permission to view this subscription',
          code: 'UNAUTHORIZED_ACCESS'
        });
      }
      
      // Additional security: If admin (not owner), verify target is not admin/owner
      if (isActiveAdmin && !isOwner) {
        const User = require('../models/User');
        const targetUser = await User.findById(targetUserId);
        if (targetUser && (targetUser.roles.includes('admin') || targetUser.roles.includes('owner'))) {
          return res.status(403).json({ 
            success: false,
            message: 'Admins cannot view other admins\' or owner\'s subscription details',
            code: 'ADMIN_RESTRICTION'
          });
        }
      }
      
      queryUserId = targetUserId;
    }

    const subscription = await ProductSubscription
      .findOne({
        _id: subscriptionId,
        userId: queryUserId
      })
      .populate('productId')
      .populate('planId')
      .populate('cancellation.cancelledBy', 'displayName email roles');

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // For owner, include full cancellation info
    // For regular users, hide who cancelled (just show it was cancelled)
    const subscriptionData = subscription.toObject();
    if (!isOwner && subscriptionData.cancellation?.cancelledBy) {
      // Regular users and admins only see that it was cancelled by admin/owner
      const cancelledByUser = subscriptionData.cancellation.cancelledBy;
      if (cancelledByUser && cancelledByUser._id?.toString() !== currentUserId.toString()) {
        subscriptionData.cancellation.cancelledByRole = cancelledByUser.roles?.includes('owner') ? 'Owner' : 'Admin';
        delete subscriptionData.cancellation.cancelledBy;
      }
    }

    res.json({
      success: true,
      subscription: subscriptionData
    });
  } catch (error) {
    console.error('Error fetching subscription details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subscription details',
      error: error.message
    });
  }
};

// Get subscription summary statistics
const getSubscriptionSummary = async (req, res) => {
  try {
    const userId = req.user._id || req.user.userId;

    // Get all user subscriptions
    const subscriptions = await ProductSubscription.find({ userId });
    
    // Calculate statistics
    const summary = {
      total: subscriptions.length,
      active: subscriptions.filter(s => s.status === 'active').length,
      trial: subscriptions.filter(s => s.status === 'trial').length,
      cancelled: subscriptions.filter(s => s.status === 'cancelled').length,
      expired: subscriptions.filter(s => s.status === 'expired').length,
      suspended: subscriptions.filter(s => s.status === 'suspended').length,
      monthlySpend: 0,
      yearlySpend: 0,
      upcomingRenewals: [],
      expiringTrials: []
    };

    // Calculate spending and find upcoming events
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));

    subscriptions.forEach(sub => {
      // Calculate monthly spend for active subscriptions
      if (['active', 'trial'].includes(sub.status)) {
        switch (sub.billing.billingCycle) {
          case 'monthly':
            summary.monthlySpend += sub.billing.amount;
            break;
          case 'yearly':
            summary.monthlySpend += sub.billing.amount / 12;
            break;
          case 'quarterly':
            summary.monthlySpend += sub.billing.amount / 3;
            break;
          case 'weekly':
            summary.monthlySpend += sub.billing.amount * 4.33;
            break;
          case 'daily':
            summary.monthlySpend += sub.billing.amount * 30;
            break;
        }
      }

      // Find upcoming renewals
      if (sub.status === 'active' && sub.billing.nextBillingDate && 
          sub.billing.nextBillingDate <= thirtyDaysFromNow) {
        summary.upcomingRenewals.push({
          subscriptionId: sub._id,
          date: sub.billing.nextBillingDate,
          amount: sub.billing.amount
        });
      }

      // Find expiring trials
      if (sub.trial.isTrialPeriod && sub.trial.trialEndDate &&
          sub.trial.trialEndDate <= thirtyDaysFromNow) {
        summary.expiringTrials.push({
          subscriptionId: sub._id,
          date: sub.trial.trialEndDate,
          daysRemaining: sub.trialDaysRemaining
        });
      }
    });

    summary.yearlySpend = summary.monthlySpend * 12;

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    console.error('Error fetching subscription summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subscription summary',
      error: error.message
    });
  }
};

/**
 * Gift a subscription to a user (Owner only)
 * Creates a subscription without charging the user
 */
const giftSubscription = async (req, res) => {
  try {
    const requestingUser = req.user;
    const { userId, productId, planId, reason = 'Gift subscription from owner', durationMonths = 1 } = req.body;
    
    // Only owner can gift subscriptions
    const isOwner = requestingUser.roles?.includes('owner');
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the owner can gift subscriptions'
      });
    }
    
    // Validate duration
    const parsedDuration = parseInt(durationMonths);
    if (isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 24) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be between 1 and 24 months'
      });
    }
    
    // Find target user
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Find product
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    // Find plan
    const plan = await ProductPlan.findById(planId);
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    // Check if user already has an active subscription for this product
    const existingSubscription = await ProductSubscription.findOne({
      userId: targetUser._id,
      productId: product._id,
      status: { $in: ['active', 'trial'] }
    });
    
    if (existingSubscription) {
      return res.status(400).json({
        success: false,
        message: 'User already has an active subscription for this product'
      });
    }
    
    // Calculate dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + parsedDuration);
    
    // Create gift subscription
    const subscription = new ProductSubscription({
      userId: targetUser._id,
      productId: product._id,
      planId: plan._id,
      status: 'active',
      startDate,
      endDate,
      billing: {
        amount: 0, // Gift - no charge
        currency: plan.pricing?.currency || 'USD',
        billingCycle: plan.pricing?.billingCycle || 'monthly',
        nextBillingDate: null, // No billing for gift
        autoRenew: false
      },
      trial: {
        isTrialPeriod: false
      },
      metadata: {
        isGift: true,
        giftedBy: requestingUser._id,
        giftedByEmail: requestingUser.email,
        reason,
        originalDuration: parsedDuration
      }
    });
    
    await subscription.save();
    
    // Update product and plan analytics
    await Product.findByIdAndUpdate(product._id, {
      $inc: { 'analytics.activeSubscriptions': 1 }
    });
    await ProductPlan.findByIdAndUpdate(plan._id, {
      $inc: { 'analytics.activeSubscriptions': 1 }
    });
    
    // Create gift payment record for tracking
    const orderNumber = `GIFT-SUB-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const transactionId = `GIFT-SUB-TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const giftPayment = new Payment({
      userId: targetUser._id,
      transactionId,
      orderNumber,
      type: 'gift',
      status: 'completed',
      method: 'balance',
      sourceAmount: 0,
      sourceCurrency: 'USD',
      totalAmount: 0,
      description: `Gift subscription: ${product.name} - ${plan.name} (${parsedDuration} month${parsedDuration > 1 ? 's' : ''})`,
      metadata: {
        subscriptionId: subscription._id,
        productId: product._id,
        planId: plan._id,
        giftedBy: requestingUser._id,
        giftedByEmail: requestingUser.email,
        reason,
        isGiftSubscription: true
      }
    });
    
    await giftPayment.save();
    
    // Create notification for the user
    try {
      await Notification.createNotification(targetUser._id, NOTIFICATION_CODES.SUB_CREATED, {
        link: '/dashboard/subscriptions',
        data: {
          productName: product.name,
          planName: plan.name,
          isGift: true,
          duration: parsedDuration
        }
      });
    } catch (notifError) {
      console.error('Failed to create gift subscription notification:', notifError);
    }
    
    // Log admin activity
    const AdminActivity = require('../models/AdminActivity');
    await AdminActivity.log({
      adminId: requestingUser._id,
      action: 'subscription_created',
      description: `Gifted ${parsedDuration}-month subscription (${product.name} - ${plan.name}) to ${targetUser.displayName || targetUser.email}`,
      targetType: 'subscription',
      targetId: subscription._id,
      targetName: `${product.name} - ${plan.name}`,
      metadata: {
        userId: targetUser._id,
        userEmail: targetUser.email,
        productId: product._id,
        planId: plan._id,
        duration: parsedDuration,
        reason
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    // Populate subscription for response
    await subscription.populate('productId', 'name');
    await subscription.populate('planId', 'name pricing');
    
    res.status(201).json({
      success: true,
      message: `Successfully gifted ${parsedDuration}-month subscription to ${targetUser.displayName || targetUser.email}`,
      subscription: {
        id: subscription._id,
        product: product.name,
        plan: plan.name,
        status: subscription.status,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        isGift: true
      }
    });
    
  } catch (error) {
    console.error('Error gifting subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to gift subscription',
      error: error.message
    });
  }
};

module.exports = {
  getUserSubscriptions,
  getAvailableProducts,
  getProductPlans,
  createSubscription,
  cancelSubscription,
  getSubscriptionDetails,
  getSubscriptionSummary,
  giftSubscription
};
