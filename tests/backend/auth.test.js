const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const app = require('../app');
const User = require('../models/User');
const { resetDatabase } = require('./helpers/dbReset');

describe('Auth API', () => {
  
  afterAll(async () => {
    // Clear test data
    await User.deleteMany({});
    // Reset database to initial state
    await resetDatabase();
    await mongoose.connection.close();
  });
  
  beforeAll(async () => {
    // Clear and initialize with test data
    await User.deleteMany({});
    
    // Create test users matching initialization script
    const testUsers = [
      { email: 'owner@gmail.com', password: 'test1234', displayName: 'Owner User', roles: ['owner'], isActive: true, adminActive: true, balanceUSD: 2500.75 },
      { email: 'e1@gmail.com', password: 'test1234', displayName: 'Test User 1', roles: ['user', 'admin'], isActive: true, adminActive: true, balanceUSD: 312.5 },
      { email: 'e2@gmail.com', password: 'test1234', displayName: 'Test User 2', roles: ['user', 'admin'], isActive: true, adminActive: true, balanceUSD: 128.9 },
      { email: 'e3@gmail.com', password: 'test1234', displayName: 'Test User 3', roles: ['user', 'admin'], isActive: true, adminActive: false, balanceUSD: 0 }
    ];
    
    for (const userData of testUsers) {
      const user = new User({
        email: userData.email,
        passwordHash: userData.password, // Will be hashed by pre-save middleware
        displayName: userData.displayName,
        roles: userData.roles,
        isActive: userData.isActive,
        adminActive: userData.adminActive,
        balanceUSD: userData.balanceUSD
      });
      await user.save();
    }
    
    // Verify users were created
    const user = await User.findOne({ email: 'e1@gmail.com' });
    if (!user) {
      throw new Error('Failed to create test user e1@gmail.com');
    }
  });
  
  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123'
      };
      
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);
      
      expect(response.body).toHaveProperty('message', 'User registered successfully.');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toHaveProperty('email', userData.email);
      expect(response.body.user).toHaveProperty('roles', ['user']);
      expect(response.body.user).toHaveProperty('balanceUSD');
      expect(response.body.user.balanceUSD).toBe(0);
      
      // Verify user was saved to database
      const user = await User.findOne({ email: userData.email });
      expect(user).toBeTruthy();
      expect(user.email).toBe(userData.email);
      
      // Verify password was hashed
      const isPasswordValid = await bcrypt.compare(userData.password, user.passwordHash);
      expect(isPasswordValid).toBe(true);
    });
    
    it('should not allow duplicate email registration', async () => {
      // Try to register with existing initialized user email
      const userData = {
        email: 'e1@gmail.com', // This user exists from initialization
        password: 'password123'
      };
      
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'User with this email already exists.');
    });
    
    it('should require email and password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Email and password are required.');
    });
  });
  
  describe('POST /api/auth/login', () => {
    const userData = {
      email: 'e1@gmail.com', // Use initialized user
      password: 'test1234'   // Use initialized password
    };
    
    it('should login user with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send(userData)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Login successful.');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toHaveProperty('email', userData.email);
      expect(response.body.user).toHaveProperty('balanceUSD', 312.5);
    });
    
    it('should reject login with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'wrong@example.com',
          password: userData.password
        })
        .expect(401);
      
      expect(response.body).toHaveProperty('error', 'Invalid email or password.');
    });
    
    it('should reject login with invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: 'wrongpassword'
        })
        .expect(401);
      
      expect(response.body).toHaveProperty('error', 'Invalid email or password.');
    });
    
    it('should require email and password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error', 'Email and password are required.');
    });
  });
  
  describe('POST /api/auth/logout', () => {
    let token;
    
    // Get token from the main setup
    beforeAll(async () => {
      // Login with initialized user to get token
      const userData = {
        email: 'e1@gmail.com',
        password: 'test1234'
      };
      
      const response = await request(app)
        .post('/api/auth/login')
        .send(userData);
      
      token = response.body.token;
    });
    
    it('should logout authenticated user', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Logout successful.');
    });
    
    it('should reject logout without authentication', async () => {
      await request(app)
        .post('/api/auth/logout')
        .expect(401);
    });
  });
  
  describe('GET /api/auth/profile', () => {
    let token;
    
    // Get token from the main setup
    beforeAll(async () => {
      // Login with initialized user to get token
      const userData = {
        email: 'e1@gmail.com',
        password: 'test1234'
      };
      
      const response = await request(app)
        .post('/api/auth/login')
        .send(userData);
      
      token = response.body.token;
    });
    
    it('should get user profile for authenticated user', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      
      expect(response.body.user).toHaveProperty('email', 'e1@gmail.com');
      expect(response.body.user).toHaveProperty('roles', ['user', 'admin']);
      expect(response.body.user).toHaveProperty('balanceUSD', 312.5);
    });
    
    it('should reject profile request without authentication', async () => {
      await request(app)
        .get('/api/auth/profile')
        .expect(401);
    });
  });
});
