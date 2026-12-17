const axios = require('axios');

async function testEndpoints() {
  try {
    console.log('Testing all endpoints...');
    
    // Test frontend health
    const frontendHealth = await axios.get('http://shop.example.com/health', {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Frontend health:', frontendHealth.data);
    
    // Test backend health through proxy
    const backendHealth = await axios.get('http://shop.example.com/api/health', {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Backend health:', backendHealth.data);
    
    // Test database debug through proxy
    const dbStatus = await axios.get('http://shop.example.com/api/debug/db', {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Database status:', dbStatus.data);
    
    // Test backend root
    const backendRoot = await axios.get('http://shop.example.com/api/', {
      headers: { 'Host': 'shop.example.com' },
      timeout: 5000
    });
    console.log('Backend root:', backendRoot.data);
    
    console.log('All tests passed! Communication is working correctly.');
  } catch (error) {
    console.error('Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testEndpoints();
