const request = require('supertest');
const app = require('../app');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const ProductSubscription = require('../models/ProductSubscription');
const Payment = require('../models/Payment');
const jwt = require('jsonwebtoken');

describe('Subscription Endpoints', () => {
  let authToken;
  let testUser;
  let testProduct;
  let testPlan;
  let testSubscription;

  beforeAll(async () => {
    // Check if already connected, if not connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_TEST_URI || 'mongodb://localhost:27017/app_test', {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }
  });

  afterAll(async () => {
    // Clean up
    await User.deleteMany({});
    await Product.deleteMany({});
    await ProductPlan.deleteMany({});
    await ProductSubscription.deleteMany({});
    await Payment.deleteMany({});
    // Don't close connection as it might be used by other tests
  });

  beforeEach(async () => {
    // Clear collections
    await User.deleteMany({});
    await Product.deleteMany({});
    await ProductPlan.deleteMany({});
    await ProductSubscription.deleteMany({});
    await Payment.deleteMany({});

    // Create test user
    testUser = await User.create({
      email: 'test@example.com',
      passwordHash: 'hashedpassword',
      displayName: 'Test User'
    });

    // Create auth token
    authToken = jwt.sign(
      { userId: testUser._id, email: testUser.email },
      process.env.JWT_SECRET || 'fallback_secret'
    );

    // Create test product
    testProduct = await Product.create({
      name: 'Test Product',
      username: 'test-product',
      description: 'A test product',
      status: 'active',
      isPublic: true,
      productType: 'service',
      pricingModel: 'subscription',
      createdBy: testUser._id
    });

    // Create test plan
    testPlan = await ProductPlan.create({
      name: 'Basic Plan',
      planId: 'basic-plan',
      productId: testProduct._id,
      description: 'Basic subscription plan',
      pricing: {
        amount: 9.99,
        currency: 'USD',
        billingCycle: 'monthly',
        trialEnabled: false
      },
      status: 'active',
      isPublic: true,
      features: [
        { name: 'Feature 1', enabled: true },
        { name: 'Feature 2', enabled: true }
      ],
      createdBy: testUser._id
    });

    // Add balance to user via payment
    await Payment.create({
      userId: testUser._id,
      type: 'payment',
      status: 'completed',
      method: 'test',
      sourceAmount: 100,
      sourceCurrency: 'USD',
      description: 'Test balance',
      transactionId: `test-txn-${Date.now()}-${Math.random()}`,
      orderNumber: `test-order-${Date.now()}`,
      feeAmount: 0,
      feePercentage: 0,
      totalAmount: 100,
      expireAt: new Date(Date.now() + 86400000) // 24 hours from now
    });
  });

  describe('GET /api/subscriptions/list', () => {
    it('should return user subscriptions', async () => {
      // Create test subscription
      testSubscription = await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });

      const response = await request(app)
        .get('/api/subscriptions/list')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.subscriptions).toHaveLength(1);
      expect(response.body.subscriptions[0].status).toBe('active');
    });

    it('should filter subscriptions by status', async () => {
      // Create multiple subscriptions
      await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: { amount: 9.99, currency: 'USD', billingCycle: 'monthly' }
      });

      await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'cancelled',
        billing: { amount: 9.99, currency: 'USD', billingCycle: 'monthly' }
      });

      const response = await request(app)
        .get('/api/subscriptions/list?status=active')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.subscriptions).toHaveLength(1);
      expect(response.body.subscriptions[0].status).toBe('active');
    });

    it('should handle pagination', async () => {
      // Create multiple subscriptions
      for (let i = 0; i < 15; i++) {
        await ProductSubscription.create({
          userId: testUser._id,
          productId: testProduct._id,
          planId: testPlan._id,
          status: 'active',
          billing: { amount: 9.99, currency: 'USD', billingCycle: 'monthly' }
        });
      }

      const response = await request(app)
        .get('/api/subscriptions/list?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.subscriptions).toHaveLength(10);
      expect(response.body.pagination.totalItems).toBe(15);
      expect(response.body.pagination.totalPages).toBe(2);
    });
  });

  describe('GET /api/subscriptions/products', () => {
    it('should return available products', async () => {
      const response = await request(app)
        .get('/api/subscriptions/products')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].name).toBe('Test Product');
    });

    it('should search products by name', async () => {
      await Product.create({
        name: 'Another Product',
        username: 'another-product',
        description: 'Another test product',
        status: 'active',
        isPublic: true,
        createdBy: testUser._id
      });

      const response = await request(app)
        .get('/api/subscriptions/products?search=Another')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].name).toBe('Another Product');
    });

    it('should only return active and public products', async () => {
      await Product.create({
        name: 'Inactive Product',
        username: 'inactive-product',
        description: 'Inactive product',
        status: 'inactive',
        isPublic: true,
        createdBy: testUser._id
      });

      await Product.create({
        name: 'Private Product',
        username: 'private-product',
        description: 'Private product',
        status: 'active',
        isPublic: false,
        createdBy: testUser._id
      });

      const response = await request(app)
        .get('/api/subscriptions/products')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].name).toBe('Test Product');
    });
  });

  describe('GET /api/subscriptions/products/:productId/plans', () => {
    it('should return product plans', async () => {
      const response = await request(app)
        .get(`/api/subscriptions/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.plans).toHaveLength(1);
      expect(response.body.plans[0].name).toBe('Basic Plan');
      expect(response.body.product.name).toBe('Test Product');
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/subscriptions/products/${fakeId}/plans`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    it('should only return active and public plans', async () => {
      await ProductPlan.create({
        name: 'Inactive Plan',
        planId: 'inactive-plan',
        productId: testProduct._id,
        pricing: { amount: 19.99, currency: 'USD', billingCycle: 'monthly' },
        status: 'inactive',
        isPublic: true,
        createdBy: testUser._id
      });

      const response = await request(app)
        .get(`/api/subscriptions/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.plans).toHaveLength(1);
      expect(response.body.plans[0].name).toBe('Basic Plan');
    });
  });

  describe('POST /api/subscriptions/create', () => {
    it('should create a new subscription', async () => {
      const response = await request(app)
        .post('/api/subscriptions/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct._id,
          planId: testPlan._id
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.subscription).toBeDefined();
      expect(response.body.subscription.status).toBe('active');
      expect(response.body.subscription.billing.amount).toBe(9.99);

      // Verify subscription was created
      const subscription = await ProductSubscription.findById(response.body.subscription._id);
      expect(subscription).toBeDefined();

      // Verify balance was deducted
      const userBalance = await testUser.calculateBalance();
      expect(userBalance).toBe(90.01); // 100 - 9.99
    });

    it('should not create subscription with insufficient balance', async () => {
      // Create expensive plan
      const expensivePlan = await ProductPlan.create({
        name: 'Expensive Plan',
        planId: 'expensive-plan',
        productId: testProduct._id,
        pricing: { amount: 200, currency: 'USD', billingCycle: 'monthly' },
        status: 'active',
        isPublic: true,
        createdBy: testUser._id
      });

      const response = await request(app)
        .post('/api/subscriptions/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct._id,
          planId: expensivePlan._id
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Insufficient balance');
    });

    it('should not allow duplicate active subscriptions', async () => {
      // Create first subscription
      await request(app)
        .post('/api/subscriptions/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct._id,
          planId: testPlan._id
        })
        .expect(201);

      // Try to create duplicate
      const response = await request(app)
        .post('/api/subscriptions/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct._id,
          planId: testPlan._id
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already have an active subscription');
    });

    it('should handle trial subscriptions', async () => {
      const trialPlan = await ProductPlan.create({
        name: 'Trial Plan',
        planId: 'trial-plan',
        productId: testProduct._id,
        pricing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          trialEnabled: true,
          trialDays: 14
        },
        status: 'active',
        isPublic: true,
        createdBy: testUser._id
      });

      const response = await request(app)
        .post('/api/subscriptions/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct._id,
          planId: trialPlan._id
        })
        .expect(201);

      expect(response.body.subscription.status).toBe('trial');
      expect(response.body.subscription.trial.isTrialPeriod).toBe(true);
      expect(response.body.subscription.trial.trialDays).toBe(14);
    });
  });

  describe('POST /api/subscriptions/:subscriptionId/cancel', () => {
    beforeEach(async () => {
      testSubscription = await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      });
    });

    it('should cancel subscription at period end', async () => {
      const response = await request(app)
        .post(`/api/subscriptions/${testSubscription._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'No longer needed',
          cancelAtPeriodEnd: true
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('end of the billing period');

      const subscription = await ProductSubscription.findById(testSubscription._id);
      expect(subscription.status).toBe('active'); // Still active until period ends
      expect(subscription.cancellation.cancelAtPeriodEnd).toBe(true);
    });

    it('should cancel subscription immediately', async () => {
      const response = await request(app)
        .post(`/api/subscriptions/${testSubscription._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Cancel immediately',
          cancelAtPeriodEnd: false
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('cancelled immediately');

      const subscription = await ProductSubscription.findById(testSubscription._id);
      expect(subscription.status).toBe('cancelled');
    });

    it('should not cancel already cancelled subscription', async () => {
      testSubscription.status = 'cancelled';
      await testSubscription.save();

      const response = await request(app)
        .post(`/api/subscriptions/${testSubscription._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Try to cancel again'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already cancelled');
    });

    it('should not allow user to cancel another user\'s subscription', async () => {
      const otherUser = await User.create({
        email: 'other@example.com',
        passwordHash: 'hashedpassword',
        displayName: 'Other User'
      });

      const otherSubscription = await ProductSubscription.create({
        userId: otherUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });

      const response = await request(app)
        .post(`/api/subscriptions/${otherSubscription._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Unauthorized cancel'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/subscriptions/:subscriptionId', () => {
    beforeEach(async () => {
      testSubscription = await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });
    });

    it('should return subscription details', async () => {
      const response = await request(app)
        .get(`/api/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.subscription._id).toBe(testSubscription._id.toString());
      expect(response.body.subscription.productId).toBeDefined();
      expect(response.body.subscription.planId).toBeDefined();
    });

    it('should not return another user\'s subscription', async () => {
      const otherUser = await User.create({
        email: 'other@example.com',
        passwordHash: 'hashedpassword',
        displayName: 'Other User'
      });

      const otherSubscription = await ProductSubscription.create({
        userId: otherUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });

      const response = await request(app)
        .get(`/api/subscriptions/${otherSubscription._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/subscriptions/summary', () => {
    it('should return subscription summary statistics', async () => {
      // Create multiple subscriptions
      await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        billing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          nextBillingDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
        }
      });

      await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'cancelled',
        billing: {
          amount: 19.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });

      await ProductSubscription.create({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'trial',
        billing: {
          amount: 29.99,
          currency: 'USD',
          billingCycle: 'yearly'
        },
        trial: {
          isTrialPeriod: true,
          trialEndDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          trialDays: 14
        }
      });

      const response = await request(app)
        .get('/api/subscriptions/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.summary.total).toBe(3);
      expect(response.body.summary.active).toBe(1);
      expect(response.body.summary.trial).toBe(1);
      expect(response.body.summary.cancelled).toBe(1);
      expect(response.body.summary.monthlySpend).toBeGreaterThan(0);
      expect(response.body.summary.upcomingRenewals).toHaveLength(1);
      expect(response.body.summary.expiringTrials).toHaveLength(1);
    });
  });
});
