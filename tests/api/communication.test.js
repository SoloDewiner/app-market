const axios = require('axios');

async function testCommunication() {
  try {
    console.log('Testing communication between frontend and backend...');
    
    // Test backend health endpoint
    const backendHealth = await axios.get('http://localhost:5001/health');
    console.log('Backend health:', backendHealth.data);
    
    // Test database connection
    const dbStatus = await axios.get('http://localhost:5001/debug/db');
    console.log('Database status:', dbStatus.data);
    
    console.log('All tests passed! Communication is working correctly.');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testCommunication();
