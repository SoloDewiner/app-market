const express = require('express');
const authRoutes = require('./routes/authRoutes');
const systemRoutes = require('./routes/systemRoutes');
const systemAnalyticsRoutes = require('./routes/system');
const systemSettingsRoutes = require('./routes/systemSettings');
const usersRoutes = require('./routes/users');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Maintenance mode middleware - should be after request logging but before routes
const checkMaintenanceMode = require('./middleware/maintenance');
app.use(checkMaintenanceMode);

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - IP: ${req.ip}`);
  next();
});

// Connect to MongoDB without authentication
const dbHost = process.env.DB_HOST || 'db';
const dbName = process.env.DB_NAME || 'app_db';

// Connect without any authentication
const mongoURI = `mongodb://${dbHost}:27017/${dbName}`;

// Add connection options to ensure no authentication
const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true
};

// Only connect if not already connected (for testing)
if (mongoose.connection.readyState === 0) {
  mongoose.connect(mongoURI, mongooseOptions)
    .then(() => console.log('MongoDB connected successfully'))
    .catch(err => {
      console.error('MongoDB connection error:', err);
    });
}

// Routes are already imported at the top

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    service: 'App Market Backend',
    timestamp: new Date().toISOString()
  });
});

// Basic route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Welcome to the App Market API',
    service: 'App Market Backend',
    version: '1.0.0'
  });
});

// Debug endpoint to test database connection
app.get('/debug/db', async (req, res) => {
  try {
    // Check if we have connection to MongoDB
    const dbState = mongoose.connection.readyState;
    const dbStatus = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    }[dbState];
    
    res.json({
      database: {
        status: dbStatus,
        host: dbHost,
        name: dbName
      },
      service: 'App Market Backend',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      service: 'App Market Backend'
    });
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/system', systemAnalyticsRoutes);
app.use('/api/system-settings', systemSettingsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/products', require('./routes/products'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/support', require('./routes/support'));

module.exports = app;
