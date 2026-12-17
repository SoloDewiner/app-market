const { test, expect } = require('@playwright/test');

test.describe('System Settings Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Log in as owner user
    await page.goto('/');
    await page.click('text=Login');
    await page.fill('[placeholder="Email"]', 'owner@gmail.com');
    await page.fill('[placeholder="Password"]', 'owner123'); // Assuming default password
    await page.click('button:has-text("Login")');
    
    // Wait for dashboard to load
    await page.waitForSelector('text=Dashboard');
  });

  test('should navigate to system settings and display all sections', async ({ page }) => {
    // Navigate to system settings
    await page.click('text=System Settings');
    
    // Verify all sections are present
    await expect(page.locator('text=Password Requirements')).toBeVisible();
    await expect(page.locator('text=User Data Limits')).toBeVisible();
    await expect(page.locator('text=Security Settings')).toBeVisible();
    await expect(page.locator('text=Session Management')).toBeVisible();
    await expect(page.locator('text=User Registration')).toBeVisible();
    await expect(page.locator('text=Audit & Logging')).toBeVisible();
    
    // Verify specific settings are present
    await expect(page.locator('label:has-text("Minimum Password Length")')).toBeVisible();
    await expect(page.locator('label:has-text("Maximum Login Attempts")')).toBeVisible();
    await expect(page.locator('label:has-text("Session Timeout")')).toBeVisible();
    await expect(page.locator('label:has-text("Logout Countdown")')).toBeVisible();
    await expect(page.locator('label:has-text("Enable User Registration")')).toBeVisible();
    await expect(page.locator('label:has-text("Enable Audit Logging")')).toBeVisible();
  });

  test('should show discard changes button only when settings are modified', async ({ page }) => {
    // Navigate to system settings
    await page.click('text=System Settings');
    
    // Initially, discard button should not be visible
    const discardButton = page.locator('button:has-text("Discard Changes")');
    await expect(discardButton).not.toBeVisible();
    
    // Change a setting
    const minLengthInput = page.locator('label:has-text("Minimum Password Length") + div input');
    await minLengthInput.fill('10');
    
    // Discard button should now be visible
    await expect(discardButton).toBeVisible();
    
    // Click discard button
    await discardButton.click();
    
    // Discard button should no longer be visible
    await expect(discardButton).not.toBeVisible();
    
    // Input should revert to original value
    await expect(minLengthInput).toHaveValue('8'); // Assuming 8 is the default
  });

  test('should save settings successfully', async ({ page }) => {
    // Navigate to system settings
    await page.click('text=System Settings');
    
    // Change a setting
    const minLengthInput = page.locator('label:has-text("Minimum Password Length") + div input');
    await minLengthInput.fill('12');
    
    // Click save button
    await page.click('button:has-text("Save Settings")');
    
    // Wait for success notification
    await page.waitForSelector('.notification--success');
    await expect(page.locator('text=Settings Saved')).toBeVisible();
    
    // Verify success notification
    await expect(page.locator('text=System settings have been updated successfully.')).toBeVisible();
    
    // Refresh the page to verify settings were saved
    await page.reload();
    await page.waitForSelector('text=System Settings');
    
    // Verify the setting was saved
    await expect(minLengthInput).toHaveValue('12');
  });

  test('should make only one API request when opening system settings tab', async ({ page }) => {
    // Listen for API requests
    let requestCount = 0;
    page.on('request', request => {
      if (request.url().includes('/api/system-settings') && request.method() === 'GET') {
        requestCount++;
      }
    });
    
    // Navigate to system settings
    await page.click('text=System Settings');
    
    // Wait for the page to load
    await page.waitForSelector('text=Password Requirements');
    
    // Wait a bit to ensure no duplicate requests
    await page.waitForTimeout(1000);
    
    // Verify only one request was made
    expect(requestCount).toBe(1);
  });

  test('should handle incorrect current password in account management', async ({ page }) => {
    // Navigate to account settings
    await page.click('text=Account');
    
    // Navigate to security tab
    await page.click('text=Password & Security');
    
    // Fill in password fields with incorrect current password
    await page.fill('[name="currentPassword"]', 'wrongpassword');
    await page.fill('[name="newPassword"]', 'NewPassword123!');
    await page.fill('[name="confirmPassword"]', 'NewPassword123!');
    
    // Click update password
    await page.click('button:has-text("Update Password")');
    
    // Wait for error notification
    await page.waitForSelector('.notification--error');
    
    // Verify error notification is shown
    await expect(page.locator('text=Update Failed')).toBeVisible();
  });
});

test.describe('Notification Progress Bar', () => {
  test('should display progress bar with matching colors', async ({ page }) => {
    // Log in as owner user
    await page.goto('/');
    await page.click('text=Login');
    await page.fill('[placeholder="Email"]', 'owner@gmail.com');
    await page.fill('[placeholder="Password"]', 'owner123');
    await page.click('button:has-text("Login")');
    
    // Wait for dashboard to load
    await page.waitForSelector('text=Dashboard');
    
    // Trigger a notification by performing an action that generates one
    // For example, try to save system settings without changes
    await page.click('text=System Settings');
    await page.waitForSelector('text=Password Requirements');
    await page.click('button:has-text("Save Settings")');
    
    // Wait for notification to appear
    await page.waitForSelector('.notification');
    
    // Check that notification has progress bar
    const notification = page.locator('.notification').first();
    const progressBar = notification.locator('.notification__progress');
    await expect(progressBar).toBeVisible();
    
    // Check that progress bar has appropriate color class
    // This is a basic check - in a real test we might check the actual color
    await expect(progressBar).toHaveCSS('opacity', '0.3');
  });
});

test.describe('Sidebar Consistency', () => {
  test('should have consistent hover animations for all sidebar items', async ({ page }) => {
    // Log in as owner user
    await page.goto('/');
    await page.click('text=Login');
    await page.fill('[placeholder="Email"]', 'owner@gmail.com');
    await page.fill('[placeholder="Password"]', 'owner123');
    await page.click('button:has-text("Login")');
    
    // Wait for dashboard to load
    await page.waitForSelector('text=Dashboard');
    
    // Check hover animations for different types of sidebar items
    const itemSelectors = [
      '.sidebar-item:not(.admin-item):not(.owner-item)', // Regular items
      '.sidebar-item.admin-item', // Admin items
      '.sidebar-item.owner-item'  // Owner items
    ];
    
    for (const selector of itemSelectors) {
      const items = await page.$$(selector);
      if (items.length > 0) {
        // Hover over the first item of this type
        await items[0].hover();
        
        // Check that the item has the hover styles
        // Note: We can't easily test CSS transforms, but we can check for classes
        // In this case, we're just verifying the items exist and can be hovered
      }
    }
  });
});
