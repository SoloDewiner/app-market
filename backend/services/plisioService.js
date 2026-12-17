const crypto = require('crypto');

class PlisioService {
  constructor() {
    this.apiKey = process.env.PLISIO_API_KEY;
    this.secretKey = process.env.PLISIO_SECRET_KEY;
    this.baseUrl = 'https://api.plisio.net/api/v1';
    this.callbackUrl = process.env.PLISIO_CALLBACK_URL || `${process.env.APP_URL}/api/payments/webhook`;
  }

  /**
   * Create a new invoice
   * @param {Object} params - Invoice parameters
   * @returns {Promise<Object>} Invoice data
   */
  async createInvoice(params) {
    const {
      orderNumber,
      orderName,
      sourceAmount,
      sourceCurrency = 'USD',
      currency = 'BTC',
      email,
      description,
      expireMin = 4320 // 3 days in minutes
    } = params;

    // Validate required parameters
    if (!orderNumber || !sourceAmount) {
      throw new Error('Missing required parameters: orderNumber and sourceAmount are required');
    }

    // Build query parameters
    const queryParams = new URLSearchParams({
      source_currency: sourceCurrency,
      source_amount: sourceAmount.toString(),
      order_number: orderNumber,
      currency: currency,
      order_name: orderName || `Order ${orderNumber}`,
      callback_url: `${this.callbackUrl}?json=true`,
      api_key: this.apiKey,
      expire_min: expireMin.toString()
    });

    if (email) {
      queryParams.append('email', email);
    }

    if (description) {
      queryParams.append('description', description);
    }

    try {
      const url = `${this.baseUrl}/invoices/new?${queryParams.toString()}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to create invoice');
      }

      if (data.status !== 'success' || !data.data) {
        throw new Error('Invalid response from Plisio API');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to create invoice: ${error.message}`);
    }
  }

  /**
   * Get transaction details
   * @param {string} txnId - Plisio transaction ID
   * @returns {Promise<Object>} Transaction data
   */
  async getTransaction(txnId) {
    try {
      const url = `${this.baseUrl}/operations/${txnId}?api_key=${this.apiKey}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to get transaction');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to get transaction: ${error.message}`);
    }
  }

  /**
   * Get list of transactions with pagination
   * @param {Object} params - Query parameters
   * @returns {Promise<Object>} Transactions list
   */
  async getTransactions(params = {}) {
    const {
      page = 1,
      perPage = 10,
      shopId = null
    } = params;

    try {
      let url = `${this.baseUrl}/operations?api_key=${this.apiKey}&page=${page}&per-page=${perPage}`;
      
      if (shopId) {
        url += `&shop_id=${shopId}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to get transactions');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to get transactions: ${error.message}`);
    }
  }

  /**
   * Get fee estimation for a transaction
   * @param {Object} params - Fee calculation parameters
   * @returns {Promise<Object>} Fee data
   */
  async getFee(params) {
    const {
      currency,
      addresses,
      amounts,
      feePlan = 'normal'
    } = params;

    try {
      const queryParams = new URLSearchParams({
        api_key: this.apiKey,
        currency: currency,
        addresses: addresses,
        amounts: amounts,
        feePlan: feePlan
      });

      const url = `${this.baseUrl}/operations/fee?${queryParams.toString()}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to get fee');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to get fee: ${error.message}`);
    }
  }

  /**
   * Verify webhook callback data
   * @param {Object} callbackData - Data received from webhook
   * @returns {boolean} Verification result
   */
  verifyCallback(callbackData) {
    try {
      if (!callbackData || typeof callbackData !== 'object') {
        console.error('Invalid callback data: not an object');
        return false;
      }

      if (!callbackData.verify_hash) {
        console.error('Invalid callback data: missing verify_hash');
        return false;
      }

      const verifyHash = callbackData.verify_hash;
      const data = { ...callbackData };
      delete data.verify_hash;

      // Sort keys and create JSON string
      const orderedData = {};
      Object.keys(data).sort().forEach(key => {
        orderedData[key] = data[key];
      });

      const jsonString = JSON.stringify(orderedData);
      
      // Create HMAC hash
      const hmac = crypto.createHmac('sha1', this.secretKey);
      hmac.update(jsonString);
      const calculatedHash = hmac.digest('hex');

      const isValid = calculatedHash === verifyHash;
      
      if (!isValid) {
        console.error('Webhook verification failed:', {
          calculated: calculatedHash,
          received: verifyHash
        });
      }

      return isValid;
    } catch (error) {
      console.error('Error verifying callback:', error);
      return false;
    }
  }

  /**
   * Get supported cryptocurrencies
   * @returns {Promise<Object>} List of supported cryptocurrencies
   */
  async getCurrencies() {
    try {
      const url = `${this.baseUrl}/currencies?api_key=${this.apiKey}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to get currencies');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to get currencies: ${error.message}`);
    }
  }

  /**
   * Get balance
   * @param {string} currency - Currency code
   * @returns {Promise<Object>} Balance data
   */
  async getBalance(currency) {
    try {
      const url = `${this.baseUrl}/balances/${currency}?api_key=${this.apiKey}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.status === 'error') {
        throw new Error(data.data?.message || 'Failed to get balance');
      }

      return data.data;
    } catch (error) {
      console.error('Plisio API Error:', error);
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  }

  /**
   * Calculate fee for adding funds
   * @param {number} amount - Amount in USD
   * @returns {Object} Fee calculation result
   */
  calculateAddFundsFee(amount) {
    // Fee percentage (you can adjust this or make it configurable)
    const feePercentage = parseFloat(process.env.PLISIO_FEE_PERCENTAGE || '2.5');
    const feeAmount = (amount * feePercentage) / 100;
    const totalAmount = amount + feeAmount;

    return {
      sourceAmount: amount,
      feePercentage,
      feeAmount: parseFloat(feeAmount.toFixed(2)),
      totalAmount: parseFloat(totalAmount.toFixed(2))
    };
  }
}

module.exports = new PlisioService();
