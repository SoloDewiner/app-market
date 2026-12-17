const AdminLog = require('../models/AdminLog');

/**
 * Log an admin action
 * @param {Object} params - Logging parameters
 * @param {string} params.adminId - ID of the admin performing the action
 * @param {string} params.action - Action type (from AdminLog schema enum)
 * @param {string} params.description - Human-readable description
 * @param {string} [params.targetUserId] - ID of the user being affected
 * @param {string} [params.targetResourceId] - ID of the resource being affected
 * @param {string} [params.targetResourceType] - Type of resource (User, Product, etc.)
 * @param {Object} [params.metadata] - Additional metadata
 * @param {Object} [params.req] - Express request object for IP and user agent
 */
async function logAdminAction({
  adminId,
  action,
  description,
  targetUserId = null,
  targetResourceId = null,
  targetResourceType = null,
  metadata = {},
  req = null
}) {
  try {
    const logData = {
      adminId,
      action,
      description,
      targetUserId,
      targetResourceId,
      targetResourceType,
      metadata,
      ipAddress: req ? (req.ip || req.connection?.remoteAddress) : null,
      userAgent: req ? req.get('user-agent') : null
    };

    await AdminLog.createLog(logData);
  } catch (error) {
    console.error('Failed to log admin action:', error);
    // Don't throw - logging failure shouldn't break the main operation
  }
}

/**
 * Get admin logs with filters and pagination
 * @param {Object} filters - MongoDB query filters
 * @param {Object} options - Pagination and sorting options
 */
async function getAdminLogs(filters = {}, options = {}) {
  return await AdminLog.getLogs(filters, options);
}

/**
 * Get logs for a specific user (actions performed on them)
 * @param {string} userId - User ID
 * @param {Object} options - Pagination options
 */
async function getUserActivityLogs(userId, options = {}) {
  return await AdminLog.getLogs({ targetUserId: userId }, options);
}

/**
 * Get logs for a specific admin (actions they performed)
 * @param {string} adminId - Admin ID
 * @param {Object} options - Pagination options
 */
async function getAdminActivityLogs(adminId, options = {}) {
  return await AdminLog.getLogs({ adminId }, options);
}

module.exports = {
  logAdminAction,
  getAdminLogs,
  getUserActivityLogs,
  getAdminActivityLogs
};
