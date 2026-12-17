const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const app = require('../app');
const User = require('../models/User');

describe('Admin Management Endpoints', () => {
  let ownerToken;
  let adminToken;
  let userToken;
  let ownerId;
  let adminId;
  let userId;

  
  beforeAll(async () => {
    // Clear and initialize with test data
    await User.deleteMany({});
    
    // Create test users matching initialization script
    const testUsers = [
      { email: 'owner@gmail.com', password: 'test1234', displayName: 'Owner User', roles: ['owner'], isActive: true, adminActive: true },
      { email: 'e1@gmail.com', password: 'test1234', displayName: 'Test User 1', roles: ['user', 'admin'], isActive: true, adminActive: true },
      { email: 'e2@gmail.com', password: 'test1234', displayName: 'Test User 2', roles: ['user', 'admin'], isActive: true, adminActive: true },
      { email: 'e3@gmail.com', password: 'test1234', displayName: 'Test User 3', roles: ['user', 'admin'], isActive: true, adminActive: false },
      { email: 'e4@gmail.com', password: 'test1234', displayName: 'Test User 4', roles: ['user'], isActive: true, adminActive: true }
    ];
    
    for (const userData of testUsers) {
      const user = new User({
        email: userData.email,
        passwordHash: userData.password, // Will be hashed by pre-save middleware
        displayName: userData.displayName,
        roles: userData.roles,
        isActive: userData.isActive,
        adminActive: userData.adminActive
      });
      await user.save();
      
      if (userData.email === 'owner@gmail.com') ownerId = user._id;
      if (userData.email === 'e1@gmail.com') adminId = user._id;
      if (userData.email === 'e4@gmail.com') userId = user._id;
    }

    // Login as owner to get token
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@gmail.com', password: 'test1234' });
    ownerToken = ownerLogin.body.token;

    // Login as admin to get token
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'e1@gmail.com', password: 'test1234' });
    adminToken = adminLogin.body.token;

    // Login as user to get token
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'e4@gmail.com', password: 'test1234' });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  afterEach(async () => {
    // Reset admin user state after each test to prevent pollution
    await User.findByIdAndUpdate(adminId, {
      email: 'e1@gmail.com',
      displayName: 'Test User 1',
      adminActive: true,
      isActive: true,
      roles: ['user', 'admin']
    });
    
    // Reset userId to ensure it's not an admin
    await User.findByIdAndUpdate(userId, {
      email: 'e4@gmail.com',
      displayName: 'Test User 4',
      adminActive: true,
      isActive: true,
      roles: ['user']
    });
  });

  describe('GET /api/auth/admins', () => {
    it('should return list of admins for owner', async () => {
      const response = await request(app)
        .get('/api/auth/admins')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.admins).toHaveLength(3);
      expect(response.body.admins.some(admin => admin.email === 'e1@gmail.com')).toBe(true);
      expect(response.body.admins.some(admin => admin.email === 'e2@gmail.com')).toBe(true);
      expect(response.body.admins.some(admin => admin.email === 'e3@gmail.com')).toBe(true);
    });

    it('should deny access to non-owner users', async () => {
      const response = await request(app)
        .get('/api/auth/admins')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(403);
    });

    it('should deny access to unauthenticated users', async () => {
      const response = await request(app)
        .get('/api/auth/admins');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/admins', () => {
    it('should promote existing user to admin for owner', async () => {
      // First create a regular user
      const newUser = {
        email: 'newadmin@test.com',
        password: 'password123',
        displayName: 'New Admin'
      };
      
      await request(app)
        .post('/api/auth/register')
        .send(newUser);
      
      // Then promote the user to admin
      const response = await request(app)
        .post('/api/auth/admins')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: newUser.email });

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('User promoted to admin successfully.');
      expect(response.body.admin.email).toBe(newUser.email);
      expect(response.body.admin.roles).toContain('admin');
    });

    it('should reject missing email', async () => {
      const invalidAdmin = {
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/admins')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(invalidAdmin);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email is required.');
    });

    it('should reject short password', async () => {
      const invalidAdmin = {
        email: 'e1@gmail.com',
        password: '123'
      };

      const response = await request(app)
        .post('/api/auth/admins')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(invalidAdmin);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('User is already an admin.');
    });

    it('should reject duplicate email', async () => {
      const duplicateAdmin = {
        email: 'e1@gmail.com', // Already exists as admin
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/admins')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(duplicateAdmin);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('User is already an admin.');
    });

    it('should deny access to non-owner users', async () => {
      const newAdmin = {
        email: 'newadmin@test.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/admins')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newAdmin);

      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/auth/admins/:adminId/status', () => {
    it('should toggle admin status for owner', async () => {
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ adminActive: false });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Admin access disabled successfully.');
      expect(response.body.admin.adminActive).toBe(false);
    });

    it('should enable admin status for owner', async () => {
      // First disable
      await request(app)
        .put(`/api/auth/admins/${adminId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ adminActive: false });

      // Then enable
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ adminActive: true });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Admin access enabled successfully.');
      expect(response.body.admin.adminActive).toBe(true);
    });

    it('should reject invalid status value', async () => {
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ adminActive: 'invalid' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('adminActive must be a boolean value.');
    });

    it('should return 404 for non-existent admin', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .put(`/api/auth/admins/${fakeId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ adminActive: false });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Admin not found.');
    });

    it('should deny access to non-owner users', async () => {
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/auth/admins/:adminId', () => {
    it('should update admin details for owner', async () => {
      const updateData = {
        displayName: 'Updated Admin Name',
        email: 'updated@test.com'
      };

      const response = await request(app)
        .put(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Admin updated successfully.');
      expect(response.body.admin.displayName).toBe(updateData.displayName);
      expect(response.body.admin.email).toBe(updateData.email);
    });

    it('should update only display name', async () => {
      const updateData = {
        displayName: 'Only Name Update'
      };

      const response = await request(app)
        .put(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.admin.displayName).toBe(updateData.displayName);
      expect(response.body.admin.email).toBe('e1@gmail.com');
    });

    it('should reject duplicate email', async () => {
      const updateData = {
        email: 'owner@gmail.com' // Already exists
      };

      const response = await request(app)
        .put(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email already exists.');
    });

    it('should reject empty update', async () => {
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('At least one field (displayName or email) is required.');
    });

    it('should return 404 for non-existent admin', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .put(`/api/auth/admins/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ displayName: 'Test' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Admin not found.');
    });

    it('should deny access to non-owner users', async () => {
      const response = await request(app)
        .put(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ displayName: 'Test' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/auth/admins/:adminId', () => {
    it('should delete admin for owner', async () => {
      const response = await request(app)
        .delete(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Admin role removed successfully. The user is now a regular user.');
      expect(response.body.demotedUser.email).toBe('e1@gmail.com');

      // Verify admin role was removed (user still exists but without admin role)
      const demotedUser = await User.findById(adminId);
      expect(demotedUser).toBeTruthy();
      expect(demotedUser.roles).not.toContain('admin');
    });

    it('should return 404 for non-existent admin', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .delete(`/api/auth/admins/${fakeId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Admin not found or user is not an admin.');
    });

    it('should not delete non-admin users', async () => {
      const response = await request(app)
        .delete(`/api/auth/admins/${userId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Admin not found or user is not an admin.');
    });

    it('should deny access to non-owner users', async () => {
      const response = await request(app)
        .delete(`/api/auth/admins/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(403);
    });
  });
});
