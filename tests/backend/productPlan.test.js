const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');

describe('Product Plan Management API', () => {
  let ownerToken, adminToken, userToken;
  let ownerId, adminId, userId;
  let testProduct, testPlan;

  beforeAll(async () => {
    // Clean up existing test data
    await User.deleteMany({ email: { $regex: /plantest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Plan Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Test Plan/ } });

    // Create test users
    const owner = new User({
      username: 'plantestowner',
      email: 'plantestowner@example.com',
      password: 'password123',
      role: 'owner',
      isActive: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      username: 'plantestadmin',
      email: 'plantestadmin@example.com',
      password: 'password123',
      role: 'admin',
      isActive: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      username: 'plantestuser',
      email: 'plantestuser@example.com',
      password: 'password123',
      role: 'user',
      isActive: true
    });
    await user.save();
    userId = user._id;

    // Get auth tokens
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'plantestowner@example.com', password: 'password123' });
    ownerToken = ownerLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'plantestadmin@example.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'plantestuser@example.com', password: 'password123' });
    userToken = userLogin.body.token;

    // Create test product
    const product = new Product({
      name: 'Plan Test Product',
      productId: 'plan-test-product',
      type: 'application',
      createdBy: ownerId
    });
    testProduct = await product.save();
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: { $regex: /plantest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Plan Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Test Plan/ } });
    await mongoose.connection.close();
  });

  describe('POST /api/products/:productId/plans', () => {
    it('should create a new plan as owner', async () => {
      const planData = {
        name: 'Test Plan Basic',
        planId: 'test-plan-basic',
        description: 'Basic plan for testing',
        pricing: {
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          trialEnabled: true,
          trialDays: 7
        },
        features: [
          { name: 'Feature 1', description: 'First feature', included: true },
          { name: 'Feature 2', description: 'Second feature', included: true }
        ],
        usageLimits: [
          { type: 'api_calls', value: 1000, unit: 'requests', period: 'monthly' },
          { type: 'storage', value: 5, unit: 'GB', period: 'total' }
        ],
        restrictions: [
          { type: 'concurrent_users', value: 1 }
        ],
        status: 'active',
        isPublic: true,
        isRecommended: false
      };

      const response = await request(app)
        .post(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(planData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body.name).toBe(planData.name);
      expect(response.body.planId).toBe(planData.planId);
      expect(response.body.productId.toString()).toBe(testProduct._id.toString());
      expect(response.body.pricing.amount).toBe(planData.pricing.amount);
      expect(response.body.features).toHaveLength(2);
      expect(response.body.usageLimits).toHaveLength(2);
      
      testPlan = response.body;
    });

    it('should create a plan as admin', async () => {
      const planData = {
        name: 'Test Plan Pro',
        planId: 'test-plan-pro',
        description: 'Pro plan for testing',
        pricing: {
          amount: 19.99,
          currency: 'USD',
          billingCycle: 'monthly'
        },
        status: 'active'
      };

      const response = await request(app)
        .post(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(planData)
        .expect(201);

      expect(response.body.name).toBe(planData.name);
    });

    it('should not allow regular user to create plan', async () => {
      const planData = {
        name: 'Test Plan User',
        planId: 'test-plan-user',
        pricing: { amount: 5.99, currency: 'USD', billingCycle: 'monthly' }
      };

      await request(app)
        .post(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(planData)
        .expect(403);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should prevent duplicate planId within same product', async () => {
      const planData = {
        name: 'Duplicate Plan',
        planId: 'test-plan-basic', // Same as first test
        pricing: { amount: 15.99, currency: 'USD', billingCycle: 'monthly' }
      };

      await request(app)
        .post(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(planData)
        .expect(400);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const planData = {
        name: 'Test Plan',
        planId: 'test-plan',
        pricing: { amount: 9.99, currency: 'USD', billingCycle: 'monthly' }
      };

      await request(app)
        .post(`/api/products/${fakeId}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(planData)
        .expect(404);
    });
  });

  describe('GET /api/products/:productId/plans', () => {
    it('should get all plans for a product as owner', async () => {
      const response = await request(app)
        .get(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      // Check if plans are sorted by displayOrder
      for (let i = 1; i < response.body.length; i++) {
        expect(response.body[i].displayOrder).toBeGreaterThanOrEqual(response.body[i-1].displayOrder);
      }
    });

    it('should get plans as admin', async () => {
      const response = await request(app)
        .get(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should not allow regular user to get plans', async () => {
      await request(app)
        .get(`/api/products/${testProduct._id}/plans`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return empty array for product with no plans', async () => {
      const emptyProduct = new Product({
        name: 'Empty Product',
        productId: 'empty-product',
        type: 'service',
        createdBy: ownerId
      });
      const savedProduct = await emptyProduct.save();

      const response = await request(app)
        .get(`/api/products/${savedProduct._id}/plans`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body).toHaveLength(0);
      
      // Clean up
      await Product.findByIdAndDelete(savedProduct._id);
    });
  });

  describe('GET /api/products/plans/:planId', () => {
    it('should get specific plan by ID', async () => {
      const response = await request(app)
        .get(`/api/products/plans/${testPlan._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body._id).toBe(testPlan._id);
      expect(response.body.name).toBe(testPlan.name);
      expect(response.body.pricing.amount).toBe(testPlan.pricing.amount);
    });

    it('should return 404 for non-existent plan', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .get(`/api/products/plans/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    });

    it('should not allow regular user to get plan details', async () => {
      await request(app)
        .get(`/api/products/plans/${testPlan._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('PUT /api/products/plans/:planId', () => {
    it('should update plan as owner', async () => {
      const updateData = {
        name: 'Updated Test Plan Basic',
        description: 'Updated description',
        pricing: {
          amount: 12.99,
          currency: 'USD',
          billingCycle: 'monthly',
          trialEnabled: false
        },
        isRecommended: true
      };

      const response = await request(app)
        .put(`/api/products/plans/${testPlan._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe(updateData.name);
      expect(response.body.description).toBe(updateData.description);
      expect(response.body.pricing.amount).toBe(updateData.pricing.amount);
      expect(response.body.pricing.trialEnabled).toBe(false);
      expect(response.body.isRecommended).toBe(true);
    });

    it('should update plan as admin', async () => {
      const updateData = {
        description: 'Admin updated description',
        status: 'inactive'
      };

      const response = await request(app)
        .put(`/api/products/plans/${testPlan._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.description).toBe(updateData.description);
      expect(response.body.status).toBe(updateData.status);
    });

    it('should not allow regular user to update plan', async () => {
      await request(app)
        .put(`/api/products/plans/${testPlan._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Plan' })
        .expect(403);
    });

    it('should return 404 for non-existent plan', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .put(`/api/products/plans/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Updated Name' })
        .expect(404);
    });
  });

  describe('DELETE /api/products/plans/:planId', () => {
    let planToDelete;

    beforeEach(async () => {
      // Create a plan specifically for deletion tests
      const plan = new ProductPlan({
        name: 'Plan to Delete',
        planId: 'plan-to-delete',
        productId: testProduct._id,
        pricing: { amount: 5.99, currency: 'USD', billingCycle: 'monthly' }
      });
      planToDelete = await plan.save();
    });

    it('should delete plan as owner', async () => {
      await request(app)
        .delete(`/api/products/plans/${planToDelete._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Verify plan is deleted
      const deletedPlan = await ProductPlan.findById(planToDelete._id);
      expect(deletedPlan).toBeNull();
    });

    it('should delete plan as admin', async () => {
      const plan = new ProductPlan({
        name: 'Admin Delete Plan',
        planId: 'admin-delete-plan',
        productId: testProduct._id,
        pricing: { amount: 7.99, currency: 'USD', billingCycle: 'monthly' }
      });
      const savedPlan = await plan.save();

      await request(app)
        .delete(`/api/products/plans/${savedPlan._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should not allow regular user to delete plan', async () => {
      await request(app)
        .delete(`/api/products/plans/${planToDelete._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 404 for non-existent plan', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .delete(`/api/products/plans/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    });
  });

  describe('POST /api/products/plans/:planId/duplicate', () => {
    it('should duplicate plan as owner', async () => {
      const response = await request(app)
        .post(`/api/products/plans/${testPlan._id}/duplicate`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(201);

      expect(response.body.name).toBe(`${testPlan.name} (Copy)`);
      expect(response.body.planId).toBe(`${testPlan.planId}-copy`);
      expect(response.body._id).not.toBe(testPlan._id);
      expect(response.body.productId.toString()).toBe(testProduct._id.toString());
    });

    it('should not allow regular user to duplicate plan', async () => {
      await request(app)
        .post(`/api/products/plans/${testPlan._id}/duplicate`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('PUT /api/products/:productId/plans/reorder', () => {
    let plan1, plan2, plan3;

    beforeAll(async () => {
      // Create multiple plans for reordering tests
      plan1 = await new ProductPlan({
        name: 'Plan 1',
        planId: 'plan-1',
        productId: testProduct._id,
        pricing: { amount: 5.99, currency: 'USD', billingCycle: 'monthly' },
        displayOrder: 0
      }).save();

      plan2 = await new ProductPlan({
        name: 'Plan 2',
        planId: 'plan-2',
        productId: testProduct._id,
        pricing: { amount: 9.99, currency: 'USD', billingCycle: 'monthly' },
        displayOrder: 1
      }).save();

      plan3 = await new ProductPlan({
        name: 'Plan 3',
        planId: 'plan-3',
        productId: testProduct._id,
        pricing: { amount: 15.99, currency: 'USD', billingCycle: 'monthly' },
        displayOrder: 2
      }).save();
    });

    afterAll(async () => {
      await ProductPlan.deleteMany({ _id: { $in: [plan1._id, plan2._id, plan3._id] } });
    });

    it('should reorder plans as owner', async () => {
      const planOrders = [
        { planId: plan3._id, displayOrder: 0 },
        { planId: plan1._id, displayOrder: 1 },
        { planId: plan2._id, displayOrder: 2 }
      ];

      const response = await request(app)
        .put(`/api/products/${testProduct._id}/plans/reorder`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ planOrders })
        .expect(200);

      expect(response.body.message).toBe('Plans reordered successfully');

      // Verify the new order
      const reorderedPlans = await ProductPlan.find({ productId: testProduct._id })
        .sort({ displayOrder: 1 });

      expect(reorderedPlans[0]._id.toString()).toBe(plan3._id.toString());
      expect(reorderedPlans[1]._id.toString()).toBe(plan1._id.toString());
      expect(reorderedPlans[2]._id.toString()).toBe(plan2._id.toString());
    });

    it('should not allow regular user to reorder plans', async () => {
      const planOrders = [
        { planId: plan1._id, displayOrder: 0 },
        { planId: plan2._id, displayOrder: 1 }
      ];

      await request(app)
        .put(`/api/products/${testProduct._id}/plans/reorder`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ planOrders })
        .expect(403);
    });
  });

  describe('GET /api/products/plans/:planId/analytics', () => {
    it('should get plan analytics as owner', async () => {
      const response = await request(app)
        .get(`/api/products/plans/${testPlan._id}/analytics`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalSubscriptions');
      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('activeSubscriptions');
      expect(response.body).toHaveProperty('monthlyRevenue');
      expect(response.body).toHaveProperty('conversionRate');
    });

    it('should not allow regular user to get plan analytics', async () => {
      await request(app)
        .get(`/api/products/plans/${testPlan._id}/analytics`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });
});
