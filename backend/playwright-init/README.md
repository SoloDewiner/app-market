# Playwright Database Initialization

This directory contains a modular, browser-automation-based initialization system for the App Market database. It uses Playwright to create test data through the actual application UI, ensuring data integrity and realistic test scenarios.

## Why Playwright?

Instead of directly manipulating the database, this approach:
- **Validates the UI flow** - Ensures the application works as expected
- **Creates realistic data** - Data goes through all validation and business logic
- **Tests the full stack** - Frontend, backend, and database are all exercised
- **Catches regressions** - If initialization fails, something is broken

## Exception: Payments

Payments and invoices are still created via **direct database manipulation** because:
- We don't want to process real payments during testing
- Payment gateways would reject test transactions
- Invoice expiration testing requires specific timestamps

## Directory Structure

```
playwright-init/
├── index.js           # Main entry point
├── config.js          # Test data configuration
├── README.md          # This file
├── utils/
│   └── browser.js     # Browser automation utilities
└── modules/
    ├── auth.js        # Authentication (login, register, logout)
    ├── users.js       # User management (create, promote, toggle status)
    ├── products.js    # Product management (create products, plans)
    └── payments.js    # Payments (DIRECT DB - exception)
```

## Usage

### Full Initialization
```bash
cd backend
node playwright-init/index.js
```

### With Options
```bash
# Run with visible browser (for debugging)
node playwright-init/index.js --no-headless

# Run with slow motion (100ms delay between actions)
node playwright-init/index.js --slow

# Only create users
node playwright-init/index.js --users-only

# Only create products
node playwright-init/index.js --products-only

# Only create payments (direct DB)
node playwright-init/index.js --payments-only

# Skip payment creation
node playwright-init/index.js --skip-payments
```

### From Docker
```bash
docker-compose exec backend node playwright-init/index.js
```

## Configuration

Edit `config.js` to modify:
- `BASE_URL` - Application URL
- `DEFAULT_PASSWORD` - Password for all test users
- `TEST_USERS` - Owner, admins, and regular users
- `TEST_PRODUCTS` - Products to create
- `TEST_PLANS` - Plans for each product

## Modules

### auth.js
- `registerUser(email, password, displayName)` - Register new user
- `login(email, password)` - Login with credentials
- `logout()` - Logout current user
- `isLoggedIn()` - Check if logged in

### users.js
- `createUsers(users)` - Create multiple users
- `promoteToAdmin(email)` - Promote user to admin
- `toggleUserStatus(email, active)` - Enable/disable user
- `setupTestUsers(config)` - Full user setup

### products.js
- `createProduct(productData)` - Create a product
- `createPlan(productUsername, planData)` - Create a plan
- `setupProducts(products, plans)` - Full product setup

### payments.js (Direct DB)
- `createSubscription(userId, planId, productId, options)` - Create subscription
- `createPayment(userId, options)` - Create payment/invoice
- `createTestInvoices(userId, count)` - Create test invoices
- `createExpiredInvoicesForTesting(userId, count)` - Create expired invoices

## Adding New Modules

1. Create a new file in `modules/`
2. Import browser utilities from `../utils/browser`
3. Export your functions
4. Import and use in `index.js`

Example:
```javascript
const { navigateTo, clickElement, fillInput, log } = require('../utils/browser');

async function myNewFunction() {
  log('Doing something...');
  await navigateTo('/some-page');
  await fillInput('input[name="field"]', 'value');
  await clickElement('button[type="submit"]');
  log('Done!', 'success');
}

module.exports = { myNewFunction };
```

## Troubleshooting

### Browser doesn't open
- Ensure Playwright is installed: `npm install playwright`
- Try running with `--no-headless` to see what's happening

### Login fails
- Check if the application is running
- Verify credentials in `config.js`
- Check for UI changes in login form selectors

### Element not found
- UI may have changed - update selectors in module files
- Use `--slow` and `--no-headless` to debug
- Check browser console for errors

## Dependencies

- `playwright` - Browser automation
- `mongoose` - Database connection (for payments only)
- `bcrypt` - Password hashing (for owner bootstrap)
