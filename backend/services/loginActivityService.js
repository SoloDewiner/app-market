const LoginActivity = require('../models/LoginActivity');

/**
 * Parse user agent string to extract browser and OS info
 */
const parseUserAgent = (userAgent) => {
  if (!userAgent) {
    return {
      browser: { name: 'Unknown', version: '' },
      os: { name: 'Unknown', version: '' },
      deviceType: 'unknown'
    };
  }

  const ua = userAgent.toLowerCase();
  
  // Detect browser
  let browser = { name: 'Unknown', version: '' };
  if (ua.includes('firefox')) {
    const match = userAgent.match(/Firefox\/(\d+\.?\d*)/i);
    browser = { name: 'Firefox', version: match ? match[1] : '' };
  } else if (ua.includes('edg/')) {
    const match = userAgent.match(/Edg\/(\d+\.?\d*)/i);
    browser = { name: 'Edge', version: match ? match[1] : '' };
  } else if (ua.includes('chrome') && !ua.includes('edg')) {
    const match = userAgent.match(/Chrome\/(\d+\.?\d*)/i);
    browser = { name: 'Chrome', version: match ? match[1] : '' };
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    const match = userAgent.match(/Version\/(\d+\.?\d*)/i);
    browser = { name: 'Safari', version: match ? match[1] : '' };
  } else if (ua.includes('opera') || ua.includes('opr')) {
    const match = userAgent.match(/(?:Opera|OPR)\/(\d+\.?\d*)/i);
    browser = { name: 'Opera', version: match ? match[1] : '' };
  }

  // Detect OS
  let os = { name: 'Unknown', version: '' };
  if (ua.includes('windows nt 10')) {
    os = { name: 'Windows', version: '10/11' };
  } else if (ua.includes('windows nt 6.3')) {
    os = { name: 'Windows', version: '8.1' };
  } else if (ua.includes('windows nt 6.2')) {
    os = { name: 'Windows', version: '8' };
  } else if (ua.includes('windows nt 6.1')) {
    os = { name: 'Windows', version: '7' };
  } else if (ua.includes('windows')) {
    os = { name: 'Windows', version: '' };
  } else if (ua.includes('mac os x')) {
    const match = userAgent.match(/Mac OS X (\d+[._]\d+)/i);
    os = { name: 'macOS', version: match ? match[1].replace('_', '.') : '' };
  } else if (ua.includes('android')) {
    const match = userAgent.match(/Android (\d+\.?\d*)/i);
    os = { name: 'Android', version: match ? match[1] : '' };
  } else if (ua.includes('iphone') || ua.includes('ipad')) {
    const match = userAgent.match(/OS (\d+[._]\d+)/i);
    os = { name: 'iOS', version: match ? match[1].replace('_', '.') : '' };
  } else if (ua.includes('linux')) {
    os = { name: 'Linux', version: '' };
  }

  // Detect device type
  let deviceType = 'desktop';
  if (ua.includes('mobile') || ua.includes('android') && !ua.includes('tablet')) {
    deviceType = 'mobile';
  } else if (ua.includes('tablet') || ua.includes('ipad')) {
    deviceType = 'tablet';
  }

  return { browser, os, deviceType };
};

/**
 * Get location from IP address (simplified - returns placeholder)
 * In production, you would use a service like MaxMind GeoIP or ip-api.com
 */
const getLocationFromIP = async (ipAddress) => {
  // For localhost/development
  if (ipAddress === '127.0.0.1' || ipAddress === '::1' || ipAddress === '::ffff:127.0.0.1') {
    return {
      country: 'Local',
      countryCode: 'LO',
      city: 'Localhost',
      region: ''
    };
  }

  // Try to get location from free IP API (with fallback)
  try {
    const fetch = require('node-fetch');
    const response = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,country,countryCode,regionName,city`, {
      timeout: 3000
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.status === 'success') {
        return {
          country: data.country || 'Unknown',
          countryCode: data.countryCode || '',
          city: data.city || '',
          region: data.regionName || ''
        };
      }
    }
  } catch (error) {
    console.log('IP geolocation failed, using default:', error.message);
  }

  return {
    country: 'Unknown',
    countryCode: '',
    city: '',
    region: ''
  };
};

/**
 * Extract real IP from request (handles proxies)
 */
const getClientIP = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.connection?.remoteAddress || req.socket?.remoteAddress || req.ip || 'unknown';
};

/**
 * Log a login attempt
 */
const logLoginAttempt = async (userId, req, success, failureReason = null) => {
  try {
    const ipAddress = getClientIP(req);
    const userAgent = req.headers['user-agent'] || '';
    const { browser, os, deviceType } = parseUserAgent(userAgent);
    const location = await getLocationFromIP(ipAddress);

    const loginActivity = new LoginActivity({
      userId,
      success,
      failureReason,
      ipAddress,
      userAgent,
      browser,
      os,
      deviceType,
      location
    });

    await loginActivity.save();
    return loginActivity;
  } catch (error) {
    console.error('Error logging login activity:', error);
    // Don't throw - logging should not break login flow
    return null;
  }
};

/**
 * Get recent login activity for a user
 */
const getRecentActivity = async (userId, limit = 10) => {
  return LoginActivity.getRecentActivity(userId, limit);
};

/**
 * Get login statistics for a user
 */
const getLoginStats = async (userId) => {
  return LoginActivity.getUserStats(userId);
};

module.exports = {
  parseUserAgent,
  getLocationFromIP,
  getClientIP,
  logLoginAttempt,
  getRecentActivity,
  getLoginStats
};
