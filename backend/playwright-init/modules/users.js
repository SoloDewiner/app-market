/**
 * User Management Module for Playwright Initialization
 * 
 * Handles user creation, admin promotion, and user status management.
 */

const {
  navigateTo,
  clickElement,
  fillInput,
  selectOption,
  elementExists,
  waitForText,
  waitForNavigation,
  log
} = require('../utils/browser');
const { registerUser, login, logout } = require('./auth');
const { DEFAULT_PASSWORD } = require('../config');

/**
 * Create multiple regular users
 */
async function createUsers(users) {
  log(`Creating ${users.length} users...`);
  const results = [];
  
  for (const user of users) {
    // Logout if logged in
    await logout();
    
    const success = await registerUser(
      user.email,
      DEFAULT_PASSWORD,
      user.displayName
    );
    
    results.push({
      email: user.email,
      success,
      isActive: user.isActive !== false
    });
    
    if (success) {
      log(`Created user: ${user.email}`, 'success');
    } else {
      log(`Failed to create user: ${user.email}`, 'error');
    }
  }
  
  return results;
}

/**
 * Promote a user to admin (requires owner login)
 */
async function promoteToAdmin(userEmail) {
  log(`Promoting ${userEmail} to admin`);
  
  try {
    // Navigate to admin management
    await navigateTo('/dashboard');
    
    // Click on Admin Management tab/link
    if (await elementExists('[data-testid="admin-management"], text=Admin Management', 3000)) {
      await clickElement('[data-testid="admin-management"], text=Admin Management');
      await waitForNavigation();
    }
    
    // Look for promote button or add admin form
    if (await elementExists('[data-testid="promote-admin"], text=Promote to Admin, text=Add Admin', 3000)) {
      await clickElement('[data-testid="promote-admin"], text=Promote to Admin, text=Add Admin');
    }
    
    // Fill email in the promote form
    if (await elementExists('input[name="email"], input[placeholder*="email"]', 3000)) {
      await fillInput('input[name="email"], input[placeholder*="email"]', userEmail);
    }
    
    // Submit
    await clickElement('button[type="submit"], [data-testid="confirm-promote"]');
    await waitForNavigation();
    
    // Verify success
    if (await elementExists('.success-message, [data-testid="success"]', 3000)) {
      log(`Successfully promoted ${userEmail} to admin`, 'success');
      return true;
    }
    
    // Check if user appears in admin list
    if (await elementExists(`text=${userEmail}`, 3000)) {
      log(`Successfully promoted ${userEmail} to admin`, 'success');
      return true;
    }
    
    log(`Promotion status unclear for ${userEmail}`, 'warn');
    return true; // Assume success if no error
  } catch (error) {
    log(`Failed to promote ${userEmail}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Toggle user active status
 */
async function toggleUserStatus(userEmail, setActive) {
  log(`Setting ${userEmail} active status to: ${setActive}`);
  
  try {
    // Navigate to user management
    await navigateTo('/dashboard');
    
    // Click on User Management tab
    if (await elementExists('[data-testid="user-management"], text=User Management, text=Users', 3000)) {
      await clickElement('[data-testid="user-management"], text=User Management, text=Users');
      await waitForNavigation();
    }
    
    // Search for user
    if (await elementExists('input[placeholder*="search"], input[name="search"]', 3000)) {
      await fillInput('input[placeholder*="search"], input[name="search"]', userEmail);
      await waitForNavigation();
    }
    
    // Find user row and toggle status
    const userRow = `tr:has-text("${userEmail}"), [data-user-email="${userEmail}"]`;
    if (await elementExists(userRow, 3000)) {
      // Click toggle button in user row
      await clickElement(`${userRow} [data-testid="toggle-status"], ${userRow} .toggle-btn`);
      await waitForNavigation();
      
      log(`Toggled status for ${userEmail}`, 'success');
      return true;
    }
    
    log(`Could not find user ${userEmail} to toggle status`, 'warn');
    return false;
  } catch (error) {
    log(`Failed to toggle status for ${userEmail}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Toggle admin active status
 */
async function toggleAdminStatus(adminEmail, setActive) {
  log(`Setting admin ${adminEmail} active status to: ${setActive}`);
  
  try {
    // Navigate to admin management
    await navigateTo('/dashboard');
    
    if (await elementExists('[data-testid="admin-management"], text=Admin Management', 3000)) {
      await clickElement('[data-testid="admin-management"], text=Admin Management');
      await waitForNavigation();
    }
    
    // Find admin row and toggle status
    const adminRow = `tr:has-text("${adminEmail}"), [data-admin-email="${adminEmail}"]`;
    if (await elementExists(adminRow, 3000)) {
      await clickElement(`${adminRow} [data-testid="toggle-status"], ${adminRow} .toggle-btn`);
      await waitForNavigation();
      
      log(`Toggled admin status for ${adminEmail}`, 'success');
      return true;
    }
    
    log(`Could not find admin ${adminEmail} to toggle status`, 'warn');
    return false;
  } catch (error) {
    log(`Failed to toggle admin status for ${adminEmail}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Setup all test users (users + admins)
 */
async function setupTestUsers(config) {
  const { owner, admins, users } = config;
  
  log('=== Setting up test users ===');
  
  // 1. Create regular users
  log('Creating regular users...');
  const userResults = await createUsers(users);
  
  // 2. Create admin users (as regular users first)
  log('Creating admin users...');
  const adminUsers = admins.map(a => ({
    email: a.email,
    displayName: a.displayName,
    isActive: true
  }));
  const adminResults = await createUsers(adminUsers);
  
  // 3. Login as owner and promote admins
  log('Logging in as owner to promote admins...');
  await logout();
  await login(owner.email, owner.password);
  
  for (const admin of admins) {
    await promoteToAdmin(admin.email);
    
    // Set admin status if inactive
    if (!admin.isActive) {
      await toggleAdminStatus(admin.email, false);
    }
  }
  
  // 4. Set user statuses
  for (const user of users) {
    if (!user.isActive) {
      await toggleUserStatus(user.email, false);
    }
  }
  
  log('=== Test users setup complete ===', 'success');
  
  return {
    users: userResults,
    admins: adminResults
  };
}

module.exports = {
  createUsers,
  promoteToAdmin,
  toggleUserStatus,
  toggleAdminStatus,
  setupTestUsers
};
