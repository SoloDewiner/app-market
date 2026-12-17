const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const ProductSubscription = require('../models/ProductSubscription');
const Product = require('../models/Product');
const User = require('../models/User');
const AdminActivity = require('../models/AdminActivity');

/**
 * Get user-specific dashboard overview statistics
 * Endpoint: GET /api/dashboard/overview
 */
exports.getUserDashboardOverview = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch user's active subscriptions
    const activeSubscriptions = await ProductSubscription.find({
      userId,
      status: 'active'
    })
      .populate('productId', 'name')
      .populate('planId', 'name pricing billingCycle')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const totalActiveSubscriptions = await ProductSubscription.countDocuments({
      userId,
      status: 'active'
    });

    // Fetch user's payment balance and total spent
    const balanceData = await Payment.aggregate([
      { $match: { userId: userId } },
      {
        $group: {
          _id: null,
          totalDeposits: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$status', 'completed'] },
                  { $in: ['$type', ['payment', 'refund', 'gift']] }
                ]},
                '$amount',
                0
              ]
            }
          },
          totalSpent: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$status', 'completed'] },
                  { $eq: ['$type', 'subscription'] }
                ]},
                '$amount',
                0
              ]
            }
          }
        }
      }
    ]);

    const balance = balanceData.length > 0 
      ? balanceData[0].totalDeposits - balanceData[0].totalSpent 
      : 0;
    const totalSpent = balanceData.length > 0 ? balanceData[0].totalSpent : 0;

    // Fetch recent payments (last 5)
    const recentPayments = await Payment.find({
      userId,
      status: { $in: ['completed', 'pending', 'pending_internal'] }
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('transactionId type sourceAmount amount status createdAt')
      .lean();

    // Fetch pending invoices count
    const pendingInvoicesCount = await Payment.countDocuments({
      userId,
      status: { $in: ['new', 'pending', 'pending_internal'] }
    });

    // Get subscription renewal alerts (subscriptions expiring in next 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const upcomingRenewals = await ProductSubscription.find({
      userId,
      status: 'active',
      'billing.nextBillingDate': { $lte: sevenDaysFromNow, $gte: new Date() }
    })
      .populate('productId', 'name')
      .populate('planId', 'name pricing')
      .select('productId planId billing')
      .lean();

    // Get user account status
    const user = await User.findById(userId).select('isActive').lean();
    const accountStatus = user?.isActive ? 'Active' : 'Inactive';

    // Calculate stats
    const stats = {
      totalOrders: 0, // We don't have orders model, using subscriptions count
      totalSpent: totalSpent,
      activeSubscriptions: totalActiveSubscriptions,
      accountStatus: accountStatus,
      balance: balance,
      pendingInvoices: pendingInvoicesCount
    };

    // Format subscriptions for response
    const formattedSubscriptions = activeSubscriptions.map(sub => ({
      _id: sub._id,
      productName: sub.productId?.name || 'Unknown Product',
      planName: sub.planId?.name || 'Unknown Plan',
      amount: sub.billing?.amount || sub.planId?.pricing?.amount || 0,
      billingCycle: sub.billing?.billingCycle || sub.planId?.billingCycle || 'monthly',
      status: sub.status,
      nextPaymentDate: sub.billing?.nextBillingDate || sub.nextBillingDate || null,
      createdAt: sub.createdAt
    }));

    // Format recent payments
    const formattedPayments = recentPayments.map(payment => ({
      _id: payment._id,
      transactionId: payment.transactionId,
      type: payment.type,
      amount: payment.sourceAmount || payment.amount || 0,
      status: payment.status,
      createdAt: payment.createdAt
    }));

    // Format upcoming renewals
    const formattedRenewals = upcomingRenewals.map(sub => ({
      productName: sub.productId?.name || 'Unknown Product',
      planName: sub.planId?.name || 'Unknown Plan',
      amount: sub.billing?.amount || sub.planId?.pricing?.amount || 0,
      nextPaymentDate: sub.billing?.nextBillingDate || null
    }));

    res.json({
      stats,
      activeSubscriptions: formattedSubscriptions,
      recentPayments: formattedPayments,
      upcomingRenewals: formattedRenewals
    });

  } catch (error) {
    console.error('Error fetching user dashboard overview:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard overview data.'
    });
  }
};

/**
 * Get admin dashboard overview statistics (platform-wide)
 * Endpoint: GET /api/dashboard/admin-overview
 */
exports.getAdminDashboardOverview = async (req, res) => {
  try {
    // Only allow admins and owners
    if (!req.user.hasRole('admin') && !req.user.hasRole('owner')) {
      return res.status(403).json({ error: 'Access denied. Admin or Owner role required.' });
    }

    // Get active users count
    const activeUsersCount = await User.countDocuments({ 
      isActive: true,
      roles: { $nin: ['owner'] }
    });

    // Get total active subscriptions
    const activeSubscriptionsCount = await ProductSubscription.countDocuments({
      status: 'active'
    });

    // Get total products count
    const totalProductsCount = await Product.countDocuments();

    // Calculate revenue statistics (using sourceAmount field)
    const revenueData = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          type: { $in: ['payment', 'refund', 'gift'] }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$sourceAmount' }
        }
      }
    ]);

    const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    // Calculate monthly revenue (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const monthlyRevenueData = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          type: { $in: ['payment', 'refund', 'gift'] },
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: null,
          monthlyRevenue: { $sum: '$sourceAmount' }
        }
      }
    ]);

    const monthlyRevenue = monthlyRevenueData.length > 0 ? monthlyRevenueData[0].monthlyRevenue : 0;

    // Get new signups (last 30 days)
    const newSignups = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
      roles: { $nin: ['owner', 'admin'] }
    });

    // Get new subscriptions (last 30 days)
    const newSubscriptions = await ProductSubscription.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Get top performing products
    const topProducts = await ProductSubscription.aggregate([
      {
        $match: { status: 'active' }
      },
      {
        $group: {
          _id: '$productId',
          subscriberCount: { $sum: 1 }
        }
      },
      {
        $sort: { subscriberCount: -1 }
      },
      {
        $limit: 5
      }
    ]);

    // Populate product details
    const topProductsWithDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await Product.findById(item._id).select('name type').lean();
        
        // Calculate revenue for this product
        const productRevenue = await Payment.aggregate([
          {
            $match: {
              status: 'completed',
              type: 'subscription',
              'metadata.productId': item._id
            }
          },
          {
            $group: {
              _id: null,
              revenue: { $sum: '$amount' }
            }
          }
        ]);

        return {
          name: product?.name || 'Unknown Product',
          type: product?.type || 'subscription',
          subscribers: item.subscriberCount,
          revenue: productRevenue.length > 0 ? productRevenue[0].revenue : 0
        };
      })
    );

    // Get recent admin activity from AdminActivity model
    const activities = await AdminActivity.getRecent({ limit: 10 });
    const recentActivity = activities.map(activity => ({
      id: activity._id,
      time: getTimeAgo(activity.createdAt),
      action: activity.description,
      actor: activity.adminId?.displayName || activity.adminId?.email || 'Unknown Admin',
      status: getStatusFromAction(activity.action),
      targetType: activity.targetType,
      targetId: activity.targetId,
      targetName: activity.targetName
    }));
    
    // If no activity yet, show placeholder
    if (recentActivity.length === 0) {
      recentActivity.push({
        time: 'Recent',
        action: 'No admin activity recorded yet',
        actor: 'System',
        status: 'info'
      });
    }

    // Calculate growth percentages
    const previousMonthStart = new Date();
    previousMonthStart.setDate(previousMonthStart.getDate() - 60);
    const previousMonthEnd = new Date();
    previousMonthEnd.setDate(previousMonthEnd.getDate() - 30);

    const previousMonthSignups = await User.countDocuments({
      createdAt: { $gte: previousMonthStart, $lt: previousMonthEnd },
      roles: { $nin: ['owner', 'admin'] }
    });

    const signupGrowth = previousMonthSignups > 0 
      ? Math.round(((newSignups - previousMonthSignups) / previousMonthSignups) * 100)
      : 100;

    const previousMonthSubscriptions = await ProductSubscription.countDocuments({
      createdAt: { $gte: previousMonthStart, $lt: previousMonthEnd }
    });

    const subscriptionGrowth = previousMonthSubscriptions > 0
      ? Math.round(((newSubscriptions - previousMonthSubscriptions) / previousMonthSubscriptions) * 100)
      : 100;

    // Calculate MRR growth
    const previousMonthRevenueData = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          type: { $in: ['payment', 'refund', 'gift'] },
          createdAt: { $gte: previousMonthStart, $lt: previousMonthEnd }
        }
      },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$sourceAmount' }
        }
      }
    ]);
    const previousMonthRevenue = previousMonthRevenueData.length > 0 ? previousMonthRevenueData[0].revenue : 0;
    const mrrGrowth = previousMonthRevenue > 0
      ? Math.round(((monthlyRevenue - previousMonthRevenue) / previousMonthRevenue) * 100)
      : (monthlyRevenue > 0 ? 100 : 0);

    res.json({
      stats: {
        activeUsers: activeUsersCount,
        activeSubscriptions: activeSubscriptionsCount,
        monthlyRevenue: monthlyRevenue,
        totalProducts: totalProductsCount,
        totalRevenue: totalRevenue
      },
      platformActivity: {
        newSignups: newSignups,
        signupGrowth: signupGrowth,
        newOrders: newSubscriptions,
        orderGrowth: subscriptionGrowth,
        mrrGrowth: mrrGrowth
      },
      topProducts: topProductsWithDetails,
      recentActivity: recentActivity
    });

  } catch (error) {
    console.error('Error fetching admin dashboard overview:', error);
    res.status(500).json({
      error: 'Failed to fetch admin dashboard overview data.'
    });
  }
};

/**
 * Get user balance history for charts
 * Endpoint: GET /api/dashboard/balance-history
 */
exports.getBalanceHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '7d' } = req.query; // 7d, 30d, 90d

    // Calculate date range
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    let startDate = new Date();
    
    switch(period) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      default:
        startDate.setDate(now.getDate() - 7);
    }

    startDate.setHours(0, 0, 0, 0);

    const userObjectId = new mongoose.Types.ObjectId(userId);

    // Collect completed payments within the requested period
    const periodPayments = await Payment.aggregate([
      { $match: { userId: userObjectId, status: 'completed' } },
      {
        $addFields: {
          eventDate: { $ifNull: ['$completedAt', '$createdAt'] },
          amt: { $ifNull: ['$sourceAmount', '$amount'] }
        }
      },
      { $match: { eventDate: { $gte: startDate, $lte: now } } },
      { $project: { type: 1, eventDate: 1, amt: 1 } },
      { $sort: { eventDate: -1, _id: -1 } }
    ]);

    const user = await User.findById(userObjectId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let currentBalance = await user.calculateBalance();
    if (!currentBalance && typeof user.balanceUSD === 'number') {
      currentBalance = user.balanceUSD;
    }
    currentBalance = Math.round((currentBalance || 0) * 100) / 100;

    const toCents = (value = 0) => Math.round(Number(value || 0) * 100);

    const getDeltaCents = (payment) => {
      const amountCents = toCents(payment.amt);
      if (!amountCents) return 0;
      if (['payment', 'refund', 'gift'].includes(payment.type)) {
        return amountCents;
      }
      if (payment.type === 'subscription') {
        return -amountCents;
      }
      return 0;
    };

    const dailyNetChangeCents = {};
    periodPayments.forEach((payment) => {
      if (!payment.eventDate) return;
      const deltaCents = getDeltaCents(payment);
      if (!deltaCents) return;

      const dateKey = new Date(payment.eventDate).toISOString().split('T')[0];
      dailyNetChangeCents[dateKey] = (dailyNetChangeCents[dateKey] || 0) + deltaCents;
    });

    // Build history by walking backwards from today using current balance
    const history = [];
    const cursorDate = new Date(now);
    cursorDate.setHours(0, 0, 0, 0);
    const startCursor = new Date(startDate);
    startCursor.setHours(0, 0, 0, 0);

    let runningBalanceCents = toCents(currentBalance);
    runningBalanceCents = Math.max(0, runningBalanceCents);

    while (cursorDate >= startCursor) {
      const dateKey = cursorDate.toISOString().split('T')[0];

      history.unshift({
        date: dateKey,
        balance: Math.max(0, parseFloat((runningBalanceCents / 100).toFixed(2)))
      });

      const dailyDelta = dailyNetChangeCents[dateKey] || 0;
      runningBalanceCents = Math.max(0, runningBalanceCents - dailyDelta);

      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    const responseBalance = Math.max(0, parseFloat((toCents(currentBalance) / 100).toFixed(2)));
    if (history.length > 0) {
      history[history.length - 1].balance = responseBalance;
    }

    res.json({
      period,
      history,
      currentBalance: responseBalance
    });

  } catch (error) {
    console.error('Error fetching balance history:', error);
    res.status(500).json({
      error: 'Failed to fetch balance history.'
    });
  }
};

/**
 * Get admin activity for a specific admin (owner only)
 * Endpoint: GET /api/dashboard/admin-activity/:adminId
 */
exports.getAdminActivityById = async (req, res) => {
  try {
    const requestingUser = req.user;
    const { adminId } = req.params;
    const { page = 1, limit = 20, action, targetType } = req.query;
    
    // Only owner can view other admins' activity
    const isOwner = requestingUser.roles?.includes('owner');
    const isSelf = requestingUser._id.toString() === adminId;
    
    if (!isOwner && !isSelf) {
      return res.status(403).json({
        error: 'You do not have permission to view this admin\'s activity'
      });
    }
    
    // Verify the target admin exists
    const targetAdmin = await User.findById(adminId).select('displayName email roles adminActive profilePicture selectedIcon selectedIconUrl createdAt lastLogin');
    if (!targetAdmin) {
      return res.status(404).json({ error: 'Admin not found' });
    }
    
    // Build query
    const query = { adminId };
    if (action) query.action = action;
    if (targetType) query.targetType = targetType;
    
    // Get total count
    const totalCount = await AdminActivity.countDocuments(query);
    
    // Get paginated activities
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const activities = await AdminActivity.find(query)
      .populate('adminId', 'email displayName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();
    
    // Format activities
    const formattedActivities = activities.map(activity => ({
      id: activity._id,
      time: getTimeAgo(activity.createdAt),
      createdAt: activity.createdAt,
      action: activity.action,
      description: activity.description,
      actor: activity.adminId?.displayName || activity.adminId?.email || 'Unknown Admin',
      status: getStatusFromAction(activity.action),
      targetType: activity.targetType,
      targetId: activity.targetId,
      targetName: activity.targetName,
      metadata: activity.metadata
    }));
    
    // Calculate activity stats
    const activityStats = await AdminActivity.aggregate([
      { $match: { adminId: new mongoose.Types.ObjectId(adminId) } },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get activity by target type
    const activityByType = await AdminActivity.aggregate([
      { $match: { adminId: new mongoose.Types.ObjectId(adminId) } },
      {
        $group: {
          _id: '$targetType',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get recent activity count (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentActivityCount = await AdminActivity.countDocuments({
      adminId,
      createdAt: { $gte: sevenDaysAgo }
    });
    
    // Get ticket response stats
    const ticketStats = await AdminActivity.aggregate([
      { 
        $match: { 
          adminId: new mongoose.Types.ObjectId(adminId),
          action: { $in: ['ticket_message_sent', 'ticket_created', 'ticket_closed'] }
        } 
      },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      admin: {
        id: targetAdmin._id,
        displayName: targetAdmin.displayName,
        email: targetAdmin.email,
        roles: targetAdmin.roles,
        adminActive: targetAdmin.adminActive,
        profilePicture: targetAdmin.profilePicture,
        selectedIcon: targetAdmin.selectedIcon,
        selectedIconUrl: targetAdmin.selectedIconUrl,
        createdAt: targetAdmin.createdAt,
        lastLogin: targetAdmin.lastLogin
      },
      activities: formattedActivities,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit)
      },
      stats: {
        totalActivities: totalCount,
        recentActivities: recentActivityCount,
        byAction: activityStats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        byTargetType: activityByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        ticketStats: ticketStats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });
    
  } catch (error) {
    console.error('Error fetching admin activity:', error);
    res.status(500).json({
      error: 'Failed to fetch admin activity'
    });
  }
};

// Helper function to get time ago string
function getTimeAgo(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

// Helper function to get status from action type
function getStatusFromAction(action) {
  const actionStatusMap = {
    'ticket_created': 'info',
    'ticket_closed': 'success',
    'ticket_deleted': 'warning',
    'ticket_message_sent': 'info',
    'user_created': 'success',
    'user_updated': 'info',
    'user_deleted': 'warning',
    'user_role_changed': 'info',
    'user_status_changed': 'info',
    'admin_promoted': 'success',
    'admin_demoted': 'warning',
    'admin_activated': 'success',
    'admin_deactivated': 'warning',
    'product_created': 'success',
    'product_updated': 'info',
    'product_deleted': 'warning',
    'subscription_created': 'success',
    'subscription_cancelled': 'warning',
    'subscription_modified': 'info',
    'payment_refunded': 'warning',
    'payment_adjusted': 'info',
    'settings_updated': 'info',
    'system_maintenance': 'warning'
  };
  
  return actionStatusMap[action] || 'info';
}
