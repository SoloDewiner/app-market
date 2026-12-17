const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const ProductPlan = require('../models/ProductPlan');
const ProductSubscription = require('../models/ProductSubscription');
const UsageTracking = require('../models/UsageTracking');

describe('Usage Tracking Model and Methods', () => {
  let testUser, testProduct, testPlan, testSubscription;

  beforeAll(async () => {
    // Clean up existing test data
    await User.deleteMany({ email: { $regex: /usagetest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Usage Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Usage Test Plan/ } });
    await ProductSubscription.deleteMany({});
    await UsageTracking.deleteMany({});

    // Create test user
    const user = new User({
      username: 'usagetestuser',
      email: 'usagetestuser@example.com',
      password: 'password123',
      role: 'user',
      isActive: true
    });
    testUser = await user.save();

    // Create test product
    const product = new Product({
      name: 'Usage Test Product',
      productId: 'usage-test-product',
      type: 'application',
      createdBy: testUser._id
    });
    testProduct = await product.save();

    // Create test plan with usage limits
    const plan = new ProductPlan({
      name: 'Usage Test Plan',
      planId: 'usage-test-plan',
      productId: testProduct._id,
      pricing: {
        amount: 19.99,
        currency: 'USD',
        billingCycle: 'monthly'
      },
      usageLimits: [
        { type: 'api_calls', value: 1000, unit: 'requests', period: 'monthly' },
        { type: 'storage', value: 5, unit: 'GB', period: 'total' },
        { type: 'bandwidth', value: 100, unit: 'GB', period: 'monthly' }
      ]
    });
    testPlan = await plan.save();

    // Create test subscription
    const subscription = new ProductSubscription({
      userId: testUser._id,
      productId: testProduct._id,
      planId: testPlan._id,
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    });
    testSubscription = await subscription.save();
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: { $regex: /usagetest.*@example\.com/ } });
    await Product.deleteMany({ name: { $regex: /Usage Test Product/ } });
    await ProductPlan.deleteMany({ name: { $regex: /Usage Test Plan/ } });
    await ProductSubscription.deleteMany({});
    await UsageTracking.deleteMany({});
  });

  describe('UsageTracking.trackUsage()', () => {
    it('should track API call usage', async () => {
      const usageData = {
        subscriptionId: testSubscription._id,
        eventType: 'api_call',
        quantity: 10,
        metadata: {
          endpoint: '/api/test',
          method: 'GET',
          responseTime: 150,
          statusCode: 200
        }
      };

      const usage = await UsageTracking.trackUsage(usageData);

      expect(usage).toBeTruthy();
      expect(usage.subscriptionId.toString()).toBe(testSubscription._id.toString());
      expect(usage.eventType).toBe('api_call');
      expect(usage.quantity).toBe(10);
      expect(usage.metadata.endpoint).toBe('/api/test');
      expect(usage.timestamp).toBeInstanceOf(Date);
    });

    it('should track storage usage', async () => {
      const usageData = {
        subscriptionId: testSubscription._id,
        eventType: 'storage',
        quantity: 0.5, // 0.5 GB
        metadata: {
          fileType: 'image',
          fileName: 'test.jpg',
          fileSize: 524288000 // 500MB in bytes
        }
      };

      const usage = await UsageTracking.trackUsage(usageData);

      expect(usage.eventType).toBe('storage');
      expect(usage.quantity).toBe(0.5);
      expect(usage.metadata.fileType).toBe('image');
    });

    it('should track bandwidth usage', async () => {
      const usageData = {
        subscriptionId: testSubscription._id,
        eventType: 'bandwidth',
        quantity: 2.5, // 2.5 GB
        metadata: {
          direction: 'outbound',
          contentType: 'video/mp4'
        }
      };

      const usage = await UsageTracking.trackUsage(usageData);

      expect(usage.eventType).toBe('bandwidth');
      expect(usage.quantity).toBe(2.5);
      expect(usage.metadata.direction).toBe('outbound');
    });

    it('should handle custom event types', async () => {
      const usageData = {
        subscriptionId: testSubscription._id,
        eventType: 'custom_action',
        quantity: 1,
        metadata: {
          actionType: 'report_generation',
          reportId: 'report_123'
        }
      };

      const usage = await UsageTracking.trackUsage(usageData);

      expect(usage.eventType).toBe('custom_action');
      expect(usage.metadata.actionType).toBe('report_generation');
    });
  });

  describe('UsageTracking.getUsageSummary()', () => {
    beforeAll(async () => {
      // Create some test usage data
      const usageData = [
        {
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 100,
          timestamp: new Date()
        },
        {
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 150,
          timestamp: new Date()
        },
        {
          subscriptionId: testSubscription._id,
          eventType: 'storage',
          quantity: 1.5,
          timestamp: new Date()
        },
        {
          subscriptionId: testSubscription._id,
          eventType: 'bandwidth',
          quantity: 5.2,
          timestamp: new Date()
        }
      ];

      for (const data of usageData) {
        await UsageTracking.trackUsage(data);
      }
    });

    it('should get usage summary for current period', async () => {
      const summary = await UsageTracking.getUsageSummary(testSubscription._id);

      expect(summary).toHaveProperty('totalUsage');
      expect(summary).toHaveProperty('usageByType');
      expect(summary).toHaveProperty('period');

      expect(summary.usageByType.api_call).toBeGreaterThan(0);
      expect(summary.usageByType.storage).toBeGreaterThan(0);
      expect(summary.usageByType.bandwidth).toBeGreaterThan(0);
    });

    it('should get usage summary for specific date range', async () => {
      const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
      const endDate = new Date();

      const summary = await UsageTracking.getUsageSummary(
        testSubscription._id,
        startDate,
        endDate
      );

      expect(summary.period.start).toEqual(startDate);
      expect(summary.period.end).toEqual(endDate);
      expect(summary.totalUsage).toBeGreaterThan(0);
    });

    it('should return empty summary for subscription with no usage', async () => {
      // Create a new subscription with no usage
      const newSubscription = new ProductSubscription({
        userId: testUser._id,
        productId: testProduct._id,
        planId: testPlan._id,
        status: 'active'
      });
      const savedSubscription = await newSubscription.save();

      const summary = await UsageTracking.getUsageSummary(savedSubscription._id);

      expect(summary.totalUsage).toBe(0);
      expect(Object.keys(summary.usageByType)).toHaveLength(0);

      // Clean up
      await ProductSubscription.findByIdAndDelete(savedSubscription._id);
    });

    it('should handle invalid subscription ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const summary = await UsageTracking.getUsageSummary(fakeId);

      expect(summary.totalUsage).toBe(0);
      expect(Object.keys(summary.usageByType)).toHaveLength(0);
    });
  });

  describe('Usage Limit Checking', () => {
    it('should check if usage exceeds limits', async () => {
      // Track usage that exceeds the API call limit (1000)
      await UsageTracking.trackUsage({
        subscriptionId: testSubscription._id,
        eventType: 'api_call',
        quantity: 1200 // Exceeds the 1000 limit
      });

      const summary = await UsageTracking.getUsageSummary(testSubscription._id);
      
      // Check if API calls exceed the limit
      expect(summary.usageByType.api_call).toBeGreaterThan(1000);
    });

    it('should track cumulative usage correctly', async () => {
      // Track multiple small usage events
      for (let i = 0; i < 10; i++) {
        await UsageTracking.trackUsage({
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 50
        });
      }

      const summary = await UsageTracking.getUsageSummary(testSubscription._id);
      
      // Should include all previous usage plus the new 500 calls
      expect(summary.usageByType.api_call).toBeGreaterThan(500);
    });
  });

  describe('Usage Analytics', () => {
    it('should provide usage trends over time', async () => {
      // Create usage data over different days
      const dates = [
        new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        new Date() // today
      ];

      for (const date of dates) {
        await UsageTracking.trackUsage({
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 100,
          timestamp: date
        });
      }

      const summary = await UsageTracking.getUsageSummary(
        testSubscription._id,
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        new Date()
      );

      expect(summary.totalUsage).toBeGreaterThan(0);
      expect(summary.usageByType.api_call).toBeGreaterThan(0);
    });

    it('should handle metadata aggregation', async () => {
      // Track usage with different metadata
      const usageEvents = [
        {
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 10,
          metadata: { endpoint: '/api/users', method: 'GET' }
        },
        {
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 5,
          metadata: { endpoint: '/api/users', method: 'POST' }
        },
        {
          subscriptionId: testSubscription._id,
          eventType: 'api_call',
          quantity: 8,
          metadata: { endpoint: '/api/products', method: 'GET' }
        }
      ];

      for (const event of usageEvents) {
        await UsageTracking.trackUsage(event);
      }

      // Verify all events were tracked
      const allUsage = await UsageTracking.find({
        subscriptionId: testSubscription._id,
        eventType: 'api_call'
      }).sort({ timestamp: -1 }).limit(3);

      expect(allUsage).toHaveLength(3);
      expect(allUsage[0].metadata.endpoint).toBeDefined();
      expect(allUsage[0].metadata.method).toBeDefined();
    });
  });

  describe('Performance and Edge Cases', () => {
    it('should handle large quantities', async () => {
      const largeQuantity = 1000000; // 1 million

      const usage = await UsageTracking.trackUsage({
        subscriptionId: testSubscription._id,
        eventType: 'data_processing',
        quantity: largeQuantity,
        metadata: { batchId: 'batch_001' }
      });

      expect(usage.quantity).toBe(largeQuantity);
    });

    it('should handle decimal quantities', async () => {
      const decimalQuantity = 123.456;

      const usage = await UsageTracking.trackUsage({
        subscriptionId: testSubscription._id,
        eventType: 'storage',
        quantity: decimalQuantity,
        metadata: { unit: 'GB' }
      });

      expect(usage.quantity).toBe(decimalQuantity);
    });

    it('should handle missing metadata gracefully', async () => {
      const usage = await UsageTracking.trackUsage({
        subscriptionId: testSubscription._id,
        eventType: 'api_call',
        quantity: 1
        // No metadata provided
      });

      expect(usage.metadata).toEqual({});
    });

    it('should validate required fields', async () => {
      try {
        await UsageTracking.trackUsage({
          // Missing subscriptionId
          eventType: 'api_call',
          quantity: 1
        });
        fail('Should have thrown validation error');
      } catch (error) {
        expect(error.name).toBe('ValidationError');
      }

      try {
        await UsageTracking.trackUsage({
          subscriptionId: testSubscription._id,
          // Missing eventType
          quantity: 1
        });
        fail('Should have thrown validation error');
      } catch (error) {
        expect(error.name).toBe('ValidationError');
      }

      try {
        await UsageTracking.trackUsage({
          subscriptionId: testSubscription._id,
          eventType: 'api_call'
          // Missing quantity
        });
        fail('Should have thrown validation error');
      } catch (error) {
        expect(error.name).toBe('ValidationError');
      }
    });
  });
});
