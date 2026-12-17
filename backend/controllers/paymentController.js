const Payment = require('../models/Payment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { NOTIFICATION_CODES } = require('../models/Notification');
const plisioService = require('../services/plisioService');

// Constants
const MIN_FUND_AMOUNT = 5;
const MAX_FUND_AMOUNT = 1000;
const MAX_PENDING_INVOICES = 3;
const INVOICE_EXPIRY_DAYS = 3;

/**
 * Get user balance
 */
exports.getBalance = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate balance from completed payments
    const balance = await user.calculateBalance();

    res.json({
      balance: balance,
      currency: 'USD'
    });
  } catch (error) {
    console.error('Error getting balance:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
};

/**
 * Calculate fee for adding funds
 */
exports.calculateFee = async (req, res) => {
  try {
    const { amount } = req.query;

    if (!amount || isNaN(amount)) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const parsedAmount = parseFloat(amount);

    if (parsedAmount < MIN_FUND_AMOUNT || parsedAmount > MAX_FUND_AMOUNT) {
      return res.status(400).json({ 
        error: `Amount must be between $${MIN_FUND_AMOUNT} and $${MAX_FUND_AMOUNT}` 
      });
    }

    const feeCalculation = plisioService.calculateAddFundsFee(parsedAmount);

    res.json(feeCalculation);
  } catch (error) {
    console.error('Error calculating fee:', error);
    res.status(500).json({ error: 'Failed to calculate fee' });
  }
};

/**
 * Create a new invoice for adding funds
 */
exports.createInvoice = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body;

    // Validate amount
    if (!amount || isNaN(amount)) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const parsedAmount = parseFloat(amount);

    if (parsedAmount < MIN_FUND_AMOUNT || parsedAmount > MAX_FUND_AMOUNT) {
      return res.status(400).json({ 
        error: `Amount must be between $${MIN_FUND_AMOUNT} and $${MAX_FUND_AMOUNT}` 
      });
    }

    // Expire old invoices for this user before checking pending count
    console.log(`[DEBUG] Expiring old invoices for user: ${userId}`);
    const expiredCount = await Payment.expireOldInvoices(userId);
    console.log(`[DEBUG] Expired ${expiredCount} invoices`);

    // Check pending invoices count
    const pendingCount = await Payment.getPendingCount(userId);
    console.log(`[DEBUG] User has ${pendingCount} pending invoices after expiration`);
    
    if (pendingCount >= MAX_PENDING_INVOICES) {
      return res.status(400).json({ 
        error: `You have reached the maximum of ${MAX_PENDING_INVOICES} pending invoices. Please wait for existing invoices to complete or expire.` 
      });
    }

    // Get user details
    const user = await User.findById(userId).select('email displayName');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate fees
    const feeCalculation = plisioService.calculateAddFundsFee(parsedAmount);

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${userId.toString().slice(-6)}`;
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Calculate expiration date
    const expireAt = new Date();
    expireAt.setDate(expireAt.getDate() + INVOICE_EXPIRY_DAYS);

    // Create payment record in database (without Plisio for now)
    const payment = new Payment({
      userId,
      transactionId,
      plisioTxnId: null, // Will be set when user pays
      invoiceUrl: null, // Will be generated when user clicks pay
      type: 'payment',
      status: 'pending',
      sourceAmount: parsedAmount,
      sourceCurrency: 'USD',
      cryptoAmount: 0,
      cryptoCurrency: 'BTC',
      feeAmount: feeCalculation.feeAmount,
      feePercentage: feeCalculation.feePercentage,
      totalAmount: feeCalculation.totalAmount,
      invoiceCommission: '0',
      invoiceSum: '0',
      invoiceTotalSum: '0',
      method: 'Cryptocurrency',
      description: `Add $${parsedAmount} to account`,
      orderNumber,
      walletHash: null,
      qrCode: null,
      expectedConfirmations: 1,
      sourceRate: null,
      verifyHash: null,
      expireAt
    });

    await payment.save();

    res.status(201).json({
      message: 'Invoice created successfully',
      payment: {
        id: payment._id,
        transactionId: payment.transactionId,
        invoiceUrl: payment.invoiceUrl,
        amount: payment.sourceAmount,
        totalAmount: payment.totalAmount,
        feeAmount: payment.feeAmount,
        currency: payment.sourceCurrency,
        cryptoCurrency: payment.cryptoCurrency,
        cryptoAmount: payment.cryptoAmount,
        status: payment.status,
        expireAt: payment.expireAt,
        qrCode: payment.qrCode,
        walletHash: payment.walletHash
      }
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to create invoice' 
    });
  }
};

/**
 * Get payment history with pagination and search
 */
exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 10,
      search = '',
      type = '',
      status = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Expire old invoices for this user before fetching history
    await Payment.expireOldInvoices(userId);

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Build query
    const query = { userId };

    // Search by transaction ID or description
    if (search) {
      query.$or = [
        { transactionId: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { orderNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by type
    if (type) {
      query.type = type;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute query
    const [payments, totalCount] = await Promise.all([
      Payment.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Payment.countDocuments(query)
    ]);

    // Get statistics
    const stats = await Payment.getUserStats(userId);

    res.json({
      payments,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalCount / limitNum),
        totalItems: totalCount,
        itemsPerPage: limitNum
      },
      stats
    });
  } catch (error) {
    console.error('Error getting payment history:', error);
    res.status(500).json({ error: 'Failed to get payment history' });
  }
};

/**
 * Get payment statistics
 */
exports.getPaymentStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Expire old invoices for this user before calculating stats
    await Payment.expireOldInvoices(userId);
    
    const stats = await Payment.getUserStats(userId);

    res.json(stats);
  } catch (error) {
    console.error('Error getting payment stats:', error);
    res.status(500).json({ error: 'Failed to get payment statistics' });
  }
};

/**
 * Get single payment/invoice details
 * Admin/Owner can view any user's payment by providing userId query param
 * Security: Only active admins/owner can view other users' payments
 */
exports.getPaymentDetails = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { id } = req.params;
    const { userId: targetUserId } = req.query;
    const isOwner = req.user.roles?.includes('owner');
    const isAdmin = req.user.roles?.includes('admin');
    const isActiveAdmin = isAdmin && req.user.adminActive !== false;

    // Determine which user's payment to fetch
    let queryUserId = currentUserId;
    
    // Security checks for viewing other users' payments
    if (targetUserId && targetUserId !== currentUserId) {
      // Only owner or active admins can view other users' payments
      if (!isOwner && !isActiveAdmin) {
        return res.status(403).json({ 
          error: 'You do not have permission to view this payment',
          code: 'UNAUTHORIZED_ACCESS'
        });
      }
      
      // Additional security: If admin (not owner), verify target is not admin/owner
      if (isActiveAdmin && !isOwner) {
        const User = require('../models/User');
        const targetUser = await User.findById(targetUserId);
        if (targetUser && (targetUser.roles.includes('admin') || targetUser.roles.includes('owner'))) {
          return res.status(403).json({ 
            error: 'Admins cannot view other admins\' or owner\'s payment details',
            code: 'ADMIN_RESTRICTION'
          });
        }
      }
      
      queryUserId = targetUserId;
    }

    // Expire old invoices for the target user before fetching details
    await Payment.expireOldInvoices(queryUserId);

    const payment = await Payment.findOne({ _id: id, userId: queryUserId });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({ payment });
  } catch (error) {
    console.error('Error getting payment details:', error);
    res.status(500).json({ error: 'Failed to get payment details' });
  }
};

/**
 * Cancel a pending invoice
 */
exports.cancelInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const payment = await Payment.findOne({ _id: id, userId });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (!payment.canBeCancelled()) {
      return res.status(400).json({ 
        error: 'Only pending invoices can be cancelled' 
      });
    }

    payment.status = 'cancelled';
    await payment.save();

    res.json({
      message: 'Invoice cancelled successfully',
      payment
    });
  } catch (error) {
    console.error('Error cancelling invoice:', error);
    res.status(500).json({ error: 'Failed to cancel invoice' });
  }
};

/**
 * Format date to UTC string for consistent timezone display
 */
const formatDateUTC = (date) => {
  if (!date) return 'N/A';
  const d = new Date(date);
  return d.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
};

/**
 * Draw a horizontal line in PDF
 */
const drawLine = (doc, y, color = '#E2E8F0') => {
  doc
    .strokeColor(color)
    .lineWidth(1)
    .moveTo(40, y)
    .lineTo(doc.page.width - 40, y)
    .stroke();
};

/**
 * Draw a section header with underline
 */
const drawSectionHeader = (doc, title) => {
  doc
    .fontSize(14)
    .fillColor('#1E293B')
    .font('Helvetica-Bold')
    .text(title)
    .moveDown(0.3);
  drawLine(doc, doc.y, '#3B82F6');
  doc.moveDown(0.5);
  doc.font('Helvetica');
};

/**
 * Draw a key-value row
 */
const drawKeyValue = (doc, key, value, options = {}) => {
  const { bold = false, color = '#475569' } = options;
  doc
    .fontSize(11)
    .fillColor('#64748B')
    .text(`${key}: `, { continued: true })
    .fillColor(color)
    .font(bold ? 'Helvetica-Bold' : 'Helvetica')
    .text(value)
    .font('Helvetica');
};

/**
 * Download invoice receipt
 */
exports.downloadReceipt = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const payment = await Payment.findOne({ _id: id, userId });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Get user details
    const user = await User.findById(userId).select('email displayName');

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${payment.orderNumber || payment.transactionId}.pdf"`);

    doc.pipe(res);

    // Header with background
    doc
      .rect(0, 0, doc.page.width, 100)
      .fill('#1E293B');

    doc
      .fontSize(24)
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .text('AppMarket', 50, 35)
      .fontSize(12)
      .font('Helvetica')
      .fillColor('#94A3B8')
      .text('Invoice Receipt', 50, 65);

    // Status badge on the right
    const statusColors = {
      completed: '#10B981',
      pending: '#F59E0B',
      expired: '#EF4444',
      cancelled: '#6B7280',
      error: '#EF4444',
      new: '#3B82F6'
    };
    const statusColor = statusColors[payment.status] || '#6B7280';
    
    doc
      .roundedRect(doc.page.width - 150, 40, 100, 25, 5)
      .fill(statusColor);
    doc
      .fontSize(10)
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .text(payment.status.toUpperCase(), doc.page.width - 150, 48, { width: 100, align: 'center' });

    doc.y = 130;
    doc.font('Helvetica');

    // Invoice Details Box
    doc
      .roundedRect(50, doc.y, doc.page.width - 100, 80, 5)
      .fillAndStroke('#F8FAFC', '#E2E8F0');

    doc.y += 15;
    doc.x = 70;

    doc
      .fontSize(10)
      .fillColor('#64748B')
      .text('Invoice ID', 70, doc.y)
      .fontSize(11)
      .fillColor('#1E293B')
      .font('Helvetica-Bold')
      .text(payment.orderNumber || payment.transactionId, 70, doc.y + 12);

    doc
      .fontSize(10)
      .fillColor('#64748B')
      .font('Helvetica')
      .text('Transaction ID', 250, doc.y - 12)
      .fontSize(11)
      .fillColor('#1E293B')
      .font('Helvetica-Bold')
      .text(payment.transactionId, 250, doc.y);

    doc.y += 50;
    doc.font('Helvetica');

    // Timestamps Section
    drawSectionHeader(doc, 'Timeline');
    
    drawKeyValue(doc, 'Created', formatDateUTC(payment.createdAt));
    if (payment.completedAt) {
      drawKeyValue(doc, 'Completed', formatDateUTC(payment.completedAt), { color: '#10B981' });
    }
    if (payment.expireAt && ['new', 'pending', 'expired'].includes(payment.status)) {
      const expireColor = payment.status === 'expired' ? '#EF4444' : '#F59E0B';
      drawKeyValue(doc, payment.status === 'expired' ? 'Expired' : 'Expires', formatDateUTC(payment.expireAt), { color: expireColor });
    }
    doc.moveDown();

    // Billing Information
    drawSectionHeader(doc, 'Billing Information');
    drawKeyValue(doc, 'Name', user.displayName || user.email);
    drawKeyValue(doc, 'Email', user.email);
    doc.moveDown();

    // Payment Details
    drawSectionHeader(doc, 'Payment Details');
    drawKeyValue(doc, 'Description', payment.description);
    drawKeyValue(doc, 'Type', payment.type.charAt(0).toUpperCase() + payment.type.slice(1));
    drawKeyValue(doc, 'Method', payment.method);
    doc.moveDown(0.5);

    // Amount breakdown table
    const tableTop = doc.y;
    const tableLeft = 50;
    const tableWidth = doc.page.width - 100;
    
    // Table header
    doc
      .rect(tableLeft, tableTop, tableWidth, 25)
      .fill('#F1F5F9');
    
    doc
      .fontSize(10)
      .fillColor('#475569')
      .font('Helvetica-Bold')
      .text('Item', tableLeft + 15, tableTop + 8)
      .text('Amount', tableLeft + tableWidth - 100, tableTop + 8, { width: 85, align: 'right' });

    // Table rows
    let rowY = tableTop + 25;
    const rowHeight = 22;

    // Base amount
    doc
      .rect(tableLeft, rowY, tableWidth, rowHeight)
      .fillAndStroke('#FFFFFF', '#E2E8F0');
    doc
      .fontSize(10)
      .fillColor('#475569')
      .font('Helvetica')
      .text('Base Amount', tableLeft + 15, rowY + 6)
      .text(`$${payment.sourceAmount.toFixed(2)} ${payment.sourceCurrency}`, tableLeft + tableWidth - 100, rowY + 6, { width: 85, align: 'right' });

    rowY += rowHeight;

    // Fees
    doc
      .rect(tableLeft, rowY, tableWidth, rowHeight)
      .fillAndStroke('#FFFFFF', '#E2E8F0');
    doc
      .text(`Service Fee (${payment.feePercentage}%)`, tableLeft + 15, rowY + 6)
      .text(`$${payment.feeAmount.toFixed(2)}`, tableLeft + tableWidth - 100, rowY + 6, { width: 85, align: 'right' });

    rowY += rowHeight;

    // Total
    doc
      .rect(tableLeft, rowY, tableWidth, rowHeight + 5)
      .fill('#1E293B');
    doc
      .fontSize(11)
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .text('Total', tableLeft + 15, rowY + 8)
      .text(`$${payment.totalAmount.toFixed(2)} ${payment.sourceCurrency}`, tableLeft + tableWidth - 100, rowY + 8, { width: 85, align: 'right' });

    doc.y = rowY + rowHeight + 25;
    doc.font('Helvetica');

    // Crypto Details - Only show for non-subscription payments that use cryptocurrency
    const isCryptoPayment = payment.method && (
      payment.method.toLowerCase() === 'cryptocurrency' || 
      payment.method.toLowerCase() === 'crypto'
    );
    if (payment.type !== 'subscription' && isCryptoPayment) {
      // Check if we have enough space for crypto section, otherwise skip some details
      const remainingSpace = doc.page.height - doc.y - 100; // Reserve 100 for footer
      
      if (remainingSpace > 80) {
        drawSectionHeader(doc, 'Cryptocurrency Details');
        drawKeyValue(doc, 'Currency', payment.cryptoCurrency);
        if (payment.cryptoAmount > 0 && remainingSpace > 100) {
          drawKeyValue(doc, 'Crypto Amount', payment.cryptoAmount.toString());
        }
        if (payment.walletHash && remainingSpace > 120) {
          // Truncate long wallet addresses
          const truncatedWallet = payment.walletHash.length > 40 
            ? payment.walletHash.substring(0, 20) + '...' + payment.walletHash.substring(payment.walletHash.length - 15)
            : payment.walletHash;
          drawKeyValue(doc, 'Wallet Address', truncatedWallet);
        }
        doc.moveDown(0.5);
      }
    }

    // Footer - positioned dynamically based on content
    const footerHeight = 70;
    const minFooterY = doc.page.height - footerHeight - 20;
    
    // If content is too close to footer area, add some spacing
    if (doc.y > minFooterY - 20) {
      doc.y = minFooterY;
    } else {
      doc.y = Math.max(doc.y + 15, minFooterY);
    }
    
    drawLine(doc, doc.y, '#E2E8F0');
    doc.moveDown(0.3);
    
    doc
      .fontSize(8)
      .fillColor('#94A3B8')
      .text('Thank you for using AppMarket!', 50, doc.y, { align: 'center', width: doc.page.width - 100 })
      .text('This is an automatically generated receipt.', { align: 'center', width: doc.page.width - 100 })
      .moveDown(0.2)
      .fontSize(7)
      .text(`Generated on ${formatDateUTC(new Date())}`, { align: 'center', width: doc.page.width - 100 });

    doc.end();
  } catch (error) {
    console.error('Error downloading receipt:', error);
    res.status(500).json({ error: 'Failed to download receipt' });
  }
};

/**
 * Webhook handler for Plisio callbacks
 */
exports.handleWebhook = async (req, res) => {
  try {
    const callbackData = req.body;

    console.log('Received Plisio webhook:', JSON.stringify(callbackData, null, 2));

    // Verify webhook signature
    if (!plisioService.verifyCallback(callbackData)) {
      console.error('Webhook verification failed');
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    // Find payment by Plisio transaction ID
    const payment = await Payment.findOne({ 
      plisioTxnId: callbackData.txn_id 
    });

    if (!payment) {
      console.error('Payment not found for txn_id:', callbackData.txn_id);
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Update payment status
    const oldStatus = payment.status;
    payment.status = callbackData.status;
    payment.confirmations = parseInt(callbackData.confirmations || 0);
    
    if (callbackData.tx_urls) {
      payment.txUrls = Array.isArray(callbackData.tx_urls) 
        ? callbackData.tx_urls 
        : [callbackData.tx_urls];
    }

    // Store callback data
    payment.callbackData = callbackData;

    // If payment is completed, set completion timestamp
    // Note: Balance is now calculated dynamically from payments, no need to update user.balanceUSD
    if (callbackData.status === 'completed' && oldStatus !== 'completed') {
      payment.completedAt = new Date();
      
      const user = await User.findById(payment.userId);
      if (user) {
        const newBalance = await user.calculateBalance();
        console.log(`Payment completed for ${user.email}. New calculated balance: $${newBalance}`);
        
        // Create notification for successful deposit
        try {
          await Notification.createNotification(payment.userId, NOTIFICATION_CODES.PAYMENT_COMPLETED, {
            link: '/dashboard/payments',
            data: {
              amount: payment.totalAmount,
              newBalance
            }
          });
        } catch (notifError) {
          console.error('Failed to create deposit notification:', notifError);
        }
      }
    }

    await payment.save();

    console.log(`Payment ${payment.transactionId} status updated: ${oldStatus} -> ${payment.status}`);

    res.json({ 
      message: 'Webhook processed successfully',
      status: payment.status
    });
  } catch (error) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
};

/**
 * Expire old invoices (cron job endpoint or manual trigger)
 */
exports.expireOldInvoices = async (req, res) => {
  try {
    // Use the Payment model's static method for consistency
    const expiredCount = await Payment.expireOldInvoices();

    console.log(`Expired ${expiredCount} old invoices`);

    res.json({
      message: 'Old invoices expired successfully',
      expiredCount
    });
  } catch (error) {
    console.error('Error expiring old invoices:', error);
    res.status(500).json({ error: 'Failed to expire old invoices' });
  }
};

/**
 * Get supported cryptocurrencies
 */
exports.getSupportedCurrencies = async (req, res) => {
  try {
    const currencies = await plisioService.getCurrencies();
    res.json({ currencies });
  } catch (error) {
    console.error('Error getting currencies:', error);
    res.status(500).json({ error: 'Failed to get supported currencies' });
  }
};

/**
 * Add balance to a user (Owner only) - Creates a gift payment
 */
exports.addUserBalance = async (req, res) => {
  try {
    const requestingUser = req.user;
    const { userId, amount, reason = 'Balance gift from owner' } = req.body;
    
    // Only owner can add balance to users
    const isOwner = requestingUser.roles?.includes('owner');
    if (!isOwner) {
      return res.status(403).json({
        error: 'Only the owner can add balance to users'
      });
    }
    
    // Validate amount
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        error: 'Amount must be a positive number'
      });
    }
    
    if (parsedAmount > 10000) {
      return res.status(400).json({
        error: 'Amount cannot exceed $10,000 per transaction'
      });
    }
    
    // Find target user
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found'
      });
    }
    
    // Generate unique transaction ID and order number
    const transactionId = `GIFT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const orderNumber = `GIFT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    // Create gift payment
    const giftPayment = new Payment({
      userId: targetUser._id,
      transactionId,
      orderNumber,
      type: 'gift',
      status: 'completed',
      method: 'balance',
      sourceAmount: parsedAmount,
      sourceCurrency: 'USD',
      totalAmount: parsedAmount,
      description: reason,
      metadata: {
        giftedBy: requestingUser._id,
        giftedByEmail: requestingUser.email,
        reason
      }
    });
    
    await giftPayment.save();
    
    // Calculate new balance
    const newBalance = await targetUser.calculateBalance();
    
    // Create notification for the user
    try {
      await Notification.createNotification(targetUser._id, NOTIFICATION_CODES.DEPOSIT_COMPLETED, {
        link: '/dashboard/payments',
        data: {
          amount: parsedAmount,
          newBalance,
          type: 'gift',
          reason
        }
      });
    } catch (notifError) {
      console.error('Failed to create gift notification:', notifError);
    }
    
    // Log admin activity
    const AdminActivity = require('../models/AdminActivity');
    await AdminActivity.log({
      adminId: requestingUser._id,
      action: 'payment_adjusted',
      description: `Added $${parsedAmount.toFixed(2)} gift balance to ${targetUser.displayName || targetUser.email}`,
      targetType: 'payment',
      targetId: giftPayment._id,
      targetName: `Gift: $${parsedAmount.toFixed(2)}`,
      metadata: {
        userId: targetUser._id,
        userEmail: targetUser.email,
        amount: parsedAmount,
        reason
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json({
      success: true,
      message: `Successfully added $${parsedAmount.toFixed(2)} to ${targetUser.displayName || targetUser.email}'s balance`,
      payment: {
        id: giftPayment._id,
        transactionId: giftPayment.transactionId,
        orderNumber: giftPayment.orderNumber,
        amount: parsedAmount,
        type: 'gift',
        status: 'completed'
      },
      newBalance
    });
    
  } catch (error) {
    console.error('Error adding user balance:', error);
    res.status(500).json({
      error: 'Failed to add balance to user'
    });
  }
};
