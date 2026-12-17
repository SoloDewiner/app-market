const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');

describe('Product Management API', () => {
  let ownerToken, adminToken, userToken;
  let ownerId, adminId, userId;
  let testProduct, testPlan;

  beforeAll(async () => {
    // Create test users with proper password hashing
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const owner = new User({
      email: 'test-owner@example.com',
      passwordHash: hashedPassword,
      displayName: 'Test Owner',
      roles: ['owner'],
      isActive: true,
      adminAccess: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      email: 'test-admin@example.com',
      passwordHash: hashedPassword,
      displayName: 'Test Admin',
      roles: ['user', 'admin'],
      isActive: true,
      adminAccess: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      email: 'test-user@example.com',
      passwordHash: hashedPassword,
      displayName: 'Test User',
      roles: ['user'],
      isActive: true,
      adminAccess: false
    });
    await user.save();
    userId = user._id;

    // Get tokens
    const ownerLogin = await request(app)
      .post('/api/auth/signin')
      .send({ email: 'test-owner@example.com', password: 'password123' });
    ownerToken = ownerLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/signin')
      .send({ email: 'test-admin@example.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/signin')
      .send({ email: 'test-user@example.com', password: 'password123' });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: { $regex: /test-.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Test Plan/ } });
    await mongoose.connection.close();
  });

  describe('Product CRUD Operations', () => {
    describe('POST /api/products', () => {
      it('should create a product as owner', async () => {
        const productData = {
          name: 'Test Product Owner',
          username: 'test-product-owner',
          description: 'A test product created by owner',
          productType: 'application',
          status: 'active',
          isPublic: true,
          category: 'Testing',
          tags: ['test', 'owner'],
          pricingModel: 'subscription',
          deliveryConfig: {
            downloadUrl: 'https://example.com/download',
            version: '1.0.0',
            platform: ['windows', 'mac']
          },
          usageLimits: {
            enabled: true,
            resetPeriod: 'monthly',
            limits: [{ name: 'API Calls', value: 1000, unit: 'requests' }]
          },
          integrationSettings: {
            authenticationMethod: 'token',
            tokenExpirationDays: 30,
            allowMultipleSessions: true
          },
          seoSettings: {
            metaTitle: 'Test Product',
            metaDescription: 'A test product for testing',
            keywords: ['test', 'product']
          }
        };

        const response = await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send(productData)
          .expect(201);

        expect(response.body.name).toBe(productData.name);
        expect(response.body.username).toBe(productData.username);
        expect(response.body.createdBy).toBe(ownerId.toString());
        testProduct = response.body;
      });

      it('should create a product as admin', async () => {
        const productData = {
          name: 'Test Product Admin',
          username: 'test-product-admin',
          description: 'A test product created by admin',
          productType: 'service',
          status: 'draft'
        };

        const response = await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(productData)
          .expect(201);

        expect(response.body.name).toBe(productData.name);
        expect(response.body.createdBy).toBe(adminId.toString());
      });

      it('should not allow regular user to create product', async () => {
        const productData = {
          name: 'Test Product User',
          username: 'test-product-user',
          description: 'A test product created by user',
          productType: 'application'
        };

        await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${userToken}`)
          .send(productData)
          .expect(403);
      });

      it('should validate required fields', async () => {
        const response = await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({})
          .expect(400);

        expect(response.body.error).toContain('required');
      });

      it('should validate username uniqueness', async () => {
        const productData = {
          name: 'Duplicate Username Test',
          username: 'test-product-owner', // Same as first test
          description: 'Testing duplicate username',
          productType: 'application'
        };

        const response = await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send(productData)
          .expect(400);

        expect(response.body.error).toContain('username');
      });
    });

    describe('GET /api/products', () => {
      it('should get all products for owner', async () => {
        const response = await request(app)
          .get('/api/products')
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body.products).toBeDefined();
        expect(Array.isArray(response.body.products)).toBe(true);
        expect(response.body.products.length).toBeGreaterThan(0);
      });

      it('should support search functionality', async () => {
        const response = await request(app)
          .get('/api/products?search=Test Product Owner')
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body.products.length).toBeGreaterThan(0);
        expect(response.body.products[0].name).toContain('Test Product Owner');
      });

      it('should support filtering by status', async () => {
        const response = await request(app)
          .get('/api/products?status=active')
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        response.body.products.forEach(product => {
          expect(product.status).toBe('active');
        });
      });

      it('should support filtering by product type', async () => {
        const response = await request(app)
          .get('/api/products?productType=application')
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        response.body.products.forEach(product => {
          expect(product.productType).toBe('application');
        });
      });

      it('should not allow regular user to access products', async () => {
        await request(app)
          .get('/api/products')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(403);
      });
    });

    describe('GET /api/products/:id', () => {
      it('should get specific product by id', async () => {
        const response = await request(app)
          .get(`/api/products/${testProduct._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body._id).toBe(testProduct._id);
        expect(response.body.name).toBe(testProduct.name);
      });

      it('should return 404 for non-existent product', async () => {
        const fakeId = new mongoose.Types.ObjectId();
        await request(app)
          .get(`/api/products/${fakeId}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(404);
      });
    });

    describe('PUT /api/products/:id', () => {
      it('should update product', async () => {
        const updateData = {
          name: 'Updated Test Product',
          description: 'Updated description',
          status: 'inactive'
        };

        const response = await request(app)
          .put(`/api/products/${testProduct._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send(updateData)
          .expect(200);

        expect(response.body.name).toBe(updateData.name);
        expect(response.body.description).toBe(updateData.description);
        expect(response.body.status).toBe(updateData.status);
      });

      it('should not allow updating non-existent product', async () => {
        const fakeId = new mongoose.Types.ObjectId();
        await request(app)
          .put(`/api/products/${fakeId}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({ name: 'Updated Name' })
          .expect(404);
      });
    });

    describe('POST /api/products/:id/duplicate', () => {
      it('should duplicate product', async () => {
        const response = await request(app)
          .post(`/api/products/${testProduct._id}/duplicate`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(201);

        expect(response.body.name).toBe(`${testProduct.name} (Copy)`);
        expect(response.body.username).toContain('copy');
        expect(response.body._id).not.toBe(testProduct._id);
      });
    });

    describe('DELETE /api/products/:id', () => {
      it('should delete product', async () => {
        // Create a product to delete
        const productToDelete = await request(app)
          .post('/api/products')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({
            name: 'Product To Delete',
            username: 'product-to-delete',
            description: 'This will be deleted',
            productType: 'application'
          });

        await request(app)
          .delete(`/api/products/${productToDelete.body._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        // Verify it's deleted
        await request(app)
          .get(`/api/products/${productToDelete.body._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(404);
      });
    });
  });

  describe('Product Plans Management', () => {
    describe('POST /api/products/:id/plans', () => {
      it('should create a product plan', async () => {
        const planData = {
          name: 'Test Plan Basic',
          description: 'Basic plan for testing',
          pricing: {
            price: 9.99,
            currency: 'USD',
            period: 'monthly'
          },
          features: ['Feature 1', 'Feature 2', 'Feature 3'],
          trial: {
            enabled: true,
            days: 14
          },
          status: 'active',
          recommended: false
        };

        const response = await request(app)
          .post(`/api/products/${testProduct._id}/plans`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send(planData)
          .expect(201);

        expect(response.body.name).toBe(planData.name);
        expect(response.body.pricing.price).toBe(planData.pricing.price);
        expect(response.body.productId).toBe(testProduct._id);
        testPlan = response.body;
      });

      it('should validate required plan fields', async () => {
        const response = await request(app)
          .post(`/api/products/${testProduct._id}/plans`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({})
          .expect(400);

        expect(response.body.error).toContain('required');
      });
    });

    describe('GET /api/products/:id/plans', () => {
      it('should get all plans for a product', async () => {
        const response = await request(app)
          .get(`/api/products/${testProduct._id}/plans`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body.plans).toBeDefined();
        expect(Array.isArray(response.body.plans)).toBe(true);
        expect(response.body.plans.length).toBeGreaterThan(0);
      });
    });

    describe('PUT /api/products/:productId/plans/:planId', () => {
      it('should update a product plan', async () => {
        const updateData = {
          name: 'Updated Test Plan',
          pricing: { price: 19.99, currency: 'USD', period: 'monthly' }
        };

        const response = await request(app)
          .put(`/api/products/${testProduct._id}/plans/${testPlan._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send(updateData)
          .expect(200);

        expect(response.body.name).toBe(updateData.name);
        expect(response.body.pricing.price).toBe(updateData.pricing.price);
      });
    });

    describe('DELETE /api/products/:productId/plans/:planId', () => {
      it('should delete a product plan', async () => {
        await request(app)
          .delete(`/api/products/${testProduct._id}/plans/${testPlan._id}`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        // Verify it's deleted
        const response = await request(app)
          .get(`/api/products/${testProduct._id}/plans`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        const deletedPlan = response.body.plans.find(p => p._id === testPlan._id);
        expect(deletedPlan).toBeUndefined();
      });
    });
  });

  describe('Product Analytics', () => {
    describe('GET /api/products/:id/analytics', () => {
      it('should get product analytics', async () => {
        const response = await request(app)
          .get(`/api/products/${testProduct._id}/analytics`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body.summary).toBeDefined();
        expect(response.body.summary.totalSubscriptions).toBeDefined();
        expect(response.body.summary.activeSubscriptions).toBeDefined();
        expect(response.body.summary.totalRevenue).toBeDefined();
      });

      it('should support time range filtering', async () => {
        const response = await request(app)
          .get(`/api/products/${testProduct._id}/analytics?range=month`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .expect(200);

        expect(response.body.summary).toBeDefined();
      });
    });
  });

  describe('Authorization Tests', () => {
    it('should require authentication for all endpoints', async () => {
      await request(app).get('/api/products').expect(401);
      await request(app).post('/api/products').expect(401);
      await request(app).get(`/api/products/${testProduct._id}`).expect(401);
      await request(app).put(`/api/products/${testProduct._id}`).expect(401);
      await request(app).delete(`/api/products/${testProduct._id}`).expect(401);
    });

    it('should require admin role for product management', async () => {
      await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Test', username: 'test', description: 'Test', productType: 'application' })
        .expect(403);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid product ID format', async () => {
      await request(app)
        .get('/api/products/invalid-id')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(400);
    });

    it('should handle server errors gracefully', async () => {
      // Test with extremely long product name to trigger validation error
      const invalidData = {
        name: 'A'.repeat(1000),
        username: 'test-long-name',
        description: 'Test',
        productType: 'application'
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBeDefined();
    });
  });
});
