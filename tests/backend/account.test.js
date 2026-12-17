const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const app = require('../app');
const User = require('../models/User');

describe('Account Management API', () => {
  let server;
  let authToken;
  let testUser;
  
  beforeAll(async () => {
    server = app.listen(5003); // Use different port for tests
  });
  
  afterAll(async () => {
    if (server) {
      await server.close();
    }
    await mongoose.connection.close();
  });
  
  beforeAll(async () => {
    // Clear and initialize with test data
    await User.deleteMany({});
    
    // Create test user with unique email to avoid conflicts
    testUser = new User({
      email: 'account-test@gmail.com',
      passwordHash: 'test1234', // Will be hashed by pre-save middleware
      displayName: 'Account Test User',
      roles: ['user', 'admin'],
      isActive: true,
      adminActive: true
    });
    await testUser.save();
    
    // Verify user was created
    const createdUser = await User.findOne({ email: 'account-test@gmail.com' });
    if (!createdUser) {
      throw new Error('Failed to create test user account-test@gmail.com');
    }
    
    // Login to get auth token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'account-test@gmail.com',
        password: 'test1234'
      });
    
    if (loginResponse.status !== 200) {
      throw new Error(`Failed to login: ${loginResponse.status} ${JSON.stringify(loginResponse.body)}`);
    }
    
    authToken = loginResponse.body.token;
  });
  
  describe('PUT /api/auth/profile', () => {
    it('should update user profile successfully', async () => {
      const updateData = {
        displayName: 'Updated Test User',
        profilePicture: 'https://example.com/profile.jpg'
      };
      
      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Profile updated successfully.');
      expect(response.body.user).toHaveProperty('displayName', 'Updated Test User');
      expect(response.body.user).toHaveProperty('profilePicture', 'https://example.com/profile.jpg');
      
      // Verify user was updated in database
      const updatedUser = await User.findById(testUser._id);
      expect(updatedUser.displayName).toBe('Updated Test User');
      expect(updatedUser.profilePicture).toBe('https://example.com/profile.jpg');
    });
    
    it('should reject update with no fields provided', async () => {
      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'At least one field (displayName or profilePicture) is required.');
    });
    
    it('should reject update without authentication', async () => {
      const response = await request(app)
        .put('/api/auth/profile')
        .send({
          displayName: 'Updated Test User'
        })
        .expect(401);
      
      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });
  
  describe('PUT /api/auth/password', () => {
    it('should change user password successfully', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: 'NewPassword123!'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Password updated successfully.');
      
      // Verify password was updated in database
      const updatedUser = await User.findById(testUser._id);
      const isPasswordValid = await bcrypt.compare('NewPassword123!', updatedUser.passwordHash);
      expect(isPasswordValid).toBe(true);
    });
    
    it('should reject password change with incorrect current password', async () => {
      const passwordData = {
        currentPassword: 'wrongpassword',
        newPassword: 'NewPassword123!'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(401);
      
      expect(response.body).toHaveProperty('error', 'Current password is incorrect.');
    });
    
    it('should reject password change with missing fields', async () => {
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: 'test1234'
          // Missing newPassword
        })
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Current password and new password are required.');
    });
    
    it('should reject password change with short new password', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: '1234567'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'New password must be at least 8 characters long.');
    });
    
    it('should reject password change without uppercase letter', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: 'newpassword123!'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Password must include at least one uppercase letter (A-Z).');
    });
    
    it('should reject password change without lowercase letter', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: 'NEWPASSWORD123!'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Password must include at least one lowercase letter (a-z).');
    });
    
    it('should reject password change without number', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: 'NewPassword!'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Password must include at least one number (0-9).');
    });
    
    it('should reject password change without special character', async () => {
      const passwordData = {
        currentPassword: 'test1234',
        newPassword: 'NewPassword123'
      };
      
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Password must include at least one special character (!@#$%^&* etc.).');
    });
    
    it('should reject password change without authentication', async () => {
      const response = await request(app)
        .put('/api/auth/password')
        .send({
          currentPassword: 'password123',
          newPassword: 'NewPassword123!'
        })
        .expect(401);
      
      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });
});
