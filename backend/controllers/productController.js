const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const ProductSubscription = require('../models/ProductSubscription');
const UsageTracking = require('../models/UsageTracking');

// Get all products (with filtering and pagination)
const getProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      productType,
      category,
      search,
      isPublic,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (status) filter.status = status;
    if (productType) filter.productType = productType;
    if (category) filter.category = new RegExp(category, 'i');
    if (isPublic !== undefined) filter.isPublic = isPublic === 'true';
    
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { username: new RegExp(search, 'i') },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;
    
    const products = await Product.find(filter)
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const productIds = products.map((product) => product._id);

    let statsByProductId = {};
    if (productIds.length > 0) {
      const subscriptionStats = await ProductSubscription.aggregate([
        {
          $match: {
            productId: { $in: productIds },
            status: 'active',
            userId: { $ne: null }
          }
        },
        {
          $group: {
            _id: '$productId',
            uniqueUserIds: { $addToSet: '$userId' },
            totalRevenue: { $sum: '$billing.amount' }
          }
        },
        {
          $project: {
            _id: 1,
            totalSubscriptions: { $size: '$uniqueUserIds' },
            activeSubscriptions: { $size: '$uniqueUserIds' },
            totalRevenue: 1
          }
        }
      ]);

      statsByProductId = subscriptionStats.reduce((acc, stat) => {
        acc[stat._id.toString()] = {
          totalSubscriptions: stat.totalSubscriptions || 0,
          activeSubscriptions: stat.activeSubscriptions || 0,
          totalRevenue: stat.totalRevenue || 0
        };
        return acc;
      }, {});
    }

    const enhancedProducts = products.map((product) => {
      const stats = statsByProductId[product._id.toString()] || {
        totalSubscriptions: 0,
        activeSubscriptions: 0,
        totalRevenue: 0
      };
      const existingAnalytics = product.analytics || {};

      return {
        ...product,
        analytics: {
          ...existingAnalytics,
          totalSubscriptions: stats.totalSubscriptions,
          activeSubscriptions: stats.activeSubscriptions,
          totalRevenue: Math.max(0, Math.round((stats.totalRevenue ?? existingAnalytics.totalRevenue ?? 0) * 100) / 100),
          lastUsageUpdate: existingAnalytics.lastUsageUpdate || new Date()
        }
      };
    });

    const total = await Product.countDocuments(filter);

    res.json({
      products: enhancedProducts,
      pagination: {
        currentPage: parseInt(page),
        itemsPerPage: parseInt(limit),
        totalItems: total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Get single product by ID or username
const getProduct = async (req, res) => {
  try {
    const { identifier } = req.params;
    
    let product;
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      // MongoDB ObjectId
      product = await Product.findById(identifier)
        .populate('createdBy', 'email displayName')
        .populate('updatedBy', 'email displayName');
    } else {
      // Username
      product = await Product.findByUsername(identifier)
        .populate('createdBy', 'email displayName')
        .populate('updatedBy', 'email displayName');
    }

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

// Create new product
const createProduct = async (req, res) => {
  try {
    const productData = {
      ...req.body,
      createdBy: req.user.id,
      updatedBy: req.user.id
    };

    // Validate username uniqueness
    const existingProduct = await Product.findByUsername(productData.username);
    if (existingProduct) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const product = new Product(productData);
    await product.save();

    const populatedProduct = await Product.findById(product._id)
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.status(201).json(populatedProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    res.status(500).json({ error: 'Failed to create product' });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = {
      ...req.body,
      updatedBy: req.user.id
    };

    // If username is being updated, check uniqueness
    if (updateData.username) {
      const existingProduct = await Product.findOne({
        username: updateData.username,
        _id: { $ne: id }
      });
      
      if (existingProduct) {
        return res.status(400).json({ error: 'Username already exists' });
      }
    }

    const product = await Product.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'email displayName')
     .populate('updatedBy', 'email displayName');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    res.status(500).json({ error: 'Failed to update product' });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if product has active subscriptions
    const activeSubscriptions = await ProductSubscription.countDocuments({
      productId: id,
      status: { $in: ['active', 'trial'] }
    });

    if (activeSubscriptions > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete product with active subscriptions',
        activeSubscriptions 
      });
    }

    const product = await Product.findByIdAndDelete(id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Also delete associated plans
    await ProductPlan.deleteMany({ productId: id });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
};

// Get product analytics
const getProductAnalytics = async (req, res) => {
  try {
    const { id } = req.params;
    const { timeRange = '30d' } = req.query;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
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

    // Get subscription analytics
    const subscriptionStats = await ProductSubscription.aggregate([
      { $match: { productId: product._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$billing.amount' }
        }
      }
    ]);

    // Get usage analytics
    const usageStats = await UsageTracking.aggregate([
      {
        $match: {
          productId: product._id,
          timestamp: { $gte: startDate }
        }
      },
      { $unwind: '$metrics' },
      {
        $group: {
          _id: '$metrics.name',
          totalUsage: { $sum: '$metrics.value' },
          events: { $sum: 1 }
        }
      }
    ]);

    // Get subscription growth over time
    const subscriptionGrowth = await ProductSubscription.aggregate([
      {
        $match: {
          productId: product._id,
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

    res.json({
      product: {
        id: product._id,
        name: product.name,
        username: product.username
      },
      timeRange,
      subscriptionStats,
      usageStats,
      subscriptionGrowth,
      summary: {
        totalSubscriptions: product.analytics.totalSubscriptions,
        activeSubscriptions: product.analytics.activeSubscriptions,
        totalRevenue: product.analytics.totalRevenue,
        lastUpdated: product.analytics.lastUsageUpdate
      }
    });
  } catch (error) {
    console.error('Error fetching product analytics:', error);
    res.status(500).json({ error: 'Failed to fetch product analytics' });
  }
};

// Duplicate product
const duplicateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { newUsername, newName } = req.body;

    if (!newUsername || !newName) {
      return res.status(400).json({ error: 'New username and name are required' });
    }

    // Check if new username is available
    const existingProduct = await Product.findByUsername(newUsername);
    if (existingProduct) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const originalProduct = await Product.findById(id);
    if (!originalProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Create duplicate product
    const duplicateData = originalProduct.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    delete duplicateData.analytics;

    duplicateData.name = newName;
    duplicateData.username = newUsername;
    duplicateData.status = 'draft';
    duplicateData.createdBy = req.user.id;
    duplicateData.updatedBy = req.user.id;

    const duplicateProduct = new Product(duplicateData);
    await duplicateProduct.save();

    // Duplicate associated plans
    const originalPlans = await ProductPlan.find({ productId: id });
    for (const plan of originalPlans) {
      const planData = plan.toObject();
      delete planData._id;
      delete planData.createdAt;
      delete planData.updatedAt;
      delete planData.analytics;

      planData.productId = duplicateProduct._id;
      planData.planId = `${planData.planId}_copy`;
      planData.createdBy = req.user.id;
      planData.updatedBy = req.user.id;

      const duplicatePlan = new ProductPlan(planData);
      await duplicatePlan.save();
    }

    const populatedProduct = await Product.findById(duplicateProduct._id)
      .populate('createdBy', 'email displayName')
      .populate('updatedBy', 'email displayName');

    res.status(201).json(populatedProduct);
  } catch (error) {
    console.error('Error duplicating product:', error);
    res.status(500).json({ error: 'Failed to duplicate product' });
  }
};

// Get subscription users for a product
const getProductSubscriptionUsers = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const subscriptions = await ProductSubscription.find({
      productId: id,
      status: 'active'
    })
      .populate('userId', 'email displayName')
      .select('userId status createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    // Remove duplicate users (keep only the most recent subscription per user)
    const seenUserIds = new Set();
    const users = subscriptions
      .map((sub) => ({
        _id: sub.userId?._id,
        email: sub.userId?.email,
        displayName: sub.userId?.displayName,
        status: sub.status,
        subscribedAt: sub.createdAt
      }))
      .filter((user) => {
        if (!user._id || seenUserIds.has(user._id.toString())) {
          return false;
        }
        seenUserIds.add(user._id.toString());
        return true;
      });

    res.json({ users });
  } catch (error) {
    console.error('Error fetching product subscription users:', error);
    res.status(500).json({ error: 'Failed to fetch subscription users' });
  }
};

// Export product for showcase page
const exportProductForShowcase = async (req, res) => {
  try {
    const { identifier } = req.params;
    
    // Find product by username or ID
    let product;
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(identifier).lean();
    } else {
      product = await Product.findOne({ username: identifier }).lean();
    }
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Fetch plans for this product
    const plans = await ProductPlan.find({ 
      productId: product._id,
      status: 'active'
    }).sort({ order: 1 }).lean();
    
    // Format the export data for showcase
    const exportData = {
      username: product.username,
      name: product.name,
      description: product.description,
      icon: product.icon || null,
      productType: product.productType,
      createdAt: product.createdAt,
      tags: product.tags || [],
      plans: plans.map(plan => ({
        name: plan.name,
        identifier: plan.identifier,
        description: plan.description || '',
        price: plan.price,
        billingCycle: plan.billingCycle,
        features: plan.features || []
      }))
    };
    
    res.json(exportData);
  } catch (error) {
    console.error('Error exporting product for showcase:', error);
    res.status(500).json({ error: 'Failed to export product' });
  }
};

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductAnalytics,
  duplicateProduct,
  getProductSubscriptionUsers,
  exportProductForShowcase
};
