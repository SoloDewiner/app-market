/**
 * Playwright Initialization Configuration
 * 
 * This file contains all configuration for the browser automation initialization.
 * Keep payment/invoice data here as it still uses direct DB manipulation.
 */

const BASE_URL = process.env.APP_URL || 'http://localhost:3000';

// Default password for all test users
const DEFAULT_PASSWORD = 'test1234';

// Test users configuration
const TEST_USERS = {
  owner: {
    email: 'owner@example.com',
    password: DEFAULT_PASSWORD,
    displayName: 'System Owner'
  },
  admins: [
    { email: 'admin1@example.com', displayName: 'Admin One', isActive: true },
    { email: 'admin2@example.com', displayName: 'Admin Two', isActive: true },
    { email: 'admin3@example.com', displayName: 'Admin Three', isActive: false }
  ],
  users: [
    { email: 'user1@example.com', displayName: 'User One', isActive: true },
    { email: 'user2@example.com', displayName: 'User Two', isActive: true },
    { email: 'user3@example.com', displayName: 'User Three', isActive: true },
    { email: 'user4@example.com', displayName: 'User Four', isActive: false },
    { email: 'user5@example.com', displayName: 'User Five', isActive: true }
  ]
};

// Test products configuration
const TEST_PRODUCTS = [
  {
    name: 'Premium Analytics Suite',
    username: 'analytics-suite',
    description: 'Advanced analytics and reporting tools for businesses. Track KPIs, generate custom reports, and gain actionable insights.',
    productType: 'application',
    status: 'active',
    isPublic: true,
    category: 'Productivity'
  },
  {
    name: 'Cloud Storage Pro',
    username: 'cloud-storage-pro',
    description: 'Secure cloud storage with advanced collaboration features. Share files, collaborate in real-time, and keep your data safe.',
    productType: 'service',
    status: 'active',
    isPublic: true,
    category: 'Storage'
  },
  {
    name: 'Mobile App Development Course',
    username: 'mobile-dev-course',
    description: 'Comprehensive course on mobile app development for iOS and Android. Learn React Native, Swift, and Kotlin from industry experts.',
    productType: 'digital_content',
    status: 'active',
    isPublic: true,
    category: 'Education'
  },
  {
    name: 'AI Content Generator API',
    username: 'ai-content-api',
    description: 'Powerful AI-powered API for generating high-quality content, images, and code. Integrate cutting-edge AI into your applications.',
    productType: 'api_access',
    status: 'active',
    isPublic: true,
    category: 'AI & Machine Learning'
  }
];

// Test plans configuration (per product)
const TEST_PLANS = {
  'analytics-suite': [
    { name: 'Basic', planId: 'analytics-basic', amount: 9.99, billingCycle: 'monthly', isRecommended: false },
    { name: 'Professional', planId: 'analytics-pro', amount: 29.99, billingCycle: 'monthly', isRecommended: true },
    { name: 'Enterprise', planId: 'analytics-enterprise', amount: 99.99, billingCycle: 'monthly', isRecommended: false }
  ],
  'cloud-storage-pro': [
    { name: 'Starter', planId: 'storage-starter', amount: 4.99, billingCycle: 'monthly', isRecommended: false },
    { name: 'Plus', planId: 'storage-plus', amount: 14.99, billingCycle: 'monthly', isRecommended: true },
    { name: 'Business', planId: 'storage-business', amount: 49.99, billingCycle: 'monthly', isRecommended: false }
  ],
  'mobile-dev-course': [
    { name: 'Full Course', planId: 'course-full', amount: 199.99, billingCycle: 'one_time', isRecommended: true }
  ],
  'ai-content-api': [
    { name: 'Free Tier', planId: 'ai-free', amount: 0, billingCycle: 'monthly', isRecommended: false },
    { name: 'Pro', planId: 'ai-pro', amount: 49.99, billingCycle: 'monthly', isRecommended: true },
    { name: 'Scale', planId: 'ai-scale', amount: 199.99, billingCycle: 'monthly', isRecommended: false }
  ]
};

module.exports = {
  BASE_URL,
  DEFAULT_PASSWORD,
  TEST_USERS,
  TEST_PRODUCTS,
  TEST_PLANS
};
