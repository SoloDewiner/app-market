/**
 * Payments Module for Playwright Initialization
 * 
 * IMPORTANT RULES:
 * 1. PENDING invoices MUST be created via Playwright browser automation
 *    - This ensures the MAX_PENDING_INVOICES limit (3) is enforced
 *    - This creates realistic test scenarios
 * 2. COMPLETED, EXPIRED, CANCELLED invoices can use direct DB manipulation
 *    - These are historical records that don't need real payment processing
 * 
 * Invoice expiration: Invoices expire 3 days after creation (INVOICE_EXPIRY_DAYS = 3)
 */

const mongoose = require('mongoose');

// Constants matching backend/controllers/paymentController.js
const MAX_PENDING_INVOICES = 3;
const INVOICE_EXPIRY_DAYS = 3;

// These will be loaded dynamically to avoid issues when running standalone
let Payment = null;
let ProductSubscription = null;
let User = null;
let ProductPlan = null;

/**
 * Initialize database models
 */
async function initModels() {
  if (!Payment) {
    Payment = require('../../models/Payment');
    ProductSubscription = require('../../models/ProductSubscription');
    User = require('../../models/User');
    ProductPlan = require('../../models/ProductPlan');
  }
}

/**
 * Connect to database
 */
async function connectDB() {
  const dbHost = process.env.DB_HOST || 'db';
  const dbName = process.env.DB_NAME || 'app_db';
  const mongoURI = `mongodb://${dbHost}:27017/${dbName}`;
  
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('📘 Connected to database for payment initialization');
  }
  
  await initModels();
}

/**
 * Create a subscription record directly in DB
 */
async function createSubscription(userId, planId, productId, options = {}) {
  await connectDB();
  
  const {
    status = 'active',
    startDate = new Date(),
    billingCycle = 'monthly'
  } = options;
  
  // Calculate end date based on billing cycle
  const endDate = new Date(startDate);
  switch (billingCycle) {
    case 'daily': endDate.setDate(endDate.getDate() + 1); break;
    case 'weekly': endDate.setDate(endDate.getDate() + 7); break;
    case 'monthly': endDate.setMonth(endDate.getMonth() + 1); break;
    case 'quarterly': endDate.setMonth(endDate.getMonth() + 3); break;
    case 'yearly': endDate.setFullYear(endDate.getFullYear() + 1); break;
    default: endDate.setMonth(endDate.getMonth() + 1);
  }
  
  const subscription = new ProductSubscription({
    userId,
    planId,
    productId,
    status,
    startDate,
    endDate,
    billing: {
      cycle: billingCycle,
      nextBillingDate: endDate,
      lastBillingDate: startDate
    }
  });
  
  await subscription.save();
  console.log(`✅ Created subscription for user ${userId}`);
  return subscription;
}

/**
 * Create a payment/invoice record directly in DB
 */
async function createPayment(userId, options = {}) {
  await connectDB();
  
  const {
    type = 'deposit',
    status = 'completed',
    sourceAmount = 10,
    sourceCurrency = 'USD',
    targetAmount = null,
    targetCurrency = 'USD',
    description = 'Test payment',
    expireAt = null,
    createdAt = new Date()
  } = options;
  
  // Generate transaction ID
  const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Calculate expire date if not provided (3 days from creation for pending)
  let expireDate = expireAt;
  if (!expireDate && ['new', 'pending', 'pending_internal'].includes(status)) {
    expireDate = new Date(createdAt);
    expireDate.setDate(expireDate.getDate() + 3);
  }
  
  const payment = new Payment({
    userId,
    transactionId,
    type,
    status,
    sourceAmount,
    sourceCurrency,
    targetAmount: targetAmount || sourceAmount,
    targetCurrency,
    description,
    expireAt: expireDate,
    createdAt,
    completedAt: status === 'completed' ? createdAt : null
  });
  
  await payment.save();
  console.log(`✅ Created ${status} payment for user ${userId}: $${sourceAmount}`);
  return payment;
}

/**
 * Create historical invoices for a user (completed, expired, cancelled only)
 * NOTE: This does NOT create pending invoices - those must be created via Playwright
 * 
 * @param {ObjectId} userId - User ID
 * @param {number} completedCount - Number of completed invoices
 * @param {number} expiredCount - Number of expired invoices  
 * @param {number} cancelledCount - Number of cancelled invoices
 * @param {number} daysBack - How far back to spread the invoices
 */
async function createHistoricalInvoices(userId, completedCount = 5, expiredCount = 2, cancelledCount = 1, daysBack = 90) {
  await connectDB();
  
  const invoices = [];
  const amounts = [10, 25, 50, 75, 100, 150, 200, 250, 500];
  
  // Create completed invoices
  for (let i = 0; i < completedCount; i++) {
    const randomDays = Math.floor(Math.random() * daysBack) + INVOICE_EXPIRY_DAYS + 1;
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - randomDays);
    
    const amount = amounts[Math.floor(Math.random() * amounts.length)];
    const completedAt = new Date(createdAt);
    completedAt.setHours(completedAt.getHours() + Math.floor(Math.random() * 24));
    
    const invoice = await createPayment(userId, {
      type: 'deposit',
      status: 'completed',
      sourceAmount: amount,
      description: `Deposit - completed`,
      createdAt,
      completedAt
    });
    invoices.push(invoice);
  }
  
  // Create expired invoices (status='expired', expireAt in the past)
  for (let i = 0; i < expiredCount; i++) {
    const randomDays = Math.floor(Math.random() * (daysBack - INVOICE_EXPIRY_DAYS)) + INVOICE_EXPIRY_DAYS + 1;
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - randomDays);
    
    const expireAt = new Date(createdAt);
    expireAt.setDate(expireAt.getDate() + INVOICE_EXPIRY_DAYS);
    
    const amount = amounts[Math.floor(Math.random() * amounts.length)];
    
    const invoice = await createPayment(userId, {
      type: 'deposit',
      status: 'expired', // Directly set as expired since it's historical
      sourceAmount: amount,
      description: `Deposit - expired`,
      createdAt,
      expireAt
    });
    invoices.push(invoice);
  }
  
  // Create cancelled invoices
  for (let i = 0; i < cancelledCount; i++) {
    const randomDays = Math.floor(Math.random() * daysBack) + 1;
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - randomDays);
    
    const amount = amounts[Math.floor(Math.random() * amounts.length)];
    
    const invoice = await createPayment(userId, {
      type: 'deposit',
      status: 'cancelled',
      sourceAmount: amount,
      description: `Deposit - cancelled`,
      createdAt
    });
    invoices.push(invoice);
  }
  
  console.log(`✅ Created ${invoices.length} historical invoices for user ${userId} (${completedCount} completed, ${expiredCount} expired, ${cancelledCount} cancelled)`);
  return invoices;
}

/**
 * Setup historical payments for all users (direct DB)
 * NOTE: This only creates completed/expired/cancelled invoices
 * Pending invoices must be created via Playwright
 */
async function setupHistoricalPayments(userEmails) {
  await connectDB();
  
  console.log('=== Setting up historical payments (direct DB) ===');
  
  // Get user IDs from emails
  const users = await User.find({ email: { $in: userEmails } });
  
  for (const user of users) {
    // Create historical invoices (no pending!)
    await createHistoricalInvoices(
      user._id,
      5,  // completed
      2,  // expired
      1,  // cancelled
      90  // days back
    );
  }
  
  console.log('=== Historical payments setup complete ===');
}

/**
 * Create invoices that SHOULD be expired (for testing expiration flow)
 * These are created with status='pending' but expireAt in the past
 * The backend should mark them as expired when fetched
 */
async function createInvoicesForExpirationTesting(userId, count = 2) {
  await connectDB();
  
  const invoices = [];
  
  for (let i = 0; i < count; i++) {
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - 10); // 10 days ago
    
    const expireAt = new Date(createdAt);
    expireAt.setDate(expireAt.getDate() + INVOICE_EXPIRY_DAYS); // 7 days ago (expired)
    
    const invoice = await createPayment(userId, {
      type: 'deposit',
      status: 'pending', // Backend should mark as expired when fetched
      sourceAmount: Math.floor(Math.random() * 50) + 20,
      description: `Test invoice for expiration #${i + 1}`,
      createdAt,
      expireAt
    });
    
    invoices.push(invoice);
  }
  
  console.log(`✅ Created ${count} invoices for expiration testing (user ${userId})`);
  return invoices;
}

/**
 * Get count of pending invoices for a user
 */
async function getPendingInvoiceCount(userId) {
  await connectDB();
  
  const count = await Payment.countDocuments({
    userId: typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId,
    status: { $in: ['new', 'pending', 'pending_internal'] }
  });
  
  return count;
}

module.exports = {
  connectDB,
  createSubscription,
  createPayment,
  createHistoricalInvoices,
  setupHistoricalPayments,
  createInvoicesForExpirationTesting,
  getPendingInvoiceCount,
  MAX_PENDING_INVOICES,
  INVOICE_EXPIRY_DAYS
};
