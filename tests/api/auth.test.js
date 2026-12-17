const axios = require('axios');

// Test authentication endpoints through the proxy
async function testAuth() {
  try {
    console.log('Testing authentication endpoints...');
    
    // Test backend health endpoint through proxy
    console.log('\nTesting backend health...');
    const backendHealth = await axios.get('http://shop.example.com/api/health', {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Backend health:', backendHealth.data);
    
    // Test registration
    console.log('\nTesting registration...');
    const registerResponse = await axios.post('http://shop.example.com/api/auth/register', {
      email: 'test' + Date.now() + '@example.com',
      password: 'TestPass123!'
    }, {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Registration response:', registerResponse.data);
    
    // Test login
    console.log('\nTesting login...');
    const loginResponse = await axios.post('http://shop.example.com/api/auth/login', {
      email: registerResponse.data.user.email,
      password: 'TestPass123!'
    }, {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Login response:', loginResponse.data);
    
    console.log('\n✅ All authentication tests passed!');
    
  } catch (error) {
    console.error('❌ Authentication test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testAuth();
