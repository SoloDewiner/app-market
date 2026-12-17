const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  // Report identification
  reportId: {
    type: String,
    required: true,
    unique: true,
    default: () => `rpt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  },
  
  // Report metadata
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['revenue', 'users', 'products', 'subscriptions', 'analytics', 'custom'],
    required: true
  },
  
  // Report period
  period: {
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    label: { type: String } // e.g., "January 2025", "Q1 2025"
  },
  
  // Report data
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: false,
    default: {}
  },
  
  // Report metadata
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  
  // File information (if exported)
  file: {
    format: { type: String, enum: ['json', 'csv', 'pdf', 'xlsx'] },
    size: { type: Number }, // in bytes
    path: { type: String },
    url: { type: String }
  },
  
  // Report status
  status: {
    type: String,
    enum: ['generating', 'completed', 'failed', 'archived'],
    default: 'generating'
  },
  
  // Error information (if failed)
  error: {
    message: String,
    stack: String
  }
}, {
  timestamps: true
});

// Index for faster queries
reportSchema.index({ type: 1, 'period.start': -1 });
reportSchema.index({ generatedBy: 1, createdAt: -1 });
reportSchema.index({ status: 1 });

// Method to mark report as completed
reportSchema.methods.markCompleted = function(data, fileInfo = null) {
  this.status = 'completed';
  this.data = data;
  if (fileInfo) {
    this.file = fileInfo;
  }
  return this.save();
};

// Method to mark report as failed
reportSchema.methods.markFailed = function(error) {
  this.status = 'failed';
  this.error = {
    message: error.message,
    stack: error.stack
  };
  return this.save();
};

// Static method to get recent reports
reportSchema.statics.getRecent = function(limit = 10) {
  return this.find({ status: 'completed' })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('generatedBy', 'email displayName');
};

module.exports = mongoose.model('Report', reportSchema);
