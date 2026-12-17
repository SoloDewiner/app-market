const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');

describe('System Analytics API', () => {
  let ownerToken;
  let adminToken;
  let userToken;
  let ownerId;
  let adminId;
  let userId;

  beforeAll(async () => {
    // Clear existing users
    await User.deleteMany({});

    // Create test users
    const owner = new User({
      email: 'owner@test.com',
      passwordHash: 'dummy',
      roles: ['owner'],
      isActive: true,
      adminActive: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      email: 'admin@test.com',
      passwordHash: 'dummy',
      roles: ['user', 'admin'],
      isActive: true,
      adminActive: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      email: 'user@test.com',
      passwordHash: 'dummy',
      roles: ['user'],
      isActive: true,
      adminActive: false
    });
    await user.save();
    userId = user._id;

    // Generate tokens
    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret';
    ownerToken = jwt.sign({ userId: ownerId }, jwtSecret);
    adminToken = jwt.sign({ userId: adminId }, jwtSecret);
    userToken = jwt.sign({ userId: userId }, jwtSecret);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  describe('GET /api/system/system-analytics', () => {
    test('should return system analytics for owner', async () => {
      const response = await request(app)
        .get('/api/system/system-analytics')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Check that we get the expected analytics data structure
      expect(response.body).toHaveProperty('totalUsers');
      expect(response.body).toHaveProperty('activeUsers');
      expect(response.body).toHaveProperty('inactiveUsers');
      expect(response.body).toHaveProperty('totalAdmins');
      expect(response.body).toHaveProperty('activeAdmins');
      expect(response.body).toHaveProperty('newUsersThisWeek');
      expect(response.body).toHaveProperty('newUsersThisMonth');
      expect(response.body).toHaveProperty('newAdminsThisMonth');
      expect(response.body).toHaveProperty('userGrowthData');
      expect(response.body).toHaveProperty('roleDistribution');
      expect(response.body).toHaveProperty('loginActivity');
      expect(response.body).toHaveProperty('loginStats');
      expect(response.body).toHaveProperty('userActivityDistribution');
      expect(response.body).toHaveProperty('roleActivity');
      expect(response.body).toHaveProperty('totalSubscriptions');
      expect(response.body).toHaveProperty('activeSubscriptions');
      expect(response.body).toHaveProperty('cancelledSubscriptions');
      expect(response.body).toHaveProperty('expiredSubscriptions');
      expect(response.body).toHaveProperty('revenueStats');
      expect(response.body).toHaveProperty('planDistribution');
      expect(response.body).toHaveProperty('paymentMethodDistribution');

      // Validate data types
      expect(typeof response.body.totalUsers).toBe('number');
      expect(typeof response.body.activeUsers).toBe('number');
      expect(typeof response.body.inactiveUsers).toBe('number');
      expect(typeof response.body.totalAdmins).toBe('number');
      expect(typeof response.body.activeAdmins).toBe('number');
      expect(typeof response.body.newUsersThisWeek).toBe('number');
      expect(typeof response.body.newUsersThisMonth).toBe('number');
      expect(typeof response.body.newAdminsThisMonth).toBe('number');
      expect(Array.isArray(response.body.userGrowthData)).toBe(true);
      expect(Array.isArray(response.body.roleDistribution)).toBe(true);
      expect(Array.isArray(response.body.loginActivity)).toBe(true);
      expect(typeof response.body.loginStats).toBe('object');
      expect(typeof response.body.userActivityDistribution).toBe('object');
      expect(Array.isArray(response.body.roleActivity)).toBe(true);
      expect(typeof response.body.totalSubscriptions).toBe('number');
      expect(typeof response.body.activeSubscriptions).toBe('number');
      expect(typeof response.body.cancelledSubscriptions).toBe('number');
      expect(typeof response.body.expiredSubscriptions).toBe('number');
      expect(typeof response.body.revenueStats).toBe('object');
      expect(Array.isArray(response.body.planDistribution)).toBe(true);
      expect(Array.isArray(response.body.paymentMethodDistribution)).toBe(true);
    });

    test('should deny access for admin', async () => {
      const response = await request(app)
        .get('/api/system/system-analytics')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access for regular user', async () => {
      const response = await request(app)
        .get('/api/system/system-analytics')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access without token', async () => {
      const response = await request(app)
        .get('/api/system/system-analytics')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. No token provided.');
    });

    test('should deny access with invalid token', async () => {
      const response = await request(app)
        .get('/api/system/system-analytics')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });
});
