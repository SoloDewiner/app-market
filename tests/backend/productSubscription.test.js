const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const ProductSubscription = require('../models/ProductSubscription');
const UsageTracking = require('../models/UsageTracking');

describe('Product Subscription Management API', () => {
  let ownerToken, adminToken, userToken;
  let ownerId, adminId, userId;
  let testProduct, testPlan, testSubscription;

  beforeAll(async () => {
    // Clean up existing test data
    await User.deleteMany({ email: { $regex: /subtest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Sub Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Sub Test Plan/ } });
    await ProductSubscription.deleteMany({});
    await UsageTracking.deleteMany({});

    // Create test users
    const owner = new User({
      username: 'subtestowner',
      email: 'subtestowner@example.com',
      password: 'password123',
      role: 'owner',
      isActive: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      username: 'subtestadmin',
      email: 'subtestadmin@example.com',
      password: 'password123',
      role: 'admin',
      isActive: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      username: 'subtestuser',
      email: 'subtestuser@example.com',
      password: 'password123',
      role: 'user',
      isActive: true
    });
    await user.save();
    userId = user._id;

    // Get auth tokens
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'subtestowner@example.com', password: 'password123' });
    ownerToken = ownerLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'subtestadmin@example.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'subtestuser@example.com', password: 'password123' });
    userToken = userLogin.body.token;

    // Create test product
    const product = new Product({
      name: 'Sub Test Product',
      productId: 'sub-test-product',
      type: 'application',
      createdBy: ownerId
    });
    testProduct = await product.save();

    // Create test plan
    const plan = new ProductPlan({
      name: 'Sub Test Plan',
      planId: 'sub-test-plan',
      productId: testProduct._id,
      pricing: {
        amount: 19.99,
        currency: 'USD',
        billingCycle: 'monthly',
        trialEnabled: true,
        trialDays: 7
      },
      usageLimits: [
        { type: 'api_calls', value: 1000, unit: 'requests', period: 'monthly' }
      ]
    });
    testPlan = await plan.save();
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: { $regex: /subtest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Sub Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Sub Test Plan/ } });
    await ProductSubscription.deleteMany({});
    await UsageTracking.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/products/subscriptions', () => {
    it('should create a new subscription as admin', async () => {
      const subscriptionData = {
        userId: userId,
        productId: testProduct._id,
        planId: testPlan._id,
        billingInfo: {
          paymentMethod: 'credit_card',
          billingAddress: {
            street: '123 Test St',
            city: 'Test City',
            state: 'TS',
            zipCode: '12345',
            country: 'US'
          }
        },
        integrationData: {
          webhookUrl: 'https://example.com/webhook',
          apiKeys: { production: 'prod_key_123' }
        }
      };

      const response = await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(subscriptionData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body.userId.toString()).toBe(userId.toString());
      expect(response.body.productId.toString()).toBe(testProduct._id.toString());
      expect(response.body.planId.toString()).toBe(testPlan._id.toString());
      expect(response.body.status).toBe('trial'); // Should start with trial
      expect(response.body.billingInfo.paymentMethod).toBe('credit_card');
      expect(response.body).toHaveProperty('accessToken');
      
      testSubscription = response.body;
    });

    it('should create subscription as owner', async () => {
      const subscriptionData = {
        userId: adminId,
        productId: testProduct._id,
        planId: testPlan._id
      };

      const response = await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(subscriptionData)
        .expect(201);

      expect(response.body.userId.toString()).toBe(adminId.toString());
    });

    it('should not allow regular user to create subscription', async () => {
      const subscriptionData = {
        userId: userId,
        productId: testProduct._id,
        planId: testPlan._id
      };

      await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${userToken}`)
        .send(subscriptionData)
        .expect(403);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const subscriptionData = {
        userId: userId,
        productId: fakeId,
        planId: testPlan._id
      };

      await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(subscriptionData)
        .expect(404);
    });

    it('should return 404 for non-existent plan', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const subscriptionData = {
        userId: userId,
        productId: testProduct._id,
        planId: fakeId
      };

      await request(app)
        .post('/api/products/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(subscriptionData)
        .expect(404);
    });
  });

  describe('GET /api/products/subscriptions', () => {
    it('should get all subscriptions as admin', async () => {
      const response = await request(app)
        .get('/api/products/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should get subscriptions as owner', async () => {
      const response = await request(app)
        .get('/api/products/subscriptions')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should not allow regular user to get all subscriptions', async () => {
      await request(app)
        .get('/api/products/subscriptions')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should support status filter', async () => {
      const response = await request(app)
        .get('/api/products/subscriptions?status=trial')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      response.body.forEach(subscription => {
        expect(subscription.status).toBe('trial');
      });
    });

    it('should support product filter', async () => {
      const response = await request(app)
        .get(`/api/products/subscriptions?productId=${testProduct._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      response.body.forEach(subscription => {
        expect(subscription.productId.toString()).toBe(testProduct._id.toString());
      });
    });
  });

  describe('GET /api/products/subscriptions/:id', () => {
    it('should get specific subscription by ID', async () => {
      const response = await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body._id).toBe(testSubscription._id);
      expect(response.body.userId.toString()).toBe(userId.toString());
    });

    it('should return 404 for non-existent subscription', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .get(`/api/products/subscriptions/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should not allow regular user to get subscription details', async () => {
      await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('PUT /api/products/subscriptions/:id', () => {
    it('should update subscription as admin', async () => {
      const updateData = {
        status: 'active',
        billingInfo: {
          paymentMethod: 'paypal',
          billingAddress: {
            street: '456 Updated St',
            city: 'Updated City',
            state: 'UP',
            zipCode: '54321',
            country: 'US'
          }
        }
      };

      const response = await request(app)
        .put(`/api/products/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.status).toBe(updateData.status);
      expect(response.body.billingInfo.paymentMethod).toBe(updateData.billingInfo.paymentMethod);
      expect(response.body.billingInfo.billingAddress.street).toBe(updateData.billingInfo.billingAddress.street);
    });

    it('should update subscription as owner', async () => {
      const updateData = {
        integrationData: {
          webhookUrl: 'https://updated.example.com/webhook',
          apiKeys: { production: 'updated_prod_key_456' }
        }
      };

      const response = await request(app)
        .put(`/api/products/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.integrationData.webhookUrl).toBe(updateData.integrationData.webhookUrl);
    });

    it('should not allow regular user to update subscription', async () => {
      await request(app)
        .put(`/api/products/subscriptions/${testSubscription._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'cancelled' })
        .expect(403);
    });

    it('should return 404 for non-existent subscription', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .put(`/api/products/subscriptions/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'active' })
        .expect(404);
    });
  });

  describe('POST /api/products/subscriptions/:id/cancel', () => {
    let subscriptionToCancel;

    beforeEach(async () => {
      // Create a subscription specifically for cancellation tests
      const subscription = new ProductSubscription({
        userId: userId,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      });
      subscriptionToCancel = await subscription.save();
    });

    it('should cancel subscription as admin', async () => {
      const cancelData = {
        reason: 'Customer request',
        cancelAtPeriodEnd: true
      };

      const response = await request(app)
        .post(`/api/products/subscriptions/${subscriptionToCancel._id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(cancelData)
        .expect(200);

      expect(response.body.status).toBe('cancelled');
      expect(response.body.cancellation.reason).toBe(cancelData.reason);
      expect(response.body.cancellation.cancelAtPeriodEnd).toBe(true);
      expect(response.body.cancellation.cancelledAt).toBeDefined();
    });

    it('should cancel subscription immediately when cancelAtPeriodEnd is false', async () => {
      const subscription = new ProductSubscription({
        userId: adminId,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active'
      });
      const savedSubscription = await subscription.save();

      const cancelData = {
        reason: 'Immediate cancellation',
        cancelAtPeriodEnd: false
      };

      const response = await request(app)
        .post(`/api/products/subscriptions/${savedSubscription._id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(cancelData)
        .expect(200);

      expect(response.body.status).toBe('cancelled');
      expect(response.body.cancellation.cancelAtPeriodEnd).toBe(false);
    });

    it('should not allow regular user to cancel subscription', async () => {
      await request(app)
        .post(`/api/products/subscriptions/${subscriptionToCancel._id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'User attempt' })
        .expect(403);
    });
  });

  describe('POST /api/products/subscriptions/:id/change-plan', () => {
    let anotherPlan;

    beforeAll(async () => {
      // Create another plan for plan change tests
      const plan = new ProductPlan({
        name: 'Premium Plan',
        planId: 'premium-plan',
        productId: testProduct._id,
        pricing: {
          amount: 39.99,
          currency: 'USD',
          billingCycle: 'monthly'
        }
      });
      anotherPlan = await plan.save();
    });

    afterAll(async () => {
      await ProductPlan.findByIdAndDelete(anotherPlan._id);
    });

    it('should change subscription plan as admin', async () => {
      const changePlanData = {
        newPlanId: anotherPlan._id,
        prorationBehavior: 'immediate'
      };

      const response = await request(app)
        .post(`/api/products/subscriptions/${testSubscription._id}/change-plan`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(changePlanData)
        .expect(200);

      expect(response.body.planId.toString()).toBe(anotherPlan._id.toString());
      expect(response.body.planHistory).toHaveLength(1);
      expect(response.body.planHistory[0].oldPlanId.toString()).toBe(testPlan._id.toString());
      expect(response.body.planHistory[0].newPlanId.toString()).toBe(anotherPlan._id.toString());
    });

    it('should not allow regular user to change plan', async () => {
      await request(app)
        .post(`/api/products/subscriptions/${testSubscription._id}/change-plan`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ newPlanId: testPlan._id })
        .expect(403);
    });

    it('should return 404 for non-existent new plan', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .post(`/api/products/subscriptions/${testSubscription._id}/change-plan`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ newPlanId: fakeId })
        .expect(404);
    });
  });

  describe('POST /api/products/subscriptions/:id/renew', () => {
    let expiredSubscription;

    beforeEach(async () => {
      // Create an expired subscription for renewal tests
      const subscription = new ProductSubscription({
        userId: userId,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'expired',
        currentPeriodStart: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
        currentPeriodEnd: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
      });
      expiredSubscription = await subscription.save();
    });

    it('should renew subscription as admin', async () => {
      const renewData = {
        renewalPeriod: 'monthly'
      };

      const response = await request(app)
        .post(`/api/products/subscriptions/${expiredSubscription._id}/renew`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(renewData)
        .expect(200);

      expect(response.body.status).toBe('active');
      expect(new Date(response.body.currentPeriodEnd)).toBeInstanceOf(Date);
      expect(response.body.renewalHistory).toHaveLength(1);
    });

    it('should not allow regular user to renew subscription', async () => {
      await request(app)
        .post(`/api/products/subscriptions/${expiredSubscription._id}/renew`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ renewalPeriod: 'monthly' })
        .expect(403);
    });
  });

  describe('POST /api/products/subscriptions/:id/track-usage', () => {
    it('should track usage for subscription as admin', async () => {
      const usageData = {
        eventType: 'api_call',
        quantity: 10,
        metadata: {
          endpoint: '/api/test',
          method: 'GET',
          responseTime: 150
        }
      };

      const response = await request(app)
        .post(`/api/products/subscriptions/${testSubscription._id}/track-usage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(usageData)
        .expect(200);

      expect(response.body.message).toBe('Usage tracked successfully');
      expect(response.body.usageId).toBeDefined();

      // Verify usage was recorded
      const usage = await UsageTracking.findById(response.body.usageId);
      expect(usage).toBeTruthy();
      expect(usage.eventType).toBe(usageData.eventType);
      expect(usage.quantity).toBe(usageData.quantity);
    });

    it('should not allow regular user to track usage', async () => {
      await request(app)
        .post(`/api/products/subscriptions/${testSubscription._id}/track-usage`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventType: 'api_call', quantity: 5 })
        .expect(403);
    });
  });

  describe('GET /api/products/subscriptions/:id/usage', () => {
    it('should get usage summary for subscription as admin', async () => {
      const response = await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}/usage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('currentPeriod');
      expect(response.body).toHaveProperty('totalUsage');
      expect(response.body).toHaveProperty('usageByType');
      expect(response.body).toHaveProperty('remainingLimits');
    });

    it('should support date range filters', async () => {
      const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days ago
      const endDate = new Date().toISOString();

      const response = await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}/usage?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('dateRange');
      expect(response.body.dateRange.start).toBe(startDate);
      expect(response.body.dateRange.end).toBe(endDate);
    });

    it('should not allow regular user to get usage', async () => {
      await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}/usage`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('GET /api/products/subscriptions/:id/analytics', () => {
    it('should get subscription analytics as admin', async () => {
      const response = await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}/analytics`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('usageStats');
      expect(response.body).toHaveProperty('billingHistory');
      expect(response.body).toHaveProperty('planChanges');
    });

    it('should not allow regular user to get analytics', async () => {
      await request(app)
        .get(`/api/products/subscriptions/${testSubscription._id}/analytics`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('DELETE /api/products/subscriptions/:id', () => {
    let subscriptionToDelete;

    beforeEach(async () => {
      // Create a subscription specifically for deletion tests
      const subscription = new ProductSubscription({
        userId: userId,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'cancelled'
      });
      subscriptionToDelete = await subscription.save();
    });

    it('should delete subscription as admin', async () => {
      await request(app)
        .delete(`/api/products/subscriptions/${subscriptionToDelete._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Verify subscription is deleted
      const deletedSubscription = await ProductSubscription.findById(subscriptionToDelete._id);
      expect(deletedSubscription).toBeNull();
    });

    it('should delete subscription as owner', async () => {
      const subscription = new ProductSubscription({
        userId: adminId,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'cancelled'
      });
      const savedSubscription = await subscription.save();

      await request(app)
        .delete(`/api/products/subscriptions/${savedSubscription._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
    });

    it('should not allow regular user to delete subscription', async () => {
      await request(app)
        .delete(`/api/products/subscriptions/${subscriptionToDelete._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 404 for non-existent subscription', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .delete(`/api/products/subscriptions/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
