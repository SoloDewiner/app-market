/**
 * Calculate cancellation fee based on billing cycle
 * 
 * Fee structure:
 * - One-time: 30%
 * - Monthly: 10%
 * - Weekly: 10%
 * - Quarterly: 15%
 * - Yearly: 20%
 * - Daily: 5%
 */

const CANCELLATION_FEE_RATES = {
  'one_time': 0.30,
  'monthly': 0.10,
  'weekly': 0.10,
  'quarterly': 0.15,
  'yearly': 0.20,
  'daily': 0.05
};

/**
 * Get cancellation fee percentage for a billing cycle
 * @param {string} billingCycle - The billing cycle (one_time, monthly, weekly, quarterly, yearly, daily)
 * @returns {number} Fee percentage (0-1)
 */
function getCancellationFeeRate(billingCycle) {
  const normalizedCycle = billingCycle?.toLowerCase() || 'monthly';
  return CANCELLATION_FEE_RATES[normalizedCycle] || CANCELLATION_FEE_RATES.monthly;
}

/**
 * Calculate cancellation fee amount
 * @param {number} amount - The subscription amount
 * @param {string} billingCycle - The billing cycle
 * @returns {object} Object containing fee amount and percentage
 */
function calculateCancellationFee(amount, billingCycle) {
  const feeRate = getCancellationFeeRate(billingCycle);
  const feeAmount = amount * feeRate;
  const refundAmount = amount - feeAmount;
  
  return {
    feePercentage: Math.round(feeRate * 100),
    feeAmount: Math.round(feeAmount * 100) / 100,
    refundAmount: Math.round(refundAmount * 100) / 100,
    originalAmount: amount
  };
}

module.exports = {
  getCancellationFeeRate,
  calculateCancellationFee,
  CANCELLATION_FEE_RATES
};
