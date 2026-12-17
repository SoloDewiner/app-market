const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const app = require('../app');

describe('System API Endpoints', () => {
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
      username: 'testowner',
      passwordHash: 'dummy',
      roles: ['owner'],
      isActive: true,
      adminActive: true
    });
    await owner.save();
    ownerId = owner._id;

    const admin = new User({
      email: 'admin@test.com',
      username: 'testadmin',
      passwordHash: 'dummy',
      roles: ['user', 'admin'],
      isActive: true,
      adminActive: true
    });
    await admin.save();
    adminId = admin._id;

    const user = new User({
      email: 'user@test.com',
      username: 'testuser',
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

  describe('GET /api/system/metrics', () => {
    test('should return system metrics for owner', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('cpu');
      expect(response.body).toHaveProperty('memory');
      expect(response.body).toHaveProperty('disk');
      expect(response.body).toHaveProperty('network');
      
      expect(response.body.memory).toHaveProperty('total');
      expect(response.body.memory).toHaveProperty('used');
      expect(response.body.memory).toHaveProperty('free');
      
      expect(response.body.disk).toHaveProperty('usage');
      
      expect(response.body.network).toHaveProperty('download');
      expect(response.body.network).toHaveProperty('upload');

      // Validate data types
      expect(typeof response.body.cpu).toBe('number');
      expect(typeof response.body.memory.total).toBe('number');
      expect(typeof response.body.memory.used).toBe('number');
      expect(typeof response.body.memory.free).toBe('number');
      expect(typeof response.body.disk.usage).toBe('number');
      expect(typeof response.body.network.download).toBe('number');
      expect(typeof response.body.network.upload).toBe('number');
    });

    test('should deny access for admin', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access for regular user', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access without token', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. No token provided.');
    });

    test('should deny access with invalid token', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Invalid token.');
    });
  });

  describe('GET /api/system/containers', () => {
    test('should return container stats for owner', async () => {
      const response = await request(app)
        .get('/api/system/containers')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Should have container data
      expect(response.body).toHaveProperty('backend');
      expect(response.body).toHaveProperty('frontend');
      expect(response.body).toHaveProperty('database');
      expect(response.body).toHaveProperty('nginx');

      // Each container should have required properties
      const containers = ['backend', 'frontend', 'database', 'nginx'];
      containers.forEach(container => {
        expect(response.body[container]).toHaveProperty('status');
        expect(response.body[container]).toHaveProperty('cpu');
        expect(response.body[container]).toHaveProperty('memory');
        expect(response.body[container]).toHaveProperty('uptime');

        // Validate data types
        expect(typeof response.body[container].status).toBe('string');
        expect(typeof response.body[container].cpu).toBe('number');
        expect(typeof response.body[container].memory).toBe('number');
        expect(typeof response.body[container].uptime).toBe('string');
      });
    });

    test('should deny access for admin', async () => {
      const response = await request(app)
        .get('/api/system/containers')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access for regular user', async () => {
      const response = await request(app)
        .get('/api/system/containers')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });
  });

  describe('GET /api/system/logs', () => {
    test('should return container logs for owner', async () => {
      const response = await request(app)
        .get('/api/system/logs')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Should have logs for all containers
      expect(response.body).toHaveProperty('backend');
      expect(response.body).toHaveProperty('frontend');
      expect(response.body).toHaveProperty('database');
      expect(response.body).toHaveProperty('nginx');

      // Each container should have log entries
      const containers = ['backend', 'frontend', 'database', 'nginx'];
      containers.forEach(container => {
        expect(Array.isArray(response.body[container])).toBe(true);
        
        if (response.body[container].length > 0) {
          const logEntry = response.body[container][0];
          expect(logEntry).toHaveProperty('timestamp');
          expect(logEntry).toHaveProperty('level');
          expect(logEntry).toHaveProperty('message');

          // Validate data types
          expect(typeof logEntry.timestamp).toBe('string');
          expect(typeof logEntry.level).toBe('string');
          expect(typeof logEntry.message).toBe('string');
        }
      });
    });

    test('should deny access for admin', async () => {
      const response = await request(app)
        .get('/api/system/logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });

    test('should deny access for regular user', async () => {
      const response = await request(app)
        .get('/api/system/logs')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Access denied. Owner role required.');
    });
  });

  describe('Data consistency and performance', () => {
    test('should return consistent data structure across multiple requests', async () => {
      const requests = [];
      for (let i = 0; i < 3; i++) {
        requests.push(
          request(app)
            .get('/api/system/metrics')
            .set('Authorization', `Bearer ${ownerToken}`)
        );
      }

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('cpu');
        expect(response.body).toHaveProperty('memory');
        expect(response.body).toHaveProperty('disk');
        expect(response.body).toHaveProperty('network');
      });
    });

    test('should handle concurrent requests without errors', async () => {
      const requests = [
        request(app).get('/api/system/metrics').set('Authorization', `Bearer ${ownerToken}`),
        request(app).get('/api/system/containers').set('Authorization', `Bearer ${ownerToken}`),
        request(app).get('/api/system/logs').set('Authorization', `Bearer ${ownerToken}`)
      ];

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });

    test('should respond within reasonable time limits', async () => {
      const start = Date.now();
      
      await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should respond within 5 seconds
    });
  });

  describe('Error handling', () => {
    test('should handle malformed authorization headers', async () => {
      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', 'InvalidFormat')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });

    test('should handle expired tokens gracefully', async () => {
      const expiredToken = jwt.sign(
        { userId: ownerId },
        process.env.JWT_SECRET || 'fallback_secret',
        { expiresIn: '-1h' }
      );

      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Token expired.');
    });

    test('should handle non-existent user tokens', async () => {
      const nonExistentUserId = new mongoose.Types.ObjectId();
      const invalidUserToken = jwt.sign(
        { userId: nonExistentUserId },
        process.env.JWT_SECRET || 'fallback_secret'
      );

      const response = await request(app)
        .get('/api/system/metrics')
        .set('Authorization', `Bearer ${invalidUserToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Invalid token. User not found.');
    });
  });
});
