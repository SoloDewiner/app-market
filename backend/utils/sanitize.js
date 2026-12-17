/**
 * Sanitization utilities for user input
 * Prevents XSS, injection attacks, and ensures data integrity
 */

// HTML entities to escape
const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;'
};

/**
 * Escape HTML entities to prevent XSS
 * @param {string} str - Input string
 * @returns {string} - Escaped string
 */
function escapeHtml(str) {
  if (typeof str !== 'string') {
    return '';
  }
  return str.replace(/[&<>"'`=/]/g, char => HTML_ENTITIES[char] || char);
}

/**
 * Strip HTML tags from string
 * @param {string} str - Input string
 * @returns {string} - String without HTML tags
 */
function stripHtmlTags(str) {
  if (typeof str !== 'string') {
    return '';
  }
  return str.replace(/<[^>]*>/g, '');
}

/**
 * Remove potentially dangerous patterns
 * @param {string} str - Input string
 * @returns {string} - Cleaned string
 */
function removeDangerousPatterns(str) {
  if (typeof str !== 'string') {
    return '';
  }
  
  // Remove script tags and their content
  let cleaned = str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove event handlers (onclick, onerror, etc.)
  cleaned = cleaned.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
  cleaned = cleaned.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Remove javascript: protocol
  cleaned = cleaned.replace(/javascript\s*:/gi, '');
  
  // Remove data: protocol (can be used for XSS)
  cleaned = cleaned.replace(/data\s*:/gi, '');
  
  // Remove vbscript: protocol
  cleaned = cleaned.replace(/vbscript\s*:/gi, '');
  
  // Remove expression() (IE CSS expression)
  cleaned = cleaned.replace(/expression\s*\(/gi, '');
  
  return cleaned;
}

/**
 * Sanitize text content for storage
 * Strips HTML, removes dangerous patterns, and trims
 * @param {string} str - Input string
 * @param {number} maxLength - Maximum allowed length
 * @returns {string} - Sanitized string
 */
function sanitizeText(str, maxLength = 5000) {
  if (typeof str !== 'string') {
    return '';
  }
  
  let sanitized = str;
  
  // Remove dangerous patterns first
  sanitized = removeDangerousPatterns(sanitized);
  
  // Strip HTML tags
  sanitized = stripHtmlTags(sanitized);
  
  // Normalize whitespace (but preserve line breaks for messages)
  sanitized = sanitized.replace(/\r\n/g, '\n'); // Normalize line endings
  sanitized = sanitized.replace(/\r/g, '\n');
  sanitized = sanitized.replace(/[ \t]+/g, ' '); // Collapse multiple spaces/tabs
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n'); // Max 2 consecutive newlines
  
  // Trim
  sanitized = sanitized.trim();
  
  // Enforce max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  return sanitized;
}

/**
 * Sanitize subject/title (single line, no special formatting)
 * @param {string} str - Input string
 * @param {number} maxLength - Maximum allowed length
 * @returns {string} - Sanitized string
 */
function sanitizeSubject(str, maxLength = 200) {
  if (typeof str !== 'string') {
    return '';
  }
  
  let sanitized = str;
  
  // Remove dangerous patterns
  sanitized = removeDangerousPatterns(sanitized);
  
  // Strip HTML tags
  sanitized = stripHtmlTags(sanitized);
  
  // Remove all line breaks and normalize whitespace
  sanitized = sanitized.replace(/[\r\n]+/g, ' ');
  sanitized = sanitized.replace(/\s+/g, ' ');
  
  // Trim
  sanitized = sanitized.trim();
  
  // Enforce max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  return sanitized;
}

/**
 * Validate and sanitize message content
 * Returns null if content is invalid/empty
 * @param {string} content - Message content
 * @param {number} maxLength - Maximum allowed length
 * @returns {object} - { valid: boolean, content: string, error: string }
 */
function validateMessageContent(content, maxLength = 2000) {
  if (typeof content !== 'string') {
    return { valid: false, content: '', error: 'Message content must be a string' };
  }
  
  const sanitized = sanitizeText(content, maxLength);
  
  if (!sanitized || sanitized.length === 0) {
    return { valid: false, content: '', error: 'Message cannot be empty' };
  }
  
  if (sanitized.length > maxLength) {
    return { 
      valid: false, 
      content: sanitized, 
      error: `Message exceeds maximum length of ${maxLength} characters` 
    };
  }
  
  return { valid: true, content: sanitized, error: null };
}

/**
 * Validate and sanitize ticket subject
 * @param {string} subject - Ticket subject
 * @param {number} maxLength - Maximum allowed length
 * @returns {object} - { valid: boolean, subject: string, error: string }
 */
function validateTicketSubject(subject, maxLength = 200) {
  if (typeof subject !== 'string') {
    return { valid: false, subject: '', error: 'Subject must be a string' };
  }
  
  const sanitized = sanitizeSubject(subject, maxLength);
  
  if (!sanitized || sanitized.length === 0) {
    return { valid: false, subject: '', error: 'Subject cannot be empty' };
  }
  
  if (sanitized.length < 3) {
    return { valid: false, subject: sanitized, error: 'Subject must be at least 3 characters' };
  }
  
  if (sanitized.length > maxLength) {
    return { 
      valid: false, 
      subject: sanitized, 
      error: `Subject exceeds maximum length of ${maxLength} characters` 
    };
  }
  
  return { valid: true, subject: sanitized, error: null };
}

/**
 * Check if content contains suspicious patterns (for logging)
 * @param {string} str - Input string
 * @returns {boolean} - True if suspicious patterns found
 */
function hasSuspiciousPatterns(str) {
  if (typeof str !== 'string') {
    return false;
  }
  
  const suspiciousPatterns = [
    /<script/i,
    /javascript\s*:/i,
    /on\w+\s*=/i,
    /data\s*:/i,
    /vbscript\s*:/i,
    /expression\s*\(/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /<form/i,
    /document\s*\./i,
    /window\s*\./i,
    /eval\s*\(/i,
    /setTimeout\s*\(/i,
    /setInterval\s*\(/i
  ];
  
  return suspiciousPatterns.some(pattern => pattern.test(str));
}

module.exports = {
  escapeHtml,
  stripHtmlTags,
  removeDangerousPatterns,
  sanitizeText,
  sanitizeSubject,
  validateMessageContent,
  validateTicketSubject,
  hasSuspiciousPatterns
};
