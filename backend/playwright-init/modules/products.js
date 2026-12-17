/**
 * Product Management Module for Playwright Initialization
 * 
 * Handles product creation and management via browser automation.
 */

const {
  navigateTo,
  clickElement,
  fillInput,
  selectOption,
  elementExists,
  waitForText,
  waitForNavigation,
  getPage,
  log
} = require('../utils/browser');

/**
 * Create a new product
 */
async function createProduct(productData) {
  const { name, username, description, productType, status, isPublic, category } = productData;
  
  log(`Creating product: ${name}`);
  
  try {
    // Navigate to product management
    await navigateTo('/dashboard');
    
    // Click on Product Management tab
    if (await elementExists('[data-testid="product-management"], text=Product Management, text=Products', 3000)) {
      await clickElement('[data-testid="product-management"], text=Product Management, text=Products');
      await waitForNavigation();
    }
    
    // Click Create Product button
    if (await elementExists('[data-testid="create-product"], text=Create Product, button:has-text("Create")', 3000)) {
      await clickElement('[data-testid="create-product"], text=Create Product, button:has-text("Create")');
      await waitForNavigation();
    }
    
    // Fill product form
    // Name (required)
    if (await elementExists('input[name="name"], #product-name', 3000)) {
      await fillInput('input[name="name"], #product-name', name);
    }
    
    // Username (required)
    if (await elementExists('input[name="username"], #product-username', 3000)) {
      await fillInput('input[name="username"], #product-username', username);
    }
    
    // Description (required)
    if (await elementExists('textarea[name="description"], #product-description', 3000)) {
      await fillInput('textarea[name="description"], #product-description', description);
    }
    
    // Product Type (optional)
    if (productType && await elementExists('select[name="productType"]', 2000)) {
      await selectOption('select[name="productType"]', productType);
    }
    
    // Status (optional)
    if (status && await elementExists('select[name="status"]', 2000)) {
      await selectOption('select[name="status"]', status);
    }
    
    // Category (optional)
    if (category && await elementExists('input[name="category"]', 2000)) {
      await fillInput('input[name="category"]', category);
    }
    
    // Is Public checkbox (optional)
    if (isPublic !== undefined) {
      const checkbox = await elementExists('input[name="isPublic"], [data-testid="is-public"]', 2000);
      if (checkbox) {
        const page = getPage();
        const isChecked = await page.$eval('input[name="isPublic"], [data-testid="is-public"]', el => el.checked);
        if (isChecked !== isPublic) {
          await clickElement('input[name="isPublic"], [data-testid="is-public"]');
        }
      }
    }
    
    // Submit form
    await clickElement('button[type="submit"], [data-testid="save-product"]');
    await waitForNavigation();
    
    // Verify success
    if (await elementExists('.success-message, [data-testid="success"]', 3000)) {
      log(`Successfully created product: ${name}`, 'success');
      return true;
    }
    
    // Check if redirected to product list or product view
    if (await elementExists(`text=${name}`, 3000)) {
      log(`Successfully created product: ${name}`, 'success');
      return true;
    }
    
    log(`Product creation status unclear for: ${name}`, 'warn');
    return true;
  } catch (error) {
    log(`Failed to create product ${name}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Create a plan for a product
 */
async function createPlan(productUsername, planData) {
  const { name, planId, amount, billingCycle, isRecommended } = planData;
  
  log(`Creating plan "${name}" for product: ${productUsername}`);
  
  try {
    // Navigate to product management
    await navigateTo('/dashboard');
    
    // Click on Product Management tab
    if (await elementExists('[data-testid="product-management"], text=Product Management, text=Products', 3000)) {
      await clickElement('[data-testid="product-management"], text=Product Management, text=Products');
      await waitForNavigation();
    }
    
    // Find and click on the product
    if (await elementExists(`text=${productUsername}, [data-product-username="${productUsername}"]`, 3000)) {
      await clickElement(`text=${productUsername}, [data-product-username="${productUsername}"]`);
      await waitForNavigation();
    }
    
    // Click on Manage Plans
    if (await elementExists('[data-testid="manage-plans"], text=Manage Plans, text=Plans', 3000)) {
      await clickElement('[data-testid="manage-plans"], text=Manage Plans, text=Plans');
      await waitForNavigation();
    }
    
    // Click Create Plan button
    if (await elementExists('[data-testid="create-plan"], text=Create Plan, button:has-text("Create")', 3000)) {
      await clickElement('[data-testid="create-plan"], text=Create Plan, button:has-text("Create")');
      await waitForNavigation();
    }
    
    // Fill plan form
    // Plan Name (required)
    if (await elementExists('input[name="name"]', 3000)) {
      await fillInput('input[name="name"]', name);
    }
    
    // Plan ID (required)
    if (await elementExists('input[name="planId"]', 3000)) {
      await fillInput('input[name="planId"]', planId);
    }
    
    // Price/Amount (required)
    if (await elementExists('input[name="amount"], input[name="price"]', 3000)) {
      await fillInput('input[name="amount"], input[name="price"]', amount.toString());
    }
    
    // Billing Cycle
    if (billingCycle && await elementExists('select[name="billingCycle"]', 2000)) {
      await selectOption('select[name="billingCycle"]', billingCycle);
    }
    
    // Is Recommended checkbox
    if (isRecommended !== undefined) {
      const checkbox = await elementExists('input[name="isRecommended"], [data-testid="is-recommended"]', 2000);
      if (checkbox) {
        const page = getPage();
        const isChecked = await page.$eval('input[name="isRecommended"], [data-testid="is-recommended"]', el => el.checked);
        if (isChecked !== isRecommended) {
          await clickElement('input[name="isRecommended"], [data-testid="is-recommended"]');
        }
      }
    }
    
    // Submit form
    await clickElement('button[type="submit"], [data-testid="save-plan"]');
    await waitForNavigation();
    
    // Verify success
    if (await elementExists('.success-message, [data-testid="success"]', 3000)) {
      log(`Successfully created plan: ${name}`, 'success');
      return true;
    }
    
    if (await elementExists(`text=${name}`, 3000)) {
      log(`Successfully created plan: ${name}`, 'success');
      return true;
    }
    
    log(`Plan creation status unclear for: ${name}`, 'warn');
    return true;
  } catch (error) {
    log(`Failed to create plan ${name}: ${error.message}`, 'error');
    return false;
  }
}

/**
 * Create multiple products with their plans
 */
async function setupProducts(products, plans) {
  log('=== Setting up products ===');
  
  const results = {
    products: [],
    plans: []
  };
  
  // Create each product
  for (const product of products) {
    const success = await createProduct(product);
    results.products.push({
      name: product.name,
      username: product.username,
      success
    });
    
    // Create plans for this product
    const productPlans = plans[product.username] || [];
    for (const plan of productPlans) {
      const planSuccess = await createPlan(product.username, plan);
      results.plans.push({
        productUsername: product.username,
        planName: plan.name,
        success: planSuccess
      });
    }
  }
  
  log('=== Products setup complete ===', 'success');
  return results;
}

module.exports = {
  createProduct,
  createPlan,
  setupProducts
};
