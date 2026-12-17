const request = require('supertest');
const app = require('./app');

// Test the 2FA setup endpoint
async function test2FASetup() {
  console.log('Testing 2FA setup endpoint...');

  // First login to get a token
  const loginResponse = await request(app)
    .post('/api/auth/login')
    .send({ email: 'e1@gmail.com', password: 'test1234' });

  if (loginResponse.status !== 200) {
    console.log('Login failed:', loginResponse.body);
    return;
  }

  const token = loginResponse.body.token;
  console.log('Login successful, got token');

  // Now test 2FA setup
  const setupResponse = await request(app)
    .post('/api/auth/2fa/setup')
    .set('Authorization', `Bearer ${token}`);

  console.log('2FA Setup Response Status:', setupResponse.status);
  console.log('Response body keys:', Object.keys(setupResponse.body));

  if (setupResponse.body.qrCode && setupResponse.body.secret) {
    console.log('✅ SUCCESS: Both QR code and secret are returned!');
    console.log('Secret length:', setupResponse.body.secret.length);
    console.log('Secret preview:', setupResponse.body.secret.substring(0, 10) + '...');
  } else {
    console.log('❌ FAIL: Missing QR code or secret');
    console.log('Available keys:', Object.keys(setupResponse.body));
  }
}

test2FASetup().then(() => process.exit(0)).catch(console.error);
