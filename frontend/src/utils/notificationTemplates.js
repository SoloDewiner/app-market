/**
 * Notification Templates
 * Maps notification codes to title/message templates
 * Data placeholders use {key} format
 */

export const NOTIFICATION_TEMPLATES = {
  // Subscription events
  sub_activated: {
    type: 'subscription',
    title: 'Subscription Activated',
    message: 'Your subscription to {productName} ({planName}) has been activated. Amount: ${amount}'
  },
  sub_cancelled: {
    type: 'subscription',
    title: 'Subscription Cancelled',
    message: 'Your subscription to {productName} ({planName}) has been cancelled.{refundText}'
  },
  sub_cancelled_end_period: {
    type: 'subscription',
    title: 'Cancellation Scheduled',
    message: 'Your subscription to {productName} ({planName}) will be cancelled at the end of the billing period.'
  },
  sub_renewed: {
    type: 'subscription',
    title: 'Subscription Renewed',
    message: 'Your subscription to {productName} has been renewed. Amount: ${amount}'
  },
  sub_expired: {
    type: 'subscription',
    title: 'Subscription Expired',
    message: 'Your subscription to {productName} ({planName}) has expired.'
  },
  
  // Payment events
  payment_completed: {
    type: 'payment',
    title: 'Deposit Completed',
    message: 'Your deposit of ${amount} has been confirmed. New balance: ${newBalance}'
  },
  payment_failed: {
    type: 'payment',
    title: 'Payment Failed',
    message: 'Your payment of ${amount} could not be processed.'
  },
  refund_processed: {
    type: 'payment',
    title: 'Refund Processed',
    message: 'A refund of ${amount} has been added to your balance.'
  },
  
  // Security events
  login_new_device: {
    type: 'security',
    title: 'New Login Detected',
    message: 'A new login was detected from {device} at {location}.'
  },
  password_changed: {
    type: 'security',
    title: 'Password Changed',
    message: 'Your password was successfully changed.'
  },
  two_fa_enabled: {
    type: 'security',
    title: '2FA Enabled',
    message: 'Two-factor authentication has been enabled on your account.'
  },
  two_fa_disabled: {
    type: 'security',
    title: '2FA Disabled',
    message: 'Two-factor authentication has been disabled on your account.'
  },
  
  // System events
  account_verified: {
    type: 'success',
    title: 'Account Verified',
    message: 'Your account has been successfully verified.'
  },
  welcome: {
    type: 'info',
    title: 'Welcome to AppMarket',
    message: 'Thank you for joining! Explore our products and services.'
  },
  
  // Owner-specific global notifications
  owner_new_user: {
    type: 'info',
    title: 'New User Registered',
    message: '{userName} ({userEmail}) has joined the platform.'
  },
  owner_new_subscription: {
    type: 'success',
    title: 'New Subscription',
    message: '{userName} subscribed to {productName} ({planName}). Amount: ${amount}'
  },
  owner_subscription_cancelled: {
    type: 'warning',
    title: 'Subscription Cancelled',
    message: '{userName} cancelled their subscription to {productName}.'
  },
  owner_new_ticket: {
    type: 'info',
    title: 'New Support Ticket',
    message: '{userName} created a new ticket: "{subject}"'
  },
  owner_urgent_ticket: {
    type: 'error',
    title: 'Urgent Support Ticket',
    message: '{userName} created an urgent ticket: "{subject}"'
  },
  owner_payment_received: {
    type: 'success',
    title: 'Payment Received',
    message: '{userName} deposited ${amount}. Transaction: {transactionId}'
  },
  owner_admin_promoted: {
    type: 'info',
    title: 'Admin Promoted',
    message: '{userName} has been promoted to admin.'
  },
  owner_admin_demoted: {
    type: 'warning',
    title: 'Admin Demoted',
    message: '{userName} has been removed from admin role.'
  }
};

/**
 * Render a notification from code and data
 * @param {string} code - Notification code
 * @param {object} data - Data to interpolate into template
 * @returns {object} - Rendered notification with type, title, message
 */
export function renderNotification(code, data = {}) {
  const template = NOTIFICATION_TEMPLATES[code];
  
  if (!template) {
    return {
      type: 'info',
      title: 'Notification',
      message: 'You have a new notification.'
    };
  }
  
  // Handle special cases for refund text
  if (code === 'sub_cancelled' && data.refundAmount > 0) {
    data.refundText = ` A refund of $${data.refundAmount.toFixed(2)} has been added to your balance.`;
  } else {
    data.refundText = '';
  }
  
  // Format amounts
  if (data.amount !== undefined) {
    data.amount = typeof data.amount === 'number' ? data.amount.toFixed(2) : data.amount;
  }
  if (data.newBalance !== undefined) {
    data.newBalance = typeof data.newBalance === 'number' ? data.newBalance.toFixed(2) : data.newBalance;
  }
  
  // Interpolate data into message
  let message = template.message;
  Object.keys(data).forEach(key => {
    message = message.replace(new RegExp(`\\{${key}\\}`, 'g'), data[key]);
  });
  
  return {
    type: template.type,
    title: template.title,
    message
  };
}
