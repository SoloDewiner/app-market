# App Market - Complete User Guide & Testing Documentation

This document provides step-by-step instructions for using all features of the App Market platform, including authentication flows, navigation, and detailed testing procedures.

## Table of Contents
- [Getting Started](#getting-started)
- [Authentication](#authentication)
- [Dashboard Navigation](#dashboard-navigation)
- [Feature Guides](#feature-guides)
- [API Endpoints Reference](#api-endpoints-reference)
- [Testing Procedures](#testing-procedures)

---

## Getting Started

### Prerequisites
- Docker and Docker Compose installed
- Node.js 16+ (for local development)
- MongoDB 4.4+ (handled by Docker)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd app-market
   ```

2. **Start the application**
   ```bash
   docker-compose up -d
   ```

3. **Initialize the database**
   ```bash
   docker-compose exec backend node init-db.js
   ```

4. **Access the application**
   - Open browser: `http://localhost`
   - Default owner credentials:
     - Email: `owner@gmail.com`
     - Password: `test1234`

---

## Authentication

### 1. Sign Up (Registration)

**Flow:**
1. Navigate to `http://localhost`
2. Click "Sign In" button in navigation
3. Click "Sign Up" button in the login modal
4. Fill in registration form:
   - Email (required)
   - Password (required, min 8 characters)
   - Display Name (optional)
5. Click "Sign Up" button
6. System creates account and redirects to dashboard

**API Endpoint:**
```
POST /api/auth/register
Content-Type: application/json

Body:
{
  "email": "user@example.com",
  "password": "password123",
  "displayName": "John Doe"
}

Response (201):
{
  "message": "User registered successfully",
  "token": "jwt_token_here",
  "user": {
    "_id": "user_id",
    "email": "user@example.com",
    "displayName": "John Doe",
    "roles": ["user"],
    "isActive": true
  }
}
```

### 2. Sign In (Login)

**Flow:**
1. Navigate to `http://localhost`
2. Click "Sign In" button
3. Enter credentials:
   - Email
   - Password
4. Click "Sign In" button
5. If 2FA enabled, enter verification code
6. System authenticates and redirects to dashboard

**API Endpoint:**
```
POST /api/auth/login
Content-Type: application/json

Body:
{
  "email": "owner@gmail.com",
  "password": "test1234"
}

Response (200):
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": {
    "_id": "user_id",
    "email": "owner@gmail.com",
    "displayName": "Owner User",
    "roles": ["owner"],
    "isActive": true,
    "balanceUSD": 2500.75
  }
}
```

### 3. Two-Factor Authentication (2FA)

**Enable 2FA:**
1. Login to dashboard
2. Navigate to Profile tab
3. Scroll to "Two-Factor Authentication" section
4. Click "Enable 2FA" button
5. Scan QR code with authenticator app (Google Authenticator, Authy, etc.)
6. Enter verification code
7. Save backup codes securely

**Login with 2FA:**
1. Enter email and password
2. System prompts for 2FA code
3. Enter 6-digit code from authenticator app
4. System validates and grants access

**API Endpoints:**
```
POST /api/auth/2fa/setup
Authorization: Bearer {token}

Response (200):
{
  "secret": "base32_secret",
  "qrCode": "data:image/png;base64,...",
  "backupCodes": ["code1", "code2", ...]
}

POST /api/auth/2fa/verify
Authorization: Bearer {token}
Body: { "token": "123456" }

POST /api/auth/2fa/disable
Authorization: Bearer {token}
Body: { "token": "123456" }
```

### 4. Logout

**Flow:**
1. Click profile menu (top right)
2. Click "Logout"
3. System clears session and redirects to landing page

**API Endpoint:**
```
POST /api/auth/logout
Authorization: Bearer {token}

Response (200):
{
  "message": "Logged out successfully"
}
```

---

## Dashboard Navigation

### Main Navigation Structure

```
Dashboard
├── User Section
│   ├── Overview (Dashboard home)
│   ├── Account (Profile settings)
│   ├── Orders (Order history)
│   ├── Payments (Payment management)
│   └── Subscriptions (Active subscriptions)
│
├── Admin Panel (Admin & Owner only)
│   ├── Admin Dashboard
│   ├── User Management ⭐ NEW FEATURES
│   ├── Analytics
│   └── Reports
│
└── Owner Panel (Owner only)
    ├── Product Management ⭐ IMPROVED
    ├── Admin Management
    ├── System Monitor
    └── System Settings
```

### Accessing Tabs

**Method 1: Sidebar Menu (Desktop)**
- Click hamburger menu icon (top left)
- Click desired tab from sidebar
- Sidebar auto-closes after selection

**Method 2: Direct Navigation**
- Tabs are accessible via URL routes
- Example: `http://localhost/dashboard?tab=products`

---

## Feature Guides

### Product Management Tab

**Access:** Owner only  
**Purpose:** Create, edit, and manage all products

#### Viewing Products

**Tile View (Default):**
1. Navigate to Product Management tab
2. Products display in grid layout with consistent glass effect ⭐ **FIXED**
3. Glass effect applies to all product cards without hovering
4. Each card shows:
   - Product icon
   - Name and username
   - Status badge
   - Description
   - Product type and category
   - Analytics (subscriptions, revenue)
   - Action buttons

**List View:**
1. Click "List View" button
2. Products display in table format
3. Sortable columns
4. Compact information display

#### Creating a Product

**Flow:**
1. Click "Create Product" button
2. Fill in product form:
   - **Basic Information:**
     - Product Name (required)
     - Username (required, unique)
     - Description (required)
     - Product Type (required)
     - Category (optional) ⭐ NEW
     - Status (draft/active/inactive/archived)
     - Pricing Model (subscription/one_time/usage_based/freemium)
   - **Product Icon:**
     - Upload image with cropper
     - OR enter icon URL ⭐ NEW
   - **Visibility:**
     - Public/Private toggle (styled checkbox) ⭐ **FIXED**
     - All checkboxes now use consistent styling from System Settings
     - Single checkbox behavior (no duplicate checkboxes)
   - **Tags:**
     - Add relevant tags
   - **Delivery Configuration:**
     - Varies by product type
     - Application: Download URL, version, platforms
     - Service/API: Endpoints, webhooks
     - Physical: Shipping, dimensions, weight
     - Digital Content: Content URL, type
   - **Usage Limits:**
     - Enable/disable usage tracking
     - Set limits and reset periods
   - **Integration Settings:**
     - Authentication method
     - Token expiration
     - Multiple sessions
   - **SEO Settings:**
     - Meta title, description
     - Keywords
3. Click "Save Product" or "Create Product"

**API Endpoint:**
```
POST /api/products
Authorization: Bearer {token}
Content-Type: application/json

Body:
{
  "name": "Premium Analytics Suite",
  "username": "analytics-suite",
  "description": "Advanced analytics tools",
  "icon": "https://example.com/icon.png",
  "productType": "application",
  "status": "active",
  "isPublic": true,
  "category": "Productivity",
  "tags": ["analytics", "business"],
  "pricingModel": "subscription",
  "deliveryConfig": {
    "downloadUrl": "https://example.com/download",
    "version": "2.1.0",
    "platform": ["windows", "mac", "linux"]
  }
}

Response (201):
{
  "message": "Product created successfully",
  "product": { ...product_object }
}
```

#### Viewing Product Details

**Flow:**
1. Click "View" button on any product
2. System displays product details in tile view only ⭐ UPDATED
3. View sections:
   - Product header with icon and status
   - Analytics overview (subscriptions, revenue, conversion)
   - Product information
   - Plans overview
   - Delivery configuration
   - Usage limits (if enabled)
   - Tags
   - Integration settings
   - SEO settings (if configured)

**API Endpoint:**
```
GET /api/products/{productId}
Authorization: Bearer {token}

Response (200):
{
  "product": { ...complete_product_object }
}
```

#### Managing Product Plans

**Flow:**
1. Click "Plans" button on product or "Manage Plans" in details view
2. View existing plans in tile layout
3. Create new plan:
   - Click "Create Plan" button
   - Fill in plan form:
     - Plan Name (required)
     - Plan ID (required, unique)
     - Description
     - Pricing:
       - Amount (required)
       - Currency (default: USD)
       - Billing Cycle (monthly/quarterly/yearly/one_time)
     - Free Trial (styled checkbox) ⭐ **FIXED**
       - Enable toggle
       - Trial days (if enabled)
     - Features list
     - Status (active/inactive/archived)
     - Public visibility (styled checkbox) ⭐ **FIXED**
     - Recommended badge (styled checkbox) ⭐ **FIXED**
     - All plan checkboxes use consistent styling from System Settings
   - Click "Create Plan"
4. Edit existing plan:
   - Click "Edit" on plan card
   - Modify fields
   - Click "Update Plan"
5. Delete plan:
   - Click "Delete" on plan card
   - Confirm deletion
6. Reorder plans:
   - Drag and drop plan cards
   - Order saved automatically

**API Endpoints:**
```
GET /api/products/{productId}/plans
Authorization: Bearer {token}

POST /api/products/{productId}/plans
Authorization: Bearer {token}
Body: { ...plan_data }

PUT /api/products/plans/{planId}
Authorization: Bearer {token}
Body: { ...updated_plan_data }

DELETE /api/products/plans/{planId}
Authorization: Bearer {token}

PUT /api/products/{productId}/plans/reorder
Authorization: Bearer {token}
Body: { "planIds": ["id1", "id2", "id3"] }
```

#### Filtering and Searching Products

**Search:**
1. Enter text in search box
2. Press Enter or click search button
3. Results filter by name or username

**Filter by Status:**
1. Click status dropdown
2. Select: All Status, Active, Inactive, Draft, or Archived
3. Products filter automatically

**Filter by Type:**
1. Click type dropdown
2. Select product type
3. Products filter automatically

---

### User Management Tab

**Access:** Admin and Owner  
**Purpose:** Manage users, roles, and permissions

#### Viewing Users

**Flow:**
1. Navigate to User Management tab
2. View user list with columns:
   - Name (with avatar)
   - Email
   - Role (User/Admin/Owner)
   - User Access (Active/Inactive)
   - Admin Access (Active/Inactive/N/A)
   - Created date
   - Last Login
   - Actions

#### User Actions

**View User Info ⭐ NEW:**
1. Click "View User Info" button (info icon)
2. Modal opens with tabs:
   - **Overview:**
     - Account information (email, display name, role, status)
     - Account balance
     - Quick stats (subscriptions, invoices, total spent)
   - **Subscriptions:**
     - List of active subscriptions
     - Product and plan details
     - Pricing and billing cycle
     - Start and next billing dates
   - **Invoices:**
     - Invoice history table
     - Pending invoices section
     - Status indicators
   - **Activity:**
     - Recent user activity log
     - Timestamps for actions
3. Click X or outside modal to close

**Access Control:**
- Admins can view info for regular users only
- Owner can view info for all users including admins
- Owner account info button is hidden

**API Endpoint:**
```
GET /api/auth/users/{userId}/details
Authorization: Bearer {token}

Response (200):
{
  "balance": 87.45,
  "subscriptions": [
    {
      "productName": "Premium Analytics Suite",
      "planName": "Professional Plan",
      "status": "active",
      "price": 29.99,
      "currency": "USD",
      "billingCycle": "monthly",
      "startDate": "2025-01-01T00:00:00.000Z",
      "nextBillingDate": "2025-02-01T00:00:00.000Z"
    }
  ],
  "totalInvoices": 20,
  "invoices": [
    {
      "invoiceId": "ORD-123456",
      "date": "2025-01-15T10:30:00.000Z",
      "amount": 50.00,
      "currency": "USD",
      "status": "completed"
    }
  ],
  "pendingInvoices": [],
  "totalSpent": 450.00,
  "activities": [
    {
      "action": "Logged in",
      "timestamp": "2025-01-20T08:15:00.000Z"
    }
  ]
}
```

**Toggle User Status:**
1. Click on status badge (Active/Inactive)
2. Status toggles immediately
3. Inactive users cannot log in

**Toggle Admin Status (Owner only):**
1. Click on admin access badge
2. Status toggles for admin users
3. Inactive admin access prevents admin panel access

**Promote to Admin (Owner only):**
1. Click "Promote" button (shield icon)
2. Confirm promotion
3. User gains admin role

**Demote Admin (Owner only):**
1. Click "Demote" button (crossed shield icon)
2. Confirm demotion
3. User loses admin role

**Delete User:**
1. Click "Delete" button (trash icon)
2. Confirm deletion
3. User permanently removed
4. Owner accounts cannot be deleted

**API Endpoints:**
```
GET /api/auth/users?page=1&limit=10&search=query
Authorization: Bearer {token}

PUT /api/auth/users/{userId}/status
Authorization: Bearer {token}
Body: { "isActive": true/false }

PUT /api/auth/admins/{userId}/status
Authorization: Bearer {token}
Body: { "adminActive": true/false }

POST /api/auth/users/{userId}/promote
Authorization: Bearer {token}

POST /api/auth/users/{userId}/demote
Authorization: Bearer {token}

DELETE /api/auth/users/{userId}
Authorization: Bearer {token}
```

#### Searching and Sorting Users

**Search:**
1. Enter email or name in search box
2. Press Enter or click search button
3. Results filter in real-time

**Sort:**
1. Click any column header
2. First click: ascending order
3. Second click: descending order
4. Third click: remove sort

**Pagination & Summary:**
1. **Global Summary Statistics:**
   - Active Users count shows total active users across all pages
   - Active Admins count shows total active admins across all pages
   - Summary reflects global database counts, not current page only

2. **Enhanced Pagination:**
   - Use "Previous" and "Next" buttons to navigate
   - Change items per page (10/30/50/75/100) - setting persists after refresh
   - View current page and total items
   - Items per page preference saved in localStorage
   - Refresh button respects current pagination settings

3. **Search & Filter:**
   - Search users by email or display name
   - Results update in real-time
   - Search works across all pages

---

### Payments Tab

**Access:** All authenticated users  
**Purpose:** Manage account balance and payment history

#### Viewing Balance

**Display:**
- Current balance shown in header
- Click eye icon to show/hide balance
- Balance updates in real-time

#### Adding Funds

**Flow:**
1. Click "Add Funds" button
2. Enter amount (USD)
3. System calculates:
   - Fee (3%)
   - Total amount
   - Crypto amount (BTC)
4. QR code generated for payment
5. Copy wallet address
6. Send crypto to address
7. Payment auto-confirms when received
8. Balance updates automatically

**API Endpoints:**
```
POST /api/payments/create
Authorization: Bearer {token}
Body: { "amount": 100.00 }

Response (201):
{
  "invoice": {
    "_id": "invoice_id",
    "orderNumber": "ORD-123456",
    "sourceAmount": 100.00,
    "feeAmount": 3.00,
    "totalAmount": 103.00,
    "cryptoAmount": 0.0025,
    "cryptoCurrency": "BTC",
    "walletAddress": "bc1q...",
    "qrCode": "data:image/png;base64,...",
    "expireAt": "2025-01-21T00:00:00.000Z",
    "status": "pending"
  }
}

GET /api/payments?page=1&limit=10
Authorization: Bearer {token}

PUT /api/payments/{invoiceId}/cancel
Authorization: Bearer {token}
```

#### Viewing Payment History

**Display:**
- Table with columns:
  - Order Number
  - Date
  - Amount
  - Status (Pending/Completed/Expired/Cancelled)
  - Actions
- Filter by status
- Search by order number
- Pagination controls

---

### System Settings Tab

**Access:** Owner only  
**Purpose:** Configure system-wide settings

#### Available Settings

**Security Settings:**
- Max login attempts
- Lockout duration (minutes)
- Session timeout (minutes)
- Logout countdown (seconds)

**User Registration:**
- Enable/disable registration (styled checkbox)
- Require email verification (styled checkbox)

**Audit Logging:**
- Enable/disable logging (styled checkbox)
- Retention period (days)

**Two-Factor Authentication:**
- Enable/disable 2FA (styled checkbox)

**Maintenance Mode:**
- Enable/disable maintenance (styled checkbox)
- Maintenance message

**Performance:**
- API rate limit (requests/minute)
- Backup frequency

**Flow:**
1. Navigate to System Settings tab
2. Modify desired settings
3. Click "Save Changes" button
4. Or click "Discard Changes" to revert

**API Endpoints:**
```
GET /api/system-settings
Authorization: Bearer {token}

PUT /api/system-settings
Authorization: Bearer {token}
Body: { ...settings_object }
```

---

### Profile Tab

**Access:** All authenticated users  
**Purpose:** Manage personal account settings

#### Updating Profile

**Avatar Selection:**
1. Choose from predefined icons
2. Upload custom icon
3. Upload profile picture
4. Changes save automatically

**Display Name:**
1. Enter new display name
2. Click "Save" button

**Password Change:**
1. Enter current password
2. Enter new password
3. Confirm new password
4. Click "Change Password"

**API Endpoints:**
```
GET /api/auth/profile
Authorization: Bearer {token}

PUT /api/auth/profile
Authorization: Bearer {token}
Body: { "displayName": "New Name" }

POST /api/auth/profile/avatar
Authorization: Bearer {token}
Content-Type: multipart/form-data
Body: FormData with image file

PUT /api/auth/profile/password
Authorization: Bearer {token}
Body: {
  "currentPassword": "old_pass",
  "newPassword": "new_pass"
}
```

---

## API Endpoints Reference

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh auth token
- `GET /api/auth/validate` - Validate token
- `POST /api/auth/2fa/setup` - Setup 2FA
- `POST /api/auth/2fa/verify` - Verify 2FA code
- `POST /api/auth/2fa/disable` - Disable 2FA

### User Management
- `GET /api/auth/users` - Get all users (paginated)
- `GET /api/auth/users/:id` - Get user by ID
- `GET /api/auth/users/:id/details` - Get detailed user info ⭐ NEW
- `PUT /api/auth/users/:id` - Update user
- `PUT /api/auth/users/:id/status` - Toggle user status
- `DELETE /api/auth/users/:id` - Delete user
- `POST /api/auth/users/:id/promote` - Promote to admin
- `POST /api/auth/users/:id/demote` - Demote admin
- `PUT /api/auth/admins/:id/status` - Toggle admin status

### Product Management
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `GET /api/products/:id/analytics` - Get product analytics

### Product Plans
- `GET /api/products/:id/plans` - Get plans for product
- `POST /api/products/:id/plans` - Create plan
- `GET /api/products/plans/:id` - Get plan by ID
- `PUT /api/products/plans/:id` - Update plan
- `DELETE /api/products/plans/:id` - Delete plan
- `PUT /api/products/:id/plans/reorder` - Reorder plans

### Payments
- `GET /api/payments` - Get user payments
- `POST /api/payments/create` - Create payment invoice
- `GET /api/payments/:id` - Get payment by ID
- `PUT /api/payments/:id/cancel` - Cancel payment
- `POST /api/payments/webhook` - Payment webhook

### System Settings
- `GET /api/system-settings` - Get settings (owner only)
- `PUT /api/system-settings` - Update settings (owner only)

### Profile
- `GET /api/auth/profile` - Get current user profile
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/profile/avatar` - Upload avatar
- `PUT /api/auth/profile/password` - Change password

---

## Recent Fixes & Improvements ⭐ LATEST UPDATE

### User Management Enhancements
- **Global Summary Statistics**: Active Users and Active Admins now show total counts across all pages, not just current page
- **Persistent Pagination**: Items per page setting now persists after page refresh using localStorage
- **Enhanced Refresh**: Refresh button now respects current pagination and search settings
- **Fixed Admin Display**: Owner and admin accounts now properly visible in user management

### Product Management UI Fixes
- **Consistent Glass Effect**: Product cards now maintain glass effect without hovering, fixed white background issue
- **Proper CSS Variables**: Updated to use centralized glassmorphism variables for consistent styling

### Checkbox Styling Standardization
- **Fixed Duplicate Checkboxes**: Resolved issue showing two checkboxes when clicking in Product and Plan forms
- **Consistent Styling**: All checkboxes now use the same styling as System Settings
- **Removed Conflicting CSS**: Cleaned up conflicting checkbox styles in ProductForm.css and PlanManagement.css
- **Proper Component Usage**: All forms now correctly use the common Checkbox component

### Technical Improvements
- **Backend Summary API**: Added summary statistics endpoint for global user counts
- **Frontend State Management**: Enhanced state management for pagination and summary data
- **CSS Cleanup**: Removed duplicate and conflicting checkbox styles across components

---

## Testing Procedures

### Test Credentials

**Owner Account:**
- Email: `owner@gmail.com`
- Password: `test1234`
- Access: Full system access

**Admin Accounts:**
- `e1@gmail.com` / `test1234` (Active admin)
- `e2@gmail.com` / `test1234` (Active admin)
- `e3@gmail.com` / `test1234` (Inactive admin)

**Regular Users:**
- `e4@gmail.com` through `e15@gmail.com`
- Password: `test1234`
- e8, e9, e10, e13, e14, e15 are inactive

### Manual Testing Checklist

#### Authentication Tests
- [ ] Register new user
- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Enable 2FA
- [ ] Login with 2FA
- [ ] Disable 2FA
- [ ] Logout

#### Product Management Tests
- [ ] View products in tile view
- [ ] View products in list view
- [ ] Search products
- [ ] Filter by status
- [ ] Filter by type
- [ ] Create new product
- [ ] Edit existing product
- [ ] View product details (tile view only)
- [ ] Delete product
- [ ] Create product plan
- [ ] Edit product plan
- [ ] Delete product plan
- [ ] Reorder plans

#### User Management Tests
- [ ] View all users
- [ ] Search users
- [ ] Sort users by column
- [ ] Toggle user status
- [ ] Toggle admin status (owner only)
- [ ] Promote user to admin (owner only)
- [ ] Demote admin to user (owner only)
- [ ] Delete user
- [ ] View user info (regular user) ⭐ NEW
- [ ] View user info (admin user, owner only) ⭐ NEW
- [ ] Check subscriptions tab in user info
- [ ] Check invoices tab in user info
- [ ] Check activity tab in user info

#### Payment Tests
- [ ] View balance
- [ ] Add funds
- [ ] View payment history
- [ ] Filter payments by status
- [ ] Cancel pending payment

#### System Settings Tests (Owner only)
- [ ] Update security settings
- [ ] Toggle user registration
- [ ] Enable/disable audit logging
- [ ] Enable/disable 2FA requirement
- [ ] Enable maintenance mode
- [ ] Update performance settings
- [ ] Save changes
- [ ] Discard changes

#### Profile Tests
- [ ] Update display name
- [ ] Change avatar
- [ ] Upload custom icon
- [ ] Upload profile picture
- [ ] Change password
- [ ] Enable 2FA from profile

### Automated Testing

**Backend Tests:**
```bash
cd backend
npm test
```

**Frontend Tests:**
```bash
cd frontend
npm test
```

**Integration Tests:**
```bash
npm run test:integration
```

### Browser Testing

**Supported Browsers:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Test Scenarios:**
1. Light mode / Dark mode toggle
2. Responsive design (mobile, tablet, desktop)
3. Glass effect rendering
4. Modal interactions
5. Form validations
6. Real-time updates

---

## Troubleshooting

### Common Issues

**Cannot login:**
- Check credentials
- Verify account is active
- Check if 2FA is enabled
- Clear browser cache

**Products not loading:**
- Check network connection
- Verify authentication token
- Refresh page
- Check browser console for errors

**Payment not confirming:**
- Wait for blockchain confirmations
- Check wallet address
- Verify amount sent
- Check payment expiration time

**Modal not appearing:**
- Disable browser extensions
- Check z-index conflicts
- Clear browser cache
- Try different browser

### Support

For additional help:
- Email: support@appmarket.com
- Documentation: `/docs` directory
- GitHub Issues: [repository-url]/issues

---

**Last Updated:** October 28, 2025  
**Version:** 2.0  
**Status:** Production Ready
