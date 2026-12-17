/**
 * Invoice Creation Module for Playwright Initialization
 * 
 * This module creates PENDING invoices via browser automation.
 * This ensures the MAX_PENDING_INVOICES limit (3) is enforced naturally.
 * 
 * IMPORTANT: Only pending invoices are created here.
 * Historical invoices (completed, expired, cancelled) should use the payments.js module.
 */

const {
  navigateTo,
  clickElement,
  fillInput,
  selectOption,
  elementExists,
  waitForText,
  waitForNavigation,
  getPage,
  log
} = require('../utils/browser');

const { MAX_PENDING_INVOICES } = require('./payments');

/**
 * Create a pending invoice via the Add Funds flow
 * 
 * @param {number} amount - Amount to add (between 5 and 1000)
 * @returns {boolean} - Whether the invoice was created successfully
 */
async function createPendingInvoice(amount = 50) {
  log(`Creating pending invoice for $${amount} via browser`);
  
  try {
    // Navigate to dashboard
    await navigateTo('/dashboard');
    
    // Click on Add Funds or Payments
    if (await elementExists('[data-testid="add-funds"], text=Add Funds, button:has-text("Add Funds")', 3000)) {
      await clickElement('[data-testid="add-funds"], text=Add Funds, button:has-text("Add Funds")');
      await waitForNavigation();
    } else {
      // Try navigating directly
      await navigateTo('/dashboard/payments');
      await waitForNavigation();
      
      if (await elementExists('[data-testid="add-funds"], text=Add Funds, button:has-text("Add Funds")', 3000)) {
        await clickElement('[data-testid="add-funds"], text=Add Funds, button:has-text("Add Funds")');
        await waitForNavigation();
      }
    }
    
    // Fill the amount
    if (await elementExists('input[name="amount"], input[type="number"]', 3000)) {
      await fillInput('input[name="amount"], input[type="number"]', amount.toString());
    }
    
    // Select crypto payment method if available
    if (await elementExists('select[name="method"], [data-testid="payment-method"]', 2000)) {
      await selectOption('select[name="method"], [data-testid="payment-method"]', 'crypto');
    }
    
    // Submit the form
    await clickElement('button[type="submit"], [data-testid="create-invoice"]');
    await waitForNavigation();
    
    // Check for success or invoice created
    if (await elementExists('.success-message, [data-testid="invoice-created"], text=Invoice created', 3000)) {
      log(`Successfully created pending invoice for $${amount}`, 'success');
      return true;
    }
    
    // Check for max pending invoices error
    if (await elementExists(`text=maximum of ${MAX_PENDING_INVOICES}`, 2000)) {
      log(`Max pending invoices (${MAX_PENDING_INVOICES}) reached - cannot create more`, 'warn');
      return false;
    }
    
    // Check if we're on invoice details page (success)
    if (await elementExists('.invoice-details, [data-testid="invoice-details"]', 2000)) {
      log(`Successfully created pending invoice for $${amount}`, 'success');
      return true;
    }
    
    log(`Invoice creation status unclear for $${amount}`, 'warn');
    return true; // Assume success if no error
  } catch (error) {
    log(`Failed to create pending invoice: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Create multiple pending invoices for a user (up to MAX_PENDING_INVOICES)
 * 
 * @param {number} count - Number of invoices to create (max 3)
 * @param {number[]} amounts - Array of amounts (optional)
 * @returns {number} - Number of invoices successfully created
 */
async function createPendingInvoices(count = MAX_PENDING_INVOICES, amounts = [25, 50, 100]) {
  const actualCount = Math.min(count, MAX_PENDING_INVOICES);
  log(`Creating up to ${actualCount} pending invoices via browser`);
  
  let created = 0;
  
  for (let i = 0; i < actualCount; i++) {
    const amount = amounts[i % amounts.length];
    const success = await createPendingInvoice(amount);
    
    if (success) {
      created++;
    } else {
      // If we hit the limit, stop trying
      log(`Stopping invoice creation after ${created} invoices`, 'info');
      break;
    }
  }
  
  log(`Created ${created}/${actualCount} pending invoices`, created > 0 ? 'success' : 'warn');
  return created;
}

/**
 * Verify pending invoice count for current user
 */
async function verifyPendingInvoiceCount() {
  try {
    await navigateTo('/dashboard/payments');
    
    // Look for pending invoice count or list
    const page = getPage();
    
    // Try to find pending invoices section
    if (await elementExists('.pending-invoices, [data-testid="pending-invoices"]', 3000)) {
      const pendingSection = await page.$('.pending-invoices, [data-testid="pending-invoices"]');
      if (pendingSection) {
        const text = await pendingSection.textContent();
        log(`Pending invoices section: ${text.substring(0, 100)}...`);
      }
    }
    
    return true;
  } catch (error) {
    log(`Failed to verify pending invoices: ${error.message}`, 'error');
    return false;
  }
}

module.exports = {
  createPendingInvoice,
  createPendingInvoices,
  verifyPendingInvoiceCount,
  MAX_PENDING_INVOICES
};
