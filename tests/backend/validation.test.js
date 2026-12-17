const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');

describe('Validation API', () => {
  let authToken;
  let testUser;
  
    
  afterAll(async () => {
    await User.deleteMany({});
  });
  
  beforeAll(async () => {
    // Clear and initialize with test data
    await User.deleteMany({});
    
    // Create test user
    testUser = new User({
      email: 'testuser@gmail.com',
      passwordHash: 'test1234', // Will be hashed by pre-save middleware
      displayName: 'Test User',
      roles: ['user', 'admin'],
      isActive: true,
      adminActive: true
    });
    await testUser.save();
    
    // Login to get auth token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testuser@gmail.com',
        password: 'test1234'
      });
    
    authToken = loginResponse.body.token;
  });
  
  describe('GET /api/auth/validate', () => {
    it('should validate token and return user data with all fields', async () => {
      const response = await request(app)
        .get('/api/auth/validate')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body).toHaveProperty('valid', true);
      expect(response.body.user).toHaveProperty('email', 'testuser@gmail.com');
      expect(response.body.user).toHaveProperty('roles', ['user', 'admin']);
      expect(response.body.user).toHaveProperty('displayName', 'Test User');
      expect(response.body.user).toHaveProperty('isActive', true);
      expect(response.body.user).toHaveProperty('adminActive', true);
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('createdAt');
    });
    
    it('should reject validation without authentication', async () => {
      await request(app)
        .get('/api/auth/validate')
        .expect(401);
    });
    
    it('should return correct user status fields', async () => {
      // Update user to have different status
      await User.findByIdAndUpdate(testUser._id, {
        isActive: false,
        adminActive: false
      });
      
      const response = await request(app)
        .get('/api/auth/validate')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.user).toHaveProperty('isActive', false);
      expect(response.body.user).toHaveProperty('adminActive', false);
    });
  });
});
