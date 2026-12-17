const Report = require('../models/Report');
const User = require('../models/User');
const ProductSubscription = require('../models/ProductSubscription');
const Payment = require('../models/Payment');
const Product = require('../models/Product');

// Get all reports
exports.getReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, type, status } = req.query;
    
    const query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    
    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('generatedBy', 'email displayName');
    
    const total = await Report.countDocuments(query);
    
    res.json({
      reports,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
};

// Get single report
exports.getReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    
    const report = await Report.findOne({ reportId })
      .populate('generatedBy', 'email displayName');
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    res.json(report);
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
};

// Generate revenue report
exports.generateRevenueReport = async (req, res) => {
  try {
    const { startDate, endDate, periodLabel } = req.body;
    const userId = req.user._id || req.user.userId;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Create report record
    const report = new Report({
      name: 'Revenue Summary',
      description: 'Detailed breakdown of revenue, subscriptions, and growth metrics',
      type: 'revenue',
      period: {
        start,
        end,
        label: periodLabel || `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
      },
      generatedBy: userId,
      status: 'generating'
    });
    
    await report.save();
    
    // Generate report data asynchronously
    generateRevenueData(report._id, start, end);
    
    res.json({
      message: 'Report generation started',
      reportId: report.reportId
    });
  } catch (error) {
    console.error('Error generating revenue report:', error);
    res.status(500).json({ error: 'Failed to generate revenue report' });
  }
};

// Generate user growth report
exports.generateUserReport = async (req, res) => {
  try {
    const { startDate, endDate, periodLabel } = req.body;
    const userId = req.user._id || req.user.userId;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const report = new Report({
      name: 'User Growth & Retention',
      description: 'Insights into user acquisition, activation funnels, and retention cohorts',
      type: 'users',
      period: {
        start,
        end,
        label: periodLabel || `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
      },
      generatedBy: userId,
      status: 'generating'
    });
    
    await report.save();
    
    generateUserData(report._id, start, end);
    
    res.json({
      message: 'Report generation started',
      reportId: report.reportId
    });
  } catch (error) {
    console.error('Error generating user report:', error);
    res.status(500).json({ error: 'Failed to generate user report' });
  }
};

// Generate product performance report
exports.generateProductReport = async (req, res) => {
  try {
    const { startDate, endDate, periodLabel } = req.body;
    const userId = req.user._id || req.user.userId;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const report = new Report({
      name: 'Product Performance',
      description: 'Performance metrics across products including activation, engagement, and churn rates',
      type: 'products',
      period: {
        start,
        end,
        label: periodLabel || `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
      },
      generatedBy: userId,
      status: 'generating'
    });
    
    await report.save();
    
    generateProductData(report._id, start, end);
    
    res.json({
      message: 'Report generation started',
      reportId: report.reportId
    });
  } catch (error) {
    console.error('Error generating product report:', error);
    res.status(500).json({ error: 'Failed to generate product report' });
  }
};

// Delete report
exports.deleteReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    
    const report = await Report.findOneAndDelete({ reportId });
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
};

// Helper function to generate revenue data
async function generateRevenueData(reportId, startDate, endDate) {
  try {
    const report = await Report.findById(reportId);
    
    // Get subscriptions in period
    const subscriptions = await ProductSubscription.find({
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('planId', 'name pricing');
    
    // Get payments in period
    const payments = await Payment.find({
      createdAt: { $gte: startDate, $lte: endDate },
      status: 'completed'
    });
    
    // Calculate metrics
    const totalRevenue = payments.reduce((sum, p) => sum + (p.sourceAmount || 0), 0);
    const subscriptionRevenue = subscriptions.reduce((sum, s) => sum + (s.billing?.amount || 0), 0);
    const totalSubscriptions = subscriptions.length;
    const activeSubscriptions = subscriptions.filter(s => s.status === 'active').length;
    
    // Plan breakdown
    const planBreakdown = {};
    subscriptions.forEach(sub => {
      const planName = sub.planId?.name || 'Unknown';
      if (!planBreakdown[planName]) {
        planBreakdown[planName] = { count: 0, revenue: 0 };
      }
      planBreakdown[planName].count++;
      planBreakdown[planName].revenue += sub.billing?.amount || 0;
    });
    
    const reportData = {
      summary: {
        totalRevenue,
        subscriptionRevenue,
        totalSubscriptions,
        activeSubscriptions,
        averageRevenuePerSubscription: totalSubscriptions > 0 ? subscriptionRevenue / totalSubscriptions : 0
      },
      planBreakdown,
      dailyRevenue: calculateDailyRevenue(payments, startDate, endDate),
      topPaymentMethods: calculatePaymentMethods(payments)
    };
    
    await report.markCompleted(reportData, {
      format: 'json',
      size: JSON.stringify(reportData).length
    });
  } catch (error) {
    const report = await Report.findById(reportId);
    await report.markFailed(error);
  }
}

// Helper function to generate user data
async function generateUserData(reportId, startDate, endDate) {
  try {
    const report = await Report.findById(reportId);
    
    const users = await User.find({
      createdAt: { $gte: startDate, $lte: endDate }
    });
    
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.isActive).length;
    const usersWithLogin = users.filter(u => u.lastLogin).length;
    
    const reportData = {
      summary: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        usersWithLogin,
        activationRate: totalUsers > 0 ? (usersWithLogin / totalUsers) * 100 : 0
      },
      dailySignups: calculateDailySignups(users, startDate, endDate),
      roleDistribution: calculateRoleDistribution(users)
    };
    
    await report.markCompleted(reportData, {
      format: 'json',
      size: JSON.stringify(reportData).length
    });
  } catch (error) {
    const report = await Report.findById(reportId);
    await report.markFailed(error);
  }
}

// Helper function to generate product data
async function generateProductData(reportId, startDate, endDate) {
  try {
    const report = await Report.findById(reportId);
    
    const products = await Product.find({});
    const subscriptions = await ProductSubscription.find({
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('productId', 'name');
    
    const productMetrics = {};
    products.forEach(product => {
      const productSubs = subscriptions.filter(s => s.productId?._id?.toString() === product._id.toString());
      productMetrics[product.name] = {
        totalSubscriptions: productSubs.length,
        activeSubscriptions: productSubs.filter(s => s.status === 'active').length,
        revenue: productSubs.reduce((sum, s) => sum + (s.billing?.amount || 0), 0)
      };
    });
    
    const reportData = {
      summary: {
        totalProducts: products.length,
        activeProducts: products.filter(p => p.status === 'active').length
      },
      productMetrics
    };
    
    await report.markCompleted(reportData, {
      format: 'json',
      size: JSON.stringify(reportData).length
    });
  } catch (error) {
    const report = await Report.findById(reportId);
    await report.markFailed(error);
  }
}

// Helper functions
function calculateDailyRevenue(payments, startDate, endDate) {
  const daily = {};
  const current = new Date(startDate);
  
  while (current <= endDate) {
    const dateStr = current.toISOString().split('T')[0];
    daily[dateStr] = 0;
    current.setDate(current.getDate() + 1);
  }
  
  payments.forEach(payment => {
    const dateStr = new Date(payment.createdAt).toISOString().split('T')[0];
    if (daily[dateStr] !== undefined) {
      daily[dateStr] += payment.sourceAmount || 0;
    }
  });
  
  return daily;
}

function calculatePaymentMethods(payments) {
  const methods = {};
  payments.forEach(payment => {
    const method = payment.method || 'unknown';
    methods[method] = (methods[method] || 0) + 1;
  });
  return methods;
}

function calculateDailySignups(users, startDate, endDate) {
  const daily = {};
  const current = new Date(startDate);
  
  while (current <= endDate) {
    const dateStr = current.toISOString().split('T')[0];
    daily[dateStr] = 0;
    current.setDate(current.getDate() + 1);
  }
  
  users.forEach(user => {
    const dateStr = new Date(user.createdAt).toISOString().split('T')[0];
    if (daily[dateStr] !== undefined) {
      daily[dateStr]++;
    }
  });
  
  return daily;
}

function calculateRoleDistribution(users) {
  const roles = {};
  users.forEach(user => {
    user.roles.forEach(role => {
      roles[role] = (roles[role] || 0) + 1;
    });
  });
  return roles;
}
