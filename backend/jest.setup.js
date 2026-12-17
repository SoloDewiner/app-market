const mongoose = require('mongoose');
const { execSync } = require('child_process');

process.env.DB_NAME = process.env.DB_NAME || 'app_db_test';

module.exports = async () => {
  console.log('\nSetting up test environment...');
  
  try {
    // Connect to test database
    await mongoose.connect('mongodb://db:27017/app_db_test', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to test database');
    
    // Initialize database with test data
    execSync('node init-db.js', { stdio: 'inherit' });
    console.log('Database initialization complete.');
    
    // Close the connection - individual tests will create their own
    await mongoose.connection.close();
    
  } catch (error) {
    console.error('Failed to setup test environment:', error);
    process.exit(1);
  }
};
