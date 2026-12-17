#!/usr/bin/env node

/**
 * Simple test script for subscription functionality
 * Run this after starting docker-compose to verify everything works
 */

const http = require('http');

// Test credentials
const TEST_USER = {
  email: 'e4@gmail.com',
  password: 'test1234'
};

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function httpRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const response = {
            status: res.statusCode,
            data: JSON.parse(body)
          };
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(response);
          } else {
            reject(new Error(`Request failed with status ${res.statusCode}: ${body}`));
          }
        } catch (e) {
          reject(e);
        }
      });
    });
    
    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function runTests() {
  log('\n🚀 Starting Subscription Feature Tests\n', 'blue');
  
  try {
    // 1. Login
    log('1. Logging in...', 'yellow');
    const loginResponse = await httpRequest({
      hostname: 'localhost',
      port: 5001,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, TEST_USER);
    
    const token = loginResponse.data.token;
    log('✅ Login successful', 'green');
    
    // 2. Get user subscriptions
    log('\n2. Fetching user subscriptions...', 'yellow');
    const subscriptionsResponse = await httpRequest({
      hostname: 'localhost',
      port: 5001,
      path: '/api/subscriptions/list',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const subscriptionsData = subscriptionsResponse.data;
    log(`✅ Found ${subscriptionsData.subscriptions.length} subscriptions`, 'green');
    log(`   Active: ${subscriptionsData.stats?.active || 0}`, 'magenta');
    log(`   Trial: ${subscriptionsData.stats?.trial || 0}`, 'magenta');
    log(`   Cancelled: ${subscriptionsData.stats?.cancelled || 0}`, 'magenta');
    log(`   Expired: ${subscriptionsData.stats?.expired || 0}`, 'magenta');
    
    // 3. Get available products
    log('\n3. Fetching available products...', 'yellow');
    const productsResponse = await httpRequest({
      hostname: 'localhost',
      port: 5001,
      path: '/api/subscriptions/products',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const products = productsResponse.data.products;
    log(`✅ Found ${products.length} available products`, 'green');
    
    if (products.length > 0) {
      const firstProduct = products[0];
      log(`   - ${firstProduct.name}: ${firstProduct.description}`, 'magenta');
    }
    
    // 4. Get subscription summary
    log('\n4. Fetching subscription summary...', 'yellow');
    const summaryResponse = await httpRequest({
      hostname: 'localhost',
      port: 5001,
      path: '/api/subscriptions/summary',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const summary = summaryResponse.data.summary;
    log(`✅ Subscription Summary:`, 'green');
    log(`   Total: ${summary.total}`, 'magenta');
    log(`   Active: ${summary.active}`, 'magenta');
    log(`   Monthly Spend: $${summary.monthlySpend.toFixed(2)}`, 'magenta');
    
    log('\n✨ All subscription endpoints are working!\n', 'green');
    
  } catch (error) {
    log(`\n❌ Test failed: ${error.message}\n`, 'red');
    process.exit(1);
  }
}

// Run the tests
runTests().catch(error => {
  log(`\n❌ Unexpected error: ${error.message}\n`, 'red');
  process.exit(1);
});
