#!/usr/bin/env node
/**
 * Playwright-based Database Initialization Script
 * 
 * This script initializes the database with test data using browser automation
 * to ensure data is created through the actual application flow.
 * 
 * RULES:
 * - Users, products, plans: Created via Playwright browser automation
 * - Pending invoices: Created via Playwright (enforces MAX_PENDING_INVOICES = 3)
 * - Historical invoices (completed, expired, cancelled): Direct DB manipulation
 * 
 * Usage:
 *   node playwright-init/index.js [options]
 * 
 * Options:
 *   --headless       Run browser in headless mode (default: true)
 *   --no-headless    Run with visible browser for debugging
 *   --slow           Add delay between actions for debugging
 *   --users-only     Only create users
 *   --products-only  Only create products
 *   --payments-only  Only create historical payments (direct DB)
 *   --skip-payments  Skip payment/invoice creation
 */

const { initBrowser, closeBrowser, log } = require('./utils/browser');
const { login, logout, registerUser } = require('./modules/auth');
const { setupTestUsers } = require('./modules/users');
const { setupProducts } = require('./modules/products');
const { setupHistoricalPayments, createInvoicesForExpirationTesting } = require('./modules/payments');
const { createPendingInvoices } = require('./modules/invoices');
const { TEST_USERS, TEST_PRODUCTS, TEST_PLANS, DEFAULT_PASSWORD } = require('./config');

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
  headless: !args.includes('--no-headless'),
  slowMo: args.includes('--slow') ? 100 : 0,
  usersOnly: args.includes('--users-only'),
  productsOnly: args.includes('--products-only'),
  paymentsOnly: args.includes('--payments-only'),
  skipPayments: args.includes('--skip-payments')
};

/**
 * Ensure owner account exists (created via direct registration)
 */
async function ensureOwnerExists() {
  log('Ensuring owner account exists...');
  
  // Try to login as owner first
  const loginSuccess = await login(TEST_USERS.owner.email, TEST_USERS.owner.password);
  
  if (loginSuccess) {
    log('Owner account already exists', 'success');
    await logout();
    return true;
  }
  
  // Owner doesn't exist, need to create via direct DB
  // This is acceptable because owner is a special bootstrap account
  log('Owner account needs to be created via direct DB (bootstrap)', 'warn');
  
  const mongoose = require('mongoose');
  const bcrypt = require('bcrypt');
  const User = require('../models/User');
  
  const dbHost = process.env.DB_HOST || 'db';
  const dbName = process.env.DB_NAME || 'app_db';
  const mongoURI = `mongodb://${dbHost}:27017/${dbName}`;
  
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
  }
  
  const existingOwner = await User.findOne({ email: TEST_USERS.owner.email });
  if (existingOwner) {
    log('Owner already exists in DB', 'success');
    return true;
  }
  
  const passwordHash = await bcrypt.hash(TEST_USERS.owner.password, 10);
  const owner = new User({
    email: TEST_USERS.owner.email,
    passwordHash,
    displayName: TEST_USERS.owner.displayName,
    roles: ['owner', 'admin', 'user'],
    isActive: true,
    adminActive: true
  });
  
  await owner.save();
  log('Owner account created via direct DB', 'success');
  return true;
}

/**
 * Main initialization function
 */
async function initialize() {
  console.log('\n========================================');
  console.log('  Playwright Database Initialization');
  console.log('========================================\n');
  
  log(`Options: ${JSON.stringify(options)}`);
  
  try {
    // Initialize browser
    log('Initializing browser...');
    await initBrowser({
      headless: options.headless,
      slowMo: options.slowMo
    });
    
    // Ensure owner exists (bootstrap)
    await ensureOwnerExists();
    
    // Run selected initialization steps
    if (options.paymentsOnly) {
      // Only historical payments - requires users to exist
      log('Running payments-only initialization (historical only)...');
      const userEmails = TEST_USERS.users.map(u => u.email);
      await setupHistoricalPayments(userEmails);
    } else if (options.usersOnly) {
      // Only users
      log('Running users-only initialization...');
      await login(TEST_USERS.owner.email, TEST_USERS.owner.password);
      await setupTestUsers(TEST_USERS);
    } else if (options.productsOnly) {
      // Only products
      log('Running products-only initialization...');
      await login(TEST_USERS.owner.email, TEST_USERS.owner.password);
      await setupProducts(TEST_PRODUCTS, TEST_PLANS);
    } else {
      // Full initialization
      log('Running full initialization...');
      
      // Step 1: Create users via browser automation
      log('\n--- Step 1: Creating Users ---');
      await setupTestUsers(TEST_USERS);
      
      // Step 2: Login as owner and create products
      log('\n--- Step 2: Creating Products ---');
      await logout();
      await login(TEST_USERS.owner.email, TEST_USERS.owner.password);
      await setupProducts(TEST_PRODUCTS, TEST_PLANS);
      
      // Step 3: Create historical payments (direct DB - completed, expired, cancelled)
      if (!options.skipPayments) {
        log('\n--- Step 3: Creating Historical Payments (Direct DB) ---');
        const userEmails = TEST_USERS.users.map(u => u.email);
        await setupHistoricalPayments(userEmails);
        
        // Create some invoices for expiration testing
        const mongoose = require('mongoose');
        const User = require('../models/User');
        const firstUser = await User.findOne({ email: TEST_USERS.users[0].email });
        if (firstUser) {
          await createInvoicesForExpirationTesting(firstUser._id, 2);
        }
        
        // Step 4: Create pending invoices via Playwright (max 3 per user)
        log('\n--- Step 4: Creating Pending Invoices (Playwright) ---');
        // Login as first user and create pending invoices
        await logout();
        const testUser = TEST_USERS.users[0];
        const loginSuccess = await login(testUser.email, DEFAULT_PASSWORD);
        if (loginSuccess) {
          await createPendingInvoices(3, [25, 50, 100]); // Create up to 3 pending invoices
        } else {
          log(`Could not login as ${testUser.email} to create pending invoices`, 'warn');
        }
      }
    }
    
    log('\n========================================');
    log('  Initialization Complete!', 'success');
    log('========================================\n');
    
  } catch (error) {
    log(`Initialization failed: ${error.message}`, 'error');
    console.error(error);
    process.exit(1);
  } finally {
    // Close browser
    await closeBrowser();
    
    // Close database connection
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

// Run initialization
initialize().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
