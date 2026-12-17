/**
 * Authentication Module for Playwright Initialization
 * 
 * Handles user registration, login, and authentication flows.
 */

const {
  navigateTo,
  clickElement,
  fillInput,
  elementExists,
  waitForText,
  waitForNavigation,
  log
} = require('../utils/browser');
const { DEFAULT_PASSWORD } = require('../config');

/**
 * Register a new user account
 */
async function registerUser(email, password = DEFAULT_PASSWORD, displayName = null) {
  log(`Registering user: ${email}`);
  
  try {
    await navigateTo('/register');
    
    // Fill registration form
    await fillInput('input[name="email"], input[type="email"]', email);
    await fillInput('input[name="password"], input[type="password"]', password);
    
    // Fill confirm password if exists
    if (await elementExists('input[name="confirmPassword"]', 2000)) {
      await fillInput('input[name="confirmPassword"]', password);
    }
    
    // Fill display name if provided and field exists
    if (displayName && await elementExists('input[name="displayName"]', 2000)) {
      await fillInput('input[name="displayName"]', displayName);
    }
    
    // Submit form
    await clickElement('button[type="submit"]');
    await waitForNavigation();
    
    // Verify registration success
    const isLoggedIn = await elementExists('.dashboard, [data-testid="dashboard"]', 5000);
    if (isLoggedIn) {
      log(`Successfully registered: ${email}`, 'success');
      return true;
    }
    
    // Check for success message
    if (await elementExists('.success-message, [data-testid="success"]', 3000)) {
      log(`Successfully registered: ${email}`, 'success');
      return true;
    }
    
    log(`Registration may have failed for: ${email}`, 'warn');
    return false;
  } catch (error) {
    log(`Failed to register user ${email}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Login with existing credentials
 */
async function login(email, password = DEFAULT_PASSWORD) {
  log(`Logging in as: ${email}`);
  
  try {
    await navigateTo('/login');
    
    // Fill login form
    await fillInput('input[name="email"], input[type="email"]', email);
    await fillInput('input[name="password"], input[type="password"]', password);
    
    // Submit form
    await clickElement('button[type="submit"]');
    await waitForNavigation();
    
    // Verify login success - check for dashboard or user menu
    const isLoggedIn = await elementExists('.dashboard, [data-testid="dashboard"], .user-menu', 5000);
    
    if (isLoggedIn) {
      log(`Successfully logged in as: ${email}`, 'success');
      return true;
    }
    
    log(`Login may have failed for: ${email}`, 'warn');
    return false;
  } catch (error) {
    log(`Failed to login as ${email}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Logout current user
 */
async function logout() {
  log('Logging out current user');
  
  try {
    // Try clicking logout button or link
    if (await elementExists('[data-testid="logout"], .logout-btn, a[href="/logout"]', 2000)) {
      await clickElement('[data-testid="logout"], .logout-btn, a[href="/logout"]');
      await waitForNavigation();
      log('Successfully logged out', 'success');
      return true;
    }
    
    // Try user menu dropdown
    if (await elementExists('.user-menu, .profile-menu', 2000)) {
      await clickElement('.user-menu, .profile-menu');
      await clickElement('[data-testid="logout"], .logout-btn, text=Logout');
      await waitForNavigation();
      log('Successfully logged out', 'success');
      return true;
    }
    
    // Fallback: navigate to logout URL
    await navigateTo('/logout');
    await waitForNavigation();
    log('Logged out via URL', 'success');
    return true;
  } catch (error) {
    log(`Failed to logout: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Check if currently logged in
 */
async function isLoggedIn() {
  return await elementExists('.dashboard, [data-testid="dashboard"], .user-menu', 3000);
}

/**
 * Login as owner account
 */
async function loginAsOwner(ownerEmail, ownerPassword = DEFAULT_PASSWORD) {
  return await login(ownerEmail, ownerPassword);
}

/**
 * Verify user can access dashboard
 */
async function verifyDashboardAccess() {
  try {
    await navigateTo('/dashboard');
    return await elementExists('.dashboard, [data-testid="dashboard"]', 5000);
  } catch {
    return false;
  }
}

module.exports = {
  registerUser,
  login,
  logout,
  isLoggedIn,
  loginAsOwner,
  verifyDashboardAccess
};
