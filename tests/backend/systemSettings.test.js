const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const SystemSettings = require('../models/SystemSettings');
const User = require('../models/User');

describe('System Settings API', () => {
  let ownerToken;
  let userToken;
  
  beforeAll(async () => {
    // Clear the SystemSettings collection
    await SystemSettings.deleteMany({});
    
    // Clear existing users
    await User.deleteMany({});
    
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

    const user = new User({
      email: 'testuser@example.com',
      passwordHash: 'password123',
      displayName: 'Test User',
      roles: ['user'],
      isActive: true,
      adminActive: true
    });
    await user.save();

    // Get auth tokens by logging in
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'testowner@example.com', password: 'password123' });
    ownerToken = ownerLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'testuser@example.com', password: 'password123' });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    // Clean up the database
    await SystemSettings.deleteMany({});
    await User.deleteMany({});
  });

  describe('GET /api/system-settings', () => {
    test('should return system settings for owner', async () => {
      const response = await request(app)
        .get('/api/system-settings')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
      
      expect(response.body).toHaveProperty('displayNameMaxLength');
      expect(response.body).toHaveProperty('emailMaxLength');
      expect(response.body).toHaveProperty('maxLoginAttempts');
      expect(response.body).toHaveProperty('lockoutDuration');
      expect(response.body).toHaveProperty('sessionTimeout');
      expect(response.body).toHaveProperty('logoutCountdown');
      expect(response.body).toHaveProperty('enableUserRegistration');
      expect(response.body).toHaveProperty('requireEmailVerification');
      expect(response.body).toHaveProperty('enableAuditLogging');
      expect(response.body).toHaveProperty('retentionPeriod');
      expect(response.body).toHaveProperty('enableTwoFactorAuth');
    });

    test('should return 403 for non-owner users', async () => {
      await request(app)
        .get('/api/system-settings')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should return 401 for unauthenticated requests', async () => {
      await request(app)
        .get('/api/system-settings')
        .expect(401);
    });
  });

  describe('PUT /api/system-settings', () => {
    test('should update system settings for owner', async () => {
      const updatedSettings = {
        displayNameMaxLength: 60,
        emailMaxLength: 254,
        maxLoginAttempts: 3,
        lockoutDuration: 15,
        sessionTimeout: 30,
        logoutCountdown: 3,
        enableUserRegistration: false,
        requireEmailVerification: false,
        enableAuditLogging: false,
        retentionPeriod: 30,
        enableTwoFactorAuth: false
      };

      const response = await request(app)
        .put('/api/system-settings')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updatedSettings)
        .expect(200);
      
      expect(response.body.displayNameMaxLength).toBe(60);
      expect(response.body.emailMaxLength).toBe(254);
      expect(response.body.maxLoginAttempts).toBe(3);
      expect(response.body.sessionTimeout).toBe(30);
      expect(response.body.enableUserRegistration).toBe(false);
    });

    test('should return 403 for non-owner users', async () => {
      await request(app)
        .put('/api/system-settings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ displayNameMaxLength: 60 })
        .expect(403);
    });

    test('should return 401 for unauthenticated requests', async () => {
      await request(app)
        .put('/api/system-settings')
        .send({ displayNameMaxLength: 60 })
        .expect(401);
    });

    test('should validate settings boundaries', async () => {
      const invalidSettings = {
        displayNameMaxLength: 5, // Below minimum
        maxLoginAttempts: 100, // Above maximum
      };

      // The API should reject invalid values with a 500 error (current implementation)
      await request(app)
        .put('/api/system-settings')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(invalidSettings)
        .expect(500);
    });
  });
});
