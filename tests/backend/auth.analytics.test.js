const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');

describe('Auth Analytics API', () => {
  let adminToken;
  let userToken;
  let adminId;
  let userId;

  beforeAll(async () => {
    // Clear existing users
    await User.deleteMany({});

    // Create test users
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
    adminToken = jwt.sign({ userId: adminId }, jwtSecret);
    userToken = jwt.sign({ userId: userId }, jwtSecret);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  describe('GET /api/auth/analytics', () => {
    test('should return user analytics for admin', async () => {
      const response = await request(app)
        .get('/api/auth/analytics')
        .set('Authorization', `Bearer ${adminToken}`)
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
    });

    test('should deny access for regular user', async () => {
      const response = await request(app)
        .get('/api/auth/analytics')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Insufficient permissions.');
    });

    test('should deny access without token', async () => {
      const response = await request(app)
        .get('/api/auth/analytics')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. No token provided.');
    });

    test('should deny access with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/analytics')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });
});
