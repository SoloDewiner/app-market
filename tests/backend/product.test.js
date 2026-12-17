const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const ProductSubscription = require('../models/ProductSubscription');

describe('Product Management API', () => {
  let ownerToken, adminToken, userToken;
  let ownerId, adminId, userId;
  let testProduct;

  beforeAll(async () => {
    // Clean up existing test data
    await User.deleteMany({ email: { $regex: /test.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Test Product/ } });
    await ProductPlan.deleteMany({});
    await ProductSubscription.deleteMany({});

    // Create test users
    const owner = new User({
      email: 'testowner@example.com',
      passwordHash: 'password123',
      displayName: 'Test Owner',
      roles: ['owner'],
      isActive: true,
      adminActive: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      email: 'testadmin@example.com',
      passwordHash: 'password123',
      displayName: 'Test Admin',
      roles: ['user', 'admin'],
      isActive: true,
      adminActive: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      email: 'testuser@example.com',
      passwordHash: 'password123',
      displayName: 'Test User',
      roles: ['user'],
      isActive: true,
      adminActive: true
    });
    await user.save();
    userId = user._id;

    // Get auth tokens
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'testowner@example.com', password: 'password123' });
    ownerToken = ownerLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'testadmin@example.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'testuser@example.com', password: 'password123' });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: { $regex: /test.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Test Product/ } });
    await ProductPlan.deleteMany({});
    await ProductSubscription.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/products', () => {
    it('should create a new product as owner', async () => {
      const productData = {
        name: 'Test Product 1',
        username: 'test-product-1',
        description: 'A test product for API testing',
        productType: 'application',
        status: 'active',
        isPublic: true,
        pricingModel: 'subscription',
        deliveryConfig: {
          downloadUrl: 'https://example.com/download',
          version: '1.0.0',
          platform: ['windows', 'mac']
        },
        tags: ['software', 'productivity'],
        seoSettings: {
          metaTitle: 'Test Product - Amazing Software',
          metaDescription: 'The best test product for your needs'
        }
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(productData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body.name).toBe(productData.name);
      expect(response.body.username).toBe(productData.username);
      expect(response.body.productType).toBe(productData.productType);
      expect(response.body.createdBy._id.toString()).toBe(ownerId.toString());
      
      testProduct = response.body;
    });

    it('should not allow admin to create product (owner only)', async () => {
      const productData = {
        name: 'Test Product 2',
        username: 'test-product-2',
        description: 'Another test product',
        productType: 'service',
        status: 'active',
        pricingModel: 'subscription'
      };

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(403);
    });

    it('should not allow regular user to create product', async () => {
      const productData = {
        name: 'Test Product 3',
        username: 'test-product-3',
        description: 'A test product',
        productType: 'application',
        pricingModel: 'subscription'
      };

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send(productData)
        .expect(403);
    });

    it('should validate required fields', async () => {
      // Test with invalid username format to trigger validation error
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ 
          name: 'Test Product',
          username: 'Invalid Username!', // Invalid format with special characters
          description: 'Test description',
          productType: 'invalid_type' // Invalid product type
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should prevent duplicate productId', async () => {
      const productData = {
        name: 'Duplicate Product',
        username: 'test-product-1', // Same as first test
        description: 'A duplicate product',
        productType: 'application',
        pricingModel: 'subscription'
      };

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(productData)
        .expect(400);
    });
  });

  describe('GET /api/products', () => {
    it('should get all products for owner', async () => {
      const response = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('products');
      expect(Array.isArray(response.body.products)).toBe(true);
      expect(response.body.products.length).toBeGreaterThan(0);
    });

    it('should get all products for admin', async () => {
      const response = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('products');
      expect(Array.isArray(response.body.products)).toBe(true);
    });

    it('should allow regular user to get all products', async () => {
      await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('should support search query', async () => {
      const response = await request(app)
        .get('/api/products?search=Test Product 1')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body.products.length).toBeGreaterThan(0);
      expect(response.body.products[0].name).toContain('Test Product 1');
    });

    it('should support type filter', async () => {
      // Create a product with the correct type first
      const productData = {
        name: 'Application Product',
        username: 'application-product',
        description: 'An application product',
        productType: 'application',
        pricingModel: 'subscription'
      };

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(productData)
        .expect(201);

      // Now test the filter
      const response = await request(app)
        .get('/api/products?productType=application')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      response.body.products.forEach(product => {
        expect(product.productType).toBe('application');
      });
    });

    it('should support status filter', async () => {
      // Create a product with active status first
      const productData = {
        name: 'Active Product',
        username: 'active-product',
        description: 'An active product',
        productType: 'service',
        status: 'active',
        pricingModel: 'subscription'
      };

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(productData)
        .expect(201);

      // Now test the filter
      const response = await request(app)
        .get('/api/products?status=active')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      response.body.products.forEach(product => {
        expect(product.status).toBe('active');
      });
    });
  });

  describe('GET /api/products/:id', () => {
    it('should get specific product by ID', async () => {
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

    it('should allow regular user to get product details', async () => {
      await request(app)
        .get(`/api/products/${testProduct._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });
  });

  describe('PUT /api/products/:id', () => {
    it('should update product as owner', async () => {
      const updateData = {
        name: 'Updated Test Product 1',
        description: 'Updated description'
      };

      const response = await request(app)
        .put(`/api/products/${testProduct._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe(updateData.name);
      expect(response.body.description).toBe(updateData.description);
    });

    it('should not allow admin to update product (owner only)', async () => {
      const updateData = {
        description: 'Admin updated description'
      };

      await request(app)
        .put(`/api/products/${testProduct._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(403);
    });

    it('should not allow regular user to update product', async () => {
      await request(app)
        .put(`/api/products/${testProduct._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Product' })
        .expect(403);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .put(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Updated Name' })
        .expect(404);
    });
  });

  describe('DELETE /api/products/:id', () => {
    let productToDelete;

    beforeEach(async () => {
      // Create a product specifically for deletion tests
      const product = new Product({
        name: 'Product to Delete',
        username: 'product-to-delete-' + Date.now(),
        description: 'A product to delete',
        productType: 'application',
        pricingModel: 'subscription',
        createdBy: ownerId
      });
      productToDelete = await product.save();
    });

    it('should delete product as owner', async () => {
      await request(app)
        .delete(`/api/products/${productToDelete._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Verify product is deleted
      const deletedProduct = await Product.findById(productToDelete._id);
      expect(deletedProduct).toBeNull();
    });

    it('should not allow admin to delete product (owner only)', async () => {
      const product = new Product({
        name: 'Admin Delete Product',
        username: 'admin-delete-product-' + Date.now(),
        description: 'A product for admin to delete',
        productType: 'service',
        pricingModel: 'subscription',
        createdBy: adminId
      });
      const savedProduct = await product.save();

      await request(app)
        .delete(`/api/products/${savedProduct._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });

    it('should not allow regular user to delete product', async () => {
      await request(app)
        .delete(`/api/products/${productToDelete._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .delete(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    });
  });

  describe('POST /api/products/:id/duplicate', () => {
    it('should duplicate product as owner', async () => {
      const response = await request(app)
        .post(`/api/products/${testProduct._id}/duplicate`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          newUsername: 'test-product-1-copy',
          newName: 'Test Product 1 (Copy)'
        })
        .expect(201);

      expect(response.body.name).toBe('Test Product 1 (Copy)');
      expect(response.body.username).toBe('test-product-1-copy');
      expect(response.body._id).not.toBe(testProduct._id);
    });

    it('should not allow regular user to duplicate product', async () => {
      await request(app)
        .post(`/api/products/${testProduct._id}/duplicate`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('GET /api/products/:id/analytics', () => {
    it('should get product analytics as owner', async () => {
      const response = await request(app)
        .get(`/api/products/${testProduct._id}/analytics`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('product');
      expect(response.body).toHaveProperty('summary');
      expect(response.body.summary).toHaveProperty('totalSubscriptions');
      expect(response.body.summary).toHaveProperty('totalRevenue');
      expect(response.body.summary).toHaveProperty('activeSubscriptions');
    });

    it('should not allow regular user to get analytics', async () => {
      await request(app)
        .get(`/api/products/${testProduct._id}/analytics`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });
});
